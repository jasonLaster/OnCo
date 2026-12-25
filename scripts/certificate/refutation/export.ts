/** Writes the facts and the engine's reading of every effect claim behind a decision, and 200 altered copies (README.md). */
import { readFileSync, writeFileSync } from "node:fs";
import { argumentGraph, decisionModels } from "../../../src/data/reasoning";
import { ENDPOINT_FAMILY } from "../../../src/lib/reasoning/argument";
import { DIMENSION_IMPLICATIONS, DIMENSION_META, DIMENSION_NAMES, DIMENSIONS } from "../../../src/lib/reasoning/situation";
import { alteredCopies } from "./altered";
import { engineOf, factsOf } from "./facts";

const out = process.argv[2];
if (!out) throw new Error("expected an output file");
const lock = JSON.parse(readFileSync("convex-edition.lock.json", "utf8"));
const g = argumentGraph();
const closure = new Set<string>();
for (const m of decisionModels) for (const o of m.options) for (const a of [...o.argumentsFor, ...o.argumentsAgainst]) {
  closure.add(a.claim);
  for (const p of g.premisesOf(a.claim)) closure.add(p);
}
const claims = [...closure].sort().map(id => {
  const c = g.claims.get(id);
  if (!c) throw new Error(`missing claim ${id}`);
  return { name: id, facts: factsOf(g, c), engine: engineOf(g, c) };
});
const findings = claims.flatMap(c => ("refuters" in c.engine ? c.engine.refuters!.map(r => ({ claim: c.name, refuter: r.result })) : []));
const altered = alteredCopies(g, findings);
writeFileSync(out, JSON.stringify({
  format: "onco-refutation-input-v1", edition: { seq: lock.seq, manifestSha256: lock.manifestSha256 },
  // Compared with the rulebook written by hand in Lean, never read by the derivation.
  rulebook: {
    families: ENDPOINT_FAMILY,
    exhaustive: Object.fromEntries(DIMENSION_NAMES.filter(d => DIMENSION_META[d].exhaustive).map(d => [d, DIMENSIONS[d]])),
    implications: DIMENSION_IMPLICATIONS.map(x => ({ cancers: x.cancers, if: x.if, then: x.then, values: [DIMENSIONS[x.if.dimension], DIMENSIONS[x.then.dimension]] })),
  },
  claims, altered,
}, null, 0) + "\n");
console.log(`Edition ${lock.seq}: ${claims.length} claims, ${findings.length} contrary findings, ${altered.length} altered copies`);
