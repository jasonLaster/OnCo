import batch from "../paper-results-fulltext-pool614-trials-2026-12-20.json";
import { definePool } from "./ingestion-pool";

export const pool614 = definePool({
  pool: 614, results: batch,
  designs: {
  "c": {
    "slice": "melanoma-io",
    "population": {
      "cancer": "melanoma",
      "clinicalStage": [
        "III",
        "IV"
      ],
      "brafV600": [
        "mutant"
      ]
    },
    "intervention": [
      "encorafenib",
      "binimetinib"
    ],
    "comparator": [
      "encorafenib"
    ],
    "comparatorKind": "active"
  },
  "a": {
    "slice": "nmibc-treatment",
    "population": {
      "cancer": "non-muscle-invasive-bladder-cancer",
      "nmibcRisk": [
        "intermediate"
      ]
    },
    "intervention": [
      "mitomycin",
      {
        "kind": "strategy",
        "id": "ugn-102-optional-turbt"
      }
    ],
    "comparator": [
      {
        "kind": "procedure",
        "id": "turbt"
      }
    ],
    "comparatorKind": "active"
  },
  "b": {
    "slice": "cml-treatment",
    "population": {
      "cancer": "cml-chronic-phase",
      "cmlSetting": [
        "newly-diagnosed"
      ]
    },
    "intervention": [
      "bosutinib"
    ],
    "comparator": [],
    "comparatorKind": "none"
  }
},
  additions: {
  "melanoma-io": {
    "cohorts": [
      {
        "id": "p614-pool",
        "description": "COLUMBUS advanced BRAF V600-mutant melanoma, combination in part 2 versus encorafenib in parts 1 and 2",
        "n": 538,
        "trial": "columbus"
      },
      {
        "id": "p614-poolsafe",
        "description": "COLUMBUS advanced BRAF V600-mutant melanoma, treated safety population with controls from parts 1 and 2",
        "n": 533,
        "containedIn": "p614-pool"
      },
      {
        "id": "p614-part",
        "description": "COLUMBUS advanced BRAF V600-mutant melanoma, combination in part 2 versus encorafenib in part 2",
        "n": 344,
        "containedIn": "p614-pool",
        "trial": "columbus"
      },
      {
        "id": "p614-partsafe",
        "description": "COLUMBUS advanced BRAF V600-mutant melanoma, treated safety population with controls from part 2",
        "n": 341,
        "containedIn": "p614-part"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "nmibc-treatment": {
    "cohorts": [
      {
        "id": "p614-atlas",
        "description": "ATLAS low-grade intermediate-risk non-muscle-invasive bladder cancer",
        "n": 282,
        "trial": "nct04688931"
      },
      {
        "id": "p614-responders",
        "description": "ATLAS low-grade intermediate-risk non-muscle-invasive bladder cancer, three-month complete responders",
        "n": 181,
        "containedIn": "p614-atlas"
      },
      {
        "id": "p614-treated",
        "description": "ATLAS low-grade intermediate-risk non-muscle-invasive bladder cancer, treated patients",
        "n": 270,
        "containedIn": "p614-atlas"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "cml-treatment": {
    "cohorts": [
      {
        "id": "p614-bos0",
        "description": "Garrett pooled BELA, BFORE and B1871048 bosutinib recipients with newly diagnosed chronic-phase chronic myeloid leukaemia",
        "n": 573
      },
      {
        "id": "p614-bos1",
        "description": "Garrett pooled BELA, BFORE and B1871048 bosutinib recipients with newly diagnosed chronic-phase chronic myeloid leukaemia, Philadelphia chromosome positive",
        "n": 554,
        "containedIn": "p614-bos0"
      },
      {
        "id": "p614-bossafe",
        "description": "Garrett pooled BELA, BFORE and B1871048 bosutinib recipients with newly diagnosed chronic-phase chronic myeloid leukaemia with safety and exposure data",
        "n": 574
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  }
},
  limits: {
  "c": "The earlier comparison missed its target, so the results are descriptive. The pooled control includes patients from an earlier part of the trial.",
  "a": "The sponsor stopped enrolment early. The study lacked power for formal testing. The main analysis counted residual low-grade disease as failure only after initial surgery. The gel group had more frequent checks for side effects.",
  "b": "The analysis pooled treated patients across studies. The studies did not randomly assign patients between starting doses."
},
  readings: [
    ["37506329-pool0", "c", "progression-free-survival", "c", "In COLUMBUS for advanced BRAF-mutant melanoma, the hazard ratio for progression-free survival by central review with binimetinib added to encorafenib versus encorafenib alone (parts 1 and 2) was 0.74 (95% CI 0.6 to 0.92)."],
    ["37506329-pool1", "c", "progression-free-survival", "c", "In COLUMBUS for advanced BRAF-mutant melanoma, the hazard ratio for progression-free survival by local review with binimetinib added to encorafenib versus encorafenib alone (parts 1 and 2) was 0.71 (95% CI 0.58 to 0.87)."],
    ["37506329-pool2", "c", "overall-survival", "c", "In COLUMBUS for advanced BRAF-mutant melanoma, the hazard ratio for overall survival with binimetinib added to encorafenib versus encorafenib alone (parts 1 and 2) was 0.9 (95% CI 0.73 to 1.11). The interval crosses no effect."],
    ["37506329-orr", "c", "objective-response", "c", "In COLUMBUS for advanced BRAF-mutant melanoma, central review confirmed responses in 175 of 258 on encorafenib plus binimetinib and 144 of 280 on encorafenib alone across both parts."],
    ["37506329-median0", "c", "progression-free-survival", "c", "In COLUMBUS for advanced BRAF-mutant melanoma, median progression-free survival by central review was 12.9 months (95% CI 10.9 to 14.9) on encorafenib plus binimetinib and 9.2 months (95% CI 7.4 to 11.1) on encorafenib alone across both parts."],
    ["37506329-median1", "c", "progression-free-survival", "c", "In COLUMBUS for advanced BRAF-mutant melanoma, median progression-free survival by local review was 12.9 months (95% CI 10.9 to 14.8) on encorafenib plus binimetinib and 9.1 months (95% CI 7.4 to 11.1) on encorafenib alone across both parts."],
    ["37506329-median2", "c", "overall-survival", "c", "In COLUMBUS for advanced BRAF-mutant melanoma, median overall survival was 27.1 months (95% CI 21.6 to 33.3) on encorafenib plus binimetinib and 22.7 months (95% CI 19.3 to 29.3) on encorafenib alone across both parts."],
    ["37506329-poolae0", "c", "treatment-discontinuation", "c", "In COLUMBUS for advanced BRAF-mutant melanoma, investigators recorded discontinuation due to adverse events in 30 of 257 on encorafenib plus binimetinib and 29 of 276 on encorafenib alone (parts 1 and 2)."],
    ["37506329-poolae1", "c", "adverse-event", "c", "In COLUMBUS for advanced BRAF-mutant melanoma, investigators recorded interruption or modification due to adverse events in 98 of 257 on encorafenib plus binimetinib and 173 of 276 on encorafenib alone (parts 1 and 2)."],
    ["37506329-poolae2", "c", "adverse-event", "c", "In COLUMBUS for advanced BRAF-mutant melanoma, investigators recorded serious adverse events in 96 of 257 on encorafenib plus binimetinib and 100 of 276 on encorafenib alone (parts 1 and 2)."],
    ["37506329-poolae3", "c", "adverse-event", "c", "In COLUMBUS for advanced BRAF-mutant melanoma, investigators recorded drug-related serious adverse events in 25 of 257 on encorafenib plus binimetinib and 47 of 276 on encorafenib alone (parts 1 and 2)."],
    ["37506329-part0", "c", "progression-free-survival", "c", "In COLUMBUS for advanced BRAF-mutant melanoma, the hazard ratio for progression-free survival by central review with binimetinib added to encorafenib versus encorafenib alone (part 2) was 0.6 (95% CI 0.45 to 0.8)."],
    ["37506329-part1", "c", "progression-free-survival", "c", "In COLUMBUS for advanced BRAF-mutant melanoma, the hazard ratio for progression-free survival by local review with binimetinib added to encorafenib versus encorafenib alone (part 2) was 0.6 (95% CI 0.45 to 0.8)."],
    ["37506329-part2", "c", "overall-survival", "c", "In COLUMBUS for advanced BRAF-mutant melanoma, the hazard ratio for overall survival with binimetinib added to encorafenib versus encorafenib alone (part 2) was 0.76 (95% CI 0.57 to 1.02). The interval crosses no effect."],
    ["37506329-partae0", "c", "treatment-discontinuation", "c", "In COLUMBUS for advanced BRAF-mutant melanoma, investigators recorded discontinuation due to adverse events in 30 of 257 on encorafenib plus binimetinib and 7 of 84 on encorafenib alone (part 2)."],
    ["37506329-partae1", "c", "adverse-event", "c", "In COLUMBUS for advanced BRAF-mutant melanoma, investigators recorded interruption or modification due to adverse events in 98 of 257 on encorafenib plus binimetinib and 48 of 84 on encorafenib alone (part 2)."],
    ["37506329-partae2", "c", "adverse-event", "c", "In COLUMBUS for advanced BRAF-mutant melanoma, investigators recorded serious adverse events in 96 of 257 on encorafenib plus binimetinib and 30 of 84 on encorafenib alone (part 2)."],
    ["37506329-partae3", "c", "adverse-event", "c", "In COLUMBUS for advanced BRAF-mutant melanoma, investigators recorded drug-related serious adverse events in 25 of 257 on encorafenib plus binimetinib and 12 of 84 on encorafenib alone (part 2)."],
    ["37548555-dfs", "a", "disease-free-survival", "a", "In ATLAS for low-grade intermediate-risk bladder cancer, estimated disease-free survival at 15 months was 72% among 142 assigned to mitomycin gel with surgery if needed and 50% among 140 assigned to initial surgery."],
    ["37548555-sensitivity", "a", "disease-free-survival", "a", "In ATLAS for low-grade intermediate-risk bladder cancer, the post hoc disease-free survival hazard ratio for mitomycin gel with optional surgery versus initial surgery was 0.59 (95% CI 0.38 to 0.91) after excluding residual low-grade disease as a failure in both arms."],
    ["37548555-cr", "a", "complete-response", "a", "In ATLAS for low-grade intermediate-risk bladder cancer, 92 of 142 assigned to mitomycin gel and 89 of 140 assigned to surgery had a complete response at 3 months."],
    ["37548555-ae3", "a", "adverse-event", "a", "In ATLAS for low-grade intermediate-risk bladder cancer, any treatment-emergent adverse event occurred in 104 of 138 treated with mitomycin gel and 63 of 132 treated with initial surgery."],
    ["37548555-ae4", "a", "treatment-discontinuation", "a", "In ATLAS for low-grade intermediate-risk bladder cancer, treatment discontinuation due to an adverse event occurred in 5 of 138 treated with mitomycin gel."],
    ["37548555-ae5", "a", "adverse-event", "a", "In ATLAS for low-grade intermediate-risk bladder cancer, serious treatment-emergent adverse event occurred in 12 of 138 treated with mitomycin gel and 7 of 132 treated with initial surgery."],
    ["37548555-ae6", "a", "adverse-event", "a", "In ATLAS for low-grade intermediate-risk bladder cancer, treatment-related serious adverse event occurred in 0 of 138 treated with mitomycin gel and 1 of 132 treated with initial surgery."],
    ["37548555-ae8", "a", "adverse-event", "a", "In ATLAS for low-grade intermediate-risk bladder cancer, dysuria occurred in 42 of 138 treated with mitomycin gel and 6 of 132 treated with initial surgery."],
    ["37548555-ae9", "a", "adverse-event", "a", "In ATLAS for low-grade intermediate-risk bladder cancer, micturition urgency occurred in 25 of 138 treated with mitomycin gel and 10 of 132 treated with initial surgery."],
    ["37548555-ae10", "a", "adverse-event", "a", "In ATLAS for low-grade intermediate-risk bladder cancer, nocturia occurred in 25 of 138 treated with mitomycin gel and 9 of 132 treated with initial surgery."],
    ["37548555-ae11", "a", "adverse-event", "a", "In ATLAS for low-grade intermediate-risk bladder cancer, pollakiuria occurred in 22 of 138 treated with mitomycin gel and 8 of 132 treated with initial surgery."],
    ["37548555-ae12", "a", "adverse-event", "a", "In ATLAS for low-grade intermediate-risk bladder cancer, flatulence occurred in 13 of 138 treated with mitomycin gel and 4 of 132 treated with initial surgery."],
    ["37548555-ae13", "a", "adverse-event", "a", "In ATLAS for low-grade intermediate-risk bladder cancer, covid-19 occurred in 11 of 138 treated with mitomycin gel and 8 of 132 treated with initial surgery."],
    ["37548555-ae14", "a", "adverse-event", "a", "In ATLAS for low-grade intermediate-risk bladder cancer, erectile dysfunction occurred in 9 of 138 treated with mitomycin gel and 4 of 132 treated with initial surgery."],
    ["37548555-ae15", "a", "adverse-event", "a", "In ATLAS for low-grade intermediate-risk bladder cancer, hematuria occurred in 9 of 138 treated with mitomycin gel and 6 of 132 treated with initial surgery."],
    ["37548555-ae16", "a", "adverse-event", "a", "In ATLAS for low-grade intermediate-risk bladder cancer, malaise occurred in 8 of 138 treated with mitomycin gel and 2 of 132 treated with initial surgery."],
    ["37553873-ae0g3", "b", "adverse-event", "b", "In Garrett’s pooled study of newly diagnosed chronic-phase chronic myeloid leukaemia, 56 of 574 bosutinib recipients had grade 3 diarrhoea."],
    ["37553873-ae0g4", "b", "adverse-event", "b", "In Garrett’s pooled study of newly diagnosed chronic-phase chronic myeloid leukaemia, 0 of 574 bosutinib recipients had grade 4 diarrhoea."],
    ["37553873-ae1g3", "b", "adverse-event", "b", "In Garrett’s pooled study of newly diagnosed chronic-phase chronic myeloid leukaemia, 11 of 574 bosutinib recipients had grade 3 rash."],
    ["37553873-ae1g4", "b", "adverse-event", "b", "In Garrett’s pooled study of newly diagnosed chronic-phase chronic myeloid leukaemia, 0 of 574 bosutinib recipients had grade 4 rash."],
    ["37553873-ae2g3", "b", "adverse-event", "b", "In Garrett’s pooled study of newly diagnosed chronic-phase chronic myeloid leukaemia, 2 of 574 bosutinib recipients had grade 3 nausea."],
    ["37553873-ae2g4", "b", "adverse-event", "b", "In Garrett’s pooled study of newly diagnosed chronic-phase chronic myeloid leukaemia, 0 of 574 bosutinib recipients had grade 4 nausea."],
    ["37553873-ae3g3", "b", "adverse-event", "b", "In Garrett’s pooled study of newly diagnosed chronic-phase chronic myeloid leukaemia, 11 of 574 bosutinib recipients had grade 3 vomiting."],
    ["37553873-ae3g4", "b", "adverse-event", "b", "In Garrett’s pooled study of newly diagnosed chronic-phase chronic myeloid leukaemia, 0 of 574 bosutinib recipients had grade 4 vomiting."],
    ["37553873-ae4g3", "b", "adverse-event", "b", "In Garrett’s pooled study of newly diagnosed chronic-phase chronic myeloid leukaemia, 98 of 574 bosutinib recipients had grade 3 elevated ALT."],
    ["37553873-ae4g4", "b", "adverse-event", "b", "In Garrett’s pooled study of newly diagnosed chronic-phase chronic myeloid leukaemia, 16 of 574 bosutinib recipients had grade 4 elevated ALT."],
    ["37553873-ae5g3", "b", "adverse-event", "b", "In Garrett’s pooled study of newly diagnosed chronic-phase chronic myeloid leukaemia, 51 of 574 bosutinib recipients had grade 3 elevated AST."],
    ["37553873-ae5g4", "b", "adverse-event", "b", "In Garrett’s pooled study of newly diagnosed chronic-phase chronic myeloid leukaemia, 4 of 574 bosutinib recipients had grade 4 elevated AST."],
    ["37553873-ae6g3", "b", "adverse-event", "b", "In Garrett’s pooled study of newly diagnosed chronic-phase chronic myeloid leukaemia, 38 of 574 bosutinib recipients had grade 3 thrombocytopenia."],
    ["37553873-ae6g4", "b", "adverse-event", "b", "In Garrett’s pooled study of newly diagnosed chronic-phase chronic myeloid leukaemia, 18 of 574 bosutinib recipients had grade 4 thrombocytopenia."],
    ["37553873-ae7g3", "b", "adverse-event", "b", "In Garrett’s pooled study of newly diagnosed chronic-phase chronic myeloid leukaemia, 31 of 574 bosutinib recipients had grade 3 neutropenia."],
    ["37553873-ae7g4", "b", "adverse-event", "b", "In Garrett’s pooled study of newly diagnosed chronic-phase chronic myeloid leukaemia, 12 of 574 bosutinib recipients had grade 4 neutropenia."],
  ],
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : r.id === "37548555-dfs" ? "effect" : "rate",
    inference: r => r.id.startsWith("37553873-") || r.groupBasis === "single-group" ? "single-arm" : r.groupBasis === "received-treatment" ? "observational-comparison" : "randomized-comparison",
    uncontrolled: { when: r => r.groupBasis === "single-group", note: "This result describes one treatment group." },
  },
});
