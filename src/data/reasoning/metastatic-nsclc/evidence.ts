import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms } from "./bindings";

type Line = NonNullable<ClaimInput["evidence"]>[number];
export const line = (result: string, applicability: Record<string, string> = {}, overlapNote?: string): Line =>
  ({ result, direction: "supports", inference: "randomized-comparison", applicability, overlapNote });

export const pfs = "progression-free-survival";
export const os = "overall-survival";
export const ae = "adverse-event";

export function comparison(trial: keyof typeof arms, situation: Situation, endpoint: Endpoint, id: string,
  statement: string, ...evidence: Line[]): ClaimInput {
  return {
    id, statement, situation, ...arms[trial], evidence,
    kind: endpoint === ae ? "safety" : "effect",
    outcome: endpoint === ae ? { endpoint } : { endpoint, timeOrigin: "randomization" },
  };
}
