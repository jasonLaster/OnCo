/**
 * Check a batch of publication results before it joins src/data: each parses as a PaperResult, every number appears
 * in its quoted source, and every result an argument can cite carries an id, a cohort and, for anything timed, its
 * time origin.
 *
 *   npx tsx scripts/reasoning/check-results.ts <file.json> [...]   files shaped { "<pmid>": PaperResult[] }
 *   npx tsx scripts/reasoning/check-results.ts                     all result batches in src/data
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { untypedRatioTime } from "../../src/lib/effect-time";
import { PaperResultSchema, unsourcedNumbers } from "../../src/lib/paper-result";

const TIMED = new Set(["landmark-rate", "median-time-to-event", "restricted-mean-time"]);
let problems = 0;
let checked = 0;
const ids = new Map<string, string>();
const files = process.argv.slice(2);
if (!files.length) {
  const dir = fileURLToPath(new URL("../../src/data/", import.meta.url));
  for (const name of readdirSync(dir).sort()) {
    if (/paper-results.*\.json$/.test(name)) files.push(join(dir, name));
  }
}
for (const file of files) {
  const batch = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown[]>;
  for (const [pmid, results] of Object.entries(batch)) {
    if (!/^\d+$/.test(pmid)) { console.log(`${file} ${pmid}: key is not a PubMed id`); problems++; }
    results.forEach((raw, i) => {
      const where = `${file} ${pmid}[${i}]`;
      const parsed = PaperResultSchema.safeParse(raw);
      if (!parsed.success) {
        problems++;
        console.log(`${where}: schema`, parsed.error.issues.map(x => `${x.path.join(".")}: ${x.message}`).join("; "));
        return;
      }
      const r = parsed.data as Record<string, unknown>;
      const missing = unsourcedNumbers(parsed.data);
      if (missing.length) { problems++; console.log(`${where}: numbers not in source text: ${missing.join(", ")}`); }
      // Diagnostic accuracy and other paper-level results pass both checks without an endpoint ID.
      checked++;
      if (!("endpoint" in r)) return;
      if (!r.id) { problems++; console.log(`${where}: no id`); }
      else if (ids.has(r.id as string)) { problems++; console.log(`${where}: id ${r.id} also used at ${ids.get(r.id as string)}`); }
      else ids.set(r.id as string, where);
      if (!r.cohort) { problems++; console.log(`${where}: no cohort`); }
      const ratioOnTime = r.kind === "relative-effect" && r.measure === "hazard-ratio";
      if ((TIMED.has(r.kind as string) || ratioOnTime) && !r.timeOrigin) { problems++; console.log(`${where}: timed result without timeOrigin`); }
      // 0.59 at 2 years and 2.12 at 10 are one comparison in POSH: a ratio printed for one time must say so in a field.
      const untimed = untypedRatioTime(r);
      if (untimed) { problems++; console.log(`${where}: hazard ratio "${untimed}" without effectTime; type the time if the ratio is printed for it, or drop it from the endpoint if the ratio covers follow-up`); }
    });
  }
}
if (!checked && !problems) throw new Error("No publication results to check");
if (process.argv.length === 2) console.log(`Raw JSON audit: ${files.length} files, ${checked} schema-valid results`);
console.log(problems ? `${problems} problem(s)` : `ok: ${checked} results`);
process.exit(problems ? 1 : 0);
