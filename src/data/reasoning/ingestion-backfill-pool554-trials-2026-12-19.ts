import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool554-trials-2026-12-19.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type PoolReading, type SliceAdditions } from "./ingestion-pool";

// --- Populations ---

const alttoBase: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["her2-positive"],
  phase: ["adjuvant-after-primary-surgery", "post-neoadjuvant"],
};
const alttoHrPos: Situation = { ...alttoBase, hormoneReceptor: ["positive"] };
const alttoHrNeg: Situation = { ...alttoBase, hormoneReceptor: ["negative"] };
const alttoN0: Situation = { ...alttoBase, axillaryNodes: ["none"] };
const alttoN13: Situation = { ...alttoBase, axillaryNodes: ["1-3"] };
const alttoN4Plus: Situation = { ...alttoBase, axillaryNodes: ["4-or-more"] };
const alttoNna: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["her2-positive"],
  phase: ["post-neoadjuvant"],
};

const r301Pop: Situation = {
  cancer: "hcc",
  performanceStatus: ["0-1"],
  hccSetting: ["unresectable-first-line"],
  childPugh: ["a"],
};

const arasensJpPop: Situation = {
  cancer: "prostate",
  prostateDiseaseState: ["mhspc"],
};

const hn004Pop: Situation = {
  cancer: "head-and-neck",
  hnsccPathway: ["definitive-radiotherapy"],
  hnsccCisplatinFitness: ["ineligible"],
};
const hn004P16PosPop: Situation = {
  cancer: "hpv-positive-oropharyngeal-cancer",
  hnsccPathway: ["definitive-radiotherapy"],
  hnsccCisplatinFitness: ["ineligible"],
};

// --- Shared interventions ---

const rtDefinitive: InterventionItem = {
  kind: "radiotherapy",
  id: "definitive-radiotherapy",
  qualifier: "70 Gy in 35 fractions",
};

const alttoLtVsT = {
  slice: "her2-residual",
  intervention: ["lapatinib", "trastuzumab"] as const,
  comparator: ["trastuzumab"] as const,
  comparatorKind: "active" as const,
  regimen: "concurrent-lapatinib-plus-trastuzumab-vs-trastuzumab",
};
const alttoTlVsT = {
  slice: "her2-residual",
  intervention: ["trastuzumab", "lapatinib"] as const,
  comparator: ["trastuzumab"] as const,
  comparatorKind: "active" as const,
  regimen: "sequential-trastuzumab-then-lapatinib-vs-trastuzumab",
};
const alttoThreeArm = {
  slice: "her2-residual",
  intervention: ["lapatinib", "trastuzumab"] as const,
  comparator: ["trastuzumab"] as const,
  comparatorKind: "active" as const,
  regimen: "three-arm-trastuzumab-combination-and-sequential-lapatinib",
};

type DesignKey =
  | "alttoIttLt"
  | "alttoIttTl"
  | "alttoItt3"
  | "alttoHrPosLt"
  | "alttoHrPosTl"
  | "alttoHrPos3"
  | "alttoHrNegLt"
  | "alttoHrNegTl"
  | "alttoHrNeg3"
  | "alttoSeqLt"
  | "alttoSeqTl"
  | "alttoSeq3"
  | "alttoConcLt"
  | "alttoConcTl"
  | "alttoConc3"
  | "alttoN0Lt"
  | "alttoN0Tl"
  | "alttoN13Lt"
  | "alttoN13Tl"
  | "alttoN4PlusLt"
  | "alttoN4PlusTl"
  | "alttoNnaLt"
  | "alttoNnaTl"
  | "alttoSafety4"
  | "r301"
  | "arasensJp"
  | "hn004"
  | "hn004P16Pos"
  | "hn004Leadin";

const designs: Record<DesignKey, PoolDesign> = {
  alttoIttLt: { ...alttoLtVsT, population: alttoBase, intervention: [...alttoLtVsT.intervention], comparator: [...alttoLtVsT.comparator] },
  alttoIttTl: { ...alttoTlVsT, population: alttoBase, intervention: [...alttoTlVsT.intervention], comparator: [...alttoTlVsT.comparator] },
  alttoItt3: { ...alttoThreeArm, population: alttoBase, intervention: [...alttoThreeArm.intervention], comparator: [...alttoThreeArm.comparator] },
  alttoHrPosLt: { ...alttoLtVsT, population: alttoHrPos, intervention: [...alttoLtVsT.intervention], comparator: [...alttoLtVsT.comparator] },
  alttoHrPosTl: { ...alttoTlVsT, population: alttoHrPos, intervention: [...alttoTlVsT.intervention], comparator: [...alttoTlVsT.comparator] },
  alttoHrPos3: { ...alttoThreeArm, population: alttoHrPos, intervention: [...alttoThreeArm.intervention], comparator: [...alttoThreeArm.comparator] },
  alttoHrNegLt: { ...alttoLtVsT, population: alttoHrNeg, intervention: [...alttoLtVsT.intervention], comparator: [...alttoLtVsT.comparator] },
  alttoHrNegTl: { ...alttoTlVsT, population: alttoHrNeg, intervention: [...alttoTlVsT.intervention], comparator: [...alttoTlVsT.comparator] },
  alttoHrNeg3: { ...alttoThreeArm, population: alttoHrNeg, intervention: [...alttoThreeArm.intervention], comparator: [...alttoThreeArm.comparator] },
  alttoSeqLt: { ...alttoLtVsT, population: alttoBase, intervention: [...alttoLtVsT.intervention], comparator: [...alttoLtVsT.comparator], regimen: "sequential-chemotherapy-concurrent-lapatinib-plus-trastuzumab-vs-trastuzumab" },
  alttoSeqTl: { ...alttoTlVsT, population: alttoBase, intervention: [...alttoTlVsT.intervention], comparator: [...alttoTlVsT.comparator], regimen: "sequential-chemotherapy-sequential-trastuzumab-then-lapatinib-vs-trastuzumab" },
  alttoSeq3: { ...alttoThreeArm, population: alttoBase, intervention: [...alttoThreeArm.intervention], comparator: [...alttoThreeArm.comparator], regimen: "sequential-chemotherapy-three-arm-trastuzumab-and-lapatinib" },
  alttoConcLt: { ...alttoLtVsT, population: alttoBase, intervention: [...alttoLtVsT.intervention], comparator: [...alttoLtVsT.comparator], regimen: "concomitant-chemotherapy-concurrent-lapatinib-plus-trastuzumab-vs-trastuzumab" },
  alttoConcTl: { ...alttoTlVsT, population: alttoBase, intervention: [...alttoTlVsT.intervention], comparator: [...alttoTlVsT.comparator], regimen: "concomitant-chemotherapy-sequential-trastuzumab-then-lapatinib-vs-trastuzumab" },
  alttoConc3: { ...alttoThreeArm, population: alttoBase, intervention: [...alttoThreeArm.intervention], comparator: [...alttoThreeArm.comparator], regimen: "concomitant-chemotherapy-three-arm-trastuzumab-and-lapatinib" },
  alttoN0Lt: { ...alttoLtVsT, population: alttoN0, intervention: [...alttoLtVsT.intervention], comparator: [...alttoLtVsT.comparator] },
  alttoN0Tl: { ...alttoTlVsT, population: alttoN0, intervention: [...alttoTlVsT.intervention], comparator: [...alttoTlVsT.comparator] },
  alttoN13Lt: { ...alttoLtVsT, population: alttoN13, intervention: [...alttoLtVsT.intervention], comparator: [...alttoLtVsT.comparator] },
  alttoN13Tl: { ...alttoTlVsT, population: alttoN13, intervention: [...alttoTlVsT.intervention], comparator: [...alttoTlVsT.comparator] },
  alttoN4PlusLt: { ...alttoLtVsT, population: alttoN4Plus, intervention: [...alttoLtVsT.intervention], comparator: [...alttoLtVsT.comparator] },
  alttoN4PlusTl: { ...alttoTlVsT, population: alttoN4Plus, intervention: [...alttoTlVsT.intervention], comparator: [...alttoTlVsT.comparator] },
  alttoNnaLt: { ...alttoLtVsT, population: alttoNna, intervention: [...alttoLtVsT.intervention], comparator: [...alttoLtVsT.comparator] },
  alttoNnaTl: { ...alttoTlVsT, population: alttoNna, intervention: [...alttoTlVsT.intervention], comparator: [...alttoTlVsT.comparator] },
  alttoSafety4: {
    slice: "her2-residual",
    population: alttoBase,
    intervention: ["lapatinib", "trastuzumab"],
    comparator: ["trastuzumab"],
    comparatorKind: "active",
    regimen: "four-arm-safety-trastuzumab-lapatinib-combination-and-sequential",
  },
  r301: {
    slice: "hcc-treatment",
    population: r301Pop,
    intervention: ["tislelizumab"],
    comparator: ["sorafenib"],
    comparatorKind: "active",
  },
  arasensJp: {
    slice: "metastatic-prostate",
    population: arasensJpPop,
    intervention: ["darolutamide", "docetaxel"],
    comparator: ["docetaxel"],
    comparatorKind: "placebo",
  },
  hn004: {
    slice: "hnscc-treatment",
    population: hn004Pop,
    intervention: ["durvalumab", rtDefinitive],
    comparator: ["cetuximab", rtDefinitive],
    comparatorKind: "active",
  },
  hn004P16Pos: {
    slice: "hnscc-treatment",
    population: hn004P16PosPop,
    intervention: ["durvalumab", rtDefinitive],
    comparator: ["cetuximab", rtDefinitive],
    comparatorKind: "active",
  },
  hn004Leadin: {
    slice: "hnscc-treatment",
    population: hn004Pop,
    intervention: ["durvalumab", rtDefinitive],
    comparator: [],
    comparatorKind: "none",
    regimen: "safety-lead-in-radiotherapy-plus-durvalumab",
  },
};

