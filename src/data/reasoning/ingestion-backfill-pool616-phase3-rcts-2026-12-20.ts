import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool616-phase3-rcts-2026-12-20.json";
import {
  DEFAULT_RULES,
  definePool,
  descriptiveAnalysis,
  type PoolDesign,
  type PoolReading,
  type PoolRules,
  type SliceAdditions,
} from "./ingestion-pool";

const amlFit: Situation = { cancer: "aml", amlSetting: ["newly-diagnosed"], treatmentFitness: ["fit"] };
const amlUnfit: Situation = { cancer: "aml", amlSetting: ["newly-diagnosed"], treatmentFitness: ["less-fit", "not-fit"] };
const nsclcNonSq: Situation = {
  cancer: "nsclc",
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
  driverAlteration: ["no-egfr-alk"],
  nsclcHistology: ["non-squamous"],
};
const nsclcPdl1Neg: Situation = { ...nsclcNonSq, pdl1TumourCells: ["below-1"] };
const nsclcPdl1Mid: Situation = { ...nsclcNonSq, pdl1TumourCells: ["1-to-49"] };
const nsclcPdl1High: Situation = { ...nsclcNonSq, pdl1TumourCells: ["50-or-more"] };
const melFirst: Situation = {
  cancer: "melanoma",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-first-line"],
  melanomaPrimary: ["cutaneous", "unknown-primary"],
};
const hrposAll: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line", "metastatic-later-line"],
  menopausalStatus: ["postmenopausal"],
};
const hrposFirst: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line"],
  menopausalStatus: ["postmenopausal"],
};
const hrposLater: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
  menopausalStatus: ["postmenopausal"],
};

