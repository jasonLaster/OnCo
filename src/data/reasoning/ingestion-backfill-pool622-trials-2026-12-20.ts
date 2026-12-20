import batch from "../paper-results-fulltext-pool622-trials-2026-12-20.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

const designs = {
  "high": {
    "slice": "metastatic-nsclc",
    "population": {
      "cancer": "nsclc",
      "pdl1TumourCells": [
        "50-or-more"
      ],
      "performanceStatus": [
        "0-1"
      ]
    },
    "intervention": [
      "niraparib",
      "pembrolizumab"
    ],
    "comparator": [],
    "comparatorKind": "none"
  },
  "intermediate": {
    "slice": "metastatic-nsclc",
    "population": {
      "cancer": "nsclc",
      "pdl1TumourCells": [
        "1-to-49"
      ],
      "performanceStatus": [
        "0-1"
      ]
    },
    "intervention": [
      "niraparib",
      "pembrolizumab"
    ],
    "comparator": [],
    "comparatorKind": "none"
  },
  "albi1": {
    "slice": "hcc-treatment",
    "population": {
      "cancer": "hcc",
      "childPugh": [
        "a"
      ],
      "performanceStatus": [
        "0-1"
      ]
    },
    "intervention": [
      "cabozantinib"
    ],
    "comparator": [],
    "comparatorKind": "placebo"
  },
  "albi2": {
    "slice": "hcc-treatment",
    "population": {
      "cancer": "hcc",
      "childPugh": [
        "a"
      ],
      "performanceStatus": [
        "0-1"
      ]
    },
    "intervention": [
      "cabozantinib"
    ],
    "comparator": [],
    "comparatorKind": "placebo"
  },
  "slc-os": {
    "slice": "dlbcl-treatment",
    "population": {
      "cancer": "dlbcl",
      "dlbclLine": [
        "first-line"
      ]
    },
    "intervention": [
      {
        "kind": "observation",
        "id": "slc-os-positive"
      }
    ],
    "comparator": [
      {
        "kind": "observation",
        "id": "slc-os-reference"
      }
    ],
    "comparatorKind": "observation"
  },
  "cea": {
    "slice": "gastric-gej-treatment",
    "population": {
      "cancer": "gastric",
      "resectability": [
        "resectable"
      ]
    },
    "intervention": [
      {
        "kind": "observation",
        "id": "cea-positive"
      }
    ],
    "comparator": [
      {
        "kind": "observation",
        "id": "cea-reference"
      }
    ],
    "comparatorKind": "observation"
  },
  "ca": {
    "slice": "gastric-gej-treatment",
    "population": {
      "cancer": "gastric",
      "resectability": [
        "resectable"
      ]
    },
    "intervention": [
      {
        "kind": "observation",
        "id": "ca-positive"
      }
    ],
    "comparator": [
      {
        "kind": "observation",
        "id": "ca-reference"
      }
    ],
    "comparatorKind": "observation"
  }
} as const satisfies Record<string, PoolDesign>;

