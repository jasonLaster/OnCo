import type { ClaimInput } from "@/lib/reasoning/argument";
import { RESIDUAL_AFTER_IO, STAGE_II_III_TNBC } from "./situations";

/**
 * What KEYNOTE-522 says about people left with residual disease. The trial randomized before neoadjuvant treatment, so
 * every result by residual cancer burden compares arms within classes the treatment helped form, and every rate runs
 * from randomization, about six months before surgery.
 */
const KN522_PHASE = "KEYNOTE-522 randomized before neoadjuvant treatment; the class was assigned at surgery.";
const KN522_IO = "Both arms are counted: pembrolizumab is the comparison, not a condition of the population.";
const POST_RANDOMIZATION = "RCB class is an outcome of the neoadjuvant phase, and pembrolizumab moved people between classes; the arms within a class are not randomized groups.";
const EXPLORATORY_NO_ALPHA = "The RCB analysis is a prespecified exploratory endpoint without alpha control; RCB is determined after randomization and cannot isolate the adjuvant pembrolizumab phase.";
const FROM_RANDOMIZATION = "Measured from randomization, before about 24 weeks of neoadjuvant treatment and surgery; a planner standing at surgery must discount the events already past.";
// A sentence of a trial's abstract that no result holds, quoted whole as the aid for triple-negative disease after
// chemotherapy quotes it (read on PubMed on 12 December 2026). It carries no estimate of its own and does not change
// how the claim is graded.
const abstract = (label: string, pmid: string, text: string, inference: "randomized-comparison" | "prognostic-association" = "randomized-comparison") => ({
  quote: { label: `${label}, abstract`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, checkedOn: "2026-12-12", text },
  direction: "supports" as const, inference,
});

