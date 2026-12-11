import type { ClaimInput } from "@/lib/reasoning/argument";
import { response } from "./situations";

// Claim situations are conjunctive. Keep the two eligibility routes in the binding
// and decision, and describe the mixed BRCA population in each estimate.
const base = { situation: { ...response, firstLineBevacizumab: ["not-given"] }, intervention: ["olaparib"] } satisfies Pick<ClaimInput, "situation" | "intervention">;
export const soloClaims: ClaimInput[] = [
  {
    ...base, id: "ovarian-solo-pfs", kind: "effect",
    statement: "In BRCA-mutated disease, median time without progression was 56.0 months with olaparib versus 13.8 with placebo in the five-year SOLO1 analysis (hazard ratio 0.33, 95% CI 0.25 to 0.43).",
    outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
    evidence: [{ result: "solo1-pfs-2021", direction: "supports", inference: "randomized-comparison",
      applicability: { analysis: "The five-year update was post hoc. The original primary analysis had already shown a progression-free survival benefit." } }],
  },
  {
    ...base, id: "ovarian-solo-os", kind: "effect",
    statement: "In BRCA-mutated disease, seven-year survival in SOLO1 was 67.0% with olaparib and 46.5% with placebo (hazard ratio 0.55), a difference that missed the prespecified significance threshold.",
    outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
    evidence: [
      { result: "solo1-os-2023", direction: "supports", inference: "randomized-comparison",
        applicability: { immature: "This descriptive look was at 38.1% maturity. The observed P value of 0.0004 exceeded the required boundary of 0.0001." } },
      { result: "solo1-os-rate-7y", direction: "supports", inference: "rate-description", overlapNote: "Absolute survival at the same descriptive cut." },
    ],
  },
  {
    ...base, id: "ovarian-solo-safety", kind: "safety", outcome: { endpoint: "adverse-event" },
    statement: "In BRCA-mutated SOLO1, grade 3 or higher adverse events affected 39.6% on olaparib and 20.0% on placebo, and myelodysplastic syndrome or acute myeloid leukaemia was reported in 1.5% and 0.8% over seven years.",
    evidence: [
      { result: "solo1-ae-2023", direction: "supports", inference: "rate-description" },
      { result: "solo1-mds-aml", direction: "supports", inference: "rate-description", overlapNote: "Follow-up for these diagnoses continued beyond the usual adverse event window in the same safety population." },
    ],
  },
];
