/** tsx scripts/v3-refutation-coverage.ts coverage/audit.json [coverage/fills.jsonl]
 * A separate provenance batch for review. No ledger, edition or pin edits.
 * The four new fields start empty. Count the opportunities for n per result/group,
 * P per printed test, formation per grouped result and unit per count-bearing result.
 */
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { z } from "zod";
import { convexEdition } from "../src/lib/convex-edition";
import { PaperResultSchema } from "../src/lib/paper-result";
import { backfillSidecar, paperContextsV3, reviewedInventories } from "../src/lib/paper-results-v3";
import { migratePaperV3 } from "../src/lib/paper-result-v3-migrate";
import { comparedArms, PaperResultsV3Schema } from "../src/lib/paper-result-v3";
import { hasCounts, pTests, type GateFill } from "../src/lib/v3-refutation-rules";

async function main() {
  const { argumentGraph } = await import("../src/data/reasoning");
  const cohorts = new Set(argumentGraph().cohorts.keys());
  const contexts = paperContextsV3(), inventories = reviewedInventories();
  const counts: Record<string, { before: number; added: number; left: number }> = {};
  function tally(field: string, before: boolean, added: boolean) {
    const c = counts[field] ??= { before: 0, added: 0, left: 0 };
    c[before ? "before" : added ? "added" : "left"]++;
  }
  const date = new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
  const ledger: string[] = [];
  const rules: Record<string, number> = {};
  const samples = new Map<string, Map<string, unknown>>();
  let papers = 0;
  const corpus = convexEdition()!.paperResults;
  const rank = (pmid: string) => createHash("sha256").update("v3-gates-1/" + pmid).digest("hex");
  for (const pmid of Object.keys(corpus).sort((a, b) => rank(a).localeCompare(rank(b)))) {
    const rows = corpus[pmid];
    const fills: GateFill[] = [];
    const d = migratePaperV3(pmid, z.array(PaperResultSchema).parse(rows), contexts[pmid], inventories.get(pmid),
      cohorts, undefined, undefined, backfillSidecar(pmid), f => fills.push(f));
    PaperResultsV3Schema.parse(d);
    papers++;
    for (const g of Object.values(d.groups)) tally("armOrDrugs", !!(g.arm || g.drugIds) && !g.linkedFrom, !!g.linkedFrom);
    for (const r of d.results) {
      const f = r.derived;
      tally("analysisRole", !!r.analysisRole && !f?.roleFrom, !!f?.roleFrom);
      const s = r.reportedSubgroup;
      if (s) tally("parent", !!s.parent && s.parent.kind !== "unresolved" && !f?.parentFrom, !!f?.parentFrom);
      const arms = comparedArms(r);
      if (arms.length) tally("formed", false, !!f?.formed);
      for (const k of arms) tally("groupN", false, !!f?.groupN?.some(n => n.group === k));
      if (hasCounts(r)) tally("countUnit", false, !!f?.countUnit);
      for (const path of pTests(r).paths) tally("pComparison", false, !!f?.pComparison?.some(p => p.path === path));
    }
    for (const fill of fills) {
      if (process.argv[3]) ledger.push(JSON.stringify({ ...fill, model: "script:v3-gates-1/" + fill.rule,
        effort: "low", audit: "script", auditModel: null, date }));
      rules[fill.rule] = (rules[fill.rule] ?? 0) + 1;
      if (!samples.has(fill.rule)) samples.set(fill.rule, new Map());
      const bucket = samples.get(fill.rule)!;
      if (bucket.size >= 30 || bucket.has(pmid)) continue;
      const r = fill.target === "result" ? d.results.find(x => x.id === fill.id) : undefined;
      const g = d.groups[fill.id];
      const keys = r ? comparedArms(r) : [fill.id, g.linkedFrom!];
      const row = r ?? d.results.find(x => comparedArms(x).includes(fill.id));
      const source = row && rows[d.results.indexOf(row)];
      const reviews = !r && keys.map(k => d.decisions?.groups?.[d.groups[k].label]);
      bucket.set(pmid, { ...fill, source, reviews: reviews || undefined, row: r, analysis: r && d.analyses[r.analysis!], endpoint: r?.endpoint && d.endpoints[r.endpoint],
        groups: Object.fromEntries(keys.map(k => [k, d.groups[k]])), populations: r?.derived?.parentFrom ? d.populations : undefined,
        donor: r?.derived?.roleFrom && d.results.find(x => x.id === r.derived!.roleFrom),
        inventory: r && d.inventory?.rows.find(x => x.result === r.id) });
    }
  }
  const sample = [];
  const used = new Set<string>();
  // Give the rare rules first pick so even a one-paper rule is represented.
  const buckets = [...samples.values()].sort((a, b) => a.size - b.size);
  for (let i = 0; i < 30; i++) for (const bucket of buckets) {
    const next = [...bucket.keys()].find(pmid => !used.has(pmid));
    if (next && sample.length < 30) {
      used.add(next);
      sample.push(bucket.get(next));
    }
  }
  if (process.argv[3]) writeFileSync(process.argv[3], ledger.join("\n") + "\n");
  console.log({ papers, counts, rules, sampled: sample.length });
  writeFileSync(process.argv[2], JSON.stringify({ papers, counts, rules, sample }, null, 2));
}
main();
