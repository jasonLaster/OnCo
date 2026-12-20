import batch from "../paper-results-fulltext-pool576-immunotherapy-2026-12-19.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const additions = {
  "metastatic-colorectal": {
    "cohorts": [
      {
        "id": "p576-crc",
        "trial": "parikh-mss-radiation",
        "n": 40,
        "description": "Intention to treat in previously treated metastatic microsatellite-stable colorectal cancer"
      },
      {
        "id": "p576-crc-rt",
        "trial": "parikh-mss-radiation",
        "n": 27,
        "description": "Radiation recipients in previously treated metastatic microsatellite-stable colorectal cancer",
        "containedIn": "p576-crc"
      },
      {
        "id": "p576-nk",
        "trial": "wang-nkg2d",
        "n": 6,
        "description": "Both expansion cohorts in heavily pretreated metastatic colorectal cancer"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "pancreatic-first": {
    "cohorts": [
      {
        "id": "p576-pdac",
        "trial": "parikh-mss-radiation",
        "n": 25,
        "description": "Intention to treat in previously treated metastatic microsatellite-stable pancreatic ductal adenocarcinoma"
      },
      {
        "id": "p576-pdac-rt",
        "trial": "parikh-mss-radiation",
        "n": 17,
        "description": "Radiation recipients in previously treated metastatic microsatellite-stable pancreatic ductal adenocarcinoma",
        "containedIn": "p576-pdac"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "biliary-tract-treatment": {
    "cohorts": [
      {
        "id": "p576-icc",
        "trial": "castle-01",
        "n": 28,
        "description": "All treated in advanced intrahepatic cholangiocarcinoma after chemotherapy"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "melanoma-io": {
    "cohorts": [
      {
        "id": "p576-procedure",
        "trial": "mooradian-cryo",
        "n": 18,
        "description": "Procedure safety in metastatic melanoma progressing on checkpoint inhibition"
      },
      {
        "id": "p576-mel",
        "trial": "mooradian-cryo",
        "n": 17,
        "description": "Post-ablation immunotherapy in metastatic melanoma progressing on checkpoint inhibition",
        "containedIn": "p576-procedure"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  }
} as const satisfies SliceAdditions;
const designs = {
  "crc": {
    "slice": "metastatic-colorectal",
    "population": {
      "cancer": "colorectal",
      "phase": [
        "metastatic-later-line"
      ]
    },
    "intervention": [
      "nivolumab",
      "ipilimumab",
      {
        "kind": "radiotherapy",
        "id": "planned-radiation"
      }
    ],
    "comparator": [],
    "comparatorKind": "none"
  },
  "crc-rt": {
    "slice": "metastatic-colorectal",
    "population": {
      "cancer": "colorectal",
      "phase": [
        "metastatic-later-line"
      ]
    },
    "intervention": [
      "nivolumab",
      "ipilimumab",
      {
        "kind": "radiotherapy",
        "id": "planned-radiation"
      }
    ],
    "comparator": [],
    "comparatorKind": "none"
  },
  "pdac": {
    "slice": "pancreatic-first",
    "population": {
      "cancer": "pancreatic",
      "phase": [
        "metastatic-later-line"
      ]
    },
    "intervention": [
      "nivolumab",
      "ipilimumab",
      {
        "kind": "radiotherapy",
        "id": "planned-radiation"
      }
    ],
    "comparator": [],
    "comparatorKind": "none"
  },
  "pdac-rt": {
    "slice": "pancreatic-first",
    "population": {
      "cancer": "pancreatic",
      "phase": [
        "metastatic-later-line"
      ]
    },
    "intervention": [
      "nivolumab",
      "ipilimumab",
      {
        "kind": "radiotherapy",
        "id": "planned-radiation"
      }
    ],
    "comparator": [],
    "comparatorKind": "none"
  },
  "icc": {
    "slice": "biliary-tract-treatment",
    "population": {
      "cancer": "cholangiocarcinoma"
    },
    "intervention": [
      {
        "kind": "procedure",
        "id": "cryoablation"
      },
      "sintilimab",
      "lenvatinib"
    ],
    "comparator": [],
    "comparatorKind": "none"
  },
  "procedure": {
    "slice": "melanoma-io",
    "population": {
      "cancer": "melanoma",
      "phase": [
        "metastatic-later-line"
      ]
    },
    "intervention": [
      {
        "kind": "procedure",
        "id": "cryoablation"
      },
      {
        "kind": "strategy",
        "id": "continued-checkpoint-inhibition"
      }
    ],
    "comparator": [],
    "comparatorKind": "none"
  },
  "mel": {
    "slice": "melanoma-io",
    "population": {
      "cancer": "melanoma",
      "phase": [
        "metastatic-later-line"
      ]
    },
    "intervention": [
      {
        "kind": "procedure",
        "id": "cryoablation"
      },
      {
        "kind": "strategy",
        "id": "continued-checkpoint-inhibition"
      }
    ],
    "comparator": [],
    "comparatorKind": "none"
  },
  "nk": {
    "slice": "metastatic-colorectal",
    "population": {
      "cancer": "colorectal",
      "phase": [
        "metastatic-later-line"
      ]
    },
    "intervention": [
      {
        "kind": "strategy",
        "id": "nkg2d-car-nk-with-or-without-checkpoint-blockade"
      }
    ],
    "comparator": [],
    "comparatorKind": "none"
  }
} as const satisfies Record<string, PoolDesign>;

// Disease control includes stable disease and has no exact reasoning endpoint.
export const pool576 = definePool({
  pool: 576, results: batch, additions, designs,
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: () => "single-arm",
    uncontrolled: { when: () => true, note: "Without a control group, the study cannot isolate the effect of treatment." },
  },
  readings: [
    ["35122060-crc-orr", "crc", "objective-response",
      "Some patients stopped before radiation. The study assessed response outside the radiation field.",
      "In the study by Parikh and colleagues for previously treated metastatic microsatellite-stable colorectal cancer, among 40 patients treated with nivolumab and ipilimumab with planned radiation, 10% had an objective response (95% CI 3 to 24%)."],
    ["35122060-crc-pfs", "crc", "progression-free-survival",
      "Some patients stopped before radiation. The study assessed response outside the radiation field.",
      "In the study by Parikh and colleagues for previously treated metastatic microsatellite-stable colorectal cancer, among 40 patients treated with nivolumab and ipilimumab with planned radiation, median progression-free survival was 2.4 months."],
    ["35122060-crc-os", "crc", "overall-survival",
      "Some patients stopped before radiation. The study assessed response outside the radiation field.",
      "In the study by Parikh and colleagues for previously treated metastatic microsatellite-stable colorectal cancer, among 40 patients treated with nivolumab and ipilimumab with planned radiation, median overall survival was 7.1 months."],
    ["35122060-crc-ae", "crc", "adverse-event",
      "Some patients stopped before radiation. The study assessed response outside the radiation field.",
      "In the study by Parikh and colleagues for previously treated metastatic microsatellite-stable colorectal cancer, among 40 patients treated with nivolumab and ipilimumab with planned radiation, 70% had grade 3 or higher adverse events related to immunotherapy."],
    ["35122060-crc-stop", "crc", "treatment-discontinuation",
      "Some patients stopped before radiation. The study assessed response outside the radiation field. The table and narrative disagree on how many radiation recipients stopped for toxicity.",
      "In the study by Parikh and colleagues for previously treated metastatic microsatellite-stable colorectal cancer, among 40 patients treated with nivolumab and ipilimumab with planned radiation, 10% stopped because of toxicity."],
    ["35122060-crc-rt-orr", "crc-rt", "objective-response",
      "This analysis selected patients who reached radiation and excluded those who stopped earlier.",
      "In the study by Parikh and colleagues for previously treated metastatic microsatellite-stable colorectal cancer, among 27 patients who received nivolumab, ipilimumab and radiation, 15% had an objective response (95% CI 4 to 34%)."],
    ["35122060-crc-rt-pfs", "crc-rt", "progression-free-survival",
      "This analysis selected patients who reached radiation and excluded those who stopped earlier.",
      "In the study by Parikh and colleagues for previously treated metastatic microsatellite-stable colorectal cancer, among 27 patients who received nivolumab, ipilimumab and radiation, median progression-free survival was 2.5 months."],
    ["35122060-crc-rt-os", "crc-rt", "overall-survival",
      "This analysis selected patients who reached radiation and excluded those who stopped earlier.",
      "In the study by Parikh and colleagues for previously treated metastatic microsatellite-stable colorectal cancer, among 27 patients who received nivolumab, ipilimumab and radiation, median overall survival was 10.9 months."],
    ["35122060-pdac-orr", "pdac", "objective-response",
      "Some patients stopped before radiation. The study assessed response outside the radiation field.",
      "In the study by Parikh and colleagues for previously treated metastatic microsatellite-stable pancreatic ductal adenocarcinoma, among 25 patients treated with nivolumab and ipilimumab with planned radiation, 12% had an objective response (95% CI 3 to 31%)."],
    ["35122060-pdac-pfs", "pdac", "progression-free-survival",
      "Some patients stopped before radiation. The study assessed response outside the radiation field.",
      "In the study by Parikh and colleagues for previously treated metastatic microsatellite-stable pancreatic ductal adenocarcinoma, among 25 patients treated with nivolumab and ipilimumab with planned radiation, median progression-free survival was 2.5 months."],
    ["35122060-pdac-os", "pdac", "overall-survival",
      "Some patients stopped before radiation. The study assessed response outside the radiation field.",
      "In the study by Parikh and colleagues for previously treated metastatic microsatellite-stable pancreatic ductal adenocarcinoma, among 25 patients treated with nivolumab and ipilimumab with planned radiation, median overall survival was 4.2 months."],
    ["35122060-pdac-ae", "pdac", "adverse-event",
      "Some patients stopped before radiation. The study assessed response outside the radiation field.",
      "In the study by Parikh and colleagues for previously treated metastatic microsatellite-stable pancreatic ductal adenocarcinoma, among 25 patients treated with nivolumab and ipilimumab with planned radiation, 56% had grade 3 or higher adverse events related to immunotherapy."],
    ["35122060-pdac-stop", "pdac", "treatment-discontinuation",
      "Some patients stopped before radiation. The study assessed response outside the radiation field. The table and narrative disagree on how many radiation recipients stopped for toxicity.",
      "In the study by Parikh and colleagues for previously treated metastatic microsatellite-stable pancreatic ductal adenocarcinoma, among 25 patients treated with nivolumab and ipilimumab with planned radiation, 4% stopped because of toxicity."],
    ["35122060-pdac-rt-orr", "pdac-rt", "objective-response",
      "This analysis selected patients who reached radiation and excluded those who stopped earlier.",
      "In the study by Parikh and colleagues for previously treated metastatic microsatellite-stable pancreatic ductal adenocarcinoma, among 17 patients who received nivolumab, ipilimumab and radiation, 18% had an objective response (95% CI 4 to 43%)."],
    ["35122060-pdac-rt-pfs", "pdac-rt", "progression-free-survival",
      "This analysis selected patients who reached radiation and excluded those who stopped earlier.",
      "In the study by Parikh and colleagues for previously treated metastatic microsatellite-stable pancreatic ductal adenocarcinoma, among 17 patients who received nivolumab, ipilimumab and radiation, median progression-free survival was 2.7 months."],
    ["35122060-pdac-rt-os", "pdac-rt", "overall-survival",
      "This analysis selected patients who reached radiation and excluded those who stopped earlier.",
      "In the study by Parikh and colleagues for previously treated metastatic microsatellite-stable pancreatic ductal adenocarcinoma, among 17 patients who received nivolumab, ipilimumab and radiation, median overall survival was 6.1 months."],
    ["41176543-icc-orr", "icc", "objective-response",
      "Investigators assessed response outside the frozen area in a small single-centre study.",
      "In CASTLE-01 for advanced intrahepatic cholangiocarcinoma after chemotherapy, among 28 patients treated with cryoablation followed by sintilimab and lenvatinib, 75% had an objective response (95% CI 59 to 91%)."],
    ["41176543-icc-pfs", "icc", "progression-free-survival",
      "Investigators assessed response outside the frozen area in a small single-centre study.",
      "In CASTLE-01 for advanced intrahepatic cholangiocarcinoma after chemotherapy, among 28 patients treated with cryoablation followed by sintilimab and lenvatinib, median progression-free survival was 16.8 months."],
    ["41176543-icc-os", "icc", "overall-survival",
      "Investigators assessed response outside the frozen area in a small single-centre study.",
      "In CASTLE-01 for advanced intrahepatic cholangiocarcinoma after chemotherapy, among 28 patients treated with cryoablation followed by sintilimab and lenvatinib, median overall survival was 25.4 months."],
    ["41176543-icc-any", "icc", "adverse-event",
      "Investigators assessed response outside the frozen area in a small single-centre study.",
      "In CASTLE-01 for advanced intrahepatic cholangiocarcinoma after chemotherapy, among 28 patients treated with cryoablation followed by sintilimab and lenvatinib, 100% had a treatment-related adverse event."],
    ["41176543-icc-g3", "icc", "adverse-event",
      "Investigators assessed response outside the frozen area in a small single-centre study.",
      "In CASTLE-01 for advanced intrahepatic cholangiocarcinoma after chemotherapy, among 28 patients treated with cryoablation followed by sintilimab and lenvatinib, 36% had grade 3 treatment-related adverse events."],
    ["41176543-icc-stop", "icc", "treatment-discontinuation",
      "Investigators assessed response outside the frozen area in a small single-centre study.",
      "In CASTLE-01 for advanced intrahepatic cholangiocarcinoma after chemotherapy, among 28 patients treated with cryoablation followed by sintilimab and lenvatinib, 4% stopped treatment for grade 4 hyperbilirubinaemia."],
    ["41176543-icc-immune", "icc", "adverse-event",
      "Investigators assessed response outside the frozen area in a small single-centre study.",
      "In CASTLE-01 for advanced intrahepatic cholangiocarcinoma after chemotherapy, among 28 patients treated with cryoablation followed by sintilimab and lenvatinib, 14% had grade 3 or 4 immune-mediated adverse events."],
    ["41176543-icc-death", "icc", "adverse-event",
      "Investigators assessed response outside the frozen area in a small single-centre study.",
      "In CASTLE-01 for advanced intrahepatic cholangiocarcinoma after chemotherapy, among 28 patients treated with cryoablation followed by sintilimab and lenvatinib, there were no treatment-related deaths."],
    ["39191779-procedure-labs", "procedure", "adverse-event",
      "This single-centre report covers melanoma only. Response assessment excluded the frozen lesion.",
      "In the study by Mooradian and colleagues for metastatic melanoma progressing on checkpoint inhibition, among 18 patients who underwent cryoablation, two had transient grade 3 laboratory abnormalities after the procedure."],
    ["39191779-mel-orr", "mel", "objective-response",
      "This single-centre report covers melanoma only. Response assessment excluded the frozen lesion.",
      "In the study by Mooradian and colleagues for metastatic melanoma progressing on checkpoint inhibition, among 17 patients treated with cryoablation and continued checkpoint inhibition, 23.5% had an objective response (95% CI 6.81 to 49.9%)."],
    ["39191779-mel-pfs", "mel", "progression-free-survival",
      "This single-centre report covers melanoma only. Response assessment excluded the frozen lesion.",
      "In the study by Mooradian and colleagues for metastatic melanoma progressing on checkpoint inhibition, among 17 patients treated with cryoablation and continued checkpoint inhibition, median progression-free survival was 59 days."],
    ["39191779-mel-os", "mel", "overall-survival",
      "This single-centre report covers melanoma only. Response assessment excluded the frozen lesion.",
      "In the study by Mooradian and colleagues for metastatic melanoma progressing on checkpoint inhibition, among 17 patients treated with cryoablation and continued checkpoint inhibition, median overall survival was 387 days."],
    ["39191779-mel-immune", "mel", "adverse-event",
      "This single-centre report covers melanoma only. The table grades the flare as severe but the text conflicts on attribution.",
      "In the study by Mooradian and colleagues for metastatic melanoma progressing on checkpoint inhibition, among 17 patients treated with cryoablation and continued checkpoint inhibition, one had a flare of pre-existing adrenal insufficiency."],
    ["41117996-nk-all", "nk", "adverse-event",
      "The small expansion pooled two treatment cohorts. The investigators attributed blood count changes to preparatory chemotherapy. Subsequent care varied.",
      "In the study by Wang and colleagues for heavily pretreated metastatic colorectal cancer, among 6 patients treated with CAR-NK cells with or without checkpoint blockade after lymphodepletion, 6 had a grade 3 or 4 treatment-related adverse event."],
    ["41117996-nk-crs", "nk", "adverse-event",
      "The small expansion pooled two treatment cohorts. The investigators attributed blood count changes to preparatory chemotherapy. Subsequent care varied.",
      "In the study by Wang and colleagues for heavily pretreated metastatic colorectal cancer, among 6 patients treated with CAR-NK cells with or without checkpoint blockade after lymphodepletion, 5 had cytokine release syndrome."],
    ["41117996-nk-leuk", "nk", "adverse-event",
      "The small expansion pooled two treatment cohorts. The investigators attributed blood count changes to preparatory chemotherapy. Subsequent care varied.",
      "In the study by Wang and colleagues for heavily pretreated metastatic colorectal cancer, among 6 patients treated with CAR-NK cells with or without checkpoint blockade after lymphodepletion, 4 had grade 3 or 4 leukopenia."],
    ["41117996-nk-lymph", "nk", "adverse-event",
      "The small expansion pooled two treatment cohorts. The investigators attributed blood count changes to preparatory chemotherapy. Subsequent care varied.",
      "In the study by Wang and colleagues for heavily pretreated metastatic colorectal cancer, among 6 patients treated with CAR-NK cells with or without checkpoint blockade after lymphodepletion, 6 had grade 3 or 4 lymphopenia."],
    ["41117996-nk-neut", "nk", "adverse-event",
      "The small expansion pooled two treatment cohorts. The investigators attributed blood count changes to preparatory chemotherapy. Subsequent care varied.",
      "In the study by Wang and colleagues for heavily pretreated metastatic colorectal cancer, among 6 patients treated with CAR-NK cells with or without checkpoint blockade after lymphodepletion, 5 had grade 3 or 4 neutropenia."],
    ["41117996-nk-anaemia", "nk", "adverse-event",
      "The small expansion pooled two treatment cohorts. The investigators attributed blood count changes to preparatory chemotherapy. Subsequent care varied.",
      "In the study by Wang and colleagues for heavily pretreated metastatic colorectal cancer, among 6 patients treated with CAR-NK cells with or without checkpoint blockade after lymphodepletion, 1 had grade 3 or 4 anaemia."],
    ["41117996-nk-stop", "nk", "treatment-discontinuation",
      "The small expansion pooled two treatment cohorts. The investigators attributed blood count changes to preparatory chemotherapy. Subsequent care varied.",
      "In the study by Wang and colleagues for heavily pretreated metastatic colorectal cancer, among 6 patients treated with CAR-NK cells with or without checkpoint blockade after lymphodepletion, none stopped the trial because of treatment-related adverse events."],
    ["41117996-nk-death", "nk", "adverse-event",
      "The small expansion pooled two treatment cohorts. The investigators attributed blood count changes to preparatory chemotherapy. Subsequent care varied.",
      "In the study by Wang and colleagues for heavily pretreated metastatic colorectal cancer, among 6 patients treated with CAR-NK cells with or without checkpoint blockade after lymphodepletion, there were no treatment-related deaths."],
    ["41117996-nk-pfs", "nk", "progression-free-survival",
      "The small expansion pooled two treatment cohorts. The investigators attributed blood count changes to preparatory chemotherapy. Subsequent care varied.",
      "In the study by Wang and colleagues for heavily pretreated metastatic colorectal cancer, among 6 patients treated with CAR-NK cells with or without checkpoint blockade after lymphodepletion, median progression-free survival was 28 days."],
    ["41117996-nk-os", "nk", "overall-survival",
      "The small expansion pooled two treatment cohorts. The investigators attributed blood count changes to preparatory chemotherapy. Subsequent care varied.",
      "In the study by Wang and colleagues for heavily pretreated metastatic colorectal cancer, among 6 patients treated with CAR-NK cells with or without checkpoint blockade after lymphodepletion, median overall survival was 292.5 days."],
  ],
});
