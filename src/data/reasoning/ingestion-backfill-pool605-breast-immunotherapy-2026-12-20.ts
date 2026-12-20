import batch from "../paper-results-fulltext-pool605-breast-immunotherapy-2026-12-20.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const designs = {
  "ispy2-surgery-timing": {
    "slice": "breast-surgery",
    "population": {
      "cancer": "breast-cancer",
      "phase": [
        "post-neoadjuvant"
      ]
    },
    "comparatorKind": "none"
  },
  "sub1": {
    "slice": "breast-surgery",
    "population": {
      "cancer": "breast-cancer",
      "phase": [
        "post-neoadjuvant"
      ],
      "receptorStatus": [
        "triple-negative"
      ]
    },
    "comparatorKind": "none"
  },
  "sub2": {
    "slice": "breast-surgery",
    "population": {
      "cancer": "breast-cancer",
      "phase": [
        "post-neoadjuvant"
      ],
      "receptorStatus": [
        "hr-positive-her2-negative"
      ]
    },
    "comparatorKind": "none"
  },
  "sub3": {
    "slice": "breast-surgery",
    "population": {
      "cancer": "breast-cancer",
      "phase": [
        "post-neoadjuvant"
      ],
      "receptorStatus": [
        "her2-positive"
      ]
    },
    "comparatorKind": "none"
  },
  "vax-on-third-lung": {
    "slice": "metastatic-nsclc",
    "population": {
      "cancer": "nsclc",
      "clinicalStage": [
        "IV"
      ],
      "phase": [
        "metastatic-first-line"
      ]
    },
    "comparatorKind": "none"
  },
  "punie-metastatic-tnbc": {
    "slice": "metastatic-tnbc",
    "population": {
      "cancer": "breast-cancer",
      "phase": [
        "metastatic-first-line"
      ],
      "receptorStatus": [
        "triple-negative"
      ]
    },
    "comparatorKind": "none"
  },
  "later": {
    "slice": "metastatic-tnbc",
    "population": {
      "cancer": "breast-cancer",
      "phase": [
        "metastatic-later-line"
      ],
      "receptorStatus": [
        "triple-negative"
      ]
    },
    "comparatorKind": "none"
  }
} as const satisfies Record<string, PoolDesign>;
const additions = {
  "breast-surgery": {
    "bindings": [],
    "claims": [],
    "defeaters": [],
    "cohorts": [
      {
        "id": "p605-ispy2-surgery-timing",
        "n": 1877,
        "description": "Van Hassel and colleagues studied 1877 people who underwent surgery after chemotherapy for high-risk breast cancer in I-SPY 2",
        "trial": "i-spy-2"
      },
      {
        "id": "p605-ispy2-surgery-timing-1",
        "description": "triple-negative breast cancer",
        "containedIn": "p605-ispy2-surgery-timing",
        "n": 651,
        "trial": "i-spy-2"
      },
      {
        "id": "p605-ispy2-surgery-timing-2",
        "description": "hormone receptor positive and HER2 negative breast cancer",
        "containedIn": "p605-ispy2-surgery-timing",
        "n": 811,
        "trial": "i-spy-2"
      },
      {
        "id": "p605-ispy2-surgery-timing-3",
        "description": "HER2 positive breast cancer",
        "containedIn": "p605-ispy2-surgery-timing",
        "n": 415,
        "trial": "i-spy-2"
      }
    ]
  },
  "metastatic-nsclc": {
    "bindings": [],
    "claims": [],
    "defeaters": [],
    "cohorts": [
      {
        "id": "p605-vax-on-third-lung",
        "n": 226,
        "description": "Fabbri and colleagues matched 204 people receiving first-line checkpoint inhibitors for metastatic non-small cell lung cancer in Vax-On-Third"
      }
    ]
  },
  "metastatic-tnbc": {
    "bindings": [],
    "claims": [],
    "defeaters": [],
    "cohorts": [
      {
        "id": "p605-punie-metastatic-tnbc",
        "n": 2004,
        "description": "Punie and colleagues followed 2004 people starting first-line treatment for metastatic triple-negative breast cancer in US electronic records"
      },
      {
        "id": "p605-punie-metastatic-tnbc1",
        "containedIn": "p605-punie-metastatic-tnbc",
        "description": "Second line",
        "n": 1030
      },
      {
        "id": "p605-punie-metastatic-tnbc2",
        "containedIn": "p605-punie-metastatic-tnbc1",
        "description": "Third line",
        "n": 524
      }
    ]
  }
} as const satisfies SliceAdditions;
export const pool605 = definePool({
  pool: 605, results: batch, designs, additions,
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.groupBasis === "single-group" ? "observational-rate" : "observational-comparison",
    uncontrolled: { when: () => true, note: "The researchers observed care without assigning these groups at random." },
  },
  readings: [
    ["40849380-wait-0-0-1", "ispy2-surgery-timing", "event-free-survival", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with breast cancer, the adjusted hazard ratio for recurrence or death with surgery 5 weeks after chemotherapy versus 1 to 4 weeks was 1.27 (95% CI 0.87 to 1.86)."],
    ["40849380-wait-0-0-2", "ispy2-surgery-timing", "event-free-survival", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with breast cancer, the adjusted hazard ratio for recurrence or death with surgery 6 to 8 weeks after chemotherapy versus 1 to 4 weeks was 1.27 (95% CI 0.87 to 1.85)."],
    ["40849380-wait-0-0-3", "ispy2-surgery-timing", "event-free-survival", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with breast cancer, the adjusted hazard ratio for recurrence or death with surgery at least 9 weeks after chemotherapy versus 1 to 4 weeks was 1.69 (95% CI 1.17 to 2.43)."],
    ["40849380-wait-0-1-1", "ispy2-surgery-timing", "local-recurrence", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with breast cancer, the adjusted hazard ratio for local recurrence with surgery 5 weeks after chemotherapy versus 1 to 4 weeks was 1.52 (95% CI 0.82 to 2.81)."],
    ["40849380-wait-0-1-2", "ispy2-surgery-timing", "local-recurrence", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with breast cancer, the adjusted hazard ratio for local recurrence with surgery 6 to 8 weeks after chemotherapy versus 1 to 4 weeks was 0.99 (95% CI 0.5 to 1.93)."],
    ["40849380-wait-0-1-3", "ispy2-surgery-timing", "local-recurrence", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with breast cancer, the adjusted hazard ratio for local recurrence with surgery at least 9 weeks after chemotherapy versus 1 to 4 weeks was 1.97 (95% CI 1.08 to 3.58)."],
    ["40849380-wait-1-0-1", "sub1", "event-free-survival", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with triple-negative breast cancer, the adjusted hazard ratio for recurrence or death with surgery 5 weeks after chemotherapy versus 1 to 4 weeks was 1.08 (95% CI 0.62 to 1.89)."],
    ["40849380-wait-1-0-2", "sub1", "event-free-survival", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with triple-negative breast cancer, the adjusted hazard ratio for recurrence or death with surgery 6 to 8 weeks after chemotherapy versus 1 to 4 weeks was 1.11 (95% CI 0.66 to 1.88)."],
    ["40849380-wait-1-0-3", "sub1", "event-free-survival", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with triple-negative breast cancer, the adjusted hazard ratio for recurrence or death with surgery at least 9 weeks after chemotherapy versus 1 to 4 weeks was 1.45 (95% CI 0.92 to 2.3)."],
    ["40849380-wait-1-1-1", "sub1", "local-recurrence", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with triple-negative breast cancer, the adjusted hazard ratio for local recurrence with surgery 5 weeks after chemotherapy versus 1 to 4 weeks was 0.86 (95% CI 0.33 to 2.23)."],
    ["40849380-wait-1-1-2", "sub1", "local-recurrence", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with triple-negative breast cancer, the adjusted hazard ratio for local recurrence with surgery 6 to 8 weeks after chemotherapy versus 1 to 4 weeks was 0.98 (95% CI 0.4 to 2.39)."],
    ["40849380-wait-1-1-3", "sub1", "local-recurrence", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with triple-negative breast cancer, the adjusted hazard ratio for local recurrence with surgery at least 9 weeks after chemotherapy versus 1 to 4 weeks was 2.12 (95% CI 1.05 to 4.29)."],
    ["40849380-wait-2-0-1", "sub2", "event-free-survival", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with hormone receptor positive and HER2 negative breast cancer, the adjusted hazard ratio for recurrence or death with surgery 5 weeks after chemotherapy versus 1 to 4 weeks was 1.51 (95% CI 0.87 to 2.64)."],
    ["40849380-wait-2-0-2", "sub2", "event-free-survival", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with hormone receptor positive and HER2 negative breast cancer, the adjusted hazard ratio for recurrence or death with surgery 6 to 8 weeks after chemotherapy versus 1 to 4 weeks was 1.61 (95% CI 0.94 to 2.78)."],
    ["40849380-wait-2-0-3", "sub2", "event-free-survival", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with hormone receptor positive and HER2 negative breast cancer, the adjusted hazard ratio for recurrence or death with surgery at least 9 weeks after chemotherapy versus 1 to 4 weeks was 2.19 (95% CI 1.29 to 3.73)."],
    ["40849380-wait-2-1-1", "sub2", "local-recurrence", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with hormone receptor positive and HER2 negative breast cancer, the adjusted hazard ratio for local recurrence with surgery 5 weeks after chemotherapy versus 1 to 4 weeks was 2.11 (95% CI 0.85 to 5.29)."],
    ["40849380-wait-2-1-2", "sub2", "local-recurrence", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with hormone receptor positive and HER2 negative breast cancer, the adjusted hazard ratio for local recurrence with surgery 6 to 8 weeks after chemotherapy versus 1 to 4 weeks was 0.61 (95% CI 0.19 to 1.94)."],
    ["40849380-wait-2-1-3", "sub2", "local-recurrence", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with hormone receptor positive and HER2 negative breast cancer, the adjusted hazard ratio for local recurrence with surgery at least 9 weeks after chemotherapy versus 1 to 4 weeks was 2.27 (95% CI 0.92 to 5.62)."],
    ["40849380-wait-3-0-1", "sub3", "event-free-survival", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with HER2 positive breast cancer, the adjusted hazard ratio for recurrence or death with surgery 5 weeks after chemotherapy versus 1 to 4 weeks was 1.79 (95% CI 0.82 to 3.9)."],
    ["40849380-wait-3-0-2", "sub3", "event-free-survival", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with HER2 positive breast cancer, the adjusted hazard ratio for recurrence or death with surgery 6 to 8 weeks after chemotherapy versus 1 to 4 weeks was 1.05 (95% CI 0.45 to 2.46)."],
    ["40849380-wait-3-0-3", "sub3", "event-free-survival", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with HER2 positive breast cancer, the adjusted hazard ratio for recurrence or death with surgery at least 9 weeks after chemotherapy versus 1 to 4 weeks was 1.3 (95% CI 0.54 to 3.13)."],
    ["40849380-wait-3-1-1", "sub3", "local-recurrence", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with HER2 positive breast cancer, the adjusted hazard ratio for local recurrence with surgery 5 weeks after chemotherapy versus 1 to 4 weeks was 2.24 (95% CI 0.57 to 8.72)."],
    ["40849380-wait-3-1-2", "sub3", "local-recurrence", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with HER2 positive breast cancer, the adjusted hazard ratio for local recurrence with surgery 6 to 8 weeks after chemotherapy versus 1 to 4 weeks was 1.61 (95% CI 0.37 to 6.94)."],
    ["40849380-wait-3-1-3", "sub3", "local-recurrence", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 cohort with HER2 positive breast cancer, the adjusted hazard ratio for local recurrence with surgery at least 9 weeks after chemotherapy versus 1 to 4 weeks was 1.92 (95% CI 0.41 to 8.93)."],
    ["40849380-rcb-0", "ispy2-surgery-timing", "event-free-survival", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups. Residual disease was measured at surgery.", "In Van Hassel’s I-SPY2 breast cancer cohort with substantial residual cancer, the adjusted hazard ratio for recurrence or death with surgery at least 9 weeks after chemotherapy versus 1 to 4 weeks was 2.04 (95% CI 1.32 to 3.16)."],
    ["40849380-rcb-1", "ispy2-surgery-timing", "local-recurrence", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups. Residual disease was measured at surgery.", "In Van Hassel’s I-SPY2 breast cancer cohort with substantial residual cancer, the adjusted hazard ratio for local recurrence with surgery at least 9 weeks after chemotherapy versus 1 to 4 weeks was 2.77 (95% CI 1.37 to 5.63)."],
    ["40849380-five-year-0", "ispy2-surgery-timing", "event-free-survival", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 breast cancer cohort, five-year event-free survival estimates were 86% for 526 people having surgery 1 to 4 weeks after chemotherapy and 73% for 436 waiting at least 9 weeks."],
    ["40849380-five-year-1", "ispy2-surgery-timing", "local-recurrence", "Surgery timing was observational. Tumour characteristics and response to chemotherapy differed between groups.", "In Van Hassel’s I-SPY2 breast cancer cohort, five-year local recurrence-free interval estimates were 95% for 526 people having surgery 1 to 4 weeks after chemotherapy and 87% for 436 waiting at least 9 weeks."],
    ["40563598-median-0", "vax-on-third-lung", "progression-free-survival", "Patients chose whether to receive a booster. Matching may leave differences in prognosis.", "In Fabbri’s Vax-On-Third cohort receiving first-line immunotherapy for metastatic non-small cell lung cancer, median progression-free survival was 7.5 months without a booster and 8.2 months with a booster among 102 people per group."],
    ["40563598-hr-0-0", "vax-on-third-lung", "progression-free-survival", "Patients chose whether to receive a booster. Matching may leave differences in prognosis.", "In Fabbri’s Vax-On-Third cohort receiving first-line immunotherapy for metastatic non-small cell lung cancer, the unadjusted hazard ratio for progression with a booster versus none was 0.88 (95% CI 0.66 to 1.18)."],
    ["40563598-hr-0-1", "vax-on-third-lung", "progression-free-survival", "Patients chose whether to receive a booster. Matching may leave differences in prognosis.", "In Fabbri’s Vax-On-Third cohort receiving first-line immunotherapy for metastatic non-small cell lung cancer, the adjusted hazard ratio for progression with a booster versus none was 0.92 (95% CI 0.65 to 1.29)."],
    ["40563598-median-1", "vax-on-third-lung", "overall-survival", "Patients chose whether to receive a booster. Matching may leave differences in prognosis.", "In Fabbri’s Vax-On-Third cohort receiving first-line immunotherapy for metastatic non-small cell lung cancer, median overall survival was 10.5 months without a booster and 13.8 months with a booster among 102 people per group."],
    ["40563598-hr-1-0", "vax-on-third-lung", "overall-survival", "Patients chose whether to receive a booster. Matching may leave differences in prognosis.", "In Fabbri’s Vax-On-Third cohort receiving first-line immunotherapy for metastatic non-small cell lung cancer, the unadjusted hazard ratio for death with a booster versus none was 0.81 (95% CI 0.59 to 1.09)."],
    ["40563598-hr-1-1", "vax-on-third-lung", "overall-survival", "Patients chose whether to receive a booster. Matching may leave differences in prognosis.", "In Fabbri’s Vax-On-Third cohort receiving first-line immunotherapy for metastatic non-small cell lung cancer, the adjusted hazard ratio for death with a booster versus none was 0.69 (95% CI 0.48 to 1.01)."],
    ["40563598-monotherapy-os", "vax-on-third-lung", "overall-survival", "Patients chose whether to receive a booster. Matching may leave differences in prognosis. This subgroup comparison cannot establish a difference between treatment subgroups.", "In Fabbri’s Vax-On-Third cohort receiving first-line immunotherapy for metastatic non-small cell lung cancer, the subgroup with high PD-L1 receiving immunotherapy alone had an unadjusted hazard ratio for death of 0.59 (95% CI 0.36 to 0.96) with a booster versus none."],
    ["40563598-monotherapy-median", "vax-on-third-lung", "overall-survival", "Patients chose whether to receive a booster. Matching may leave differences in prognosis.", "In Fabbri’s Vax-On-Third cohort receiving first-line immunotherapy for metastatic non-small cell lung cancer, median survival with high PD-L1 on immunotherapy alone was 9.7 months without a booster and 18.6 months with one (95% CI 13.5 to 23.6 months for the latter)."],
    ["40563598-patients", "vax-on-third-lung", "adverse-event", "Patients chose whether to receive a booster. Matching may leave differences in prognosis. The count pools both groups.", "In Fabbri’s Vax-On-Third cohort receiving first-line immunotherapy for metastatic non-small cell lung cancer, 64 of 204 matched patients experienced immune side effects."],
    ["40563598-events-0", "vax-on-third-lung", "adverse-event", "Patients chose whether to receive a booster. Matching may leave differences in prognosis. The totals count events and can include the same person twice.", "In Fabbri’s Vax-On-Third cohort receiving first-line immunotherapy for metastatic non-small cell lung cancer, the table records 37 any grade immune side effects without a booster and 35 with a booster in groups of 102."],
    ["40563598-toxicity-0", "vax-on-third-lung", "adverse-event", "Patients chose whether to receive a booster. Matching may leave differences in prognosis.", "In Fabbri’s Vax-On-Third cohort receiving first-line immunotherapy for metastatic non-small cell lung cancer, the adjusted hazard ratio for any grade immune side effects with a booster versus none was 0.91 (95% CI 0.43 to 1.91)."],
    ["40563598-events-1", "vax-on-third-lung", "adverse-event", "Patients chose whether to receive a booster. Matching may leave differences in prognosis. The totals count events and can include the same person twice.", "In Fabbri’s Vax-On-Third cohort receiving first-line immunotherapy for metastatic non-small cell lung cancer, the table records 33 grade 1 to 2 immune side effects without a booster and 25 with a booster in groups of 102."],
    ["40563598-toxicity-1", "vax-on-third-lung", "adverse-event", "Patients chose whether to receive a booster. Matching may leave differences in prognosis.", "In Fabbri’s Vax-On-Third cohort receiving first-line immunotherapy for metastatic non-small cell lung cancer, the adjusted hazard ratio for grade 1 to 2 immune side effects with a booster versus none was 0.6 (95% CI 0.27 to 1.37)."],
    ["40563598-events-2", "vax-on-third-lung", "adverse-event", "Patients chose whether to receive a booster. Matching may leave differences in prognosis. The totals count events and can include the same person twice.", "In Fabbri’s Vax-On-Third cohort receiving first-line immunotherapy for metastatic non-small cell lung cancer, the table records 4 grade 3 immune side effects without a booster and 10 with a booster in groups of 102."],
    ["40563598-toxicity-2", "vax-on-third-lung", "adverse-event", "Patients chose whether to receive a booster. Matching may leave differences in prognosis.", "In Fabbri’s Vax-On-Third cohort receiving first-line immunotherapy for metastatic non-small cell lung cancer, the adjusted hazard ratio for grade 3 immune side effects with a booster versus none was 4.16 (95% CI 0.81 to 21.33)."],
    ["40163689-line-1-0", "punie-metastatic-tnbc", "overall-survival", "Records can miss care elsewhere. The analysis selected people with documented treatment.", "In Punie’s US cohort starting treatment for metastatic triple-negative breast cancer, median survival from the start of the first line was 11.3 months (95% CI 10.7 to 12)."],
    ["40163689-line-2-0", "later", "overall-survival", "Records can miss care elsewhere. The analysis selected people with documented treatment.", "In Punie’s US cohort starting treatment for metastatic triple-negative breast cancer, median survival from the start of the second line was 9.7 months (95% CI 9.1 to 10.4)."],
    ["40163689-line-3-0", "later", "overall-survival", "Records can miss care elsewhere. The analysis selected people with documented treatment.", "In Punie’s US cohort starting treatment for metastatic triple-negative breast cancer, median survival from the start of the third line was 7.9 months (95% CI 7 to 9)."],
    ["40163689-era-os", "punie-metastatic-tnbc", "overall-survival", "Records can miss care elsewhere. The analysis selected people with documented treatment. Many aspects of care changed over time.", "In Punie’s US cohort starting treatment for metastatic triple-negative breast cancer, median survival was 10.9 months in the earlier group and 11.9 months in the later group (95% CI 10.7 to 13.1 months for the latter)."],
    ["40163689-era-hr", "punie-metastatic-tnbc", "overall-survival", "Records can miss care elsewhere. The analysis selected people with documented treatment. Calendar period cannot isolate a drug effect.", "In Punie’s US cohort starting treatment for metastatic triple-negative breast cancer, the adjusted hazard ratio for death for later versus earlier diagnoses was 0.87 (95% CI 0.78 to 0.96)."],
    ["40163689-status-0", "punie-metastatic-tnbc", "overall-survival", "Records can miss care elsewhere. The analysis selected people with documented treatment. Only patients with recorded status contribute.", "In Punie’s US cohort starting treatment for metastatic triple-negative breast cancer, median survival in the ECOG at least 2 group was 5.7 months (95% CI 4.4 to 7)."],
    ["40163689-status-1", "punie-metastatic-tnbc", "overall-survival", "Records can miss care elsewhere. The analysis selected people with documented treatment. Only patients with recorded status contribute.", "In Punie’s US cohort starting treatment for metastatic triple-negative breast cancer, median survival in the ECOG 0 to 1 group was 12.2 months (95% CI 11.3 to 13.1)."],
    ["40163689-status-2", "punie-metastatic-tnbc", "overall-survival", "Records can miss care elsewhere. The analysis selected people with documented treatment. Only patients with recorded status contribute.", "In Punie’s US cohort starting treatment for metastatic triple-negative breast cancer, median survival in the PD-L1 positive group was 15.1 months (95% CI 10.7 to 21.4)."],
    ["40163689-status-3", "punie-metastatic-tnbc", "overall-survival", "Records can miss care elsewhere. The analysis selected people with documented treatment. Only patients with recorded status contribute.", "In Punie’s US cohort starting treatment for metastatic triple-negative breast cancer, median survival in the PD-L1 negative group was 10.1 months (95% CI 7.8 to 11.3)."],
    ["40163689-received-second", "punie-metastatic-tnbc", "treatment-received", "Records can miss care elsewhere. The analysis selected people with documented treatment.", "In Punie’s US cohort starting treatment for metastatic triple-negative breast cancer, 1030 of 2004 patients had a second line of treatment recorded."],
    ["40163689-received-third", "punie-metastatic-tnbc", "treatment-received", "Records can miss care elsewhere. The analysis selected people with documented treatment.", "In Punie’s US cohort starting treatment for metastatic triple-negative breast cancer, 524 of 2004 patients had a third line of treatment recorded."],
  ],
});
