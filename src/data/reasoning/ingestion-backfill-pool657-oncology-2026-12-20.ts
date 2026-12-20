import batch from "../paper-results-fulltext-pool657-oncology-2026-12-20.json";
import {
  DEFAULT_RULES,
  definePool,
  descriptiveAnalysis,
  type PoolDesign,
  type SliceAdditions,
} from "./ingestion-pool";

const circePop = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative", "triple-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
} as const;

const circeAllPop = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative", "triple-negative", "her2-positive"],
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
} as const;

const sophiaPop = {
  cancer: "breast-cancer",
  receptorStatus: ["her2-positive"],
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
} as const;

const hccLaterPop = {
  cancer: "hcc",
  childPugh: ["a"],
  performanceStatus: ["0-1"],
  phase: ["metastatic-later-line"],
} as const;

const towerPop = {
  cancer: "all-leukemia",
  allSetting: ["relapsed-refractory"],
  allLineage: ["b-cell"],
  allPhStatus: ["ph-negative"],
  allAge: ["18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"],
} as const;

const designs = {
  circeRct: {
    slice: "metastatic-hrpos",
    population: circePop,
    intervention: [{ kind: "strategy", id: "ctc-guided-chemotherapy-switch" }],
    comparator: [{ kind: "strategy", id: "standard-imaging-monitoring" }],
    comparatorKind: "active",
    regimen: "Early CTC-guided chemotherapy switch versus standard imaging-guided monitoring in late-line metastatic breast cancer",
  },
  circeProg: {
    slice: "metastatic-hrpos",
    population: circeAllPop,
    intervention: [{ kind: "strategy", id: "late-line-chemotherapy" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Late-line chemotherapy for metastatic breast cancer evaluated by baseline CTC count",
  },
  circeRandProg: {
    slice: "metastatic-hrpos",
    population: circePop,
    intervention: [{ kind: "strategy", id: "late-line-chemotherapy" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Late-line chemotherapy in randomised CirCe01 patients with elevated baseline CTC",
  },
  sophia: {
    slice: "metastatic-her2",
    population: sophiaPop,
    intervention: ["margetuximab", { kind: "strategy", id: "investigator-choice-chemotherapy" }],
    comparator: ["trastuzumab", { kind: "strategy", id: "investigator-choice-chemotherapy" }],
    comparatorKind: "active",
    regimen: "Margetuximab plus investigator-choice chemotherapy versus trastuzumab plus investigator-choice chemotherapy",
  },
  reachRamu: {
    slice: "hcc-treatment",
    population: hccLaterPop,
    intervention: ["ramucirumab"],
    comparator: [],
    comparatorKind: "placebo",
    regimen: "Ramucirumab plus best supportive care versus placebo plus best supportive care after sorafenib",
  },
  reachProg: {
    slice: "hcc-treatment",
    population: hccLaterPop,
    intervention: ["ramucirumab"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Second-line ramucirumab or placebo in advanced hepatocellular carcinoma stratified by baseline or on-treatment AFP",
  },
  towerBoth: {
    slice: "all-treatment",
    population: towerPop,
    intervention: ["blinatumomab"],
    comparator: [{ kind: "strategy", id: "salvage-chemotherapy" }],
    comparatorKind: "active",
    regimen: "Blinatumomab versus standard salvage chemotherapy in TOWER biomarker cohort",
  },
  towerBlina: {
    slice: "all-treatment",
    population: towerPop,
    intervention: ["blinatumomab"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Blinatumomab arm of TOWER evaluated by baseline biomarker",
  },
  towerChemo: {
    slice: "all-treatment",
    population: towerPop,
    intervention: [{ kind: "strategy", id: "salvage-chemotherapy" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Standard salvage chemotherapy arm of TOWER evaluated by baseline biomarker",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  circePrimary:
    "Open-label trial stopped early for slow accrual and poor compliance with protocol-mandated chemotherapy switches; the trial was underpowered and the hazard ratio confidence interval crosses no effect.",
  circeSecondary:
    "CirCe01 missed its primary overall survival endpoint, stopped accrual early with poor compliance, and this secondary progression-free survival confidence interval crosses no effect.",
  circeProg:
    "CirCe01 missed its primary overall survival endpoint; this is an unadjusted univariate prognostic association across enrolled patients without causal treatment comparison.",
  circeRandProg:
    "CirCe01 missed its primary overall survival endpoint; this is an exploratory prognostic association within the small underpowered randomised cohort.",
  circePostHoc:
    "CirCe01 missed its primary overall survival endpoint; this post hoc analysis groups arm A patients by post-randomisation CTC response and protocol compliance with very small subgroup sizes and upper confidence limits not estimable.",
  sophiaPfsPrimary:
    "Open-label randomised trial with a modest absolute median progression-free survival gain; patients with active brain metastases were excluded, and the subsequent final overall survival analysis missed statistical significance.",
  sophiaSecondary:
    "Open-label trial where multiplicity-adjusted testing of secondary endpoints required both primary progression-free survival and overall survival to be positive, and final overall survival was later missed.",
  sophiaSafety:
    "Open-label safety population counts; the trial later missed its final overall survival primary endpoint, and non-prespecified adverse-event comparisons carry no multiplicity adjustment.",
  reachProg:
    "Post hoc biomarker analysis of REACH without multiplicity adjustment; prognostic associations do not establish a treatment effect.",
  reachSubgroup:
    "Post hoc subgroup analysis without multiplicity adjustment; the prognostic table and the Abstract also report different dichotomous interaction P values for REACH.",
  reachPostRand:
    "Post hoc analysis grouping patients by on-treatment AFP response after randomisation, which introduces immortal-time and selection bias and cannot be read as a randomised comparison.",
  reachTtp:
    "Post hoc pooled analysis of REACH and REACH-2 without multiplicity adjustment; the main text does not print a confidence interval for the hazard ratio.",
  towerBio:
    "Exploratory biomarker analysis from TOWER using stepwise multivariate regression without multiplicity adjustment, external validation, or printed complete-case model sample sizes.",
  towerAeBio:
    "Exploratory unadjusted univariate logistic regression of baseline biomarkers against adverse events in TOWER without multiplicity adjustment.",
} as const;

const additions = {
  "metastatic-hrpos": {
    cohorts: [
      {
        id: "p657-circe01-all",
        trial: "circe01",
        description: "CirCe01 overall study population with baseline CTC count available after two lines of chemotherapy for metastatic breast cancer",
        n: 204,
      },
      {
        id: "p657-circe01-itt",
        trial: "circe01",
        description: "CirCe01 randomised population with baseline CTC count at least 5 per 7.5 mL (arm A n = 51, arm B n = 50)",
        n: 101,
        containedIn: "p657-circe01-all",
      },
      {
        id: "p657-circe01-l3-monitored",
        trial: "circe01",
        description: "CirCe01 arm A patients who underwent week-2 third-line CTC monitoring",
        n: 43,
        containedIn: "p657-circe01-itt",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-her2": {
    cohorts: [
      {
        id: "p657-sophia-resp",
        trial: "nct02492711",
        description: "SOPHIA response-evaluable patients with baseline measurable HER2-positive advanced breast cancer",
        n: 524,
        containedIn: "p559-sophia-itt",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "hcc-treatment": {
    cohorts: [
      {
        id: "p657-reach-itt",
        trial: "reach",
        description: "REACH intention-to-treat population with Child-Pugh A advanced hepatocellular carcinoma after sorafenib (all AFP levels)",
        n: 565,
      },
      {
        id: "p657-reach-pooled-afp400",
        trial: "reach-2",
        description: "REACH and REACH-2 pooled population with baseline AFP at least 400 ng/mL analysed for AFP response",
        n: 542,
      },
      {
        id: "p657-reach-afp-resp",
        trial: "reach-2",
        description: "REACH and REACH-2 pooled patients with baseline AFP at least 400 ng/mL who had an on-treatment AFP response",
        n: 133,
        containedIn: "p657-reach-pooled-afp400",
      },
      {
        id: "p657-reach-afp-nonresp",
        trial: "reach-2",
        description: "REACH and REACH-2 pooled patients with baseline AFP at least 400 ng/mL without an on-treatment AFP response",
        n: 409,
        containedIn: "p657-reach-pooled-afp400",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "all-treatment": {
    cohorts: [],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const POST_RAND_IDS = new Set([
  "33473163-l3-ctc-os-median",
  "33531690-afp-resp-os-hr",
  "33531690-afp-resp-os-median",
  "33531690-afp-resp-pfs-hr",
  "33531690-afp-nonresp-os-hr",
  "33531690-afp-resp-arm-os-hr",
  "33531690-afp-nonresp-pfs-hr",
]);

const SUBGROUP_IDS = new Set([
  "33531690-reach-afp-low-os-hr",
  "33531690-reach-afp-high-os-hr",
  "33531690-pooled-afp400-1000-os-hr",
  "33531690-pooled-afp1000-os-hr",
  "33531690-ttp-radio-hr",
]);

export const pool657 = definePool({
  pool: 657,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    ...DEFAULT_RULES,
    kind: (r) =>
      r.endpointType === "safety"
        ? "safety"
        : r.groupBasis === "measured-characteristic" ||
            r.groupBasis === "observed-outcome" ||
            SUBGROUP_IDS.has(r.id) ||
            descriptiveAnalysis(r)
          ? "rate"
          : "effect",
    inference: (r) => {
      if (POST_RAND_IDS.has(r.id)) {
        return r.kind === "median-time-to-event" ? "observational-rate" : "observational-comparison";
      }
      if (r.groupBasis === "measured-characteristic") {
        return "prognostic-association";
      }
      if (SUBGROUP_IDS.has(r.id)) {
        return "randomized-subgroup";
      }
      return "randomized-comparison";
    },
  },
  readings: [
    // --- 33473163: CirCe01 ---
    [
      "33473163-os-hr",
      "circeRct",
      "overall-survival",
      "circePrimary",
      "In CirCe01, among 101 randomised patients with metastatic breast cancer and elevated baseline CTC, overall survival did not differ between CTC-based monitoring and standard monitoring (HR 0.95, 95% CI 0.6 to 1.4; P = 0.8; 100 events at 62 months median follow-up).",
    ],
    [
      "33473163-os-median",
      "circeRct",
      "overall-survival",
      "circePrimary",
      "In CirCe01, median overall survival was 8.9 months (95% CI 5.5 to 15.8) in 51 patients assigned CTC-based monitoring versus 11.4 months (95% CI 8.8 to 16.0) in 50 patients assigned standard monitoring.",
    ],
    [
      "33473163-pfs-hr",
      "circeRct",
      "progression-free-survival",
      "circeSecondary",
      "In CirCe01, progression-free survival did not differ between CTC-based monitoring and standard monitoring in 101 randomised metastatic breast cancer patients (HR 0.9, 95% CI 0.6 to 1.3; P = 0.6; 100 events).",
    ],
    [
      "33473163-pfs-median",
      "circeRct",
      "progression-free-survival",
      "circeSecondary",
      "In CirCe01, median progression-free survival was 4.1 months (95% CI 3.3 to 5.5) in 51 patients assigned CTC-based monitoring versus 3.6 months (95% CI 2.8 to 5.0) in 50 patients assigned standard monitoring.",
    ],
    [
      "33473163-ctc-os-hr",
      "circeProg",
      "overall-survival",
      "circeProg",
      "In CirCe01, baseline CTC of 5 or more per 7.5 mL was associated with shorter overall survival than fewer than 5 per 7.5 mL across 204 metastatic breast cancer patients (HR 2.3, 95% CI 1.7 to 3.0; P < 0.001; median 10.2 vs 19.4 months).",
    ],
    [
      "33473163-ctc-pfs-hr",
      "circeProg",
      "progression-free-survival",
      "circeProg",
      "In CirCe01, baseline CTC of 5 or more per 7.5 mL was associated with shorter progression-free survival than fewer than 5 per 7.5 mL across 204 metastatic breast cancer patients (HR 3.1, 95% CI 2.3 to 4.1; P < 0.001; median 3.6 vs 12.2 months).",
    ],
    [
      "33473163-er-pfs-hr",
      "circeRandProg",
      "progression-free-survival",
      "circeRandProg",
      "In CirCe01, ER-positive HER2-negative status was associated with longer progression-free survival among 101 randomised metastatic breast cancer patients (HR 0.45, 95% CI 0.24 to 0.86; P = 0.03).",
    ],
    [
      "33473163-mets-os-hr",
      "circeRandProg",
      "overall-survival",
      "circeRandProg",
      "In CirCe01, having three or more metastatic sites at inclusion was associated with shorter overall survival among 101 randomised metastatic breast cancer patients (HR 1.57, 95% CI 1.04 to 2.4; P = 0.03).",
    ],
    [
      "33473163-l3-ctc-os-median",
      "circeRandProg",
      "overall-survival",
      "circePostHoc",
      "In CirCe01 arm A patients with week-2 third-line CTC monitoring (43 patients), post hoc median overall survival was 16.3 months (95% CI 13.6 to 31.9) in 25 CTC responders, 6.0 months in 13 non-responders who switched chemotherapy, and 3.7 months in 5 non-responders who continued.",
    ],

    // --- 33480963: SOPHIA ---
    [
      "33480963-pfs-cba-hr",
      "sophia",
      "progression-free-survival",
      "sophiaPfsPrimary",
      "In SOPHIA, margetuximab plus chemotherapy prolonged centrally assessed progression-free survival versus trastuzumab plus chemotherapy in 536 patients with pretreated HER2-positive advanced breast cancer (HR 0.76, 95% CI 0.59 to 0.98; P = 0.03; 265 events).",
    ],
    [
      "33480963-pfs-cba-median",
      "sophia",
      "progression-free-survival",
      "sophiaPfsPrimary",
      "In SOPHIA, median centrally assessed progression-free survival was 5.8 months (95% CI 5.5 to 7.0) in 266 patients assigned margetuximab plus chemotherapy versus 4.9 months (95% CI 4.2 to 5.6) in 270 patients assigned trastuzumab plus chemotherapy.",
    ],
    [
      "33480963-pfs-inv-2019-hr",
      "sophia",
      "progression-free-survival",
      "sophiaSecondary",
      "In SOPHIA, updated investigator-assessed progression-free survival across 536 patients with pretreated HER2-positive advanced breast cancer showed HR 0.71 (95% CI 0.58 to 0.86; P < 0.001; 430 events) for margetuximab plus chemotherapy versus trastuzumab plus chemotherapy.",
    ],
    [
      "33480963-pfs-inv-2019-median",
      "sophia",
      "progression-free-survival",
      "sophiaSecondary",
      "In SOPHIA, updated median investigator-assessed progression-free survival was 5.7 months in 266 patients assigned margetuximab plus chemotherapy versus 4.4 months in 270 patients assigned trastuzumab plus chemotherapy (430 events).",
    ],
    [
      "33480963-orr-cba-2018",
      "sophia",
      "objective-response",
      "sophiaSecondary",
      "In SOPHIA, centrally assessed objective response rate among 524 response-evaluable patients with pretreated HER2-positive advanced breast cancer was 22% with margetuximab plus chemotherapy versus 16% with trastuzumab plus chemotherapy (P = 0.06).",
    ],
    [
      "33480963-orr-inv-2019",
      "sophia",
      "objective-response",
      "sophiaSecondary",
      "In SOPHIA, updated investigator-assessed objective response rate among 524 response-evaluable patients with pretreated HER2-positive advanced breast cancer was 25% with margetuximab plus chemotherapy versus 14% with trastuzumab plus chemotherapy (P < 0.001).",
    ],
    [
      "33480963-ae-discontinuation",
      "sophia",
      "treatment-discontinuation",
      "sophiaSafety",
      "In SOPHIA, discontinuations owing to adverse events occurred in 8 of 266 patients (3.0%) in the margetuximab plus chemotherapy group versus 7 of 270 patients (2.6%) in the trastuzumab plus chemotherapy group.",
    ],
    [
      "33480963-ae-fatal",
      "sophia",
      "adverse-event",
      "sophiaSafety",
      "In SOPHIA, adverse events leading to death occurred in 3 of 264 patients (1.1%) receiving margetuximab plus chemotherapy versus 2 of 266 patients (0.8%) receiving trastuzumab plus chemotherapy, with none considered treatment-related.",
    ],
    [
      "33480963-ae-irr-all",
      "sophia",
      "adverse-event",
      "sophiaSafety",
      "In SOPHIA, all-grade infusion-related reactions occurred in 35 of 264 patients (13.3%) treated with margetuximab plus chemotherapy versus 9 of 266 patients (3.4%) treated with trastuzumab plus chemotherapy.",
    ],
    [
      "33480963-ae-irr-g3",
      "sophia",
      "adverse-event",
      "sophiaSafety",
      "In SOPHIA, grade 3 or higher infusion-related reactions occurred in 4 of 264 patients (1.5%) treated with margetuximab plus chemotherapy versus 0 of 266 patients treated with trastuzumab plus chemotherapy.",
    ],
    [
      "33480963-ae-lv-g3",
      "sophia",
      "adverse-event",
      "sophiaSafety",
      "In SOPHIA, grade 3 left ventricular dysfunction adverse events occurred in 3 of 264 patients (1.1%) treated with margetuximab plus chemotherapy versus 1 of 266 patients (0.4%) treated with trastuzumab plus chemotherapy.",
    ],
    [
      "33480963-ae-neutropenia-g3",
      "sophia",
      "adverse-event",
      "sophiaSafety",
      "In SOPHIA, grade 3 or higher neutropenia occurred in 52 of 264 patients (19.7%) treated with margetuximab plus chemotherapy versus 33 of 266 patients (12.4%) treated with trastuzumab plus chemotherapy.",
    ],
    [
      "33480963-ae-febrile-neutropenia-g3",
      "sophia",
      "adverse-event",
      "sophiaSafety",
      "In SOPHIA, grade 3 or higher febrile neutropenia occurred in 8 of 264 patients (3.0%) treated with margetuximab plus chemotherapy versus 13 of 266 patients (4.9%) treated with trastuzumab plus chemotherapy.",
    ],

    // --- 33531690: REACH / REACH-2 AFP ---
    [
      "33531690-reach-afp-os-prog",
      "reachProg",
      "overall-survival",
      "reachProg",
      "In REACH (565 patients with advanced hepatocellular carcinoma after sorafenib), baseline AFP of 400 ng/mL or higher was prognostic for shorter overall survival in multivariate analysis (HR 1.82, 95% CI 1.48 to 2.22; P < 0.0001).",
    ],
    [
      "33531690-reach-afp-low-os-hr",
      "reachRamu",
      "overall-survival",
      "reachSubgroup",
      "In REACH patients with advanced hepatocellular carcinoma and baseline AFP below 400 ng/mL, overall survival with ramucirumab versus placebo had HR 1.06 (95% CI 0.82 to 1.38; P = 0.664).",
    ],
    [
      "33531690-reach-afp-high-os-hr",
      "reachRamu",
      "overall-survival",
      "reachSubgroup",
      "In REACH patients with advanced hepatocellular carcinoma and baseline AFP of 400 ng/mL or higher, overall survival with ramucirumab versus placebo had unstratified HR 0.65 (95% CI 0.50 to 0.85; P = 0.002; interaction P = 0.008).",
    ],
    [
      "33531690-pooled-afp400-1000-os-hr",
      "reachRamu",
      "overall-survival",
      "reachSubgroup",
      "In pooled REACH and REACH-2 patients with advanced hepatocellular carcinoma and baseline AFP 400 to 1000 ng/mL, overall survival with ramucirumab versus placebo had HR 0.690 (95% CI 0.443 to 1.077; P = 0.1003; median 11.1 vs 7.6 months).",
    ],
    [
      "33531690-pooled-afp1000-os-hr",
      "reachRamu",
      "overall-survival",
      "reachSubgroup",
      "In pooled REACH and REACH-2 patients with advanced hepatocellular carcinoma and baseline AFP above 1000 ng/mL, overall survival with ramucirumab versus placebo had HR 0.672 (95% CI 0.540 to 0.835; P = 0.0003; median 7.7 vs 4.6 months).",
    ],
    [
      "33531690-afp-resp-os-hr",
      "reachProg",
      "overall-survival",
      "reachPostRand",
      "In pooled REACH and REACH-2 patients with elevated baseline AFP, an on-treatment AFP response (133 patients) versus no AFP response (409 patients) was associated with overall survival HR 0.451 (95% CI 0.354 to 0.574; P < 0.0001; median 13.6 vs 5.6 months).",
    ],
    [
      "33531690-afp-resp-os-median",
      "reachProg",
      "overall-survival",
      "reachPostRand",
      "In pooled REACH and REACH-2 patients with elevated baseline AFP, median overall survival was 13.6 months in 133 patients with an on-treatment AFP response versus 5.6 months in 409 patients without an AFP response.",
    ],
    [
      "33531690-afp-resp-pfs-hr",
      "reachProg",
      "progression-free-survival",
      "reachPostRand",
      "In pooled REACH and REACH-2 patients with elevated baseline AFP, an on-treatment AFP response (133 patients) versus no AFP response (409 patients) was associated with progression-free survival HR 0.372 (95% CI 0.294 to 0.471; P < 0.0001; median 4.2 vs 1.7 months).",
    ],
    [
      "33531690-afp-nonresp-os-hr",
      "reachRamu",
      "overall-survival",
      "reachPostRand",
      "Among 409 pooled REACH and REACH-2 patients without an on-treatment AFP response, overall survival with ramucirumab versus placebo had HR 0.804 (95% CI 0.650 to 0.994; P = 0.0436; median 6.7 vs 4.8 months).",
    ],
    [
      "33531690-afp-resp-arm-os-hr",
      "reachRamu",
      "overall-survival",
      "reachPostRand",
      "Among 133 pooled REACH and REACH-2 patients with an on-treatment AFP response, overall survival with ramucirumab versus placebo had HR 0.963 (95% CI 0.523 to 1.772; P = 0.905; median 13.6 vs 12.1 months).",
    ],
    [
      "33531690-afp-nonresp-pfs-hr",
      "reachRamu",
      "progression-free-survival",
      "reachPostRand",
      "Among 409 pooled REACH and REACH-2 patients without an on-treatment AFP response, progression-free survival with ramucirumab versus placebo had HR 0.661 (95% CI 0.535 to 0.818; P = 0.0001; median 2.3 vs 1.5 months).",
    ],
    [
      "33531690-ttp-radio-hr",
      "reachRamu",
      "clinical-progression",
      "reachTtp",
      "In pooled REACH and REACH-2 patients with advanced hepatocellular carcinoma and baseline AFP of 400 ng/mL or higher, median time to radiographic progression was 2.8 months with ramucirumab versus 1.5 months with placebo (HR 0.549; P < 0.0001).",
    ],

    // --- 33542479: TOWER biomarkers ---
    [
      "33542479-os-blasts-hr",
      "towerBoth",
      "overall-survival",
      "towerBio",
      "In TOWER (405 adults with relapsed or refractory Ph-negative B-cell ALL), morphologically determined baseline bone marrow blast percentage showed no clear association with overall survival in multivariate Cox regression (HR 1.04, 95% CI 0.98 to 1.09).",
    ],
    [
      "33542479-os-cd19-blina-hr",
      "towerBlina",
      "overall-survival",
      "towerBio",
      "In the TOWER blinatumomab group (271 adults with relapsed or refractory Ph-negative B-cell ALL), higher baseline CD45+ CD3- CD19+ B-cell percentage was associated with shorter overall survival (HR 1.19, 95% CI 1.09 to 1.29).",
    ],
    [
      "33542479-os-cd19-chemo-hr",
      "towerChemo",
      "overall-survival",
      "towerBio",
      "In the TOWER chemotherapy group (134 adults with relapsed or refractory Ph-negative B-cell ALL), baseline CD45+ CD3- CD19+ B-cell percentage showed no clear association with overall survival (HR 1.03, 95% CI 0.93 to 1.15).",
    ],
    [
      "33542479-os-platelets-hr",
      "towerBoth",
      "overall-survival",
      "towerBio",
      "In TOWER (405 adults with relapsed or refractory Ph-negative B-cell ALL), higher baseline platelet count was prognostic for longer overall survival across treatment groups (HR 0.43, 95% CI 0.29 to 0.65).",
    ],
    [
      "33542479-os-granulocytes-hr",
      "towerBoth",
      "overall-survival",
      "towerBio",
      "In TOWER (405 adults with relapsed or refractory Ph-negative B-cell ALL), higher baseline granulocytes were prognostic for longer overall survival across treatment groups (HR 0.75, 95% CI 0.57 to 0.99).",
    ],
    [
      "33542479-efs-cd3-blina-hr",
      "towerBlina",
      "event-free-survival",
      "towerBio",
      "In the TOWER blinatumomab group (271 adults with relapsed or refractory Ph-negative B-cell ALL), higher baseline CD3+ T-cell percentage had event-free survival HR 0.93 (95% CI 0.88 to 0.98).",
    ],
    [
      "33542479-efs-cd3-chemo-hr",
      "towerChemo",
      "event-free-survival",
      "towerBio",
      "In the TOWER chemotherapy group (134 adults with relapsed or refractory Ph-negative B-cell ALL), baseline CD3+ T-cell percentage showed no clear association with event-free survival (HR 0.99, 95% CI 0.93 to 1.05).",
    ],
    [
      "33542479-cr-blasts-or",
      "towerBoth",
      "complete-response",
      "towerBio",
      "In TOWER adults with relapsed or refractory Ph-negative B-cell ALL, lower baseline bone marrow blast percentage was prognostic for hematologic remission in multivariate regression (OR 0.87, 95% CI 0.80 to 0.95).",
    ],
    [
      "33542479-cr-cd8-blina-or",
      "towerBlina",
      "complete-response",
      "towerBio",
      "In the TOWER blinatumomab group, higher baseline CD45+ CD3+ CD8+ T-cell percentage was associated with hematologic remission (OR 1.44, 95% CI 1.22 to 1.70).",
    ],
    [
      "33542479-cr-cd8-chemo-or",
      "towerChemo",
      "complete-response",
      "towerBio",
      "In the TOWER chemotherapy group, baseline CD45+ CD3+ CD8+ T-cell percentage showed no clear association with hematologic remission (OR 1.06, 95% CI 0.82 to 1.38).",
    ],
    [
      "33542479-mrd-cd3-or",
      "towerBoth",
      "mrd-negativity",
      "towerBio",
      "In TOWER adults with relapsed or refractory Ph-negative B-cell ALL, higher baseline blood CD3+ T-cell percentage was prognostic for minimal residual disease response in multivariate regression (OR 1.25, 95% CI 1.13 to 1.38).",
    ],
    [
      "33542479-ae-neuro-blasts-blina-or",
      "towerBlina",
      "adverse-event",
      "towerAeBio",
      "In the TOWER blinatumomab group, baseline bone marrow blast percentage showed no association with grade 3 or higher neurologic events (OR 1.00, 95% CI 0.99 to 1.02).",
    ],
    [
      "33542479-ae-crs-blasts-blina-or",
      "towerBlina",
      "adverse-event",
      "towerAeBio",
      "In the TOWER blinatumomab group, baseline bone marrow blast percentage showed no clear association with grade 3 or higher cytokine release syndrome (OR 1.02, 95% CI 1.00 to 1.05).",
    ],
  ],
});
