import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool552-trials-2026-12-19.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type PoolReading, type SliceAdditions } from "./ingestion-pool";

const morphoPop: Situation = { cancer: "aml", amlSetting: ["first-remission"], flt3Status: ["itd-positive"] };
const soldPop: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["her2-positive"],
  clinicalStage: ["I", "II", "III"],
  phase: ["adjuvant-after-primary-surgery"],
};
const lustrePop: Situation = { cancer: "nsclc", lungStage: ["IA", "IB"] };
const panHeroicPop: Situation = {
  cancer: "pancreatic",
  phase: ["metastatic-later-line"],
  resectability: ["locally-advanced", "metastatic"],
  performanceStatus: ["0-1"],
};

const trastuzumab9w: InterventionItem[] = [
  { kind: "drug", id: "trastuzumab", qualifier: "nine-weeks" },
  "docetaxel",
  "fluorouracil",
  "epirubicin",
  "cyclophosphamide",
];
const trastuzumab1y: InterventionItem[] = [
  { kind: "drug", id: "trastuzumab", qualifier: "one-year" },
  "docetaxel",
  "fluorouracil",
  "epirubicin",
  "cyclophosphamide",
];
const sbrtRt: InterventionItem[] = [{ kind: "radiotherapy", id: "stereotactic-body-radiotherapy" }];
const hypoCrtRt: InterventionItem[] = [{ kind: "radiotherapy", id: "hypofractionated-radiotherapy" }];

type DesignKey =
  | "morpho"
  | "soldCompare"
  | "soldSingle"
  | "lustreCompare"
  | "lustrePeripheral"
  | "lustreCentral"
  | "lustreUltracentralSbrt"
  | "panHeroic";

const designs: Record<DesignKey, PoolDesign> = {
  morpho: {
    slice: "aml-mds-treatment",
    population: morphoPop,
    intervention: ["gilteritinib"],
    comparator: [],
    comparatorKind: "placebo",
  },
  soldCompare: {
    slice: "her2-residual",
    population: soldPop,
    intervention: [...trastuzumab9w],
    comparator: [...trastuzumab1y],
    comparatorKind: "active",
  },
  soldSingle: {
    slice: "her2-residual",
    population: soldPop,
    intervention: ["trastuzumab", "docetaxel", "fluorouracil", "epirubicin", "cyclophosphamide"],
    comparator: [],
    comparatorKind: "none",
    regimen: "adjuvant-trastuzumab-nine-weeks-or-one-year-with-docetaxel-and-fec",
  },
  lustreCompare: {
    slice: "nsclc-early-local",
    population: lustrePop,
    intervention: [...sbrtRt],
    comparator: [...hypoCrtRt],
    comparatorKind: "active",
  },
  lustrePeripheral: {
    slice: "nsclc-early-local",
    population: lustrePop,
    intervention: [...sbrtRt],
    comparator: [...hypoCrtRt],
    comparatorKind: "active",
    regimen: "peripheral-stage-i-sbrt-vs-hypofractionated-crt",
  },
  lustreCentral: {
    slice: "nsclc-early-local",
    population: lustrePop,
    intervention: [...sbrtRt],
    comparator: [...hypoCrtRt],
    comparatorKind: "active",
    regimen: "central-stage-i-sbrt-vs-hypofractionated-crt",
  },
  lustreUltracentralSbrt: {
    slice: "nsclc-early-local",
    population: lustrePop,
    intervention: [...sbrtRt],
    comparator: [],
    comparatorKind: "none",
    regimen: "ultracentral-stage-i-sbrt",
  },
  panHeroic: {
    slice: "pancreatic-first",
    population: panHeroicPop,
    intervention: ["hr070803", "fluorouracil", "leucovorin"],
    comparator: ["fluorouracil", "leucovorin"],
    comparatorKind: "placebo",
  },
};

