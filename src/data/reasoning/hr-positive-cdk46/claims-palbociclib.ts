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
    statement: "In stage II or III disease, two years of palbociclib added to endocrine therapy did not significantly lengthen invasive disease-free survival in PALLAS: at 5 years it was 84.2% against 82.4% (hazard ratio 0.88, 95% CI 0.77 to 1.01), and 5-year overall survival was 92.6% against 93.2% (hazard ratio 1.09, 95% CI 0.89 to 1.33).",
    kind: "effect",
    situation: STAGE_II_III,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["palbociclib"],
    evidence: [
      { result: "pallas-idfs-hr-itt-2026", direction: "supports", inference: "randomized-comparison",
        applicability: { imprecise: "The interval reaching 1.01 is the finding: the trial does not show a benefit. It does not rule out a small one." } },
      { result: "pallas-idfs-5y-itt-2026", direction: "supports", inference: "randomized-comparison", applicability: {}, overlapNote: SAME_TRIAL },
      { result: "pallas-os-hr-itt-2026", direction: "supports", inference: "randomized-comparison",
        applicability: {
          endpoint: "Secondary endpoint of overall survival from the same 5-year PALLAS report, confirming no survival benefit alongside the null primary endpoint.",
          imprecise: "The interval 0.89 to 1.33 crosses 1, showing no survival benefit.",
        }, overlapNote: SAME_TRIAL },
      { result: "pallas-os-5y-itt-2026", direction: "supports", inference: "randomized-comparison",
        applicability: { endpoint: "Secondary endpoint of 5-year overall survival from the same PALLAS report." }, overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "hrpos-palbociclib-no-benefit-residual-penelope-b",
    statement: "After neoadjuvant chemotherapy with residual disease at high risk (CPS-EG score of 3 or more, or 2 with positive nodes), 13 cycles of palbociclib did not lengthen invasive disease-free survival against placebo in PENELOPE-B (hazard ratio 0.93, 95% CI 0.74 to 1.17) or overall survival (hazard ratio 0.87, 95% CI 0.67 to 1.14; 6-year survival 82.4% against 80.3%).",
    kind: "effect",
    situation: RESIDUAL_AFTER_NAC,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["palbociclib"],
    evidence: [
      { result: "penelope-b-idfs-hr-itt-2021", direction: "supports", inference: "randomized-comparison",
        applicability: { imprecise: "The interval crossing 1 is the finding: no benefit shown." } },
      { result: "penelope-b-os-hr-itt-2025", direction: "supports", inference: "randomized-comparison",
        applicability: {
          endpoint: "Final overall survival analysis of PENELOPE-B, confirming no survival benefit alongside the null primary iDFS endpoint.",
          imprecise: "The interval crossing 1 is the finding: no survival benefit shown.",
        }, overlapNote: SAME_TRIAL },
      { result: "penelope-b-os-6y-itt-2025", direction: "supports", inference: "randomized-comparison",
        applicability: { endpoint: "Six-year overall survival landmark from the same final PENELOPE-B survival report." }, overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "hrpos-palbociclib-discontinuation-does-not-explain-null",
    statement: "Stopping palbociclib early (1199 of 2840 who started it, 772 for adverse effects) does not explain PALLAS's result: a weighted per-protocol analysis found no benefit in those who received it (hazard ratio 0.89, 95% CI 0.72 to 1.11).",
    kind: "effect",
    situation: STAGE_II_III,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["palbociclib"],
    evidence: [
      { result: "pallas-idfs-hr-weighted-per-protocol", direction: "supports", inference: "observational-comparison",
        applicability: {
          imprecise: "The interval 0.72 to 1.11 includes no effect, consistent with the null intention-to-treat result.",
          analysis: "Exploratory inverse-probability-weighted per-protocol analysis.",
        } },
      { result: "pallas-palbociclib-early-discontinuation", direction: "supports", inference: "rate-description",
        applicability: { endpoint: "Discontinuation rate in the same trial, quantifying the early stopping whose effect the weighted per-protocol iDFS analysis tested." }, overlapNote: SAME_TRIAL },
    ],
  },
];
