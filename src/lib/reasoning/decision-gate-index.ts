import type { DecisionGate } from "./decision-gate";
import { specPathValue, type ProtocolSpec } from "./protocol-spec";

/**
 * Read paths for decision gates. A gate reaches a reader two ways:
 *  - attached: the claim holds it in `decisionGates`, and a claim read returns it with the claim;
 *  - standalone: the gate is authored beside the edition (`flagshipDecisionGates`) and names the claims it bears on in
 *    its own `claimIds`. Attaching one is a content change to the claim in Convex; until then a reader finds it here,
 *    by the claim it names, by its own id, or by the spec it cites.
 * Nothing here reads, rewrites or adds gate content: a gate is returned as authored, with the criterion each reversal
 * trigger cites resolved from the cited spec so the rule travels with the gate.
 */
export type GateOrigin = "attached" | "standalone";
export type LocatedGate = { origin: GateOrigin; gate: DecisionGate };

export type GateIndex = ReturnType<typeof gateIndex>;

export function gateIndex(standalone: readonly DecisionGate[], specs: readonly ProtocolSpec[]) {
  const byId = new Map(standalone.map(g => [g.id, g]));
  const byClaim = new Map<string, DecisionGate[]>();
  const bySpec = new Map<string, DecisionGate[]>();
  for (const g of standalone) {
    for (const id of g.claimIds) byClaim.set(id, [...byClaim.get(id) ?? [], g]);
    for (const id of g.specIds) bySpec.set(id, [...bySpec.get(id) ?? [], g]);
  }
  const specById = new Map(specs.map(s => [s.specId, s]));
  return {
    standalone,
    /** One standalone gate by id. */
    gate: (id: string): DecisionGate | undefined => byId.get(id),
    /** One authored spec by id. */
    spec: (id: string): ProtocolSpec | undefined => specById.get(id),
    /** The standalone gates citing a spec. */
    gatesForSpec: (specId: string): DecisionGate[] => bySpec.get(specId) ?? [],
    /** Every gate bearing on a claim: its own attached gates first, then the standalone gates that name it. */
    gatesForClaim(claimId: string, attached: readonly DecisionGate[] = []): LocatedGate[] {
      const own = attached.map(gate => ({ origin: "attached" as const, gate }));
      const seen = new Set(attached.map(g => g.id));
      return [...own, ...(byClaim.get(claimId) ?? []).filter(g => !seen.has(g.id)).map(gate => ({ origin: "standalone" as const, gate }))];
    },
    /** A gate with each protocol trigger's cited criterion read from its spec, and each cited spec named. */
    resolve(gate: DecisionGate) {
      const cited = gate.specIds.flatMap(id => specById.get(id) ?? []);
      return {
        ...gate,
        specs: cited.map(({ specId, studyLabel, authorityKind, gateStrength, pmid, nctId }) =>
          ({ specId, studyLabel, authorityKind, gateStrength, ...(pmid && { pmid }), ...(nctId && { nctId }) })),
        reversalTriggers: gate.reversalTriggers.map(t => t.condition.kind === "protocol"
          ? { ...t, criterion: specPathValue(specById.get(t.condition.specId), t.condition.path) } : t),
      };
    },
  };
}
