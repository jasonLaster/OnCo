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
import { PaperResultSchema } from "../../src/lib/paper-result";
import { resultProblems } from "./result-problems";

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
      checked++;
      const r = parsed.data;
      for (const problem of resultProblems(r)) {
        problems++;
        console.log(`${where}: ${problem}`);
      }
      if ("endpoint" in r && r.id) {
        if (ids.has(r.id)) { problems++; console.log(`${where}: id ${r.id} also used at ${ids.get(r.id)}`); }
        else ids.set(r.id, where);
      }
    });
  }
}
if (!checked && !problems) throw new Error("No publication results to check");
if (process.argv.length === 2) console.log(`Raw JSON audit: ${files.length} files, ${checked} schema-valid results`);
console.log(problems ? `${problems} problem(s)` : `ok: ${checked} results`);
process.exit(problems ? 1 : 0);
