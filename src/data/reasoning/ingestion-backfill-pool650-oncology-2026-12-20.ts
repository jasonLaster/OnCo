import batch from "../paper-results-fulltext-pool650-oncology-2026-12-20.json";
import { definePool, descriptiveAnalysis } from "./ingestion-pool";

export const pool650 = definePool({
  pool: 650, results: batch,
  designs: {
    hu: { slice: "gynae-endometrial-cervical", population: { cancer: "locally-advanced-cervical-cancer", phase: ["neoadjuvant"] }, intervention: ["cisplatin", "paclitaxel"], comparator: [{kind:"procedure",id:"primary-surgery"}], comparatorKind:"active" },
    gist: { slice: "gist-treatment", population: { cancer: "gist", gistSetting:["after-imatinib-sunitinib-regorafenib"] }, intervention:["ripretinib"], comparator:[], comparatorKind:"placebo" },
    renal: { slice: "rcc-treatment", population: { cancer:"rcc", phase:["metastatic-first-line"], imdcRisk:["intermediate","poor"], rccHistology:["clear-cell"] }, intervention:["nivolumab","ipilimumab"], comparator:["sunitinib"], comparatorKind:"active" },
    breast: { slice:"her2-residual", population:{ cancer:"breast-cancer", phase:["neoadjuvant"], receptorStatus:["her2-positive"] }, intervention:["pyrotinib","trastuzumab","docetaxel"], comparator:["trastuzumab","docetaxel"], comparatorKind:"active" },
  },
  limits: {
    hu:"The interval crosses no effect. Stage and tumour size differed at baseline, and the report does not specify the survival clock.",
    gist:"The tests were nominal. Only paired questionnaires counted, and more placebo recipients dropped out.",
    gistSafety:"The table includes events regardless of cause and lists a different ripretinib group size from the patient population text.",
    renal:"This exploratory post hoc subgroup included only tumours with sarcomatoid features. It cannot establish a separate treatment effect for this histology.",
    renalSafety:"This post hoc safety analysis covered only treated patients with sarcomatoid features.",
    breast:"Response at surgery or on imaging does not establish survival benefit. Survival data were immature.",
    explore:"The breast-only response analysis was exploratory and excludes lymph node status.",
    breastSafety:"These observations cover treatment before surgery. Diarrhoea management changed during the trial.",
  },
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : descriptiveAnalysis(r) || r.endpointType === "patient-reported" ? "rate" : "effect",
    inference: r => r.endpointType === "safety" ? "rate-description" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
  },
  additions: {
  "gynae-endometrial-cervical": {
    "cohorts": [
      {
        "id": "p650-hu",
        "description": "Randomised cervical cancer trial",
        "trial": "hu-cervical-nact"
      },
      {
        "id": "p650-response",
        "description": "Per-protocol chemotherapy group",
        "trial": "hu-cervical-nact",
        "n": 320,
        "containedIn": "p650-hu"
      },
      {
        "id": "p650-op",
        "description": "Chemotherapy followed by surgery",
        "trial": "hu-cervical-nact",
        "n": 318,
        "containedIn": "p650-response"
      },
      {
        "id": "p650-cr",
        "description": "Responders with surgery",
        "trial": "hu-cervical-nact",
        "n": 227,
        "containedIn": "p650-op"
      },
      {
        "id": "p650-sd",
        "description": "Non-responders with surgery",
        "trial": "hu-cervical-nact",
        "n": 91,
        "containedIn": "p650-op"
      },
      {
        "id": "p650-lrisk",
        "description": "Low-risk non-responders",
        "trial": "hu-cervical-nact",
        "n": 57,
        "containedIn": "p650-sd"
      },
      {
        "id": "p650-hrisk",
        "description": "Intermediate or high-risk non-responders",
        "trial": "hu-cervical-nact",
        "n": 34,
        "containedIn": "p650-sd"
      },
      {
        "id": "p650-eval",
        "description": "Patients assessed for clinical response",
        "trial": "hu-cervical-nact",
        "n": 353,
        "containedIn": "p650-hu"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "gist-treatment": {
    "cohorts": [
      {
        "id": "p650-pro",
        "description": "INVICTUS paired questionnaire respondents",
        "trial": "invictus",
        "containedIn": "gist-invictus"
      },
      {
        "id": "p650-hair",
        "description": "Ripretinib recipients in the alopecia analysis",
        "trial": "invictus",
        "containedIn": "gist-invictus"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "rcc-treatment": {
    "cohorts": [
      {
        "id": "p650-responders",
        "description": "Objective responders with sarcomatoid features",
        "trial": "checkmate-214",
        "n": 60,
        "containedIn": "p650-sarc"
      },
      {
        "id": "p650-sarc",
        "description": "Intermediate or poor risk with sarcomatoid histology",
        "trial": "checkmate-214",
        "n": 139,
        "containedIn": "cm214-intermediate-poor"
      },
      {
        "id": "p650-high",
        "description": "Sarcomatoid subgroup with PD-L1 at least one percent",
        "trial": "checkmate-214",
        "n": 69,
        "containedIn": "p650-sarc"
      },
      {
        "id": "p650-low",
        "description": "Sarcomatoid subgroup with PD-L1 below one percent",
        "trial": "checkmate-214",
        "n": 64,
        "containedIn": "p650-sarc"
      },
      {
        "id": "p650-treated",
        "description": "Treated sarcomatoid subgroup",
        "trial": "checkmate-214",
        "n": 138,
        "containedIn": "p650-sarc"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "her2-residual": {
    "cohorts": [
      {
        "id": "p650-management",
        "description": "Pyrotinib recipients assessed by management period",
        "trial": "phedra",
        "n": 178,
        "containedIn": "p650-phedra"
      },
      {
        "id": "p650-phedra",
        "description": "Women randomly assigned in PHEDRA",
        "trial": "phedra",
        "n": 355
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  }
},
  readings: [
    [
      "36575513-clinical-cr",
      "breast",
      "complete-response",
      "breast",
      "In PHEDRA for early or locally advanced HER2-positive breast cancer, investigators recorded complete responses before surgery in 28 of 178 assigned pyrotinib and 11 of 177 assigned placebo, both with trastuzumab and docetaxel."
    ],
  [
    "36471257-pfs",
    "hu",
    "progression-free-survival",
    "hu",
    "In Hu’s trial of bulky cervical cancer, the hazard ratio for progression-free survival with chemotherapy before surgery versus primary surgery was 0.828 (95% confidence interval 0.574 to 1.254)."
  ],
  [
    "36471257-os",
    "hu",
    "overall-survival",
    "hu",
    "In Hu’s trial of bulky cervical cancer, the hazard ratio for overall survival with chemotherapy before surgery versus primary surgery was 0.75 (95% confidence interval 0.426 to 1.321)."
  ],
  [
    "36514034-cycle-0",
    "gist",
    "quality-of-life",
    "gist",
    "In INVICTUS for previously treated advanced gastrointestinal stromal tumours, self-rated health scores were stable on ripretinib and fell on placebo by the start of the second cycle (nominal P = 0.004)."
  ],
  [
    "36514034-cycle-1",
    "gist",
    "quality-of-life",
    "gist",
    "In INVICTUS for previously treated advanced gastrointestinal stromal tumours, physical function scores were stable on ripretinib and fell on placebo by the start of the second cycle (nominal P = 0.004)."
  ],
  [
    "36514034-cycle-2",
    "gist",
    "quality-of-life",
    "gist",
    "In INVICTUS for previously treated advanced gastrointestinal stromal tumours, role function scores were stable on ripretinib and fell on placebo by the start of the second cycle (nominal P = 0.001)."
  ],
  [
    "36514034-cycle-3",
    "gist",
    "quality-of-life",
    "gist",
    "In INVICTUS for previously treated advanced gastrointestinal stromal tumours, overall health scores were stable on ripretinib and fell on placebo by the start of the second cycle (nominal P = 0.001)."
  ],
  [
    "36514034-cycle-4",
    "gist",
    "quality-of-life",
    "gist",
    "In INVICTUS for previously treated advanced gastrointestinal stromal tumours, overall quality of life scores were stable on ripretinib and fell on placebo by the start of the second cycle (nominal P = 0.001)."
  ],
  [
    "36514034-ae-0-0",
    "gist",
    "adverse-event",
    "gistSafety",
    "In INVICTUS for previously treated advanced gastrointestinal stromal tumours, hair loss of any grade was recorded for 44 of 85 receiving ripretinib and 2 of 43 receiving placebo."
  ],
  [
    "36514034-ae-1-1",
    "gist",
    "adverse-event",
    "gistSafety",
    "In INVICTUS for previously treated advanced gastrointestinal stromal tumours, grade three or four fatigue was recorded for 3 of 85 receiving ripretinib and 1 of 43 receiving placebo."
  ],
  [
    "36514034-ae-2-1",
    "gist",
    "adverse-event",
    "gistSafety",
    "In INVICTUS for previously treated advanced gastrointestinal stromal tumours, grade three or four nausea was recorded for 3 of 85 receiving ripretinib and 0 of 43 receiving placebo."
  ],
  [
    "36514034-ae-3-1",
    "gist",
    "adverse-event",
    "gistSafety",
    "In INVICTUS for previously treated advanced gastrointestinal stromal tumours, grade three or four abdominal pain was recorded for 6 of 85 receiving ripretinib and 2 of 43 receiving placebo."
  ],
  [
    "36514034-ae-4-1",
    "gist",
    "adverse-event",
    "gistSafety",
    "In INVICTUS for previously treated advanced gastrointestinal stromal tumours, grade three or four constipation was recorded for 1 of 85 receiving ripretinib and 0 of 43 receiving placebo."
  ],
  [
    "36514034-ae-5-1",
    "gist",
    "adverse-event",
    "gistSafety",
    "In INVICTUS for previously treated advanced gastrointestinal stromal tumours, grade three or four myalgia was recorded for 1 of 85 receiving ripretinib and 0 of 43 receiving placebo."
  ],
  [
    "36514034-ae-6-1",
    "gist",
    "adverse-event",
    "gistSafety",
    "In INVICTUS for previously treated advanced gastrointestinal stromal tumours, grade three or four diarrhoea was recorded for 1 of 85 receiving ripretinib and 1 of 43 receiving placebo."
  ],
  [
    "36514034-ae-7-1",
    "gist",
    "adverse-event",
    "gistSafety",
    "In INVICTUS for previously treated advanced gastrointestinal stromal tumours, grade three or four decreased appetite was recorded for 1 of 85 receiving ripretinib and 1 of 43 receiving placebo."
  ],
  [
    "36514034-ae-8-1",
    "gist",
    "adverse-event",
    "gistSafety",
    "In INVICTUS for previously treated advanced gastrointestinal stromal tumours, grade three or four palmar-plantar erythrodysesthesia was recorded for 0 of 85 receiving ripretinib and 0 of 43 receiving placebo."
  ],
  [
    "36514034-ae-9-1",
    "gist",
    "adverse-event",
    "gistSafety",
    "In INVICTUS for previously treated advanced gastrointestinal stromal tumours, grade three or four vomiting was recorded for 3 of 85 receiving ripretinib and 0 of 43 receiving placebo."
  ],
  [
    "36549781-os-0",
    "renal",
    "overall-survival",
    "renal",
    "In the CheckMate 214 subgroup with advanced sarcomatoid kidney cancer and intermediate or poor risk, median overall survival was 48.6 months among 74 assigned first-line nivolumab plus ipilimumab and 14.2 months among 65 assigned sunitinib."
  ],
  [
    "36549781-pfs-0",
    "renal",
    "progression-free-survival",
    "renal",
    "In the CheckMate 214 subgroup with advanced sarcomatoid kidney cancer and intermediate or poor risk, median progression-free survival was 26.5 months among 74 assigned first-line nivolumab plus ipilimumab and 5.5 months among 65 assigned sunitinib."
  ],
  [
    "36549781-recist-0-3",
    "renal",
    "objective-response",
    "renal",
    "In the CheckMate 214 subgroup with advanced sarcomatoid kidney cancer and intermediate or poor risk, objective response was 60.8% among 74 assigned first-line nivolumab plus ipilimumab and 23.1% among 65 assigned sunitinib."
  ],
  [
    "36549781-all",
    "renal",
    "adverse-event",
    "renalSafety",
    "In the CheckMate 214 subgroup with advanced sarcomatoid kidney cancer and intermediate or poor risk, any treatment-related adverse event was recorded for 71 of 73 receiving nivolumab plus ipilimumab and 63 of 65 receiving sunitinib."
  ],
  [
    "36549781-severe",
    "renal",
    "adverse-event",
    "renalSafety",
    "In the CheckMate 214 subgroup with advanced sarcomatoid kidney cancer and intermediate or poor risk, grade three or four treatment-related adverse events were recorded for 36 of 73 receiving nivolumab plus ipilimumab and 29 of 65 receiving sunitinib."
  ],
  [
    "36549781-stop",
    "renal",
    "treatment-discontinuation",
    "renalSafety",
    "In the CheckMate 214 subgroup with advanced sarcomatoid kidney cancer and intermediate or poor risk, discontinuation due to treatment-related adverse events was recorded for 21.9% of 73 receiving nivolumab plus ipilimumab and 12.3% of 65 receiving sunitinib."
  ],
  [
    "36575513-response-0",
    "breast",
    "pathologic-complete-response",
    "breast",
    "In PHEDRA for early or locally advanced HER2-positive breast cancer, total pathological complete response by central review was 41% among 178 assigned pyrotinib and 22% among 177 assigned placebo, both with trastuzumab and docetaxel before surgery."
  ],
  [
    "36575513-response-1",
    "breast",
    "pathologic-complete-response",
    "breast",
    "In PHEDRA for early or locally advanced HER2-positive breast cancer, total pathological complete response by local review was 44.4% among 178 assigned pyrotinib and 24.3% among 177 assigned placebo, both with trastuzumab and docetaxel before surgery."
  ],
  [
    "36575513-response-2",
    "breast",
    "pathologic-complete-response",
    "explore",
    "In PHEDRA for early or locally advanced HER2-positive breast cancer, breast pathological complete response by central review was 43.8% among 178 assigned pyrotinib and 23.7% among 177 assigned placebo, both with trastuzumab and docetaxel before surgery."
  ],
  [
    "36575513-response-3",
    "breast",
    "pathologic-complete-response",
    "explore",
    "In PHEDRA for early or locally advanced HER2-positive breast cancer, breast pathological complete response by local review was 46.6% among 178 assigned pyrotinib and 26.6% among 177 assigned placebo, both with trastuzumab and docetaxel before surgery."
  ],
  [
    "36575513-response-4",
    "breast",
    "objective-response",
    "breast",
    "In PHEDRA for early or locally advanced HER2-positive breast cancer, investigator-assessed objective response was 91.6% among 178 assigned pyrotinib and 81.9% among 177 assigned placebo, both with trastuzumab and docetaxel before surgery."
  ],
  [
    "36575513-ae-0-0",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, any adverse event was recorded for 178 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 176 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-0-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, any grade three or four adverse event was recorded for 127 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 66 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-1-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four diarrhoea was recorded for 79 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 9 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-2-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four vomiting was recorded for 23 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 2 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-3-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four anaemia was recorded for 11 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 2 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-4-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four alopecia was recorded for 0 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 0 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-5-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four nausea was recorded for 1 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 0 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-6-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four asthenia was recorded for 0 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 0 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-7-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four elevation of ALT was recorded for 5 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 5 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-8-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four elevation of AST was recorded for 2 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 2 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-9-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four low white blood cell count was recorded for 29 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 24 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-10-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four weight loss was recorded for 0 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 0 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-11-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four rash was recorded for 2 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 0 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-12-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four neutropenia was recorded for 33 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 36 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-13-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four decreased appetite was recorded for 2 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 0 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-14-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four bone pain was recorded for 0 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 1 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-15-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four pain was recorded for 0 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 0 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-16-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four insomnia was recorded for 0 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 0 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-17-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four pyrexia was recorded for 2 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 0 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-18-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four hand-foot syndrome was recorded for 1 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 1 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-19-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four upper abdominal pain was recorded for 1 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 0 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-20-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four stomatitis was recorded for 4 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 0 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-21-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four hypokalaemia was recorded for 9 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 0 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-22-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four hypertriglyceridaemia was recorded for 1 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 1 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-23-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four constipation was recorded for 0 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 0 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-ae-24-1",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, grade three or four cough was recorded for 0 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 0 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-stop",
    "breast",
    "treatment-discontinuation",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, discontinuation due to adverse events was recorded for 6 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 1 of 177 receiving placebo plus trastuzumab and docetaxel."
  ],
  [
    "36575513-serious",
    "breast",
    "adverse-event",
    "breastSafety",
    "In PHEDRA before surgery for early or locally advanced HER2-positive breast cancer, serious adverse events were recorded for 26 of 178 receiving pyrotinib plus trastuzumab and docetaxel and 12 of 177 receiving placebo plus trastuzumab and docetaxel."
  ]
]
});
