import batch from "../paper-results-fulltext-pool649-oncology-2026-12-20.json";
import { definePool, descriptiveAnalysis, type PoolDesign } from "./ingestion-pool";
import type { Situation } from "@/lib/reasoning/situation";

const ipatPop = { cancer: "prostate", prostateDiseaseState: ["mcrpc"] } as const satisfies Situation;
const polarCombinedPop = {
  cancer: "colorectal",
  phase: ["adjuvant-after-primary-surgery", "metastatic-first-line"],
} as const satisfies Situation;
const polarAPop = {
  cancer: "colorectal",
  clinicalStage: ["II", "III"],
  phase: ["adjuvant-after-primary-surgery"],
} as const satisfies Situation;
const polarMPop = {
  cancer: "colorectal",
  phase: ["metastatic-first-line"],
} as const satisfies Situation;
const orient3Pop = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-later-line"],
  nsclcHistology: ["squamous"],
} as const satisfies Situation;
const pal2Pop = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
} as const satisfies Situation;
const pal3Pop = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
} as const satisfies Situation;

const cam = { kind: "strategy", id: "calmangafodipir" } as const;
const ipatTx = ["ipatasertib", "abiraterone", "prednisone"] as const;
const ipatCtrl = ["abiraterone", "prednisone"] as const;
const polarTx = [cam, "folfox"] as const;
const polarCtrl = ["folfox"] as const;

const designs = {
  ipat: {
    slice: "metastatic-prostate",
    population: ipatPop,
    intervention: ipatTx,
    comparator: ipatCtrl,
    comparatorKind: "placebo",
  },
  ipatExp: {
    slice: "metastatic-prostate",
    population: ipatPop,
    intervention: ipatTx,
    comparator: [],
    comparatorKind: "none",
  },
  polarAll: {
    slice: "metastatic-colorectal",
    population: polarCombinedPop,
    intervention: polarTx,
    comparator: polarCtrl,
    comparatorKind: "placebo",
  },
  polarA: {
    slice: "colon-adjuvant",
    population: polarAPop,
    intervention: polarTx,
    comparator: polarCtrl,
    comparatorKind: "placebo",
  },
  polarM: {
    slice: "metastatic-colorectal",
    population: polarMPop,
    intervention: polarTx,
    comparator: polarCtrl,
    comparatorKind: "placebo",
  },
  orient3: {
    slice: "metastatic-nsclc",
    population: orient3Pop,
    intervention: ["sintilimab"],
    comparator: ["docetaxel"],
    comparatorKind: "active",
  },
  orient3Sinti: {
    slice: "metastatic-nsclc",
    population: orient3Pop,
    intervention: ["sintilimab"],
    comparator: [],
    comparatorKind: "none",
  },
  pal2: {
    slice: "metastatic-hrpos",
    population: pal2Pop,
    intervention: ["palbociclib", "letrozole"],
    comparator: ["letrozole"],
    comparatorKind: "placebo",
  },
  pal3: {
    slice: "metastatic-hrpos",
    population: pal3Pop,
    intervention: ["palbociclib", "fulvestrant"],
    comparator: ["fulvestrant"],
    comparatorKind: "placebo",
  },
} as const satisfies Record<string, PoolDesign>;

const IPAT_EXP_LIMIT = "Secondary pharmacokinetic exposure-response model from a single-dose phase 3 trial; exposure was simulated at nominal daily dosing rather than randomly assigned.";
const IPAT_TX_LIMIT = "Secondary analysis from the IPATential150 exposure-response dataset; safety counts are descriptive.";
const POLAR_PRIMARY_LIMIT = "Both POLAR-A and POLAR-M terminated early because of serious hypersensitivity reactions, requiring a combined modified intention-to-treat primary analysis.";
const POLAR_SEC_LIMIT = "The POLAR program missed its combined primary endpoint and terminated early because of serious hypersensitivity reactions, limiting study-level and subgroup precision.";
const ORIENT3_LIMIT = "Open-label phase 3 trial conducted in China; ten patients in the docetaxel arm who received anti-PD-1/PD-L1 therapy before documented progression were excluded from the full analysis set.";
const ORIENT3_BIO_LIMIT = "Exploratory single-arm biomarker analysis within the sintilimab arm without a control interaction test or multiplicity adjustment.";
const PALOMA_LIMIT = "Post hoc unstratified subgroup analysis without multiplicity adjustment, re-reporting previously published progression-free survival cuts.";

