import batch from "../paper-results-fulltext-pool671-trials-2026-12-20.json";
import { definePool, descriptiveAnalysis, DEFAULT_RULES } from "./ingestion-pool";

export const pool671 = definePool({
  pool: 671, results: batch,
  additions: {
  "metastatic-nsclc": {
    "cohorts": [
      {
        "id": "p671-avana-all",
        "description": "AVANA randomised",
        "n": 731,
        "trial": "nct02810457"
      },
      {
        "id": "p671-avana-safety",
        "description": "AVANA treated",
        "n": 728,
        "trial": "nct02810457",
        "containedIn": "p671-avana-all"
      },
      {
        "id": "p671-avana-pp",
        "description": "AVANA per protocol",
        "n": 706,
        "trial": "nct02810457",
        "containedIn": "p671-avana-all"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "metastatic-colorectal": {
    "cohorts": [
      {
        "id": "p671-obelics-all",
        "description": "OBELICS randomised",
        "n": 230,
        "trial": "nct01718873"
      },
      {
        "id": "p671-obelics-safety",
        "description": "OBELICS with treatment information",
        "n": 229,
        "trial": "nct01718873",
        "containedIn": "p671-obelics-all"
      },
      {
        "id": "p671-obelics-wild",
        "description": "OBELICS RAS wild-type",
        "n": 91,
        "trial": "nct01718873",
        "containedIn": "p671-obelics-all"
      },
      {
        "id": "p671-obelics-variant",
        "description": "OBELICS RAS variant",
        "n": 125,
        "trial": "nct01718873",
        "containedIn": "p671-obelics-all"
      },
      {
        "id": "p671-obelics-unknown",
        "description": "OBELICS RAS unknown",
        "n": 14,
        "trial": "nct01718873",
        "containedIn": "p671-obelics-all"
      },
      {
        "id": "p671-obelics-qol",
        "description": "OBELICS with a follow-up questionnaire",
        "n": 163,
        "trial": "nct01718873",
        "containedIn": "p671-obelics-all"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "thyroid-treatment": {
    "cohorts": [
      {
        "id": "p671-lenvatinib-china-all",
        "description": "Study 308 randomised",
        "n": 151,
        "trial": "nct02966093"
      },
      {
        "id": "p671-lenvatinib-china-extension",
        "description": "Study 308 who switched from placebo to lenvatinib",
        "n": 30,
        "trial": "nct02966093",
        "containedIn": "p671-lenvatinib-china-all"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "hcc-treatment": {
    "cohorts": [
      {
        "id": "p671-ak105-203-all",
        "description": "AK105-203 treated",
        "n": 31,
        "trial": "nct04172571"
      },
      {
        "id": "p671-ak105-203-response",
        "description": "AK105-203 with at least two response assessments",
        "n": 29,
        "trial": "nct04172571",
        "containedIn": "p671-ak105-203-all"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  }
},
  designs: {
  "avana": {
    "slice": "metastatic-nsclc",
    "population": {
      "cancer": "nsclc",
      "nsclcHistology": [
        "non-squamous"
      ]
    },
    "intervention": [
      {
        "kind": "strategy",
        "id": "fkb238-paclitaxel-carboplatin"
      }
    ],
    "comparator": [
      {
        "kind": "strategy",
        "id": "originator-bevacizumab-paclitaxel-carboplatin"
      }
    ],
    "comparatorKind": "active"
  },
  "obelics": {
    "slice": "metastatic-colorectal",
    "population": {
      "cancer": "colorectal",
      "clinicalStage": [
        "IV"
      ]
    },
    "intervention": [
      {
        "kind": "strategy",
        "id": "bevacizumab-before-oxaliplatin-regimen"
      }
    ],
    "comparator": [
      {
        "kind": "strategy",
        "id": "bevacizumab-with-oxaliplatin-regimen"
      }
    ],
    "comparatorKind": "active"
  },
  "lenvatinib-china": {
    "slice": "thyroid-treatment",
    "population": {
      "cancer": "thyroid",
      "thyroidHistology": [
        "differentiated"
      ],
      "thyroidDiseaseCourse": ["progressive-or-symptomatic"],
      "raiRefractory": [
        "refractory"
      ]
    },
    "intervention": [
      "lenvatinib"
    ],
    "comparator": [],
    "comparatorKind": "placebo"
  },
  "ak105-203": {
    "slice": "hcc-treatment",
    "population": {
      "cancer": "hcc",
      "hccSetting": [
        "unresectable-first-line"
      ]
    },
    "intervention": [
      {
        "kind": "strategy",
        "id": "penpulimab-plus-anlotinib"
      }
    ],
    "comparator": [],
    "comparatorKind": "none"
  }
},
  rules: {
    kind: (r,c) => r.endpointType === "safety" ? "safety" :
      r.id.startsWith("34327136-") || descriptiveAnalysis(r) ? "rate" : DEFAULT_RULES.kind(r,c),
    inference: (r,c) => r.id.startsWith("34327136-") ? "single-arm" : DEFAULT_RULES.inference(r,c),
    uncontrolled: { when: r => r.id.startsWith("34327136-"), note: "There was no control group." },
  },
  readings: [
    ["34264503-orr-all", "avana", "objective-response", "The trial tested equivalence for tumour response. That result does not establish equivalent survival.", "AVANA compared FKB238 with original bevacizumab, both with carboplatin and paclitaxel, in advanced or recurrent non-squamous lung cancer. Objective response was recorded in 188 of 364 (51.6%) versus 197 of 367 (53.7%)."],
    ["34264503-week-all", "avana", "objective-response", "The trial tested equivalence for tumour response. That result does not establish equivalent survival.", "AVANA compared FKB238 with original bevacizumab, both with carboplatin and paclitaxel, in advanced or recurrent non-squamous lung cancer. Objective response at week 19 was recorded in 174 of 364 (47.8%) versus 187 of 367 (51%)."],
    ["34264503-orr-pp", "avana", "objective-response", "The trial tested equivalence for tumour response. That result does not establish equivalent survival. This analysis included only the per-protocol group.", "AVANA compared FKB238 with original bevacizumab, both with carboplatin and paclitaxel, in advanced or recurrent non-squamous lung cancer. In the per-protocol group, objective response was recorded in 182 of 352 (51.7%) versus 189 of 354 (53.4%)."],
    ["34264503-week-pp", "avana", "objective-response", "The trial tested equivalence for tumour response. That result does not establish equivalent survival. This analysis included only the per-protocol group.", "AVANA compared FKB238 with original bevacizumab, both with carboplatin and paclitaxel, in advanced or recurrent non-squamous lung cancer. In the per-protocol group, objective response at week 19 was recorded in 168 of 352 (47.7%) versus 180 of 354 (50.8%)."],
    ["34264503-orr-rr", "avana", "objective-response", "The trial tested equivalence for tumour response. That result does not establish equivalent survival. The interval includes no effect.", "AVANA compared FKB238 with original bevacizumab, both with carboplatin and paclitaxel, in advanced or recurrent non-squamous lung cancer. The risk ratio for objective response was 0.96 (90% confidence interval 0.86 to 1.08)."],
    ["34264503-week-rr", "avana", "objective-response", "The trial tested equivalence for tumour response. That result does not establish equivalent survival. The interval includes no effect.", "AVANA compared FKB238 with original bevacizumab, both with carboplatin and paclitaxel, in advanced or recurrent non-squamous lung cancer. The risk ratio for objective response at week 19 was 0.94 (90% confidence interval 0.83 to 1.06)."],
    ["34264503-pfs-median", "avana", "progression-free-survival", "The trial tested equivalence for tumour response. That result does not establish equivalent survival.", "AVANA compared FKB238 with original bevacizumab, both with carboplatin and paclitaxel, in advanced or recurrent non-squamous lung cancer. Median progression-free survival was 7.72 months (95% confidence interval 7.46 to 7.98) versus 7.62 months (95% confidence interval 6.9 to 7.82)."],
    ["34264503-pfs-hr", "avana", "progression-free-survival", "The trial tested equivalence for tumour response. That result does not establish equivalent survival. The interval includes no effect.", "AVANA compared FKB238 with original bevacizumab, both with carboplatin and paclitaxel, in advanced or recurrent non-squamous lung cancer. The hazard ratio for progression-free survival was 0.97 (95% confidence interval 0.82 to 1.16)."],
    ["34264503-os-median", "avana", "overall-survival", "The trial tested equivalence for tumour response. That result does not establish equivalent survival.", "AVANA compared FKB238 with original bevacizumab, both with carboplatin and paclitaxel, in advanced or recurrent non-squamous lung cancer. Median overall survival was 14.13 months (95% confidence interval 12.52 to 16.56) versus 16.95 months (95% confidence interval 14.65 to 19.02)."],
    ["34264503-os-hr", "avana", "overall-survival", "The trial tested equivalence for tumour response. That result does not establish equivalent survival. The interval includes no effect.", "AVANA compared FKB238 with original bevacizumab, both with carboplatin and paclitaxel, in advanced or recurrent non-squamous lung cancer. The hazard ratio for overall survival was 1.18 (95% confidence interval 0.96 to 1.45)."],
    ["34264503-any", "avana", "adverse-event", "The trial tested equivalence for tumour response. That result does not establish equivalent survival.", "AVANA compared FKB238 with original bevacizumab, both with carboplatin and paclitaxel, in advanced or recurrent non-squamous lung cancer. Any treatment-emergent adverse event was recorded in 341 of 362 (94.2%) versus 348 of 366 (95.1%)."],
    ["34264503-related", "avana", "adverse-event", "The trial tested equivalence for tumour response. That result does not establish equivalent survival.", "AVANA compared FKB238 with original bevacizumab, both with carboplatin and paclitaxel, in advanced or recurrent non-squamous lung cancer. Any treatment-related adverse event was recorded in 309 of 362 (85.4%) versus 315 of 366 (86.1%)."],
    ["34264503-severe", "avana", "adverse-event", "The trial tested equivalence for tumour response. That result does not establish equivalent survival.", "AVANA compared FKB238 with original bevacizumab, both with carboplatin and paclitaxel, in advanced or recurrent non-squamous lung cancer. A grade 3 or higher adverse event was recorded in 194 of 362 (53.6%) versus 203 of 366 (55.5%)."],
    ["34264503-severe-related", "avana", "adverse-event", "The trial tested equivalence for tumour response. That result does not establish equivalent survival.", "AVANA compared FKB238 with original bevacizumab, both with carboplatin and paclitaxel, in advanced or recurrent non-squamous lung cancer. A grade 3 or higher treatment-related adverse event was recorded in 132 of 362 (36.5%) versus 138 of 366 (37.7%)."],
    ["34264503-stop", "avana", "treatment-discontinuation", "The trial tested equivalence for tumour response. That result does not establish equivalent survival.", "AVANA compared FKB238 with original bevacizumab, both with carboplatin and paclitaxel, in advanced or recurrent non-squamous lung cancer. An adverse event leading to treatment discontinuation was recorded in 55 of 362 (15.2%) versus 58 of 366 (15.8%)."],
    ["34264503-stop-related", "avana", "treatment-discontinuation", "The trial tested equivalence for tumour response. That result does not establish equivalent survival.", "AVANA compared FKB238 with original bevacizumab, both with carboplatin and paclitaxel, in advanced or recurrent non-squamous lung cancer. A treatment-related adverse event leading to discontinuation was recorded in 41 of 362 (11.3%) versus 41 of 366 (11.2%)."],
    ["34264503-serious", "avana", "adverse-event", "The trial tested equivalence for tumour response. That result does not establish equivalent survival.", "AVANA compared FKB238 with original bevacizumab, both with carboplatin and paclitaxel, in advanced or recurrent non-squamous lung cancer. A serious adverse event was recorded in 91 of 362 (25.1%) versus 95 of 366 (26.0%)."],
    ["34264503-serious-related", "avana", "adverse-event", "The trial tested equivalence for tumour response. That result does not establish equivalent survival.", "AVANA compared FKB238 with original bevacizumab, both with carboplatin and paclitaxel, in advanced or recurrent non-squamous lung cancer. A serious treatment-related adverse event was recorded in 51 of 362 (14.1%) versus 54 of 366 (14.8%)."],
    ["34264503-fatal", "avana", "adverse-event", "The trial tested equivalence for tumour response. That result does not establish equivalent survival.", "AVANA compared FKB238 with original bevacizumab, both with carboplatin and paclitaxel, in advanced or recurrent non-squamous lung cancer. A fatal adverse event was recorded in 30 of 362 (8.3%) versus 23 of 366 (6.3%)."],
    ["34264503-fatal-related", "avana", "adverse-event", "The trial tested equivalence for tumour response. That result does not establish equivalent survival.", "AVANA compared FKB238 with original bevacizumab, both with carboplatin and paclitaxel, in advanced or recurrent non-squamous lung cancer. A fatal treatment-related adverse event was recorded in 4 of 362 (1.1%) versus 4 of 366 (1.1%)."],
    ["34264503-stop-ip", "avana", "treatment-discontinuation", "The trial tested equivalence for tumour response. That result does not establish equivalent survival.", "AVANA compared FKB238 with original bevacizumab, both with carboplatin and paclitaxel, in advanced or recurrent non-squamous lung cancer. A drug-related adverse event leading to discontinuation of the study drug was recorded in 14 of 362 (3.9%) versus 18 of 366 (4.9%)."],
    ["34309665-orr", "obelics", "objective-response", "The trial missed its primary response endpoint. Survival and safety analyses were exploratory with no adjustment for multiple comparisons.", "OBELICS compared bevacizumab before versus alongside oxaliplatin-based chemotherapy in metastatic colorectal cancer. Objective response was recorded in 65 of 115 (56.5%) versus 66 of 115 (57.4%)."],
    ["34309665-orr-or", "obelics", "objective-response", "The trial missed its primary response endpoint. Survival and safety analyses were exploratory with no adjustment for multiple comparisons. The interval includes no effect.", "OBELICS compared bevacizumab before versus alongside oxaliplatin-based chemotherapy in metastatic colorectal cancer. The odds ratio for objective response was 0.96 (95% confidence interval 0.55 to 1.68)."],
    ["34309665-pfs-median", "obelics", "progression-free-survival", "The trial missed its primary response endpoint. Survival and safety analyses were exploratory with no adjustment for multiple comparisons.", "OBELICS compared bevacizumab before versus alongside oxaliplatin-based chemotherapy in metastatic colorectal cancer. Median progression-free survival was 11.7 months (95% confidence interval 9.9 to 12.9) versus 10.5 months (95% confidence interval 9.1 to 12.3)."],
    ["34309665-pfs-hr", "obelics", "progression-free-survival", "The trial missed its primary response endpoint. Survival and safety analyses were exploratory with no adjustment for multiple comparisons. The interval includes no effect.", "OBELICS compared bevacizumab before versus alongside oxaliplatin-based chemotherapy in metastatic colorectal cancer. The hazard ratio for progression-free survival was 0.81 (95% confidence interval 0.62 to 1.08)."],
    ["34309665-os-median", "obelics", "overall-survival", "The trial missed its primary response endpoint. Survival and safety analyses were exploratory with no adjustment for multiple comparisons.", "OBELICS compared bevacizumab before versus alongside oxaliplatin-based chemotherapy in metastatic colorectal cancer. Median overall survival was 29.8 months (95% confidence interval 22.5 to 41.1) versus 24.1 months (95% confidence interval 18.6 to 29.8)."],
    ["34309665-os-hr", "obelics", "overall-survival", "The trial missed its primary response endpoint. Survival and safety analyses were exploratory with no adjustment for multiple comparisons.", "OBELICS compared bevacizumab before versus alongside oxaliplatin-based chemotherapy in metastatic colorectal cancer. The hazard ratio for overall survival was 0.73 (95% confidence interval 0.54 to 0.99)."],
    ["34309665-any", "obelics", "adverse-event", "The trial missed its primary response endpoint. Survival and safety analyses were exploratory with no adjustment for multiple comparisons.", "OBELICS compared bevacizumab before versus alongside oxaliplatin-based chemotherapy in metastatic colorectal cancer. Any toxic effect was recorded in 94.7% versus 113 of 115 (98.3%)."],
    ["34309665-severe", "obelics", "adverse-event", "The trial missed its primary response endpoint. Survival and safety analyses were exploratory with no adjustment for multiple comparisons.", "OBELICS compared bevacizumab before versus alongside oxaliplatin-based chemotherapy in metastatic colorectal cancer. A severe toxic effect was recorded in 57% versus 75 of 115 (65.2%)."],
    ["34309665-diarrhoea", "obelics", "adverse-event", "The trial missed its primary response endpoint. Survival and safety analyses were exploratory with no adjustment for multiple comparisons.", "OBELICS compared bevacizumab before versus alongside oxaliplatin-based chemotherapy in metastatic colorectal cancer. Severe diarrhoea was recorded in 5.3% versus 19 of 115 (16.5%)."],
    ["34309665-nausea", "obelics", "adverse-event", "The trial missed its primary response endpoint. Survival and safety analyses were exploratory with no adjustment for multiple comparisons.", "OBELICS compared bevacizumab before versus alongside oxaliplatin-based chemotherapy in metastatic colorectal cancer. Severe nausea was recorded in 1.8% versus 8 of 115 (7%)."],
    ["34326132-pfs-median", "lenvatinib-china", "progression-free-survival", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. Median progression-free survival was 23.9 months (95% confidence interval 12.9 to not estimable) versus 3.7 months (95% confidence interval 1.9 to 5.6)."],
    ["34326132-pfs-hr", "lenvatinib-china", "progression-free-survival", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. The hazard ratio for progression-free survival was 0.16 (95% confidence interval 0.1 to 0.26)."],
    ["34326132-os-hr", "lenvatinib-china", "overall-survival", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison. The interval includes no effect.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. The hazard ratio for overall survival was 0.84 (95% confidence interval 0.39 to 1.83)."],
    ["34326132-pfs-6", "lenvatinib-china", "progression-free-survival", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. Progression-free survival at 6 months was 82.6% (95% confidence interval 73.1 to 89) versus 32.7% (95% confidence interval 19.5 to 46.6)."],
    ["34326132-pfs-12", "lenvatinib-china", "progression-free-survival", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. Progression-free survival at 12 months was 69.6% (95% confidence interval 57.6 to 78.8) versus 8.9% (95% confidence interval 2.4 to 21)."],
    ["34326132-pfs-18", "lenvatinib-china", "progression-free-survival", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. Progression-free survival at 18 months was 54.4% (95% confidence interval 40.4 to 66.4) versus 3% (95% confidence interval 0.2 to 13)."],
    ["34326132-os-12", "lenvatinib-china", "overall-survival", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. Overall survival at 12 months was 86% (95% confidence interval 76.3 to 91.9) versus 81.7% (95% confidence interval 66.4 to 90.5)."],
    ["34326132-os-18", "lenvatinib-china", "overall-survival", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. Overall survival at 18 months was 75.6% (95% confidence interval 63.5 to 84.2) versus 78.3% (95% confidence interval 61.9 to 88.2)."],
    ["34326132-os-24", "lenvatinib-china", "overall-survival", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. Overall survival at 24 months was 75.6% (95% confidence interval 63.5 to 84.2) versus 71.7% (95% confidence interval 50.7 to 85)."],
    ["34326132-orr", "lenvatinib-china", "objective-response", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. Objective response was recorded in 72 of 103 (69.9%) versus 0 of 48 (0%)."],
    ["34326132-any", "lenvatinib-china", "adverse-event", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. Any treatment-emergent adverse event was recorded in 103 of 103 (100.0%) versus 47 of 48 (97.9%)."],
    ["34326132-related", "lenvatinib-china", "adverse-event", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. A treatment-related adverse event was recorded in 103 of 103 (100.0%) versus 34 of 48 (70.8%)."],
    ["34326132-severe", "lenvatinib-china", "adverse-event", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. A grade 3 or higher adverse event was recorded in 90 of 103 (87.4%) versus 22 of 48 (45.8%)."],
    ["34326132-related-severe", "lenvatinib-china", "adverse-event", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. A grade 3 or higher treatment-related adverse event was recorded in 88 of 103 (85.4%) versus 8 of 48 (16.7%)."],
    ["34326132-serious", "lenvatinib-china", "adverse-event", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. A serious adverse event was recorded in 40 of 103 (38.8%) versus 16 of 48 (33.3%)."],
    ["34326132-fatal", "lenvatinib-china", "adverse-event", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. A fatal adverse event was recorded in 10 of 103 (9.7%) versus 3 of 48 (6.3%)."],
    ["34326132-stop", "lenvatinib-china", "treatment-discontinuation", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. An adverse event leading to drug discontinuation was recorded in 9 of 103 (8.7%) versus 3 of 48 (6.3%)."],
    ["34326132-reduce", "lenvatinib-china", "adverse-event", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. An adverse event leading to dose reduction was recorded in 83 of 103 (80.6%) versus 3 of 48 (6.3%)."],
    ["34326132-interrupt", "lenvatinib-china", "adverse-event", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. An adverse event leading to interruption was recorded in 69 of 103 (67.0%) versus 4 of 48 (8.3%)."],
    ["34326132-high-grade-13", "lenvatinib-china", "adverse-event", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. Hypertension of grade 3 or 4 was recorded in 64 of 103 (62.1%) versus 4 of 48 (8.3%)."],
    ["34326132-high-grade-14", "lenvatinib-china", "adverse-event", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. Proteinuria of grade 3 or 4 was recorded in 24 of 103 (23.3%) versus 0 of 48 (0%)."],
    ["34326132-high-grade-15", "lenvatinib-china", "adverse-event", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. Palmar–plantar erythrodysesthesia of grade 3 or 4 was recorded in 10 of 103 (9.7%) versus 0 of 48 (0%)."],
    ["34326132-related-serious", "lenvatinib-china", "adverse-event", "The trial stopped the randomised phase early after the interim analysis. People assigned placebo could later receive lenvatinib, which complicates the overall survival comparison.", "Zheng and colleagues compared lenvatinib with placebo in Chinese patients with radioiodine-refractory differentiated thyroid cancer. A serious treatment-related adverse event was recorded in 23 of 103 (22.3%) versus 6 of 48 (12.5%)."],
    ["34327136-orr", "ak105-203", "objective-response", "This was a small open-label study. Response required at least two follow-up assessments.", "Han and colleagues studied first-line penpulimab plus anlotinib for unresectable liver cancer. Among 29 people assessed for response, 31% had an objective response (95% confidence interval 15.3 to 50.8%)."],
    ["34327136-pfs-median", "ak105-203", "progression-free-survival", "This was a small open-label study.", "Han and colleagues studied first-line penpulimab plus anlotinib for unresectable liver cancer. Median progression-free survival was 8.8 months (95% confidence interval 4 to 12.3)."],
    ["34327136-pfs-12", "ak105-203", "progression-free-survival", "This was a small open-label study.", "Han and colleagues studied first-line penpulimab plus anlotinib for unresectable liver cancer. Progression-free survival at 12 months was 33.7% (95% confidence interval 16.3 to 52.1)."],
    ["34327136-os-6", "ak105-203", "overall-survival", "This was a small open-label study.", "Han and colleagues studied first-line penpulimab plus anlotinib for unresectable liver cancer. Overall survival at 6 months was 93.2% (95% confidence interval 75.5 to 98.3)."],
    ["34327136-os-12", "ak105-203", "overall-survival", "This was a small open-label study.", "Han and colleagues studied first-line penpulimab plus anlotinib for unresectable liver cancer. Overall survival at 12 months was 69% (95% confidence interval 48.9 to 82.5)."],
    ["34327136-any", "ak105-203", "adverse-event", "This was a small open-label study.", "Han and colleagues studied first-line penpulimab plus anlotinib for unresectable liver cancer. Any treatment-emergent adverse event was recorded in 30 of 31 (96.8%)."],
    ["34327136-severe", "ak105-203", "adverse-event", "This was a small open-label study.", "Han and colleagues studied first-line penpulimab plus anlotinib for unresectable liver cancer. A grade 3 or higher adverse event was recorded in 13 of 31 (41.9%)."],
    ["34327136-related", "ak105-203", "adverse-event", "This was a small open-label study.", "Han and colleagues studied first-line penpulimab plus anlotinib for unresectable liver cancer. A treatment-related adverse event was recorded in 28 of 31 (90.3%)."],
    ["34327136-related-severe", "ak105-203", "adverse-event", "This was a small open-label study.", "Han and colleagues studied first-line penpulimab plus anlotinib for unresectable liver cancer. A grade 3 or higher treatment-related adverse event was recorded in 6 of 31 (19.4%)."],
    ["34327136-immune", "ak105-203", "adverse-event", "This was a small open-label study.", "Han and colleagues studied first-line penpulimab plus anlotinib for unresectable liver cancer. An immune-related adverse event was recorded in 13 of 31 (41.9%)."],
    ["34327136-immune-severe", "ak105-203", "adverse-event", "This was a small open-label study.", "Han and colleagues studied first-line penpulimab plus anlotinib for unresectable liver cancer. A grade 3 or higher immune-related adverse event was recorded in 2 of 31 (6.5%)."],
    ["34327136-serious", "ak105-203", "adverse-event", "This was a small open-label study.", "Han and colleagues studied first-line penpulimab plus anlotinib for unresectable liver cancer. A serious adverse event was recorded in 6 of 31 (19.4%)."],
    ["34327136-related-serious", "ak105-203", "adverse-event", "This was a small open-label study.", "Han and colleagues studied first-line penpulimab plus anlotinib for unresectable liver cancer. A serious treatment-related adverse event was recorded in 2 of 31 (6.5%)."],
    ["34327136-stop", "ak105-203", "treatment-discontinuation", "This was a small open-label study.", "Han and colleagues studied first-line penpulimab plus anlotinib for unresectable liver cancer. An adverse event leading to drug discontinuation was recorded in 7 of 31 (22.6%)."],
    ["34327136-fatal", "ak105-203", "adverse-event", "This was a small open-label study.", "Han and colleagues studied first-line penpulimab plus anlotinib for unresectable liver cancer. A fatal adverse event was recorded in 3 of 31 (9.7%)."],
    ["34327136-related-stop", "ak105-203", "treatment-discontinuation", "This was a small open-label study.", "Han and colleagues studied first-line penpulimab plus anlotinib for unresectable liver cancer. A treatment-related adverse event leading to drug discontinuation was recorded in 4 of 31 (12.9%)."],
    ["34327136-related-fatal", "ak105-203", "adverse-event", "This was a small open-label study.", "Han and colleagues studied first-line penpulimab plus anlotinib for unresectable liver cancer. A fatal treatment-related adverse event was recorded in 0 of 31."],
  ],
});
