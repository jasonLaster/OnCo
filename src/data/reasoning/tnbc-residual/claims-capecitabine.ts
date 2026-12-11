import type { ClaimInput } from "@/lib/reasoning/argument";
import { RESIDUAL_AFTER_IO, RESIDUAL_WITHOUT_IO } from "./situations";

/**
 * Capecitabine after surgery for residual triple-negative disease. Every randomized estimate comes from people whose
 * neoadjuvant course had no immunotherapy; the claims say so, and the last of them states the assumption that carries
 * the effect across.
 */
const STAGE_NOTE = "The trial enrolled by stage before neoadjuvant treatment and did not report this subgroup by stage; stage I disease is included.";
const CREATE_X_SUBGROUP = "CREATE-X reports triple-negative disease as a subgroup and the paper does not state that it was prespecified; the estimate is a subgroup estimate, read as such.";
const SYSUCC_PHASE = "SYSUCC-001 enrolled mostly after upfront surgery; a minority had neoadjuvant treatment, and the result is not split by phase.";
const SYSUCC_RESPONSE = "Most SYSUCC-001 patients had no neoadjuvant treatment, so most have no pathologic response to classify.";
const CIBOMA_PHASE = "GEICAM/CIBOMA enrolled after neoadjuvant or adjuvant chemotherapy; this estimate counts both.";
const CIBOMA_RESPONSE = "The result does not restrict response at surgery; 705 of 876 patients had surgery first.";

