/**
 * The refutation audit (src/lib/reasoning/refutation.ts, docs/REFUTATION.md): what the corpus holds against each
 * effect claim, graded direct, scoped, indirect or insufficient by the gap the kernel computes, and whether the claim
 * has answered it. Read-only.
 *
 *   npx tsx scripts/reasoning/refutation-audit.ts                 the ledger: counts, then every claim with a refuter
 *   npx tsx scripts/reasoning/refutation-audit.ts --claim <id>    one claim's challenge, in full
 *   npx tsx scripts/reasoning/refutation-audit.ts --queue [n]     claims options argue from that nothing could have refuted
 *   npx tsx scripts/reasoning/refutation-audit.ts --json          the whole ledger
 *   npx tsx scripts/reasoning/refutation-audit.ts --check         exit 1 when a claim is contradicted by a result it does not name
 */
import { argumentGraph, decisionModels } from "@/data/reasoning";
import type { Challenge, Refuter } from "@/lib/reasoning/refutation";

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(name);
const value = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };

const g = argumentGraph();
const interval = (r: Refuter["reading"]) => `${r.measure} ${Number(r.estimate.toFixed(3))}${r.interval ? ` (${Number(r.interval.lower.toFixed(3))} to ${Number(r.interval.upper.toFixed(3))})` : ""}`;

function print(c: Challenge) {
  const a = c.assertion;
  console.log(`\n${c.claim}  [${c.status}]`);
  console.log(`  ${g.claims.get(c.claim)!.statement}`);
  console.log(`  asserts ${a.asserts === "difference" ? `a difference, ${a.side < 0 ? "below" : "above"} 1` : "no difference shown"} on ${a.endpoint}: ${a.witnesses.map(interval).join("; ")}`);
  console.log(`  independent studies read ${c.examined}, corroborating ${c.corroborations.length}${c.corroborations.length ? ` (${c.corroborations.join(", ")})` : ""}, insufficient ${c.insufficient}`);
  if (c.searched) console.log(`  searched ${c.searched.on}: ${c.searched.searches} search(es), ${c.searched.setAside} paper(s) set aside`);
  for (const r of c.refuters) {
    const answered = r.answeredBy ? ("line" in r.answeredBy ? "answered by a disputing line" : `answered by defeater ${r.answeredBy.defeater}`) : r.tier === "direct" ? "NOT ANSWERED" : "";
    console.log(`  - ${r.tier} (${r.relation}) ${r.result}, PMID ${r.pmid}: ${interval(r.reading)}${r.randomized ? ", randomized" : ""}${answered ? `; ${answered}` : ""}`);
    for (const gap of r.gaps) console.log(`      gap, ${gap.kind}: ${gap.detail}`);
    if (!r.gaps.length && r.tier === "direct") console.log("      gap: none");
  }
}

const claim = value("--claim");
if (claim) {
  const c = g.challenge(claim);
  if (!c) { console.log(`${claim}: ${g.claims.has(claim) ? "asserts nothing a result could contradict" : "no such claim"}`); process.exit(g.claims.has(claim) ? 0 : 1); }
  if (flag("--json")) console.log(JSON.stringify(c, null, 2)); else print(c);
  process.exit(0);
}

const ledger = g.auditRefutations(decisionModels);
if (flag("--json")) {
  console.log(JSON.stringify(ledger, null, 2));
} else if (flag("--queue")) {
  const n = Number(value("--queue")) || 50;
  console.log(`${ledger.queue.length} claims an option argues for that nothing in the corpus could have refuted and nobody searched for a refuter of. First ${Math.min(n, ledger.queue.length)}:`);
  console.table(ledger.queue.slice(0, n));
} else {
  const { targets, queue, ...counts } = ledger;
  console.log("Refutation audit");
  console.log(`Effect claims ${counts.effectClaims}; asserting something a result could contradict ${counts.assertable}`);
  console.table(counts.unassertable);
  console.table({ all: counts.status, argued: counts.argued.status });
  console.table(counts.refuters);
  console.log(`Direct refuters no claim names: ${counts.unansweredDirect}. Unchallenged claims options argue for: ${queue.length}.`);
  for (const c of targets.filter(t => !flag("--direct") || t.refuters.some(r => r.tier === "direct"))) print(c);
}
if (flag("--check") && ledger.unansweredDirect) {
  console.error(`${ledger.unansweredDirect} direct refuter(s) not named by the claim they contradict`);
  process.exit(1);
}