export const pool622 = definePool({
  pool: 622, results: batch, designs,
  limits: {
  "jasper": "Both cohorts received the combination without a control arm. The study cannot isolate the contribution of niraparib.",
  "celestial": "Liver scores were calculated retrospectively. The subgroup estimates cannot establish whether liver function modifies treatment benefit.",
  "petal": "This exploratory model selected factors in a subset with blood samples. Independent confirmation is needed.",
  "critics": "This post hoc analysis excluded patients with missing data. Marker levels were not randomly assigned."
},
  additions: {
  "metastatic-nsclc": {
    "cohorts": [
      {
        "id": "p622-high",
        "description": "JASPER first-line advanced non-small cell lung cancer, PD-L1 tumour score at least 50% (modified intention to treat)",
        "n": 16
      },
      {
        "id": "p622-high-safety",
        "description": "JASPER first-line advanced non-small cell lung cancer, PD-L1 tumour score at least 50% (safety)",
        "n": 17
      },
      {
        "id": "p622-intermediate",
        "description": "JASPER first-line advanced non-small cell lung cancer, PD-L1 tumour score 1% to 49% (modified intention to treat)",
        "n": 20
      },
      {
        "id": "p622-intermediate-safety",
        "description": "JASPER first-line advanced non-small cell lung cancer, PD-L1 tumour score 1% to 49% (safety)",
        "n": 21
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "hcc-treatment": {
    "cohorts": [
      {
        "id": "p622-albi1",
        "description": "CELESTIAL advanced hepatocellular carcinoma after sorafenib, baseline ALBI grade 1",
        "n": 288
      },
      {
        "id": "p622-albi1-safety",
        "description": "CELESTIAL advanced hepatocellular carcinoma after sorafenib, baseline ALBI grade 1 (safety)",
        "n": 288
      },
      {
        "id": "p622-albi2",
        "description": "CELESTIAL advanced hepatocellular carcinoma after sorafenib, baseline ALBI grade 2",
        "n": 415
      },
      {
        "id": "p622-albi2-safety",
        "description": "CELESTIAL advanced hepatocellular carcinoma after sorafenib, baseline ALBI grade 2 (safety)",
        "n": 412
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "dlbcl-treatment": {
    "cohorts": [
      {
        "id": "p622-petal",
        "description": "PETAL newly diagnosed diffuse large B-cell lymphoma with genotyping samples",
        "n": 342
      },
      {
        "id": "p622-petal-volume",
        "description": "PETAL diffuse large B-cell lymphoma with tumour volume data",
        "n": 298
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "gastric-gej-treatment": {
    "cohorts": [
      {
        "id": "p622-critics",
        "description": "CRITICS resectable gastric or junction adenocarcinoma with baseline markers",
        "n": 650
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  }
},
  readings: [
    ["34478166-response-high", "high", "objective-response", "jasper", "In JASPER, among people with advanced non-small cell lung cancer and high PD-L1 expression receiving first-line niraparib plus pembrolizumab, 9 of 16 had a confirmed response."],
    ["34478166-progression-free-survival-high", "high", "progression-free-survival", "jasper", "In JASPER, among people with advanced non-small cell lung cancer and high PD-L1 expression receiving first-line niraparib plus pembrolizumab, median progression-free survival was 8.4 months among 16 patients."],
    ["34478166-overall-survival-high", "high", "overall-survival", "jasper", "In JASPER, among people with advanced non-small cell lung cancer and high PD-L1 expression receiving first-line niraparib plus pembrolizumab, median overall survival was still unreached among 16 patients."],
    ["34478166-severe-high", "high", "adverse-event", "jasper", "In JASPER, among people with advanced non-small cell lung cancer and high PD-L1 expression receiving first-line niraparib plus pembrolizumab, 15 of 17 had a grade 3 or higher adverse event."],
    ["34478166-related-high", "high", "adverse-event", "jasper", "In JASPER, among people with advanced non-small cell lung cancer and high PD-L1 expression receiving first-line niraparib plus pembrolizumab, 11 of 17 had a grade 3 or higher treatment-related adverse event."],
    ["34478166-serious-high", "high", "adverse-event", "jasper", "In JASPER, among people with advanced non-small cell lung cancer and high PD-L1 expression receiving first-line niraparib plus pembrolizumab, 6 of 17 had a serious treatment-related adverse event."],
    ["34478166-stop-n-high", "high", "treatment-discontinuation", "jasper", "In JASPER, among people with advanced non-small cell lung cancer and high PD-L1 expression receiving first-line niraparib plus pembrolizumab, 10 of 17 had an adverse event leading to niraparib discontinuation."],
    ["34478166-stop-p-high", "high", "treatment-discontinuation", "jasper", "In JASPER, among people with advanced non-small cell lung cancer and high PD-L1 expression receiving first-line niraparib plus pembrolizumab, 4 of 17 had an adverse event leading to pembrolizumab discontinuation."],
    ["34478166-response-intermediate", "intermediate", "objective-response", "jasper", "In JASPER, among people with advanced non-small cell lung cancer and intermediate PD-L1 expression receiving first-line niraparib plus pembrolizumab, 4 of 20 had a confirmed response."],
    ["34478166-progression-free-survival-intermediate", "intermediate", "progression-free-survival", "jasper", "In JASPER, among people with advanced non-small cell lung cancer and intermediate PD-L1 expression receiving first-line niraparib plus pembrolizumab, median progression-free survival was 4.2 months among 20 patients."],
    ["34478166-overall-survival-intermediate", "intermediate", "overall-survival", "jasper", "In JASPER, among people with advanced non-small cell lung cancer and intermediate PD-L1 expression receiving first-line niraparib plus pembrolizumab, median overall survival was 7.7 months among 20 patients."],
    ["34478166-severe-intermediate", "intermediate", "adverse-event", "jasper", "In JASPER, among people with advanced non-small cell lung cancer and intermediate PD-L1 expression receiving first-line niraparib plus pembrolizumab, 18 of 21 had a grade 3 or higher adverse event."],
    ["34478166-related-intermediate", "intermediate", "adverse-event", "jasper", "In JASPER, among people with advanced non-small cell lung cancer and intermediate PD-L1 expression receiving first-line niraparib plus pembrolizumab, 13 of 21 had a grade 3 or higher treatment-related adverse event."],
    ["34478166-serious-intermediate", "intermediate", "adverse-event", "jasper", "In JASPER, among people with advanced non-small cell lung cancer and intermediate PD-L1 expression receiving first-line niraparib plus pembrolizumab, 5 of 21 had a serious treatment-related adverse event."],
    ["34478166-stop-n-intermediate", "intermediate", "treatment-discontinuation", "jasper", "In JASPER, among people with advanced non-small cell lung cancer and intermediate PD-L1 expression receiving first-line niraparib plus pembrolizumab, 8 of 21 had an adverse event leading to niraparib discontinuation."],
    ["34478166-stop-p-intermediate", "intermediate", "treatment-discontinuation", "jasper", "In JASPER, among people with advanced non-small cell lung cancer and intermediate PD-L1 expression receiving first-line niraparib plus pembrolizumab, 5 of 21 had an adverse event leading to pembrolizumab discontinuation."],
    ["34621044-albi1-overall-survival", "albi1", "overall-survival", "celestial", "In CELESTIAL, for advanced liver cancer after sorafenib with ALBI grade 1, the overall survival hazard ratio for cabozantinib versus placebo was 0.63 (95% confidence interval 0.46 to 0.86)."],
    ["34621044-albi1-overall-survival-median", "albi1", "overall-survival", "celestial", "In CELESTIAL, for advanced liver cancer after sorafenib with ALBI grade 1, median overall survival was 17.5 months with cabozantinib (186 patients) and 11.4 months with placebo (102 patients)."],
    ["34621044-albi1-progression-free-survival", "albi1", "progression-free-survival", "celestial", "In CELESTIAL, for advanced liver cancer after sorafenib with ALBI grade 1, the progression-free survival hazard ratio for cabozantinib versus placebo was 0.42 (95% confidence interval 0.32 to 0.56)."],
    ["34621044-albi1-progression-free-survival-median", "albi1", "progression-free-survival", "celestial", "In CELESTIAL, for advanced liver cancer after sorafenib with ALBI grade 1, median progression-free survival was 6.5 months with cabozantinib (186 patients) and 1.9 months with placebo (102 patients)."],
    ["34621044-albi1-orr", "albi1", "objective-response", "celestial", "In CELESTIAL, for advanced liver cancer after sorafenib with ALBI grade 1, 4% of 186 patients on cabozantinib and 1% of 102 on placebo had an objective response."],
    ["34621044-albi1-severe", "albi1", "adverse-event", "celestial", "In CELESTIAL, for advanced liver cancer after sorafenib with ALBI grade 1, grade 3 or 4 adverse events occurred in 140 of 186 on cabozantinib and 35 of 102 on placebo."],
    ["34621044-albi1-stop", "albi1", "treatment-discontinuation", "celestial", "In CELESTIAL, for advanced liver cancer after sorafenib with ALBI grade 1, discontinuation due to treatment-related adverse events occurred in 23 of 186 on cabozantinib and 2 of 102 on placebo."],
    ["34621044-albi2-overall-survival", "albi2", "overall-survival", "celestial", "In CELESTIAL, for advanced liver cancer after sorafenib with ALBI grade 2, the overall survival hazard ratio for cabozantinib versus placebo was 0.84 (95% confidence interval 0.66 to 1.06). The interval crosses no effect."],
    ["34621044-albi2-overall-survival-median", "albi2", "overall-survival", "celestial", "In CELESTIAL, for advanced liver cancer after sorafenib with ALBI grade 2, median overall survival was 8 months with cabozantinib (282 patients) and 6.4 months with placebo (133 patients)."],
    ["34621044-albi2-progression-free-survival", "albi2", "progression-free-survival", "celestial", "In CELESTIAL, for advanced liver cancer after sorafenib with ALBI grade 2, the progression-free survival hazard ratio for cabozantinib versus placebo was 0.46 (95% confidence interval 0.37 to 0.58)."],
    ["34621044-albi2-progression-free-survival-median", "albi2", "progression-free-survival", "celestial", "In CELESTIAL, for advanced liver cancer after sorafenib with ALBI grade 2, median progression-free survival was 3.7 months with cabozantinib (282 patients) and 1.9 months with placebo (133 patients)."],
    ["34621044-albi2-orr", "albi2", "objective-response", "celestial", "In CELESTIAL, for advanced liver cancer after sorafenib with ALBI grade 2, 4% of 282 patients on cabozantinib and 0% of 133 on placebo had an objective response."],
    ["34621044-albi2-severe", "albi2", "adverse-event", "celestial", "In CELESTIAL, for advanced liver cancer after sorafenib with ALBI grade 2, grade 3 or 4 adverse events occurred in 176 of 279 on cabozantinib and 50 of 133 on placebo."],
    ["34621044-albi2-stop", "albi2", "treatment-discontinuation", "celestial", "In CELESTIAL, for advanced liver cancer after sorafenib with ALBI grade 2, discontinuation due to treatment-related adverse events occurred in 52 of 279 on cabozantinib and 5 of 133 on placebo."],
    ["34708297-slc-os", "slc-os", "overall-survival", "petal", "In PETAL, for newly diagnosed diffuse large B-cell lymphoma, the adjusted hazard ratio for death comparing SLC2A1 XbaI GT or TT with SLC2A1 XbaI GG was 1.902 (95% confidence interval 1.078 to 3.354)."],
    ["34714423-cea", "cea", "overall-survival", "critics", "In CRITICS, for resectable stomach or junction cancer, the adjusted hazard ratio for death comparing CEA above 6 µg/L with CEA at or below 6 µg/L was 1.43 (95% confidence interval 1.11 to 1.85)."],
    ["34714423-ca", "ca", "overall-survival", "critics", "In CRITICS, for resectable stomach or junction cancer, the adjusted hazard ratio for death comparing CA 19-9 above 37 kU/L with CA 19-9 at or below 37 kU/L was 1.79 (95% confidence interval 1.42 to 2.25)."],
    ["34708297-slc-os-volume", "slc-os", "overall-survival", "petal", "In the PETAL tumour volume subset, for newly diagnosed diffuse large B-cell lymphoma, the adjusted hazard ratio for death comparing SLC2A1 XbaI GT or TT with SLC2A1 XbaI GG was 2.083 (95% confidence interval 1.155 to 3.757)."],
    ["34714423-cea-efs", "cea", "event-free-survival", "critics", "In CRITICS, for resectable stomach or junction cancer, the adjusted hazard ratio for an event or death comparing CEA above 6 µg/L with CEA at or below 6 µg/L was 1.58 (95% confidence interval 1.23 to 2.03)."],
    ["34714423-ca-efs", "ca", "event-free-survival", "critics", "In CRITICS, for resectable stomach or junction cancer, the adjusted hazard ratio for an event or death comparing CA 19-9 above 37 kU/L with CA 19-9 at or below 37 kU/L was 1.79 (95% confidence interval 1.43 to 2.24)."],
  ],
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.groupBasis === "single-group" ? "single-arm"
      : r.groupBasis === "measured-characteristic" ? "prognostic-association"
      : r.endpointType === "safety" ? "rate-description" : "randomized-subgroup",
    uncontrolled: { when: r => r.groupBasis === "single-group", note: "There was no concurrent control." },
  },
});