export const capecitabineClaims: ClaimInput[] = [
  {
    id: "capecitabine-dfs-residual-tnbc-without-io",
    statement: "Without neoadjuvant immunotherapy, adjuvant capecitabine for residual triple-negative disease lowered the hazard of recurrence or death in the CREATE-X triple-negative subgroup (hazard ratio 0.58, 95% CI 0.39 to 0.87), while GEICAM/CIBOMA found no difference in its neoadjuvant subgroup (hazard ratio 1.006).",
    kind: "effect",
    situation: RESIDUAL_WITHOUT_IO,
    outcome: { endpoint: "disease-free-survival" },
    intervention: ["capecitabine"],
    evidence: [
      { result: "create-x-dfs-hr-tnbc", direction: "supports", inference: "randomized-subgroup",
        applicability: { clinicalStage: STAGE_NOTE, subgroup: CREATE_X_SUBGROUP } },
      { result: "sysucc-001-dfs-hr-fas-10y", direction: "supports", inference: "randomized-comparison",
        applicability: { clinicalStage: "SYSUCC-001 enrolled early-stage disease, stage I included.", phase: SYSUCC_PHASE, pathologicResponse: SYSUCC_RESPONSE,
          analysis: "The 10-year update is a post-hoc follow-up of the full analysis set." } },
      { result: "geicam-ciboma-dfs-hr-neoadjuvant", direction: "disputes", inference: "randomized-subgroup",
        applicability: { clinicalStage: STAGE_NOTE, pathologicResponse: "The result is the neoadjuvant subgroup; it does not record what surgery found.",
          imprecise: "The interval is wide; it neither shows a benefit nor excludes one the size of CREATE-X's.",
          subgroup: "A subgroup by phase of chemotherapy, not stated as prespecified.", analysis: "Exploratory, as the paper labels it." } },
      { result: "geicam-ciboma-dfs-hr-itt", direction: "disputes", inference: "randomized-comparison",
        applicability: { clinicalStage: STAGE_NOTE, phase: CIBOMA_PHASE, pathologicResponse: CIBOMA_RESPONSE,
          imprecise: "The primary analysis missed significance; the interval runs from a benefit about the size of CREATE-X's to none." } },
    ],
  },
  {
    id: "capecitabine-os-residual-tnbc-without-io",
    statement: "Without neoadjuvant immunotherapy, adjuvant capecitabine for residual triple-negative disease lowered the hazard of death in the CREATE-X triple-negative subgroup (hazard ratio 0.52, 95% CI 0.30 to 0.90); no other trial has measured overall survival in this group alone.",
    kind: "effect",
    situation: RESIDUAL_WITHOUT_IO,
    outcome: { endpoint: "overall-survival" },
    intervention: ["capecitabine"],
    evidence: [
      { result: "create-x-os-hr-tnbc", direction: "supports", inference: "randomized-subgroup",
        applicability: { clinicalStage: STAGE_NOTE, subgroup: CREATE_X_SUBGROUP } },
      { result: "sysucc-001-os-hr-fas-10y", direction: "supports", inference: "randomized-comparison",
        applicability: { clinicalStage: "SYSUCC-001 enrolled early-stage disease, stage I included.", phase: SYSUCC_PHASE, pathologicResponse: SYSUCC_RESPONSE,
          imprecise: "The interval reaches 1.01: compatible with no effect on survival at 10 years.",
          analysis: "The 10-year update is a post-hoc follow-up of the full analysis set." } },
      { result: "geicam-ciboma-os-hr-itt", direction: "disputes", inference: "randomized-comparison",
        applicability: { clinicalStage: STAGE_NOTE, phase: CIBOMA_PHASE, pathologicResponse: CIBOMA_RESPONSE,
          imprecise: "The interval includes both no effect and a benefit." } },
    ],
  },
  {
    id: "capecitabine-benefit-non-basal",
    statement: "In GEICAM/CIBOMA, capecitabine's disease-free survival benefit was confined to non-basal triple-negative disease by immunohistochemistry (hazard ratio 0.53, 95% CI 0.31 to 0.91), with none in basal disease (hazard ratio 0.942, 95% CI 0.697 to 1.272).",
    kind: "effect",
    situation: { ...RESIDUAL_WITHOUT_IO, intrinsicSubtype: ["non-basal"] },
    outcome: { endpoint: "disease-free-survival" },
    intervention: ["capecitabine"],
    evidence: [
      { result: "geicam-ciboma-dfs-hr-nonbasal", direction: "supports", inference: "randomized-subgroup",
        applicability: { clinicalStage: STAGE_NOTE, phase: CIBOMA_PHASE, pathologicResponse: CIBOMA_RESPONSE } },
      { result: "geicam-ciboma-pam50-drfs-hr-nonbasal", direction: "supports", inference: "randomized-subgroup",
        applicability: { clinicalStage: STAGE_NOTE, phase: CIBOMA_PHASE, pathologicResponse: CIBOMA_RESPONSE,
          endpoint: "Distant recurrence-free survival, by PAM50 on the same trial's samples: a second definition of basal, not a second trial." },
        overlapNote: "The same trial, read with PAM50 instead of immunohistochemistry: it tests whether the split survives a different definition." },
      { result: "geicam-ciboma-dfs-hr-basal", direction: "disputes", inference: "randomized-subgroup",
        applicability: { clinicalStage: STAGE_NOTE, phase: CIBOMA_PHASE, pathologicResponse: CIBOMA_RESPONSE,
          intrinsicSubtype: "Basal disease, the complement of the claim's group: cited to show the benefit is not shared.",
          imprecise: "The interval does not exclude a small benefit in basal disease.", analysis: "Exploratory." } },
    ],
  },
  {
    id: "capecitabine-basal-residual-reference-rates",
    statement: "In EA1131, people with basal-subtype residual triple-negative disease given capecitabine had 3-year invasive disease-free survival of 49% and 3-year overall survival of 66%.",
    kind: "rate",
    situation: { ...RESIDUAL_WITHOUT_IO, intrinsicSubtype: ["basal"] },
    intervention: ["capecitabine"],
    evidence: [
      { result: "ea1131-idfs-3y-basal", direction: "supports", inference: "rate-description",
        applicability: { immature: "Reported at the interim analysis at which the trial stopped for futility; later follow-up is not in the slice." } },
      { result: "ea1131-os-3y-basal", direction: "supports", inference: "rate-description",
        overlapNote: "The same patients' overall survival, alongside their invasive disease-free survival." },
    ],
  },
  {
    id: "platinum-not-better-than-capecitabine-basal",
    statement: "For basal-subtype residual triple-negative disease, platinum was not better than capecitabine (EA1131 hazard ratio 1.06, 95% repeated confidence interval 0.62 to 1.81, platinum against capecitabine, at an interim analysis that stopped the trial for futility).",
    kind: "effect",
    situation: { ...RESIDUAL_WITHOUT_IO, intrinsicSubtype: ["basal"] },
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["carboplatin", "cisplatin"],
    comparator: ["capecitabine"],
    evidence: [
      { result: "ea1131-idfs-hr-basal", direction: "supports", inference: "randomized-comparison",
        applicability: { imprecise: "The interval is wide in both directions; the trial does not show platinum is worse, only that it is not better.",
          immature: "The trial stopped for futility at an interim analysis with 61% of the planned information; the interval is a repeated confidence interval, wider than a standard one." } },
    ],
  },
  {
    id: "capecitabine-hand-foot-syndrome-create-x",
    statement: "In CREATE-X, hand-foot syndrome, the most common adverse reaction to capecitabine, occurred in 73.4% of the patients in the capecitabine group; the abstract gives neither its grade nor its timing, the figure is for the whole trial and not for triple-negative disease alone, and CREATE-X predates neoadjuvant immunotherapy, so it says nothing of tolerance beside pembrolizumab.",
    kind: "safety",
    situation: RESIDUAL_WITHOUT_IO,
    intervention: ["capecitabine"],
    evidence: [
      { result: "create-x-hand-foot-syndrome-capecitabine", direction: "supports", inference: "rate-description",
        applicability: { receptorStatus: "CREATE-X randomized patients with HER2-negative disease, hormone receptor-positive included; the rate is for the capecitabine group and is not split by receptor status.", clinicalStage: STAGE_NOTE } },
    ],
  },
  {
    id: "capecitabine-plus-pembrolizumab-toxicity",
    statement: "Adding capecitabine to adjuvant pembrolizumab was associated with about twice the rate of stopping for toxicity in Neo-Real (11.2% against 5.7%), and in a single-centre series capecitabine was stopped in 9.1% of patients given it alongside pembrolizumab and in none given it afterwards.",
    kind: "safety",
    situation: RESIDUAL_AFTER_IO,
    intervention: ["capecitabine", "pembrolizumab"],
    comparator: ["pembrolizumab"],
    evidence: [
      { result: "neo-real-discontinuation-by-adjuvant-regimen", direction: "supports", inference: "observational-comparison",
        applicability: { pathologicResponse: "Most people given pembrolizumab alone had a complete response (Neo-Real gives 84.8% of the complete-response group pembrolizumab alone), so the comparison sets residual disease against mostly complete response, and the groups differ in more than capecitabine.",
          clinicalStage: "Neo-Real does not restrict stage in this result." } },
      { result: "boucher-yale-capecitabine-discontinuation", direction: "supports", inference: "observational-comparison",
        applicability: { clinicalStage: "Not restricted in the result; the cohort includes hormone-receptor-low disease.",
          comparator: "Concurrent against sequential capecitabine, both with pembrolizumab: a comparison of timing, not of adding capecitabine." } },
      { result: "oxel-grade3-trae-capecitabine-arms", direction: "supports", inference: "randomized-comparison",
        applicability: { intervention: "Nivolumab, not pembrolizumab.", comparator: "Capecitabine alone; the claim's reference is pembrolizumab alone.",
          neoadjuvantImmunotherapy: "OXEL patients had no neoadjuvant immunotherapy.", clinicalStage: "Not restricted in the result." } },
    ],
  },
  {
    id: "capecitabine-with-radiotherapy",
    statement: "Capecitabine given during radiotherapy for residual triple-negative disease caused grade 3 dermatitis in 8 of 95 patients in a Turkish multicentre cohort, and a Korean cohort found disease-free survival no worse with concurrent than with sequential use (4-year 74.6% against 63.7%).",
    kind: "safety",
    situation: RESIDUAL_AFTER_IO,
    intervention: ["capecitabine"],
    evidence: [
      { result: "trod-0624-dermatitis-grade-3", direction: "supports", inference: "rate-description",
        applicability: { neoadjuvantImmunotherapy: "The cohort excluded patients on concurrent pembrolizumab; the result does not record neoadjuvant pembrolizumab.", clinicalStage: "Not restricted in the result." } },
      { result: "kim-krog-dfs-4y-concurrent-vs-sequential-rt-capecitabine", direction: "supports", inference: "observational-comparison",
        applicability: { neoadjuvantImmunotherapy: "Not stated.", clinicalStage: "Not restricted in the result." } },
    ],
  },
  {
    id: "capecitabine-effect-carries-over-after-io",
    statement: "After neoadjuvant pembrolizumab, capecitabine's benefit is borrowed from trials without it: the CREATE-X survival hazard ratio of 0.52 applies only if the effect carries over, and observational cohorts treated before pembrolizumab agree in some places (Strahan, hazard ratio 0.66) and not in others (Tavares, after carboplatin, hazard ratio 0.96 for disease-free survival).",
    kind: "translation",
    situation: RESIDUAL_AFTER_IO,
    outcome: { endpoint: "overall-survival" },
    intervention: ["capecitabine"],
    premises: ["capecitabine-os-residual-tnbc-without-io", "capecitabine-dfs-residual-tnbc-without-io", "no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab"],
    assumption: "Capecitabine's relative effect measured after chemotherapy alone holds after chemotherapy with pembrolizumab, and alongside or after adjuvant pembrolizumab. No randomized result tests this; the effect could be smaller, the same, or larger, and the slice holds nothing that decides which.",
    evidence: [
      { result: "strahan-2025-os-hr-capecitabine", direction: "supports", inference: "observational-comparison",
        applicability: { neoadjuvantImmunotherapy: "Surgery from January 2016 to June 2019, before routine neoadjuvant pembrolizumab; the result does not record it.", clinicalStage: "Not restricted in the result." } },
      { result: "ma-henan-os-hr-capecitabine-adjusted", direction: "supports", inference: "observational-comparison",
        applicability: { neoadjuvantImmunotherapy: "None received pembrolizumab." } },
      { result: "tavares-2026-dfs-hr-capecitabine", direction: "disputes", inference: "observational-comparison",
        applicability: { neoadjuvantImmunotherapy: "No pembrolizumab; every patient had carboplatin.", clinicalStage: "Not restricted in the result.",
          endpoint: "Disease-free survival; the overall survival estimate (0.70) also crosses no effect." } },
      { result: "graciano-colombia-os-hr-capecitabine-psm", direction: "disputes", inference: "observational-comparison",
        applicability: { neoadjuvantImmunotherapy: "Not stated.", clinicalStage: "Not restricted in the result." } },
    ],
  },
];
