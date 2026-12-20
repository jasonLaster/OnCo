import batch from "../paper-results-fulltext-pool661-trials-2026-12-20.json";
import { definePool } from "./ingestion-pool";

const maintenance = { slice: "sclc-treatment", population: { cancer: "extensive-stage-sclc", phase: ["metastatic-maintenance"] }, comparator: [], comparatorKind: "placebo" } as const;
export const pool661 = definePool({
  pool: 661, results: batch,
  designs: {
    combo: { ...maintenance, intervention: ["nivolumab", "ipilimumab"] },
    mono: { ...maintenance, intervention: ["nivolumab"] },
    meta: { slice: "metastatic-her2", population: { cancer: "breast-cancer", phase: ["metastatic-first-line"], receptorStatus: ["her2-positive"] }, intervention: ["trastuzumab", "pertuzumab", "docetaxel"], comparator: [], comparatorKind: "none" },
  },
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : r.analysis === "primary" ? "effect" : "rate",
    inference: r => r.cohort === "p661-meta" ? "single-arm" : "randomized-comparison",
    uncontrolled: { when: r => r.cohort === "p661-meta", note: "MetaPHER had no control group. " },
  },
  additions: {
  "sclc-treatment": {
    "cohorts": [
      {
        "id": "p661-cm",
        "description": "CheckMate 451, randomised",
        "trial": "checkmate-451",
        "n": 834
      },
      {
        "id": "p661-treated",
        "description": "CheckMate 451, treated",
        "trial": "checkmate-451",
        "n": 830,
        "containedIn": "p661-cm"
      },
      {
        "id": "p661-combo",
        "description": "CheckMate 451, combination or placebo",
        "trial": "checkmate-451",
        "n": 554,
        "containedIn": "p661-cm"
      },
      {
        "id": "p661-mono",
        "description": "CheckMate 451, nivolumab alone or placebo",
        "trial": "checkmate-451",
        "n": 555,
        "containedIn": "p661-cm"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "metastatic-nsclc": {
    "cohorts": [
      {
        "id": "p661-oak",
        "description": "OAK, treated stage IIIB or IV non-small-cell lung cancer after platinum chemotherapy",
        "trial": "oak",
        "n": 823
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "metastatic-her2": {
    "cohorts": [
      {
        "id": "p661-meta",
        "description": "MetaPHER, HER2-positive metastatic breast cancer without prior non-hormonal systemic therapy for metastatic disease",
        "trial": "metapher",
        "n": 412
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  }
},
  readings: [
  [
    "33683919-os-combo",
    "combo",
    "overall-survival",
    "The confidence interval crosses no effect.",
    "In CheckMate 451, for extensive-stage small-cell lung cancer stable or responding after chemotherapy, the hazard ratio for death with maintenance nivolumab plus ipilimumab versus placebo was 0.92 (95% CI 0.75 to 1.12)."
  ],
  [
    "33683919-os-mono",
    "mono",
    "overall-survival",
    "The primary survival comparison missed its target, so the trial could not formally test this secondary comparison.",
    "In CheckMate 451, for extensive-stage small-cell lung cancer stable or responding after chemotherapy, the hazard ratio for death with maintenance nivolumab versus placebo was 0.84 (95% CI 0.69 to 1.02)."
  ],
  [
    "33683919-pfs-combo",
    "combo",
    "progression-free-survival",
    "The primary survival comparison missed its target, so the trial could not formally test this secondary comparison.",
    "In CheckMate 451, for extensive-stage small-cell lung cancer stable or responding after chemotherapy, the hazard ratio for progression or death with maintenance nivolumab plus ipilimumab versus placebo was 0.72 (95% CI 0.60 to 0.87)."
  ],
  [
    "33683919-pfs-mono",
    "mono",
    "progression-free-survival",
    "The primary survival comparison missed its target, so the trial could not formally test this secondary comparison.",
    "In CheckMate 451, for extensive-stage small-cell lung cancer stable or responding after chemotherapy, the hazard ratio for progression or death with maintenance nivolumab versus placebo was 0.67 (95% CI 0.56 to 0.81)."
  ],
  [
    "33748921-safety-1-3-0",
    "meta",
    "adverse-event",
    "Everyone received the same regimen. This cannot show whether the injection is safer than intravenous trastuzumab.",
    "In MetaPHER, among people with HER2-positive metastatic breast cancer receiving subcutaneous trastuzumab plus intravenous pertuzumab and docetaxel, 221 of 412 had a grade 3 or higher adverse event."
  ],
  [
    "33748921-safety-1-10-0",
    "meta",
    "treatment-discontinuation",
    "Everyone received the same regimen. This cannot show whether the injection is safer than intravenous trastuzumab.",
    "In MetaPHER, among people with HER2-positive metastatic breast cancer receiving subcutaneous trastuzumab plus intravenous pertuzumab and docetaxel, 87 of 412 stopped at least one study drug because of an adverse event."
  ]
],
});
