/**
 * Check a batch of publication results before it joins src/data: each parses as a PaperResult, every number appears
 * in its quoted source, and every result an argument can cite carries an id, a cohort and, for anything timed, its
 * time origin.
 *
 *   npx tsx scripts/reasoning/check-results.ts <file.json> [...]   files shaped { "<pmid>": PaperResult[] }
 *   npx tsx scripts/reasoning/check-results.ts                     all result batches in src/data
 */
import { recordEval } from "../evals/capture";
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PaperResultSchema } from "../../src/lib/paper-result";
import { resultProblems } from "./result-problems";

let problems = 0;
let checked = 0;
const ids = new Map<string, string>();
const files = process.argv.slice(2);
const auditAll = !files.length;
const tteWarnings: string[] = [];
// Multiple findings can affect a single result. Keep only typed locations and reason
// categories in the archive. File arguments and arbitrary validation text stay local.
const issues: { file: string; pmid?: string; index?: number; reason: string }[] = [];
function finding(file: string, pmid: string, reason: string, index?: number) {
  issues.push({ file: auditAll ? basename(file) : "Batch " + (files.indexOf(file) + 1),
    pmid: /^\d+$/.test(pmid) ? pmid : undefined, index, reason });
  problems++;
}
if (auditAll) {
  const dir = fileURLToPath(new URL("../../src/data/", import.meta.url));
  for (const name of readdirSync(dir).sort()) {
    if (/paper-results.*\.json$/.test(name)) files.push(join(dir, name));
  }
}
for (const file of files) {
  const batch = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown[]>;
  for (const [pmid, results] of Object.entries(batch)) {
    if (!/^\d+$/.test(pmid)) { console.log(`${file} ${pmid}: key is not a PubMed id`); finding(file, pmid, "Invalid PMID"); }
    results.forEach((raw, i) => {
      const where = `${file} ${pmid}[${i}]`;
      const parsed = PaperResultSchema.safeParse(raw);
      if (!parsed.success) {
        finding(file, pmid, "Schema", i);
        console.log(`${where}: schema`, parsed.error.issues.map(x => `${x.path.join(".")}: ${x.message}`).join("; "));
        return;
      }
      checked++;
      const r = parsed.data;
      // Mirror gates.test.ts for explicit batches. The full audit includes thousands of legacy gaps.
      if (!auditAll && (r.kind === "median-time-to-event" || r.kind === "landmark-rate" || r.kind === "restricted-mean-time"
        || (r.kind === "relative-effect" && r.measure === "hazard-ratio"))) {
        const hasN = typeof r.nAnalysed === "number" || ("groups" in r && r.groups.some(g =>
          typeof g.n === "number" || ("denominator" in g && typeof g.denominator === "number")));
        const gaps = [];
        if (!hasN) gaps.push("missing structured n");
        if (r.timeOrigin === "not-stated") gaps.push("timeOrigin=not-stated");
        if (gaps.length) tteWarnings.push(`  ${where}${r.id ? " " + r.id : ""}: ${gaps.join(", ")}`);
      }
      for (const problem of resultProblems(r)) {
        finding(file, pmid, problem.startsWith("numbers not in source text") ? "Sourcing" :
          problem.startsWith("hazard ratio") ? "Missing effect time" : problem, i);
        console.log(`${where}: ${problem}`);
      }
      if ("endpoint" in r && r.id) {
        if (ids.has(r.id)) { finding(file, pmid, "Duplicate ID", i); console.log(`${where}: id ${r.id} also used at ${ids.get(r.id)}`); }
        else ids.set(r.id, where);
      }
    });
  }
}
recordEval({ problems, checked, files: files.length, auditAll, issues, warnings: tteWarnings.length }, checked > 0 && !problems);
if (!checked && !problems) throw new Error("No publication results to check");
if (auditAll) console.log(`Raw JSON audit: ${files.length} files, ${checked} schema-valid results`);
if (tteWarnings.length) {
  console.warn(`WARNING: ${tteWarnings.length} time-to-event (TTE) result(s) need review before Modal (advisory).`);
  console.warn("gates.test.ts enforces strict corpus-wide ratchets on structured n (nAnalysed or arm n/denominator) and timeOrigin. Use only values the paper supports.");
  console.warn(tteWarnings.join("\n"));
}
console.log(problems ? `${problems} problem(s)` : `ok: ${checked} results`);
process.exitCode = problems ? 1 : 0;
