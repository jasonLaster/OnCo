import type { ClaimInput } from "@/lib/reasoning/argument";
import { NADINA_REGIMEN, S1801_REGIMEN } from "./bindings";
import { MEL_III_MACRO } from "./situations";

/**
 * Treatment before surgery for macroscopic stage III melanoma: NADINA (two cycles of ipilimumab plus nivolumab, then
 * adjuvant treatment only for those without a major pathological response, against surgery then a year of nivolumab)
 * and SWOG S1801 (three doses of pembrolizumab before surgery and 15 after, against 18 after). Each trial compares a
 * strategy, not a drug: the control arm of each is the same drug class given only after surgery.
 */
const SAME_TRIAL = "Another estimate from the same randomized patients: a landmark rate beside the hazard ratio, not a second trial.";
const S1801_STAGE = "S1801 also enrolled resectable stage IV disease (IIIB to IVC); the abstract does not give the stage III estimate.";
const S1801_PRIMARY = "Mucosal and acral melanoma were eligible (registry NCT03698019); uveal was not.";

export const perioperativeClaims: ClaimInput[] = [
  {
    id: "mel-nadina-efs",
    statement: "For resectable, macroscopic stage III melanoma, two cycles of ipilimumab plus nivolumab before surgery, with adjuvant treatment only for those who did not have a major pathological response, lengthened event-free survival against surgery followed by 12 cycles of adjuvant nivolumab (NADINA hazard ratio 0.32, 99.9% CI 0.15 to 0.66; 12-month event-free survival 83.7% against 57.2%), at a median follow-up of 9.9 months.",
    kind: "effect",
    situation: MEL_III_MACRO,
    outcome: { endpoint: "event-free-survival" },
    intervention: ["ipilimumab", "nivolumab"],
    comparator: ["nivolumab"],
    regimen: NADINA_REGIMEN,
    evidence: [
      { result: "nadina-efs-hr-2024", direction: "supports", inference: "randomized-comparison",
        applicability: {} },
      { result: "nadina-efs-12m-2024", direction: "supports", inference: "randomized-comparison", overlapNote: SAME_TRIAL,
        applicability: {} },
    ],
  },
  {
    id: "mel-nadina-response-adapted",
    statement: "In NADINA's neoadjuvant group, 59.0% had a major pathological response and went without further treatment; 12-month recurrence-free survival was 95.1% after a major pathological response, 76.1% after a partial response and 57.0% after no response.",
    kind: "rate",
    situation: MEL_III_MACRO,
    intervention: ["ipilimumab", "nivolumab"],
    evidence: [
      { result: "nadina-mpr-2024", direction: "supports", inference: "rate-description" },
      { result: "nadina-rfs-12m-by-response-2024", direction: "supports", inference: "prognostic-association",
        overlapNote: "The same neoadjuvant arm, grouped by the response the first line counts: it adds what each response class went on to, not a second cohort.",
        applicability: {} },
    ],
  },
  {
    id: "mel-nadina-toxicity",
    statement: "Grade 3 or higher adverse events related to systemic treatment occurred in 29.7% of NADINA's neoadjuvant group against 14.7% of its adjuvant nivolumab group.",
    kind: "safety",
    situation: MEL_III_MACRO,
    intervention: ["ipilimumab", "nivolumab"],
    comparator: ["nivolumab"],
    regimen: NADINA_REGIMEN,
    evidence: [{ result: "nadina-grade3-ae-2024", direction: "supports", inference: "randomized-comparison" }],
  },
  {
    id: "mel-s1801-efs",
    statement: "Pembrolizumab given before and after surgery lengthened event-free survival against the same drug given only after surgery (S1801 log-rank P = 0.004; 2-year event-free survival 72% against 49%), at a median follow-up of 14.7 months.",
    kind: "effect",
    situation: MEL_III_MACRO,
    outcome: { endpoint: "event-free-survival" },
    intervention: ["pembrolizumab"],
    comparator: ["pembrolizumab"],
    regimen: S1801_REGIMEN,
    evidence: [
      { result: "s1801-efs-2y-2023", direction: "supports", inference: "randomized-comparison",
        applicability: { clinicalStage: S1801_STAGE, melanomaPrimary: S1801_PRIMARY } },
      { result: "s1801-efs-logrank-2023", direction: "supports", inference: "randomized-comparison", overlapNote: "The test over the whole curve for the same patients; the abstract gives no hazard ratio.",
        applicability: { clinicalStage: S1801_STAGE, melanomaPrimary: S1801_PRIMARY } },
    ],
  },
  {
    id: "mel-s1801-toxicity",
    statement: "Treatment-related adverse events of grade 3 or higher occurred in 12% with pembrolizumab before and after surgery against 14% with pembrolizumab after surgery only (S1801).",
    kind: "safety",
    situation: MEL_III_MACRO,
    intervention: ["pembrolizumab"],
    comparator: ["pembrolizumab"],
    regimen: S1801_REGIMEN,
    evidence: [
      { result: "s1801-grade3-trae-2023", direction: "supports", inference: "randomized-comparison",
        applicability: { clinicalStage: S1801_STAGE, melanomaPrimary: S1801_PRIMARY } },
    ],
  },
  {
    id: "mel-neoadjuvant-choice-cross-trial",
    statement: "Choosing between NADINA's ipilimumab plus nivolumab and S1801's pembrolizumab before surgery rests on reading two trials side by side: they differ in drugs, in number of doses, in whether adjuvant treatment follows a good response, in stage IV eligibility and in follow-up, and no randomized trial has compared them.",
    kind: "translation",
    situation: MEL_III_MACRO,
    intervention: ["ipilimumab", "nivolumab"],
    comparator: ["pembrolizumab"],
    premises: ["mel-nadina-efs", "mel-s1801-efs", "mel-no-rct-nadina-vs-s1801"],
    assumptions: [
      {
        id: "adjuvant-pd1-arms-exchangeable",
        kind: "exposure-equivalence",
        statement: "Two trials whose control arms were both a year of adjuvant PD-1 antibody (nivolumab in NADINA and pembrolizumab in S1801) can be compared indirectly through those arms despite different neoadjuvant drugs, schedules, and response-adapted adjuvant rules.",
        from: ["mel-nadina-efs", "mel-s1801-efs"],
        bridges: ["comparator", "intervention"],
        carries: "relative-effect",
        failsTo: "unknown-direction",
        untestedPer: "mel-no-rct-nadina-vs-s1801",
      },
      {
        id: "s1801-broader-population-matches-stage-iii",
        kind: "effect-homogeneity",
        statement: "S1801's event-free survival effect across resectable stage IIIB to IVC and mucosal or acral melanoma holds in cutaneous or unknown-primary stage III disease.",
        from: ["mel-s1801-efs"],
        bridges: ["clinicalStage", "melanomaPrimary"],
        carries: "relative-effect",
        failsTo: "unknown-direction",
        untestedPer: "mel-no-rct-nadina-vs-s1801",
      },
    ],
  },
];
