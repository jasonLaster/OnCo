import batch from "../paper-results-fulltext-pool604.json";
import { definePool, type SliceAdditions } from "./ingestion-pool";

const additions = {
  "breast-surgery": {
    "cohorts": [
      {
        "id": "p604-pop-margins",
        "n": 235,
        "description": "Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery"
      },
      {
        "id": "p604-ispy2-axillary-outcomes",
        "n": 1515,
        "description": "Boughey’s I-SPY2 breast cancer cohort after preoperative chemotherapy",
        "trial": "i-spy-2",
        "containedIn": "ispy2-trial"
      },
      {
        "id": "p604-ispy2-axillary-outcomes-clear",
        "containedIn": "p604-ispy2-axillary-outcomes",
        "n": 1014,
        "description": "without residual nodal disease"
      },
      {
        "id": "p604-ispy2-axillary-outcomes-positive",
        "containedIn": "p604-ispy2-axillary-outcomes",
        "n": 501,
        "description": "with residual nodal disease"
      }
    ],
    "claims": [],
    "bindings": [],
    "defeaters": []
  },
  "tnbc-residual": {
    "cohorts": [
      {
        "id": "p604-perry-chemo-io",
        "n": 283,
        "description": "Perry’s early triple-negative breast cancer cohort given pembrolizumab and chemotherapy before surgery"
      },
      {
        "id": "p604-perry-chemo-io-breast",
        "containedIn": "p604-perry-chemo-io",
        "n": 277,
        "description": "Patients with a breast tumour at presentation"
      },
      {
        "id": "p604-perry-chemo-io-nodes",
        "containedIn": "p604-perry-chemo-io",
        "n": 130,
        "description": "Biopsy-proven nodal involvement at presentation"
      },
      {
        "id": "p604-raghavendra-her2-low",
        "n": 977,
        "description": "Raghavendra’s early triple-negative breast cancer cohort after preoperative therapy"
      },
      {
        "id": "p604-raghavendra-her2-low-pcr",
        "containedIn": "p604-raghavendra-her2-low",
        "n": 316,
        "description": "after a complete response"
      },
      {
        "id": "p604-raghavendra-her2-low-rd",
        "containedIn": "p604-raghavendra-her2-low",
        "n": 661,
        "description": "with residual disease"
      },
      {
        "id": "p604-raghavendra-her2-low-supp0",
        "containedIn": "p604-raghavendra-her2-low",
        "n": 791,
        "description": "anthracycline and taxane treatment"
      },
      {
        "id": "p604-raghavendra-her2-low-supp1",
        "containedIn": "p604-raghavendra-her2-low",
        "n": 780,
        "description": "known germline BRCA status"
      }
    ],
    "claims": [],
    "bindings": [],
    "defeaters": []
  }
} as const satisfies SliceAdditions;

