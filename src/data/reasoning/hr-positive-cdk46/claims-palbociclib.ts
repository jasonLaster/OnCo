import type { ClaimInput } from "@/lib/reasoning/argument";
import { RESIDUAL_AFTER_NAC, STAGE_II_III } from "./situations";

/**
 * Palbociclib: PALLAS (two years, open-label, stage II-III) and PENELOPE-B (13 cycles against placebo, residual disease
 * after neoadjuvant chemotherapy). Both negative. The claims say so with the estimates, so that a reader who meets the
 * CDK4/6 inhibitors as one class sees where the class breaks.
 */
const SAME_TRIAL = "The same randomized trial: a second view of one comparison, not a second trial.";

export const palbociclibClaims: ClaimInput[] = [
  {
    id: "hrpos-palbociclib-no-idfs-benefit-pallas",
    statement: "In stage II or III disease, two years of palbociclib added to endocrine therapy did not significantly lengthen invasive disease-free survival in PALLAS: at 5 years it was 84.2% against 82.4% (hazard ratio 0.88, 95% CI 0.77 to 1.01).",
    kind: "effect",
    situation: STAGE_II_III,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["palbociclib"],
    evidence: [
      { result: "pallas-idfs-hr-itt-2026", direction: "supports", inference: "randomized-comparison",
        applicability: { imprecise: "The interval reaching 1.01 is the finding: the trial does not show a benefit. It does not rule out a small one." } },
      { result: "pallas-idfs-5y-itt-2026", direction: "supports", inference: "randomized-comparison", applicability: {}, overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "hrpos-palbociclib-os-pallas",
    statement: "PALLAS found no significant overall survival advantage at 5 years with palbociclib plus endocrine therapy (92.6%) compared with endocrine therapy alone (93.2%, hazard ratio 1.09, 95% CI 0.89 to 1.33).",
    kind: "effect",
    situation: STAGE_II_III,
    outcome: { endpoint: "overall-survival" },
    intervention: ["palbociclib"],
    evidence: [
      { result: "pallas-os-hr-itt-2026", direction: "supports", inference: "randomized-comparison",
        applicability: { imprecise: "The interval includes both a lower and a higher hazard of death with palbociclib." } },
      { result: "pallas-os-5y-itt-2026", direction: "supports", inference: "randomized-comparison",
        applicability: {}, overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "hrpos-palbociclib-no-benefit-residual-penelope-b",
    statement: "In patients with high-risk residual disease after neoadjuvant chemotherapy, PENELOPE-B found no significant improvement with palbociclib over placebo in invasive disease-free survival (hazard ratio 0.93, 95% repeated CI 0.74 to 1.17) or overall survival.",
    kind: "effect",
    situation: RESIDUAL_AFTER_NAC,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["palbociclib"],
    evidence: [
      { result: "penelope-b-idfs-hr-itt-2021", direction: "supports", inference: "randomized-comparison",
        applicability: { imprecise: "The interval crossing 1 is the finding: no benefit shown." } },
    ],
    premises: ["hrpos-palbociclib-os-penelope-b"],
  },
  {
    id: "hrpos-palbociclib-os-penelope-b",
    statement: "In PENELOPE-B, 6-year overall survival was 82.4% with 13 cycles of palbociclib and 80.3% with placebo in patients with residual disease and a CPS-EG score of 3 or more, or 2 with positive nodes (hazard ratio 0.87, 95% CI 0.67 to 1.14).",
    kind: "effect",
    situation: RESIDUAL_AFTER_NAC,
    outcome: { endpoint: "overall-survival" },
    intervention: ["palbociclib"],
    evidence: [
      { result: "penelope-b-os-hr-itt-2025", direction: "supports", inference: "randomized-comparison",
        applicability: { imprecise: "The interval includes both a lower and a higher hazard of death with palbociclib." } },
      { result: "penelope-b-os-6y-itt-2025", direction: "supports", inference: "randomized-comparison",
        applicability: {}, overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "hrpos-palbociclib-discontinuation-pallas",
    statement: "Of 2,840 patients who started palbociclib in PALLAS, 1,199 (42.2%) stopped before two years, including 772 (27.2% of those who started) who stopped for adverse effects, most often neutropenia or fatigue.",
    kind: "safety",
    situation: STAGE_II_III,
    outcome: { endpoint: "treatment-discontinuation" },
    intervention: ["palbociclib"],
    evidence: [
      { result: "pallas-palbociclib-early-discontinuation", direction: "supports", inference: "rate-description", applicability: {} },
    ],
  },
  {
    id: "hrpos-palbociclib-discontinuation-does-not-explain-null",
    statement: "Despite early discontinuation in PALLAS, a weighted per-protocol analysis found no clear association between receiving palbociclib and improved invasive disease-free survival (hazard ratio 0.89, 95% CI 0.72 to 1.11).",
    premises: ["hrpos-palbociclib-discontinuation-pallas"],
    kind: "effect",
    situation: STAGE_II_III,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["palbociclib"],
    evidence: [
      { result: "pallas-idfs-hr-weighted-per-protocol", direction: "supports", inference: "observational-comparison",
        applicability: {
          imprecise: "The interval 0.72 to 1.11 includes no effect, consistent with the null intention-to-treat result.",
          analysis: "Exploratory inverse-probability-weighted per-protocol analysis.",
          confounded: "The analysis groups patients by treatment received. Weighting cannot remove unmeasured differences, so the comparison cannot rule out an effect of early stopping.",
        } },
    ],
  },
];
