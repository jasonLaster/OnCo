import batch from "../paper-results-fulltext-pool601-breast-2026-12-19.json";
import { definePool } from "./ingestion-pool";

export const pool601 = definePool({
  pool: 601, results: batch,
  additions: {
  "tnbc-residual": {
    "cohorts": [
      {
        "id": "p41502924",
        "description": "Wang and colleagues studied early triple-negative breast cancer at eight centres in China",
        "n": 62
      },
      {
        "id": "p41259056",
        "description": "Satterfield and colleagues reviewed stage II or III triple-negative or hormone receptor-low breast cancer at one centre",
        "n": 92
      },
      {
        "id": "p41502924-nodal",
        "n": 9,
        "description": "cTRIO with N3 disease",
        "containedIn": "p41502924"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  },
  "metastatic-tnbc": {
    "cohorts": [
      {
        "id": "p41203648",
        "description": "Ni and colleagues reviewed four centres treating hormone receptor-negative, HER2-low metastatic breast cancer",
        "n": 64
      },
      {
        "id": "p40532362",
        "description": "Tarantino and colleagues analysed US health records for people with metastatic breast cancer starting trastuzumab deruxtecan",
        "n": 1490
      },
      {
        "id": "p40532362-pos",
        "n": 884,
        "description": "Tarantino, HER2-positive metastatic breast cancer",
        "containedIn": "p40532362"
      },
      {
        "id": "p40532362-hr",
        "n": 487,
        "description": "Tarantino, hormone receptor-positive, HER2-negative metastatic breast cancer",
        "containedIn": "p40532362"
      },
      {
        "id": "p40532362-tn",
        "n": 119,
        "description": "Tarantino, triple-negative metastatic breast cancer",
        "containedIn": "p40532362"
      },
      {
        "id": "p40532362-brca",
        "n": 1098,
        "description": "Tarantino, known BRCA status",
        "containedIn": "p40532362"
      },
      {
        "id": "p40532362-pdl",
        "n": 149,
        "description": "Tarantino, known PDL status",
        "containedIn": "p40532362"
      }
    ],
    "bindings": [],
    "claims": [],
    "defeaters": []
  }
},
  designs: {
  "41502924": {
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
      "tislelizumab",
      "nab-paclitaxel",
      "carboplatin"
    ],
    "comparator": [],
    "comparatorKind": "none"
  },
  "41259056": {
    "slice": "tnbc-residual",
    "population": {
      "cancer": "breast-cancer",
      "phase": [
        "neoadjuvant"
      ]
    },
    "intervention": [
      "carboplatin",
      "paclitaxel",
      "pembrolizumab",
      "doxorubicin",
      "cyclophosphamide"
    ],
    "comparator": [
      "carboplatin",
      "paclitaxel",
      "pembrolizumab",
      "doxorubicin",
      "cyclophosphamide"
    ],
    "comparatorKind": "active",
    "regimen": "Weekly versus three-weekly carboplatin with paclitaxel and pembrolizumab followed by dose-dense doxorubicin and cyclophosphamide with pembrolizumab"
  },
  "41203648": {
    "slice": "metastatic-tnbc",
    "population": {
      "cancer": "breast-cancer",
      "receptorStatus": [
        "triple-negative"
      ],
      "clinicalStage": [
        "IV"
      ],
      "her2LowStatus": [
        "her2-low"
      ]
    },
    "intervention": [
      "trastuzumab-deruxtecan"
    ],
    "comparator": [],
    "comparatorKind": "none"
  },
  "40532362": {
    "slice": "metastatic-tnbc",
    "population": {
      "cancer": "breast-cancer",
      "clinicalStage": [
        "IV"
      ]
    },
    "intervention": [
      "trastuzumab-deruxtecan"
    ],
    "comparator": [],
    "comparatorKind": "none"
  },
  "p40532362-pos": {
    "slice": "metastatic-tnbc",
    "population": {
      "cancer": "breast-cancer",
      "clinicalStage": [
        "IV"
      ],
      "receptorStatus": [
        "her2-positive"
      ]
    },
    "intervention": [
      "trastuzumab-deruxtecan"
    ],
    "comparator": [],
    "comparatorKind": "none"
  },
  "p40532362-hr": {
    "slice": "metastatic-tnbc",
    "population": {
      "cancer": "breast-cancer",
      "clinicalStage": [
        "IV"
      ],
      "receptorStatus": [
        "hr-positive-her2-negative"
      ]
    },
    "intervention": [
      "trastuzumab-deruxtecan"
    ],
    "comparator": [],
    "comparatorKind": "none"
  },
  "p40532362-tn": {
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
      "trastuzumab-deruxtecan"
    ],
    "comparator": [],
    "comparatorKind": "none"
  }
},
  readings: [
  [
    "p41502924-pcr",
    "41502924",
    "pathologic-complete-response",
    "This open-label phase II study used a historical benchmark. Everyone received the combination.",
    "In cTRIO, among 62 women with early triple-negative breast cancer given tislelizumab, nab-paclitaxel and carboplatin before surgery, 35 had no invasive cancer in the breast or nodes."
  ],
  [
    "p41502924-strict",
    "41502924",
    "pathologic-complete-response",
    "This open-label phase II study used a historical benchmark. Everyone received the combination.",
    "In cTRIO, among 62 women with early triple-negative breast cancer given tislelizumab, nab-paclitaxel and carboplatin before surgery, 27 had no residual cancer, including in situ disease, in the breast or nodes."
  ],
  [
    "p41502924-orr",
    "41502924",
    "objective-response",
    "This open-label phase II study used a historical benchmark. Everyone received the combination.",
    "In cTRIO, among 62 women with early triple-negative breast cancer given tislelizumab, nab-paclitaxel and carboplatin before surgery, 48 had a complete or partial response before surgery."
  ],
  [
    "p41502924-efs",
    "41502924",
    "event-free-survival",
    "This open-label phase II study used a historical benchmark. Everyone received the combination.",
    "In cTRIO, among 62 women with early triple-negative breast cancer given tislelizumab, nab-paclitaxel and carboplatin before surgery, estimated three-year event-free survival was 82.2% from treatment start. Adjuvant tislelizumab was planned."
  ],
  [
    "p41502924-os",
    "41502924",
    "overall-survival",
    "This open-label phase II study used a historical benchmark. Everyone received the combination.",
    "In cTRIO, among 62 women with early triple-negative breast cancer given tislelizumab, nab-paclitaxel and carboplatin before surgery, estimated three-year overall survival was 87.7% from treatment start. Adjuvant tislelizumab was planned."
  ],
  [
    "p41502924-trae",
    "41502924",
    "adverse-event",
    "This open-label phase II study used a historical benchmark. Everyone received the combination.",
    "In cTRIO, among 62 women with early triple-negative breast cancer given tislelizumab, nab-paclitaxel and carboplatin before surgery, 39 had severe or worse treatment-related side effects across the study. The abstract gives a lower count."
  ],
  [
    "p41502924-irae",
    "41502924",
    "adverse-event",
    "This open-label phase II study used a historical benchmark. Everyone received the combination.",
    "In cTRIO, among 62 women with early triple-negative breast cancer given tislelizumab, nab-paclitaxel and carboplatin before surgery, 3 had severe or worse immune-related side effects across the study."
  ],
  [
    "p41259056-pcr",
    "41259056",
    "pathologic-complete-response",
    "This retrospective study included only people treated and operated on at one centre. Tumour grade and pembrolizumab exposure differed between schedules.",
    "In Satterfield’s modified KEYNOTE-522 cohort with early triple-negative or hormone receptor-low breast cancer, pathological complete response at surgery was recorded in 24 of 51 people on weekly carboplatin and 29 of 41 on three-weekly carboplatin."
  ],
  [
    "p41259056-neut",
    "41259056",
    "adverse-event",
    "This retrospective study included only people treated and operated on at one centre. Tumour grade and pembrolizumab exposure differed between schedules.",
    "In Satterfield’s modified KEYNOTE-522 cohort with early triple-negative or hormone receptor-low breast cancer, grade 3 or 4 neutropenia during carboplatin, paclitaxel and pembrolizumab was recorded in 21 of 51 people on weekly carboplatin and 20 of 41 on three-weekly carboplatin."
  ],
  [
    "p41259056-ac",
    "41259056",
    "adverse-event",
    "This retrospective study included only people treated and operated on at one centre. Tumour grade and pembrolizumab exposure differed between schedules.",
    "In Satterfield’s modified KEYNOTE-522 cohort with early triple-negative or hormone receptor-low breast cancer, grade 3 or 4 neutropenia during doxorubicin and cyclophosphamide was recorded in 14 of 51 people on weekly carboplatin and 8 of 41 on three-weekly carboplatin."
  ],
  [
    "p41259056-hsr",
    "41259056",
    "adverse-event",
    "This retrospective study included only people treated and operated on at one centre. Tumour grade and pembrolizumab exposure differed between schedules.",
    "In Satterfield’s modified KEYNOTE-522 cohort with early triple-negative or hormone receptor-low breast cancer, infusion hypersensitivity reaction was recorded in 10 of 51 people on weekly carboplatin and 2 of 41 on three-weekly carboplatin."
  ],
  [
    "p41259056-chemo",
    "41259056",
    "adverse-event",
    "This retrospective study included only people treated and operated on at one centre. Tumour grade and pembrolizumab exposure differed between schedules.",
    "In Satterfield’s modified KEYNOTE-522 cohort with early triple-negative or hormone receptor-low breast cancer, delay longer than a week due to carboplatin or paclitaxel toxicity was recorded in 12 of 51 people on weekly carboplatin and 10 of 41 on three-weekly carboplatin."
  ],
  [
    "p41259056-immune",
    "41259056",
    "adverse-event",
    "This retrospective study included only people treated and operated on at one centre. Tumour grade and pembrolizumab exposure differed between schedules.",
    "In Satterfield’s modified KEYNOTE-522 cohort with early triple-negative or hormone receptor-low breast cancer, delay longer than a week due to pembrolizumab toxicity was recorded in 12 of 51 people on weekly carboplatin and 6 of 41 on three-weekly carboplatin."
  ],
  [
    "p41259056-dose",
    "41259056",
    "adverse-event",
    "This retrospective study included only people treated and operated on at one centre. Tumour grade and pembrolizumab exposure differed between schedules.",
    "In Satterfield’s modified KEYNOTE-522 cohort with early triple-negative or hormone receptor-low breast cancer, carboplatin or paclitaxel dose reduction due to toxicity was recorded in 18 of 51 people on weekly carboplatin and 11 of 41 on three-weekly carboplatin."
  ],
  [
    "p41203648-orr",
    "41203648",
    "objective-response",
    "This retrospective cohort required measurable disease and available response assessments. Small subgroups and prior treatments limit comparisons.",
    "In Ni’s cohort of 64 women with hormone receptor-negative, HER2-low metastatic breast cancer treated with trastuzumab deruxtecan, 23 had a partial response."
  ],
  [
    "p41203648-ae",
    "41203648",
    "adverse-event",
    "This retrospective cohort required measurable disease and available response assessments. Small subgroups and prior treatments limit comparisons.",
    "In Ni’s cohort of 64 women with hormone receptor-negative, HER2-low metastatic breast cancer treated with trastuzumab deruxtecan, 14.1% had severe or life-threatening adverse events."
  ],
  [
    "p41203648-stop",
    "41203648",
    "treatment-discontinuation",
    "This retrospective cohort required measurable disease and available response assessments. Small subgroups and prior treatments limit comparisons.",
    "In Ni’s cohort of 64 women with hormone receptor-negative, HER2-low metastatic breast cancer treated with trastuzumab deruxtecan, 2 stopped treatment because of severe or life-threatening side effects."
  ],
  [
    "p41203648-ild",
    "41203648",
    "adverse-event",
    "This retrospective cohort required measurable disease and available response assessments. Small subgroups and prior treatments limit comparisons.",
    "In Ni’s cohort of 64 women with hormone receptor-negative, HER2-low metastatic breast cancer treated with trastuzumab deruxtecan, 4.7% developed drug-related interstitial lung disease."
  ],
  [
    "p41203648-all-pfs",
    "41203648",
    "progression-free-survival",
    "This retrospective cohort required measurable disease and available response assessments. Small subgroups and prior treatments limit comparisons.",
    "In Ni’s cohort of 64 women with hormone receptor-negative, HER2-low metastatic breast cancer treated with trastuzumab deruxtecan, median real-world progression-free survival was 5 months."
  ],
  [
    "p41203648-all-os",
    "41203648",
    "overall-survival",
    "This retrospective cohort required measurable disease and available response assessments. Small subgroups and prior treatments limit comparisons.",
    "In Ni’s cohort of 64 women with hormone receptor-negative, HER2-low metastatic breast cancer treated with trastuzumab deruxtecan, median overall survival was 14.9 months."
  ],
  [
    "p41203648-ihc-pfs",
    "41203648",
    "progression-free-survival",
    "This retrospective cohort required measurable disease and available response assessments. Small subgroups and prior treatments limit comparisons.",
    "In Ni’s cohort of 64 women with hormone receptor-negative, HER2-low metastatic breast cancer treated with trastuzumab deruxtecan, median real-world progression-free survival was 6 months versus 3.9 months (IHC 2+ versus IHC 1+)."
  ],
  [
    "p41203648-ihc-os",
    "41203648",
    "overall-survival",
    "This retrospective cohort required measurable disease and available response assessments. Small subgroups and prior treatments limit comparisons.",
    "In Ni’s cohort of 64 women with hormone receptor-negative, HER2-low metastatic breast cancer treated with trastuzumab deruxtecan, median overall survival was 18.1 months versus 14 months (IHC 2+ versus IHC 1+)."
  ],
  [
    "p41203648-brain-pfs",
    "41203648",
    "progression-free-survival",
    "This retrospective cohort required measurable disease and available response assessments. Small subgroups and prior treatments limit comparisons.",
    "In Ni’s cohort of 64 women with hormone receptor-negative, HER2-low metastatic breast cancer treated with trastuzumab deruxtecan, median real-world progression-free survival was 3.6 months versus 5.6 months (Brain metastases versus No brain metastases)."
  ],
  [
    "p41203648-brain-os",
    "41203648",
    "overall-survival",
    "This retrospective cohort required measurable disease and available response assessments. Small subgroups and prior treatments limit comparisons.",
    "In Ni’s cohort of 64 women with hormone receptor-negative, HER2-low metastatic breast cancer treated with trastuzumab deruxtecan, median overall survival was 8.6 months versus 15.7 months (Brain metastases versus No brain metastases)."
  ],
  [
    "p41203648-prior-pfs",
    "41203648",
    "progression-free-survival",
    "This retrospective cohort required measurable disease and available response assessments. Small subgroups and prior treatments limit comparisons.",
    "In Ni’s cohort of 64 women with hormone receptor-negative, HER2-low metastatic breast cancer treated with trastuzumab deruxtecan, median real-world progression-free survival was 3.1 months versus 5.5 months (Prior Trop-2 ADC versus No prior Trop-2 ADC)."
  ],
  [
    "p41203648-prior-os",
    "41203648",
    "overall-survival",
    "This retrospective cohort required measurable disease and available response assessments. Small subgroups and prior treatments limit comparisons.",
    "In Ni’s cohort of 64 women with hormone receptor-negative, HER2-low metastatic breast cancer treated with trastuzumab deruxtecan, median overall survival was 11.1 months versus 15.7 months (Prior Trop-2 ADC versus No prior Trop-2 ADC)."
  ],
  [
    "p40532362-pos-pfs",
    "p40532362-pos",
    "progression-free-survival",
    "Treatment sequence was not randomised. Previous treatment and disease characteristics may account for differences between groups.",
    "In Tarantino’s cohort of 884 people with HER2-positive metastatic breast cancer starting trastuzumab deruxtecan, median real-world progression-free survival was 12.3 months."
  ],
  [
    "p40532362-pos-os",
    "p40532362-pos",
    "overall-survival",
    "Treatment sequence was not randomised. Previous treatment and disease characteristics may account for differences between groups.",
    "In Tarantino’s cohort of 884 people with HER2-positive metastatic breast cancer starting trastuzumab deruxtecan, median overall survival was 24.6 months."
  ],
  [
    "p40532362-hr-pfs",
    "p40532362-hr",
    "progression-free-survival",
    "Treatment sequence was not randomised. Previous treatment and disease characteristics may account for differences between groups.",
    "In Tarantino’s cohort of 487 people with hormone receptor-positive, HER2-negative metastatic breast cancer starting trastuzumab deruxtecan, median real-world progression-free survival was 7.6 months."
  ],
  [
    "p40532362-hr-os",
    "p40532362-hr",
    "overall-survival",
    "Treatment sequence was not randomised. Previous treatment and disease characteristics may account for differences between groups.",
    "In Tarantino’s cohort of 487 people with hormone receptor-positive, HER2-negative metastatic breast cancer starting trastuzumab deruxtecan, median overall survival was 15.5 months."
  ],
  [
    "p40532362-tn-pfs",
    "p40532362-tn",
    "progression-free-survival",
    "Treatment sequence was not randomised. Previous treatment and disease characteristics may account for differences between groups.",
    "In Tarantino’s cohort of 119 people with triple-negative metastatic breast cancer starting trastuzumab deruxtecan, median real-world progression-free survival was 4.3 months."
  ],
  [
    "p40532362-tn-os",
    "p40532362-tn",
    "overall-survival",
    "Treatment sequence was not randomised. Previous treatment and disease characteristics may account for differences between groups.",
    "In Tarantino’s cohort of 119 people with triple-negative metastatic breast cancer starting trastuzumab deruxtecan, median overall survival was 10.4 months."
  ],
  [
    "p40532362-sg-pfs",
    "p40532362-tn",
    "progression-free-survival",
    "Treatment sequence was not randomised. Previous treatment and disease characteristics may account for differences between groups. The model adjusted for prior lines of therapy.",
    "In Tarantino’s cohort of 119 people with triple-negative metastatic breast cancer starting trastuzumab deruxtecan, median real-world progression-free survival was 3.4 months versus 5.7 months (Prior sacituzumab govitecan versus No prior sacituzumab govitecan)."
  ],
  [
    "p40532362-sg-os",
    "p40532362-tn",
    "overall-survival",
    "Treatment sequence was not randomised. Previous treatment and disease characteristics may account for differences between groups. The model adjusted for prior lines of therapy.",
    "In Tarantino’s cohort of 119 people with triple-negative metastatic breast cancer starting trastuzumab deruxtecan, median overall survival was 9 months versus 14.5 months (Prior sacituzumab govitecan versus No prior sacituzumab govitecan)."
  ],
  [
    "p40532362-brca",
    "40532362",
    "progression-free-survival",
    "Treatment sequence was not randomised. Previous treatment and disease characteristics may account for differences between groups. Only people with known marker status contributed.",
    "Among 1098 people with metastatic breast cancer starting trastuzumab deruxtecan in Tarantino’s cohort, median time to progression or death was 7.8 months (BRCA mutation) versus 9.2 months (No BRCA mutation)."
  ],
  [
    "p40532362-pdl",
    "40532362",
    "progression-free-survival",
    "Treatment sequence was not randomised. Previous treatment and disease characteristics may account for differences between groups. Only people with known marker status contributed.",
    "Among 149 people with metastatic breast cancer starting trastuzumab deruxtecan in Tarantino’s cohort, median time to progression or death was 12.6 months (PD-L1 positive) versus 6.9 months (PD-L1 negative)."
  ],
  [
    "p41502924-response-efs",
    "41502924",
    "event-free-survival",
    "This open-label phase II study used a historical benchmark. Everyone received the combination. Response was determined after treatment began. Comparing these groups cannot establish a treatment effect.",
    "In cTRIO, among 62 women with early triple-negative breast cancer given tislelizumab, nab-paclitaxel and carboplatin before surgery, three-year event-free survival was 94.3% with a pathological complete response and 66.2% with residual disease."
  ],
  [
    "p41502924-response-os",
    "41502924",
    "overall-survival",
    "This open-label phase II study used a historical benchmark. Everyone received the combination. Response was determined after treatment began. Comparing these groups cannot establish a treatment effect.",
    "In cTRIO, among 62 women with early triple-negative breast cancer given tislelizumab, nab-paclitaxel and carboplatin before surgery, three-year overall survival was 97.1% with a pathological complete response and 75.4% with residual disease."
  ],
  [
    "p41502924-n3",
    "41502924",
    "pathologic-complete-response",
    "This open-label phase II study used a historical benchmark. Everyone received the combination. This small subgroup is part of the full cohort.",
    "In cTRIO, 3 of 9 women with N3 triple-negative breast cancer had no invasive cancer at surgery after tislelizumab, nab-paclitaxel and carboplatin."
  ],
  [
    "p41259056-adjusted",
    "41259056",
    "pathologic-complete-response",
    "This retrospective study included only people treated and operated on at one centre. Tumour grade and pembrolizumab exposure differed between schedules.",
    "In Satterfield’s modified KEYNOTE-522 cohort with early triple-negative or hormone receptor-low breast cancer, the adjusted odds ratio for complete response at surgery with three-weekly versus weekly carboplatin was 4.59 (95% CI 1.50 to 14.04)."
  ],
  [
    "p40532362-sg-hr-0",
    "p40532362-tn",
    "progression-free-survival",
    "Treatment sequence was not randomised. Previous treatment and disease characteristics may account for differences between groups.",
    "In Tarantino’s cohort of 119 people with triple-negative metastatic breast cancer starting trastuzumab deruxtecan, the hazard ratio for progression or death with versus without prior sacituzumab govitecan was 1.9 after adjustment for prior lines of treatment."
  ],
  [
    "p40532362-sg-hr-1",
    "p40532362-tn",
    "overall-survival",
    "Treatment sequence was not randomised. Previous treatment and disease characteristics may account for differences between groups.",
    "In Tarantino’s cohort of 119 people with triple-negative metastatic breast cancer starting trastuzumab deruxtecan, the hazard ratio for death with versus without prior sacituzumab govitecan was 2.3 after adjustment for prior lines of treatment."
  ],
  [
    "p40532362-line",
    "p40532362-pos",
    "progression-free-survival",
    "Treatment sequence was not randomised. Previous treatment and disease characteristics may account for differences between groups.",
    "Among 884 people with HER2-positive metastatic breast cancer in Tarantino’s cohort, median time to progression or death from starting trastuzumab deruxtecan was 14.9 months in the first or second line, 14.5 in the third, 11.7 in the fourth and 10.6 in later lines."
  ]
],
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.id.startsWith("p41502924-") ? "single-arm" : r.groupBasis === "single-group" ? "observational-rate" : "observational-comparison",
    applicability: () => ({}),
    uncontrolled: {
      when: r => r.groupBasis === "single-group",
      note: "There was no concurrent control group.",
    },
  },
});