// Unbound at paper level: ORIENT-3 disease control rate and duration of response; PALOMA-2 and PALOMA-3 time to first subsequent chemotherapy (time-to-treatment is CAR T-cell leukapheresis-to-infusion).
export const pool649 = definePool({
  pool: 649,
  results: batch,
  designs,
  additions: {
    "metastatic-prostate": {
      cohorts: [
        {
          id: "p649-ipat-itt",
          n: 1101,
          description: "IPATential150 intention-to-treat exposure-response analysis population with metastatic castration-resistant prostate cancer",
          trial: "ipatential150",
        },
        {
          id: "p649-ipat-pten",
          n: 521,
          description: "IPATential150 patients with PTEN-loss metastatic castration-resistant prostate cancer",
          trial: "ipatential150",
          containedIn: "p649-ipat-itt",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "colon-adjuvant": {
      cohorts: [
        {
          id: "p649-polar-a-mitt",
          n: 239,
          description: "POLAR-A adjuvant colorectal cancer modified intention-to-treat patients with month-nine CIPN data",
          trial: "polar-a",
        },
        {
          id: "p649-polar-a-saf",
          n: 297,
          description: "POLAR-A adjuvant colorectal cancer safety analysis set",
          trial: "polar-a",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "metastatic-colorectal": {
      cohorts: [
        {
          id: "p649-polar-combined-mitt",
          n: 351,
          description: "Combined POLAR-A and POLAR-M modified intention-to-treat patients with month-nine CIPN data",
          trial: "polar-m",
        },
        {
          id: "p649-polar-m-mitt",
          n: 166,
          description: "POLAR-M metastatic colorectal cancer modified intention-to-treat patients with month-nine CIPN data",
          trial: "polar-m",
        },
        {
          id: "p649-polar-m-saf",
          n: 285,
          description: "POLAR-M metastatic colorectal cancer safety analysis set",
          trial: "polar-m",
        },
        {
          id: "p649-polar-combined-saf",
          n: 582,
          description: "Combined POLAR-A and POLAR-M safety analysis set",
          trial: "polar-m",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "metastatic-nsclc": {
      cohorts: [
        {
          id: "p649-orient3-rand",
          n: 290,
          description: "ORIENT-3 randomised patients with previously treated stage IIIB, IIIC or IV squamous NSCLC",
          trial: "orient-3",
        },
        {
          id: "p649-orient3-fas",
          n: 280,
          description: "ORIENT-3 full analysis set excluding ten docetaxel-arm patients who received anti-PD-1/PD-L1 therapy before progression",
          trial: "orient-3",
          containedIn: "p649-orient3-rand",
        },
        {
          id: "p649-orient3-saf",
          n: 274,
          description: "ORIENT-3 safety set receiving at least one dose of study treatment",
          trial: "orient-3",
          containedIn: "p649-orient3-rand",
        },
        {
          id: "p649-orient3-rna-sinti",
          n: 61,
          description: "ORIENT-3 sintilimab-arm patients with qualified baseline tumour RNA sequencing",
          trial: "orient-3",
          containedIn: "p649-orient3-fas",
        },
        {
          id: "p649-orient3-cfdna-sinti",
          n: 135,
          description: "ORIENT-3 sintilimab-arm patients with baseline cell-free DNA sequencing",
          trial: "orient-3",
          containedIn: "p649-orient3-fas",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "metastatic-hrpos": {
      cohorts: [
        {
          id: "p649-pal2-itt",
          n: 666,
          description: "PALOMA-2 intention-to-treat population with HR-positive, HER2-negative advanced breast cancer",
          trial: "paloma-2",
        },
        {
          id: "p649-pal2-visceral",
          n: 324,
          description: "PALOMA-2 visceral disease subgroup",
          trial: "paloma-2",
          containedIn: "p649-pal2-itt",
        },
        {
          id: "p649-pal2-nonvisceral",
          n: 340,
          description: "PALOMA-2 nonvisceral disease subgroup",
          trial: "paloma-2",
          containedIn: "p649-pal2-itt",
        },
        {
          id: "p649-pal2-dfi-le12",
          n: 146,
          description: "PALOMA-2 subgroup with disease-free interval of 12 months or less",
          trial: "paloma-2",
          containedIn: "p649-pal2-itt",
        },
        {
          id: "p649-pal2-dfi-gt12",
          n: 272,
          description: "PALOMA-2 subgroup with disease-free interval longer than 12 months",
          trial: "paloma-2",
          containedIn: "p649-pal2-itt",
        },
        {
          id: "p649-pal3-itt",
          n: 521,
          description: "PALOMA-3 intention-to-treat population with HR-positive, HER2-negative advanced breast cancer",
          trial: "paloma-3",
        },
        {
          id: "p649-pal3-visceral",
          n: 313,
          description: "PALOMA-3 visceral disease subgroup",
          trial: "paloma-3",
          containedIn: "p649-pal3-itt",
        },
        {
          id: "p649-pal3-nonvisceral",
          n: 208,
          description: "PALOMA-3 nonvisceral disease subgroup",
          trial: "paloma-3",
          containedIn: "p649-pal3-itt",
        },
        {
          id: "p649-pal3-et-sens",
          n: 412,
          description: "PALOMA-3 endocrine-sensitive subgroup",
          trial: "paloma-3",
          containedIn: "p649-pal3-itt",
        },
        {
          id: "p649-pal3-et-res",
          n: 109,
          description: "PALOMA-3 endocrine-resistant subgroup",
          trial: "paloma-3",
          containedIn: "p649-pal3-itt",
        },
        {
          id: "p649-pal3-no-prior-ct",
          n: 344,
          description: "PALOMA-3 subgroup without prior chemotherapy in advanced breast cancer",
          trial: "paloma-3",
          containedIn: "p649-pal3-itt",
        },
        {
          id: "p649-pal3-prior-ct",
          n: 177,
          description: "PALOMA-3 subgroup with prior chemotherapy in advanced breast cancer",
          trial: "paloma-3",
          containedIn: "p649-pal3-itt",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
  },
  readings: [
    // PMID 36305957 — IPATential150 exposure-response
    [
      "36305957-rpfs-pten-auc",
      "ipatExp",
      "radiographic-progression-free-survival",
      IPAT_EXP_LIMIT,
      "In IPATential150 among 521 men with PTEN-loss metastatic castration-resistant prostate cancer, the adjusted radiographic progression-free survival hazard ratio was 0.92 (95% CI 0.87 to 0.98; P = 0.011) per 1000 ng h/mL increase in ipatasertib steady-state exposure.",
    ],
    [
      "36305957-rpfs-pten-tx",
      "ipat",
      "radiographic-progression-free-survival",
      IPAT_TX_LIMIT,
      "In IPATential150 among 521 men with PTEN-loss metastatic castration-resistant prostate cancer, the univariable radiographic progression-free survival hazard ratio for ipatasertib versus placebo with abiraterone and prednisone or prednisolone was 0.78 (95% CI 0.62 to 0.99; P = 0.039).",
    ],
    [
      "36305957-rpfs-itt-tx",
      "ipat",
      "radiographic-progression-free-survival",
      IPAT_TX_LIMIT,
      "In the IPATential150 intention-to-treat exposure-response analysis of 1,101 men with metastatic castration-resistant prostate cancer, the radiographic progression-free survival hazard ratio for ipatasertib versus placebo with abiraterone and prednisone or prednisolone was 0.84 (95% CI 0.71 to 0.99; P = 0.038).",
    ],
    [
      "36305957-sae",
      "ipat",
      "adverse-event",
      IPAT_TX_LIMIT,
      "In IPATential150 for metastatic castration-resistant prostate cancer, serious adverse events were reported in 218 patients (39.6%) in the ipatasertib arm versus 124 (22.7%) in the placebo arm.",
    ],
    [
      "36305957-ae-disc",
      "ipat",
      "treatment-discontinuation",
      IPAT_TX_LIMIT,
      "In IPATential150 for metastatic castration-resistant prostate cancer, adverse events leading to treatment discontinuation were reported in 116 patients (21.1%) in the ipatasertib arm versus 28 (5.13%) in the placebo arm.",
    ],
    [
      "36305957-diarrhea-g3",
      "ipat",
      "adverse-event",
      IPAT_TX_LIMIT,
      "In IPATential150 for metastatic castration-resistant prostate cancer, grade 3 or higher diarrhoea was reported in 57 patients (10.3%) in the ipatasertib arm versus 4 (0.733%) in the placebo arm.",
    ],
    [
      "36305957-hyperglycemia-g2",
      "ipat",
      "adverse-event",
      IPAT_TX_LIMIT,
      "In IPATential150 for metastatic castration-resistant prostate cancer, grade 2 or higher hyperglycaemia was reported in 190 patients (34.5%) in the ipatasertib arm versus 41 (7.51%) in the placebo arm.",
    ],
    [
      "36305957-rash-g2",
      "ipat",
      "adverse-event",
      IPAT_TX_LIMIT,
      "In IPATential150 for metastatic castration-resistant prostate cancer, grade 2 or higher rash was reported in 162 patients (29.4%) in the ipatasertib arm versus 10 (1.83%) in the placebo arm.",
    ],
    [
      "36305957-or-sae-auc",
      "ipatExp",
      "adverse-event",
      IPAT_EXP_LIMIT,
      "In IPATential150 (n = 1,101), the odds ratio for serious adverse events was 1.22 (95% CI 1.15 to 1.30) per 1000 ng h/mL increase in ipatasertib steady-state exposure.",
    ],
    [
      "36305957-or-disc-auc",
      "ipatExp",
      "treatment-discontinuation",
      IPAT_EXP_LIMIT,
      "In IPATential150 (n = 1,101), the odds ratio for adverse events leading to treatment discontinuation was 1.37 (95% CI 1.26 to 1.49) per 1000 ng h/mL increase in ipatasertib steady-state exposure.",
    ],
    [
      "36305957-or-hgl2-auc",
      "ipatExp",
      "adverse-event",
      IPAT_EXP_LIMIT,
      "In IPATential150 (n = 1,101), the odds ratio for grade 2 or higher hyperglycaemia was 1.67 (95% CI 1.52 to 1.84) per 1000 ng h/mL increase in ipatasertib steady-state exposure.",
    ],
    [
      "36305957-or-dr3-tx",
      "ipat",
      "adverse-event",
      IPAT_TX_LIMIT,
      "In IPATential150 (n = 1,101), the adjusted odds ratio for grade 3 or higher diarrhoea with ipatasertib versus placebo was 16.3 (95% CI 6.6 to 54.1).",
    ],
    // PMID 36308441 — POLAR-A / POLAR-M
    [
      "36308441-cipn-combined-rr",
      "polarAll",
      "adverse-event",
      POLAR_PRIMARY_LIMIT,
      "In the combined POLAR-A and POLAR-M primary analysis (n = 351; 175 calmangafodipir 5 μmol/kg vs 176 placebo), calmangafodipir increased the risk of patient-reported moderate-to-severe chemotherapy-induced peripheral neuropathy at month 9 (RR 1.37, 95% CI 1.01 to 1.86; P = 0.045).",
    ],
    [
      "36308441-cipn-combined-pct",
      "polarAll",
      "adverse-event",
      POLAR_PRIMARY_LIMIT,
      "In the combined POLAR-A and POLAR-M primary analysis, moderate-to-severe chemotherapy-induced peripheral neuropathy at month 9 occurred in 54.3% of 175 patients receiving calmangafodipir 5 μmol/kg versus 40.3% of 176 receiving placebo.",
    ],
    [
      "36308441-cipn-polar-a-rr",
      "polarA",
      "adverse-event",
      POLAR_SEC_LIMIT,
      "In POLAR-A for adjuvant colorectal cancer (120 calmangafodipir 5 μmol/kg vs 119 placebo), the relative risk for moderate-to-severe peripheral neuropathy at month nine was 1.52 (95% CI 1.05 to 2.21; P = 0.03).",
    ],
    [
      "36308441-cipn-polar-m-5-rr",
      "polarM",
      "adverse-event",
      POLAR_SEC_LIMIT,
      "In POLAR-M for metastatic colorectal cancer (55 calmangafodipir 5 μmol/kg vs 57 placebo), the relative risk for moderate-to-severe peripheral neuropathy at month nine was 1.10 (95% CI 0.64 to 1.89; P = 0.74), crossing no effect.",
    ],
    [
      "36308441-cipn-polar-m-2-rr",
      "polarM",
      "adverse-event",
      POLAR_SEC_LIMIT,
      "In POLAR-M for metastatic colorectal cancer (54 calmangafodipir 2 μmol/kg vs 57 placebo), the relative risk for moderate-to-severe peripheral neuropathy at month nine was 1.38 (95% CI 0.82 to 2.34; P = 0.23), crossing no effect.",
    ],
    [
      "36308441-cipn-polar-m-asian",
      "polarM",
      "adverse-event",
      POLAR_SEC_LIMIT,
      "In the Asian subgroup of POLAR-M for metastatic colorectal cancer, the relative risk for moderate-to-severe peripheral neuropathy with calmangafodipir versus placebo was 1.30 (95% CI 0.62 to 2.76; P = 0.49), crossing no effect.",
    ],
    [
      "36308441-cipn-polar-m-nonasian",
      "polarM",
      "adverse-event",
      POLAR_SEC_LIMIT,
      "In the non-Asian subgroup of POLAR-M for metastatic colorectal cancer, the relative risk for moderate-to-severe peripheral neuropathy with calmangafodipir versus placebo was 0.89 (95% CI 0.40 to 2.00; P = 0.79), crossing no effect.",
    ],
    [
      "36308441-hypersensitivity-sae-combined",
      "polarAll",
      "adverse-event",
      POLAR_SEC_LIMIT,
      "Across the POLAR-A and POLAR-M safety populations, serious hypersensitivity reactions occurred in 12 of 336 patients receiving calmangafodipir versus 2 of 246 receiving placebo.",
    ],
    [
      "36308441-polar-a-trsae",
      "polarA",
      "adverse-event",
      POLAR_SEC_LIMIT,
      "In POLAR-A for adjuvant colorectal cancer, treatment-related serious adverse events occurred in 8 of 147 patients receiving calmangafodipir 5 μmol/kg versus 0 of 150 receiving placebo.",
    ],
    [
      "36308441-polar-a-sae-disc",
      "polarA",
      "treatment-discontinuation",
      POLAR_SEC_LIMIT,
      "In POLAR-A for adjuvant colorectal cancer, serious adverse events leading to study treatment withdrawal occurred in 9 of 147 patients receiving calmangafodipir 5 μmol/kg versus 4 of 150 receiving placebo.",
    ],
    [
      "36308441-polar-m-trsae",
      "polarM",
      "adverse-event",
      POLAR_SEC_LIMIT,
      "In POLAR-M for metastatic colorectal cancer, treatment-related serious adverse events occurred in 2 of 93 patients on calmangafodipir 5 μmol/kg, 2 of 96 on calmangafodipir 2 μmol/kg, and 2 of 96 on placebo.",
    ],
    [
      "36308441-polar-m-sae-disc",
      "polarM",
      "treatment-discontinuation",
      POLAR_SEC_LIMIT,
      "In POLAR-M for metastatic colorectal cancer, serious adverse events leading to study treatment withdrawal occurred in 4 of 93 patients on calmangafodipir 5 μmol/kg, 4 of 96 on calmangafodipir 2 μmol/kg, and 4 of 96 on placebo.",
    ],
    // PMID 36336841 — ORIENT-3
    [
      "36336841-os-hr",
      "orient3",
      "overall-survival",
      ORIENT3_LIMIT,
      "In ORIENT-3 for previously treated advanced or metastatic squamous non-small-cell lung cancer (n = 280), sintilimab improved overall survival compared with docetaxel (HR 0.74, 95% CI 0.56 to 0.96; P = 0.025).",
    ],
    [
      "36336841-os-median",
      "orient3",
      "overall-survival",
      ORIENT3_LIMIT,
      "In ORIENT-3 for previously treated advanced or metastatic squamous non-small-cell lung cancer, median overall survival was 11.79 months (95% CI 10.28 to 15.57; n = 145) with sintilimab versus 8.25 months (95% CI 6.47 to 9.82; n = 135) with docetaxel.",
    ],
    [
      "36336841-os-12m",
      "orient3",
      "overall-survival",
      ORIENT3_LIMIT,
      "In ORIENT-3 for previously treated advanced or metastatic squamous non-small-cell lung cancer (n = 280), the 12-month overall survival rate was 49% (95% CI 41 to 57) with sintilimab versus 38% (95% CI 30 to 47) with docetaxel.",
    ],
    [
      "36336841-os-24m",
      "orient3",
      "overall-survival",
      ORIENT3_LIMIT,
      "In ORIENT-3 for previously treated advanced or metastatic squamous non-small-cell lung cancer (n = 280), the 24-month overall survival rate was 27% (95% CI 20 to 34) with sintilimab versus 16% (95% CI 10 to 24) with docetaxel.",
    ],
    [
      "36336841-pfs-hr",
      "orient3",
      "progression-free-survival",
      ORIENT3_LIMIT,
      "In ORIENT-3 for previously treated advanced or metastatic squamous non-small-cell lung cancer (n = 280), investigator-assessed progression-free survival favoured sintilimab over docetaxel (HR 0.52, 95% CI 0.39 to 0.68; P < 0.001).",
    ],
    [
      "36336841-pfs-median",
      "orient3",
      "progression-free-survival",
      ORIENT3_LIMIT,
      "In ORIENT-3 for previously treated advanced or metastatic squamous non-small-cell lung cancer, median progression-free survival was 4.30 months (95% CI 4.04 to 5.78; n = 145) with sintilimab versus 2.79 months (95% CI 1.91 to 3.19; n = 135) with docetaxel.",
    ],
    [
      "36336841-orr",
      "orient3",
      "objective-response",
      ORIENT3_LIMIT,
      "In ORIENT-3 for previously treated advanced or metastatic squamous non-small-cell lung cancer, confirmed objective response rate was 25.50% (95% CI 18.60 to 33.40; n = 145) with sintilimab versus 2.20% (95% CI 0.50 to 6.40; n = 135) with docetaxel (P < 0.001).",
    ],
    [
      "36336841-trae-g3",
      "orient3",
      "adverse-event",
      ORIENT3_LIMIT,
      "In the ORIENT-3 safety set for previously treated squamous non-small-cell lung cancer, grade 3 or higher treatment-related adverse events occurred in 26 of 144 patients (18.1%) on sintilimab versus 47 of 130 (36.2%) on docetaxel.",
    ],
    [
      "36336841-teae-g3",
      "orient3",
      "adverse-event",
      ORIENT3_LIMIT,
      "In the ORIENT-3 safety set for previously treated squamous non-small-cell lung cancer, grade 3 or higher treatment-emergent adverse events occurred in 62 of 144 patients (43.1%) on sintilimab versus 61 of 130 (46.9%) on docetaxel.",
    ],
    [
      "36336841-trae-disc",
      "orient3",
      "treatment-discontinuation",
      ORIENT3_LIMIT,
      "In the ORIENT-3 safety set for previously treated squamous non-small-cell lung cancer, treatment-related adverse events led to permanent discontinuation in 18 of 144 patients (12.5%) on sintilimab versus 7 of 130 (5.4%) on docetaxel.",
    ],
    [
      "36336841-irae-g34",
      "orient3Sinti",
      "adverse-event",
      ORIENT3_LIMIT,
      "In the ORIENT-3 sintilimab safety set (n = 144), grade 3 to 4 immune-related adverse events occurred in 14 of 144 patients (9.7%).",
    ],
    [
      "36336841-ovol2-pfs",
      "orient3Sinti",
      "progression-free-survival",
      ORIENT3_BIO_LIMIT,
      "In the ORIENT-3 sintilimab RNA-sequencing cohort (n = 61), the progression-free survival hazard ratio for high versus low OVOL2 expression was 0.35 (95% CI 0.19 to 0.62; P < 0.001).",
    ],
    [
      "36336841-ctcf-pfs",
      "orient3Sinti",
      "progression-free-survival",
      ORIENT3_BIO_LIMIT,
      "In the ORIENT-3 sintilimab RNA-sequencing cohort (n = 61), the progression-free survival hazard ratio for high versus low CTCF expression was 3.50 (95% CI 1.90 to 6.50; P < 0.001).",
    ],
    [
      "36336841-mtbi-os",
      "orient3Sinti",
      "overall-survival",
      ORIENT3_BIO_LIMIT,
      "In the ORIENT-3 sintilimab cell-free DNA cohort (n = 135), the overall survival hazard ratio for low versus high baseline mTBI was 0.66 (95% CI 0.45 to 0.98; P = 0.038).",
    ],
    // PMID 36463643 — PALOMA-2 and PALOMA-3 PFS subgroup analyses (TTC left unbound at paper level)
    [
      "36463643-pal2-pfs-itt",
      "pal2",
      "progression-free-survival",
      PALOMA_LIMIT,
      "In PALOMA-2 for first-line HR-positive, HER2-negative advanced breast cancer (n = 666), the unstratified progression-free survival hazard ratio for palbociclib plus letrozole versus placebo plus letrozole was 0.56 (95% CI 0.46 to 0.69).",
    ],
    [
      "36463643-pal2-pfs-visceral",
      "pal2",
      "progression-free-survival",
      PALOMA_LIMIT,
      "In the PALOMA-2 visceral disease subgroup (n = 324), the unstratified progression-free survival hazard ratio for palbociclib plus letrozole versus placebo plus letrozole was 0.62 (95% CI 0.47 to 0.81).",
    ],
    [
      "36463643-pal2-pfs-nonvisceral",
      "pal2",
      "progression-free-survival",
      PALOMA_LIMIT,
      "In the PALOMA-2 nonvisceral disease subgroup (n = 340), the unstratified progression-free survival hazard ratio for palbociclib plus letrozole versus placebo plus letrozole was 0.50 (95% CI 0.37 to 0.67).",
    ],
    [
      "36463643-pal2-pfs-dfi-le12",
      "pal2",
      "progression-free-survival",
      PALOMA_LIMIT,
      "In the PALOMA-2 subgroup with disease-free interval of 12 months or less (n = 146), the unstratified progression-free survival hazard ratio for palbociclib plus letrozole versus placebo plus letrozole was 0.48 (95% CI 0.32 to 0.72).",
    ],
    [
      "36463643-pal2-pfs-dfi-gt12",
      "pal2",
      "progression-free-survival",
      PALOMA_LIMIT,
      "In the PALOMA-2 subgroup with disease-free interval longer than 12 months (n = 272), the unstratified progression-free survival hazard ratio for palbociclib plus letrozole versus placebo plus letrozole was 0.55 (95% CI 0.40 to 0.76).",
    ],
    [
      "36463643-pal3-pfs-itt",
      "pal3",
      "progression-free-survival",
      PALOMA_LIMIT,
      "In PALOMA-3 for previously treated HR-positive, HER2-negative advanced breast cancer (n = 521), the unstratified progression-free survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.50 (95% CI 0.40 to 0.62).",
    ],
    [
      "36463643-pal3-pfs-visceral",
      "pal3",
      "progression-free-survival",
      PALOMA_LIMIT,
      "In the PALOMA-3 visceral disease subgroup (n = 313), the unstratified progression-free survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.50 (95% CI 0.38 to 0.65).",
    ],
    [
      "36463643-pal3-pfs-nonvisceral",
      "pal3",
      "progression-free-survival",
      PALOMA_LIMIT,
      "In the PALOMA-3 nonvisceral disease subgroup (n = 208), the unstratified progression-free survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.48 (95% CI 0.33 to 0.71).",
    ],
    [
      "36463643-pal3-pfs-et-sens",
      "pal3",
      "progression-free-survival",
      PALOMA_LIMIT,
      "In the PALOMA-3 endocrine-sensitive subgroup (n = 412), the unstratified progression-free survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.46 (95% CI 0.36 to 0.59).",
    ],
    [
      "36463643-pal3-pfs-et-res",
      "pal3",
      "progression-free-survival",
      PALOMA_LIMIT,
      "In the PALOMA-3 endocrine-resistant subgroup (n = 109), the unstratified progression-free survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.69 (95% CI 0.43 to 1.09), crossing no effect.",
    ],
    [
      "36463643-pal3-pfs-no-prior-ct",
      "pal3",
      "progression-free-survival",
      PALOMA_LIMIT,
      "In the PALOMA-3 subgroup without prior chemotherapy for advanced breast cancer (n = 344), the unstratified progression-free survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.49 (95% CI 0.37 to 0.65).",
    ],
    [
      "36463643-pal3-pfs-prior-ct",
      "pal3",
      "progression-free-survival",
      PALOMA_LIMIT,
      "In the PALOMA-3 subgroup with prior chemotherapy for advanced breast cancer (n = 177), the unstratified progression-free survival hazard ratio for palbociclib plus fulvestrant versus placebo plus fulvestrant was 0.54 (95% CI 0.37 to 0.77).",
    ],
  ],
  rules: {
    applicability: r => {
      const notes: Record<string, string> = {};
      if (r.subgroup) notes.subgroup = "Subgroup estimate without formal multiplicity control.";
      if (r.analysis === "post-hoc" || r.analysis === "exploratory") {
        notes.analysis = "Exploratory or post hoc analysis without formal multiplicity control.";
      }
      if (
        r.kind === "relative-effect" &&
        r.confidenceInterval &&
        r.confidenceInterval.lower < 1 &&
        r.confidenceInterval.upper > 1
      ) {
        notes.imprecise = "Wide confidence interval crosses no effect.";
      }
      return notes;
    },
    kind: r => {
      if (r.endpointType === "safety") return "safety";
      if (r.groupBasis === "measured-characteristic" || r.groupBasis === "single-group") return "rate";
      if (r.subgroup || descriptiveAnalysis(r)) return "rate";
      return "effect";
    },
    inference: r => {
      if (r.groupBasis === "measured-characteristic") return "prognostic-association";
      if (r.groupBasis === "single-group") return "single-arm";
      if (r.endpointType === "safety") return "rate-description";
      if (r.subgroup) return "randomized-subgroup";
      return "randomized-comparison";
    },
    uncontrolled: {
      when: r => r.groupBasis === "single-group" || r.groupBasis === "measured-characteristic",
      note: "This estimate comes from a non-randomised exposure or biomarker contrast without a concurrent randomised control.",
    },
  },
});
