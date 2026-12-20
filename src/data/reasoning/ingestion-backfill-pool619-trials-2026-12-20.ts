import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool619-trials-2026-12-20.json";
import { definePool, type PoolDesign, type PoolReading, type SliceAdditions } from "./ingestion-pool";
import { impowerAssay } from "./nsclc-resected/bindings";

// --- Populations ---

const r301Pop: Situation = {
  cancer: "hcc",
  performanceStatus: ["0-1"],
  hccSetting: ["unresectable-first-line"],
  childPugh: ["a"],
};

const dfciPop: Situation = {
  cancer: "prostate",
};

const impII: Situation = {
  cancer: "nsclc",
  phase: ["adjuvant-after-primary-surgery"],
  lungStage: ["II", "IIIA"],
  stagingEdition: ["ajcc-7"],
  adjuvantChemotherapy: ["given"],
};
const impPdl1: Situation = { ...impII, pdl1TumourCells: ["1-to-49", "50-or-more"] };
const impPdl50: Situation = { ...impII, pdl1TumourCells: ["50-or-more"] };

const philaPop: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["her2-positive"],
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
  cnsMetastasisStatus: ["none"],
};

// --- Interventions ---

const adtRtDocetaxel: InterventionItem = {
  kind: "strategy",
  id: "adt-radiotherapy-with-or-without-docetaxel",
};

const assay22c3 = "PD-L1 IHC 22C3 pharmDx (TPS)";

const designs = {
  r301: {
    slice: "hcc-treatment",
    population: r301Pop,
    intervention: ["tislelizumab"],
    comparator: ["sorafenib"],
    comparatorKind: "active",
  },
  dfciPrognostic: {
    slice: "prostate-localised",
    population: dfciPop,
    intervention: [adtRtDocetaxel],
    comparator: [],
    comparatorKind: "none",
  },
  imp22c3Bep: {
    slice: "nsclc-resected",
    population: impII,
    intervention: ["atezolizumab"],
    comparator: [],
    comparatorKind: "observation",
    regimen: "impower010-22c3-bep",
  },
  impSp263Pos: {
    slice: "nsclc-resected",
    population: impPdl1,
    intervention: ["atezolizumab"],
    comparator: [],
    comparatorKind: "observation",
    regimen: impowerAssay,
  },
  imp22c3Pos: {
    slice: "nsclc-resected",
    population: impPdl1,
    intervention: ["atezolizumab"],
    comparator: [],
    comparatorKind: "observation",
    regimen: assay22c3,
  },
  impSp263High: {
    slice: "nsclc-resected",
    population: impPdl50,
    intervention: ["atezolizumab"],
    comparator: [],
    comparatorKind: "observation",
    regimen: impowerAssay,
  },
  imp22c3High: {
    slice: "nsclc-resected",
    population: impPdl50,
    intervention: ["atezolizumab"],
    comparator: [],
    comparatorKind: "observation",
    regimen: assay22c3,
  },
  phila: {
    slice: "metastatic-her2",
    population: philaPop,
    intervention: ["pyrotinib", "trastuzumab", "docetaxel"],
    comparator: ["trastuzumab", "docetaxel"],
    comparatorKind: "active",
  },
} as const satisfies Record<string, PoolDesign>;

type DesignKey = keyof typeof designs;

