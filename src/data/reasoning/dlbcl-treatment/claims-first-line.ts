import type { ClaimInput } from "@/lib/reasoning/argument";
import { cellOfOrigin, centralFish } from "./bindings";
import { POLARIX_ABC, POLARIX_POP } from "./situations";

/**
 * First-line treatment of untreated intermediate-risk or high-risk disease: POLARIX, double-blind, one trial and two
 * data cuts. The cell-of-origin and double-hit results are subgroups the 5-year paper labels exploratory.
 */
const base = { situation: POLARIX_POP, intervention: ["polatuzumab-vedotin"], comparator: ["vincristine"] } satisfies Pick<ClaimInput, "situation" | "intervention" | "comparator">;

const doubleHitLimits = {
  subgroup: "The abstract does not state this subgroup as prespecified.",
  analysis: "The five-year analysis was exploratory and the intervals include no effect.",
};
export const firstLineClaims: ClaimInput[] = [
  {
    ...base, id: "dlbcl-polarix-pfs", kind: "effect",
    statement: "In untreated intermediate-risk or high-risk disease, replacing vincristine with polatuzumab vedotin in R-CHP lowered the risk of progression, relapse or death: 2-year progression-free survival was 76.7% against 70.2% (hazard ratio 0.73, 95% CI 0.57 to 0.95), and at 5 years 64.9% against 59.1% (hazard ratio 0.77, 95% CI 0.62 to 0.97).",
    outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
    evidence: [
      { result: "polarix-pfs-hr-itt-2022", direction: "supports", inference: "randomized-comparison", applicability: { superseded: "The 5-year report replaces this 2-year cut; both are cited so the claim states the first result and the later one." } },
      { result: "polarix-pfs-2y-itt-2022", direction: "supports", inference: "rate-description", overlapNote: "Absolute 2-year rates from the same cut as the hazard ratio.", applicability: { superseded: "Replaced by the 5-year rates." } },
      { result: "polarix-pfs-hr-itt-5y", direction: "supports", inference: "randomized-comparison", overlapNote: "The same patients, followed for a median of 64.1 months instead of 28.2." },
      { result: "polarix-pfs-5y-itt", direction: "supports", inference: "rate-description", overlapNote: "Absolute 5-year rates from the same cut as the 5-year hazard ratio." },
      { result: "polarix-pfs-hr-dhl-central-5y", direction: "disputes", inference: "randomized-subgroup", applicability: doubleHitLimits,
        overlapNote: "The central FISH subgroup within POLARIX had an estimate in the opposite direction, with a wide interval." },
      { result: "polarix-pfs-hr-dhl-investigator-5y", direction: "disputes", inference: "randomized-subgroup", applicability: doubleHitLimits,
        overlapNote: "Investigator classification of the same trial yielded a different, also inconclusive estimate. Neither establishes benefit in this subgroup." },
    ],
  },
  {
    ...base, id: "dlbcl-polarix-os", kind: "effect",
    statement: "Overall survival did not differ significantly between polatuzumab vedotin plus R-CHP and R-CHOP: the hazard ratio for death was 0.94 (95% CI 0.65 to 1.37) at 2 years and 0.85 (95% CI 0.63 to 1.15) at 5 years.",
    outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
    evidence: [
      { result: "polarix-os-hr-itt-2022", direction: "supports", inference: "randomized-comparison", applicability: { superseded: "The 5-year report replaces this cut.", imprecise: "The interval includes no effect, which is the finding the claim states." } },
      { result: "polarix-os-hr-itt-5y", direction: "supports", inference: "randomized-comparison", overlapNote: "The same patients at the 5-year cut.", applicability: { imprecise: "The interval includes no effect, which is the finding the claim states." } },
    ],
  },
  {
    ...base, id: "dlbcl-polarix-abc-subgroup", assay: cellOfOrigin, kind: "effect", situation: POLARIX_ABC,
    statement: "In the activated B-cell subtype by gene-expression profiling, polatuzumab vedotin plus R-CHP lowered progression (hazard ratio 0.38, 95% CI 0.24 to 0.59) and death (hazard ratio 0.49, 95% CI 0.28 to 0.88) against R-CHOP at the later analysis, in an exploratory subgroup.",
    outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
    evidence: [
      { result: "polarix-pfs-hr-abc-5y", direction: "supports", inference: "randomized-subgroup", applicability: { subgroup: "The abstract does not state this subgroup as prespecified.", analysis: "The 5-year report labels the cell-of-origin analysis exploratory." } },
      { result: "polarix-os-hr-abc-5y", direction: "supports", inference: "randomized-subgroup", overlapNote: "The same activated B-cell patients, measured on survival instead of progression.", applicability: { endpoint: "Measures overall survival; the claim leads with progression and states both.", subgroup: "The abstract does not state this subgroup as prespecified.", analysis: "The 5-year report labels the cell-of-origin analysis exploratory." } },
    ],
  },
  {
    ...base, id: "dlbcl-polarix-double-hit-unresolved", assay: centralFish, kind: "effect",
    statement: "Whether polatuzumab vedotin plus R-CHP helps people with double-hit or triple-hit lymphoma is unresolved: the progression hazard ratio was 0.84 (95% CI 0.29 to 2.44) by investigator assessment and 3.18 (95% CI 0.89 to 11.42) by central fluorescence in situ hybridization, and both intervals include no effect.",
    outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
    evidence: [
      { result: "polarix-pfs-hr-dhl-investigator-5y", direction: "supports", inference: "randomized-subgroup", applicability: { imprecise: "The interval includes no effect, which is the finding the claim states.", subgroup: "The abstract does not state this subgroup as prespecified.", analysis: "The 5-year report labels the double-hit analysis exploratory." } },
      { result: "polarix-pfs-hr-dhl-central-5y", direction: "supports", inference: "randomized-subgroup", overlapNote: "A different assignment of double-hit status to patients drawn from the same trial, so the two groups overlap.", applicability: { imprecise: "The interval includes no effect, which is the finding the claim states.", subgroup: "The abstract does not state this subgroup as prespecified.", analysis: "The 5-year report labels the double-hit analysis exploratory." } },
    ],
  },
];
