/** npx tsx scripts/v3-backfill-provenance.ts [--write] [--sample file]
 * Lists every rule-derived version 3 value on the materialized edition and appends the ones not yet listed to
 * docs/ingestion/provenance.jsonl. A value with no line there is of unknown audit depth. */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { z } from "zod";
import { convexEdition } from "../src/lib/convex-edition";
import { PaperResultSchema } from "../src/lib/paper-result";
import { paperContextsV3, reviewedInventories } from "../src/lib/paper-results-v3";
import { migratePaperV3 } from "../src/lib/paper-result-v3-migrate";
import { V3_RULES, type RuleFill } from "../src/lib/v3-backfill-rules";

const FILE = "docs/ingestion/provenance.jsonl";
async function main() {
  const { argumentGraph } = await import("../src/data/reasoning");
  const cohorts = new Set(argumentGraph().cohorts.keys());
  const fills: (RuleFill & { evidence: unknown })[] = [];
  const contexts = paperContextsV3(), inventories = reviewedInventories();
  for (const [pmid, rows] of Object.entries(convexEdition()!.paperResults)) {
    const mine: RuleFill[] = [];
    const d = migratePaperV3(pmid, z.array(PaperResultSchema).parse(rows), contexts[pmid], inventories.get(pmid), cohorts,
      undefined, f => mine.push(f));
    for (const f of mine) {
      const family = f.target === "subgroupFamily" ? d.subgroupFamilies[f.id] : undefined;
      const a = f.target === "analysis" ? d.analyses[f.id] : undefined;
      fills.push({ ...f, evidence: family
        ? { modifier: family.modifier, characteristic: family.characteristic, levels: family.levels.map(l => l.definition) }
        : { origin: a!.timeOrigin, definition: d.endpoints[a!.endpoint!].definition } });
    }
  }
  const old = existsSync(FILE) ? readFileSync(FILE, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l)) : [];
  const seen = new Set(old.map(o => [o.pmid, o.target, o.id, o.fields].join()));
  const date = new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
  const fresh = fills.filter(f => !seen.has([f.pmid, f.target, f.id, f.fields].join()));
  if (process.argv.includes("--write")) appendFileSync(FILE, fresh.map(({ pmid, target, id, fields }) => JSON.stringify(
    { pmid, target, id, fields, model: V3_RULES, effort: "low", audit: "script", auditModel: null, date }) + "\n").join(""));
  const sample = process.argv.indexOf("--sample");
  if (sample > 0) {
    // A fixed spread of each target, so the same edition gives the same sample.
    const pick = (t: string, n: number) => { const x = fills.filter(f => f.target === t); return x.filter((_, i) => i % Math.ceil(x.length / n) === Number(process.env.SAMPLE_OFFSET ?? 0) % Math.ceil(x.length / n)); };
    writeFileSync(process.argv[sample + 1], JSON.stringify([...pick("subgroupFamily", 60), ...pick("analysis", 60)], null, 1));
  }
  const count = (t: string) => fills.filter(f => f.target === t).length;
  console.log({ subgroupFamilies: count("subgroupFamily"), analyses: count("analysis"), papers: new Set(fills.map(f => f.pmid)).size, fresh: fresh.length });
}
main();
