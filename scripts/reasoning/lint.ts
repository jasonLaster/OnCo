/**
 * What a claim still owes before the gates pass, claim by claim: numbers with no source, gaps and doubts without a
 * note, notes for gaps that are not there. The gates say that something fails; this says what to write. It also lists
 * the decision options whose label names chemotherapy that no drug list gives (`undeclaredBackbones`), which the safety
 * gates cannot see until the protocol's backbone is written as `coAdministered`. They are reported, not owed.
 *
 *   npx tsx scripts/reasoning/lint.ts [claim-id-prefix]
 */
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import { allowedNumbers, cancerParentsFrom, statementNumbers } from "@/lib/reasoning/argument";
import { undeclaredBackbones } from "@/lib/reasoning/decision";

const DOUBT_NOTE_KEYS = new Set(["imprecise", "subgroup", "post-randomization", "analysis", "immature", "confounded", "superseded"]);
const prefix = process.argv[2] ?? "";
const g = argumentGraph().setCancerParents(cancerParentsFrom(graph().kind("cancer")));
let owed = 0;
for (const c of g.claims.values()) {
  if (!c.id.startsWith(prefix)) continue;
  const out: string[] = [];
  const ok = allowedNumbers(g, c);
  for (const n of statementNumbers(c.statement)) if (![String(n), n.toFixed(1), n.toFixed(2)].some(f => ok.has(f))) out.push(`number ${n} has no source`);
  for (const l of c.evidence) {
    const gaps = g.lineGaps(c, l);
    for (const gap of gaps) {
      if (l.applicability[gap.key] !== undefined) continue;
      // A narrower population no other line covers is reported, not yet owed.
      out.push(gap.advisory ? `may note ${l.result}: ${gap.key} (${gap.detail})` : `${l.result}: note ${gap.key} (${gap.detail})`);
    }
    const live = new Set(gaps.map(x => x.key));
    for (const k of Object.keys(l.applicability)) if (!live.has(k) && !DOUBT_NOTE_KEYS.has(k)) out.push(`${l.result}: stale note ${k}`);
  }
  for (const d of g.doubts(c)) {
    if (d.status !== "open" || d.key.split("/").at(-1)!.startsWith("gap-")) continue;
    const line = c.evidence.find(l => l.result === d.on.result);
    // An advisory doubt (an uncovered cell, a subsequent-therapy imbalance) is reported, not yet owed.
    out.push(`${line?.inference.startsWith("randomized") && !d.advisory ? "MUST" : "may"} note ${d.key.split("/").slice(1).join("/")}: ${d.statement}`);
  }
  if (out.length) {
    owed += out.filter(x => !x.startsWith("may")).length;
    console.log(`\n${c.id}`);
    for (const x of out) console.log(`  ${x}`);
  }
}
const hidden = undeclaredBackbones(decisionModels).filter(b => b.option.startsWith(prefix));
if (hidden.length) {
  console.log(`\nUndeclared chemotherapy backbones (${hidden.length}): the label names chemotherapy no drug list gives`);
  for (const b of hidden) console.log(`  ${b.model} / ${b.option}: ${b.label}`);
}
console.log(`\n${owed} owed`);
