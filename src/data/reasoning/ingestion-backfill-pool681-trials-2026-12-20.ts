import batch from "../paper-results-fulltext-pool681-trials-2026-12-20.json";
import { definePool, DEFAULT_RULES, descriptiveAnalysis } from "./ingestion-pool";

// The bevacizumab model parameters have no clinical outcome equivalent.
export const pool681 = definePool({
  pool: 681, results: batch,
  designs: {
    hcc: { slice: "hcc-treatment", population: { cancer: "hcc", hccSetting: ["unresectable-first-line"] },
      intervention: ["lenvatinib"], comparator: ["sorafenib"], comparatorKind: "active" },
    gm: { slice: "colon-adjuvant", population: { cancer: "colorectal", clinicalStage: ["II", "III"], phase: ["adjuvant-after-primary-surgery"] },
      intervention: [{ kind: "strategy", id: "gm1-neuroprotection" }], comparator: [], comparatorKind: "placebo", regimen: "GM1 or placebo during adjuvant oxaliplatin" },
    rt: { slice: "breast-radiotherapy", population: { cancer: "breast-cancer", phase: ["adjuvant-after-primary-surgery"] },
      intervention: [{ kind: "strategy", id: "synchronous-chemoradiotherapy" }],
      comparator: [{ kind: "strategy", id: "sequential-chemoradiotherapy" }], comparatorKind: "active" },
  },
  additions: {
  "hcc-treatment": {
    "cohorts": [
      {
        "id": "p681-31720835",
        "trial": "reflect",
        "n": 168,
        "description": "REFLECT participants in Japan with unresectable hepatocellular carcinoma",
        "containedIn": "hcc-reflect"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "colon-adjuvant": {
    "cohorts": [
      {
        "id": "p681-31724334",
        "trial": "gm1-oxaliplatin",
        "n": 196,
        "description": "Wang and colleagues, stage II or III colorectal cancer receiving adjuvant oxaliplatin"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "breast-radiotherapy": {
    "cohorts": [
      {
        "id": "p681-31785830",
        "trial": "secrab",
        "n": 2296,
        "description": "SECRAB, early invasive breast cancer after surgery",
        "containedIn": "p570-secrab-itt"
      },
      {
        "id": "p681-anthracycline-cmf",
        "trial": "secrab",
        "n": 1041,
        "description": "SECRAB, early invasive breast cancer after surgery, Anthracycline-CMF",
        "containedIn": "p681-31785830"
      },
      {
        "id": "p681-cmf",
        "trial": "secrab",
        "n": 1244,
        "description": "SECRAB, early invasive breast cancer after surgery, CMF",
        "containedIn": "p681-31785830"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  }
},
  readings: [
  [
    "31720835-inv-os-effect",
    "hcc",
    "overall-survival",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons. The confidence interval crosses no effect.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, lenvatinib versus sorafenib had a hazard ratio for overall survival of 0.9 (95% CI 0.62 to 1.29)."
  ],
  [
    "31720835-inv-pfs-effect",
    "hcc",
    "progression-free-survival",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, lenvatinib versus sorafenib had a hazard ratio for progression-free survival by investigator mRECIST of 0.63 (95% CI 0.44 to 0.9)."
  ],
  [
    "31720835-inv-orr-effect",
    "hcc",
    "objective-response",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, lenvatinib versus sorafenib had an odds ratio for objective response by investigator mRECIST of 7.03 (95% CI 2.46 to 20.09)."
  ],
  [
    "31720835-central-pfs-effect",
    "hcc",
    "progression-free-survival",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, lenvatinib versus sorafenib had a hazard ratio for progression-free survival by masked independent mRECIST of 0.57 (95% CI 0.38 to 0.86)."
  ],
  [
    "31720835-central-orr-effect",
    "hcc",
    "objective-response",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, lenvatinib versus sorafenib had an odds ratio for objective response by masked independent mRECIST of 5.31 (95% CI 2.54 to 11.11)."
  ],
  [
    "31720835-recist-pfs-effect",
    "hcc",
    "progression-free-survival",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, lenvatinib versus sorafenib had a hazard ratio for progression-free survival by masked independent RECIST 1.1 of 0.58 (95% CI 0.39 to 0.87)."
  ],
  [
    "31720835-recist-orr-effect",
    "hcc",
    "objective-response",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, lenvatinib versus sorafenib had an odds ratio for objective response by masked independent RECIST 1.1 of 3.54 (95% CI 1.42 to 8.92)."
  ],
  [
    "31720835-ae-0-0",
    "hcc",
    "adverse-event",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, the counts for treatment-related adverse events of any grade were 81 of 81 with lenvatinib and 87 of 87 with sorafenib."
  ],
  [
    "31720835-ae-0-2",
    "hcc",
    "adverse-event",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, the counts for treatment-related adverse events of grade 3 or higher were 51 of 81 with lenvatinib and 60 of 87 with sorafenib."
  ],
  [
    "31720835-ae-1-0",
    "hcc",
    "adverse-event",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, the counts for palmar-plantar erythrodysaesthesia syndrome of any grade were 42 of 81 with lenvatinib and 64 of 87 with sorafenib."
  ],
  [
    "31720835-ae-1-2",
    "hcc",
    "adverse-event",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, the counts for palmar-plantar erythrodysaesthesia syndrome of grade 3 or higher were 6 of 81 with lenvatinib and 15 of 87 with sorafenib."
  ],
  [
    "31720835-ae-2-0",
    "hcc",
    "adverse-event",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, the counts for hypertension of any grade were 40 of 81 with lenvatinib and 42 of 87 with sorafenib."
  ],
  [
    "31720835-ae-2-2",
    "hcc",
    "adverse-event",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, the counts for hypertension of grade 3 or higher were 26 of 81 with lenvatinib and 23 of 87 with sorafenib."
  ],
  [
    "31720835-ae-3-0",
    "hcc",
    "adverse-event",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, the counts for decreased appetite of any grade were 39 of 81 with lenvatinib and 15 of 87 with sorafenib."
  ],
  [
    "31720835-ae-3-2",
    "hcc",
    "adverse-event",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, the counts for decreased appetite of grade 3 or higher were 6 of 81 with lenvatinib and 0 of 87 with sorafenib."
  ],
  [
    "31720835-ae-4-0",
    "hcc",
    "adverse-event",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, the counts for proteinuria of any grade were 37 of 81 with lenvatinib and 19 of 87 with sorafenib."
  ],
  [
    "31720835-ae-4-2",
    "hcc",
    "adverse-event",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, the counts for proteinuria of grade 3 or higher were 7 of 81 with lenvatinib and 1 of 87 with sorafenib."
  ],
  [
    "31720835-ae-5-0",
    "hcc",
    "adverse-event",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, the counts for dysphonia of any grade were 35 of 81 with lenvatinib and 21 of 87 with sorafenib."
  ],
  [
    "31720835-ae-5-2",
    "hcc",
    "adverse-event",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, the counts for dysphonia of grade 3 or higher were 0 of 81 with lenvatinib and 0 of 87 with sorafenib."
  ],
  [
    "31720835-ae-6-0",
    "hcc",
    "adverse-event",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, the counts for hypothyroidism of any grade were 33 of 81 with lenvatinib and 4 of 87 with sorafenib."
  ],
  [
    "31720835-ae-6-2",
    "hcc",
    "adverse-event",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, the counts for hypothyroidism of grade 3 or higher were 0 of 81 with lenvatinib and 0 of 87 with sorafenib."
  ],
  [
    "31720835-ae-7-0",
    "hcc",
    "adverse-event",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, the counts for diarrhoea of any grade were 30 of 81 with lenvatinib and 32 of 87 with sorafenib."
  ],
  [
    "31720835-ae-7-2",
    "hcc",
    "adverse-event",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, the counts for diarrhoea of grade 3 or higher were 3 of 81 with lenvatinib and 2 of 87 with sorafenib."
  ],
  [
    "31720835-ae-8-0",
    "hcc",
    "adverse-event",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, the counts for alopecia of any grade were 5 of 81 with lenvatinib and 32 of 87 with sorafenib."
  ],
  [
    "31720835-ae-8-2",
    "hcc",
    "adverse-event",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, the counts for alopecia of grade 3 or higher were 0 of 81 with lenvatinib and 0 of 87 with sorafenib."
  ],
  [
    "31720835-ae-9-0",
    "hcc",
    "adverse-event",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, the counts for decreased platelet count of any grade were 23 of 81 with lenvatinib and 16 of 87 with sorafenib."
  ],
  [
    "31720835-ae-9-2",
    "hcc",
    "adverse-event",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, the counts for decreased platelet count of grade 3 or higher were 6 of 81 with lenvatinib and 9 of 87 with sorafenib."
  ],
  [
    "31720835-ae-10-0",
    "hcc",
    "adverse-event",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, the counts for peripheral oedema of any grade were 18 of 81 with lenvatinib and 5 of 87 with sorafenib."
  ],
  [
    "31720835-ae-10-2",
    "hcc",
    "adverse-event",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, the counts for peripheral oedema of grade 3 or higher were 1 of 81 with lenvatinib and 0 of 87 with sorafenib."
  ],
  [
    "31720835-dose-2",
    "hcc",
    "treatment-discontinuation",
    "The Japanese subgroup was small and the authors did not adjust for multiple comparisons.",
    "In the Japanese REFLECT subgroup with unresectable liver cancer, 11.1% on lenvatinib and 12.6% on sorafenib stopped treatment because of adverse drug reactions."
  ],
  [
    "31724334-neuro",
    "gm",
    "adverse-event",
    "The trial missed its primary endpoint of preventing cumulative nerve toxicity. The acute symptoms were assessed separately.",
    "In the Wang trial of adjuvant oxaliplatin for colorectal cancer, grade 2 or worse cumulative nerve toxicity affected 33.7% with GM1 and 31.6% with placebo (P = 0.76)."
  ],
  [
    "31724334-dfs-hr",
    "gm",
    "disease-free-survival",
    "The trial missed its primary endpoint of preventing cumulative nerve toxicity. The acute symptoms were assessed separately. The confidence interval crosses no effect.",
    "In the Wang trial of adjuvant oxaliplatin for colorectal cancer, GM1 versus placebo had a hazard ratio for disease-free survival of 0.59 (95% CI 0.27 to 1.3)."
  ],
  [
    "31785830-hr-0",
    "rt",
    "local-recurrence",
    "The trial used older chemotherapy schedules. The protocol did not specify how to define local recurrence.",
    "In SECRAB for early breast cancer, synchronous versus sequential chemoradiotherapy had a hazard ratio for local recurrence of 0.62 (95% CI 0.43 to 0.9)."
  ],
  [
    "31785830-hr-1",
    "rt",
    "locoregional-recurrence",
    "The trial used older chemotherapy schedules. The protocol did not specify how to define local recurrence.",
    "In SECRAB for early breast cancer, synchronous versus sequential chemoradiotherapy had a hazard ratio for locoregional in-field recurrence of 0.63 (95% CI 0.44 to 0.91)."
  ],
  [
    "31785830-hr-2",
    "rt",
    "local-recurrence",
    "This subgroup comparison does not establish that the effect varies by regimen.",
    "In SECRAB for early breast cancer among people receiving Anthracycline-CMF, synchronous versus sequential chemoradiotherapy had a hazard ratio for local recurrence of 0.48 (95% CI 0.26 to 0.88)."
  ],
  [
    "31785830-hr-3",
    "rt",
    "local-recurrence",
    "This subgroup comparison does not establish that the effect varies by regimen. The confidence interval crosses no effect.",
    "In SECRAB for early breast cancer among people receiving CMF, synchronous versus sequential chemoradiotherapy had a hazard ratio for local recurrence of 0.7 (95% CI 0.44 to 1.13)."
  ],
  [
    "31785830-hr-5",
    "rt",
    "disease-free-survival",
    "The trial used older chemotherapy schedules. The protocol did not specify how to define local recurrence. The confidence interval crosses no effect.",
    "In SECRAB for early breast cancer, synchronous versus sequential chemoradiotherapy had a hazard ratio for disease-free survival of 1 (95% CI 0.87 to 1.14)."
  ],
  [
    "31785830-hr-6",
    "rt",
    "overall-survival",
    "The trial used older chemotherapy schedules. The protocol did not specify how to define local recurrence. The confidence interval crosses no effect.",
    "In SECRAB for early breast cancer, synchronous versus sequential chemoradiotherapy had a hazard ratio for overall survival of 1.02 (95% CI 0.87 to 1.19)."
  ],
  [
    "31785830-hr-7",
    "rt",
    "disease-free-survival",
    "This subgroup comparison does not establish that the effect varies by regimen. The survival analysis was unplanned. The confidence interval crosses no effect.",
    "In SECRAB for early breast cancer among people receiving Anthracycline-CMF, synchronous versus sequential chemoradiotherapy had a hazard ratio for disease-free survival of 0.86 (95% CI 0.7 to 1.06)."
  ],
  [
    "31785830-hr-8",
    "rt",
    "overall-survival",
    "This subgroup comparison does not establish that the effect varies by regimen. The survival analysis was unplanned. The confidence interval crosses no effect.",
    "In SECRAB for early breast cancer among people receiving Anthracycline-CMF, synchronous versus sequential chemoradiotherapy had a hazard ratio for overall survival of 0.85 (95% CI 0.66 to 1.08)."
  ],
  [
    "31785830-local-5",
    "rt",
    "local-recurrence",
    "The trial used older chemotherapy schedules. The protocol did not specify how to define local recurrence.",
    "In SECRAB for early breast cancer, local recurrence at 5 years was 2.7% with synchronous chemoradiotherapy (95% CI 1.9 to 3.9) versus 5.1% with sequential treatment (95% CI 3.9 to 6.6)."
  ],
  [
    "31785830-local-6",
    "rt",
    "local-recurrence",
    "The trial used older chemotherapy schedules. The protocol did not specify how to define local recurrence.",
    "In SECRAB for early breast cancer, local recurrence at 10 years was 4.6% with synchronous chemoradiotherapy (95% CI 3.5 to 6.2) versus 7.1% with sequential treatment (95% CI 5.7 to 8.9)."
  ],
  [
    "31785830-local-8",
    "rt",
    "locoregional-recurrence",
    "The trial used older chemotherapy schedules. The protocol did not specify how to define local recurrence.",
    "In SECRAB for early breast cancer, locoregional in-field recurrence at 5 years was 2.8% with synchronous chemoradiotherapy (95% CI 2.0 to 4.0) versus 5.2% with sequential treatment (95% CI 4.0 to 6.7)."
  ],
  [
    "31785830-local-9",
    "rt",
    "locoregional-recurrence",
    "The trial used older chemotherapy schedules. The protocol did not specify how to define local recurrence.",
    "In SECRAB for early breast cancer, locoregional in-field recurrence at 10 years was 4.8% with synchronous chemoradiotherapy (95% CI 3.6 to 6.4) versus 7.3% with sequential treatment (95% CI 5.8 to 9.1)."
  ],
  [
    "31785830-skin",
    "rt",
    "adverse-event",
    "The trial used older chemotherapy schedules. The protocol did not specify how to define local recurrence.",
    "In SECRAB for early breast cancer, moderate or severe acute skin reactions affected 275 patients (24.0%) with synchronous chemoradiotherapy and 166 (14.8%) with sequential treatment."
  ]
],
  rules: {
    ...DEFAULT_RULES,
    kind: r => r.endpointType === "safety" ? "safety" : descriptiveAnalysis(r) || r.subgroup ? "rate" : "effect",
  },
});
