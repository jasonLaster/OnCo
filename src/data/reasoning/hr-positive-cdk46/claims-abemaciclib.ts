import type { ClaimInput, EvidenceLine } from "@/lib/reasoning/argument";
import { COHORT_2_READER, KI67_LOW, NODE_POSITIVE, RESIDUAL_AFTER_NAC } from "./situations";

/**
 * Abemaciclib for two years with endocrine therapy after surgery: monarchE, open-label, six data cuts from 2020 to
 * 2026. Each claim cites the latest cut that reports its figure; earlier cuts are linked by `supersedes`, so a claim
 * that rested only on an old one would fail the build.
 */
const SAME_TRIAL = "The same randomized trial: a second view of one comparison, not a second trial.";

const cohort2: EvidenceLine = {
  result: "monarche-idfs-hr-cohort2-2024", direction: "disputes", inference: "randomized-subgroup", applicability: {},
  overlapNote: "Cohort 2 contributed to monarchE overall. Among patients with one to three positive nodes who qualified through high Ki-67 alone, the interval includes no effect.",
};
export const monarchESubgroups: EvidenceLine[] = [
  {
    result: "monarche-idfs-hr-nac-ypn-1-3-2022", direction: "disputes", inference: "randomized-subgroup",
    applicability: {
      analysis: "Exploratory analysis of patients who had chemotherapy before surgery.",
      subgroup: "The split by number of positive nodes at surgery was not prespecified.",
    },
    overlapNote: "These patients were part of monarchE. For those with one to three positive nodes left at surgery, the interval includes no effect.",
  },
  cohort2,
];

