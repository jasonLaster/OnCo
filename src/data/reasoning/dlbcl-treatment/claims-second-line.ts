import type { ClaimInput } from "@/lib/reasoning/argument";
import { EARLY_FAILURE, EARLY_FAILURE_ELIGIBLE } from "./situations";

/**
 * Second-line treatment after first-line failure within 12 months. Two CD19 CAR T-cell products beat salvage
 * chemoimmunotherapy with transplant on event-free survival (ZUMA-7, TRANSFORM) and a third did not (BELINDA). The
 * defeaters (defeaters.ts) hold each source's own account of why; none of the three trials compared products.
 */
const early = { situation: EARLY_FAILURE } satisfies Pick<ClaimInput, "situation">;
const eligible = { situation: EARLY_FAILURE_ELIGIBLE } satisfies Pick<ClaimInput, "situation">;
const AXI = ["axicabtagene-ciloleucel"], LISO = ["lisocabtagene-maraleucel"], TISA = ["tisagenlecleucel"];

export const secondLineClaims: ClaimInput[] = [
  {
    ...early, id: "dlbcl-zuma7-efs", kind: "effect", intervention: AXI,
    statement: "For lymphoma refractory to or relapsing within a year of first-line treatment, axicabtagene ciloleucel lengthened event-free survival against salvage chemoimmunotherapy then transplant: median 8.3 against 2.0 months, 24-month rates 41% against 16%, hazard ratio 0.40 (95% CI 0.31 to 0.51).",
    outcome: { endpoint: "event-free-survival", timeOrigin: "randomization" },
    evidence: [
      { result: "zuma7-efs-hr-itt-2022", direction: "supports", inference: "randomized-comparison" },
      { result: "zuma7-efs-median-2022", direction: "supports", inference: "randomized-comparison", overlapNote: "Median event-free survival from the same analysis." },
      { result: "zuma7-efs-24m-itt-2022", direction: "supports", inference: "randomized-comparison", overlapNote: "24-month rates from the same analysis." },
    ],
  },
  {
    ...early, id: "dlbcl-zuma7-os", kind: "effect", intervention: AXI,
    statement: "Axicabtagene ciloleucel as second-line treatment improved overall survival: 4-year survival was 54.6% against 46.0% (hazard ratio 0.73, 95% CI 0.54 to 0.98), after an interim 2-year result of 61% against 52%.",
    outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
    evidence: [
      { result: "zuma7-os-hr-itt-2023", direction: "supports", inference: "randomized-comparison" },
      { result: "zuma7-os-4y-itt-2023", direction: "supports", inference: "rate-description", overlapNote: "Absolute 4-year survival from the same prespecified analysis." },
      { result: "zuma7-os-2y-interim-2022", direction: "supports", inference: "rate-description", overlapNote: "The earlier interim cut, kept so the claim states the sequence.", applicability: { immature: "An interim analysis, replaced by the 4-year follow-up.", superseded: "Replaced by the 4-year rates." } },
    ],
  },
  {
    ...eligible, id: "dlbcl-transform-efs", kind: "effect", intervention: LISO,
    statement: "For transplant candidates with primary refractory or early relapsed disease, lisocabtagene maraleucel lengthened event-free survival against salvage chemoimmunotherapy then transplant: median 29.5 against 2.4 months at the long-term analysis (hazard ratio 0.375, 95% CI 0.259 to 0.542), after 0.356 at the primary analysis and 0.35 at the interim analysis.",
    outcome: { endpoint: "event-free-survival", timeOrigin: "randomization" },
    evidence: [
      { result: "transform-efs-hr-3y-2025", direction: "supports", inference: "randomized-comparison", applicability: { analysis: "The 3-year report states its results descriptively." } },
      { result: "transform-efs-median-3y-2025", direction: "supports", inference: "randomized-comparison", overlapNote: "Median event-free survival from the same 3-year cut.", applicability: { analysis: "The 3-year report states its results descriptively." } },
      { result: "transform-efs-hr-primary-2023", direction: "supports", inference: "randomized-comparison", overlapNote: "The earlier primary-analysis cut of the same patients.", applicability: { superseded: "Replaced by the 3-year follow-up." } },
      { result: "transform-efs-hr-interim-2022", direction: "supports", inference: "randomized-comparison", overlapNote: "The earliest, interim cut of the same patients.", applicability: { immature: "An interim analysis, replaced by the primary and 3-year cuts.", superseded: "Replaced by the primary analysis and the 3-year follow-up." } },
    ],
  },
  {
    ...eligible, id: "dlbcl-transform-os", kind: "effect", intervention: LISO,
    statement: "Overall survival after lisocabtagene maraleucel was not significantly longer than after salvage chemoimmunotherapy then transplant (hazard ratio 0.757, 95% CI 0.481 to 1.191; 36-month survival 63% against 52%), in a trial where 66% of the standard-of-care arm crossed over to receive lisocabtagene maraleucel; a crossover-adjusted hazard ratio was 0.566 (95% CI 0.359 to 0.895).",
    outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
    evidence: [
      { result: "transform-os-hr-3y-2025", direction: "supports", inference: "randomized-comparison", applicability: { imprecise: "The interval includes no effect, which is the finding the claim states." } },
      { result: "transform-os-36m-3y-2025", direction: "supports", inference: "rate-description", overlapNote: "Absolute 36-month survival from the same cut." },
      { result: "transform-crossover-3y-2025", direction: "supports", inference: "rate-description", overlapNote: "How many of the standard-of-care arm received the experimental product, from the same cut.", applicability: { endpoint: "Reports treatment received, not survival; it supports the claim's statement about crossover.", confounded: "Counts a post-randomization event in one arm, not a comparison." } },
      { result: "transform-os-hr-crossover-adjusted-3y-2025", direction: "disputes", inference: "randomized-comparison", overlapNote: "A model-based estimate on the same data that disputes the unadjusted reading." },
    ],
  },
  {
    ...early, id: "dlbcl-belinda-efs", kind: "effect", intervention: TISA,
    statement: "Tisagenlecleucel did not lengthen event-free survival against salvage chemotherapy then transplant: median event-free survival was 3.0 months in both groups (hazard ratio 1.07, 95% CI 0.82 to 1.40).",
    outcome: { endpoint: "event-free-survival", timeOrigin: "randomization" },
    evidence: [
      { result: "belinda-efs-hr-itt-2022", direction: "supports", inference: "randomized-comparison", applicability: { imprecise: "The interval includes no effect, which is the finding the claim states." } },
      { result: "belinda-efs-median-2022", direction: "supports", inference: "randomized-comparison", overlapNote: "Median event-free survival from the same analysis." },
    ],
  },
  {
    ...early, id: "dlbcl-belinda-early-progression", kind: "rate", intervention: TISA,
    statement: "In BELINDA, 25.9% of patients given tisagenlecleucel had lymphoma progression at week 6 against 13.8% on standard care, and the median time from leukapheresis to infusion was 52 days.",
    outcome: { endpoint: "clinical-progression" },
    evidence: [
      { result: "belinda-week6-progression-2022", direction: "supports", inference: "rate-description" },
      { result: "belinda-manufacturing-interval-2022", direction: "supports", inference: "rate-description", overlapNote: "The interval that precedes the week-6 assessment in the same trial.", applicability: { endpoint: "Reports time to treatment, not progression; it supports the claim's statement about the wait." } },
    ],
  },
  {
    ...early, id: "dlbcl-second-line-car-t-class-efs", kind: "effect", intervention: [...AXI, ...LISO, ...TISA],
    statement: "A CD19 CAR T-cell product beat salvage chemoimmunotherapy with transplant on event-free survival for axicabtagene ciloleucel (hazard ratio 0.40) and lisocabtagene maraleucel (0.375) but not tisagenlecleucel (1.07, 95% CI 0.82 to 1.40), so the benefit is not a property of the class.",
    outcome: { endpoint: "event-free-survival", timeOrigin: "randomization" },
    evidence: [
      { result: "zuma7-efs-hr-itt-2022", direction: "supports", inference: "randomized-comparison",
        applicability: { intervention: "Tests axicabtagene ciloleucel alone; one of three products weighed in this class-level claim." } },
      { result: "transform-efs-hr-3y-2025", direction: "supports", inference: "randomized-comparison",
        applicability: { intervention: "Tests lisocabtagene maraleucel alone; one of three products weighed in this class-level claim.", analysis: "The 3-year report states its results descriptively." } },
      { result: "belinda-efs-hr-itt-2022", direction: "disputes", inference: "randomized-comparison",
        applicability: { intervention: "Tests tisagenlecleucel alone; disputes a class-wide effect." } },
    ],
  },
  {
    ...early, id: "dlbcl-second-line-car-t-class-os", kind: "effect", intervention: [...AXI, ...LISO, ...TISA],
    statement: "Overall survival improved with axicabtagene ciloleucel and not significantly with lisocabtagene maraleucel, where most of the control arm crossed over; BELINDA's abstract reports no survival result.",
    outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
    premises: ["dlbcl-zuma7-os", "dlbcl-transform-os"],
  },
  {
    ...early, id: "dlbcl-car-t-second-line-toxicity", kind: "safety", intervention: [...AXI, ...LISO],
    statement: "Grade 3 or higher cytokine release syndrome occurred in 6% and grade 3 or higher neurologic events in 21% of patients given axicabtagene ciloleucel in ZUMA-7, and grade 3 cytokine release syndrome in 1% and grade 3 neurological events in 4% of patients given lisocabtagene maraleucel in TRANSFORM; the two trials are not a head-to-head comparison.",
    outcome: { endpoint: "adverse-event" },
    evidence: [
      { result: "zuma7-crs-grade3plus-2022", direction: "supports", inference: "rate-description", applicability: { intervention: "Reports axicabtagene ciloleucel only; the claim also states lisocabtagene maraleucel's rates." } },
      { result: "zuma7-neuro-grade3plus-2022", direction: "supports", inference: "rate-description", overlapNote: "Neurologic events among the same axicabtagene ciloleucel patients.", applicability: { intervention: "Reports axicabtagene ciloleucel only." } },
      { result: "transform-crs-grade3-2022", direction: "supports", inference: "rate-description", applicability: { intervention: "Reports lisocabtagene maraleucel only.", superseded: "The 3-year report states safety was consistent with this earlier cut and prints no new rates." } },
      { result: "transform-neuro-grade3-2022", direction: "supports", inference: "rate-description", overlapNote: "Neurological events among the same lisocabtagene maraleucel patients.", applicability: { intervention: "Reports lisocabtagene maraleucel only." } },
    ],
  },
];
