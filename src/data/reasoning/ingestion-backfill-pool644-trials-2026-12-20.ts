import batch from "../paper-results-fulltext-pool644-trials-2026-12-20.json";
import { definePool } from "./ingestion-pool";

export const pool644 = definePool({
  pool: 644, results: batch,
  designs: {
  "mel": {
    "slice": "melanoma-io",
    "population": {
      "cancer": "melanoma",
      "brafV600": [
        "mutant"
      ]
    },
    "intervention": [
      "encorafenib",
      "binimetinib"
    ],
    "comparator": [
      "vemurafenib"
    ],
    "comparatorKind": "active"
  },
  "hl": {
    "slice": "hodgkin-lymphoma",
    "population": {
      "cancer": "hodgkin-lymphoma"
    },
    "intervention": [
      "penpulimab"
    ],
    "comparator": [],
    "comparatorKind": "none"
  },
  "aml": {
    "slice": "aml-mds-treatment",
    "population": {
      "cancer": "aml"
    },
    "intervention": [
      "gilteritinib",
      "azacitidine"
    ],
    "comparator": [
      "azacitidine"
    ],
    "comparatorKind": "active"
  }
},
  additions: {
  "melanoma-io": {
    "cohorts": [
      {
        "id": "p644-mel",
        "description": "COLUMBUS part one, unresectable or metastatic BRAF V600-mutant melanoma",
        "n": 577,
        "trial": "columbus"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "hodgkin-lymphoma": {
    "cohorts": [
      {
        "id": "p644-hl",
        "description": "AK105-201, adults with relapsed or refractory classical Hodgkin lymphoma",
        "n": 94,
        "trial": "nct03722147"
      },
      {
        "id": "p644-hl-subset",
        "description": "AK105-201, adults with relapsed or refractory classical Hodgkin lymphoma, full analysis set",
        "n": 85,
        "containedIn": "p644-hl"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "aml-mds-treatment": {
    "cohorts": [
      {
        "id": "p644-aml",
        "description": "Wang and colleagues, newly diagnosed FLT3-mutated acute myeloid leukaemia in adults ineligible for intensive induction chemotherapy",
        "n": 123,
        "trial": "nct02752035"
      },
      {
        "id": "p644-aml-subset",
        "description": "Wang and colleagues, newly diagnosed FLT3-mutated acute myeloid leukaemia in adults ineligible for intensive induction chemotherapy, treated safety set",
        "n": 120,
        "containedIn": "p644-aml"
      },
      {
        "id": "p644-aml-runin",
        "description": "Wang and colleagues, newly diagnosed FLT3-mutated acute myeloid leukaemia in adults ineligible for intensive induction chemotherapy, initial safety cohort",
        "n": 15,
        "trial": "nct02752035"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  }
},
  readings: [
  [
    "35862871-pfs-0",
    "mel",
    "progression-free-survival",
    "The trial’s testing plan makes this update descriptive. Subsequent treatments differed between groups.",
    "In COLUMBUS for advanced BRAF-mutant melanoma, the hazard ratio for progression-free survival with encorafenib plus binimetinib versus vemurafenib was 0.51 (95% CI 0.4 to 0.67)."
  ],
  [
    "35862871-os-0",
    "mel",
    "overall-survival",
    "The trial’s testing plan makes this update descriptive. Subsequent treatments differed between groups.",
    "In COLUMBUS for advanced BRAF-mutant melanoma, the hazard ratio for overall survival with encorafenib plus binimetinib versus vemurafenib was 0.64 (95% CI 0.5 to 0.81)."
  ],
  [
    "35875118-orr",
    "hl",
    "objective-response",
    "There was no control group. The efficacy analysis excluded people whose pathology or eligibility could not be confirmed.",
    "In Song’s trial, independent reviewers found an objective response to penpulimab in 76 of 85 adults assessed with relapsed or refractory classical Hodgkin lymphoma."
  ],
  [
    "35875118-cr",
    "hl",
    "complete-response",
    "There was no control group. The efficacy analysis excluded people whose pathology or eligibility could not be confirmed.",
    "In Song’s trial, 40 of 85 adults assessed with relapsed or refractory classical Hodgkin lymphoma had a complete response to penpulimab."
  ],
  [
    "35875118-grade",
    "hl",
    "adverse-event",
    "This single-arm study used the enrolled population for safety. The safety table caption gives a conflicting total.",
    "In Song’s trial, 25 of 94 people receiving penpulimab for relapsed or refractory classical Hodgkin lymphoma had grade 3 or higher treatment-related adverse events."
  ],
  [
    "35917453-os",
    "aml",
    "overall-survival",
    "The trial stopped early for futility on overall survival. Follow-up differed between arms, and more people received later treatment after azacitidine alone.",
    "In Wang’s trial in newly diagnosed FLT3-mutated acute myeloid leukaemia unsuitable for intensive induction, the overall survival hazard ratio for gilteritinib plus azacitidine versus azacitidine was 0.916 (95% CI 0.529 to 1.585)."
  ],
  [
    "35917453-efs",
    "aml",
    "event-free-survival",
    "The trial stopped early for futility on overall survival. Follow-up differed between arms, and more people received later treatment after azacitidine alone. Failure to achieve remission counted from randomisation.",
    "In Wang’s trial in newly diagnosed FLT3-mutated acute myeloid leukaemia unsuitable for intensive induction, the event-free survival hazard ratio for gilteritinib plus azacitidine versus azacitidine was 0.925 (95% CI 0.592 to 1.444)."
  ]
],
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : r.groupBasis === "single-group" || r.id.startsWith("35862871-") || r.analysis !== "primary" ? "rate" : "effect",
    inference: r => r.groupBasis === "single-group" ? "single-arm" : "randomized-comparison",
    uncontrolled: { when: r => r.groupBasis === "single-group", note: "Everyone received penpulimab." },
  },
});
