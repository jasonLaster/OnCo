import batch from "../paper-results-fulltext-pool599-clinical-2026-12-19.json";
import { definePool } from "./ingestion-pool";

export const pool599 = definePool({
  pool: 599, results: batch,
  designs: {
    "a": {
      "slice": "metastatic-tnbc",
      "population": {
        "cancer": "breast-cancer",
        "clinicalStage": [
          "IV"
        ],
        "receptorStatus": [
          "triple-negative"
        ]
      },
      "intervention": [
        "abemaciclib"
      ],
      "comparator": [],
      "comparatorKind": "none"
    },
    "u": {
      "slice": "metastatic-colorectal",
      "population": {
        "cancer": "metastatic-cancer",
        "disease": [
          "solid-tumours"
        ]
      },
      "intervention": [
        "capecitabine",
        {
          "kind": "strategy",
          "id": "urea-cream-usual-care"
        }
      ],
      "comparator": [
        "capecitabine",
        {
          "kind": "strategy",
          "id": "usual-care"
        }
      ],
      "comparatorKind": "active"
    },
    "n": {
      "slice": "dlbcl-treatment",
      "population": {
        "cancer": "non-hodgkin-lymphoma"
      },
      "intervention": [
        {
          "kind": "strategy",
          "id": "ft596-with-or-without-rituximab"
        }
      ],
      "comparator": [],
      "comparatorKind": "none"
    },
    "v": {
      "slice": "tnbc-residual",
      "population": {
        "cancer": "breast-cancer",
        "receptorStatus": [
          "triple-negative"
        ],
        "pathologicResponse": [
          "rcb-i",
          "rcb-ii",
          "rcb-iii",
          "residual-class-not-stated"
        ]
      },
      "intervention": [
        {
          "kind": "strategy",
          "id": "personalised-neoantigen-dna-vaccine"
        }
      ],
      "comparator": [],
      "comparatorKind": "none"
    },
    "alone": {
      "slice": "dlbcl-treatment",
      "population": {
        "cancer": "non-hodgkin-lymphoma"
      },
      "intervention": [
        {
          "kind": "strategy",
          "id": "ft596"
        }
      ],
      "comparator": [],
      "comparatorKind": "none"
    },
    "combo": {
      "slice": "dlbcl-treatment",
      "population": {
        "cancer": "non-hodgkin-lymphoma"
      },
      "intervention": [
        {
          "kind": "strategy",
          "id": "ft596"
        },
        "rituximab"
      ],
      "comparator": [],
      "comparatorKind": "none"
    }
  },
  additions: {
    "metastatic-tnbc": {
      "cohorts": [
        {
          "id": "p39908010",
          "description": "Abemaciclib alone for previously treated retinoblastoma-positive metastatic triple-negative breast cancer",
          "n": 27,
          "trial": "nct03130439"
        },
        {
          "id": "p39908010-pdl1",
          "description": "Patients with known PD-L1 status",
          "n": 26,
          "containedIn": "p39908010"
        }
      ],
      "bindings": [],
      "claims": [],
      "defeaters": []
    },
    "metastatic-colorectal": {
      "cohorts": [
        {
          "id": "p39962445",
          "description": "Urea cream to prevent hand-foot syndrome during capecitabine treatment for mixed solid tumours",
          "n": 216,
          "trial": "nct05348278"
        }
      ],
      "bindings": [],
      "claims": [],
      "defeaters": []
    },
    "dlbcl-treatment": {
      "cohorts": [
        {
          "id": "p39798981",
          "description": "FT596 with or without rituximab in relapsed or refractory B-cell lymphoma",
          "n": 86,
          "trial": "nct04245722"
        },
        {
          "id": "p39798981-a",
          "description": "FT596 alone",
          "n": 18,
          "containedIn": "p39798981"
        },
        {
          "id": "p39798981-b",
          "description": "FT596 with rituximab",
          "n": 68,
          "containedIn": "p39798981"
        },
        {
          "id": "p39798981-b-1",
          "description": "Large B-cell lymphoma",
          "n": 32,
          "containedIn": "p39798981-b"
        },
        {
          "id": "p39798981-b-2",
          "description": "De novo diffuse large B-cell lymphoma",
          "n": 21,
          "containedIn": "p39798981-b-1"
        },
        {
          "id": "p39798981-b-3",
          "description": "Other large B-cell lymphoma",
          "n": 11,
          "containedIn": "p39798981-b-1"
        },
        {
          "id": "p39798981-b-4",
          "description": "Prior CAR T in large B-cell lymphoma",
          "n": 20,
          "containedIn": "p39798981-b-1",
          "overlapsWith": [
            "p39798981-b-2",
            "p39798981-b-3"
          ]
        },
        {
          "id": "p39798981-b-5",
          "description": "Follicular lymphoma",
          "n": 13,
          "containedIn": "p39798981-b"
        },
        {
          "id": "p39798981-b-6",
          "description": "Other lymphomas",
          "n": 23,
          "containedIn": "p39798981-b"
        },
        {
          "id": "p39798981-responders-1",
          "description": "Responders in large B-cell lymphoma",
          "n": 12,
          "containedIn": "p39798981-b-1"
        },
        {
          "id": "p39798981-responders-5",
          "description": "Responders in follicular lymphoma",
          "n": 13,
          "containedIn": "p39798981-b-5"
        }
      ],
      "bindings": [],
      "claims": [],
      "defeaters": []
    },
    "tnbc-residual": {
      "cohorts": [
        {
          "id": "p39538331",
          "description": "Personalised DNA vaccination after chemotherapy and surgery for residual triple-negative breast cancer",
          "n": 18,
          "trial": "nct02348320"
        },
        {
          "id": "p39538331-historical",
          "description": "Institutional historical controls relapse-free four months after surgery",
          "n": 60
        }
      ],
      "bindings": [],
      "claims": [],
      "defeaters": []
    }
  },
  limits: {
    "a": "Recruitment ended early and the study missed its primary response target.",
    "v": "This small safety study selected patients who remained eligible until vaccination. Historical controls entered follow-up on a different schedule.",
    "u": "The trial missed its primary endpoint. The open design and conflicting counts limit interpretation across the mixed cancer population.",
    "n": "Dose schedules varied and the groups included several lymphoma subtypes.",
    "alone": "Dose escalation stopped early for this regimen and the group was small.",
    "combo": "The group included several lymphoma subtypes and the contribution of rituximab cannot be separated."
  },
  readings: [
    ["p39908010-orr", "a", "objective-response", "a", "In Goel’s study of abemaciclib alone for previously treated retinoblastoma-positive metastatic triple-negative breast cancer, the confirmed response rate was 0% among 27 patients."],
    ["p39908010-os", "a", "overall-survival", "a", "In Goel’s study of abemaciclib alone for previously treated retinoblastoma-positive metastatic triple-negative breast cancer, median overall survival from registration was 8.44 months among 27 patients."],
    ["p39908010-pfs", "a", "progression-free-survival", "a", "In Goel’s study of abemaciclib alone for previously treated retinoblastoma-positive metastatic triple-negative breast cancer, median progression-free survival from registration was 1.94 months among 27 patients."],
    ["p39908010-g3-0", "a", "adverse-event", "a", "In Goel’s study of abemaciclib alone for previously treated retinoblastoma-positive metastatic triple-negative breast cancer, 4 of 27 patients had treatment-related grade 3 toxicity involving diarrhoea."],
    ["p39908010-g3-1", "a", "adverse-event", "a", "In Goel’s study of abemaciclib alone for previously treated retinoblastoma-positive metastatic triple-negative breast cancer, 6 of 27 patients had treatment-related grade 3 toxicity involving a low neutrophil count."],
    ["p39908010-g3-2", "a", "adverse-event", "a", "In Goel’s study of abemaciclib alone for previously treated retinoblastoma-positive metastatic triple-negative breast cancer, 3 of 27 patients had treatment-related grade 3 toxicity involving anaemia."],
    ["p39962445-any", "u", "adverse-event", "u", "In Wongkraisri’s trial of capecitabine for mixed solid tumours, the table reports patient-reported hand-foot syndrome, any grade in 60 of 107 patients given urea cream plus usual care and 70 of 109 given usual care alone. The abstract and narrative give conflicting counts."],
    ["p39962445-moderate", "u", "adverse-event", "u", "In Wongkraisri’s trial of capecitabine for mixed solid tumours, the table reports patient-reported hand-foot syndrome, grade 2 or higher in 59 of 107 patients given urea cream plus usual care and 64 of 109 given usual care alone."],
    ["p39962445-severe", "u", "adverse-event", "u", "In Wongkraisri’s trial of capecitabine for mixed solid tumours, the table reports patient-reported hand-foot syndrome, grade 3 or higher in 43 of 107 patients given urea cream plus usual care and 51 of 109 given usual care alone."],
    ["p39962445-md-any", "u", "adverse-event", "u", "In Wongkraisri’s trial of capecitabine for mixed solid tumours, the table reports physician-assessed hand-foot syndrome, any grade in 38 of 107 patients given urea cream plus usual care and 49 of 109 given usual care alone."],
    ["p39962445-md-moderate", "u", "adverse-event", "u", "In Wongkraisri’s trial of capecitabine for mixed solid tumours, the table reports physician-assessed hand-foot syndrome, grade 2 or higher in 31 of 107 patients given urea cream plus usual care and 37 of 109 given usual care alone."],
    ["p39962445-md-severe", "u", "adverse-event", "u", "In Wongkraisri’s trial of capecitabine for mixed solid tumours, the table reports physician-assessed hand-foot syndrome, grade 3 or higher in 10 of 107 patients given urea cream plus usual care and 16 of 109 given usual care alone."],
    ["p39962445-delay", "u", "adverse-event", "u", "In Wongkraisri’s trial of capecitabine for mixed solid tumours, the table reports capecitabine dose reduction or delay for hand-foot syndrome in 17 of 107 patients given urea cream plus usual care and 20 of 109 given usual care alone."],
    ["p39962445-stop", "u", "treatment-discontinuation", "u", "In Wongkraisri’s trial of capecitabine for mixed solid tumours, the table reports capecitabine discontinuation for hand-foot syndrome in 3 of 107 patients given urea cream plus usual care and 3 of 109 given usual care alone."],
    ["p39962445-other", "u", "treatment-discontinuation", "u", "In Wongkraisri’s trial of capecitabine for mixed solid tumours, the table reports capecitabine discontinuation for other adverse events in 9 of 107 patients given urea cream plus usual care and 21 of 109 given usual care alone."],
    ["p39798981-dlt-0", "alone", "adverse-event", "alone", "In Ghobadi’s study of relapsed or refractory B-cell lymphoma, no dose-limiting toxicity occurred with FT596 alone."],
    ["p39798981-dlt-1", "combo", "adverse-event", "combo", "In Ghobadi’s study of relapsed or refractory B-cell lymphoma, one patient had dose-limiting prolonged grade 4 thrombocytopenia with FT596 plus rituximab."],
    ["p39798981-severe", "n", "adverse-event", "n", "In Ghobadi’s study of relapsed or refractory B-cell lymphoma, 17 of 18 patients on FT596 alone and 66 of 68 on FT596 with rituximab had a grade 3 or higher adverse event."],
    ["p39798981-serious", "n", "adverse-event", "n", "In Ghobadi’s study of relapsed or refractory B-cell lymphoma, 12 of 18 patients on FT596 alone and 24 of 68 on FT596 with rituximab had a serious adverse event."],
    ["p39798981-stop", "n", "adverse-event", "n", "In Ghobadi’s study of relapsed or refractory B-cell lymphoma, 0 of 18 patients on FT596 alone and 0 of 68 on FT596 with rituximab had a treatment-related event leading to discontinuation or death."],
    ["p39798981-icans", "n", "adverse-event", "n", "In Ghobadi’s study of relapsed or refractory B-cell lymphoma, 0 of 18 patients on FT596 alone and 0 of 68 on FT596 with rituximab had severe immune cell-associated neurotoxicity."],
    ["p39798981-crs", "n", "adverse-event", "n", "In Ghobadi’s study of relapsed or refractory B-cell lymphoma, 0 of 18 patients on FT596 alone and 0 of 68 on FT596 with rituximab had severe cytokine release syndrome."],
    ["p39798981-orr-7", "combo", "objective-response", "combo", "In Ghobadi’s study of relapsed or refractory B-cell lymphoma, 37 of 68 patients receiving FT596 plus rituximab had an objective response."],
    ["p39798981-cr-7", "combo", "complete-response", "combo", "In Ghobadi’s study of relapsed or refractory B-cell lymphoma, 25 of 68 patients receiving FT596 plus rituximab had a complete response."],
    ["p39798981-os", "n", "overall-survival", "n", "In Ghobadi’s study of relapsed or refractory B-cell lymphoma, median overall survival among 86 patients on FT596 with or without rituximab was 8.1 months."],
    ["p39538331-htn", "v", "adverse-event", "v", "In Zhang’s study of personalised DNA vaccination for residual triple-negative breast cancer after chemotherapy and surgery, one grade 3 episode of high blood pressure was recorded among 18 vaccinated patients."],
    ["p39538331-pain", "v", "adverse-event", "v", "In Zhang’s study of personalised DNA vaccination for residual triple-negative breast cancer after chemotherapy and surgery, 13 grade 2 injection site pain events were recorded among 18 vaccinated patients."],
    ["p39538331-rfs", "v", "recurrence-free-survival", "v", "In Zhang’s study of personalised DNA vaccination for residual triple-negative breast cancer after chemotherapy and surgery, estimated recurrence-free survival at 36 months from first vaccination was 87.5% among 18 patients."],
  ],
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.id.startsWith("p39962445-") ? "randomized-comparison" : "single-arm",
    uncontrolled: {
      when: r => !r.id.startsWith("p39962445-"),
      note: "There was no concurrent control group.",
    },
  },
});