export const pool604 = definePool({
  pool: 604, results: batch, additions,
  designs: {
  "pop-margins": {
    "slice": "breast-surgery",
    "population": {
      "cancer": "breast-cancer"
    },
    "intervention": [
      {
        "kind": "observation",
        "id": "pop-margins"
      }
    ],
    "comparator": [],
    "comparatorKind": "none"
  },
  "ispy2-axillary-outcomes": {
    "slice": "breast-surgery",
    "population": {
      "cancer": "breast-cancer"
    },
    "intervention": [
      {
        "kind": "procedure",
        "id": "sentinel-lymph-node-biopsy"
      }
    ],
    "comparator": [
      {
        "kind": "procedure",
        "id": "axillary-lymph-node-dissection"
      }
    ],
    "comparatorKind": "active"
  },
  "perry-chemo-io": {
    "slice": "tnbc-residual",
    "population": {
      "cancer": "breast-cancer",
      "receptorStatus": [
        "triple-negative"
      ],
      "phase": [
        "neoadjuvant"
      ]
    },
    "intervention": [
      "pembrolizumab",
      {
        "kind": "strategy",
        "id": "chemotherapy"
      }
    ],
    "comparator": [],
    "comparatorKind": "none"
  },
  "raghavendra-her2-low": {
    "slice": "tnbc-residual",
    "population": {
      "cancer": "breast-cancer",
      "receptorStatus": [
        "triple-negative"
      ],
      "phase": [
        "neoadjuvant"
      ]
    },
    "intervention": [
      {
        "kind": "observation",
        "id": "raghavendra-her2-low"
      }
    ],
    "comparator": [],
    "comparatorKind": "none"
  }
},
  limits: {
  "pop-margins": "Margin width also varied with tumour features. The models do not establish a benefit from wider surgery.",
  "ispy2-axillary-outcomes": "Surgeons and patients chose the operation. The groups differed at diagnosis. Follow-up was short and the starting point for these estimates is unclear.",
  "perry-chemo-io": "This single-centre cohort cannot isolate the contribution of immunotherapy.",
  "raghavendra-her2-low": "Local testing and variation in tumour expression could affect classification. The estimates cannot establish equivalence."
},
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.groupBasis === "single-group" ? "observational-rate" :
      r.groupBasis === "received-treatment" ? "observational-comparison" : "prognostic-association",
    uncontrolled: { when: () => true, note: "There was no randomised comparison." },
  },
  readings: [
    ["40389463-model-0-0", "pop-margins", "locoregional-recurrence-free", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the adjusted hazard ratio for locoregional recurrence-free survival was 0.93 (95% CI 0.35 to 2.50) for clear margins versus involved margins."],
    ["40389463-model-0-1", "pop-margins", "overall-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the adjusted hazard ratio for overall survival was 1.29 (95% CI 0.37 to 4.54) for clear margins versus involved margins."],
    ["40389463-model-0-2", "pop-margins", "disease-free-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the adjusted hazard ratio for disease-free survival was 0.99 (95% CI 0.94 to 3.52) for clear margins versus involved margins."],
    ["40389463-model-1-0", "pop-margins", "locoregional-recurrence-free", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the adjusted hazard ratio for locoregional recurrence-free survival was 0.47 (95% CI 0.23 to 0.95) for margins over 1 mm versus margins of 1 mm or less."],
    ["40389463-model-1-1", "pop-margins", "overall-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the adjusted hazard ratio for overall survival was 0.40 (95% CI 0.17 to 0.94) for margins over 1 mm versus margins of 1 mm or less."],
    ["40389463-model-1-2", "pop-margins", "disease-free-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the adjusted hazard ratio for disease-free survival was 0.60 (95% CI 0.31 to 1.14) for margins over 1 mm versus margins of 1 mm or less."],
    ["40389463-model-2-0", "pop-margins", "locoregional-recurrence-free", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the adjusted hazard ratio for locoregional recurrence-free survival was 0.76 (95% CI 0.39 to 1.49) for margins over 2 mm versus margins of 2 mm or less."],
    ["40389463-model-2-1", "pop-margins", "overall-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the adjusted hazard ratio for overall survival was 0.67 (95% CI 0.29 to 1.55) for margins over 2 mm versus margins of 2 mm or less."],
    ["40389463-model-2-2", "pop-margins", "disease-free-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the adjusted hazard ratio for disease-free survival was 0.87 (95% CI 0.48 to 1.60) for margins over 2 mm versus margins of 2 mm or less."],
    ["40389463-model-3-0", "pop-margins", "locoregional-recurrence-free", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the adjusted hazard ratio for locoregional recurrence-free survival was 1.76 (95% CI 0.85 to 3.66) for residual nodal disease versus clear nodes."],
    ["40389463-model-3-1", "pop-margins", "overall-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the adjusted hazard ratio for overall survival was 2.40 (95% CI 0.98 to 5.84) for residual nodal disease versus clear nodes."],
    ["40389463-model-3-2", "pop-margins", "disease-free-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the adjusted hazard ratio for disease-free survival was 1.91 (95% CI 1.00 to 3.66) for residual nodal disease versus clear nodes."],
    ["40389463-model-4-0", "pop-margins", "locoregional-recurrence-free", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the adjusted hazard ratio for locoregional recurrence-free survival was 3.03 (95% CI 1.19 to 7.70) for residual cancer versus complete response."],
    ["40389463-model-4-1", "pop-margins", "overall-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the adjusted hazard ratio for overall survival was 10.53 (95% CI 1.35 to 82.25) for residual cancer versus complete response."],
    ["40389463-model-4-2", "pop-margins", "disease-free-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the adjusted hazard ratio for disease-free survival was 2.06 (95% CI 0.97 to 4.40) for residual cancer versus complete response."],
    ["40389463-overall-0", "pop-margins", "locoregional-recurrence-free", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, five-year locoregional recurrence-free survival was 80.9% (95% CI 75.6 to 86.7)."],
    ["40389463-overall-1", "pop-margins", "overall-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, five-year overall survival was 88.9% (95% CI 84.5 to 93.4)."],
    ["40389463-overall-2", "pop-margins", "disease-free-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, five-year disease-free survival was 75.7% (95% CI 69.8 to 82)."],
    ["40389463-curve-0", "pop-margins", "locoregional-recurrence-free", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the unadjusted comparison of locoregional recurrence-free survival curves for margins over 1 mm versus margins of 1 mm or less gave P = 0.005 in 235 patients."],
    ["40389463-landmark-0", "pop-margins", "locoregional-recurrence-free", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, five-year locoregional recurrence-free survival in 235 patients was 84.0% for margins over 1 mm versus 69.3% for margins of 1 mm or less."],
    ["40389463-curve-3", "pop-margins", "overall-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the unadjusted comparison of overall survival curves for margins over 1 mm versus margins of 1 mm or less gave P = 0.001 in 235 patients."],
    ["40389463-curve-6", "pop-margins", "disease-free-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the unadjusted comparison of disease-free survival curves for margins over 1 mm versus margins of 1 mm or less gave P = 0.028 in 235 patients."],
    ["40389463-landmark-6", "pop-margins", "disease-free-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, five-year disease-free survival in 235 patients was 79.1% for margins over 1 mm versus 62.1% for margins of 1 mm or less."],
    ["40389463-curve-1", "pop-margins", "locoregional-recurrence-free", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the unadjusted comparison of locoregional recurrence-free survival curves for margins over 2 mm versus margins of 2 mm or less gave P = 0.108 in 235 patients."],
    ["40389463-landmark-1", "pop-margins", "locoregional-recurrence-free", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, five-year locoregional recurrence-free survival in 235 patients was 80.3% for margins over 2 mm versus 75.0% for margins of 2 mm or less."],
    ["40389463-curve-4", "pop-margins", "overall-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the unadjusted comparison of overall survival curves for margins over 2 mm versus margins of 2 mm or less gave P = 0.044 in 235 patients."],
    ["40389463-landmark-4", "pop-margins", "overall-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, five-year overall survival in 235 patients was 90.6% for margins over 2 mm versus 84.2% for margins of 2 mm or less."],
    ["40389463-curve-7", "pop-margins", "disease-free-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the unadjusted comparison of disease-free survival curves for margins over 2 mm versus margins of 2 mm or less gave P = 0.241 in 235 patients."],
    ["40389463-landmark-7", "pop-margins", "disease-free-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, five-year disease-free survival in 235 patients was 78.7% for margins over 2 mm versus 67.8% for margins of 2 mm or less."],
    ["40389463-curve-2", "pop-margins", "locoregional-recurrence-free", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the unadjusted comparison of locoregional recurrence-free survival curves for clear margins versus involved margins gave P = 0.584 in 235 patients."],
    ["40389463-landmark-2", "pop-margins", "locoregional-recurrence-free", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, five-year locoregional recurrence-free survival in 235 patients was 81.6% for clear margins versus 71.0% for involved margins."],
    ["40389463-curve-5", "pop-margins", "overall-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the unadjusted comparison of overall survival curves for clear margins versus involved margins gave P = 0.717 in 235 patients."],
    ["40389463-landmark-5", "pop-margins", "overall-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, five-year overall survival in 235 patients was 88.7% for clear margins versus 87.8% for involved margins."],
    ["40389463-curve-8", "pop-margins", "disease-free-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, the unadjusted comparison of disease-free survival curves for clear margins versus involved margins gave P = 0.582 in 235 patients."],
    ["40389463-landmark-8", "pop-margins", "disease-free-survival", "pop-margins", "In Pop’s breast cancer cohort after preoperative treatment and breast-conserving surgery, five-year disease-free survival in 235 patients was 76.7% for clear margins versus 65.3% for involved margins."],
    ["39946078-cox-0-0", "ispy2-axillary-outcomes", "axillary-recurrence", "ispy2-axillary-outcomes", "In Boughey’s I-SPY2 breast cancer cohort after preoperative chemotherapy, the adjusted hazard ratio for axillary recurrence without residual nodal disease was 1.881 (95% CI 0.217 to 16.329) for sentinel node surgery alone versus axillary dissection."],
    ["39946078-rate-0-0", "ispy2-axillary-outcomes", "axillary-recurrence", "ispy2-axillary-outcomes", "In Boughey’s I-SPY2 breast cancer cohort after preoperative chemotherapy, five-year axillary recurrence without residual nodal disease was 2.0% with sentinel node surgery alone (n = 804) versus 0.78% with axillary dissection (n = 210)."],
    ["39946078-cox-0-1", "ispy2-axillary-outcomes", "locoregional-recurrence", "ispy2-axillary-outcomes", "In Boughey’s I-SPY2 breast cancer cohort after preoperative chemotherapy, the adjusted hazard ratio for locoregional recurrence without residual nodal disease was 0.846 (95% CI 0.344 to 2.079) for sentinel node surgery alone versus axillary dissection."],
    ["39946078-rate-0-1", "ispy2-axillary-outcomes", "locoregional-recurrence", "ispy2-axillary-outcomes", "In Boughey’s I-SPY2 breast cancer cohort after preoperative chemotherapy, five-year locoregional recurrence without residual nodal disease was 4.6% with sentinel node surgery alone (n = 804) versus 4.4% with axillary dissection (n = 210)."],
    ["39946078-cox-0-2", "ispy2-axillary-outcomes", "distant-disease-free-survival", "ispy2-axillary-outcomes", "In Boughey’s I-SPY2 breast cancer cohort after preoperative chemotherapy, the adjusted hazard ratio for distant recurrence-free survival without residual nodal disease was 0.539 (95% CI 0.302 to 0.961) for sentinel node surgery alone versus axillary dissection."],
    ["39946078-rate-0-2", "ispy2-axillary-outcomes", "distant-disease-free-survival", "ispy2-axillary-outcomes", "In Boughey’s I-SPY2 breast cancer cohort after preoperative chemotherapy, five-year distant recurrence-free survival without residual nodal disease was 90.8% with sentinel node surgery alone (n = 804) versus 87.9% with axillary dissection (n = 210)."],
    ["39946078-cox-0-3", "ispy2-axillary-outcomes", "event-free-survival", "ispy2-axillary-outcomes", "In Boughey’s I-SPY2 breast cancer cohort after preoperative chemotherapy, the adjusted hazard ratio for event-free survival without residual nodal disease was 0.632 (95% CI 0.371 to 1.078) for sentinel node surgery alone versus axillary dissection."],
    ["39946078-rate-0-3", "ispy2-axillary-outcomes", "event-free-survival", "ispy2-axillary-outcomes", "In Boughey’s I-SPY2 breast cancer cohort after preoperative chemotherapy, five-year event-free survival without residual nodal disease was 88.3% with sentinel node surgery alone (n = 804) versus 86.4% with axillary dissection (n = 210)."],
    ["39946078-cox-1-0", "ispy2-axillary-outcomes", "axillary-recurrence", "ispy2-axillary-outcomes", "In Boughey’s I-SPY2 breast cancer cohort after preoperative chemotherapy, the adjusted hazard ratio for axillary recurrence with residual nodal disease was 1.096 (95% CI 0.340 to 3.533) for sentinel node surgery alone versus axillary dissection."],
    ["39946078-rate-1-0", "ispy2-axillary-outcomes", "axillary-recurrence", "ispy2-axillary-outcomes", "In Boughey’s I-SPY2 breast cancer cohort after preoperative chemotherapy, five-year axillary recurrence with residual nodal disease was 5.2% with sentinel node surgery alone (n = 127) versus 3.6% with axillary dissection (n = 374)."],
    ["39946078-cox-1-1", "ispy2-axillary-outcomes", "locoregional-recurrence", "ispy2-axillary-outcomes", "In Boughey’s I-SPY2 breast cancer cohort after preoperative chemotherapy, the adjusted hazard ratio for locoregional recurrence with residual nodal disease was 0.538 (95% CI 0.240 to 1.205) for sentinel node surgery alone versus axillary dissection."],
    ["39946078-rate-1-1", "ispy2-axillary-outcomes", "locoregional-recurrence", "ispy2-axillary-outcomes", "In Boughey’s I-SPY2 breast cancer cohort after preoperative chemotherapy, five-year locoregional recurrence with residual nodal disease was 7.7% with sentinel node surgery alone (n = 127) versus 14.0% with axillary dissection (n = 374)."],
    ["39946078-cox-1-2", "ispy2-axillary-outcomes", "distant-disease-free-survival", "ispy2-axillary-outcomes", "In Boughey’s I-SPY2 breast cancer cohort after preoperative chemotherapy, the adjusted hazard ratio for distant recurrence-free survival with residual nodal disease was 0.657 (95% CI 0.405 to 1.064) for sentinel node surgery alone versus axillary dissection."],
    ["39946078-rate-1-2", "ispy2-axillary-outcomes", "distant-disease-free-survival", "ispy2-axillary-outcomes", "In Boughey’s I-SPY2 breast cancer cohort after preoperative chemotherapy, five-year distant recurrence-free survival with residual nodal disease was 70.0% with sentinel node surgery alone (n = 127) versus 66.7% with axillary dissection (n = 374)."],
    ["39946078-cox-1-3", "ispy2-axillary-outcomes", "event-free-survival", "ispy2-axillary-outcomes", "In Boughey’s I-SPY2 breast cancer cohort after preoperative chemotherapy, the adjusted hazard ratio for event-free survival with residual nodal disease was 0.649 (95% CI 0.410 to 1.029) for sentinel node surgery alone versus axillary dissection."],
    ["39946078-rate-1-3", "ispy2-axillary-outcomes", "event-free-survival", "ispy2-axillary-outcomes", "In Boughey’s I-SPY2 breast cancer cohort after preoperative chemotherapy, five-year event-free survival with residual nodal disease was 70.4% with sentinel node surgery alone (n = 127) versus 63.2% with axillary dissection (n = 374)."],
    ["40025324-observed-0", "perry-chemo-io", "pathologic-complete-response", "perry-chemo-io", "In Perry’s early triple-negative breast cancer cohort given pembrolizumab and chemotherapy before surgery, the rate of overall pathological complete response was 160 of 283 (57%)."],
    ["40025324-observed-1", "perry-chemo-io", "pathologic-complete-response", "perry-chemo-io", "In Perry’s early triple-negative breast cancer cohort given pembrolizumab and chemotherapy before surgery, the rate of breast pathological complete response was 160 of 277 (58%)."],
    ["40025324-observed-2", "perry-chemo-io", "pathologic-complete-response", "perry-chemo-io", "In Perry’s early triple-negative breast cancer cohort given pembrolizumab and chemotherapy before surgery, the rate of nodal pathological complete response among patients with biopsy-proven nodal disease was 87 of 130 (67%)."],
    ["40025324-observed-3", "perry-chemo-io", "adverse-event", "perry-chemo-io", "In Perry’s early triple-negative breast cancer cohort given pembrolizumab and chemotherapy before surgery, the rate of grade 3 or worse immune-related adverse events was 97 of 283 (34%)."],
    ["40025324-observed-4", "perry-chemo-io", "treatment-discontinuation", "perry-chemo-io", "In Perry’s early triple-negative breast cancer cohort given pembrolizumab and chemotherapy before surgery, the rate of temporary interruption of immunotherapy was 32 of 283 (11%)."],
    ["40025324-observed-5", "perry-chemo-io", "treatment-discontinuation", "perry-chemo-io", "In Perry’s early triple-negative breast cancer cohort given pembrolizumab and chemotherapy before surgery, the rate of early discontinuation of immunotherapy was 31 of 283 (11%)."],
    ["40025324-predictor-3", "perry-chemo-io", "pathologic-complete-response", "perry-chemo-io", "In Perry’s early triple-negative breast cancer cohort given pembrolizumab and chemotherapy before surgery, the adjusted odds ratio for overall pathological complete response was 0.98 (95% CI 0.96 to 1.00) for each additional year of age versus the preceding year of age."],
    ["40025324-predictor-8", "perry-chemo-io", "pathologic-complete-response", "perry-chemo-io", "In Perry’s early triple-negative breast cancer cohort given pembrolizumab and chemotherapy before surgery, the adjusted odds ratio for overall pathological complete response was 0.05 (95% CI 0.00 to 0.25) for lobular histology versus ductal histology."],
    ["40025324-predictor-13", "perry-chemo-io", "pathologic-complete-response", "perry-chemo-io", "In Perry’s early triple-negative breast cancer cohort given pembrolizumab and chemotherapy before surgery, the adjusted odds ratio for overall pathological complete response was 4.53 (95% CI 2.13 to 10.3) for unifocal disease versus multifocal disease."],
    ["40025324-predictor-18", "perry-chemo-io", "pathologic-complete-response", "perry-chemo-io", "In Perry’s early triple-negative breast cancer cohort given pembrolizumab and chemotherapy before surgery, the adjusted odds ratio for overall pathological complete response was 0.81 (95% CI 0.35 to 1.76) for T2 versus Tis/T1."],
    ["40025324-predictor-19", "perry-chemo-io", "pathologic-complete-response", "perry-chemo-io", "In Perry’s early triple-negative breast cancer cohort given pembrolizumab and chemotherapy before surgery, the adjusted odds ratio for overall pathological complete response was 0.33 (95% CI 0.12 to 0.89) for T3/T4 versus Tis/T1."],
    ["40025324-predictor-26", "perry-chemo-io", "pathologic-complete-response", "perry-chemo-io", "In Perry’s early triple-negative breast cancer cohort given pembrolizumab and chemotherapy before surgery, the adjusted odds ratio for breast pathological complete response was 0.09 (95% CI 0.01 to 0.35) for lobular histology versus ductal histology."],
    ["40025324-predictor-31", "perry-chemo-io", "pathologic-complete-response", "perry-chemo-io", "In Perry’s early triple-negative breast cancer cohort given pembrolizumab and chemotherapy before surgery, the adjusted odds ratio for breast pathological complete response was 4.36 (95% CI 2.08 to 9.70) for unifocal disease versus multifocal disease."],
    ["40025324-predictor-36", "perry-chemo-io", "pathologic-complete-response", "perry-chemo-io", "In Perry’s early triple-negative breast cancer cohort given pembrolizumab and chemotherapy before surgery, the adjusted odds ratio for breast pathological complete response was 0.86 (95% CI 0.38 to 1.86) for T2 versus Tis/T1."],
    ["40025324-predictor-37", "perry-chemo-io", "pathologic-complete-response", "perry-chemo-io", "In Perry’s early triple-negative breast cancer cohort given pembrolizumab and chemotherapy before surgery, the adjusted odds ratio for breast pathological complete response was 0.35 (95% CI 0.13 to 0.93) for T3/T4 versus Tis/T1."],
    ["40025324-predictor-44", "perry-chemo-io", "pathologic-complete-response", "perry-chemo-io", "In Perry’s early triple-negative breast cancer cohort given pembrolizumab and chemotherapy before surgery, the adjusted odds ratio for nodal pathological complete response was 0.52 (95% CI 0.22 to 1.19) for Overweight or obese versus normal weight."],
    ["40025324-predictor-49", "perry-chemo-io", "pathologic-complete-response", "perry-chemo-io", "In Perry’s early triple-negative breast cancer cohort given pembrolizumab and chemotherapy before surgery, the adjusted odds ratio for nodal pathological complete response was 3.12 (95% CI 0.85 to 13.0) for Poorly differentiated versus moderately differentiated."],
    ["40025324-predictor-54", "perry-chemo-io", "pathologic-complete-response", "perry-chemo-io", "In Perry’s early triple-negative breast cancer cohort given pembrolizumab and chemotherapy before surgery, the adjusted odds ratio for nodal pathological complete response was 0.56 (95% CI 0.17 to 1.89) for lymphovascular invasion versus absent lymphovascular invasion."],
    ["40025324-predictor-59", "perry-chemo-io", "pathologic-complete-response", "perry-chemo-io", "In Perry’s early triple-negative breast cancer cohort given pembrolizumab and chemotherapy before surgery, the adjusted odds ratio for nodal pathological complete response was 0.77 (95% CI 0.26 to 2.11) for T2 versus Tis/T1."],
    ["40025324-predictor-60", "perry-chemo-io", "pathologic-complete-response", "perry-chemo-io", "In Perry’s early triple-negative breast cancer cohort given pembrolizumab and chemotherapy before surgery, the adjusted odds ratio for nodal pathological complete response was 0.40 (95% CI 0.11 to 1.32) for T3/T4 versus Tis/T1."],
    ["39500139-pcr", "raghavendra-her2-low", "pathologic-complete-response", "raghavendra-her2-low", "In Raghavendra’s early triple-negative breast cancer cohort after preoperative therapy, pathological complete response occurred in 124 of 388 patients with HER2-low disease (32.0%) versus 192 of 589 with HER2 IHC score 0 (32.6%)."],
    ["39500139-pcr-or-0", "raghavendra-her2-low", "pathologic-complete-response", "raghavendra-her2-low", "In Raghavendra’s early triple-negative breast cancer cohort after preoperative therapy, the unadjusted odds ratio for pathological complete response was 0.97 (95% CI 0.74 to 1.28) for HER2-low versus HER2 IHC score 0."],
    ["39500139-pcr-or-1", "raghavendra-her2-low", "pathologic-complete-response", "raghavendra-her2-low", "In Raghavendra’s early triple-negative breast cancer cohort after preoperative therapy, the adjusted odds ratio for pathological complete response was 0.99 (95% CI 0.74 to 1.32) for HER2-low versus HER2 IHC score 0."],
    ["39500139-survival-0-0", "raghavendra-her2-low", "recurrence-free-survival", "raghavendra-her2-low", "In Raghavendra’s early triple-negative breast cancer cohort after preoperative therapy, the adjusted hazard ratio for recurrence-free survival after a complete response was 0.71 (95% CI 0.34 to 1.49) for HER2-low versus HER2 IHC score 0."],
    ["39500139-survival-0-1", "raghavendra-her2-low", "distant-disease-free-survival", "raghavendra-her2-low", "In Raghavendra’s early triple-negative breast cancer cohort after preoperative therapy, the adjusted hazard ratio for distant recurrence-free survival after a complete response was 0.77 (95% CI 0.35 to 1.69) for HER2-low versus HER2 IHC score 0."],
    ["39500139-survival-0-2", "raghavendra-her2-low", "overall-survival", "raghavendra-her2-low", "In Raghavendra’s early triple-negative breast cancer cohort after preoperative therapy, the adjusted hazard ratio for overall survival after a complete response was 0.75 (95% CI 0.32 to 1.78) for HER2-low versus HER2 IHC score 0."],
    ["39500139-survival-1-0", "raghavendra-her2-low", "recurrence-free-survival", "raghavendra-her2-low", "In Raghavendra’s early triple-negative breast cancer cohort after preoperative therapy, the adjusted hazard ratio for recurrence-free survival with residual disease was 1.07 (95% CI 0.85 to 1.35) for HER2-low versus HER2 IHC score 0."],
    ["39500139-survival-1-1", "raghavendra-her2-low", "distant-disease-free-survival", "raghavendra-her2-low", "In Raghavendra’s early triple-negative breast cancer cohort after preoperative therapy, the adjusted hazard ratio for distant recurrence-free survival with residual disease was 1.03 (95% CI 0.81 to 1.32) for HER2-low versus HER2 IHC score 0."],
    ["39500139-survival-1-2", "raghavendra-her2-low", "overall-survival", "raghavendra-her2-low", "In Raghavendra’s early triple-negative breast cancer cohort after preoperative therapy, the adjusted hazard ratio for overall survival with residual disease was 0.86 (95% CI 0.65 to 1.14) for HER2-low versus HER2 IHC score 0."],
    ["39500139-supp-0", "raghavendra-her2-low", "pathologic-complete-response", "raghavendra-her2-low", "In Raghavendra’s early triple-negative breast cancer cohort after preoperative therapy, among patients with anthracycline and taxane treatment, pathological complete response occurred in 100 of 324 (30.9%) with HER2-low versus 164 of 467 (35.1%) with HER2 IHC score 0."],
    ["39500139-supp-1", "raghavendra-her2-low", "pathologic-complete-response", "raghavendra-her2-low", "In Raghavendra’s early triple-negative breast cancer cohort after preoperative therapy, among patients with known germline BRCA status, pathological complete response occurred in 63 of 142 (44.4%) with Germline BRCA mutation versus 192 of 638 (30.1%) with Germline BRCA wild-type."],
  ],
});