const additions = {
  "hcc-treatment": {
    cohorts: [
      { id: "p619-r301-safety", description: "RATIONALE-301 safety analysis set receiving at least one dose of study drug", n: 662, containedIn: "p554-r301-itt", trial: "rationale-301" },
      { id: "p619-r301-responders", description: "RATIONALE-301 patients with a confirmed objective response by BIRC", n: 67, containedIn: "p554-r301-itt", trial: "rationale-301" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "prostate-localised": {
    cohorts: [
      { id: "p619-dfci05043-all", description: "DFCI 05-043 randomised men with nonmetastatic unfavorable-risk prostate cancer", n: 350, trial: "dfci-05-043" },
      { id: "p619-dfci05043-high-risk", description: "DFCI 05-043 high-risk category (age younger than 70 years, PSA 10 ng/mL or higher, Gleason score 8 to 10)", n: 72, containedIn: "p619-dfci05043-all", trial: "dfci-05-043" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "nsclc-resected": {
    cohorts: [
      { id: "p619-imp010-stage-ii-iiia", description: "IMpower010 randomised stage II to IIIA resected NSCLC population", n: 882, containedIn: "impower010-itt", trial: "nct02486718" },
      { id: "p619-imp010-22c3-bep", description: "IMpower010 stage II to IIIA 22C3 biomarker-evaluable population", n: 527, containedIn: "p619-imp010-stage-ii-iiia", trial: "nct02486718" },
      { id: "p619-imp010-combined-bep", description: "IMpower010 stage II to IIIA combined biomarker-evaluable population assessed by both SP263 and 22C3", n: 524, containedIn: "p619-imp010-22c3-bep", trial: "nct02486718" },
      { id: "p619-imp010-sp263-pos", description: "IMpower010 stage II to IIIA combined-BEP with PD-L1 TC 1% or higher by SP263", n: 272, containedIn: "p619-imp010-combined-bep", trial: "nct02486718" },
      { id: "p619-imp010-22c3-pos", description: "IMpower010 stage II to IIIA 22C3-BEP with PD-L1 TPS 1% or higher by 22C3", n: 306, containedIn: "p619-imp010-22c3-bep", trial: "nct02486718" },
      { id: "p619-imp010-sp263-high", description: "IMpower010 stage II to IIIA combined-BEP with PD-L1 TC 50% or higher by SP263", n: 128, containedIn: "p619-imp010-combined-bep", trial: "nct02486718" },
      { id: "p619-imp010-22c3-high", description: "IMpower010 stage II to IIIA 22C3-BEP with PD-L1 TPS 50% or higher by 22C3", n: 123, containedIn: "p619-imp010-22c3-bep", trial: "nct02486718" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-her2": {
    cohorts: [],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} satisfies SliceAdditions;

const limits = {
  r301Os: "RATIONALE-301 was open label and met overall survival non-inferiority but not superiority; post-study immunotherapy was more frequent in the sorafenib arm, and sorafenib is no longer the sole first-line standard.",
  r301Sec: "Because overall survival superiority was not met in RATIONALE-301, sequential formal superiority testing did not establish statistical superiority for secondary endpoints, and the trial was open label.",
  r301Safety: "RATIONALE-301 was open label and median treatment duration was longer with tislelizumab than with sorafenib; safety analyses were descriptive.",
  dfciProg: "This secondary prognostic analysis derived and tested risk factors within one 350-patient trial cohort without external validation and does not compare randomised treatments.",
  dfciPsa: "This secondary prognostic analysis had no external validation, and Table 2 misprints the baseline PSA reference category label as 10-20 instead of the 4 to below 10 category defined in Methods.",
  dfciPelvic: "Pelvic radiotherapy was given at the treating physician's discretion rather than by random assignment, so this adjusted association is observational and subject to confounding.",
  impAssay: "This retrospective exploratory analysis used unstratified, unadjusted Cox models at the interim cutoff and excluded the China cohort from 22C3 testing; the paper does not state the disease-free survival time origin.",
  philaIrc: "This prespecified interim analysis had a median follow-up of 15.5 months, excluded women with central nervous system metastases, and used a control regimen without pertuzumab.",
  philaSafety: "This interim safety analysis had a median follow-up of 15.5 months and excluded women with central nervous system metastases; later safety counts are reported in the long-term follow-up paper.",
} as const;

type LimitKey = keyof typeof limits;

const readings: readonly PoolReading<DesignKey, LimitKey>[] = [
  // RATIONALE-301 (37796513)
  ["37796513-os-hr", "r301", "overall-survival", "r301Os", "In RATIONALE-301, first-line tislelizumab met overall survival non-inferiority versus sorafenib in unresectable hepatocellular carcinoma (hazard ratio 0.85, 95.003% confidence interval 0.71 to 1.02; non-inferiority upper limit below 1.08; 674 patients), while superiority was not met (one-sided P = 0.04)."],
  ["37796513-os-median", "r301", "overall-survival", "r301Os", "In RATIONALE-301, median overall survival in unresectable hepatocellular carcinoma was 15.9 months (95% confidence interval 13.2 to 19.7) with tislelizumab (342 patients) versus 14.1 months (12.6 to 17.4) with sorafenib (332 patients), and superiority was not met (one-sided P = 0.04)."],
  ["37796513-os-24m", "r301", "overall-survival", "r301Os", "In RATIONALE-301, 24-month overall survival in unresectable hepatocellular carcinoma was 39.0% with tislelizumab (342 patients) versus 31.8% with sorafenib (332 patients)."],
  ["37796513-os-36m", "r301", "overall-survival", "r301Os", "In RATIONALE-301, 36-month overall survival in unresectable hepatocellular carcinoma was 29.2% with tislelizumab (342 patients) versus 20.3% with sorafenib (332 patients)."],
  ["37796513-pfs-hr", "r301", "progression-free-survival", "r301Sec", "In RATIONALE-301, blinded independent review committee progression-free survival in unresectable hepatocellular carcinoma had a hazard ratio of 1.11 (95% confidence interval 0.92 to 1.33; 674 patients) for tislelizumab versus sorafenib, crossing no effect."],
  ["37796513-pfs-median", "r301", "progression-free-survival", "r301Sec", "In RATIONALE-301, median progression-free survival by blinded independent review committee in unresectable hepatocellular carcinoma was 2.1 months (95% confidence interval 2.1 to 3.5) with tislelizumab (342 patients) versus 3.4 months (2.2 to 4.1) with sorafenib (332 patients)."],
  ["37796513-orr", "r301", "objective-response", "r301Sec", "In RATIONALE-301, confirmed objective response by blinded independent review committee in unresectable hepatocellular carcinoma occurred in 49 of 342 patients (14.3%, 95% confidence interval 10.8% to 18.5%) with tislelizumab versus 18 of 332 patients (5.4%, 3.2% to 8.4%) with sorafenib."],
  ["37796513-cr", "r301", "complete-response", "r301Sec", "In RATIONALE-301, confirmed complete response by blinded independent review committee in unresectable hepatocellular carcinoma occurred in 10 of 342 patients (2.9%) with tislelizumab versus 1 of 332 patients (0.3%) with sorafenib."],
  ["37796513-teae-grade3plus", "r301", "adverse-event", "r301Safety", "In the RATIONALE-301 safety analysis set in unresectable hepatocellular carcinoma, grade 3 or higher treatment-emergent adverse events occurred in 163 of 338 patients (48.2%) with tislelizumab versus 212 of 324 patients (65.4%) with sorafenib."],
  ["37796513-trae-grade3plus", "r301", "adverse-event", "r301Safety", "In the RATIONALE-301 safety analysis set in unresectable hepatocellular carcinoma, grade 3 or higher treatment-related adverse events occurred in 75 of 338 patients (22.2%) with tislelizumab versus 173 of 324 patients (53.4%) with sorafenib."],
  ["37796513-teae-disc", "r301", "treatment-discontinuation", "r301Safety", "In the RATIONALE-301 safety analysis set in unresectable hepatocellular carcinoma, treatment-emergent adverse events led to treatment discontinuation in 37 of 338 patients (10.9%) with tislelizumab versus 60 of 324 patients (18.5%) with sorafenib."],
  ["37796513-trae-disc", "r301", "treatment-discontinuation", "r301Safety", "In the RATIONALE-301 safety analysis set in unresectable hepatocellular carcinoma, treatment-related adverse events led to treatment discontinuation in 21 of 338 patients (6.2%) with tislelizumab versus 33 of 324 patients (10.2%) with sorafenib."],
  ["37796513-trae-death", "r301", "adverse-event", "r301Safety", "In the RATIONALE-301 safety analysis set in unresectable hepatocellular carcinoma, treatment-related adverse events leading to death occurred in 3 of 338 patients (0.9%) with tislelizumab versus 2 of 324 patients (0.6%) with sorafenib."],
  ["37796513-imae-grade3plus", "r301", "adverse-event", "r301Safety", "In the RATIONALE-301 safety analysis set in unresectable hepatocellular carcinoma, grade 3 or higher immune-mediated adverse events occurred in 28 of 338 patients (8.3%) with tislelizumab versus 0 of 324 patients with sorafenib."],

  // DFCI 05-043 (37801315)
  ["37801315-high-risk-shr", "dfciPrognostic", "biochemical-or-clinical-failure", "dfciProg", "In the Dana-Farber secondary analysis (Sayan et al.) of 350 men with nonmetastatic unfavorable-risk prostate cancer treated with hormone suppression and radiotherapy with or without docetaxel, the composite high-risk category had a subdistribution hazard ratio of 2.69 (95% confidence interval 1.84 to 3.93; P < 0.001) for PSA failure versus the low-risk category."],
  ["37801315-high-risk-cir-5y", "dfciPrognostic", "biochemical-or-clinical-failure", "dfciProg", "In the Dana-Farber secondary analysis (Sayan et al.) of 350 men with nonmetastatic unfavorable-risk prostate cancer, the 5-year cumulative incidence of PSA failure was 60.5% (95% confidence interval 47.6% to 71.2%) in the high-risk category versus 29.0% (23.6% to 34.5%) in the low-risk category (P < 0.001)."],
  ["37801315-high-risk-cir-3y", "dfciPrognostic", "biochemical-or-clinical-failure", "dfciProg", "In the Dana-Farber secondary analysis (Sayan et al.) of nonmetastatic unfavorable-risk prostate cancer, the 3-year cumulative incidence of PSA failure in the high-risk category (72 men) was 43.8% (95% confidence interval 31.8% to 55.2%)."],
  ["37801315-psa-10-20-shr", "dfciPrognostic", "biochemical-or-clinical-failure", "dfciPsa", "In the Dana-Farber secondary analysis (Sayan et al.) of 350 men with nonmetastatic unfavorable-risk prostate cancer, baseline PSA 10 to 20 ng/mL had a subdistribution hazard ratio of 1.98 (95% confidence interval 1.28 to 3.07; P = 0.002) for PSA failure."],
  ["37801315-psa-gt20-shr", "dfciPrognostic", "biochemical-or-clinical-failure", "dfciPsa", "In the Dana-Farber secondary analysis (Sayan et al.) of 350 men with nonmetastatic unfavorable-risk prostate cancer, baseline PSA above 20 ng/mL had a subdistribution hazard ratio of 3.44 (95% confidence interval 2.25 to 5.26; P < 0.001) for PSA failure."],
  ["37801315-gleason-8-10-shr", "dfciPrognostic", "biochemical-or-clinical-failure", "dfciProg", "In the Dana-Farber secondary analysis (Sayan et al.) of 350 men with nonmetastatic unfavorable-risk prostate cancer, biopsy Gleason score 8 to 10 had a subdistribution hazard ratio of 2.55 (95% confidence interval 1.63 to 3.99; P < 0.001) for PSA failure."],
  ["37801315-age-per5y-shr", "dfciPrognostic", "biochemical-or-clinical-failure", "dfciProg", "In the Dana-Farber secondary analysis (Sayan et al.) of 350 men with nonmetastatic unfavorable-risk prostate cancer, older age per 5-year increment had a subdistribution hazard ratio of 0.82 (95% confidence interval 0.72 to 0.93; P = 0.002) for PSA failure."],
  ["37801315-pelvic-rt-shr", "dfciPrognostic", "biochemical-or-clinical-failure", "dfciPelvic", "In the Dana-Farber secondary analysis (Sayan et al.) of 350 men with nonmetastatic unfavorable-risk prostate cancer, receiving discretionary pelvic radiotherapy had a multivariable subdistribution hazard ratio of 0.58 (95% confidence interval 0.37 to 0.94; P = 0.03) for PSA failure versus no pelvic radiotherapy."],

  // IMpower010 SP263 vs 22C3 (37903590) — exploratory biomarker subgroups
  ["37903590-dfs-22c3-bep", "imp22c3Bep", "disease-free-survival", "impAssay", "In the IMpower010 exploratory biomarker analysis of stage II to IIIA resected non-small-cell lung cancer (22C3 biomarker-evaluable population, 527 patients), the unstratified disease-free survival hazard ratio for adjuvant atezolizumab versus best supportive care was 0.73 (95% confidence interval 0.56 to 0.95)."],
  ["37903590-dfs-sp263-pos", "impSp263Pos", "disease-free-survival", "impAssay", "In the IMpower010 exploratory biomarker analysis of stage II to IIIA resected non-small-cell lung cancer with PD-L1 TC 1% or higher by SP263 (272 patients in the combined biomarker-evaluable population), the unstratified disease-free survival hazard ratio for adjuvant atezolizumab versus best supportive care was 0.58 (95% confidence interval 0.40 to 0.85)."],
  ["37903590-dfs-22c3-pos", "imp22c3Pos", "disease-free-survival", "impAssay", "In the IMpower010 exploratory biomarker analysis of stage II to IIIA resected non-small-cell lung cancer with PD-L1 TPS 1% or higher by 22C3 (306 patients in the 22C3 biomarker-evaluable population), the unstratified disease-free survival hazard ratio for adjuvant atezolizumab versus best supportive care was 0.65 (95% confidence interval 0.45 to 0.95)."],
  ["37903590-dfs-sp263-high", "impSp263High", "disease-free-survival", "impAssay", "In the IMpower010 exploratory biomarker analysis of stage II to IIIA resected non-small-cell lung cancer with PD-L1 TC 50% or higher by SP263 (128 patients in the combined biomarker-evaluable population), the unstratified disease-free survival hazard ratio for adjuvant atezolizumab versus best supportive care was 0.27 (95% confidence interval 0.14 to 0.53)."],
  ["37903590-dfs-22c3-high", "imp22c3High", "disease-free-survival", "impAssay", "In the IMpower010 exploratory biomarker analysis of stage II to IIIA resected non-small-cell lung cancer with PD-L1 TPS 50% or higher by 22C3 (123 patients in the 22C3 biomarker-evaluable population), the unstratified disease-free survival hazard ratio for adjuvant atezolizumab versus best supportive care was 0.31 (95% confidence interval 0.16 to 0.60)."],

  // PHILA primary report (37907210) — ONLY results NOT superseded by 41839514 (pool 488)
  ["37907210-pfs-irc-hr", "phila", "progression-free-survival", "philaIrc", "In the PHILA interim analysis of 590 women with untreated HER2-positive metastatic breast cancer, independent review committee progression-free survival favoured pyrotinib plus trastuzumab and docetaxel over placebo plus trastuzumab and docetaxel (hazard ratio 0.35, 95% confidence interval 0.27 to 0.46; one-sided P < 0.001)."],
  ["37907210-pfs-irc-median", "phila", "progression-free-survival", "philaIrc", "In the PHILA interim analysis of untreated HER2-positive metastatic breast cancer, independent review committee median progression-free survival was 33.0 months (95% confidence interval 19.4 to not reached) with pyrotinib plus trastuzumab and docetaxel (297 patients) versus 10.4 months (10.2 to 12.2) with placebo plus trastuzumab and docetaxel (293 patients)."],
  ["37907210-pfs-inv-12m", "phila", "progression-free-survival", "philaIrc", "In the PHILA interim analysis of untreated HER2-positive metastatic breast cancer, investigator-assessed 12-month progression-free survival was 74.3% (95% confidence interval 68.1% to 79.5%) with pyrotinib plus trastuzumab and docetaxel (297 patients) versus 44.0% (37.5% to 50.3%) with placebo plus trastuzumab and docetaxel (293 patients)."],
  ["37907210-pfs-inv-24m", "phila", "progression-free-survival", "philaIrc", "In the PHILA interim analysis of untreated HER2-positive metastatic breast cancer, investigator-assessed 24-month progression-free survival was 50.3% (95% confidence interval 41.9% to 58.1%) with pyrotinib plus trastuzumab and docetaxel (297 patients) versus 16.6% (10.7% to 23.7%) with placebo plus trastuzumab and docetaxel (293 patients)."],
  ["37907210-orr-irc", "phila", "objective-response", "philaIrc", "In the PHILA interim analysis of untreated HER2-positive metastatic breast cancer, independent review committee objective response occurred in 262 of 297 patients (88%, 95% confidence interval 84% to 92%) with pyrotinib plus trastuzumab and docetaxel versus 213 of 293 patients (73%, 67% to 78%) with placebo plus trastuzumab and docetaxel (stratified one-sided P < 0.001)."],
  ["37907210-trae-dose-reduction", "phila", "adverse-event", "philaSafety", "In the PHILA interim safety analysis of untreated HER2-positive metastatic breast cancer, treatment-related adverse events led to dose reduction of any component in 77 of 297 patients (26%) with pyrotinib plus trastuzumab and docetaxel versus 9 of 293 patients (3%) with placebo plus trastuzumab and docetaxel."],
  ["37907210-trae-deaths", "phila", "adverse-event", "philaSafety", "In the PHILA interim safety analysis of untreated HER2-positive metastatic breast cancer, no treatment-related deaths occurred among 297 patients with pyrotinib plus trastuzumab and docetaxel and 1 treatment-related death occurred among 293 patients with placebo plus trastuzumab and docetaxel."],
];

export const pool619 = definePool({
  pool: 619,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    kind: (row, { design }) => {
      if (row.endpointType === "safety") return "safety";
      if (design.comparatorKind === "none") return "rate";
      if (row.subgroup || row.analysis === "exploratory" || row.analysis === "post-hoc") return "rate";
      return "effect";
    },
    inference: (row, { design }) => {
      if (row.endpointType === "safety") return "rate-description";
      if (design.comparatorKind === "none") {
        return row.kind === "relative-effect" ? "prognostic-association" : "observational-rate";
      }
      if (row.subgroup || row.analysis === "exploratory" || row.analysis === "post-hoc") return "randomized-subgroup";
      return "randomized-comparison";
    },
    applicability: (row) => {
      const notes: Record<string, string> = {};
      if (row.analysis === "exploratory") {
        notes.analysis = "Exploratory analysis without adjustment for multiple comparisons.";
      }
      if (row.analysis === "post-hoc") {
        notes.analysis = "Post-hoc analysis without prespecified type I error control.";
      }
      if (row.subgroup) {
        notes.subgroup = row.subgroup.prespecified
          ? `Prespecified subgroup: ${row.subgroup.definition}.`
          : `Unplanned or exploratory subgroup: ${row.subgroup.definition}.`;
      }
      if (row.kind === "relative-effect" && row.confidenceInterval && row.confidenceInterval.lower <= 1 && row.confidenceInterval.upper >= 1) {
        notes.imprecise = "The confidence interval crosses no effect.";
      }
      return notes;
    },
    uncontrolled: {
      when: (_, { design }) => design.comparatorKind === "none",
      note: "This secondary prognostic analysis does not compare randomised treatment arms.",
    },
  },
  readings,
});
