import type { ClaimInput } from "@/lib/reasoning/argument";
import { BREAST_RT } from "../breast-radiotherapy/situations";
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
          subgroup: "A subgroup by phase of chemotherapy, not stated as prespecified.", analysis: "Exploratory, as the paper labels it." } },
      { result: "geicam-ciboma-dfs-hr-itt", direction: "disputes", inference: "randomized-comparison",
        applicability: { clinicalStage: STAGE_NOTE, phase: CIBOMA_PHASE, pathologicResponse: CIBOMA_RESPONSE } },
    ],
  },
  {
    id: "capecitabine-os-residual-tnbc-without-io",
    statement: "Without neoadjuvant immunotherapy, adjuvant capecitabine for residual triple-negative breast cancer lowered the hazard of death versus observation in the CREATE-X triple-negative subgroup (hazard ratio 0.52, 95% CI 0.30 to 0.90), while GEICAM/CIBOMA found no overall survival benefit in its broader early triple-negative population.",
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
        applicability: { clinicalStage: STAGE_NOTE, phase: CIBOMA_PHASE, pathologicResponse: CIBOMA_RESPONSE } },
    ],
  },
  {
    id: "capecitabine-benefit-non-basal",
    statement: "In GEICAM/CIBOMA (an overall negative trial of adjuvant capecitabine in early triple-negative breast cancer), an exploratory immunohistochemical subgroup suggested a disease-free survival benefit in non-basal disease (hazard ratio 0.53, 95% CI 0.31 to 0.91) and none in basal disease (hazard ratio 0.942, 95% CI 0.697 to 1.272), though the adjusted interaction test for disease-free survival did not reach conventional significance (P = 0.0694).",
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
      { result: "geicam-ciboma-dfs-hr-basal", direction: "supports", inference: "randomized-subgroup",
        applicability: { clinicalStage: STAGE_NOTE, phase: CIBOMA_PHASE, pathologicResponse: CIBOMA_RESPONSE,
          intrinsicSubtype: "Basal disease, the complement of the non-basal subgroup; shown alongside non-basal because the adjusted interaction test for disease-free survival was inconclusive (P = 0.0694).",
          imprecise: "The basal subgroup interval (95% CI 0.697 to 1.272) spans no effect.",
          analysis: "Exploratory." } },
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
        applicability: { intervention: "Indirect contextual evidence: OXEL evaluated nivolumab (not pembrolizumab) and reported grade 3 treatment-related adverse events rather than pembrolizumab treatment discontinuation.",
          comparator: "Capecitabine alone; the claim's reference is pembrolizumab alone.",
          neoadjuvantImmunotherapy: "OXEL patients had no neoadjuvant immunotherapy.", clinicalStage: "Not restricted in the result." } },
    ],
  },
  {
    id: "capecitabine-with-radiotherapy",
    statement: "In the Turkish TROD cohort with residual triple-negative breast cancer, 8 of 95 patients had grade 3 radiation dermatitis during concurrent capecitabine and radiotherapy; in the retrospective Korean KROG cohort, 4-year disease-free survival was 74.6% with concurrent versus 63.7% with sequential treatment, an observational comparison subject to confounding.",
    kind: "safety",
    situation: RESIDUAL_AFTER_IO,
    intervention: ["capecitabine", BREAST_RT],
    evidence: [
      { result: "trod-0624-dermatitis-grade-3", direction: "supports", inference: "rate-description",
        applicability: { neoadjuvantImmunotherapy: "The cohort excluded patients on concurrent pembrolizumab; the result does not record neoadjuvant pembrolizumab.", clinicalStage: "Not restricted in the result." } },
      { result: "kim-krog-dfs-4y-concurrent-vs-sequential-rt-capecitabine", direction: "supports", inference: "observational-comparison",
        applicability: { neoadjuvantImmunotherapy: "Not stated.", clinicalStage: "Not restricted in the result.",
          confounded: "Retrospective non-randomized timing assignment; unmeasured baseline confounding cannot be excluded." } },
    ],
  },
  {
    id: "capecitabine-effect-carries-over-after-io",
    statement: "After neoadjuvant pembrolizumab, capecitabine's survival benefit is extrapolated from trials without immunotherapy: CREATE-X reported an overall survival hazard ratio of 0.52 without immunotherapy, while retrospective cohorts where neoadjuvant pembrolizumab was absent, unrecorded, or unspecified show mixed overall survival estimates (Strahan hazard ratio 0.66 and Henan adjusted hazard ratio 0.44 favouring capecitabine, versus inconclusive intervals in Tavares overall survival hazard ratio 0.70 and Colombian matched overall survival hazard ratio 0.79).",
    kind: "translation",
    situation: RESIDUAL_AFTER_IO,
    outcome: { endpoint: "overall-survival" },
    intervention: ["capecitabine"],
    premises: ["capecitabine-os-residual-tnbc-without-io", "capecitabine-dfs-residual-tnbc-without-io", "no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab"],
    // Typed (docs/TRANSFERABILITY-ASSUMPTIONS.md): the one difference from both premises is neoadjuvant immunotherapy,
    // and the disease-free survival premise also measured another endpoint than the claim's.
    assumptions: [
      {
        id: "ratio-holds-after-io",
        kind: "effect-homogeneity",
        statement: "Capecitabine's relative effect measured after chemotherapy alone holds after chemotherapy with pembrolizumab, and alongside or after adjuvant pembrolizumab. No randomized result tests this; the effect could be smaller, the same, or larger, and the slice holds nothing that decides which.",
        from: ["capecitabine-os-residual-tnbc-without-io", "capecitabine-dfs-residual-tnbc-without-io"],
        bridges: ["neoadjuvantImmunotherapy"],
        carries: "relative-effect",
        failsTo: "no-effect",
        untestedPer: "no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab",
      },
      {
        id: "dfs-benefit-points-to-survival",
        kind: "endpoint-equivalence",
        statement: "The disease-free survival premise is read for the direction of capecitabine's effect on survival only: a lower hazard of recurrence, second cancer or death is taken to point the same way as the overall survival ratio, not to give its size.",
        from: ["capecitabine-dfs-residual-tnbc-without-io"],
        bridges: ["endpoint"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
      },
    ],
    evidence: [
      { result: "strahan-2025-os-hr-capecitabine", direction: "supports", inference: "observational-comparison",
        applicability: { neoadjuvantImmunotherapy: "Surgery from January 2016 to June 2019, before routine neoadjuvant pembrolizumab; the result does not record it.", clinicalStage: "Not restricted in the result." } },
      { result: "ma-henan-os-hr-capecitabine-adjusted", direction: "supports", inference: "observational-comparison",
        applicability: { neoadjuvantImmunotherapy: "None received pembrolizumab." } },
      { result: "tavares-2026-os-hr-capecitabine", direction: "supports", inference: "observational-comparison",
        applicability: { neoadjuvantImmunotherapy: "No pembrolizumab; every patient had carboplatin.", clinicalStage: "Not restricted in the result.",
          imprecise: "Wide interval (95% CI 0.33 to 1.46; P = 0.34) spanning no effect; neither benefit nor harm is excluded." } },
      { result: "graciano-colombia-os-hr-capecitabine-psm", direction: "supports", inference: "observational-comparison",
        applicability: { neoadjuvantImmunotherapy: "Not stated.", clinicalStage: "Not restricted in the result.",
          imprecise: "Wide interval (95% CI 0.51 to 1.23; P = 0.302) spanning no effect; neither benefit nor harm is excluded." } },
    ],
  },
];
