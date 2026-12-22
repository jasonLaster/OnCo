// npx tsx scripts/reasoning/lineage-header-candidates.ts > candidates.json
// Include existing entries so regeneration also catches stale evidence.
import { argumentGraph } from "../../src/data/reasoning";
import { corpusLineageContext } from "../../src/lib/reasoning/lineage-export";
import { claimFigures, traceLineage } from "../../src/lib/reasoning/lineage";
import previous from "../../src/lib/reasoning/lineage-headers.json";

const graph = argumentGraph();
const context = corpusLineageContext(graph);
const candidates = new Set(Object.keys(previous));
for (const claim of graph.claims.values()) {
  if (!claimFigures(claim).includes("95")) continue;
  const target = { kind: "figure", claimId: claim.id, number: "95" } as const;
  const { data } = traceLineage(graph, target, { context }).root;
  if (data.kind === "figure" && !data.verbatim) {
    for (const line of claim.evidence) if (line.result) candidates.add(line.result);
  }
}
console.log(JSON.stringify([...candidates].sort()));