const additions: SliceAdditions = {
  "her2-residual": {
    cohorts: [
      { id: "p554-altto-all", trial: "altto", n: 8381, description: "ALTTO accrued population across all four adjuvant anti-HER2 arms." },
      { id: "p554-altto-itt", trial: "altto", containedIn: "p554-altto-all", n: 6281, description: "ALTTO intention-to-treat efficacy population across the three remaining arms after early closure of the lapatinib-alone arm." },
      { id: "p554-altto-hrpos", trial: "altto", containedIn: "p554-altto-itt", description: "ALTTO hormone receptor-positive subgroup within the three-arm efficacy population." },
      { id: "p554-altto-hrneg", trial: "altto", containedIn: "p554-altto-itt", description: "ALTTO hormone receptor-negative subgroup within the three-arm efficacy population." },
      { id: "p554-altto-seq", trial: "altto", containedIn: "p554-altto-itt", description: "ALTTO sequential chemotherapy (Design 1) subgroup within the three-arm efficacy population." },
      { id: "p554-altto-conc", trial: "altto", containedIn: "p554-altto-itt", description: "ALTTO concomitant chemotherapy (Design 2 and 2B) subgroup within the three-arm efficacy population." },
      { id: "p554-altto-n0", trial: "altto", containedIn: "p554-altto-itt", description: "ALTTO node-negative subgroup within the three-arm efficacy population." },
      { id: "p554-altto-n1-3", trial: "altto", containedIn: "p554-altto-itt", description: "ALTTO subgroup with one to three positive lymph nodes within the three-arm efficacy population." },
      { id: "p554-altto-n4plus", trial: "altto", containedIn: "p554-altto-itt", description: "ALTTO subgroup with four or more positive lymph nodes within the three-arm efficacy population." },
      { id: "p554-altto-nna", trial: "altto", containedIn: "p554-altto-itt", description: "ALTTO neoadjuvant chemotherapy subgroup (nodal status not applicable) within the three-arm efficacy population." },
      { id: "p554-altto-safety", trial: "altto", containedIn: "p554-altto-all", n: 8269, description: "ALTTO safety population across all four arms receiving at least one dose of targeted treatment." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "hcc-treatment": {
    cohorts: [
      { id: "p554-r301-itt", trial: "rationale-301", n: 674, description: "RATIONALE-301 intention-to-treat population randomised to first-line tislelizumab or sorafenib for unresectable hepatocellular carcinoma." },
      { id: "p554-r301-pro", trial: "rationale-301", containedIn: "p554-r301-itt", description: "RATIONALE-301 patient-reported outcome analysis population (randomised patients who completed baseline, received at least one dose, and completed at least one post-baseline assessment)." },
      { id: "p554-r301-vas-c4", trial: "rationale-301", containedIn: "p554-r301-pro", description: "RATIONALE-301 patients with evaluable EQ-5D-5L visual analog scale change from baseline at cycle four." },
      { id: "p554-r301-vas-c6", trial: "rationale-301", containedIn: "p554-r301-pro", description: "RATIONALE-301 patients with evaluable EQ-5D-5L visual analog scale change from baseline at cycle six." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-prostate": {
    cohorts: [
      { id: "p554-arasens-jp-fas", trial: "arasens", containedIn: "arasens-itt", n: 148, description: "ARASENS Japanese subgroup full analysis set (darolutamide versus placebo with androgen deprivation and docetaxel)." },
      { id: "p554-arasens-jp-safety", trial: "arasens", containedIn: "p554-arasens-jp-fas", n: 148, description: "ARASENS Japanese subgroup safety analysis set (all patients who received at least one dose, assessed by treatment received)." },
      { id: "p554-arasens-jp-followup", trial: "arasens", containedIn: "p554-arasens-jp-fas", description: "ARASENS Japanese patients entering survival follow-up evaluated for subsequent life-prolonging systemic therapy." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "hnscc-treatment": {
    cohorts: [
      { id: "p554-hn004-leadin", trial: "nrg-hn004", n: 10, description: "NRG-HN004 single-arm safety lead-in cohort treated with definitive radiotherapy plus durvalumab." },
      { id: "p554-hn004-itt", trial: "nrg-hn004", n: 186, description: "NRG-HN004 phase two randomised intention-to-treat population comparing radiotherapy plus durvalumab with radiotherapy plus cetuximab." },
      { id: "p554-hn004-interim", trial: "nrg-hn004", containedIn: "p554-hn004-itt", description: "NRG-HN004 interim futility analysis population." },
      { id: "p554-hn004-safety", trial: "nrg-hn004", containedIn: "p554-hn004-itt", n: 180, description: "NRG-HN004 phase two safety population who started protocol therapy." },
      { id: "p554-hn004-p16neg", trial: "nrg-hn004", containedIn: "p554-hn004-itt", description: "NRG-HN004 p16-negative or non-oropharyngeal squamous cell carcinoma subgroup." },
      { id: "p554-hn004-p16pos", trial: "nrg-hn004", containedIn: "p554-hn004-itt", description: "NRG-HN004 p16-positive oropharyngeal or unknown primary subgroup." },
      { id: "p554-hn004-pet-eval", trial: "nrg-hn004", containedIn: "p554-hn004-itt", description: "NRG-HN004 subset evaluable for objective response on FDG-PET/CT at four months after radiotherapy." },
      { id: "p554-hn004-img-eval", trial: "nrg-hn004", containedIn: "p554-hn004-itt", description: "NRG-HN004 post-hoc subset evaluable for objective response on any imaging at four months after radiotherapy." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
};

// Defeater limitation strings: kept free of ungrounded figures for v4-e2e-free-text-numbers.
const limits = {
  alttoItt: "This final ALTTO analysis was descriptive without formal p values or multiplicity adjustment, the trial was open label, the lapatinib-alone arm closed early for inferiority, and regulatory, consent, and unsigned case-report-form exclusions censored substantial follow-up data.",
  alttoIttImprecise: "This final ALTTO analysis was descriptive without formal p values or multiplicity adjustment, the confidence interval crosses no effect, the trial was open label, the lapatinib-alone arm closed early for inferiority, and regulatory, consent, and unsigned case-report-form exclusions censored substantial follow-up data.",
  alttoSub: "This exploratory subgroup estimate from the descriptive final ALTTO analysis had no formal hypothesis testing, interaction test, or multiplicity control, and comes from an open-label trial with substantial regulatory, consent, and unsigned-form exclusions.",
  alttoSubImprecise: "This exploratory subgroup estimate from the descriptive final ALTTO analysis had no formal hypothesis testing or multiplicity control, the confidence interval crosses no effect, and the open-label trial had substantial regulatory, consent, and unsigned-form exclusions.",
  alttoSubN13: "This exploratory nodal subgroup estimate was the sole contrast whose interval did not cross no effect within a null overall disease-free survival trial, with no formal interaction test or multiplicity adjustment, and regulatory, consent, and unsigned-form exclusions.",
  alttoSafety: "Safety in ALTTO was analysed descriptively in an open-label four-arm population by treatment received after early closure of the lapatinib-alone arm, with higher treatment interruptions and discontinuations in lapatinib-containing arms.",
  r301Ttd: "RATIONALE-301 was open label, so treatment awareness may have biased patient-reported outcomes; analyses were secondary with descriptive nominal p values and no multiplicity control. Death counted as a deterioration event. Event counts are printed only in the figures, and extensive early censoring and differential dropout reduced at-risk numbers over time.",
  r301TtdPain: "RATIONALE-301 was open label with secondary descriptive analyses, extensive early censoring, and differential dropout, and the pain time-to-deterioration confidence interval crosses no effect.",
  r301Mmrm: "RATIONALE-301 was open label, risking reporting bias; mixed-model analyses were secondary with descriptive nominal p values, assumed missingness at random despite high differential attrition by later cycles, and the numbers analysed at each cycle are printed only in the figures.",
  r301MmrmPain: "RATIONALE-301 was open label with high differential attrition and secondary descriptive analyses, and the pain change-from-baseline confidence interval crosses no effect.",
  r301Vas: "RATIONALE-301 was open label and EQ-5D-5L visual analog scale summaries were descriptive observed-case analyses subject to substantial differential patient attrition.",
  arasensJpSub: "This regional subgroup analysis of ARASENS in Japan was exploratory and descriptive without formal power or p values, with imbalanced arm sizes because randomisation was not stratified by country and median follow-up duration not stated.",
  arasensJpImprecise: "This regional subgroup analysis of ARASENS in Japan was exploratory and underpowered with imbalanced arm sizes, high subsequent life-prolonging therapy in the placebo arm, and a confidence interval crossing no effect.",
  arasensJpSafety: "Safety in the Japanese ARASENS subgroup was descriptive with imbalanced arm sizes and much longer median treatment duration on darolutamide than on placebo, increasing observation time for adverse events; more darolutamide patients were older.",
  hn004Primary: "NRG-HN004 was open label, stopped early at the interim futility analysis before reaching planned phase two accrual, did not proceed to phase three, used a relaxed one-sided phase two alpha, had no radiotherapy-alone control arm, and its confidence interval crosses no effect.",
  hn004PrimaryRate: "NRG-HN004 was open label, stopped early for futility before reaching planned phase two accrual, did not proceed to phase three, and had no radiotherapy-alone control arm.",
  hn004Interim: "This NRG-HN004 interim futility analysis had short follow-up, few events, and a wide confidence interval crossing no effect, leading to early suspension of accrual and no phase three component.",
  hn004PostHoc: "Extended follow-up in NRG-HN004 was post hoc in an open-label trial stopped early for futility with no phase three component, non-proportional hazards noted in sensitivity checks, and a confidence interval crossing no effect.",
  hn004PostHocRate: "Extended follow-up in NRG-HN004 was post hoc in an open-label trial stopped early for futility with no phase three component and no radiotherapy-alone control arm.",
  hn004Lrf: "Extended follow-up in NRG-HN004 was post hoc in an open-label trial stopped early for futility, the confidence interval crosses no effect, and the upper confidence bound printed in the Results text appears to be a misprint. The appendix figure prints a higher one.",
  hn004Sub: "Subgroup analyses in NRG-HN004 came from post-hoc extended follow-up of a small open-label trial stopped early for futility and lacked statistical power to establish subgroup differences.",
  hn004Orr: "Four-month imaging response in NRG-HN004 was assessed only in a small subset of randomised patients who underwent evaluable imaging in an open-label trial stopped early for futility.",
  hn004Safety: "NRG-HN004 was open label, stopped early with small safety arm sizes, and used different post-treatment adverse event reporting windows for durvalumab versus cetuximab.",
  hn004Discont: "NRG-HN004 was open label with different adverse event reporting windows between arms; counts follow Appendix Table A11 and Table 3 because the Results text transposed the two drug names.",
  hn004Leadin: "The NRG-HN004 safety lead-in was a small single-arm open-label feasibility cohort.",
};

type LimitKey = keyof typeof limits;

const readings: readonly PoolReading<DesignKey, LimitKey>[] = [
  // =========================================================================
  // 1. ALTTO Final 10-Year Analysis (PMID 39418883) — 59/59 results bound
  // =========================================================================
  ["39418883-dfs-itt-hr-lt-vs-t", "alttoIttLt", "disease-free-survival", "alttoIttImprecise",
    "In the ALTTO final analysis of 6,281 patients with HER2-positive early breast cancer (median follow-up 9.8 years), concurrent lapatinib plus trastuzumab did not clearly improve disease-free survival over trastuzumab alone (stratified HR 0.89, 95% CI 0.77 to 1.02, crosses no effect)."],
  ["39418883-dfs-itt-hr-tl-vs-t", "alttoIttTl", "disease-free-survival", "alttoIttImprecise",
    "In the ALTTO final analysis of 6,281 patients with HER2-positive early breast cancer (median follow-up 9.8 years), sequential trastuzumab followed by lapatinib did not clearly improve disease-free survival over trastuzumab alone (stratified HR 0.91, 95% CI 0.80 to 1.05, crosses no effect)."],
  ["39418883-dfs-itt-10yr", "alttoItt3", "disease-free-survival", "alttoItt",
    "In the ALTTO final analysis of 6,281 patients with HER2-positive early breast cancer (median follow-up 9.8 years), 10-year disease-free survival from randomisation was 77% (95% CI 75% to 79%) among 2,097 assigned trastuzumab alone, 79% (95% CI 76% to 80%) among 2,093 assigned lapatinib plus trastuzumab, and 79% (95% CI 77% to 81%) among 2,091 assigned trastuzumab followed by lapatinib."],
  ["39418883-os-itt-hr-lt-vs-t", "alttoIttLt", "overall-survival", "alttoIttImprecise",
    "In the ALTTO final analysis of 6,281 patients with HER2-positive early breast cancer (median follow-up 9.8 years), concurrent lapatinib plus trastuzumab did not clearly improve overall survival over trastuzumab alone (stratified HR 0.85, 95% CI 0.70 to 1.03, crosses no effect)."],
  ["39418883-os-itt-hr-tl-vs-t", "alttoIttTl", "overall-survival", "alttoIttImprecise",
    "In the ALTTO final analysis of 6,281 patients with HER2-positive early breast cancer (median follow-up 9.8 years), sequential trastuzumab followed by lapatinib did not clearly improve overall survival over trastuzumab alone (stratified HR 0.86, 95% CI 0.71 to 1.04, crosses no effect)."],
  ["39418883-os-itt-10yr", "alttoItt3", "overall-survival", "alttoItt",
    "In the ALTTO final analysis of 6,281 patients with HER2-positive early breast cancer (median follow-up 9.8 years), 10-year overall survival from randomisation was 87% (95% CI 86% to 89%) among 2,097 assigned trastuzumab alone, 89% (95% CI 87% to 90%) among 2,093 assigned lapatinib plus trastuzumab, and 89% (95% CI 87% to 90%) among 2,091 assigned trastuzumab followed by lapatinib."],

  // ALTTO HR-positive subgroup
  ["39418883-dfs-hrpos-10yr", "alttoHrPos3", "disease-free-survival", "alttoSub",
    "In the ALTTO hormone receptor-positive HER2-positive early breast cancer subgroup (median follow-up 9.8 years), 10-year disease-free survival was 78% (95% CI 75% to 80%) among 1,200 assigned trastuzumab alone, 79% (95% CI 76% to 81%) among 1,203 assigned lapatinib plus trastuzumab, and 80% (95% CI 78% to 83%) among 1,205 assigned trastuzumab followed by lapatinib."],
  ["39418883-dfs-hrpos-hr-lt-vs-t", "alttoHrPosLt", "disease-free-survival", "alttoSubImprecise",
    "In the ALTTO hormone receptor-positive HER2-positive early breast cancer subgroup (median follow-up 9.8 years), the disease-free survival hazard ratio for lapatinib plus trastuzumab versus trastuzumab alone was 0.92 (95% CI 0.76 to 1.10), which crosses no effect."],
  ["39418883-dfs-hrpos-hr-tl-vs-t", "alttoHrPosTl", "disease-free-survival", "alttoSubImprecise",
    "In the ALTTO hormone receptor-positive HER2-positive early breast cancer subgroup (median follow-up 9.8 years), the disease-free survival hazard ratio for trastuzumab followed by lapatinib versus trastuzumab alone was 0.88 (95% CI 0.73 to 1.06), which crosses no effect."],
  ["39418883-os-hrpos-10yr", "alttoHrPos3", "overall-survival", "alttoSub",
    "In the ALTTO hormone receptor-positive HER2-positive early breast cancer subgroup (median follow-up 9.8 years), 10-year overall survival was 88% (95% CI 86% to 90%) among 1,200 assigned trastuzumab alone, 89% (95% CI 87% to 91%) among 1,203 assigned lapatinib plus trastuzumab, and 91% (95% CI 89% to 93%) among 1,205 assigned trastuzumab followed by lapatinib."],
  ["39418883-os-hrpos-hr-lt-vs-t", "alttoHrPosLt", "overall-survival", "alttoSubImprecise",
    "In the ALTTO hormone receptor-positive HER2-positive early breast cancer subgroup (median follow-up 9.8 years), the overall survival hazard ratio for lapatinib plus trastuzumab versus trastuzumab alone was 0.87 (95% CI 0.67 to 1.13), which crosses no effect."],
  ["39418883-os-hrpos-hr-tl-vs-t", "alttoHrPosTl", "overall-survival", "alttoSub",
    "In the ALTTO hormone receptor-positive HER2-positive early breast cancer subgroup (median follow-up 9.8 years), the overall survival hazard ratio for trastuzumab followed by lapatinib versus trastuzumab alone was 0.77 (95% CI 0.58 to 1.00), touching no effect."],

  // ALTTO HR-negative subgroup
  ["39418883-dfs-hrneg-10yr", "alttoHrNeg3", "disease-free-survival", "alttoSub",
    "In the ALTTO hormone receptor-negative HER2-positive early breast cancer subgroup (median follow-up 9.8 years), 10-year disease-free survival was 76% (95% CI 73% to 79%) among 897 assigned trastuzumab alone, 78% (95% CI 75% to 81%) among 890 assigned lapatinib plus trastuzumab, and 78% (95% CI 74% to 80%) among 886 assigned trastuzumab followed by lapatinib."],
  ["39418883-dfs-hrneg-hr-lt-vs-t", "alttoHrNegLt", "disease-free-survival", "alttoSubImprecise",
    "In the ALTTO hormone receptor-negative HER2-positive early breast cancer subgroup (median follow-up 9.8 years), the disease-free survival hazard ratio for lapatinib plus trastuzumab versus trastuzumab alone was 0.85 (95% CI 0.69 to 1.05), which crosses no effect."],
  ["39418883-dfs-hrneg-hr-tl-vs-t", "alttoHrNegTl", "disease-free-survival", "alttoSubImprecise",
    "In the ALTTO hormone receptor-negative HER2-positive early breast cancer subgroup (median follow-up 9.8 years), the disease-free survival hazard ratio for trastuzumab followed by lapatinib versus trastuzumab alone was 0.95 (95% CI 0.78 to 1.17), which crosses no effect."],
  ["39418883-os-hrneg-10yr", "alttoHrNeg3", "overall-survival", "alttoSub",
    "In the ALTTO hormone receptor-negative HER2-positive early breast cancer subgroup (median follow-up 9.8 years), 10-year overall survival was 86% (95% CI 83% to 88%) among 897 assigned trastuzumab alone, 88% (95% CI 85% to 90%) among 890 assigned lapatinib plus trastuzumab, and 86% (95% CI 83% to 89%) among 886 assigned trastuzumab followed by lapatinib."],
  ["39418883-os-hrneg-hr-lt-vs-t", "alttoHrNegLt", "overall-survival", "alttoSubImprecise",
    "In the ALTTO hormone receptor-negative HER2-positive early breast cancer subgroup (median follow-up 9.8 years), the overall survival hazard ratio for lapatinib plus trastuzumab versus trastuzumab alone was 0.83 (95% CI 0.63 to 1.10), which crosses no effect."],
  ["39418883-os-hrneg-hr-tl-vs-t", "alttoHrNegTl", "overall-survival", "alttoSubImprecise",
    "In the ALTTO hormone receptor-negative HER2-positive early breast cancer subgroup (median follow-up 9.8 years), the overall survival hazard ratio for trastuzumab followed by lapatinib versus trastuzumab alone was 0.97 (95% CI 0.74 to 1.27), which crosses no effect."],

  // ALTTO Sequential chemotherapy subgroup
  ["39418883-dfs-seq-10yr", "alttoSeq3", "disease-free-survival", "alttoSub",
    "In the ALTTO sequential chemotherapy subgroup (median follow-up 9.8 years), 10-year disease-free survival was 74% (95% CI 71% to 77%) among 1,147 assigned trastuzumab alone, 76% (95% CI 73% to 79%) among 1,155 assigned lapatinib plus trastuzumab, and 78% (95% CI 75% to 80%) among 1,143 assigned trastuzumab followed by lapatinib."],
  ["39418883-dfs-seq-hr-lt-vs-t", "alttoSeqLt", "disease-free-survival", "alttoSubImprecise",
    "In the ALTTO sequential chemotherapy subgroup (median follow-up 9.8 years), the disease-free survival hazard ratio for lapatinib plus trastuzumab versus trastuzumab alone was 0.85 (95% CI 0.71 to 1.01), which crosses no effect."],
  ["39418883-dfs-seq-hr-tl-vs-t", "alttoSeqTl", "disease-free-survival", "alttoSubImprecise",
    "In the ALTTO sequential chemotherapy subgroup (median follow-up 9.8 years), the disease-free survival hazard ratio for trastuzumab followed by lapatinib versus trastuzumab alone was 0.85 (95% CI 0.71 to 1.01), which crosses no effect."],
  ["39418883-os-seq-10yr", "alttoSeq3", "overall-survival", "alttoSub",
    "In the ALTTO sequential chemotherapy subgroup (median follow-up 9.8 years), 10-year overall survival was 85% (95% CI 83% to 87%) among 1,147 assigned trastuzumab alone, 88% (95% CI 86% to 90%) among 1,155 assigned lapatinib plus trastuzumab, and 89% (95% CI 86% to 90%) among 1,143 assigned trastuzumab followed by lapatinib."],
  ["39418883-os-seq-hr-lt-vs-t", "alttoSeqLt", "overall-survival", "alttoSubImprecise",
    "In the ALTTO sequential chemotherapy subgroup (median follow-up 9.8 years), the overall survival hazard ratio for lapatinib plus trastuzumab versus trastuzumab alone was 0.81 (95% CI 0.63 to 1.03), which crosses no effect."],
  ["39418883-os-seq-hr-tl-vs-t", "alttoSeqTl", "overall-survival", "alttoSubImprecise",
    "In the ALTTO sequential chemotherapy subgroup (median follow-up 9.8 years), the overall survival hazard ratio for trastuzumab followed by lapatinib versus trastuzumab alone was 0.81 (95% CI 0.64 to 1.04), which crosses no effect."],

  // ALTTO Concomitant chemotherapy subgroup
  ["39418883-dfs-conc-10yr", "alttoConc3", "disease-free-survival", "alttoSub",
    "In the ALTTO concomitant chemotherapy subgroup (median follow-up 9.8 years), 10-year disease-free survival was 80% (95% CI 77% to 83%) among 950 assigned trastuzumab alone, 81% (95% CI 78% to 84%) among 938 assigned lapatinib plus trastuzumab, and 81% (95% CI 78% to 83%) among 948 assigned trastuzumab followed by lapatinib."],
  ["39418883-dfs-conc-hr-lt-vs-t", "alttoConcLt", "disease-free-survival", "alttoSubImprecise",
    "In the ALTTO concomitant chemotherapy subgroup (median follow-up 9.8 years), the disease-free survival hazard ratio for lapatinib plus trastuzumab versus trastuzumab alone was 0.95 (95% CI 0.76 to 1.19), which crosses no effect."],
  ["39418883-dfs-conc-hr-tl-vs-t", "alttoConcTl", "disease-free-survival", "alttoSubImprecise",
    "In the ALTTO concomitant chemotherapy subgroup (median follow-up 9.8 years), the disease-free survival hazard ratio for trastuzumab followed by lapatinib versus trastuzumab alone was 1.03 (95% CI 0.82 to 1.28), which crosses no effect."],
  ["39418883-os-conc-10yr", "alttoConc3", "overall-survival", "alttoSub",
    "In the ALTTO concomitant chemotherapy subgroup (median follow-up 9.8 years), 10-year overall survival was 89% (95% CI 87% to 91%) among 950 assigned trastuzumab alone, 90% (95% CI 87% to 92%) among 938 assigned lapatinib plus trastuzumab, and 90% (95% CI 87% to 92%) among 948 assigned trastuzumab followed by lapatinib."],
  ["39418883-os-conc-hr-lt-vs-t", "alttoConcLt", "overall-survival", "alttoSubImprecise",
    "In the ALTTO concomitant chemotherapy subgroup (median follow-up 9.8 years), the overall survival hazard ratio for lapatinib plus trastuzumab versus trastuzumab alone was 0.93 (95% CI 0.68 to 1.27), which crosses no effect."],
  ["39418883-os-conc-hr-tl-vs-t", "alttoConcTl", "overall-survival", "alttoSubImprecise",
    "In the ALTTO concomitant chemotherapy subgroup (median follow-up 9.8 years), the overall survival hazard ratio for trastuzumab followed by lapatinib versus trastuzumab alone was 0.95 (95% CI 0.70 to 1.28), which crosses no effect."],

  // ALTTO Nodal subgroups (Supplementary Table 1)
  ["39418883-dfs-n0-hr-lt-vs-t", "alttoN0Lt", "disease-free-survival", "alttoSubImprecise",
    "In the ALTTO node-negative HER2-positive early breast cancer subgroup (median follow-up 9.8 years), the disease-free survival hazard ratio for lapatinib plus trastuzumab versus trastuzumab alone was 0.94 (95% CI 0.71 to 1.22), which crosses no effect."],
  ["39418883-dfs-n0-hr-tl-vs-t", "alttoN0Tl", "disease-free-survival", "alttoSubImprecise",
    "In the ALTTO node-negative HER2-positive early breast cancer subgroup (median follow-up 9.8 years), the disease-free survival hazard ratio for trastuzumab followed by lapatinib versus trastuzumab alone was 0.96 (95% CI 0.73 to 1.25), which crosses no effect."],
  ["39418883-os-n0-hr-lt-vs-t", "alttoN0Lt", "overall-survival", "alttoSubImprecise",
    "In the ALTTO node-negative HER2-positive early breast cancer subgroup (median follow-up 9.8 years), the overall survival hazard ratio for lapatinib plus trastuzumab versus trastuzumab alone was 0.82 (95% CI 0.53 to 1.24), which crosses no effect."],
  ["39418883-os-n0-hr-tl-vs-t", "alttoN0Tl", "overall-survival", "alttoSubImprecise",
    "In the ALTTO node-negative HER2-positive early breast cancer subgroup (median follow-up 9.8 years), the overall survival hazard ratio for trastuzumab followed by lapatinib versus trastuzumab alone was 0.77 (95% CI 0.50 to 1.17), which crosses no effect."],
  ["39418883-dfs-n1-3-hr-lt-vs-t", "alttoN13Lt", "disease-free-survival", "alttoSubImprecise",
    "In the ALTTO subgroup with 1 to 3 positive lymph nodes (median follow-up 9.8 years), the disease-free survival hazard ratio for lapatinib plus trastuzumab versus trastuzumab alone was 0.79 (95% CI 0.60 to 1.04), which crosses no effect."],
  ["39418883-dfs-n1-3-hr-tl-vs-t", "alttoN13Tl", "disease-free-survival", "alttoSubN13",
    "In the ALTTO subgroup with 1 to 3 positive lymph nodes (median follow-up 9.8 years), the disease-free survival hazard ratio for trastuzumab followed by lapatinib versus trastuzumab alone was 0.72 (95% CI 0.55 to 0.95)."],
  ["39418883-os-n1-3-hr-lt-vs-t", "alttoN13Lt", "overall-survival", "alttoSubImprecise",
    "In the ALTTO subgroup with 1 to 3 positive lymph nodes (median follow-up 9.8 years), the overall survival hazard ratio for lapatinib plus trastuzumab versus trastuzumab alone was 0.87 (95% CI 0.58 to 1.29), which crosses no effect."],
  ["39418883-os-n1-3-hr-tl-vs-t", "alttoN13Tl", "overall-survival", "alttoSubImprecise",
    "In the ALTTO subgroup with 1 to 3 positive lymph nodes (median follow-up 9.8 years), the overall survival hazard ratio for trastuzumab followed by lapatinib versus trastuzumab alone was 0.70 (95% CI 0.46 to 1.06), which crosses no effect."],
  ["39418883-dfs-n4plus-hr-lt-vs-t", "alttoN4PlusLt", "disease-free-survival", "alttoSubImprecise",
    "In the ALTTO subgroup with 4 or more positive lymph nodes (median follow-up 9.8 years), the disease-free survival hazard ratio for lapatinib plus trastuzumab versus trastuzumab alone was 0.92 (95% CI 0.72 to 1.17), which crosses no effect."],
  ["39418883-dfs-n4plus-hr-tl-vs-t", "alttoN4PlusTl", "disease-free-survival", "alttoSubImprecise",
    "In the ALTTO subgroup with 4 or more positive lymph nodes (median follow-up 9.8 years), the disease-free survival hazard ratio for trastuzumab followed by lapatinib versus trastuzumab alone was 1.10 (95% CI 0.87 to 1.39), which crosses no effect."],
  ["39418883-os-n4plus-hr-lt-vs-t", "alttoN4PlusLt", "overall-survival", "alttoSubImprecise",
    "In the ALTTO subgroup with 4 or more positive lymph nodes (median follow-up 9.8 years), the overall survival hazard ratio for lapatinib plus trastuzumab versus trastuzumab alone was 0.90 (95% CI 0.66 to 1.23), which crosses no effect."],
  ["39418883-os-n4plus-hr-tl-vs-t", "alttoN4PlusTl", "overall-survival", "alttoSubImprecise",
    "In the ALTTO subgroup with 4 or more positive lymph nodes (median follow-up 9.8 years), the overall survival hazard ratio for trastuzumab followed by lapatinib versus trastuzumab alone was 1.13 (95% CI 0.84 to 1.51), which crosses no effect."],
  ["39418883-dfs-nna-hr-lt-vs-t", "alttoNnaLt", "disease-free-survival", "alttoSubImprecise",
    "In the ALTTO neoadjuvant chemotherapy subgroup with nodal status not applicable (median follow-up 9.8 years), the disease-free survival hazard ratio for lapatinib plus trastuzumab versus trastuzumab alone was 0.91 (95% CI 0.62 to 1.32), which crosses no effect."],
  ["39418883-dfs-nna-hr-tl-vs-t", "alttoNnaTl", "disease-free-survival", "alttoSubImprecise",
    "In the ALTTO neoadjuvant chemotherapy subgroup with nodal status not applicable (median follow-up 9.8 years), the disease-free survival hazard ratio for trastuzumab followed by lapatinib versus trastuzumab alone was 0.80 (95% CI 0.54 to 1.18), which crosses no effect."],
  ["39418883-os-nna-hr-lt-vs-t", "alttoNnaLt", "overall-survival", "alttoSubImprecise",
    "In the ALTTO neoadjuvant chemotherapy subgroup with nodal status not applicable (median follow-up 9.8 years), the overall survival hazard ratio for lapatinib plus trastuzumab versus trastuzumab alone was 0.77 (95% CI 0.49 to 1.21), which crosses no effect."],
  ["39418883-os-nna-hr-tl-vs-t", "alttoNnaTl", "overall-survival", "alttoSubImprecise",
    "In the ALTTO neoadjuvant chemotherapy subgroup with nodal status not applicable (median follow-up 9.8 years), the overall survival hazard ratio for trastuzumab followed by lapatinib versus trastuzumab alone was 0.64 (95% CI 0.39 to 1.03), which crosses no effect."],

  // ALTTO DFS total events, CNS first recurrence, and 4-arm safety
  ["39418883-dfs-total-events", "alttoItt3", "disease-free-survival", "alttoItt",
    "In the ALTTO final analysis of 6,281 patients with HER2-positive early breast cancer (median follow-up 9.8 years), total disease-free survival events occurred in 423 of 2,097 (20%) assigned trastuzumab alone, 375 of 2,093 (18%) assigned lapatinib plus trastuzumab, and 386 of 2,091 (18%) assigned trastuzumab followed by lapatinib."],
  ["39418883-cns-first-recurrence", "alttoItt3", "cns-recurrence", "alttoItt",
    "In the ALTTO final analysis of 6,281 patients with HER2-positive early breast cancer (median follow-up 9.8 years), central nervous system recurrence as the first site of disease-free survival event occurred in 48 of 2,097 (2%) with trastuzumab alone, 50 of 2,093 (2%) with lapatinib plus trastuzumab, and 52 of 2,091 (2%) with trastuzumab followed by lapatinib."],
  ["39418883-ae-any", "alttoSafety4", "adverse-event", "alttoSafety",
    "In the ALTTO four-arm safety population of 8,269 patients with HER2-positive early breast cancer, any adverse event occurred in 1,835 of 2,076 (88%) treated with trastuzumab alone, 1,979 of 2,061 (96%) with lapatinib plus trastuzumab, 1,956 of 2,076 (94%) with trastuzumab followed by lapatinib, and 1,964 of 2,056 (96%) with lapatinib alone."],
  ["39418883-ae-related", "alttoSafety4", "adverse-event", "alttoSafety",
    "In the ALTTO four-arm safety population of 8,269 patients with HER2-positive early breast cancer, any treatment-related adverse event occurred in 1,329 of 2,076 (64%) with trastuzumab alone, 1,922 of 2,061 (93%) with lapatinib plus trastuzumab, 1,800 of 2,076 (87%) with trastuzumab followed by lapatinib, and 1,857 of 2,056 (90%) with lapatinib alone."],
  ["39418883-ae-discont", "alttoSafety4", "treatment-discontinuation", "alttoSafety",
    "In the ALTTO four-arm safety population of 8,269 patients with HER2-positive early breast cancer, adverse events led to permanent treatment discontinuation in 171 of 2,076 (8%) with trastuzumab alone, 481 of 2,061 (23%) with lapatinib plus trastuzumab, 261 of 2,076 (13%) with trastuzumab followed by lapatinib, and 317 of 2,056 (15%) with lapatinib alone."],
  ["39418883-ae-dosered", "alttoSafety4", "adverse-event", "alttoSafety",
    "In the ALTTO four-arm safety population of 8,269 patients with HER2-positive early breast cancer, adverse events led to dose reduction in 81 of 2,076 (4%) with trastuzumab alone, 413 of 2,061 (20%) with lapatinib plus trastuzumab, 275 of 2,076 (13%) with trastuzumab followed by lapatinib, and 448 of 2,056 (22%) with lapatinib alone."],
  ["39418883-ae-delay", "alttoSafety4", "adverse-event", "alttoSafety",
    "In the ALTTO four-arm safety population of 8,269 patients with HER2-positive early breast cancer, adverse events led to dose interruption or delay in 419 of 2,076 (20%) with trastuzumab alone, 945 of 2,061 (46%) with lapatinib plus trastuzumab, 668 of 2,076 (32%) with trastuzumab followed by lapatinib, and 821 of 2,056 (40%) with lapatinib alone."],
  ["39418883-sae-any", "alttoSafety4", "adverse-event", "alttoSafety",
    "In the ALTTO four-arm safety population of 8,269 patients with HER2-positive early breast cancer, any serious adverse event occurred in 335 of 2,076 (16%) with trastuzumab alone, 466 of 2,061 (23%) with lapatinib plus trastuzumab, 398 of 2,076 (19%) with trastuzumab followed by lapatinib, and 469 of 2,056 (23%) with lapatinib alone."],
  ["39418883-sae-related", "alttoSafety4", "adverse-event", "alttoSafety",
    "In the ALTTO four-arm safety population of 8,269 patients with HER2-positive early breast cancer, any treatment-related serious adverse event occurred in 116 of 2,076 (6%) with trastuzumab alone, 278 of 2,061 (13%) with lapatinib plus trastuzumab, 191 of 2,076 (9%) with trastuzumab followed by lapatinib, and 275 of 2,056 (13%) with lapatinib alone."],
  ["39418883-sae-fatal", "alttoSafety4", "adverse-event", "alttoSafety",
    "In the ALTTO four-arm safety population of 8,269 patients with HER2-positive early breast cancer, fatal serious adverse events occurred in 19 of 2,076 (<1%) with trastuzumab alone, 21 of 2,061 (1%) with lapatinib plus trastuzumab, 20 of 2,076 (<1%) with trastuzumab followed by lapatinib, and 23 of 2,056 (1%) with lapatinib alone."],
  ["39418883-sae-fatal-related", "alttoSafety4", "adverse-event", "alttoSafety",
    "In the ALTTO four-arm safety population of 8,269 patients with HER2-positive early breast cancer, treatment-related fatal serious adverse events occurred in 4 of 2,076 (<1%) with trastuzumab alone, 4 of 2,061 (<1%) with lapatinib plus trastuzumab, 3 of 2,076 (<1%) with trastuzumab followed by lapatinib, and 4 of 2,056 (<1%) with lapatinib alone."],
  ["39418883-cardiac-primary", "alttoSafety4", "cardiac-event", "alttoSafety",
    "In the ALTTO four-arm safety population for HER2-positive early breast cancer, primary cardiac adverse events (severe symptomatic heart failure or cardiac death) occurred in 19 of 2,076 (0.92%) with trastuzumab alone, 21 of 2,061 (1%) with lapatinib plus trastuzumab, 11 of 2,076 (0.53%) with trastuzumab followed by lapatinib, and 9 of 2,056 (0.44%) with lapatinib alone."],
  ["39418883-cardiac-any", "alttoSafety4", "cardiac-event", "alttoSafety",
    "In the ALTTO four-arm safety population for HER2-positive early breast cancer, any cardiac adverse event occurred in 101 of 2,076 (4.87%) with trastuzumab alone, 82 of 2,061 (3.98%) with lapatinib plus trastuzumab, 60 of 2,076 (2.89%) with trastuzumab followed by lapatinib, and 44 of 2,056 (2.14%) with lapatinib alone."],

  // =========================================================================
  // 2. RATIONALE-301 HRQOL (PMID 39435268) — 20/29 results bound
  //    (9 questionnaire completion-rate rows left unbound at paper level)
  // =========================================================================
  ["39435268-ttd-ghs-qol", "r301", "quality-of-life", "r301Ttd",
    "In the open-label RATIONALE-301 trial for first-line unresectable hepatocellular carcinoma (342 assigned tislelizumab, 332 sorafenib), the secondary patient-reported hazard ratio for deterioration in EORTC QLQ-C30 global health status/quality of life with tislelizumab versus sorafenib was 0.68 (95% CI 0.49 to 0.94)."],
  ["39435268-ttd-physical", "r301", "quality-of-life", "r301Ttd",
    "In the open-label RATIONALE-301 trial for first-line unresectable hepatocellular carcinoma (342 assigned tislelizumab, 332 sorafenib), the secondary patient-reported hazard ratio for deterioration in EORTC QLQ-C30 physical functioning with tislelizumab versus sorafenib was 0.45 (95% CI 0.32 to 0.63)."],
  ["39435268-ttd-c30-fatigue", "r301", "quality-of-life", "r301Ttd",
    "In the open-label RATIONALE-301 trial for first-line unresectable hepatocellular carcinoma (342 assigned tislelizumab, 332 sorafenib), the secondary patient-reported hazard ratio for deterioration in EORTC QLQ-C30 fatigue with tislelizumab versus sorafenib was 0.47 (95% CI 0.36 to 0.61)."],
  ["39435268-ttd-hcc18-index", "r301", "quality-of-life", "r301Ttd",
    "In the open-label RATIONALE-301 trial for first-line unresectable hepatocellular carcinoma (342 assigned tislelizumab, 332 sorafenib), the secondary patient-reported hazard ratio for deterioration in the EORTC QLQ-HCC18 symptom index with tislelizumab versus sorafenib was 0.52 (95% CI 0.34 to 0.81)."],
  ["39435268-ttd-hcc18-fatigue", "r301", "quality-of-life", "r301Ttd",
    "In the open-label RATIONALE-301 trial for first-line unresectable hepatocellular carcinoma (342 assigned tislelizumab, 332 sorafenib), the secondary patient-reported hazard ratio for deterioration in EORTC QLQ-HCC18 fatigue with tislelizumab versus sorafenib was 0.59 (95% CI 0.45 to 0.79)."],
  ["39435268-ttd-hcc18-pain", "r301", "quality-of-life", "r301TtdPain",
    "In RATIONALE-301 for first-line unresectable hepatocellular carcinoma, time to deterioration in EORTC QLQ-HCC18 pain showed no clear difference between tislelizumab and sorafenib (HR 0.78, 95% CI 0.56 to 1.09, crosses no effect)."],

  ["39435268-mmrm-ghs-c4", "r301", "quality-of-life", "r301Mmrm",
    "In RATIONALE-301 for first-line unresectable hepatocellular carcinoma at cycle 4, the least-squares mean change from baseline in EORTC QLQ-C30 global health status/quality of life was -0.7 with tislelizumab versus -5.1 with sorafenib (difference 4.4 points, 95% CI 1.4 to 7.3)."],
  ["39435268-mmrm-ghs-c6", "r301", "quality-of-life", "r301Mmrm",
    "In RATIONALE-301 for first-line unresectable hepatocellular carcinoma at cycle 6, the least-squares mean change from baseline in EORTC QLQ-C30 global health status/quality of life was -0.9 with tislelizumab versus -5.9 with sorafenib (difference 5.0 points, 95% CI 1.8 to 8.2)."],
  ["39435268-mmrm-pf-c4", "r301", "quality-of-life", "r301Mmrm",
    "In RATIONALE-301 for first-line unresectable hepatocellular carcinoma at cycle 4, the least-squares mean change from baseline in EORTC QLQ-C30 physical functioning was -1.3 with tislelizumab versus -7.7 with sorafenib (difference 6.4 points, 95% CI 4.2 to 8.6)."],
  ["39435268-mmrm-pf-c6", "r301", "quality-of-life", "r301Mmrm",
    "In RATIONALE-301 for first-line unresectable hepatocellular carcinoma at cycle 6, the least-squares mean change from baseline in EORTC QLQ-C30 physical functioning was -1.0 with tislelizumab versus -7.2 with sorafenib (difference 6.2 points, 95% CI 3.7 to 8.6)."],
  ["39435268-mmrm-c30-fatigue-c4", "r301", "quality-of-life", "r301Mmrm",
    "In RATIONALE-301 for first-line unresectable hepatocellular carcinoma at cycle 4, the least-squares mean change from baseline in EORTC QLQ-C30 fatigue was 1.5 with tislelizumab versus 9.1 with sorafenib (difference -7.6 points, 95% CI -10.6 to -4.7)."],
  ["39435268-mmrm-c30-fatigue-c6", "r301", "quality-of-life", "r301Mmrm",
    "In RATIONALE-301 for first-line unresectable hepatocellular carcinoma at cycle 6, the least-squares mean change from baseline in EORTC QLQ-C30 fatigue was 2.2 with tislelizumab versus 9.8 with sorafenib (difference -7.6 points, 95% CI -10.8 to -4.3)."],
  ["39435268-mmrm-hcc18-index-c4", "r301", "quality-of-life", "r301Mmrm",
    "In RATIONALE-301 for first-line unresectable hepatocellular carcinoma at cycle 4, the least-squares mean change from baseline in the EORTC QLQ-HCC18 symptom index was 1.6 with tislelizumab versus 3.9 with sorafenib (difference -2.3 points, 95% CI -3.8 to -0.8)."],
  ["39435268-mmrm-hcc18-index-c6", "r301", "quality-of-life", "r301Mmrm",
    "In RATIONALE-301 for first-line unresectable hepatocellular carcinoma at cycle 6, the least-squares mean change from baseline in the EORTC QLQ-HCC18 symptom index was 2.2 with tislelizumab versus 4.9 with sorafenib (difference -2.7 points, 95% CI -4.7 to -0.7)."],
  ["39435268-mmrm-hcc18-fatigue-c4", "r301", "quality-of-life", "r301Mmrm",
    "In RATIONALE-301 for first-line unresectable hepatocellular carcinoma at cycle 4, the least-squares mean change from baseline in EORTC QLQ-HCC18 fatigue was 1.9 with tislelizumab versus 8.1 with sorafenib (difference -6.2 points, 95% CI -9.0 to -3.4)."],
  ["39435268-mmrm-hcc18-fatigue-c6", "r301", "quality-of-life", "r301Mmrm",
    "In RATIONALE-301 for first-line unresectable hepatocellular carcinoma at cycle 6, the least-squares mean change from baseline in EORTC QLQ-HCC18 fatigue was 1.8 with tislelizumab versus 7.8 with sorafenib (difference -6.0 points, 95% CI -9.4 to -2.5)."],
  ["39435268-mmrm-hcc18-pain-c4", "r301", "quality-of-life", "r301MmrmPain",
    "In RATIONALE-301 for first-line unresectable hepatocellular carcinoma at cycle 4, the least-squares mean change from baseline in EORTC QLQ-HCC18 pain was 1.9 with tislelizumab versus 2.5 with sorafenib (difference -0.6 points, 95% CI -3.3 to 2.1, crosses no effect)."],
  ["39435268-mmrm-hcc18-pain-c6", "r301", "quality-of-life", "r301MmrmPain",
    "In RATIONALE-301 for first-line unresectable hepatocellular carcinoma at cycle 6, the least-squares mean change from baseline in EORTC QLQ-HCC18 pain was 2.4 with tislelizumab versus 2.8 with sorafenib (difference -0.4 points, 95% CI -3.6 to 2.9, crosses no effect)."],
  ["39435268-vas-change-c4", "r301", "quality-of-life", "r301Vas",
    "In RATIONALE-301 for first-line unresectable hepatocellular carcinoma at cycle four, mean change from baseline in EQ-5D-5L visual analog scale score was -0.4 (SD 14.52) among 213 patients in the tislelizumab arm versus -4.3 (SD 12.92) among 170 patients in the sorafenib arm."],
  ["39435268-vas-change-c6", "r301", "quality-of-life", "r301Vas",
    "In RATIONALE-301 for first-line unresectable hepatocellular carcinoma at cycle six, mean change from baseline in EQ-5D-5L visual analog scale score was -0.2 (SD 17.03) among 161 patients in the tislelizumab arm versus -5.4 (SD 13.09) among 132 patients in the sorafenib arm."],

  // =========================================================================
  // 3. ARASENS Japanese Subgroup (PMID 39527466) — 22/28 results bound
  //    (3 SSE rows, 2 time-to-subsequent-therapy rows, 1 AE table unbound)
  // =========================================================================
  ["39527466-jp-os-hr", "arasensJp", "overall-survival", "arasensJpImprecise",
    "In the ARASENS Japanese subgroup of 148 patients with metastatic hormone-sensitive prostate cancer (63 darolutamide versus 85 placebo, each with ADT and docetaxel), the overall survival hazard ratio was 0.91 (95% CI 0.50 to 1.64; 19 versus 28 deaths), which crosses no effect."],
  ["39527466-jp-os-median", "arasensJp", "overall-survival", "arasensJpSub",
    "In the ARASENS Japanese subgroup with metastatic hormone-sensitive prostate cancer, median overall survival from randomisation was not estimable in either the darolutamide (63 patients) or placebo (85 patients) arm, each given with ADT and docetaxel."],
  ["39527466-jp-mcrpc-hr", "arasensJp", "clinical-progression", "arasensJpSub",
    "In the ARASENS Japanese subgroup of 148 patients with metastatic hormone-sensitive prostate cancer, the hazard ratio for time to metastatic castration-resistant prostate cancer with darolutamide versus placebo (each with ADT and docetaxel) was 0.31 (95% CI 0.17 to 0.55)."],
  ["39527466-jp-mcrpc-median", "arasensJp", "clinical-progression", "arasensJpSub",
    "In the ARASENS Japanese subgroup with metastatic hormone-sensitive prostate cancer, median time to metastatic castration-resistant prostate cancer was not estimable among 63 patients assigned darolutamide versus 25.0 months among 85 assigned placebo, each with ADT and docetaxel."],
  ["39527466-jp-pain-hr", "arasensJp", "quality-of-life", "arasensJpImprecise",
    "In the ARASENS Japanese subgroup of 148 patients with metastatic hormone-sensitive prostate cancer, the hazard ratio for time to pain progression with darolutamide versus placebo (each with ADT and docetaxel) was 0.90 (95% CI 0.51 to 1.58), which crosses no effect."],
  ["39527466-jp-pain-median", "arasensJp", "quality-of-life", "arasensJpSub",
    "In the ARASENS Japanese subgroup with metastatic hormone-sensitive prostate cancer, median time to pain progression was 46.1 months among 63 patients assigned darolutamide versus not estimable among 85 assigned placebo, each with ADT and docetaxel."],
  ["39527466-jp-phys-symp-hr", "arasensJp", "quality-of-life", "arasensJpImprecise",
    "In the ARASENS Japanese subgroup of 148 patients with metastatic hormone-sensitive prostate cancer, the hazard ratio for time to worsening of disease-related physical symptoms with darolutamide versus placebo was 0.93 (95% CI 0.60 to 1.43), which crosses no effect."],
  ["39527466-jp-phys-symp-median", "arasensJp", "quality-of-life", "arasensJpSub",
    "In the ARASENS Japanese subgroup with metastatic hormone-sensitive prostate cancer, median time to worsening of disease-related physical symptoms was 11.0 months among 63 patients assigned darolutamide versus 11.3 months among 85 assigned placebo."],
  ["39527466-jp-subseq-any", "arasensJp", "treatment-received", "arasensJpSub",
    "Among ARASENS Japanese subgroup patients entering survival follow-up, subsequent life-prolonging systemic antineoplastic therapy was received by 19 of 27 (70.4%) in the darolutamide arm versus 56 of 66 (84.8%) in the placebo arm."],
  ["39527466-jp-docetaxel-complete", "arasensJp", "treatment-received", "arasensJpSub",
    "In the ARASENS Japanese subgroup safety analysis set for metastatic hormone-sensitive prostate cancer, 6 cycles of docetaxel were completed by 52 of 63 (82.5%) patients in the darolutamide arm versus 70 of 85 (82.4%) in the placebo arm."],
  ["39527466-jp-docetaxel-dosered", "arasensJp", "adverse-event", "arasensJpSafety",
    "In the ARASENS Japanese subgroup safety analysis set for metastatic hormone-sensitive prostate cancer, docetaxel dose reduction occurred in 33 of 63 (52.4%) patients treated with darolutamide versus 39 of 85 (45.9%) treated with placebo."],
  ["39527466-jp-teae-any", "arasensJp", "adverse-event", "arasensJpSafety",
    "In the ARASENS Japanese subgroup safety analysis set for metastatic hormone-sensitive prostate cancer, any treatment-emergent adverse event occurred in 63 of 63 (100%) patients treated with darolutamide and 85 of 85 (100%) treated with placebo."],
  ["39527466-jp-teae-g3", "arasensJp", "adverse-event", "arasensJpSafety",
    "In the ARASENS Japanese subgroup safety analysis set for metastatic hormone-sensitive prostate cancer, worst severity grade 3 treatment-emergent adverse events occurred in 15 of 63 (23.8%) patients treated with darolutamide versus 19 of 85 (22.4%) treated with placebo."],
  ["39527466-jp-teae-g4", "arasensJp", "adverse-event", "arasensJpSafety",
    "In the ARASENS Japanese subgroup safety analysis set for metastatic hormone-sensitive prostate cancer, worst severity grade 4 treatment-emergent adverse events occurred in 40 of 63 (63.5%) patients treated with darolutamide versus 55 of 85 (64.7%) treated with placebo."],
  ["39527466-jp-teae-g5", "arasensJp", "adverse-event", "arasensJpSafety",
    "In the ARASENS Japanese subgroup safety analysis set for metastatic hormone-sensitive prostate cancer, grade 5 treatment-emergent adverse events occurred in 3 of 63 (4.8%) patients treated with darolutamide versus 1 of 85 (1.2%) treated with placebo."],
  ["39527466-jp-teae-serious", "arasensJp", "adverse-event", "arasensJpSafety",
    "In the ARASENS Japanese subgroup safety analysis set for metastatic hormone-sensitive prostate cancer, serious treatment-emergent adverse events occurred in 37 of 63 (58.7%) patients treated with darolutamide versus 39 of 85 (45.9%) treated with placebo."],
  ["39527466-jp-teae-discont-daro", "arasensJp", "treatment-discontinuation", "arasensJpSafety",
    "In the ARASENS Japanese subgroup safety analysis set for metastatic hormone-sensitive prostate cancer, treatment-emergent adverse events led to permanent discontinuation of darolutamide or placebo in 11 of 63 (17.5%) versus 9 of 85 (10.6%) patients."],
  ["39527466-jp-teae-discont-doc", "arasensJp", "treatment-discontinuation", "arasensJpSafety",
    "In the ARASENS Japanese subgroup safety analysis set for metastatic hormone-sensitive prostate cancer, treatment-emergent adverse events led to permanent discontinuation of docetaxel in 9 of 63 (14.3%) patients in the darolutamide arm versus 12 of 85 (14.1%) in the placebo arm."],
  ["39527466-jp-aesi-falls", "arasensJp", "adverse-event", "arasensJpSafety",
    "In the ARASENS Japanese subgroup safety analysis set for metastatic hormone-sensitive prostate cancer, falls including accident occurred in 7 of 63 (11.1%) patients treated with darolutamide versus 2 of 85 (2.4%) treated with placebo."],
  ["39527466-jp-aesi-cardiac", "arasensJp", "cardiac-event", "arasensJpSafety",
    "In the ARASENS Japanese subgroup safety analysis set for metastatic hormone-sensitive prostate cancer, cardiac disorders occurred in 7 of 63 (11.1%) patients treated with darolutamide versus 2 of 85 (2.4%) treated with placebo."],
  ["39527466-jp-aesi-fracture", "arasensJp", "adverse-event", "arasensJpSafety",
    "In the ARASENS Japanese subgroup safety analysis set for metastatic hormone-sensitive prostate cancer, bone fractures (excluding pathologic fractures) occurred in 6 of 63 (9.5%) patients treated with darolutamide versus 4 of 85 (4.7%) treated with placebo."],
  ["39527466-jp-aesi-rash", "arasensJp", "adverse-event", "arasensJpSafety",
    "In the ARASENS Japanese subgroup safety analysis set for metastatic hormone-sensitive prostate cancer, rash occurred in 13 of 63 (20.6%) patients treated with darolutamide versus 14 of 85 (16.5%) treated with placebo."],

  // =========================================================================
  // 4. NRG-HN004 (PMID 39551064) — 35/40 results bound
  //    (4 competing-mortality rows and 1 adverse-event-table left unbound)
  // =========================================================================
  ["39551064-leadin-completion", "hn004Leadin", "adverse-event", "hn004Leadin",
    "In the NRG-HN004 safety lead-in for cisplatin-ineligible locoregionally advanced head and neck squamous cell carcinoma treated with radiotherapy plus durvalumab, 9 of 10 patients received all 7 planned doses of durvalumab and all 10 completed radiotherapy with no dose-limiting toxicities or grade 5 adverse events."],
  ["39551064-pfs-interim-hr", "hn004", "progression-free-survival", "hn004Interim",
    "At the NRG-HN004 interim futility analysis (median follow-up 6.4 months; 37 events across 115 durvalumab and 58 cetuximab patients), the progression-free survival hazard ratio for radiotherapy plus durvalumab versus cetuximab was 1.05 (95% CI 0.53 to 2.09, crosses no effect), crossing the futility boundary of HR 1."],
  ["39551064-pfs-primary-hr", "hn004", "progression-free-survival", "hn004Primary",
    "In the NRG-HN004 protocol-specified phase 2 primary analysis of 186 patients with cisplatin-ineligible locoregionally advanced head and neck squamous cell carcinoma (median follow-up 1.2 years, 70 events), radiotherapy plus durvalumab did not improve progression-free survival versus cetuximab (HR 1.47, 95% CI 0.86 to 2.52, crosses no effect; 80% lower confidence bound 1.17; one-sided log-rank p = 0.92)."],
  ["39551064-pfs-primary-hr-adj", "hn004", "progression-free-survival", "hn004Primary",
    "In the NRG-HN004 protocol-specified phase 2 primary analysis adjusted for stratification factors (186 patients), the progression-free survival hazard ratio for radiotherapy plus durvalumab versus cetuximab was 1.43 (95% CI 0.84 to 2.45), which crosses no effect."],
  ["39551064-pfs-primary-median", "hn004", "progression-free-survival", "hn004PrimaryRate",
    "In the NRG-HN004 protocol-specified phase 2 primary analysis (median follow-up 1.2 years), median progression-free survival from randomisation was 2.2 years (95% CI 1.2 to not reached) among 123 assigned radiotherapy plus durvalumab versus 2.7 years (95% CI 2.7 to not reached) among 63 assigned radiotherapy plus cetuximab."],
  ["39551064-pfs-primary-2yr", "hn004", "progression-free-survival", "hn004PrimaryRate",
    "In the NRG-HN004 protocol-specified phase 2 primary analysis (median follow-up 1.2 years), 2-year progression-free survival was 51.0% (95% CI 40.7% to 61.2%) among 123 assigned radiotherapy plus durvalumab versus 66.4% (95% CI 52.8% to 80.1%) among 63 assigned radiotherapy plus cetuximab."],
  ["39551064-pfs-sens-hr", "hn004", "progression-free-survival", "hn004Primary",
    "In the NRG-HN004 prespecified sensitivity analysis censoring five durvalumab patients who were allowed to switch to cetuximab, the progression-free survival hazard ratio for radiotherapy plus durvalumab versus cetuximab was 1.49 (95% CI 0.87 to 2.56, crosses no effect; one-sided log-rank p = 0.93)."],
  ["39551064-pfs-sens-hr-adj", "hn004", "progression-free-survival", "hn004Primary",
    "In the NRG-HN004 prespecified sensitivity analysis adjusted for stratification factors, the progression-free survival hazard ratio for radiotherapy plus durvalumab versus cetuximab was 1.46 (95% CI 0.85 to 2.50), which crosses no effect."],
  ["39551064-pfs-ext-hr", "hn004", "progression-free-survival", "hn004PostHoc",
    "In the NRG-HN004 post-hoc extended follow-up analysis of 186 patients (median follow-up 2.3 years), the progression-free survival hazard ratio for radiotherapy plus durvalumab versus cetuximab was 1.33 (95% CI 0.84 to 2.12, crosses no effect; 80% lower confidence bound 1.09; one-sided log-rank p = 0.89)."],
  ["39551064-pfs-ext-hr-adj", "hn004", "progression-free-survival", "hn004PostHoc",
    "In the NRG-HN004 post-hoc extended follow-up analysis adjusted for stratification factors (186 patients), the progression-free survival hazard ratio for radiotherapy plus durvalumab versus cetuximab was 1.33 (95% CI 0.83 to 2.11), which crosses no effect."],
  ["39551064-pfs-ext-median", "hn004", "progression-free-survival", "hn004PostHocRate",
    "In the NRG-HN004 post-hoc extended follow-up analysis (median follow-up 2.3 years), median progression-free survival was 2.2 years (95% CI 1.2 to not reached) among 123 assigned radiotherapy plus durvalumab versus 3.2 years (95% CI 2.1 to not reached) among 63 assigned radiotherapy plus cetuximab."],
  ["39551064-pfs-ext-2yr", "hn004", "progression-free-survival", "hn004PostHocRate",
    "In the NRG-HN004 post-hoc extended follow-up analysis (median follow-up 2.3 years), 2-year progression-free survival was 50.6% (95% CI 41.5% to 59.8%) among 123 assigned radiotherapy plus durvalumab versus 63.7% (95% CI 51.3% to 76.1%) among 63 assigned radiotherapy plus cetuximab."],
  ["39551064-pfs-p16-interaction", "hn004", "progression-free-survival", "hn004Sub",
    "In the NRG-HN004 post-hoc extended follow-up analysis of 186 patients, the treatment-by-p16 status interaction test for progression-free survival was not statistically significant (p = 0.22)."],
  ["39551064-pfs-cps1-interaction", "hn004", "progression-free-survival", "hn004Sub",
    "In the NRG-HN004 post-hoc extended follow-up analysis, the treatment-by-PD-L1 CPS of 1 or higher interaction test for progression-free survival was not statistically significant (p = 0.47)."],
  ["39551064-pfs-cps20-interaction", "hn004", "progression-free-survival", "hn004Sub",
    "In the NRG-HN004 post-hoc extended follow-up analysis, the treatment-by-PD-L1 CPS of 20 or higher interaction test for progression-free survival was not statistically significant (p = 0.12)."],
  ["39551064-pfs-p16neg-2yr", "hn004", "progression-free-survival", "hn004Sub",
    "In the NRG-HN004 post-hoc extended follow-up p16-negative or non-oropharyngeal subgroup (median follow-up 2.3 years), 2-year progression-free survival was 31.4% (95% CI 19.5% to 43.2%) among 65 assigned radiotherapy plus durvalumab versus 55.4% (95% CI 37.3% to 73.5%) among 33 assigned radiotherapy plus cetuximab."],
  ["39551064-pfs-p16pos-2yr", "hn004P16Pos", "progression-free-survival", "hn004Sub",
    "In the NRG-HN004 post-hoc extended follow-up p16-positive oropharyngeal or unknown primary subgroup (median follow-up 2.3 years), 2-year progression-free survival was 72.2% (95% CI 60.3% to 84.2%) among 58 assigned radiotherapy plus durvalumab versus 72.1% (95% CI 55.7% to 88.5%) among 30 assigned radiotherapy plus cetuximab."],
  ["39551064-os-ext-hr", "hn004", "overall-survival", "hn004PostHoc",
    "In the NRG-HN004 post-hoc extended follow-up analysis of 186 patients (58 deaths: 41 durvalumab versus 17 cetuximab), the overall survival hazard ratio for radiotherapy plus durvalumab versus cetuximab was 1.30 (95% CI 0.74 to 2.28, crosses no effect; one-sided log-rank p = 0.82)."],
  ["39551064-os-ext-hr-adj", "hn004", "overall-survival", "hn004PostHoc",
    "In the NRG-HN004 post-hoc extended follow-up multivariable analysis adjusted for stratification factors (58 deaths), the overall survival hazard ratio for radiotherapy plus durvalumab versus cetuximab was 1.28 (95% CI 0.73 to 2.26, crosses no effect; p = 0.393)."],
  ["39551064-os-ext-median", "hn004", "overall-survival", "hn004PostHocRate",
    "In the NRG-HN004 post-hoc extended follow-up analysis (median follow-up 2.3 years), median overall survival was not reached in either the radiotherapy plus durvalumab arm (123 patients, 95% CI 2.9 years to not reached) or the radiotherapy plus cetuximab arm (63 patients, 95% CI 3.2 years to not reached)."],
  ["39551064-os-ext-2yr", "hn004", "overall-survival", "hn004PostHocRate",
    "In the NRG-HN004 post-hoc extended follow-up analysis (median follow-up 2.3 years), 2-year overall survival was 69.3% (95% CI 60.8% to 77.8%) among 123 assigned radiotherapy plus durvalumab versus 77.5% (95% CI 66.7% to 88.3%) among 63 assigned radiotherapy plus cetuximab."],
  ["39551064-lrf-hr", "hn004", "locoregional-recurrence", "hn004Lrf",
    "In the NRG-HN004 post-hoc extended follow-up analysis (50 events), the cause-specific hazard ratio for protocol-specified locoregional failure with radiotherapy plus durvalumab versus cetuximab was 1.71 (printed 95% CI 0.89 to 2.38, crosses no effect; two-sided p = 0.10). An appendix figure prints the same hazard ratio with a higher upper limit, which fits it better."],
  ["39551064-lrf-2yr", "hn004", "locoregional-recurrence", "hn004PostHocRate",
    "In the NRG-HN004 post-hoc extended follow-up analysis, 2-year protocol-specified locoregional failure cumulative incidence was 31.3% (95% CI 23.0% to 40.0%) among 123 assigned radiotherapy plus durvalumab versus 18.9% (95% CI 10.0% to 29.9%) among 63 assigned radiotherapy plus cetuximab."],
  ["39551064-lrf2-hr", "hn004", "locoregional-recurrence", "hn004PostHoc",
    "In the NRG-HN004 post-hoc sensitivity analysis excluding deaths of unknown cause (locoregional failure 2, 36 events), the cause-specific hazard ratio for radiotherapy plus durvalumab versus cetuximab was 1.91 (95% CI 0.87 to 4.19, crosses no effect; two-sided p = 0.10)."],
  ["39551064-lrf2-2yr", "hn004", "locoregional-recurrence", "hn004PostHocRate",
    "In the NRG-HN004 post-hoc sensitivity analysis excluding deaths of unknown cause, 2-year locoregional failure 2 cumulative incidence was 23.5% (95% CI 16.2% to 31.6%) among 123 assigned radiotherapy plus durvalumab versus 13.9% (95% CI 6.4% to 24.1%) among 63 assigned radiotherapy plus cetuximab."],
  ["39551064-dm-hr", "hn004", "distant-metastasis", "hn004PostHoc",
    "In the NRG-HN004 post-hoc extended follow-up analysis (22 events), the cause-specific hazard ratio for distant metastasis as first event with radiotherapy plus durvalumab versus cetuximab was 0.76 (95% CI 0.32 to 1.77, crosses no effect; two-sided p = 0.52)."],
  ["39551064-dm-2yr", "hn004", "distant-metastasis", "hn004PostHocRate",
    "In the NRG-HN004 post-hoc extended follow-up analysis, 2-year distant metastasis cumulative incidence was 9.5% (95% CI 5.0% to 15.7%) among 123 assigned radiotherapy plus durvalumab versus 12.1% (95% CI 5.3% to 22.0%) among 63 assigned radiotherapy plus cetuximab."],
  ["39551064-orr-pet-4mo", "hn004", "objective-response", "hn004Orr",
    "In NRG-HN004 among patients with evaluable four-month FDG-PET/CT imaging after radiotherapy, objective response occurred in 22 of 29 (75.9%, 95% CI 57.9% to 87.8%) treated with durvalumab versus 16 of 22 (72.7%, 95% CI 51.8% to 86.8%) treated with cetuximab (two-sided Fisher's exact p = 1.00)."],
  ["39551064-orr-anyimg-4mo", "hn004", "objective-response", "hn004Orr",
    "In NRG-HN004 post-hoc analysis among patients with any evaluable four-month imaging after radiotherapy, objective response occurred in 54 of 75 (72.0%, 95% CI 61.0% to 80.9%) treated with durvalumab versus 29 of 39 (74.4%, 95% CI 58.9% to 85.4%) treated with cetuximab (two-sided Fisher's exact p = 0.83)."],
  ["39551064-ae-maxgrade-test", "hn004", "adverse-event", "hn004Safety",
    "In the NRG-HN004 safety population (119 durvalumab versus 61 cetuximab), the distribution of maximum grade adverse events (grade 5, 4, 3, and <3) without regard to attribution did not differ significantly between arms (two-sided Fisher's exact p = 0.069)."],
  ["39551064-ae-g5-any", "hn004", "adverse-event", "hn004Safety",
    "In the NRG-HN004 safety population for cisplatin-ineligible locoregionally advanced head and neck cancer, grade 5 fatal adverse events regardless of attribution occurred in 11 of 119 (9%) treated with radiotherapy plus durvalumab versus 1 of 61 (2%) treated with radiotherapy plus cetuximab."],
  ["39551064-ae-tr-sae", "hn004", "adverse-event", "hn004Safety",
    "In the NRG-HN004 safety population for cisplatin-ineligible locoregionally advanced head and neck cancer, treatment-related serious adverse events occurred in 29 of 119 (24%) treated with radiotherapy plus durvalumab versus 15 of 61 (25%) treated with radiotherapy plus cetuximab."],
  ["39551064-ae-tr-g5", "hn004", "adverse-event", "hn004Safety",
    "In the NRG-HN004 safety population for cisplatin-ineligible locoregionally advanced head and neck cancer, treatment-related fatal adverse events occurred in 4 of 119 (3%) treated with radiotherapy plus durvalumab versus 1 of 61 (2%) treated with radiotherapy plus cetuximab."],
  ["39551064-ae-discont", "hn004", "treatment-discontinuation", "hn004Discont",
    "In the NRG-HN004 safety population (Appendix Table A11; drug names were transposed in Results text), adverse events led to discontinuation of durvalumab in 11 of 119 (9%) patients versus cetuximab in 3 of 61 (5%) patients."],
  ["39551064-feeding-tube-1yr", "hn004", "late-normal-tissue-effect", "hn004PostHocRate",
    "In the NRG-HN004 post-hoc analysis 1 year after radiotherapy, feeding tube retention was 19.0% (95% CI 12.1% to 28.7%) in the durvalumab group versus 16.3% (95% CI 8.1% to 30.0%) in the cetuximab group (p = 0.70)."],
];

export const pool554 = definePool({
  pool: 554,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    kind: (r, c) => {
      if (r.endpointType === "safety") return "safety";
      if (r.kind === "interaction-test") return "rate";
      if (descriptiveAnalysis(r) || c.design.comparatorKind === "none" || r.analysis === "interim" || r.id === "39551064-orr-pet-4mo") {
        return "rate";
      }
      return "effect";
    },
    inference: (r, c) => {
      if (r.endpointType === "safety" || c.design.comparatorKind === "none") return "rate-description";
      if (r.subgroup || r.kind === "interaction-test") return "randomized-subgroup";
      return "randomized-comparison";
    },
    uncontrolled: {
      when: (_r, c) => c.design.comparatorKind === "none",
      note: "There was no concurrent comparison group.",
    },
  },
  readings,
});