const additions: SliceAdditions = {
  "aml-mds-treatment": {
    cohorts: [],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "her2-residual": {
    cohorts: [
      {
        id: "p552-sold-itt",
        trial: "sold",
        n: 2174,
        description: "SOLD intention-to-treat analysed population with localised HER2-positive early breast cancer (1,085 assigned 9 weeks and 1,089 assigned 1 year of adjuvant trastuzumab; 2 of 2,176 enrolled excluded for distant metastases at randomisation).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "nsclc-early-local": {
    cohorts: [
      {
        id: "p552-lustre-itt",
        trial: "lustre",
        n: 233,
        description: "LUSTRE intention-to-treat population: medically inoperable stage I (T1 or T2a N0M0) NSCLC randomised 2:1 to SBRT (154) or hypofractionated CRT (79).",
      },
      {
        id: "p552-lustre-peripheral",
        trial: "lustre",
        containedIn: "p552-lustre-itt",
        n: 169,
        description: "LUSTRE peripheral stage I NSCLC subgroup (109 SBRT, 60 CRT).",
      },
      {
        id: "p552-lustre-central",
        trial: "lustre",
        containedIn: "p552-lustre-itt",
        n: 64,
        description: "LUSTRE central stage I NSCLC subgroup within 1 cm of mediastinum or 2 cm of proximal bronchial tree (45 SBRT, 19 CRT).",
      },
      {
        id: "p552-lustre-ultracentral",
        trial: "lustre",
        containedIn: "p552-lustre-central",
        n: 30,
        description: "LUSTRE ultracentral stage I NSCLC subgroup overlapping the proximal bronchus (23 SBRT, 7 CRT).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "pancreatic-first": {
    cohorts: [
      {
        id: "p552-panheroic1-itt",
        trial: "pan-heroic-1",
        n: 298,
        description: "PAN-HEROIC-1 intention-to-treat population: Chinese adults with unresectable locally advanced or metastatic PDAC after prior gemcitabine-based therapy (149 HR070803 plus 5-FU/LV, 149 placebo plus 5-FU/LV).",
      },
      {
        id: "p552-panheroic1-safety",
        trial: "pan-heroic-1",
        containedIn: "p552-panheroic1-itt",
        n: 296,
        description: "PAN-HEROIC-1 safety set receiving at least one dose of study medication (147 HR070803 plus 5-FU/LV, 149 placebo plus 5-FU/LV).",
      },
      {
        id: "p552-panheroic1-ca199",
        trial: "pan-heroic-1",
        containedIn: "p552-panheroic1-itt",
        n: 262,
        description: "PAN-HEROIC-1 CA19-9 evaluable set with baseline CA19-9 above 30 U/mL (130 HR070803 plus 5-FU/LV, 132 placebo plus 5-FU/LV).",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
};

const limits = {
  morphoHrqol:
    "This prespecified exploratory quality-of-life analysis had no multiplicity adjustment and no equivalence margin, so finding no statistically significant difference does not prove equivalence; missing questionnaire data were more frequent with gilteritinib, no scores were collected after relapse or study withdrawal, quality of life was not analysed by graft-versus-host disease, and median follow-up was not reported.",
  morphoMrd:
    "This prespecified exploratory subgroup summary across measurable residual disease groups reported no formal interaction test, had no multiplicity adjustment, and collected no questionnaires after relapse or study withdrawal.",
  morphoTtfiHr:
    "This prespecified exploratory time-to-improvement comparison had no multiplicity adjustment, the confidence interval crosses no effect, missing questionnaire data were more frequent with gilteritinib, no scores were collected after relapse or study withdrawal, and median follow-up was not reported.",
  morphoComp:
    "This exploratory treatment-completion proportion came from the quality-of-life report of MORPHO, which did not report median follow-up or adjust for multiple comparisons.",
  soldPostHoc:
    "This post hoc exploratory long-term analysis of an open-label non-inferiority trial used unadjusted exploratory p values and two-sided ninety-percent confidence intervals on univariable hazard ratios; most enrolled patients had node-negative disease, and follow-up may still be too short for all late recurrences.",
  soldDfs:
    "This post hoc exploratory long-term analysis of an open-label non-inferiority trial used unadjusted exploratory p values and a two-sided ninety-percent confidence interval. The upper limit passes the trial's non-inferiority margin, so nine weeks was not shown to be non-inferior; most enrolled patients had node-negative disease, and follow-up may still be too short for all late recurrences.",
  soldInconclusive:
    "This post hoc exploratory long-term analysis of an open-label non-inferiority trial used unadjusted exploratory p values and ninety-percent confidence intervals; the interval crosses no effect and exceeds the trial's non-inferiority margin, so it does not establish equivalence or non-inferiority.",
  soldMv:
    "This post hoc multivariable Cox regression model came from an open-label trial with unadjusted exploratory p values, and most enrolled patients had node-negative disease.",
  soldSubgroup:
    "This post hoc subgroup interaction check came from an open-label trial without multiplicity adjustment, and the subgroup hazard ratios are printed only in supplement forest plots that are images.",
  soldCardiac:
    "Cardiac deaths were reported post hoc across both duration arms combined in an open-label trial, with most of those deaths occurring in the shorter-duration arm.",
  lustreUnderpowered:
    "The trial closed early to slow accrual with fewer patients and fewer local control events than planned, leaving the comparison underpowered; the confidence interval crosses no effect, more than half of tumours were not biopsy-proven, and central radiological review was not performed.",
  lustreSecondary:
    "The trial closed early to slow accrual with fewer patients than planned, secondary endpoints had no multiplicity adjustment, more than half of tumours were not biopsy-proven, and treatment was unblinded.",
  lustreSecondaryImprecise:
    "The trial closed early to slow accrual with fewer patients than planned, secondary endpoints had no multiplicity adjustment, the confidence interval crosses no effect, and more than half of tumours were not biopsy-proven.",
  lustreSafety:
    "Toxic effects were reported descriptively in an unblinded trial that closed early to slow accrual, and overall toxicity pooled peripheral and central tumours treated with different stereotactic schedules.",
  lustreSafetyConflict:
    "Toxic effects were reported descriptively in an unblinded trial that closed early to slow accrual, and the Results text describes the combined late severe count as grade three or four despite one late fatal event in the stereotactic arm.",
  lustreSubgroupSafety:
    "Toxic effects were reported descriptively by tumour location in an unblinded trial that closed early to slow accrual, with small numbers in the location subgroups.",
  lustreUltracentral:
    "This preliminary post hoc subgroup of ultracentral tumours was very small without a formal comparison arm, and the Results count differs from the higher percentage cited in the Discussion.",
  panInterimOs:
    "This result comes from a prespecified interim analysis conducted exclusively in China using a lower fluorouracil dose than NAPOLI-1, with no head-to-head comparison against Onivyde; the Results text mislabels the rounded p value as one-sided and the Abstract overstates treated patients relative to the safety set.",
  panInterim:
    "This result comes from a prespecified interim analysis conducted exclusively in China without a formal multiplicity hierarchy for secondary endpoints, using a lower fluorouracil dose than NAPOLI-1 and with no head-to-head comparison against Onivyde.",
  panSafety:
    "Safety was analysed in treated patients in an interim analysis conducted exclusively in China with few UGT1A1 homozygotes, and HR070803 is a distinct formulation from Onivyde.",
  panSafetyGgt:
    "Safety was analysed in treated patients in a China-only interim analysis; the safety table and the Results text print slightly different percentages for increased gamma-glutamyltransferase.",
  panSafetyDiarrhea:
    "Safety was analysed in treated patients in a China-only interim analysis; the Discussion claims no serious events or discontinuations resulted from diarrhea, whereas supplementary tables report both.",
};

type LimitKey = keyof typeof limits;

const readings: readonly PoolReading<DesignKey, LimitKey>[] = [
  // 39167766: MORPHO HRQoL (all exploratory -> kind: "rate")
  [
    "39167766-protocol-completion-24m",
    "morpho",
    "treatment-received",
    "morphoComp",
    "In MORPHO for FLT3-ITD acute myeloid leukaemia after transplant, 52.8% of 178 patients assigned gilteritinib and 53.9% of 178 assigned placebo completed 24 months of protocol maintenance treatment.",
  ],
  [
    "39167766-hrqol-longitudinal-no-diff",
    "morpho",
    "quality-of-life",
    "morphoHrqol",
    "In MORPHO for FLT3-ITD acute myeloid leukaemia after transplant, no statistically significant differences in longitudinal health-related quality of life were found between gilteritinib and placebo across FACT-BMT, FACT-Leu, or EQ-5D-5L measures.",
  ],
  [
    "39167766-side-effect-bother-no-diff",
    "morpho",
    "quality-of-life",
    "morphoHrqol",
    "In MORPHO for FLT3-ITD acute myeloid leukaemia after transplant, the authors described patient-reported bother by side effects over the 24-month period as similar in the gilteritinib and placebo arms. They printed no test and gave the figures only in a chart.",
  ],
  [
    "39167766-mrd-subgroups-hrqol-no-diff",
    "morpho",
    "quality-of-life",
    "morphoMrd",
    "In MORPHO for FLT3-ITD acute myeloid leukaemia after transplant, exploratory subgroup analyses in MRD-positive and MRD-negative cohorts showed patterns like those in the whole trial. In the MRD-positive group, changes from baseline were higher with gilteritinib than with placebo, but the differences were not statistically significant.",
  ],
  [
    "39167766-fact-bmt-toi-ttfi-median",
    "morpho",
    "quality-of-life",
    "morphoHrqol",
    "In MORPHO for FLT3-ITD acute myeloid leukaemia after transplant, median time to first clinically meaningful improvement in FACT-BMT Trial Outcome Index was 3.02 months (95% CI 2.83 to 5.85) among 178 patients assigned gilteritinib versus 3.02 months (95% CI 2.92 to 5.82) among 178 assigned placebo.",
  ],
  [
    "39167766-fact-g-total-ttfi-median",
    "morpho",
    "quality-of-life",
    "morphoHrqol",
    "In MORPHO for FLT3-ITD acute myeloid leukaemia after transplant, median time to first clinically meaningful improvement in FACT-G total score was 4.99 months (95% CI 2.99 to 5.98) among 178 patients assigned gilteritinib versus 3.09 months (95% CI 2.92 to 5.88) among 178 assigned placebo.",
  ],
  [
    "39167766-fact-g-ewb-ttfi-median",
    "morpho",
    "quality-of-life",
    "morphoHrqol",
    "In MORPHO for FLT3-ITD acute myeloid leukaemia after transplant, median time to first clinically meaningful improvement in FACT-G Emotional Well-Being was 11.63 months (95% CI 5.95 to 18.20) among 178 patients assigned gilteritinib versus 11.76 months (95% CI 5.72 to 17.81) among 178 assigned placebo.",
  ],
  [
    "39167766-fact-g-swb-ttfi-median",
    "morpho",
    "quality-of-life",
    "morphoHrqol",
    "In MORPHO for FLT3-ITD acute myeloid leukaemia after transplant, median time to first clinically meaningful improvement in FACT-G Social Well-Being was 12.42 months (95% CI 5.85 to 23.95) among 178 patients assigned gilteritinib versus 18.37 months (95% CI 12.09 to not reached) among 178 assigned placebo.",
  ],
  [
    "39167766-fact-bmt-total-ttfi-hr",
    "morpho",
    "quality-of-life",
    "morphoTtfiHr",
    "In MORPHO among 356 patients with FLT3-ITD acute myeloid leukaemia after transplant, the hazard ratio for time to first clinically meaningful improvement in FACT-BMT total score for gilteritinib versus placebo was 0.99 (95% CI 0.74 to 1.33), which crosses no effect.",
  ],
  [
    "39167766-fact-bmt-toi-ttfi-hr",
    "morpho",
    "quality-of-life",
    "morphoTtfiHr",
    "In MORPHO among 356 patients with FLT3-ITD acute myeloid leukaemia after transplant, the hazard ratio for time to first clinically meaningful improvement in FACT-BMT Trial Outcome Index for gilteritinib versus placebo was 1.05 (95% CI 0.79 to 1.39), which crosses no effect.",
  ],
  [
    "39167766-fact-bmt-add-ttfi-hr",
    "morpho",
    "quality-of-life",
    "morphoTtfiHr",
    "In MORPHO among 356 patients with FLT3-ITD acute myeloid leukaemia after transplant, the hazard ratio for time to first clinically meaningful improvement in FACT-BMT Additional Concerns for gilteritinib versus placebo was 0.98 (95% CI 0.73 to 1.31), which crosses no effect.",
  ],
  [
    "39167766-fact-g-total-ttfi-hr",
    "morpho",
    "quality-of-life",
    "morphoTtfiHr",
    "In MORPHO among 356 patients with FLT3-ITD acute myeloid leukaemia after transplant, the hazard ratio for time to first clinically meaningful improvement in FACT-G total score for gilteritinib versus placebo was 1.00 (95% CI 0.75 to 1.34), which crosses no effect.",
  ],
  [
    "39167766-fact-g-pwb-ttfi-hr",
    "morpho",
    "quality-of-life",
    "morphoTtfiHr",
    "In MORPHO among 356 patients with FLT3-ITD acute myeloid leukaemia after transplant, the hazard ratio for time to first clinically meaningful improvement in FACT-G Physical Well-Being for gilteritinib versus placebo was 1.10 (95% CI 0.81 to 1.48), which crosses no effect.",
  ],
  [
    "39167766-fact-g-fwb-ttfi-hr",
    "morpho",
    "quality-of-life",
    "morphoTtfiHr",
    "In MORPHO among 356 patients with FLT3-ITD acute myeloid leukaemia after transplant, the hazard ratio for time to first clinically meaningful improvement in FACT-G Functional Well-Being for gilteritinib versus placebo was 1.16 (95% CI 0.88 to 1.52), which crosses no effect.",
  ],
  [
    "39167766-fact-g-ewb-ttfi-hr",
    "morpho",
    "quality-of-life",
    "morphoTtfiHr",
    "In MORPHO among 356 patients with FLT3-ITD acute myeloid leukaemia after transplant, the hazard ratio for time to first clinically meaningful improvement in FACT-G Emotional Well-Being for gilteritinib versus placebo was 0.94 (95% CI 0.65 to 1.34), which crosses no effect.",
  ],
  [
    "39167766-fact-g-swb-ttfi-hr",
    "morpho",
    "quality-of-life",
    "morphoTtfiHr",
    "In MORPHO among 356 patients with FLT3-ITD acute myeloid leukaemia after transplant, the hazard ratio for time to first clinically meaningful improvement in FACT-G Social Well-Being for gilteritinib versus placebo was 1.44 (95% CI 0.92 to 2.23), which crosses no effect.",
  ],
  [
    "39167766-fact-leu-total-ttfi-hr",
    "morpho",
    "quality-of-life",
    "morphoTtfiHr",
    "In MORPHO among 356 patients with FLT3-ITD acute myeloid leukaemia after transplant, the hazard ratio for time to first clinically meaningful improvement in FACT-Leu total score for gilteritinib versus placebo was 1.07 (95% CI 0.80 to 1.44), which crosses no effect.",
  ],
  [
    "39167766-fact-leu-toi-ttfi-hr",
    "morpho",
    "quality-of-life",
    "morphoTtfiHr",
    "In MORPHO among 356 patients with FLT3-ITD acute myeloid leukaemia after transplant, the hazard ratio for time to first clinically meaningful improvement in FACT-Leu Trial Outcome Index for gilteritinib versus placebo was 0.96 (95% CI 0.74 to 1.25), which crosses no effect.",
  ],
  [
    "39167766-fact-leu-sub-ttfi-hr",
    "morpho",
    "quality-of-life",
    "morphoTtfiHr",
    "In MORPHO among 356 patients with FLT3-ITD acute myeloid leukaemia after transplant, the hazard ratio for time to first clinically meaningful improvement in FACT-Leu Leukemia subscale for gilteritinib versus placebo was 1.09 (95% CI 0.80 to 1.49), which crosses no effect.",
  ],
  [
    "39167766-eq5d-vas-ttfi-hr",
    "morpho",
    "quality-of-life",
    "morphoTtfiHr",
    "In MORPHO among 356 patients with FLT3-ITD acute myeloid leukaemia after transplant, the hazard ratio for time to first clinically meaningful improvement in EQ-5D-5L visual analogue scale for gilteritinib versus placebo was 0.77 (95% CI 0.56 to 1.07), which crosses no effect.",
  ],
  [
    "39167766-fact-bmt-change-m24",
    "morpho",
    "quality-of-life",
    "morphoHrqol",
    "In MORPHO for FLT3-ITD acute myeloid leukaemia after transplant, mean change from baseline in FACT-BMT total score at month 24 was 13.3 points (SD 20.7, n = 66) with gilteritinib versus 14.9 points (SD 19.3, n = 73) with placebo.",
  ],
  [
    "39167766-fact-leu-change-m24",
    "morpho",
    "quality-of-life",
    "morphoHrqol",
    "In MORPHO for FLT3-ITD acute myeloid leukaemia after transplant, mean change from baseline in FACT-Leu total score at month 24 was 14.8 points (SD 23.7, n = 68) with gilteritinib versus 16.0 points (SD 22.7, n = 73) with placebo.",
  ],
  [
    "39167766-eq5d-vas-change-m24",
    "morpho",
    "quality-of-life",
    "morphoHrqol",
    "In MORPHO for FLT3-ITD acute myeloid leukaemia after transplant, mean change from baseline in EQ-5D-5L visual analogue scale at month 24 was 12.2 points (SD 19.4, n = 62) with gilteritinib versus 12.8 points (SD 20.1, n = 67) with placebo.",
  ],
  [
    "39167766-eq5d-utility-change-m24",
    "morpho",
    "quality-of-life",
    "morphoHrqol",
    "In MORPHO for FLT3-ITD acute myeloid leukaemia after transplant, mean change from baseline in EQ-5D-5L utility score at month 24 was 0.04 (SD 0.2, n = 62) with gilteritinib versus 0.06 (SD 0.2, n = 68) with placebo.",
  ],

  // 39186271: SOLD long-term secondary analysis (all post-hoc -> kind: "rate", safety -> "safety")
  [
    "39186271-dfs-hr",
    "soldCompare",
    "disease-free-survival",
    "soldDfs",
    "In the post hoc long-term analysis of SOLD among 2,174 patients with localised HER2-positive early breast cancer at 8.1 years median follow-up, 9-week adjuvant trastuzumab had shorter disease-free survival than 1-year trastuzumab (357 events: 202 versus 155; HR 1.36, 90% CI 1.14 to 1.62; exploratory two-sided p = 0.004). The interval passes the trial's non-inferiority margin of 1.3, so 9 weeks was not shown to be non-inferior.",
  ],
  [
    "39186271-dfs-5y",
    "soldCompare",
    "disease-free-survival",
    "soldPostHoc",
    "In the post hoc long-term analysis of SOLD for localised HER2-positive early breast cancer, estimated 5-year disease-free survival was 87.7% among 1,085 patients assigned 9-week trastuzumab versus 90.7% among 1,089 assigned 1-year trastuzumab.",
  ],
  [
    "39186271-dfs-10y",
    "soldCompare",
    "disease-free-survival",
    "soldPostHoc",
    "In the post hoc long-term analysis of SOLD for localised HER2-positive early breast cancer, estimated 10-year disease-free survival was 78.6% among 1,085 patients assigned 9-week trastuzumab versus 80.3% among 1,089 assigned 1-year trastuzumab.",
  ],
  [
    "39186271-dfs-mv-tx",
    "soldCompare",
    "disease-free-survival",
    "soldMv",
    "In the post hoc multivariable Cox model of SOLD among 2,174 patients with localised HER2-positive early breast cancer, assignment to 9-week versus 1-year trastuzumab remained associated with shorter disease-free survival (HR 1.36, 95% CI 1.10 to 1.68; p = 0.005).",
  ],
  [
    "39186271-dfs-interaction-docetaxel",
    "soldCompare",
    "disease-free-survival",
    "soldSubgroup",
    "In the post hoc long-term subgroup analysis of SOLD among 2,174 patients with localised HER2-positive early breast cancer, an interaction was detected between docetaxel starting dose (80 mg/m2 or 100 mg/m2) and trastuzumab duration for disease-free survival (p = 0.007 for interaction). The supplement figure shows more events with 9 weeks after the lower docetaxel dose, and no such excess after the higher dose.",
  ],
  [
    "39186271-ddfs-hr",
    "soldCompare",
    "distant-disease-free-survival",
    "soldInconclusive",
    "In the post hoc long-term analysis of SOLD among 2,174 patients with localised HER2-positive early breast cancer at 8.1 years median follow-up, the distant disease-free survival hazard ratio for 9-week versus 1-year trastuzumab was 1.28 (90% CI 1.00 to 1.65; exploratory two-sided p = 0.10).",
  ],
  [
    "39186271-os-hr",
    "soldCompare",
    "overall-survival",
    "soldInconclusive",
    "In the post hoc long-term analysis of SOLD among 2,174 patients with localised HER2-positive early breast cancer at 8.1 years median follow-up (176 deaths: 95 versus 81), the overall survival hazard ratio for 9-week versus 1-year trastuzumab was 1.20 (90% CI 0.94 to 1.54; exploratory two-sided p = 0.22), which crosses no effect and does not show equivalence.",
  ],
  [
    "39186271-os-5y",
    "soldCompare",
    "overall-survival",
    "soldPostHoc",
    "In the post hoc long-term analysis of SOLD for localised HER2-positive early breast cancer, estimated 5-year overall survival was 95.0% among 1,085 patients assigned 9-week trastuzumab versus 95.9% among 1,089 assigned 1-year trastuzumab.",
  ],
  [
    "39186271-os-10y",
    "soldCompare",
    "overall-survival",
    "soldPostHoc",
    "In the post hoc long-term analysis of SOLD for localised HER2-positive early breast cancer, estimated 10-year overall survival was 89.1% among 1,085 patients assigned 9-week trastuzumab versus 88.2% among 1,089 assigned 1-year trastuzumab.",
  ],
  [
    "39186271-os-mv-tx",
    "soldCompare",
    "overall-survival",
    "soldMv",
    "In the post hoc multivariable Cox model of SOLD among 2,174 patients with localised HER2-positive early breast cancer, the overall survival hazard ratio for 9-week versus 1-year trastuzumab was 1.22 (95% CI 0.90 to 1.64; p = 0.20), which crosses no effect.",
  ],
  [
    "39186271-os-subgroups-no-interaction",
    "soldCompare",
    "overall-survival",
    "soldSubgroup",
    "In the post hoc long-term subgroup analysis of SOLD among 2,174 patients with localised HER2-positive early breast cancer, no interactions were detected between treatment duration and oestrogen receptor status, docetaxel dose, axillary nodal status, age, or disease stage for overall survival.",
  ],
  [
    "39186271-cardiac-deaths",
    "soldSingle",
    "cardiac-event",
    "soldCardiac",
    "In the post hoc long-term analysis of SOLD among 2,174 analysed patients with localised HER2-positive early breast cancer, 4 patients (0.2%) died of a cardiac cause, including 3 who received 9 weeks of trastuzumab.",
  ],

  // 39298144: LUSTRE (main ITT efficacy -> "effect"; safety -> "safety", keeping peripheral & central separate)
  [
    "39298144-lc-hr",
    "lustreCompare",
    "local-treatment-failure",
    "lustreUnderpowered",
    "In LUSTRE among 233 patients with medically inoperable stage I NSCLC at 36.1 months median follow-up (34 local control events: 18 SBRT versus 16 CRT), the local failure hazard ratio for SBRT versus hypofractionated CRT was 0.61 (95% CI 0.31 to 1.20; p = 0.15), which crosses no effect.",
  ],
  [
    "39298144-lc-3y",
    "lustreCompare",
    "local-treatment-success",
    "lustreUnderpowered",
    "In LUSTRE for medically inoperable stage I NSCLC, 3-year local control was 87.6% (95% CI 81.9% to 93.4%) among 154 patients assigned SBRT versus 81.2% (95% CI 71.9% to 90.5%) among 79 assigned hypofractionated CRT.",
  ],
  [
    "39298144-cif-lf-shr",
    "lustreCompare",
    "local-treatment-failure",
    "lustreSecondaryImprecise",
    "In LUSTRE among 233 patients with medically inoperable stage I NSCLC accounting for the competing risk of death, the sub-distribution hazard ratio for local failure with SBRT versus hypofractionated CRT was 0.59 (95% CI 0.30 to 1.14; p = 0.12), which crosses no effect.",
  ],
  [
    "39298144-cif-lf-3y",
    "lustreCompare",
    "local-treatment-failure",
    "lustreSecondary",
    "In LUSTRE for medically inoperable stage I NSCLC accounting for the competing risk of death, 3-year cumulative incidence of local failure was 10.7% (95% CI 6.4% to 16.3%) among 154 patients assigned SBRT versus 16.7% (95% CI 9.4% to 25.8%) among 79 assigned hypofractionated CRT.",
  ],
  [
    "39298144-efs-hr",
    "lustreCompare",
    "event-free-survival",
    "lustreSecondaryImprecise",
    "In LUSTRE among 233 patients with medically inoperable stage I NSCLC at 36.1 months median follow-up, the event-free survival hazard ratio for SBRT versus hypofractionated CRT was 1.02 (95% CI 0.72 to 1.45; p = 0.87), which crosses no effect.",
  ],
  [
    "39298144-efs-3y",
    "lustreCompare",
    "event-free-survival",
    "lustreSecondary",
    "In LUSTRE for medically inoperable stage I NSCLC, 3-year event-free survival was 49.1% (95% CI 41.0% to 57.2%) among 154 patients assigned SBRT versus 47.5% (95% CI 36.3% to 58.6%) among 79 assigned hypofractionated CRT.",
  ],
  [
    "39298144-os-hr",
    "lustreCompare",
    "overall-survival",
    "lustreSecondaryImprecise",
    "In LUSTRE among 233 patients with medically inoperable stage I NSCLC at 36.1 months median follow-up, the overall survival hazard ratio for SBRT versus hypofractionated CRT was 1.18 (95% CI 0.80 to 1.76; p = 0.40), which crosses no effect.",
  ],
  [
    "39298144-os-3y",
    "lustreCompare",
    "overall-survival",
    "lustreSecondary",
    "In LUSTRE for medically inoperable stage I NSCLC, 3-year overall survival was 63.5% (95% CI 55.6% to 71.2%) among 154 patients assigned SBRT versus 68.4% (95% CI 58.0% to 79.0%) among 79 assigned hypofractionated CRT.",
  ],
  [
    "39298144-all-deaths",
    "lustreCompare",
    "overall-survival",
    "lustreSecondary",
    "In LUSTRE for medically inoperable stage I NSCLC, death from any cause occurred in 73 of 154 patients (47.4%) assigned SBRT versus 38 of 79 (48.1%) assigned hypofractionated CRT.",
  ],
  [
    "39298144-lung-cancer-deaths",
    "lustreCompare",
    "disease-specific-survival",
    "lustreSecondary",
    "In LUSTRE for medically inoperable stage I NSCLC, death from lung cancer occurred in 30 of 154 patients (19.5%) assigned SBRT versus 22 of 79 (27.8%) assigned hypofractionated CRT.",
  ],
  [
    "39298144-radiation-related-deaths",
    "lustreCompare",
    "adverse-event",
    "lustreSafety",
    "In LUSTRE for medically inoperable stage I NSCLC, a radiation-related fatal adverse event occurred in 1 of 154 patients (0.6%) assigned SBRT versus 0 of 79 (0%) assigned hypofractionated CRT.",
  ],
  [
    "39298144-ae-acute-g3",
    "lustreCompare",
    "adverse-event",
    "lustreSafety",
    "In LUSTRE for medically inoperable stage I NSCLC, acute grade 3 adverse events occurred in 1 of 154 patients assigned SBRT versus 1 of 79 (1%) assigned hypofractionated CRT.",
  ],
  [
    "39298144-ae-late-g3-overall",
    "lustreCompare",
    "adverse-event",
    "lustreSafety",
    "In LUSTRE across all stage I NSCLC locations, late grade 3 adverse events occurred in 7 of 154 patients (5%) assigned SBRT versus 1 of 79 (1%) assigned hypofractionated CRT.",
  ],
  [
    "39298144-ae-late-g4-overall",
    "lustreCompare",
    "adverse-event",
    "lustreSafety",
    "In LUSTRE across all stage I NSCLC locations, late grade 4 adverse events occurred in 0 of 154 patients assigned SBRT versus 1 of 79 (1%) assigned hypofractionated CRT.",
  ],
  [
    "39298144-ae-late-g5-overall",
    "lustreCompare",
    "adverse-event",
    "lustreSafety",
    "In LUSTRE across all stage I NSCLC locations, a late grade 5 adverse event occurred in 1 of 154 patients assigned SBRT versus 0 of 79 assigned hypofractionated CRT.",
  ],
  [
    "39298144-ae-late-g35-overall",
    "lustreCompare",
    "adverse-event",
    "lustreSafetyConflict",
    "In LUSTRE across all stage I NSCLC locations, late grade 3 to 5 adverse events occurred in 8 of 154 patients (5.2%) assigned SBRT versus 2 of 79 (3%) assigned hypofractionated CRT.",
  ],
  [
    "39298144-ae-late-g34-peripheral",
    "lustrePeripheral",
    "adverse-event",
    "lustreSubgroupSafety",
    "In LUSTRE among patients with peripheral stage I NSCLC, late grade 3 or 4 adverse events occurred in 2 of 109 patients (1.8%) assigned SBRT versus 1 of 60 (2%) assigned hypofractionated CRT.",
  ],
  [
    "39298144-ae-late-g34-central",
    "lustreCentral",
    "adverse-event",
    "lustreSubgroupSafety",
    "In LUSTRE among patients with central stage I NSCLC, late grade 3 or 4 adverse events occurred in 5 of 45 patients (11%) assigned SBRT versus 1 of 19 (5%) assigned hypofractionated CRT.",
  ],
  [
    "39298144-ae-late-g35-central",
    "lustreCentral",
    "adverse-event",
    "lustreSubgroupSafety",
    "In LUSTRE among patients with central stage I NSCLC, late grade 3 or higher adverse events occurred in 6 of 45 patients (13%) assigned SBRT versus 1 of 19 (5%) assigned hypofractionated CRT.",
  ],
  [
    "39298144-ae-late-g5-central",
    "lustreCentral",
    "adverse-event",
    "lustreSubgroupSafety",
    "In LUSTRE among patients with central stage I NSCLC, a possible late grade 5 haemoptysis adverse event occurred in 1 of 45 patients (2%) assigned SBRT versus 0 of 19 assigned hypofractionated CRT.",
  ],
  [
    "39298144-ae-late-g35-ultracentral",
    "lustreUltracentralSbrt",
    "adverse-event",
    "lustreUltracentral",
    "In LUSTRE among 23 patients with ultracentral stage I NSCLC treated with SBRT, 4 patients developed late grade 3 or higher adverse events.",
  ],

  // 39300077: PAN-HEROIC-1 (interim ITT efficacy -> "effect"; safety -> "safety")
  [
    "39300077-os-hr",
    "panHeroic",
    "overall-survival",
    "panInterimOs",
    "In PAN-HEROIC-1 among 298 Chinese patients with advanced pancreatic ductal adenocarcinoma after gemcitabine-based therapy at a prespecified interim analysis with 12.8 months median follow-up, adding liposomal irinotecan HR070803 to fluorouracil and leucovorin improved overall survival versus placebo plus fluorouracil and leucovorin (HR 0.63, 95% CI 0.48 to 0.84; two-sided p = 0.0019).",
  ],
  [
    "39300077-os-median",
    "panHeroic",
    "overall-survival",
    "panInterimOs",
    "In PAN-HEROIC-1 for advanced pancreatic ductal adenocarcinoma after gemcitabine-based therapy, median overall survival was 7.4 months (95% CI 6.1 to 8.4) among 149 patients assigned HR070803 plus fluorouracil and leucovorin versus 5.0 months (95% CI 4.3 to 6.0) among 149 assigned placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-pfs-hr",
    "panHeroic",
    "progression-free-survival",
    "panInterim",
    "In PAN-HEROIC-1 among 298 Chinese patients with advanced pancreatic ductal adenocarcinoma after gemcitabine-based therapy, at a prespecified interim analysis, adding HR070803 to fluorouracil and leucovorin improved progression-free survival versus placebo plus fluorouracil and leucovorin (HR 0.36, 95% CI 0.27 to 0.48; two-sided p < 0.001).",
  ],
  [
    "39300077-pfs-median",
    "panHeroic",
    "progression-free-survival",
    "panInterim",
    "In PAN-HEROIC-1 for advanced pancreatic ductal adenocarcinoma after gemcitabine-based therapy, median progression-free survival was 4.2 months (95% CI 2.9 to 5.6) among 149 patients assigned HR070803 plus fluorouracil and leucovorin versus 1.5 months (95% CI 1.4 to 1.6) among 149 assigned placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-orr",
    "panHeroic",
    "objective-response",
    "panInterim",
    "In PAN-HEROIC-1 for advanced pancreatic ductal adenocarcinoma after gemcitabine-based therapy, objective response occurred in 19 of 149 patients (12.8%, 95% CI 7.9% to 19.2%) assigned HR070803 plus fluorouracil and leucovorin versus 1 of 149 (0.7%, 95% CI 0% to 3.7%) assigned placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-qol-qlqc30",
    "panHeroic",
    "quality-of-life",
    "panInterim",
    "In PAN-HEROIC-1 among 298 patients with advanced pancreatic ductal adenocarcinoma, EORTC QLQ-C30 scores at 6 and 12 weeks showed no clinically appreciable differences from baseline in either arm.",
  ],
  [
    "39300077-post-discontinuation-therapy",
    "panHeroic",
    "treatment-received",
    "panInterim",
    "In PAN-HEROIC-1 for advanced pancreatic ductal adenocarcinoma after gemcitabine-based therapy, post-discontinuation antitumour therapy was received by 77 of 149 patients (51.7%) assigned HR070803 plus fluorouracil and leucovorin versus 102 of 149 (68.5%) assigned placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-ae-any",
    "panHeroic",
    "adverse-event",
    "panSafety",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, any-grade adverse events occurred in 146 of 147 patients (99.3%) treated with HR070803 plus fluorouracil and leucovorin versus 145 of 149 (97.3%) treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-ae-g35",
    "panHeroic",
    "adverse-event",
    "panSafety",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, grade 3 or higher adverse events occurred in 78 of 147 patients (53.1%) treated with HR070803 plus fluorouracil and leucovorin versus 69 of 149 (46.3%) treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-sae-any",
    "panHeroic",
    "adverse-event",
    "panSafety",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, serious adverse events occurred in 36 of 147 patients (24.5%) treated with HR070803 plus fluorouracil and leucovorin versus 26 of 149 (17.5%) treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-sae-tr",
    "panHeroic",
    "adverse-event",
    "panSafety",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, treatment-related serious adverse events occurred in 18 of 147 patients (12.2%) treated with HR070803 plus fluorouracil and leucovorin versus 6 of 149 (4.0%) treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-ae-dose-reduction",
    "panHeroic",
    "adverse-event",
    "panSafety",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, adverse events led to dose reduction in 31 of 147 patients (21.1%) treated with HR070803 plus fluorouracil and leucovorin versus 8 of 149 (5.4%) treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-ae-interruption",
    "panHeroic",
    "adverse-event",
    "panSafety",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, adverse events led to treatment interruption in 46 of 147 patients (31.3%) treated with HR070803 plus fluorouracil and leucovorin versus 27 of 149 (18.1%) treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-ae-discontinuation",
    "panHeroic",
    "treatment-discontinuation",
    "panSafety",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, adverse events led to treatment discontinuation in 6 of 147 patients (4.1%) treated with HR070803 plus fluorouracil and leucovorin versus 14 of 149 (9.4%) treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-ae-deaths-any",
    "panHeroic",
    "adverse-event",
    "panSafety",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, fatal adverse events of any cause occurred in 4 of 147 patients (2.7%) treated with HR070803 plus fluorouracil and leucovorin versus 9 of 149 (6.0%) treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-ae-deaths-tr",
    "panHeroic",
    "adverse-event",
    "panSafety",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, a treatment-related fatal adverse event (abdominal infection) occurred in 0 of 147 patients treated with HR070803 plus fluorouracil and leucovorin versus 1 of 149 treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-ae-ggt-g35",
    "panHeroic",
    "adverse-event",
    "panSafetyGgt",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, grade 3 to 5 increased gamma-glutamyltransferase occurred in 28 of 147 patients (19.1%) treated with HR070803 plus fluorouracil and leucovorin versus 17 of 149 (11.4%) treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-ae-neutropenia-g35",
    "panHeroic",
    "adverse-event",
    "panSafety",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, grade 3 to 5 decreased neutrophil count occurred in 19 of 147 patients (12.9%) treated with HR070803 plus fluorouracil and leucovorin versus 0 of 149 treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-ae-wbc-g35",
    "panHeroic",
    "adverse-event",
    "panSafety",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, grade 3 to 5 decreased white blood cell count occurred in 12 of 147 patients (8.2%) treated with HR070803 plus fluorouracil and leucovorin versus 1 of 149 (0.7%) treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-ae-bilirubin-g35",
    "panHeroic",
    "adverse-event",
    "panSafety",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, grade 3 to 5 increased blood bilirubin occurred in 11 of 147 patients (7.5%) treated with HR070803 plus fluorouracil and leucovorin versus 8 of 149 (5.4%) treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-ae-anemia-g35",
    "panHeroic",
    "adverse-event",
    "panSafety",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, grade 3 to 5 anaemia occurred in 9 of 147 patients (6.1%) treated with HR070803 plus fluorouracil and leucovorin versus 4 of 149 (2.7%) treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-ae-vomiting-g35",
    "panHeroic",
    "adverse-event",
    "panSafety",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, grade 3 to 5 vomiting occurred in 7 of 147 patients (4.8%) treated with HR070803 plus fluorouracil and leucovorin versus 3 of 149 (2.0%) treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-ae-hypokalemia-g35",
    "panHeroic",
    "adverse-event",
    "panSafety",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, grade 3 to 5 hypokalaemia occurred in 7 of 147 patients (4.8%) treated with HR070803 plus fluorouracil and leucovorin versus 4 of 149 (2.7%) treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-ae-diarrhea-g35",
    "panHeroic",
    "adverse-event",
    "panSafetyDiarrhea",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, grade 3 to 5 diarrhoea occurred in 6 of 147 patients (4.1%) treated with HR070803 plus fluorouracil and leucovorin versus 4 of 149 (2.7%) treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-ae-asthenia-g35",
    "panHeroic",
    "adverse-event",
    "panSafety",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, grade 3 to 5 asthenia occurred in 6 of 147 patients (4.1%) treated with HR070803 plus fluorouracil and leucovorin versus 3 of 149 (2.0%) treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-ae-alt-g35",
    "panHeroic",
    "adverse-event",
    "panSafety",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, grade 3 to 5 increased alanine aminotransferase occurred in 6 of 147 patients (4.1%) treated with HR070803 plus fluorouracil and leucovorin versus 3 of 149 (2.0%) treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-ae-abdominal-pain-g35",
    "panHeroic",
    "adverse-event",
    "panSafety",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, grade 3 to 5 abdominal pain occurred in 6 of 147 patients (4.1%) treated with HR070803 plus fluorouracil and leucovorin versus 5 of 149 (3.4%) treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-ae-alp-g35",
    "panHeroic",
    "adverse-event",
    "panSafety",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, grade 3 to 5 increased blood alkaline phosphatase occurred in 6 of 147 patients (4.1%) treated with HR070803 plus fluorouracil and leucovorin versus 5 of 149 (3.4%) treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-ae-nausea-any",
    "panHeroic",
    "adverse-event",
    "panSafety",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, any-grade nausea occurred in 91 of 147 patients (61.9%) treated with HR070803 plus fluorouracil and leucovorin versus 60 of 149 (40.3%) treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-ae-vomiting-any",
    "panHeroic",
    "adverse-event",
    "panSafety",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, any-grade vomiting occurred in 85 of 147 patients (57.8%) treated with HR070803 plus fluorouracil and leucovorin versus 48 of 149 (32.2%) treated with placebo plus fluorouracil and leucovorin.",
  ],
  [
    "39300077-ae-diarrhea-any",
    "panHeroic",
    "adverse-event",
    "panSafety",
    "In the PAN-HEROIC-1 safety set for advanced pancreatic ductal adenocarcinoma, any-grade diarrhoea occurred in 67 of 147 patients (45.6%) treated with HR070803 plus fluorouracil and leucovorin versus 36 of 149 (24.2%) treated with placebo plus fluorouracil and leucovorin.",
  ],
];

export const pool552 = definePool({
  pool: 552,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    kind: (r, c) =>
      r.endpointType === "safety"
        ? "safety"
        : descriptiveAnalysis(r) || c.design.comparatorKind === "none"
          ? "rate"
          : "effect",
    inference: (r, c) =>
      r.endpointType === "safety" || c.design.comparatorKind === "none"
        ? "rate-description"
        : r.subgroup
          ? "randomized-subgroup"
          : "randomized-comparison",
    uncontrolled: {
      when: (_r, c) => c.design.comparatorKind === "none",
      note: "There was no concurrent comparison group.",
    },
  },
  readings,
});
