import type { ClaimInput } from "@/lib/reasoning/argument";
import { sequence } from "./bindings";
import { LOCAL } from "./situations";
import { absenceClaims } from "./claims-absence";
import { practiceClaims } from "./claims-practice";
import { trialClaims } from "./claims-trials";

const opraSafety: ClaimInput = {
  id: "rectal-opra-safety", kind: "safety", situation: LOCAL, ...sequence,
  outcome: { endpoint: "adverse-event" },
  statement: "In OPRA, 41% of patients with induction chemotherapy and 34% with consolidation chemotherapy experienced a grade 3 or worse adverse event. The difference was not statistically significant (P = 0.30).",
  evidence: [{ direction: "supports", inference: "randomized-comparison", result: "opra-grade3" }],
};

export const claims: ClaimInput[] = [...trialClaims, opraSafety, ...practiceClaims, ...absenceClaims];
