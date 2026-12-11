/**
 * The model-inputs scorecard: every number a decision card shows or a planning model needs, and how well the graph
 * carries it. One row per input, then a count per use and overall.
 *
 *   npx tsx scripts/reasoning/inputs.ts [use-prefix]
 */
import { argumentGraph } from "@/data/reasoning";

const prefix = process.argv[2] ?? "";
const g = argumentGraph();
const tally = new Map<string, Record<string, number>>();
for (const input of g.inputs) {
  if (!input.use.startsWith(prefix)) continue;
  const s = g.inputStanding(input);
  const group = input.use.split("#")[0];
  const t = tally.get(group) ?? {};
  t[s.verdict] = (t[s.verdict] ?? 0) + 1;
  tally.set(group, t);
  console.log(`${s.verdict.padEnd(15)} ${input.id}  [${input.values.join(", ")}]${input.claim ? `  <- ${input.claim}` : ""}`);
  if (s.unsourcedValues.length) console.log(`    not carried by the claim: ${s.unsourcedValues.join(", ")}${input.derivation ? ` (derivation: ${input.derivation})` : ""}`);
  for (const o of s.open) console.log(`    open: ${o}`);
  if (input.note) console.log(`    note: ${input.note}`);
}
console.log("");
for (const [group, t] of tally) console.log(`${group}: ${Object.entries(t).map(([k, v]) => `${v} ${k}`).join(", ")}`);