export const pembrolizumabClaims: ClaimInput[] = [
  {
    id: "pembrolizumab-os-5y-whole-trial",
    statement: "In KEYNOTE-522, estimated overall survival at 60 months was 86.6% (95% CI 84.0 to 88.8) with pembrolizumab plus chemotherapy and 81.7% (95% CI 77.5 to 85.2) with placebo plus chemotherapy (P = 0.002), counted across everyone randomized, complete response and residual disease together, so it does not show what pembrolizumab adds in residual disease alone.",
    kind: "effect",
    situation: STAGE_II_III_TNBC,
    outcome: { endpoint: "overall-survival" },
    intervention: ["pembrolizumab"],
    evidence: [
      { result: "keynote-522-os-60m-itt", direction: "supports", inference: "randomized-comparison",
        applicability: {} },
      abstract("Schmid et al., KEYNOTE-522 overall survival (NEJM 2024)", "39282906",
        "After definitive surgery, patients received adjuvant pembrolizumab (pembrolizumab-chemotherapy group) or placebo (placebo-chemotherapy group) every 3 weeks for up to nine cycles."),
      abstract("Schmid et al., KEYNOTE-522 overall survival (NEJM 2024)", "39282906",
        "We randomly assigned, in a 2:1 ratio, patients with previously untreated stage II or III triple-negative breast cancer to receive neoadjuvant therapy with four cycles of pembrolizumab (at a dose of 200 mg) or placebo every 3 weeks plus paclitaxel and carboplatin, followed by four cycles of pembrolizumab or placebo plus doxorubicin-cyclophosphamide or epirubicin-cyclophosphamide."),
    ],
  },
  {
    id: "pembrolizumab-efs-rcb2",
    statement: "Among KEYNOTE-522 patients left with RCB-II, 36-month event-free survival was 75.7% with pembrolizumab and 55.9% with placebo (hazard ratio 0.52, 95% CI 0.32 to 0.82), a comparison within a group formed after randomization.",
    kind: "effect",
    situation: { ...RESIDUAL_AFTER_IO, pathologicResponse: ["rcb-ii"] },
    outcome: { endpoint: "event-free-survival" },
    intervention: ["pembrolizumab"],
    evidence: [
      { result: "keynote-522-efs-hr-rcb2", direction: "supports", inference: "randomized-subgroup",
        applicability: { phase: KN522_PHASE, neoadjuvantImmunotherapy: KN522_IO, "post-randomization": POST_RANDOMIZATION, analysis: EXPLORATORY_NO_ALPHA } },
      { result: "keynote-522-efs-36m-rcb2", direction: "supports", inference: "randomized-subgroup",
        applicability: { phase: KN522_PHASE, neoadjuvantImmunotherapy: KN522_IO, "post-randomization": POST_RANDOMIZATION, analysis: EXPLORATORY_NO_ALPHA },
        overlapNote: "The landmark rates behind the same hazard ratio; cited for the absolute difference." },
    ],
  },
  {
    id: "pembrolizumab-no-signal-rcb3",
    statement: "In RCB-III, KEYNOTE-522 showed no event-free survival advantage for pembrolizumab (hazard ratio 1.24, 95% CI 0.69 to 2.23; 36-month event-free survival 26.2% against 34.6%).",
    kind: "effect",
    situation: { ...RESIDUAL_AFTER_IO, pathologicResponse: ["rcb-iii"] },
    outcome: { endpoint: "event-free-survival" },
    intervention: ["pembrolizumab"],
    evidence: [
      { result: "keynote-522-efs-hr-rcb3", direction: "supports", inference: "randomized-subgroup",
        applicability: { phase: KN522_PHASE, neoadjuvantImmunotherapy: KN522_IO, "post-randomization": POST_RANDOMIZATION, analysis: EXPLORATORY_NO_ALPHA,
          imprecise: "Few patients (66) and a wide interval: no advantage is shown, and neither harm nor a modest benefit is excluded." } },
      { result: "keynote-522-efs-36m-rcb3", direction: "supports", inference: "randomized-subgroup",
        applicability: { phase: KN522_PHASE, neoadjuvantImmunotherapy: KN522_IO, "post-randomization": POST_RANDOMIZATION, analysis: EXPLORATORY_NO_ALPHA },
        overlapNote: "The landmark rates behind the same hazard ratio." },
    ],
  },
  {
    id: "residual-after-io-prognosis",
    statement: "After neoadjuvant pembrolizumab, residual disease carries a high and early risk: in KEYNOTE-522's pembrolizumab arm, 36-month event-free survival was 75.7% in RCB-II and 26.2% in RCB-III, and 74.9% of the events by 48 months in residual disease were early recurrences, which the authors count from randomization.",
    kind: "prognosis",
    situation: RESIDUAL_AFTER_IO,
    outcome: { endpoint: "event-free-survival", timeOrigin: "surgery" },
    evidence: [
      { result: "keynote-522-efs-36m-rcb2", direction: "supports", inference: "rate-description",
        applicability: { phase: KN522_PHASE, neoadjuvantImmunotherapy: "The rate cited is the pembrolizumab arm's; the result holds both arms.",
          timeOrigin: FROM_RANDOMIZATION, analysis: EXPLORATORY_NO_ALPHA } },
      { result: "keynote-522-efs-36m-rcb3", direction: "supports", inference: "rate-description",
        applicability: { phase: KN522_PHASE, neoadjuvantImmunotherapy: "The rate cited is the pembrolizumab arm's; the result holds both arms.",
          timeOrigin: FROM_RANDOMIZATION, analysis: EXPLORATORY_NO_ALPHA } },
      { result: "licata-keynote-522-early-share-of-48m-events-rd", direction: "supports", inference: "rate-description",
        applicability: { timeOrigin: FROM_RANDOMIZATION, analysis: "Read by the authors from published Kaplan-Meier curves, not from patient data.",
          subgroup: "Residual disease in the pembrolizumab arm: a group formed by response." } },
      { result: "licata-keynote-522-efs-events-48m-rd", direction: "supports", inference: "rate-description",
        applicability: { timeOrigin: FROM_RANDOMIZATION, analysis: "Read from published curves.", subgroup: "Residual disease in the pembrolizumab arm." },
        overlapNote: "The same curve's cumulative event rate, for the denominator of the early share." },
    ],
  },
  {
    id: "adjuvant-avelumab-residual-without-io",
    statement: "For residual triple-negative disease after chemotherapy, adjuvant avelumab did not significantly improve disease-free survival in A-BRAVE's residual-disease stratum (hazard ratio 0.80, 95% CI 0.58 to 1.10), though overall survival across the trial was longer in a descriptive analysis (hazard ratio 0.66, 95% CI 0.45 to 0.97).",
    kind: "effect",
    situation: { ...RESIDUAL_AFTER_IO, neoadjuvantImmunotherapy: ["not-given"] },
    intervention: ["avelumab"],
    evidence: [
      { result: "a-brave-dfs-hr-stratum-b", direction: "supports", inference: "randomized-subgroup",
        applicability: { neoadjuvantImmunotherapy: "The result does not record prior immunotherapy.", clinicalStage: "Not restricted in the result.",
          imprecise: "The interval includes no effect; the co-primary test was not met." } },
      { result: "a-brave-os-hr", direction: "supports", inference: "randomized-comparison",
        applicability: { neoadjuvantImmunotherapy: "The result does not record prior immunotherapy.", clinicalStage: "Not restricted in the result.",
          phase: "Both strata: after upfront surgery (stratum A) and after neoadjuvant chemotherapy (stratum B).", pathologicResponse: "Stratum A had no neoadjuvant treatment to respond to." },
        overlapNote: "Same trial; overall survival is a secondary endpoint, described by the authors as descriptive." },
    ],
  },
  {
    id: "avelumab-os-descriptive-residual-without-io",
    statement: "Across A-BRAVE, overall survival was longer with adjuvant avelumab than with observation in an analysis the authors call descriptive (hazard ratio 0.66, 95% CI 0.45 to 0.97; 3-year overall survival 84.8% against 76.3%), not tested in the residual-disease stratum alone.",
    kind: "effect",
    situation: { ...RESIDUAL_AFTER_IO, neoadjuvantImmunotherapy: ["not-given"] },
    outcome: { endpoint: "overall-survival" },
    intervention: ["avelumab"],
    evidence: [
      { result: "a-brave-os-hr", direction: "supports", inference: "randomized-comparison",
        applicability: { neoadjuvantImmunotherapy: "The result does not record prior immunotherapy.", clinicalStage: "Not restricted in the result.",
          phase: "Both strata: after upfront surgery (stratum A) and after neoadjuvant chemotherapy (stratum B).", pathologicResponse: "Stratum A had no neoadjuvant treatment to respond to." } },
      { result: "a-brave-os-3y", direction: "supports", inference: "rate-description",
        applicability: { neoadjuvantImmunotherapy: "The result does not record prior immunotherapy.", clinicalStage: "Not restricted in the result.",
          phase: "Both strata: after upfront surgery (stratum A) and after neoadjuvant chemotherapy (stratum B).", pathologicResponse: "Stratum A had no neoadjuvant treatment to respond to." },
        overlapNote: "The landmark rates behind the same hazard ratio; cited for the absolute difference." },
    ],
  },
  {
    id: "checkpoint-instead-of-capecitabine-residual-without-io",
    statement: "Before neoadjuvant immunotherapy was standard, replacing capecitabine with nivolumab plus ipilimumab did not demonstrate an improvement in disease-free survival before early termination (BREASTIMMUNE-03 hazard ratio 0.84, 95% CI 0.45 to 1.59) and caused more grade 3 or higher immune-related adverse events (21 of 45 against 0 of 50).",
    kind: "effect",
    situation: { ...RESIDUAL_AFTER_IO, neoadjuvantImmunotherapy: ["not-given"], pathologicResponse: ["rcb-ii", "rcb-iii"] },
    outcome: { endpoint: "disease-free-survival" },
    intervention: ["nivolumab", "ipilimumab"],
    comparator: ["capecitabine"],
    evidence: [
      { result: "breastimmune-03-dfs-hr-itt", direction: "supports", inference: "randomized-comparison",
        applicability: { clinicalStage: "Not restricted in the result.", imprecise: "Stopped early before the planned 46 events; the interval is wide." } },
      { result: "breastimmune-03-grade3-irae-safety", direction: "supports", inference: "randomized-comparison",
        applicability: { clinicalStage: "Not restricted in the result.", endpoint: "The harm side of the same comparison." },
        overlapNote: "The same patients' adverse events: the cost side of the comparison, not a second efficacy estimate." },
    ],
  },
];