export const abemaciclibClaims: ClaimInput[] = [
  {
    id: "hrpos-abemaciclib-idfs-node-positive",
    statement: "In node-positive, high-risk disease, adding two years of abemaciclib to endocrine therapy lowered the hazard of invasive recurrence or death (monarchE 7-year report, hazard ratio 0.734, 95% CI 0.657 to 0.820), and 7-year invasive disease-free survival was 77.4% against 70.9%.",
    kind: "effect",
    situation: NODE_POSITIVE,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["abemaciclib"],
    evidence: [
      { result: "monarche-idfs-hr-itt-2026", direction: "supports", inference: "randomized-comparison", applicability: {} },
      { result: "monarche-idfs-7y-itt-2026", direction: "supports", inference: "randomized-comparison", applicability: {}, overlapNote: SAME_TRIAL },
      ...monarchESubgroups,
    ],
  },
  {
    id: "hrpos-abemaciclib-idfs-earlier-landmarks",
    statement: "Across earlier monarchE landmarks, invasive disease-free survival with and without abemaciclib was 92.2% against 88.7% at 2 years, 85.8% against 79.4% at 4 years, and 83.6% against 76% at 5 years, showing the absolute separation widening after treatment stopped.",
    kind: "effect",
    situation: NODE_POSITIVE,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["abemaciclib"],
    evidence: [
      { result: "monarche-idfs-5y-itt-2024", direction: "supports", inference: "randomized-comparison", applicability: {} },
      { result: "monarche-idfs-4y-itt-2023", direction: "supports", inference: "randomized-comparison", applicability: {}, overlapNote: SAME_TRIAL },
      { result: "monarche-idfs-2y-itt-2020", direction: "supports", inference: "randomized-comparison",
        applicability: { immature: "Preplanned efficacy interim analysis; cited only for the 2-year landmark alongside the 4- and 5-year landmarks." }, overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "hrpos-abemaciclib-os-node-positive",
    statement: "Abemaciclib lowered the hazard of death in monarchE (primary overall survival report at 76.2 months median follow-up, hazard ratio 0.842, 95% CI 0.722 to 0.981), with 7-year overall survival of 86.8% against 85.0%, after an earlier interim analysis whose interval still included no effect (0.903).",
    kind: "effect",
    situation: NODE_POSITIVE,
    outcome: { endpoint: "overall-survival" },
    intervention: ["abemaciclib"],
    evidence: [
      { result: "monarche-os-hr-itt-2026", direction: "supports", inference: "randomized-comparison", applicability: {} },
      { result: "monarche-os-7y-itt-2026", direction: "supports", inference: "randomized-comparison", applicability: {}, overlapNote: SAME_TRIAL },
      { result: "monarche-os-hr-itt-2024", direction: "supports", inference: "randomized-comparison",
        applicability: {
          superseded: "Cited for the interim trajectory only; the 76.2-month primary overall survival report supersedes it.",
          imprecise: "At that earlier interim cut the confidence interval (0.749 to 1.088) still crossed 1.",
          immature: "Preplanned overall survival interim analysis before the primary survival boundary was met.",
        }, overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "hrpos-abemaciclib-cohort-2",
    statement: "For one to three nodes with a Ki-67 of 20% or more and no other high-risk feature (monarchE cohort 2, 517 patients), the invasive disease-free survival hazard ratio was 0.827 (0.484 to 1.414): too few patients to show an effect or to rule one out.",
    kind: "effect",
    situation: COHORT_2_READER,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["abemaciclib"],
    evidence: [
      { result: "monarche-idfs-hr-cohort2-2024", direction: "supports", inference: "randomized-subgroup",
        applicability: { imprecise: "The interval runs from 0.484 to 1.414; the authors call cohort 2 immature. A planner who applies the whole-trial hazard ratio to this reader borrows precision this cohort does not have." } },
    ],
  },
  {
    id: "hrpos-abemaciclib-benefit-regardless-of-ki67",
    statement: "Ki-67 did not pick out who benefited from abemaciclib: in monarchE cohort 1 the invasive disease-free survival hazard ratio was 0.643 (0.530 to 0.781) with a Ki-67 of 20% or more and 0.662 (0.522 to 0.839) below it.",
    kind: "effect",
    situation: NODE_POSITIVE,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["abemaciclib"],
    evidence: [
      { result: "monarche-idfs-hr-cohort1-ki67-high-2024", direction: "supports", inference: "randomized-subgroup", applicability: {} },
      { result: "monarche-idfs-hr-cohort1-ki67-low-2024", direction: "supports", inference: "randomized-subgroup", applicability: {},
        overlapNote: "The other Ki-67 group in cohort 1 had a similar estimate of benefit." },
      { ...cohort2, overlapNote: "Cohort 2 was a separate group in the same trial. Its interval includes no effect, so the cohort 1 comparison cannot establish benefit for people who qualified through high Ki-67 alone." },
    ],
  },
  {
    id: "hrpos-abemaciclib-idfs-ki67-low",
    statement: "For node-positive disease with a Ki-67 below 20%, abemaciclib's invasive disease-free survival hazard ratio was 0.662 (0.522 to 0.839) in monarchE cohort 1.",
    kind: "effect",
    situation: KI67_LOW,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["abemaciclib"],
    evidence: [
      { result: "monarche-idfs-hr-cohort1-ki67-low-2024", direction: "supports", inference: "randomized-subgroup", applicability: {} },
    ],
  },
  {
    id: "hrpos-abemaciclib-idfs-residual-after-nac",
    statement: "After neoadjuvant chemotherapy, abemaciclib lowered the hazard of invasive recurrence in monarchE's exploratory subgroup (hazard ratio 0.61, 95% CI 0.47 to 0.80, from the primary outcome analysis), with 0.57 (0.41 to 0.81) for four or more positive nodes at surgery and 0.73 (0.43 to 1.23) for one to three.",
    kind: "effect",
    situation: RESIDUAL_AFTER_NAC,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["abemaciclib"],
    evidence: [
      { result: "monarche-idfs-hr-nac-2022", direction: "supports", inference: "randomized-subgroup",
        applicability: {
          pathologicResponse: "Defined by receipt of neoadjuvant chemotherapy rather than residual disease alone; 1.6% had no residual invasive cancer in the breast.",
          analysis: "Prespecified exploratory analysis from the primary outcome cut at 19 months median follow-up, not powered or alpha-controlled.",
        } },
      { result: "monarche-idfs-hr-nac-ypn-4plus-2022", direction: "supports", inference: "randomized-subgroup",
        applicability: {
          subgroup: "Residual-node breakdown within the neoadjuvant group was not prespecified; pre- and post-chemotherapy tumour data were incomplete.",
          analysis: "Unadjusted exploratory subgroup analysis at 19 months median follow-up.",
        }, overlapNote: SAME_TRIAL },
      { result: "monarche-idfs-hr-nac-ypn-1-3-2022", direction: "supports", inference: "randomized-subgroup",
        applicability: {
          imprecise: "The 95% CI (0.43 to 1.23) includes no effect in this smaller residual-node subgroup.",
          subgroup: "Residual-node breakdown within the neoadjuvant group was not prespecified.",
          analysis: "Unadjusted exploratory subgroup analysis at 19 months median follow-up.",
        }, overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "hrpos-abemaciclib-toxicity",
    statement: "Abemaciclib raised grade 3 or worse adverse events from 16.3% to 49.7% in monarchE, mostly low blood counts; grade 3 or 4 diarrhoea affected 218 of 2791 against 6 of 2800, venous thromboembolism 2.5% against 0.6%, and 18.5% stopped treatment for adverse events.",
    kind: "safety",
    situation: NODE_POSITIVE,
    intervention: ["abemaciclib"],
    evidence: [
      { result: "monarche-grade3plus-ae-2022", direction: "supports", inference: "randomized-comparison", applicability: {} },
      { result: "monarche-diarrhoea-grade3-4-2023", direction: "supports", inference: "randomized-comparison", applicability: {}, overlapNote: SAME_TRIAL },
      { result: "monarche-vte-2022", direction: "supports", inference: "randomized-comparison", applicability: {}, overlapNote: SAME_TRIAL },
      { result: "monarche-ae-discontinuation-2022", direction: "supports", inference: "rate-description", applicability: {}, overlapNote: SAME_TRIAL },
    ],
  },
];