const designs = {
  brightInt: {
    slice: "aml-mds-treatment",
    population: amlFit,
    intervention: ["glasdegib", "cytarabine", "daunorubicin"],
    comparator: ["cytarabine", "daunorubicin"],
    comparatorKind: "active",
  },
  brightNonInt: {
    slice: "aml-mds-treatment",
    population: amlUnfit,
    intervention: ["glasdegib", "azacitidine"],
    comparator: ["azacitidine"],
    comparatorKind: "active",
  },
  tasukiAll: {
    slice: "metastatic-nsclc",
    population: nsclcNonSq,
    intervention: ["nivolumab", "carboplatin", "paclitaxel", "bevacizumab"],
    comparator: ["carboplatin", "paclitaxel", "bevacizumab"],
    comparatorKind: "active",
  },
  tasukiLow: {
    slice: "metastatic-nsclc",
    population: nsclcPdl1Neg,
    intervention: ["nivolumab", "carboplatin", "paclitaxel", "bevacizumab"],
    comparator: ["carboplatin", "paclitaxel", "bevacizumab"],
    comparatorKind: "active",
  },
  tasukiMid: {
    slice: "metastatic-nsclc",
    population: nsclcPdl1Mid,
    intervention: ["nivolumab", "carboplatin", "paclitaxel", "bevacizumab"],
    comparator: ["carboplatin", "paclitaxel", "bevacizumab"],
    comparatorKind: "active",
  },
  tasukiHigh: {
    slice: "metastatic-nsclc",
    population: nsclcPdl1High,
    intervention: ["nivolumab", "carboplatin", "paclitaxel", "bevacizumab"],
    comparator: ["carboplatin", "paclitaxel", "bevacizumab"],
    comparatorKind: "active",
  },
  pivot: {
    slice: "melanoma-io",
    population: melFirst,
    intervention: ["bempegaldesleukin", "nivolumab"],
    comparator: ["nivolumab"],
    comparatorKind: "active",
  },
  ml3All: {
    slice: "metastatic-hrpos",
    population: hrposAll,
    intervention: ["ribociclib", "fulvestrant"],
    comparator: ["fulvestrant"],
    comparatorKind: "active",
  },
  ml3First: {
    slice: "metastatic-hrpos",
    population: hrposFirst,
    intervention: ["ribociclib", "fulvestrant"],
    comparator: ["fulvestrant"],
    comparatorKind: "active",
  },
  ml3Later: {
    slice: "metastatic-hrpos",
    population: hrposLater,
    intervention: ["ribociclib", "fulvestrant"],
    comparator: ["fulvestrant"],
    comparatorKind: "active",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "aml-mds-treatment": {
    cohorts: [
      {
        id: "p616-bright-int-fas",
        trial: "nct03416179",
        description: "BRIGHT AML1019 intensive study full analysis set: untreated AML randomised to glasdegib or placebo with cytarabine and daunorubicin",
        n: 404,
      },
      {
        id: "p616-bright-int-safety",
        trial: "nct03416179",
        description: "BRIGHT AML1019 intensive study safety population: treated patients",
        n: 399,
        containedIn: "p616-bright-int-fas",
      },
      {
        id: "p616-bright-nonint-fas",
        trial: "nct03416179",
        description: "BRIGHT AML1019 non-intensive study full analysis set: untreated AML randomised to glasdegib or placebo with azacitidine",
        n: 325,
      },
      {
        id: "p616-bright-nonint-safety",
        trial: "nct03416179",
        description: "BRIGHT AML1019 non-intensive study safety population: treated patients",
        n: 322,
        containedIn: "p616-bright-nonint-fas",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p616-tasuki-pdl1-low",
        trial: "tasuki-52",
        description: "TASUKI-52 subgroup with tumour PD-L1 below 1% or indeterminate",
        n: 240,
        containedIn: "p484-tasuki",
      },
      {
        id: "p616-tasuki-pdl1-mid",
        trial: "tasuki-52",
        description: "TASUKI-52 subgroup with tumour PD-L1 1% to 49%",
        n: 163,
        containedIn: "p484-tasuki",
      },
      {
        id: "p616-tasuki-pdl1-high",
        trial: "tasuki-52",
        description: "TASUKI-52 subgroup with tumour PD-L1 50% or higher",
        n: 147,
        containedIn: "p484-tasuki",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "melanoma-io": {
    cohorts: [
      {
        id: "p616-pivot-itt",
        trial: "nct03635983",
        description: "PIVOT-IO-001 intention-to-treat population: previously untreated unresectable or metastatic melanoma",
        n: 783,
      },
      {
        id: "p616-pivot-orr",
        trial: "nct03635983",
        description: "PIVOT-IO-001 response analysis at six months or more of follow-up (Table 2)",
        n: 543,
        containedIn: "p616-pivot-itt",
      },
      {
        id: "p616-pivot-safety",
        trial: "nct03635983",
        description: "PIVOT-IO-001 safety population: patients who received at least one dose of study treatment",
        n: 769,
        containedIn: "p616-pivot-itt",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-hrpos": {
    cohorts: [
      {
        id: "p616-ml3-itt",
        trial: "monaleesa-3",
        description: "MONALEESA-3 overall trial population: postmenopausal women with HR-positive, HER2-negative advanced breast cancer",
        n: 726,
      },
      {
        id: "p616-ml3-1l",
        trial: "monaleesa-3",
        description: "MONALEESA-3 first-line subgroup (de novo or late relapse)",
        n: 365,
        containedIn: "p616-ml3-itt",
      },
      {
        id: "p616-ml3-1l-etnaive",
        trial: "monaleesa-3",
        description: "MONALEESA-3 first-line endocrine-therapy-naive subgroup",
        n: 211,
        containedIn: "p616-ml3-1l",
      },
      {
        id: "p616-ml3-1l-late",
        trial: "monaleesa-3",
        description: "MONALEESA-3 first-line late-relapse subgroup",
        n: 154,
        containedIn: "p616-ml3-1l",
      },
      {
        id: "p616-ml3-2l",
        trial: "monaleesa-3",
        description: "MONALEESA-3 second-line subgroup (early relapse or one prior endocrine therapy for advanced breast cancer)",
        n: 347,
        containedIn: "p616-ml3-itt",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const limits = {
  brightPrimary: "The primary overall survival endpoint was not met and the confidence interval crosses no effect; median overall survival was not printed in the article text.",
  brightSecondary: "The trial missed its primary overall survival endpoint and secondary P values were not adjusted for multiple comparisons.",
  brightSubgroup: "The trial missed its primary overall survival endpoint, and this subgroup hazard ratio was unadjusted for multiple comparisons without a reported interaction test.",
  brightSafety: "Safety was summarised descriptively in treated patients without formal hypothesis testing between arms.",
  tasukiInterim: "This earlier follow-up cut updated overall survival only (not progression-free survival or safety), enrolled East Asian sites only, and did not state the exact survival time origin in this article.",
  tasukiSubgroup: "Subgroup hazard ratios by tumour PD-L1 expression were unstratified and exploratory without a reported interaction test, in East Asian sites only.",
  pivotPrimary: "PIVOT-IO-001 was open-label and missed all three primary endpoints. The response analysis included only patients with at least six months of follow-up.",
  pivotTimed: "PIVOT-IO-001 was open-label, missed all three primary endpoints, deferred exact survival time-origin definitions to the online protocol, and stopped further overall survival follow-up after the first interim cut.",
  pivotSafety: "PIVOT-IO-001 was open-label and summarised safety descriptively in patients who received at least one dose of study treatment.",
  ml3Exploratory: "This extended follow-up update of MONALEESA-3 was exploratory with no formal hypothesis testing or multiplicity adjustment.",
  ml3Subgroup: "This extended follow-up subgroup analysis of MONALEESA-3 was exploratory without formal hypothesis testing or an interaction test, and subsequent CDK4/6 inhibitor use differed between arms.",
  ml3Safety: "First-line safety data in this extended follow-up update were summarised descriptively without formal hypothesis testing.",
} as const;

type DesignKey = keyof typeof designs;
type LimitKey = keyof typeof limits;

const readings: readonly PoolReading<DesignKey, LimitKey>[] = [
  // 37604981 - BRIGHT AML1019
  [
    "37604981-int-os-hr",
    "brightInt",
    "overall-survival",
    "brightPrimary",
    "In the BRIGHT AML1019 intensive study of 404 randomised patients with untreated acute myeloid leukaemia, overall survival with glasdegib plus cytarabine and daunorubicin versus placebo had a hazard ratio of 1.05 (95% CI 0.782 to 1.408, two-sided P = 0.749, 178 deaths; crosses no effect).",
  ],
  [
    "37604981-int-cr",
    "brightInt",
    "complete-response",
    "brightSecondary",
    "In the BRIGHT AML1019 intensive study of untreated acute myeloid leukaemia, complete remission occurred in 99 of 201 patients (49.3%) with glasdegib plus cytarabine and daunorubicin versus 96 of 203 (47.3%) with placebo.",
  ],
  [
    "37604981-int-crmrd-cr-or",
    "brightInt",
    "complete-response",
    "brightSecondary",
    "In the BRIGHT AML1019 intensive study of 404 patients with untreated acute myeloid leukaemia, the stratified odds ratio for complete remission including MRD-negative complete remission with glasdegib versus placebo was 1.068 (95% CI 0.711 to 1.605, two-sided P = 0.754; crosses no effect).",
  ],
  [
    "37604981-int-os-interm-hr",
    "brightInt",
    "overall-survival",
    "brightSubgroup",
    "In the BRIGHT AML1019 intensive study subgroup of 322 patients with intermediate ELN risk untreated acute myeloid leukaemia, overall survival with glasdegib plus cytarabine and daunorubicin versus placebo had an unstratified hazard ratio of 1.78 (95% CI 1.041 to 3.045, two-sided P = 0.033).",
  ],
  [
    "37604981-int-os-asian-hr",
    "brightInt",
    "overall-survival",
    "brightSubgroup",
    "In the BRIGHT AML1019 intensive study subgroup of 123 Asian patients with untreated acute myeloid leukaemia, overall survival with glasdegib plus cytarabine and daunorubicin versus placebo had an unstratified hazard ratio of 2.74 (95% CI 1.365 to 5.509, two-sided P = 0.003).",
  ],
  [
    "37604981-int-g34-teae",
    "brightInt",
    "adverse-event",
    "brightSafety",
    "In the BRIGHT AML1019 intensive study safety population, maximum grade 3 or 4 treatment-emergent adverse events occurred in 173 of 198 treated patients (87.4%) with glasdegib plus cytarabine and daunorubicin versus 169 of 201 (84.1%) with placebo.",
  ],
  [
    "37604981-int-ae-disc",
    "brightInt",
    "treatment-discontinuation",
    "brightSafety",
    "In the BRIGHT AML1019 intensive study safety population, treatment-emergent adverse events led to permanent discontinuation of any study intervention in 26 of 198 treated patients (13.1%) with glasdegib versus 29 of 201 (14.4%) with placebo.",
  ],
  [
    "37604981-nonint-os-hr",
    "brightNonInt",
    "overall-survival",
    "brightPrimary",
    "In the BRIGHT AML1019 non-intensive study of 325 randomised patients with untreated acute myeloid leukaemia, overall survival with glasdegib plus azacitidine versus placebo had a hazard ratio of 0.99 (95% CI 0.768 to 1.289, two-sided P = 0.969, 230 deaths; crosses no effect).",
  ],
  [
    "37604981-nonint-cr",
    "brightNonInt",
    "complete-response",
    "brightSecondary",
    "In the BRIGHT AML1019 non-intensive study of untreated acute myeloid leukaemia, complete remission occurred in 32 of 163 patients (19.6%) with glasdegib plus azacitidine versus 21 of 162 (13.0%) with placebo.",
  ],
  [
    "37604981-nonint-cr-cri-or",
    "brightNonInt",
    "complete-response",
    "brightSecondary",
    "In the BRIGHT AML1019 non-intensive study of 325 patients with untreated acute myeloid leukaemia, the stratified odds ratio for complete remission including CRh or CRi with glasdegib plus azacitidine versus placebo was 1.767 (95% CI 1.037 to 3.013, two-sided P = 0.036).",
  ],
  [
    "37604981-nonint-g34-teae",
    "brightNonInt",
    "adverse-event",
    "brightSafety",
    "In the BRIGHT AML1019 non-intensive study safety population, maximum grade 3 or 4 treatment-emergent adverse events occurred in 106 of 162 treated patients (65.4%) with glasdegib plus azacitidine versus 100 of 160 (62.5%) with placebo.",
  ],
  [
    "37604981-nonint-ae-disc",
    "brightNonInt",
    "treatment-discontinuation",
    "brightSafety",
    "In the BRIGHT AML1019 non-intensive study safety population, treatment-emergent adverse events led to permanent discontinuation of any study intervention in 67 of 162 treated patients (41.4%) with glasdegib plus azacitidine versus 63 of 160 (39.4%) with placebo.",
  ],

  // 37641544 - TASUKI-52 (37641544-os-hr is superseded by 41611341-os-hr and therefore not wired to a head claim)
  [
    "37641544-os-median",
    "tasukiAll",
    "overall-survival",
    "tasukiInterim",
    "In TASUKI-52 for 550 randomised patients with untreated advanced or recurrent non-squamous non-small-cell lung cancer (minimum follow-up 19.4 months), median overall survival was 30.8 months (95% CI 26.8 to 34.7) with nivolumab plus carboplatin, paclitaxel and bevacizumab (275 patients) versus 24.7 months (95% CI 20.9 to 28.3) with placebo (275 patients).",
  ],
  [
    "37641544-os-12m",
    "tasukiAll",
    "overall-survival",
    "tasukiInterim",
    "In TASUKI-52 for 550 patients with untreated advanced or recurrent non-squamous non-small-cell lung cancer, estimated 12-month overall survival was 81.3% with nivolumab plus carboplatin, paclitaxel and bevacizumab (275 patients) versus 76.3% with placebo (275 patients).",
  ],
  [
    "37641544-os-18m",
    "tasukiAll",
    "overall-survival",
    "tasukiInterim",
    "In TASUKI-52 for 550 patients with untreated advanced or recurrent non-squamous non-small-cell lung cancer, estimated 18-month overall survival was 69.0% with nivolumab plus carboplatin, paclitaxel and bevacizumab (275 patients) versus 61.9% with placebo (275 patients).",
  ],
  [
    "37641544-os-pdl1-low-hr",
    "tasukiLow",
    "overall-survival",
    "tasukiSubgroup",
    "In the TASUKI-52 subgroup with tumour PD-L1 below 1% or indeterminate (120 versus 120 patients), overall survival with nivolumab versus placebo added to carboplatin, paclitaxel and bevacizumab had an unstratified hazard ratio of 0.84 (95% CI 0.58 to 1.21; crosses no effect).",
  ],
  [
    "37641544-os-pdl1-mid-hr",
    "tasukiMid",
    "overall-survival",
    "tasukiSubgroup",
    "In the TASUKI-52 subgroup with tumour PD-L1 1% to 49% (82 versus 81 patients), overall survival with nivolumab versus placebo added to carboplatin, paclitaxel and bevacizumab had an unstratified hazard ratio of 0.59 (95% CI 0.38 to 0.90).",
  ],
  [
    "37641544-os-pdl1-high-hr",
    "tasukiHigh",
    "overall-survival",
    "tasukiSubgroup",
    "In the TASUKI-52 subgroup with tumour PD-L1 50% or higher (73 versus 74 patients), overall survival with nivolumab versus placebo added to carboplatin, paclitaxel and bevacizumab had an unstratified hazard ratio of 0.83 (95% CI 0.51 to 1.34; crosses no effect).",
  ],

  // 37651676 - PIVOT-IO-001
  [
    "37651676-orr-or",
    "pivot",
    "objective-response",
    "pivotPrimary",
    "In PIVOT-IO-001 for previously untreated unresectable or metastatic melanoma, the odds ratio for objective response by blinded independent central review with bempegaldesleukin plus nivolumab versus nivolumab alone was 0.66 (99.9% CI 0.35 to 1.24, two-sided P = 0.0311; crosses no effect).",
  ],
  [
    "37651676-orr-rate",
    "pivot",
    "objective-response",
    "pivotPrimary",
    "In PIVOT-IO-001 for previously untreated unresectable or metastatic melanoma, objective response rate by blinded independent central review was 27.7% (95% CI 22.4 to 33.4) with bempegaldesleukin plus nivolumab versus 36.0% (95% CI 30.3 to 42.0) with nivolumab alone.",
  ],
  [
    "37651676-pfs-hr",
    "pivot",
    "progression-free-survival",
    "pivotTimed",
    "In PIVOT-IO-001 for 783 randomised patients with previously untreated unresectable or metastatic melanoma (median follow-up 11.6 months), progression-free survival with bempegaldesleukin plus nivolumab versus nivolumab alone had a hazard ratio of 1.09 (97% CI 0.88 to 1.35, P = 0.3988; crosses no effect).",
  ],
  [
    "37651676-pfs-median",
    "pivot",
    "progression-free-survival",
    "pivotTimed",
    "In PIVOT-IO-001 for 783 patients with previously untreated unresectable or metastatic melanoma, median progression-free survival was 4.17 months (95% CI 3.52 to 5.55) with bempegaldesleukin plus nivolumab (391 patients) versus 4.99 months (95% CI 4.14 to 7.82) with nivolumab alone (392 patients).",
  ],
  [
    "37651676-os-hr",
    "pivot",
    "overall-survival",
    "pivotTimed",
    "In PIVOT-IO-001 for 783 randomised patients with previously untreated unresectable or metastatic melanoma (median follow-up 11.6 months), interim overall survival with bempegaldesleukin plus nivolumab versus nivolumab alone had a hazard ratio of 0.94 (99.929% CI 0.59 to 1.48, P = 0.6361; crosses no effect).",
  ],
  [
    "37651676-os-median",
    "pivot",
    "overall-survival",
    "pivotTimed",
    "In PIVOT-IO-001 for 783 patients with previously untreated unresectable or metastatic melanoma, interim median overall survival was 29.67 months (95% CI 22.14 to not reached) with bempegaldesleukin plus nivolumab (391 patients) versus 28.88 months (95% CI 21.32 to not reached) with nivolumab alone (392 patients).",
  ],
  [
    "37651676-g34-trae",
    "pivot",
    "adverse-event",
    "pivotSafety",
    "In the PIVOT-IO-001 safety population (387 versus 382 treated patients), grade 3 or 4 treatment-related adverse events occurred in 21.7% with bempegaldesleukin plus nivolumab versus 11.5% with nivolumab alone.",
  ],
  [
    "37651676-g34-ae-any",
    "pivot",
    "adverse-event",
    "pivotSafety",
    "In the PIVOT-IO-001 safety population (387 versus 382 treated patients), grade 3 or 4 any-cause adverse events occurred in 39.8% with bempegaldesleukin plus nivolumab versus 32.2% with nivolumab alone.",
  ],
  [
    "37651676-trae-disc",
    "pivot",
    "treatment-discontinuation",
    "pivotSafety",
    "In the PIVOT-IO-001 safety population, treatment-related adverse events led to discontinuation in 39 of 387 treated patients (10.1%) with bempegaldesleukin plus nivolumab versus 26 of 382 (6.8%) with nivolumab alone.",
  ],
  [
    "37651676-ae-disc-any",
    "pivot",
    "treatment-discontinuation",
    "pivotSafety",
    "In the PIVOT-IO-001 safety population (387 versus 382 treated patients), any-cause adverse events led to discontinuation of any trial drug in 15.0% with bempegaldesleukin plus nivolumab versus 11.8% with nivolumab alone.",
  ],
  [
    "37651676-g34-ice",
    "pivot",
    "adverse-event",
    "pivotSafety",
    "In the PIVOT-IO-001 safety population, grade 3 or 4 ischaemic cerebrovascular events occurred in 5 of 387 treated patients (1.3%) with bempegaldesleukin plus nivolumab versus 2 of 382 (0.5%) with nivolumab alone.",
  ],

  // 37653397 - MONALEESA-3 (1l-pfs2-hr and 1l-cfs-hr remain unbound at paper level)
  [
    "37653397-itt-os-hr",
    "ml3All",
    "overall-survival",
    "ml3Exploratory",
    "In the MONALEESA-3 extended follow-up (median 70.8 months) of 726 postmenopausal women with HR-positive, HER2-negative advanced breast cancer, overall survival with ribociclib plus fulvestrant (484 patients) versus placebo plus fulvestrant (242 patients) had a hazard ratio of 0.75 (95% CI 0.62 to 0.92).",
  ],
  [
    "37653397-itt-os-median",
    "ml3All",
    "overall-survival",
    "ml3Exploratory",
    "In the MONALEESA-3 extended follow-up (median 70.8 months) of 726 postmenopausal women with HR-positive, HER2-negative advanced breast cancer, median overall survival was 52.2 months with ribociclib plus fulvestrant (484 patients) versus 41.5 months with placebo plus fulvestrant (242 patients).",
  ],
  [
    "37653397-itt-os-5y",
    "ml3All",
    "overall-survival",
    "ml3Exploratory",
    "In the MONALEESA-3 extended follow-up (median 70.8 months) of postmenopausal women with HR-positive, HER2-negative advanced breast cancer, estimated 5-year overall survival was 45.6% (95% CI 40.8 to 50.2%) with ribociclib plus fulvestrant (484 patients) versus 35.0% (95% CI 28.8 to 41.2%) with placebo plus fulvestrant (242 patients).",
  ],
  [
    "37653397-1l-os-hr",
    "ml3First",
    "overall-survival",
    "ml3Subgroup",
    "In the MONALEESA-3 first-line subgroup (237 versus 128 patients, median follow-up 70.8 months), overall survival with ribociclib plus fulvestrant versus placebo plus fulvestrant had a hazard ratio of 0.67 (95% CI 0.50 to 0.90).",
  ],
  [
    "37653397-1l-os-median",
    "ml3First",
    "overall-survival",
    "ml3Subgroup",
    "In the MONALEESA-3 first-line subgroup (median follow-up 70.8 months), median overall survival was 67.6 months (95% CI 59.6 to not estimable) with ribociclib plus fulvestrant (237 patients) versus 51.8 months (95% CI 40.4 to 61.2) with placebo plus fulvestrant (128 patients).",
  ],
  [
    "37653397-1l-os-5y",
    "ml3First",
    "overall-survival",
    "ml3Subgroup",
    "In the MONALEESA-3 first-line subgroup (median follow-up 70.8 months), estimated 5-year overall survival was 56.5% (95% CI 49.5 to 62.9%) with ribociclib plus fulvestrant (237 patients) versus 42.1% (95% CI 33.2 to 50.7%) with placebo plus fulvestrant (128 patients).",
  ],
  [
    "37653397-1l-etnaive-os-hr",
    "ml3First",
    "overall-survival",
    "ml3Subgroup",
    "In the MONALEESA-3 first-line endocrine-therapy-naive subgroup (138 versus 73 patients), overall survival with ribociclib plus fulvestrant versus placebo plus fulvestrant had a hazard ratio of 0.67 (95% CI 0.46 to 0.98).",
  ],
  [
    "37653397-1l-late-os-hr",
    "ml3First",
    "overall-survival",
    "ml3Subgroup",
    "In the MONALEESA-3 first-line late-relapse subgroup (99 versus 55 patients), overall survival with ribociclib plus fulvestrant versus placebo plus fulvestrant had a hazard ratio of 0.68 (95% CI 0.43 to 1.05; crosses no effect).",
  ],
  [
    "37653397-2l-os-hr",
    "ml3Later",
    "overall-survival",
    "ml3Subgroup",
    "In the MONALEESA-3 second-line subgroup (237 versus 110 patients), overall survival with ribociclib plus fulvestrant versus placebo plus fulvestrant had a hazard ratio of 0.80 (95% CI 0.61 to 1.05; crosses no effect).",
  ],
  [
    "37653397-1l-g34-neutropenia",
    "ml3First",
    "adverse-event",
    "ml3Safety",
    "In the MONALEESA-3 first-line subgroup safety set (237 versus 128 patients), grade 3 or 4 neutropenia occurred in 60.3% with ribociclib plus fulvestrant versus 1.6% with placebo plus fulvestrant.",
  ],
  [
    "37653397-1l-ae-disc",
    "ml3First",
    "treatment-discontinuation",
    "ml3Safety",
    "In the MONALEESA-3 first-line subgroup, adverse events led to treatment discontinuation in 23 of 237 patients (9.7%) with ribociclib plus fulvestrant versus 5 of 128 (3.9%) with placebo plus fulvestrant.",
  ],
];

const rules: PoolRules = {
  ...DEFAULT_RULES,
  kind: r => r.endpointType === "safety" ? "safety" : descriptiveAnalysis(r) ? "rate" : "effect",
};

export const pool616 = definePool({
  pool: 616,
  results: batch,
  additions,
  designs,
  limits,
  readings,
  rules,
});
