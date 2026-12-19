import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool564-trials-2026-12-19.json";
import {
  DEFAULT_RULES,
  definePool,
  descriptiveAnalysis,
  intervalSpansOne,
  type PoolDesign,
  type PoolRow,
  type SliceAdditions,
} from "./ingestion-pool";

const RCC_LATER_LINE = { cancer: "rcc", phase: ["metastatic-later-line"] } as const satisfies Situation;
const RCC_FIRST_LINE_CC = {
  cancer: "rcc",
  rccHistology: ["clear-cell"],
  phase: ["metastatic-first-line"],
} as const satisfies Situation;
const GBM_METHYLATED = {
  cancer: "glioblastoma",
  mgmtMethylation: ["methylated"],
  gbmSetting: ["initial"],
} as const satisfies Situation;
const DLBCL_POLARIX = {
  cancer: "dlbcl",
  dlbclLine: ["first-line"],
  dlbclIpi: ["2", "3-5"],
} as const satisfies Situation;

const designs = {
  tivo3Arm: {
    slice: "rcc-treatment",
    population: RCC_LATER_LINE,
    intervention: ["tivozanib"],
    comparator: ["sorafenib"],
    comparatorKind: "active",
    regimen: "tivozanib versus sorafenib",
  },
  tivo3PooledSafety: {
    slice: "rcc-treatment",
    population: RCC_LATER_LINE,
    intervention: ["tivozanib", "sorafenib"],
    comparator: [],
    comparatorKind: "none",
    regimen: "tivozanib and sorafenib arms pooled by prior axitinib status",
  },
  cetegArm: {
    slice: "glioblastoma-mgmt",
    population: GBM_METHYLATED,
    intervention: ["lomustine", "temozolomide"],
    comparator: ["temozolomide"],
    comparatorKind: "active",
    regimen: "lomustine and temozolomide schedule versus standard chemoradiation",
  },
  cetegObs: {
    slice: "glioblastoma-mgmt",
    population: GBM_METHYLATED,
    intervention: ["lomustine", "temozolomide"],
    comparator: [],
    comparatorKind: "none",
    regimen: "CeTeG/NOA-09 chemotherapy arms analysed by post-treatment events or baseline predictors",
  },
  cm9erObs: {
    slice: "rcc-treatment",
    population: RCC_FIRST_LINE_CC,
    intervention: ["nivolumab", "cabozantinib"],
    comparator: [],
    comparatorKind: "none",
    regimen: "nivolumab plus cabozantinib single arm",
  },
  cm9erSim: {
    slice: "rcc-treatment",
    population: RCC_FIRST_LINE_CC,
    intervention: ["nivolumab", "cabozantinib"],
    comparator: [],
    comparatorKind: "none",
    regimen: "model-predicted cabozantinib exposure contrast within the nivolumab plus cabozantinib arm",
  },
  polarixAsia: {
    slice: "dlbcl-treatment",
    population: DLBCL_POLARIX,
    intervention: ["polatuzumab-vedotin"],
    comparator: ["vincristine"],
    comparatorKind: "active",
    regimen: "Pola-R-CHP versus R-CHOP",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  tivo3PostHoc:
    "Post hoc exploratory subgroup analysis not prespecified in the protocol or stratified by prior axitinib exposure; no confidence interval, p-value, follow-up duration, time origin, or overall survival result is printed.",
  tivo3PostHocRr:
    "Post hoc exploratory subgroup analysis not prespecified in the protocol or stratified by prior axitinib exposure; response rates are printed as percentages without responder counts or formal hypothesis tests, and some of those percentages do not match any whole number of patients when rounded.",
  tivo3IttRestated:
    "Whole-trial intention-to-treat figures restated from the primary TIVO-3 publication without confidence intervals, follow-up duration, time origin, or overall survival in this report.",
  tivo3PooledSafety:
    "Post hoc safety summary pooling tivozanib and sorafenib arms together without arm-level counts or the no-prior-axitinib denominator.",
  cetegSafetyArm:
    "Secondary safety analysis of the small open-label CeTeG/NOA-09 modified intention-to-treat cohort monitored with mandatory weekly blood tests.",
  cetegPostRandSafety:
    "Post hoc analysis restricted to a post-randomisation subset defined by treatment courses completed or prior haematological toxicity.",
  cetegCompletionConflict:
    "Secondary analysis of chemotherapy completion; Results prose prints percentages corresponding to shares of all completers rather than arm denominators.",
  cetegLandmarkObs:
    "Post hoc observational stacked landmark Cox analysis grouping patients by haematotoxicity or course delay occurring after treatment started; exact landmark sample sizes and survival time origin are not stated, and wide confidence intervals in a small cohort do not establish absence of an effect.",
  cetegPredictorObs:
    "Post hoc logistic regression of baseline predictors for concomitant-phase haematotoxicity without separate validation; arm-specific models were underpowered and the regression table prints figures that do not fit together for baseline platelets (all patients) and baseline steroids (temozolomide arm).",
  cm9erObsSingleArm:
    "Observed single-arm counts from the nivolumab plus cabozantinib arm of CheckMate 9ER at the primary data cut-off without a concurrent randomised comparator.",
  cm9erSimModel:
    "Model-predicted hazard ratio from a single-arm pharmacokinetic exposure-response Cox model assuming constant daily cabozantinib concentrations rather than observed dose modifications, with no randomised dose comparison and no overall survival analysis.",
  polarixAsiaPfs:
    "Regional analysis combining patients from the global POLARIX trial and a separate China extension cohort; unpowered without formal hypothesis testing, using unstratified Cox regression and a regulatory consistency threshold rather than a significance test.",
  polarixAsiaImmatureOs:
    "Immature overall survival in the combined global-Asia and China-extension cohort with unstratified estimation, no formal hypothesis test, and no printed time origin.",
  polarixAsiaDfsResp:
    "Post-randomisation responder analysis restricted to patients achieving investigator-assessed complete response, with no printed time origin and no formal hypothesis test; the survival-curve figure caption mislabels this panel as intention-to-treat.",
  polarixAsiaSafety:
    "Safety summary in the combined global-Asia and China-extension cohort without formal comparative testing across arms.",
  polarixChinaCohort:
    "Exploratory regional analysis from the supplemental tables; titled China extension cohort but includes all mainland China and Taiwan patients rather than only the extension cohort, with unstratified estimation and no formal hypothesis testing.",
} as const;

const isPostRandRow = (r: PoolRow) =>
  r.groupBasis === "observed-outcome" ||
  r.subgroup?.formedAt === "after-randomization" ||
  r.id.startsWith("36609807-os-");

const isPredictorRow = (r: PoolRow) => r.id.startsWith("36609807-pred-");
const isCm9erSimRow = (r: PoolRow) => r.id.startsWith("36625894-sim-");

const additions = {
  "rcc-treatment": {
    cohorts: [
      {
        id: "p564-tivo3-itt",
        trial: "tivo-3",
        n: 350,
        description:
          "TIVO-3 randomised intention-to-treat population: adults with metastatic renal cell carcinoma after 2 or 3 prior systemic therapies including at least 1 VEGFR-TKI (175 tivozanib, 175 sorafenib).",
      },
      {
        id: "p564-tivo3-prior-axi",
        trial: "tivo-3",
        n: 172,
        containedIn: "p564-tivo3-itt",
        description:
          "TIVO-3 post hoc subgroup previously treated with axitinib in 3rd- or 4th-line (83 tivozanib, 89 sorafenib).",
      },
      {
        id: "p564-tivo3-prior-axi-3l",
        trial: "tivo-3",
        n: 93,
        containedIn: "p564-tivo3-prior-axi",
        description:
          "TIVO-3 post hoc subgroup previously treated with axitinib receiving study treatment in 3rd-line (47 tivozanib, 46 sorafenib).",
      },
      {
        id: "p564-tivo3-prior-axi-4l",
        trial: "tivo-3",
        n: 79,
        containedIn: "p564-tivo3-prior-axi",
        description:
          "TIVO-3 post hoc subgroup previously treated with axitinib receiving study treatment in 4th-line (36 tivozanib, 43 sorafenib).",
      },
      {
        id: "p564-cm9er-cabo-treated",
        trial: "checkmate-9er",
        n: 320,
        containedIn: "cm9er-itt",
        description:
          "CheckMate 9ER nivolumab plus cabozantinib treated set included in safety exposure-response analyses (320 of 323 randomised; 308 with measurable cabozantinib PK samples).",
      },
      {
        id: "p564-cm9er-cabo-pfs-er",
        trial: "checkmate-9er",
        n: 311,
        containedIn: "p564-cm9er-cabo-treated",
        description:
          "CheckMate 9ER nivolumab plus cabozantinib patients with valid baseline and post-baseline tumour assessments for PFS exposure-response analysis.",
      },
      {
        id: "p564-cm9er-cabo-dosemod-er",
        trial: "checkmate-9er",
        n: 318,
        containedIn: "p564-cm9er-cabo-treated",
        description:
          "CheckMate 9ER nivolumab plus cabozantinib patients starting cabozantinib at 40 mg daily included in dose-modification exposure-response analysis.",
      },
      {
        id: "p564-cm9er-cabo-alt-er",
        trial: "checkmate-9er",
        n: 317,
        containedIn: "p564-cm9er-cabo-treated",
        description:
          "CheckMate 9ER nivolumab plus cabozantinib patients with valid post-baseline ALT/AST measurements.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "glioblastoma-mgmt": {
    cohorts: [
      {
        id: "p564-ceteg-further-course",
        trial: "ceteg-noa-09",
        n: 35,
        containedIn: "gbm-ceteg-treated",
        description:
          "CeTeG/NOA-09 patients who experienced a first grade 3 or higher haematological adverse event and received at least one further chemotherapy course (21 CCNU/TMZ, 14 TMZ).",
      },
      {
        id: "p564-ceteg-concomitant-hae",
        trial: "ceteg-noa-09",
        n: 28,
        containedIn: "gbm-ceteg-treated",
        description:
          "CeTeG/NOA-09 patients with grade 3 or higher haematological adverse events during concomitant chemotherapy (15 CCNU/TMZ, 13 TMZ).",
      },
      {
        id: "p564-ceteg-two-courses",
        trial: "ceteg-noa-09",
        n: 114,
        containedIn: "gbm-ceteg-treated",
        description:
          "CeTeG/NOA-09 patients receiving at least two courses of CCNU/TMZ or concomitant plus first adjuvant course of TMZ (61 CCNU/TMZ, 53 TMZ).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "dlbcl-treatment": {
    cohorts: [
      {
        id: "p564-polarix-asia-itt",
        trial: "polarix",
        n: 281,
        overlapsWith: ["polarix-itt"],
        description:
          "POLARIX Asia intention-to-treat subpopulation combining 160 Asia patients from the global POLARIX trial and 121 patients from a separate China extension cohort (141 Pola-R-CHP, 140 R-CHOP).",
      },
      {
        id: "p564-polarix-asia-safety",
        trial: "polarix",
        n: 279,
        containedIn: "p564-polarix-asia-itt",
        description:
          "POLARIX Asia safety-evaluable population receiving at least one dose of study treatment (140 Pola-R-CHP, 139 R-CHOP).",
      },
      {
        id: "p564-polarix-asia-cr-dfs",
        trial: "polarix",
        n: 241,
        containedIn: "p564-polarix-asia-itt",
        description:
          "POLARIX Asia patients achieving an investigator-assessed best response of complete response at any time during the study, evaluable for disease-free survival (127 Pola-R-CHP, 114 R-CHOP).",
      },
      {
        id: "p564-polarix-asia-hbv",
        trial: "polarix",
        n: 104,
        containedIn: "p564-polarix-asia-safety",
        description:
          "POLARIX Asia safety-evaluable patients with prior hepatitis B virus infection at screening (45 Pola-R-CHP, 59 R-CHOP).",
      },
      {
        id: "p564-polarix-china-taiwan-itt",
        trial: "polarix",
        n: 165,
        containedIn: "p564-polarix-asia-itt",
        description:
          "POLARIX mainland China (n = 150) and Taiwan (n = 15) intention-to-treat cohort (79 Pola-R-CHP, 86 R-CHOP; titled China extension cohort* in Supplemental Table 2).",
      },
      {
        id: "p564-polarix-china-taiwan-safety",
        trial: "polarix",
        n: 164,
        containedIn: ["p564-polarix-china-taiwan-itt", "p564-polarix-asia-safety"],
        description:
          "POLARIX mainland China and Taiwan safety-evaluable cohort (79 Pola-R-CHP, 85 R-CHOP; Supplemental Table 4).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

export const pool564 = definePool({
  pool: 564,
  results: batch,
  designs,
  limits,
  additions,
  rules: {
    applicability(r, c) {
      const notes = DEFAULT_RULES.applicability(r, c);
      if (isCm9erSimRow(r)) notes.analysis = c.limit;
      if (intervalSpansOne(r)) notes.imprecise = c.limit;
      return notes;
    },
    kind(r) {
      if (r.endpointType === "safety" && !isCm9erSimRow(r)) return "safety";
      if (isCm9erSimRow(r)) return "rate";
      return descriptiveAnalysis(r) ||
        r.id.startsWith("36576430-") ||
        r.id.startsWith("36609807-") ||
        r.id.startsWith("36625894-") ||
        r.id.startsWith("36626583-")
        ? "rate"
        : "effect";
    },
    inference(r) {
      if (isPostRandRow(r)) return "observational-comparison";
      if (isPredictorRow(r) || isCm9erSimRow(r)) return "prognostic-association";
      if (r.id.startsWith("36625894-obs-") || r.id.startsWith("36576430-safety-")) return "rate-description";
      if (r.endpointType === "safety") return "rate-description";
      if (r.subgroup) return "randomized-subgroup";
      return "randomized-comparison";
    },
    uncontrolled: {
      when: (r, c) => c.design.comparatorKind === "none" || isCm9erSimRow(r) || isPostRandRow(r) || isPredictorRow(r),
      note: "This analysis has no concurrent randomised comparison.",
    },
  },
  readings: [
    // PMID 36576430 — TIVO-3 prior axitinib subgroup (NCT02627963)
    // Unbound: 36576430-safety-dose-reduction, 36576430-safety-interruption (no dose-reduction or dose-interruption endpoint).
    [
      "36576430-prior-axi-pfs-hr",
      "tivo3Arm",
      "progression-free-survival",
      "tivo3PostHoc",
      "In the TIVO-3 post hoc prior-axitinib subgroup for metastatic renal cell carcinoma (n = 172; 83 tivozanib, 89 sorafenib), the point-estimate progression-free survival hazard ratio for tivozanib versus sorafenib was 0.68, with no confidence interval or p-value printed.",
    ],
    [
      "36576430-prior-axi-pfs-median",
      "tivo3Arm",
      "progression-free-survival",
      "tivo3PostHoc",
      "In the TIVO-3 post hoc prior-axitinib subgroup for metastatic renal cell carcinoma, median progression-free survival was 5.5 months with tivozanib (n = 83) and 3.7 months with sorafenib (n = 89).",
    ],
    [
      "36576430-prior-axi-orr",
      "tivo3Arm",
      "objective-response",
      "tivo3PostHocRr",
      "In the TIVO-3 post hoc prior-axitinib subgroup for metastatic renal cell carcinoma, the objective response rate was 13% with tivozanib (n = 83) and 8% with sorafenib (n = 89); responder counts were not printed.",
    ],
    [
      "36576430-prior-axi-3l-pfs-hr",
      "tivo3Arm",
      "progression-free-survival",
      "tivo3PostHoc",
      "In the TIVO-3 post hoc third-line prior-axitinib subgroup for metastatic renal cell carcinoma (47 tivozanib, 46 sorafenib), the point-estimate progression-free survival hazard ratio was 0.71, with no confidence interval or p-value printed.",
    ],
    [
      "36576430-prior-axi-3l-pfs-median",
      "tivo3Arm",
      "progression-free-survival",
      "tivo3PostHoc",
      "In the TIVO-3 post hoc third-line prior-axitinib subgroup for metastatic renal cell carcinoma, median progression-free survival was 5.5 months with tivozanib (n = 47) and 3.9 months with sorafenib (n = 46).",
    ],
    [
      "36576430-prior-axi-3l-orr",
      "tivo3Arm",
      "objective-response",
      "tivo3PostHocRr",
      "In the TIVO-3 post hoc third-line prior-axitinib subgroup for metastatic renal cell carcinoma, the objective response rate was 16% with tivozanib (n = 47) and 6% with sorafenib (n = 46); responder counts were not printed.",
    ],
    [
      "36576430-prior-axi-4l-pfs-hr",
      "tivo3Arm",
      "progression-free-survival",
      "tivo3PostHoc",
      "In the TIVO-3 post hoc fourth-line prior-axitinib subgroup for metastatic renal cell carcinoma (36 tivozanib, 43 sorafenib), the point-estimate progression-free survival hazard ratio was 0.64, with no confidence interval or p-value printed.",
    ],
    [
      "36576430-prior-axi-4l-pfs-median",
      "tivo3Arm",
      "progression-free-survival",
      "tivo3PostHoc",
      "In the TIVO-3 post hoc fourth-line prior-axitinib subgroup for metastatic renal cell carcinoma, median progression-free survival was 5.5 months with tivozanib (n = 36) and 3.6 months with sorafenib (n = 43).",
    ],
    [
      "36576430-prior-axi-4l-orr",
      "tivo3Arm",
      "objective-response",
      "tivo3PostHocRr",
      "In the TIVO-3 post hoc fourth-line prior-axitinib subgroup for metastatic renal cell carcinoma, the objective response rate was 11% with tivozanib (n = 36) and 10% with sorafenib (n = 43); responder counts were not printed.",
    ],
    [
      "36576430-itt-pfs-hr",
      "tivo3Arm",
      "progression-free-survival",
      "tivo3IttRestated",
      "In the TIVO-3 intention-to-treat population for metastatic renal cell carcinoma (n = 350; 175 tivozanib, 175 sorafenib), the progression-free survival hazard ratio for tivozanib versus sorafenib was 0.73 (P = 0.016; no confidence interval printed in this report).",
    ],
    [
      "36576430-itt-pfs-median",
      "tivo3Arm",
      "progression-free-survival",
      "tivo3IttRestated",
      "In the TIVO-3 intention-to-treat population for metastatic renal cell carcinoma, median progression-free survival was 5.6 months with tivozanib (n = 175) and 3.9 months with sorafenib (n = 175).",
    ],
    [
      "36576430-itt-orr",
      "tivo3Arm",
      "objective-response",
      "tivo3IttRestated",
      "In the TIVO-3 intention-to-treat population for metastatic renal cell carcinoma, the objective response rate was 18% with tivozanib (n = 175) and 8% with sorafenib (n = 175; P = 0.017).",
    ],
    [
      "36576430-safety-trae",
      "tivo3PooledSafety",
      "adverse-event",
      "tivo3PooledSafety",
      "In TIVO-3 pooled across tivozanib and sorafenib arms for metastatic renal cell carcinoma, treatment-related adverse events were reported in 145 patients (84.5%) with prior axitinib and 92.3% without prior axitinib.",
    ],
    [
      "36576430-safety-discontinuation",
      "tivo3PooledSafety",
      "treatment-discontinuation",
      "tivo3PooledSafety",
      "In TIVO-3 pooled across tivozanib and sorafenib arms for metastatic renal cell carcinoma, treatment discontinuation due to adverse events occurred in 44 patients (25.6%) with prior axitinib and 19.8% without prior axitinib.",
    ],

    // PMID 36609807 — CeTeG/NOA-09 hematotoxicity (NCT01149109)
    // Unbound: 36609807-hae-duration-all, 36609807-hae-duration-concomitant, 36609807-hae-duration-adjuvant, 36609807-dose-reduction (no duration-of-AE or dose-reduction endpoint).
    [
      "36609807-hae-overall",
      "cetegArm",
      "adverse-event",
      "cetegSafetyArm",
      "In CeTeG/NOA-09 for newly diagnosed MGMT-methylated glioblastoma, grade 3 or higher haematological adverse events occurred in 36.4% (24 of 66) with lomustine plus temozolomide versus 28.6% (18 of 63) with temozolomide (p = 0.36).",
    ],
    [
      "36609807-hae-concomitant",
      "cetegArm",
      "adverse-event",
      "cetegSafetyArm",
      "In CeTeG/NOA-09 for newly diagnosed MGMT-methylated glioblastoma, grade 3 or higher haematological adverse events during concomitant chemotherapy occurred in 22.7% (15 of 66) with lomustine plus temozolomide versus 20.6% (13 of 63) with temozolomide (p = 0.83).",
    ],
    [
      "36609807-hae-grade5",
      "cetegArm",
      "adverse-event",
      "cetegSafetyArm",
      "In CeTeG/NOA-09 for newly diagnosed MGMT-methylated glioblastoma, no grade 5 haematological adverse event occurred in either the lomustine plus temozolomide or temozolomide arm.",
    ],
    [
      "36609807-hae-repeat",
      "cetegArm",
      "adverse-event",
      "cetegPostRandSafety",
      "In CeTeG/NOA-09 for newly diagnosed MGMT-methylated glioblastoma, among 35 patients receiving at least one further course after a first grade 3 or higher haematological adverse event, repeat events occurred in 47.6% (10 of 21) with lomustine plus temozolomide versus 35.7% (5 of 14) with temozolomide (p = 0.73).",
    ],
    [
      "36609807-chemo-completion",
      "cetegArm",
      "treatment-received",
      "cetegCompletionConflict",
      "In CeTeG/NOA-09 for newly diagnosed MGMT-methylated glioblastoma, planned chemotherapy was completed by 26 of 66 patients on lomustine plus temozolomide and 38 of 63 patients on temozolomide (printed as 40.6% and 59.4% in prose).",
    ],
    [
      "36609807-discontinuation-hae",
      "cetegArm",
      "treatment-discontinuation",
      "cetegSafetyArm",
      "In CeTeG/NOA-09 for newly diagnosed MGMT-methylated glioblastoma, chemotherapy discontinuation due to haematotoxicity or resulting delay occurred in 19.7% (13 of 66) with lomustine plus temozolomide versus 6.3% (4 of 63) with temozolomide (p = 0.0358).",
    ],
    [
      "36609807-os-hae-landmark",
      "cetegObs",
      "overall-survival",
      "cetegLandmarkObs",
      "In CeTeG/NOA-09 for newly diagnosed MGMT-methylated glioblastoma, stacked landmark analysis across both arms gave an overall survival hazard ratio of 1.06 (95% CI 0.73 to 1.54, p = 0.76) for patients with versus without grade 3 or higher haematological adverse events, which crosses no effect.",
    ],
    [
      "36609807-os-hae-landmark-ccnu-tmz",
      "cetegObs",
      "overall-survival",
      "cetegLandmarkObs",
      "In the lomustine plus temozolomide arm of CeTeG/NOA-09 for newly diagnosed MGMT-methylated glioblastoma, stacked landmark analysis gave an overall survival hazard ratio of 1.03 (95% CI 0.61 to 1.75, p = 0.91) for grade 3 or higher haematological adverse events versus none, which crosses no effect.",
    ],
    [
      "36609807-os-hae-landmark-tmz",
      "cetegObs",
      "overall-survival",
      "cetegLandmarkObs",
      "In the temozolomide arm of CeTeG/NOA-09 for newly diagnosed MGMT-methylated glioblastoma, stacked landmark analysis gave an overall survival hazard ratio of 1.08 (95% CI 0.63 to 1.85, p = 0.79) for grade 3 or higher haematological adverse events versus none, which crosses no effect.",
    ],
    [
      "36609807-os-delay-landmark",
      "cetegObs",
      "overall-survival",
      "cetegLandmarkObs",
      "In CeTeG/NOA-09 for newly diagnosed MGMT-methylated glioblastoma, stacked landmark analysis across both arms gave an overall survival hazard ratio of 0.70 (95% CI 0.43 to 1.16, p = 0.17) for a chemotherapy delay of 2 to 6 weeks versus no delay, which crosses no effect.",
    ],
    [
      "36609807-os-delay-landmark-ccnu-tmz",
      "cetegObs",
      "overall-survival",
      "cetegLandmarkObs",
      "In the lomustine plus temozolomide arm of CeTeG/NOA-09 for newly diagnosed MGMT-methylated glioblastoma, stacked landmark analysis gave an overall survival hazard ratio of 0.82 (95% CI 0.40 to 1.66, p = 0.58) for a chemotherapy delay of 2 to 6 weeks versus no delay, which crosses no effect.",
    ],
    [
      "36609807-os-delay-landmark-tmz",
      "cetegObs",
      "overall-survival",
      "cetegLandmarkObs",
      "In the temozolomide arm of CeTeG/NOA-09 for newly diagnosed MGMT-methylated glioblastoma, stacked landmark analysis gave an overall survival hazard ratio of 0.59 (95% CI 0.29 to 1.21, p = 0.15) for a chemotherapy delay of 2 to 6 weeks versus no delay, which crosses no effect.",
    ],
    [
      "36609807-pred-hae-sex-multi",
      "cetegObs",
      "adverse-event",
      "cetegPredictorObs",
      "In CeTeG/NOA-09 multivariable logistic regression for newly diagnosed MGMT-methylated glioblastoma, female versus male sex had an odds ratio of 2.63 (95% CI 1.03 to 7.71, p = 0.043) for concomitant-phase grade 3 or higher haematological adverse events.",
    ],
    [
      "36609807-pred-hae-age-multi",
      "cetegObs",
      "adverse-event",
      "cetegPredictorObs",
      "In CeTeG/NOA-09 multivariable logistic regression for newly diagnosed MGMT-methylated glioblastoma, older age per year increment had an odds ratio of 1.08 (95% CI 1.02 to 1.15, p = 0.01) for concomitant-phase grade 3 or higher haematological adverse events.",
    ],
    [
      "36609807-pred-hae-sex-uni",
      "cetegObs",
      "adverse-event",
      "cetegPredictorObs",
      "In CeTeG/NOA-09 univariable logistic regression for newly diagnosed MGMT-methylated glioblastoma, female versus male sex had an odds ratio of 2.47 (95% CI 1.00 to 6.10, p = 0.050) for concomitant-phase grade 3 or higher haematological adverse events.",
    ],
    [
      "36609807-pred-hae-age-uni",
      "cetegObs",
      "adverse-event",
      "cetegPredictorObs",
      "In CeTeG/NOA-09 univariable logistic regression for newly diagnosed MGMT-methylated glioblastoma, older age per year increment had an odds ratio of 1.08 (95% CI 1.02 to 1.15, p = 0.011) for concomitant-phase grade 3 or higher haematological adverse events.",
    ],
    [
      "36609807-pred-hae-arm-uni",
      "cetegArm",
      "adverse-event",
      "cetegPredictorObs",
      "In CeTeG/NOA-09 univariable logistic regression for newly diagnosed MGMT-methylated glioblastoma, assignment to lomustine plus temozolomide versus temozolomide had an odds ratio of 0.94 (95% CI 0.39 to 2.29, p = 0.90) for concomitant-phase grade 3 or higher haematological adverse events, crossing no effect.",
    ],
    [
      "36609807-pred-hae-creatinine-uni",
      "cetegObs",
      "adverse-event",
      "cetegPredictorObs",
      "In CeTeG/NOA-09 univariable logistic regression for newly diagnosed MGMT-methylated glioblastoma, baseline creatinine above 1 mg/dl had an odds ratio of 0.21 (95% CI 0.02 to 1.64, p = 0.14) for concomitant-phase grade 3 or higher haematological adverse events, crossing no effect.",
    ],
    [
      "36609807-pred-hae-platelets-uni",
      "cetegObs",
      "adverse-event",
      "cetegPredictorObs",
      "In CeTeG/NOA-09 univariable logistic regression for newly diagnosed MGMT-methylated glioblastoma, baseline platelets below 270/µl (as printed in the regression table) had a printed pooled odds ratio of 0.37 (95% CI 0.27 to 1.62, p = 0.37) for concomitant-phase grade 3 or higher haematological adverse events. These three figures do not fit together, so at least one is misprinted and no conclusion can be drawn from them.",
    ],
    [
      "36609807-pred-hae-ppi-uni",
      "cetegObs",
      "adverse-event",
      "cetegPredictorObs",
      "In CeTeG/NOA-09 univariable logistic regression for newly diagnosed MGMT-methylated glioblastoma, baseline proton pump inhibitor use had an odds ratio of 0.69 (95% CI 0.24 to 2.02, p = 0.50) for concomitant-phase grade 3 or higher haematological adverse events, crossing no effect.",
    ],
    [
      "36609807-pred-hae-steroid-uni",
      "cetegObs",
      "adverse-event",
      "cetegPredictorObs",
      "In CeTeG/NOA-09 univariable logistic regression for newly diagnosed MGMT-methylated glioblastoma, baseline steroid treatment had a pooled odds ratio of 1.01 (95% CI 0.26 to 3.87, p = 0.99) for concomitant-phase grade 3 or higher haematological adverse events, crossing no effect.",
    ],

    // PMID 36625894 — CheckMate 9ER cabozantinib exposure-response (NCT03141177)
    // Unbound: 36625894-obs-dose-mod, 36625894-sim-dosemod-low-clf, 36625894-sim-dosemod-high-clf (no dose-modification endpoint);
    // 36625894-er-slope-* and 36625894-pfs-final-* (raw Cox log-HR regression parameters per continuous unit); pharmacokinetics CL/F ratio.
    [
      "36625894-obs-pfs-events",
      "cm9erObs",
      "progression-free-survival",
      "cm9erObsSingleArm",
      "In the CheckMate 9ER nivolumab plus cabozantinib exposure-response set for untreated clear-cell renal cell carcinoma (data cut-off 30 March 2020), observed progression or death occurred in 144 of 311 evaluable patients.",
    ],
    [
      "36625894-obs-ppe",
      "cm9erObs",
      "adverse-event",
      "cm9erObsSingleArm",
      "In the CheckMate 9ER nivolumab plus cabozantinib safety exposure-response set for untreated clear-cell renal cell carcinoma, observed grade 1 or higher palmar-plantar erythrodysaesthesia occurred in 128 of 320 patients.",
    ],
    [
      "36625894-obs-diarrhea",
      "cm9erObs",
      "adverse-event",
      "cm9erObsSingleArm",
      "In the CheckMate 9ER nivolumab plus cabozantinib safety exposure-response set for untreated clear-cell renal cell carcinoma, observed grade 3 or higher diarrhoea occurred in 22 of 320 patients.",
    ],
    [
      "36625894-obs-hypertension",
      "cm9erObs",
      "adverse-event",
      "cm9erObsSingleArm",
      "In the CheckMate 9ER nivolumab plus cabozantinib safety exposure-response set for untreated clear-cell renal cell carcinoma, observed grade 3 or higher hypertension (systolic BP above 160 mmHg or diastolic BP above 100 mmHg) occurred in 44 of 320 patients.",
    ],
    [
      "36625894-obs-fatigue",
      "cm9erObs",
      "adverse-event",
      "cm9erObsSingleArm",
      "In the CheckMate 9ER nivolumab plus cabozantinib safety exposure-response set for untreated clear-cell renal cell carcinoma, observed grade 3 or higher fatigue or asthenia occurred in 24 of 320 patients.",
    ],
    [
      "36625894-obs-alt-ast",
      "cm9erObs",
      "adverse-event",
      "cm9erObsSingleArm",
      "In the CheckMate 9ER nivolumab plus cabozantinib safety exposure-response set for untreated clear-cell renal cell carcinoma, observed grade 3 or higher ALT or AST elevation occurred in 35 of 317 evaluable patients.",
    ],
    [
      "36625894-sim-pfs-20vs40",
      "cm9erSim",
      "progression-free-survival",
      "cm9erSimModel",
      "In the CheckMate 9ER single-arm exposure-response Cox model for untreated clear-cell renal cell carcinoma (n = 311, 144 events), the model-predicted progression-free survival hazard ratio for simulated constant cabozantinib 20 mg daily (386 ng/mL) versus 40 mg daily (772 ng/mL) was 1.00 (95% CI 0.78 to 1.27), crossing no effect.",
    ],
    [
      "36625894-sim-pfs-60vs40",
      "cm9erSim",
      "progression-free-survival",
      "cm9erSimModel",
      "In the CheckMate 9ER single-arm exposure-response Cox model for untreated clear-cell renal cell carcinoma (n = 311, 144 events), the model-predicted progression-free survival hazard ratio for simulated constant cabozantinib 60 mg daily (1157 ng/mL) versus 40 mg daily (772 ng/mL) was 1.00 (95% CI 0.79 to 1.28), crossing no effect.",
    ],
    [
      "36625894-sim-ppe-20vs40",
      "cm9erSim",
      "adverse-event",
      "cm9erSimModel",
      "In the CheckMate 9ER single-arm exposure-response Cox model for untreated clear-cell renal cell carcinoma (n = 320, 128 events), the model-predicted hazard ratio for grade 1 or higher palmar-plantar erythrodysaesthesia at simulated constant cabozantinib 20 mg daily (386 ng/mL) versus 40 mg daily (772 ng/mL) was 0.63 (95% CI 0.50 to 0.78).",
    ],
    [
      "36625894-sim-diarrhea-20vs40",
      "cm9erSim",
      "adverse-event",
      "cm9erSimModel",
      "In the CheckMate 9ER single-arm exposure-response Cox model for untreated clear-cell renal cell carcinoma (n = 320, 22 events), the model-predicted hazard ratio for grade 3 or higher diarrhoea at simulated constant cabozantinib 20 mg daily (386 ng/mL) versus 40 mg daily (772 ng/mL) was 0.48 (95% CI 0.29 to 0.80).",
    ],

    // PMID 36626583 — POLARIX Asia subpopulation (NCT03274492)
    // Unbound: 36626583-asia-ae-dose-red (no dose-reduction endpoint).
    [
      "36626583-asia-pfs-hr",
      "polarixAsia",
      "progression-free-survival",
      "polarixAsiaPfs",
      "In the POLARIX Asia subpopulation for previously untreated diffuse large B-cell lymphoma (n = 281: 141 Pola-R-CHP, 140 R-CHOP; median follow-up 24.2 months), the unstratified progression-free survival hazard ratio for Pola-R-CHP versus R-CHOP was 0.64 (95% CI 0.40 to 1.03; 30 versus 40 events), which crosses no effect.",
    ],
    [
      "36626583-asia-pfs-2y",
      "polarixAsia",
      "progression-free-survival",
      "polarixAsiaPfs",
      "In the POLARIX Asia subpopulation for previously untreated diffuse large B-cell lymphoma (median follow-up 24.2 months), estimated 2-year progression-free survival was 74.2% (95% CI 65.7 to 82.7) with Pola-R-CHP (n = 141) and 66.5% (95% CI 57.3 to 75.6) with R-CHOP (n = 140).",
    ],
    [
      "36626583-asia-efs-hr",
      "polarixAsia",
      "event-free-survival",
      "polarixAsiaPfs",
      "In the POLARIX Asia subpopulation for previously untreated diffuse large B-cell lymphoma (n = 281: 141 Pola-R-CHP, 140 R-CHOP), the unstratified event-free survival hazard ratio for Pola-R-CHP versus R-CHOP was 0.62 (95% CI 0.38 to 1.00; 30 versus 41 events).",
    ],
    [
      "36626583-asia-efs-2y",
      "polarixAsia",
      "event-free-survival",
      "polarixAsiaPfs",
      "In the POLARIX Asia subpopulation for previously untreated diffuse large B-cell lymphoma (median follow-up 24.2 months), estimated 2-year event-free survival was 74.2% (95% CI 65.7 to 82.7) with Pola-R-CHP (n = 141) and 65.6% (95% CI 56.4 to 74.8) with R-CHOP (n = 140).",
    ],
    [
      "36626583-asia-orr",
      "polarixAsia",
      "objective-response",
      "polarixAsiaPfs",
      "In the POLARIX Asia subpopulation for previously untreated diffuse large B-cell lymphoma, centrally reviewed objective response rate at end of treatment was 90.1% (127 of 141) with Pola-R-CHP and 81.4% (114 of 140) with R-CHOP.",
    ],
    [
      "36626583-asia-cr",
      "polarixAsia",
      "complete-response",
      "polarixAsiaPfs",
      "In the POLARIX Asia subpopulation for previously untreated diffuse large B-cell lymphoma, centrally reviewed PET complete response rate at end of treatment was 82.3% (116 of 141; 95% CI 75.0 to 88.2) with Pola-R-CHP and 77.9% (109 of 140; 95% CI 70.1 to 84.4) with R-CHOP.",
    ],
    [
      "36626583-asia-os-hr",
      "polarixAsia",
      "overall-survival",
      "polarixAsiaImmatureOs",
      "In the POLARIX Asia subpopulation for previously untreated diffuse large B-cell lymphoma (n = 281; median follow-up 24.2 months), immature overall survival had an unstratified hazard ratio of 0.64 (95% CI 0.29 to 1.42; 10 deaths [7.1%] with Pola-R-CHP versus 15 deaths [10.7%] with R-CHOP), crossing no effect.",
    ],
    [
      "36626583-asia-os-2y",
      "polarixAsia",
      "overall-survival",
      "polarixAsiaImmatureOs",
      "In the POLARIX Asia subpopulation for previously untreated diffuse large B-cell lymphoma (median follow-up 24.2 months), estimated 2-year overall survival was 91.1% (95% CI 85.7 to 96.5) with Pola-R-CHP (n = 141) and 88.7% (95% CI 82.6 to 94.8) with R-CHOP (n = 140).",
    ],
    [
      "36626583-asia-dfs-hr",
      "polarixAsia",
      "disease-free-survival",
      "polarixAsiaDfsResp",
      "In the POLARIX Asia subpopulation among patients achieving complete response (127 Pola-R-CHP, 114 R-CHOP; median follow-up 24.2 months), the unstratified disease-free survival hazard ratio for Pola-R-CHP versus R-CHOP was 0.67 (95% CI 0.37 to 1.23; 20 versus 24 events), crossing no effect.",
    ],
    [
      "36626583-asia-subsequent-therapy",
      "polarixAsia",
      "treatment-received",
      "polarixAsiaPfs",
      "In the POLARIX Asia subpopulation for previously untreated diffuse large B-cell lymphoma, at least one subsequent anti-lymphoma treatment was given to 22.0% (31 of 141) in the Pola-R-CHP arm and 32.9% (46 of 140) in the R-CHOP arm.",
    ],
    [
      "36626583-asia-ae-any",
      "polarixAsia",
      "adverse-event",
      "polarixAsiaSafety",
      "In the POLARIX Asia safety population for previously untreated diffuse large B-cell lymphoma, any-grade treatment-emergent adverse events occurred in 99.3% (139 of 140) with Pola-R-CHP and 99.3% (138 of 139) with R-CHOP.",
    ],
    [
      "36626583-asia-ae-g3plus",
      "polarixAsia",
      "adverse-event",
      "polarixAsiaSafety",
      "In the POLARIX Asia safety population for previously untreated diffuse large B-cell lymphoma, grade 3 or higher treatment-emergent adverse events occurred in 74.3% (104 of 140) with Pola-R-CHP and 66.9% (93 of 139) with R-CHOP.",
    ],
    [
      "36626583-asia-ae-g34",
      "polarixAsia",
      "adverse-event",
      "polarixAsiaSafety",
      "In the POLARIX Asia safety population for previously untreated diffuse large B-cell lymphoma (140 Pola-R-CHP, 139 R-CHOP), grade 3 to 4 adverse events occurred in 72.9% with Pola-R-CHP and 66.2% with R-CHOP.",
    ],
    [
      "36626583-asia-sae",
      "polarixAsia",
      "adverse-event",
      "polarixAsiaSafety",
      "In the POLARIX Asia safety population for previously untreated diffuse large B-cell lymphoma, serious treatment-emergent adverse events occurred in 32.9% (46 of 140) with Pola-R-CHP and 32.4% (45 of 139) with R-CHOP.",
    ],
    [
      "36626583-asia-ae-g5",
      "polarixAsia",
      "adverse-event",
      "polarixAsiaSafety",
      "In the POLARIX Asia safety population for previously untreated diffuse large B-cell lymphoma, grade 5 adverse events occurred in 1.4% (2 of 140) with Pola-R-CHP and 0.7% (1 of 139) with R-CHOP.",
    ],
    [
      "36626583-asia-ae-discont-any",
      "polarixAsia",
      "treatment-discontinuation",
      "polarixAsiaSafety",
      "In the POLARIX Asia safety population for previously untreated diffuse large B-cell lymphoma (140 Pola-R-CHP, 139 R-CHOP), adverse events led to discontinuation of any study treatment in 5.0% with Pola-R-CHP and 7.2% with R-CHOP.",
    ],
    [
      "36626583-asia-ae-discont-drug",
      "polarixAsia",
      "treatment-discontinuation",
      "polarixAsiaSafety",
      "In the POLARIX Asia safety population for previously untreated diffuse large B-cell lymphoma, adverse events led to discontinuation of polatuzumab vedotin in 2.9% (4 of 140) in the Pola-R-CHP arm and of vincristine in 5.0% (7 of 139) in the R-CHOP arm.",
    ],
    [
      "36626583-asia-pn",
      "polarixAsia",
      "adverse-event",
      "polarixAsiaSafety",
      "In the POLARIX Asia safety population for previously untreated diffuse large B-cell lymphoma (140 Pola-R-CHP, 139 R-CHOP), any-grade peripheral neuropathy occurred in 44.3% with Pola-R-CHP and 50.4% with R-CHOP.",
    ],
    [
      "36626583-asia-febrile-neutropenia",
      "polarixAsia",
      "adverse-event",
      "polarixAsiaSafety",
      "In the POLARIX Asia safety population for previously untreated diffuse large B-cell lymphoma, grade 3 to 4 febrile neutropenia occurred in 12.1% (17 of 140) with Pola-R-CHP and 10.1% (14 of 139) with R-CHOP.",
    ],
    [
      "36626583-asia-infections-g34",
      "polarixAsia",
      "adverse-event",
      "polarixAsiaSafety",
      "In the POLARIX Asia safety population for previously untreated diffuse large B-cell lymphoma (140 Pola-R-CHP, 139 R-CHOP), grade 3 to 4 infections occurred in 10.0% with Pola-R-CHP and 15.8% with R-CHOP.",
    ],
    [
      "36626583-asia-hbv-reactivation",
      "polarixAsia",
      "adverse-event",
      "polarixAsiaSafety",
      "In the POLARIX Asia safety population among patients with prior hepatitis B virus infection at screening, reactivation occurred in 4.4% (2 of 45) with Pola-R-CHP and 18.6% (11 of 59) with R-CHOP.",
    ],
    [
      "36626583-china-pfs-hr",
      "polarixAsia",
      "progression-free-survival",
      "polarixChinaCohort",
      "In the POLARIX mainland China and Taiwan cohort (150 mainland China, 15 Taiwan; 79 Pola-R-CHP, 86 R-CHOP), the unstratified progression-free survival hazard ratio for Pola-R-CHP versus R-CHOP was 0.66 (95% CI 0.35 to 1.26; 16 versus 23 events), crossing no effect.",
    ],
    [
      "36626583-china-pfs-2y",
      "polarixAsia",
      "progression-free-survival",
      "polarixChinaCohort",
      "In the POLARIX mainland China and Taiwan cohort (79 Pola-R-CHP, 86 R-CHOP), estimated 2-year progression-free survival was 58.3% (95% CI 37.3 to 79.4) with Pola-R-CHP and 58.3% (95% CI 42.1 to 74.5) with R-CHOP.",
    ],
    [
      "36626583-china-efs-hr",
      "polarixAsia",
      "event-free-survival",
      "polarixChinaCohort",
      "In the POLARIX mainland China and Taiwan cohort (79 Pola-R-CHP, 86 R-CHOP), the unstratified event-free survival hazard ratio for Pola-R-CHP versus R-CHOP was 0.62 (95% CI 0.33 to 1.17; 16 versus 24 events), crossing no effect.",
    ],
    [
      "36626583-china-os-hr",
      "polarixAsia",
      "overall-survival",
      "polarixChinaCohort",
      "In the POLARIX mainland China and Taiwan cohort (79 Pola-R-CHP, 86 R-CHOP), immature overall survival had an unstratified hazard ratio of 0.41 (95% CI 0.13 to 1.32; 4 deaths [5.1%] versus 10 deaths [11.6%]), crossing no effect.",
    ],
    [
      "36626583-china-cr",
      "polarixAsia",
      "complete-response",
      "polarixChinaCohort",
      "In the POLARIX mainland China and Taiwan cohort, centrally reviewed complete response at end of treatment occurred in 83.5% (66 of 79) with Pola-R-CHP and 75.6% (65 of 86) with R-CHOP.",
    ],
    [
      "36626583-china-ae-g3plus",
      "polarixAsia",
      "adverse-event",
      "polarixChinaCohort",
      "In the POLARIX mainland China and Taiwan safety cohort, grade 3 or higher adverse events occurred in 73.4% (58 of 79) with Pola-R-CHP and 67.1% (57 of 85) with R-CHOP.",
    ],
    [
      "36626583-china-sae",
      "polarixAsia",
      "adverse-event",
      "polarixChinaCohort",
      "In the POLARIX mainland China and Taiwan safety cohort, serious adverse events occurred in 36.7% (29 of 79) with Pola-R-CHP and 35.3% (30 of 85) with R-CHOP.",
    ],
    [
      "36626583-china-ae-discont",
      "polarixAsia",
      "treatment-discontinuation",
      "polarixChinaCohort",
      "In the POLARIX mainland China and Taiwan safety cohort, adverse events led to discontinuation of any study treatment in 5.1% (4 of 79) with Pola-R-CHP and 7.1% (6 of 85) with R-CHOP.",
    ],
  ],
});
