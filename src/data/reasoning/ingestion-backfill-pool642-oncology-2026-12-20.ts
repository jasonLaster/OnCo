import batch from "../paper-results-fulltext-pool642-oncology-2026-12-20.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const designs = {
  impassion050Itt: {
    slice: "her2-residual",
    population: {
      cancer: "breast-cancer",
      receptorStatus: ["her2-positive"],
      clinicalStage: ["II", "III"],
      phase: ["neoadjuvant"],
    },
    intervention: ["atezolizumab", "pertuzumab", "trastuzumab", "doxorubicin", "cyclophosphamide", "paclitaxel"],
    comparator: ["pertuzumab", "trastuzumab", "doxorubicin", "cyclophosphamide", "paclitaxel"],
    comparatorKind: "placebo",
  },
  r04_5fu: {
    slice: "rectal-neoadjuvant",
    population: {
      cancer: "colorectal",
      primarySite: ["rectum"],
      clinicalStage: ["II", "III"],
      phase: ["neoadjuvant"],
    },
    intervention: ["fluorouracil", { kind: "radiotherapy", id: "long-course-pelvic-radiotherapy" }],
    comparator: [],
    comparatorKind: "none",
  },
  r04_5fuOxa: {
    slice: "rectal-neoadjuvant",
    population: {
      cancer: "colorectal",
      primarySite: ["rectum"],
      clinicalStage: ["II", "III"],
      phase: ["neoadjuvant"],
    },
    intervention: ["fluorouracil", "oxaliplatin", { kind: "radiotherapy", id: "long-course-pelvic-radiotherapy" }],
    comparator: [],
    comparatorKind: "none",
  },
  r04_cape: {
    slice: "rectal-neoadjuvant",
    population: {
      cancer: "colorectal",
      primarySite: ["rectum"],
      clinicalStage: ["II", "III"],
      phase: ["neoadjuvant"],
    },
    intervention: ["capecitabine", { kind: "radiotherapy", id: "long-course-pelvic-radiotherapy" }],
    comparator: [],
    comparatorKind: "none",
  },
  r04_capeOxa: {
    slice: "rectal-neoadjuvant",
    population: {
      cancer: "colorectal",
      primarySite: ["rectum"],
      clinicalStage: ["II", "III"],
      phase: ["neoadjuvant"],
    },
    intervention: ["capecitabine", "oxaliplatin", { kind: "radiotherapy", id: "long-course-pelvic-radiotherapy" }],
    comparator: [],
    comparatorKind: "none",
  },
  r04_4arm: {
    slice: "rectal-neoadjuvant",
    population: {
      cancer: "colorectal",
      primarySite: ["rectum"],
      clinicalStage: ["II", "III"],
      phase: ["neoadjuvant"],
    },
    intervention: ["capecitabine", "oxaliplatin", { kind: "radiotherapy", id: "long-course-pelvic-radiotherapy" }],
    comparator: ["fluorouracil", { kind: "radiotherapy", id: "long-course-pelvic-radiotherapy" }],
    comparatorKind: "active",
  },
  fungIron: {
    slice: "colon-adjuvant",
    population: {
      cancer: "colorectal",
      primarySite: ["colon", "rectum"],
    },
    intervention: [{ kind: "strategy", id: "preoperative-intravenous-iron" }],
    comparator: [{ kind: "strategy", id: "standard-management" }],
    comparatorKind: "active",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "her2-residual": {
    cohorts: [
      { id: "p642-impassion050-itt", description: "IMpassion050, all randomly assigned patients with high-risk HER2-positive early breast cancer", trial: "impassion050", n: 454 },
      { id: "p642-impassion050-pdl1-pos", description: "IMpassion050, PD-L1-positive (SP142 IC >= 1%) subgroup", trial: "impassion050", containedIn: "p642-impassion050-itt", n: 218 },
      { id: "p642-impassion050-pdl1-neg", description: "IMpassion050, PD-L1-negative (SP142 IC < 1%) subgroup", trial: "impassion050", containedIn: "p642-impassion050-itt", n: 236 },
      { id: "p642-impassion050-safety-neo", description: "IMpassion050, neoadjuvant safety population", trial: "impassion050", containedIn: "p642-impassion050-itt", n: 451 },
      { id: "p642-impassion050-safety-adj", description: "IMpassion050, adjuvant safety population", trial: "impassion050", containedIn: "p642-impassion050-itt", n: 431 },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "rectal-neoadjuvant": {
    cohorts: [
      { id: "p642-nsabp-r04-randomized", description: "NRG Oncology/NSABP R-04, all randomized patients with stage II-III resectable rectal cancer", trial: "nsabp-r-04", n: 1608 },
      { id: "p642-nsabp-r04-hrqol", description: "NRG Oncology/NSABP R-04 HRQOL analytic sample (baseline and >= 1 follow-up)", trial: "nsabp-r-04", containedIn: "p642-nsabp-r04-randomized", n: 1373 },
      { id: "p642-nsabp-r04-5yr", description: "NRG Oncology/NSABP R-04 5-year survivorship HRQOL subsample (baseline and 5-year surveys)", trial: "nsabp-r-04", containedIn: "p642-nsabp-r04-hrqol", n: 344 },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "colon-adjuvant": {
    cohorts: [
      { id: "p642-fung-iron-itt", description: "Fung pilot RCT, adults with colorectal cancer and iron deficiency anaemia scheduled for elective curative resection", trial: "nct03565354", n: 40 },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

export const pool642 = definePool({
  pool: 642,
  results: batch,
  additions,
  designs,
  rules: {
    kind: (r) => (r.endpointType === "safety" ? "safety" : "rate"),
    inference: (r, c) => {
      if (c.design.comparatorKind === "none") return "rate-description";
      if (r.subgroup) return "randomized-subgroup";
      return "randomized-comparison";
    },
    applicability: (r): Record<string, string> =>
      r.subgroup
        ? { subgroup: "Stratified PD-L1 subgroup analysis; no formal treatment-by-PD-L1 interaction test was reported." }
        : {},
  },
  readings: [
    [
      "35763704-pcr-itt",
      "impassion050Itt",
      "pathologic-complete-response",
      "Pathologic complete response is a surrogate endpoint. The confidence interval crosses no effect, and randomized atezolizumab/placebo treatment was stopped early after an unfavorable benefit-risk review.",
      "In IMpassion050, for high-risk HER2-positive early breast cancer, pathologic complete response occurred in 141 of 226 patients (62.4%) with neoadjuvant atezolizumab plus ddAC-PacPH versus 143 of 228 (62.7%) with placebo plus ddAC-PacPH (difference -0.33 percentage points, 95% CI -9.23 to 8.57; P = 0.9551).",
    ],
    [
      "35763704-pcr-pdl1-pos",
      "impassion050Itt",
      "pathologic-complete-response",
      "Pathologic complete response is a surrogate endpoint. The confidence interval crosses no effect, and randomized atezolizumab/placebo treatment was stopped early after an unfavorable benefit-risk review.",
      "In IMpassion050, for PD-L1-positive high-risk HER2-positive early breast cancer, pathologic complete response occurred in 70 of 109 patients (64.2%) with neoadjuvant atezolizumab plus ddAC-PacPH versus 79 of 109 (72.5%) with placebo plus ddAC-PacPH (difference -8.26 percentage points, 95% CI -20.56 to 4.04; P = 0.1846).",
    ],
    [
      "35763704-pcr-pdl1-neg",
      "impassion050Itt",
      "pathologic-complete-response",
      "IMpassion050 missed both coprimary endpoints. PD-L1-negative pCR was a secondary endpoint and the confidence interval crosses no effect.",
      "In IMpassion050, for PD-L1-negative high-risk HER2-positive early breast cancer, pathologic complete response occurred in 71 of 117 patients (60.7%) with neoadjuvant atezolizumab plus ddAC-PacPH versus 64 of 119 (53.8%) with placebo plus ddAC-PacPH (difference 6.90 percentage points, 95% CI -5.69 to 19.49).",
    ],
    [
      "35763704-efs-events",
      "impassion050Itt",
      "event-free-survival",
      "IMpassion050 missed both coprimary endpoints. Event-free survival was a secondary endpoint with immature follow-up (median 15.9 months placebo and 15.7 months atezolizumab) and was not powered for survival.",
      "In IMpassion050, for high-risk HER2-positive early breast cancer, event-free survival events occurred in 12 of 226 patients (5.3%) with atezolizumab plus ddAC-PacPH versus 7 of 228 (3.1%) with placebo plus ddAC-PacPH (P = 0.2084; median EFS not estimable in either group).",
    ],
    [
      "35763704-grade5-ae-overall",
      "impassion050Itt",
      "adverse-event",
      "Safety analyses were descriptive and spanned both neoadjuvant and adjuvant treatment phases; two of the five fatal events were attributed to study treatment by the investigator.",
      "In IMpassion050, for high-risk HER2-positive early breast cancer across neoadjuvant and adjuvant phases, 5 grade 5 adverse events occurred in the atezolizumab plus ddAC-PacPH group versus 0 in the placebo plus ddAC-PacPH group.",
    ],
    [
      "35763704-covid19-neoadjuvant",
      "impassion050Itt",
      "adverse-event",
      "Safety analyses were descriptive; this count reflects any-grade COVID-19 infections during the neoadjuvant phase only.",
      "In IMpassion050, during the neoadjuvant phase for high-risk HER2-positive early breast cancer, any-grade COVID-19 infection occurred in 2 of 226 patients (0.9%) with atezolizumab plus ddAC-PacPH versus 5 of 225 (2.2%) with placebo plus ddAC-PacPH, with 0 grade 3-4 events in either group.",
    ],
    [
      "35763704-covid19-adjuvant",
      "impassion050Itt",
      "adverse-event",
      "Safety analyses were descriptive; this count reflects any-grade COVID-19 infections during the adjuvant phase only.",
      "In IMpassion050, during the adjuvant phase for high-risk HER2-positive early breast cancer, any-grade COVID-19 infection occurred in 5 of 216 patients (2.3%) with atezolizumab plus ddAC-PacPH versus 6 of 215 (2.8%) with placebo plus ddAC-PacPH, with 0 grade 3-4 events in either group.",
    ],
    [
      "35749631-factc-toi-1y-5fu",
      "r04_5fu",
      "quality-of-life",
      "This is a single-arm least-square mean from a mixed-effects model in the HRQOL evaluable subsample (n = 1,040 at 1 year postsurgery out of 1,373 in the analytic sample) without a direct pairwise contrast in this row.",
      "In NRG Oncology/NSABP R-04, for stage II-III resectable rectal cancer assigned to neoadjuvant 5-FU plus radiotherapy, the least-square mean FACT-C Trial Outcome Index score at 1 year postsurgery was 57.8 (SD 12.8).",
    ],
    [
      "35749631-factc-toi-1y-5fu-oxa",
      "r04_5fuOxa",
      "quality-of-life",
      "This is a single-arm least-square mean from a mixed-effects model in the HRQOL evaluable subsample (n = 1,040 at 1 year postsurgery out of 1,373 in the analytic sample) without a direct pairwise contrast in this row.",
      "In NRG Oncology/NSABP R-04, for stage II-III resectable rectal cancer assigned to neoadjuvant 5-FU plus oxaliplatin and radiotherapy, the least-square mean FACT-C Trial Outcome Index score at 1 year postsurgery was 56.5 (SD 13.1).",
    ],
    [
      "35749631-factc-toi-1y-cape",
      "r04_cape",
      "quality-of-life",
      "This is a single-arm least-square mean from a mixed-effects model in the HRQOL evaluable subsample (n = 1,040 at 1 year postsurgery out of 1,373 in the analytic sample) without a direct pairwise contrast in this row.",
      "In NRG Oncology/NSABP R-04, for stage II-III resectable rectal cancer assigned to neoadjuvant capecitabine plus radiotherapy, the least-square mean FACT-C Trial Outcome Index score at 1 year postsurgery was 56.8 (SD 13.3).",
    ],
    [
      "35749631-factc-toi-1y-cape-oxa",
      "r04_capeOxa",
      "quality-of-life",
      "This is a single-arm least-square mean from a mixed-effects model in the HRQOL evaluable subsample (n = 1,040 at 1 year postsurgery out of 1,373 in the analytic sample) without a direct pairwise contrast in this row.",
      "In NRG Oncology/NSABP R-04, for stage II-III resectable rectal cancer assigned to neoadjuvant capecitabine plus oxaliplatin and radiotherapy, the least-square mean FACT-C Trial Outcome Index score at 1 year postsurgery was 58.3 (SD 12.4).",
    ],
    [
      "35749631-fact-ntx13-postrt-5fu",
      "r04_5fu",
      "quality-of-life",
      "This is a single-arm least-square mean from a mixed-effects model in the post-radiotherapy HRQOL subsample (n = 1,314 out of 1,373 in the analytic sample).",
      "In NRG Oncology/NSABP R-04, for stage II-III resectable rectal cancer assigned to neoadjuvant 5-FU plus radiotherapy, the least-square mean FACT-NTX13 neurotoxicity score after radiotherapy was 5.6 (SD 5.1).",
    ],
    [
      "35749631-fact-ntx13-postrt-5fu-oxa",
      "r04_5fuOxa",
      "quality-of-life",
      "This is a single-arm least-square mean from a mixed-effects model in the post-radiotherapy HRQOL subsample (n = 1,314 out of 1,373 in the analytic sample).",
      "In NRG Oncology/NSABP R-04, for stage II-III resectable rectal cancer assigned to neoadjuvant 5-FU plus oxaliplatin and radiotherapy, the least-square mean FACT-NTX13 neurotoxicity score after radiotherapy was 7.6 (SD 6.3).",
    ],
    [
      "35749631-fact-ntx13-postrt-cape",
      "r04_cape",
      "quality-of-life",
      "This is a single-arm least-square mean from a mixed-effects model in the post-radiotherapy HRQOL subsample (n = 1,314 out of 1,373 in the analytic sample).",
      "In NRG Oncology/NSABP R-04, for stage II-III resectable rectal cancer assigned to neoadjuvant capecitabine plus radiotherapy, the least-square mean FACT-NTX13 neurotoxicity score after radiotherapy was 6.7 (SD 7.0).",
    ],
    [
      "35749631-fact-ntx13-postrt-cape-oxa",
      "r04_capeOxa",
      "quality-of-life",
      "This is a single-arm least-square mean from a mixed-effects model in the post-radiotherapy HRQOL subsample (n = 1,314 out of 1,373 in the analytic sample).",
      "In NRG Oncology/NSABP R-04, for stage II-III resectable rectal cancer assigned to neoadjuvant capecitabine plus oxaliplatin and radiotherapy, the least-square mean FACT-NTX13 neurotoxicity score after radiotherapy was 8.1 (SD 6.3).",
    ],
    [
      "35749631-sf36-pcs-5y-treatment",
      "r04_4arm",
      "quality-of-life",
      "The 5-year survivorship subsample was added by later protocol amendment and limited to disease-free survivors (n = 336 in Model 2), without adjustment for multiple comparisons across exploratory analyses.",
      "In NRG Oncology/NSABP R-04, among 336 disease-free rectal cancer survivors assessed at 5 years (Model 2), adjusted SF-36 Physical Component Summary scores varied across the four neoadjuvant chemoradiotherapy arms (F = 3.15, P = 0.025).",
    ],
    [
      "35749631-sf36-mcs-5y-treatment",
      "r04_4arm",
      "quality-of-life",
      "The 5-year survivorship subsample was added by later protocol amendment and limited to disease-free survivors (n = 336 in Model 2), without adjustment for multiple comparisons across exploratory analyses.",
      "In NRG Oncology/NSABP R-04, among 336 disease-free rectal cancer survivors assessed at 5 years (Model 2), adjusted SF-36 Mental Component Summary scores showed no statistically significant variation across the four neoadjuvant chemoradiotherapy arms (F = 0.71, P = 0.544).",
    ],
    [
      "35771891-surgical-complications-any",
      "fungIron",
      "adverse-event",
      "Small single-centre pilot trial (N = 40) underpowered for surgical complications; secondary endpoint with wide uncertainty.",
      "In Fung and colleagues' pilot trial of adults with colorectal cancer and iron deficiency anaemia, any postoperative surgical complication occurred in 11 of 20 patients (55%) given preoperative intravenous iron isomaltoside versus 8 of 20 (40%) given usual care (P = 0.342).",
    ],
    [
      "35771891-qor15-median",
      "fungIron",
      "quality-of-life",
      "Small single-centre pilot trial (N = 40) underpowered for patient-reported recovery; secondary endpoint.",
      "In Fung and colleagues' pilot trial of adults with colorectal cancer and iron deficiency anaemia, median postoperative QoR-15 score was 107 (IQR 100 to 124) with preoperative intravenous iron isomaltoside (n = 20) versus 115 (IQR 103 to 125) with usual care (n = 20; P = 0.547).",
    ],
    [
      "35771891-poor-recovery-qor15",
      "fungIron",
      "quality-of-life",
      "Small single-centre pilot trial (N = 40) underpowered for patient-reported recovery; secondary endpoint.",
      "In Fung and colleagues' pilot trial of adults with colorectal cancer and iron deficiency anaemia, poor postoperative recovery (QoR-15 below 118) occurred in 13 of 20 patients with preoperative intravenous iron isomaltoside versus 11 of 20 with usual care (P = 0.748).",
    ],
    [
      "35771891-surgical-complication-grade3",
      "fungIron",
      "adverse-event",
      "Small single-centre pilot trial (N = 40) underpowered for severe surgical complications; secondary endpoint.",
      "In Fung and colleagues' pilot trial of adults with colorectal cancer and iron deficiency anaemia, grade 3 postoperative surgical complication occurred in 1 of 20 patients given preoperative intravenous iron isomaltoside versus 0 of 20 given usual care.",
    ],
  ],
});
