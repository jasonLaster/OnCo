import type { ClaimInput } from "@/lib/reasoning/argument";
import { ADJUVANT } from "./situations";

/**
 * Adjuvant immune checkpoint inhibitors after nephrectomy: one trial with a disease-free survival and an overall survival
 * benefit (KEYNOTE-564, three data cuts) against three that found none (IMmotion010, CheckMate 914 parts A and B). Each
 * claim cites the latest cut that reports its figure; earlier cuts are linked by `supersedes`.
 */
const SAME_TRIAL = "The same randomized trial: a second view of one comparison, not a second trial.";
const INTERIM_5Y = "Fourth prespecified interim analysis; the primary end point, disease-free survival, is investigator-assessed.";

export const adjuvantClaims: ClaimInput[] = [
  {
    id: "rcc-adj-pembrolizumab-dfs",
    statement: "After nephrectomy for clear-cell renal cell carcinoma at increased risk of recurrence, a year of adjuvant pembrolizumab lowered the hazard of recurrence or death compared with placebo (KEYNOTE-564 five-year report, hazard ratio 0.71, 95% CI 0.59 to 0.86), and estimated 5-year disease-free survival was 60.9% against 52.2%.",
    kind: "effect",
    situation: ADJUVANT,
    outcome: { endpoint: "disease-free-survival" },
    intervention: ["pembrolizumab"],
    evidence: [
      { result: "kn564-dfs-hr-itt-2026", direction: "supports", inference: "randomized-comparison", applicability: { immature: INTERIM_5Y } },
      { result: "kn564-dfs-5y-itt-2026", direction: "supports", inference: "randomized-comparison", applicability: { immature: INTERIM_5Y }, overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "rcc-adj-pembrolizumab-os",
    statement: "Overall survival was longer with adjuvant pembrolizumab than with placebo (KEYNOTE-564 five-year report, hazard ratio 0.66, 95% CI 0.48 to 0.90), with estimated 5-year overall survival of 87.7% against 82.3% and median survival not reached in either arm; the hazard ratio was 0.62 (95% CI 0.44 to 0.87) at the 57.2-month analysis.",
    kind: "effect",
    situation: ADJUVANT,
    outcome: { endpoint: "overall-survival" },
    intervention: ["pembrolizumab"],
    evidence: [
      { result: "kn564-os-hr-itt-2026", direction: "supports", inference: "randomized-comparison",
        applicability: { immature: "Fourth prespecified interim analysis; overall survival is the key secondary end point and median survival was not reached in either arm." } },
      { result: "kn564-os-5y-itt-2026", direction: "supports", inference: "randomized-comparison",
        applicability: { immature: "Fourth prespecified interim analysis; overall survival is the key secondary end point and median survival was not reached in either arm." }, overlapNote: SAME_TRIAL },
      { result: "kn564-os-hr-itt-2024", direction: "supports", inference: "randomized-comparison",
        applicability: {
          superseded: "Cited for the interim trajectory only; the 70-month report supersedes it.",
          immature: "Third prespecified interim analysis, the first at which the overall survival comparison was significant.",
        }, overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "rcc-adj-pembrolizumab-toxicity",
    statement: "Adjuvant pembrolizumab caused more serious harm than placebo: serious adverse events of any cause occurred in 20.7% against 11.5%, and grade 3 or 4 adverse events related to treatment in 18.6% against 1.2% (KEYNOTE-564 overall survival report).",
    kind: "safety",
    situation: ADJUVANT,
    outcome: { endpoint: "adverse-event" },
    intervention: ["pembrolizumab"],
    evidence: [
      { result: "kn564-grade34-related-ae-2024", direction: "supports", inference: "randomized-comparison", applicability: {},
        overlapNote: "Two adverse-event definitions counted in the same participants: a second view of one safety comparison." },
      { result: "kn564-serious-ae-2024", direction: "supports", inference: "randomized-comparison", applicability: {},
        overlapNote: "Two adverse-event definitions counted in the same participants: a second view of one safety comparison." },
    ],
  },
  {
    id: "rcc-adj-atezolizumab-no-dfs-benefit",
    statement: "A year of adjuvant atezolizumab did not improve disease-free survival over placebo after nephrectomy for renal cell carcinoma at increased risk of recurrence (IMmotion010: hazard ratio 0.93, 95% CI 0.75 to 1.15, p = 0.5, at a median follow-up of 44.7 months).",
    kind: "effect",
    situation: ADJUVANT,
    outcome: { endpoint: "disease-free-survival" },
    intervention: ["atezolizumab"],
    evidence: [
      { result: "imm010-dfs-hr-itt-2022", direction: "supports", inference: "randomized-comparison",
        applicability: {
          rccHistology: "Admitted renal cell carcinoma with a component of either clear cell or sarcomatoid histology, so tumours without clear-cell histology were eligible.",
          imprecise: "The interval includes no effect: the trial found no evidence of benefit, not evidence of none; a hazard ratio of 0.75 remains within it.",
        } },
    ],
  },
  {
    id: "rcc-adj-nivolumab-ipilimumab-no-dfs-benefit",
    statement: "Adjuvant nivolumab plus ipilimumab did not improve disease-free survival over placebo after nephrectomy for localised clear-cell renal cell carcinoma at high risk of relapse (CheckMate-914 part A: hazard ratio 0.92, 95% CI 0.71 to 1.19, p = 0.53).",
    kind: "effect",
    situation: ADJUVANT,
    outcome: { endpoint: "disease-free-survival" },
    intervention: ["nivolumab", "ipilimumab"],
    evidence: [
      { result: "cm914a-dfs-hr-itt-2023", direction: "supports", inference: "randomized-comparison",
        applicability: { imprecise: "The interval includes no effect: the trial found no evidence of benefit, not evidence of none; a hazard ratio of 0.71 remains within it." } },
    ],
  },
  {
    id: "rcc-adj-nivolumab-ipilimumab-toxicity",
    statement: "Adjuvant nivolumab plus ipilimumab caused more serious harm than placebo: grade 3 to 5 adverse events occurred in 155 of 404 treated patients against 42 of 407 given placebo (CheckMate-914 part A).",
    kind: "safety",
    situation: ADJUVANT,
    outcome: { endpoint: "adverse-event" },
    intervention: ["nivolumab", "ipilimumab"],
    evidence: [
      { result: "cm914a-grade3-5-ae-2023", direction: "supports", inference: "randomized-comparison", applicability: {} },
    ],
  },
  {
    id: "rcc-adj-nivolumab-no-dfs-benefit",
    statement: "Adjuvant nivolumab alone did not improve disease-free survival over placebo after nephrectomy for localised renal cell carcinoma at high risk of recurrence (CheckMate-914 part B: hazard ratio 0.87, 95% CI 0.62 to 1.21, p = 0.4); 18-month disease-free survival was 78.4% against 75.4%.",
    kind: "effect",
    situation: ADJUVANT,
    outcome: { endpoint: "disease-free-survival" },
    intervention: ["nivolumab"],
    evidence: [
      { result: "cm914b-dfs-hr-itt-2025", direction: "supports", inference: "randomized-comparison",
        applicability: { imprecise: "The interval includes no effect: the trial found no evidence of benefit, not evidence of none; the median follow-up of 27.0 months was short." } },
      { result: "cm914b-dfs-18m-itt-2025", direction: "supports", inference: "randomized-comparison", applicability: {}, overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "rcc-adj-checkpoint-class-dfs",
    statement: "After nephrectomy, adjuvant PD-1 or PD-L1 blockade lowered the hazard of recurrence or death with pembrolizumab (KEYNOTE-564 hazard ratio 0.71, 95% CI 0.59 to 0.86) but not with atezolizumab (IMmotion010 0.93, 95% CI 0.75 to 1.15), nivolumab plus ipilimumab (CheckMate-914 part A 0.92, 95% CI 0.71 to 1.19) or nivolumab alone (part B 0.87, 95% CI 0.62 to 1.21), so the benefit is not a property of the class.",
    kind: "effect",
    situation: ADJUVANT,
    outcome: { endpoint: "disease-free-survival" },
    intervention: ["pembrolizumab", "atezolizumab", "nivolumab", "ipilimumab"],
    evidence: [
      { result: "kn564-dfs-hr-itt-2026", direction: "supports", inference: "randomized-comparison",
        applicability: { intervention: "Tests pembrolizumab alone; one of four regimens weighed in this class-level claim.", immature: INTERIM_5Y } },
      { result: "imm010-dfs-hr-itt-2022", direction: "disputes", inference: "randomized-comparison",
        applicability: {
          intervention: "Tests atezolizumab alone, a PD-L1 antibody; disputes a class-wide effect.",
          rccHistology: "Admitted renal cell carcinoma with a component of either clear cell or sarcomatoid histology, so tumours without clear-cell histology were eligible.",
        } },
      { result: "cm914a-dfs-hr-itt-2023", direction: "disputes", inference: "randomized-comparison",
        applicability: { intervention: "Tests nivolumab plus ipilimumab, which adds a CTLA-4 antibody; disputes a class-wide effect." } },
      { result: "cm914b-dfs-hr-itt-2025", direction: "disputes", inference: "randomized-comparison",
        applicability: { intervention: "Tests nivolumab alone; disputes a class-wide effect." } },
    ],
  },
];
