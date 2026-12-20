import batch from "../paper-results-fulltext-pool675-trials-2026-12-20.json";
import { definePool, DEFAULT_RULES, descriptiveAnalysis } from "./ingestion-pool";

export const pool675 = definePool({
  pool: 675, results: batch,
  designs: {
    jp: {
      slice: "metastatic-nsclc",
      population: {
        cancer: "nsclc",
        clinicalStage: ["IV"]
      },
      intervention: ["pembrolizumab"],
      comparator: [
        {
          kind: "strategy",
          id: "platinum-based-chemotherapy"
        }
      ],
      comparatorKind: "active"
    },
    asia: {
      slice: "metastatic-her2",
      population: {
        cancer: "breast-cancer",
        clinicalStage: ["IV"],
        receptorStatus: ["her2-positive"]
      },
      intervention: [
        "neratinib",
        "capecitabine"
      ],
      comparator: [
        "lapatinib",
        "capecitabine"
      ],
      comparatorKind: "active"
    },
    mel: {
      slice: "melanoma-io",
      population: {
        cancer: "melanoma"
      },
      intervention: ["pembrolizumab"],
      comparator: [],
      comparatorKind: "none"
    },
    hd: {
      slice: "hodgkin-lymphoma",
      population: {
        cancer: "hodgkin-lymphoma",
        chlSetting: ["advanced-after-abvd"],
        chlPetAfterAbvd: ["negative"]
      },
      intervention: [
        {
          kind: "radiotherapy",
          id: "bulky-site-radiotherapy"
        }
      ],
      comparator: [],
      comparatorKind: "observation"
    }
  },
  additions: {
    "metastatic-nsclc": {
      cohorts: [
        {
          id: "p675-jp",
          n: 40,
          description: "KEYNOTE-024 in Japan, untreated metastatic non-small-cell lung cancer with high PD-L1 expression and no sensitising EGFR or ALK alteration",
          containedIn: "keynote-024-itt",
          trial: "keynote-024-189"
        }
      ],
      bindings: [],
      claims: [],
      defeaters: []
    },
    "metastatic-her2": {
      cohorts: [
        {
          id: "p675-asia",
          n: 202,
          description: "NALA in Asia, metastatic HER2-positive breast cancer after at least two HER2-directed regimens",
          containedIn: "b25-nala",
          trial: "nala"
        },
        {
          id: "p675-asia-younger",
          description: "Age under 65 years within the Asian subgroup of NALA",
          containedIn: "p675-asia",
          trial: "nala"
        },
        {
          id: "p675-asia-negative",
          description: "Hormone receptor negative within the Asian subgroup of NALA",
          containedIn: "p675-asia",
          trial: "nala"
        },
        {
          id: "p675-asia-visceral",
          description: "Visceral disease within the Asian subgroup of NALA",
          containedIn: "p675-asia",
          trial: "nala"
        },
        {
          id: "p675-asia-two",
          description: "Two previous HER2 regimens within the Asian subgroup of NALA",
          containedIn: "p675-asia",
          trial: "nala"
        },
        {
          id: "p675-asia-three",
          description: "At least three previous HER2 regimens within the Asian subgroup of NALA",
          containedIn: "p675-asia",
          trial: "nala"
        },
        {
          id: "p675-asia-meas",
          n: 165,
          description: "Asian participants with measurable disease",
          containedIn: "p675-asia",
          trial: "nala"
        }
      ],
      bindings: [],
      claims: [],
      defeaters: []
    },
    "melanoma-io": {
      cohorts: [
        {
          id: "p675-mel",
          n: 643,
          description: "KEYNOTE-001 and KEYNOTE-006, advanced melanoma treated with pembrolizumab"
        },
        {
          id: "p675-mel-w12",
          n: 294,
          description: "Week 12 analysis population",
          containedIn: "p675-mel"
        },
        {
          id: "p675-mel-w12-1",
          n: 107,
          description: "Stable disease at week 12",
          containedIn: "p675-mel-w12"
        },
        {
          id: "p675-mel-w12-2",
          n: 164,
          description: "Partial response at week 12",
          containedIn: "p675-mel-w12"
        },
        {
          id: "p675-mel-w12-3",
          n: 23,
          description: "Complete response at week 12",
          containedIn: "p675-mel-w12"
        },
        {
          id: "p675-mel-w24",
          n: 241,
          description: "Week 24 analysis population",
          containedIn: "p675-mel"
        },
        {
          id: "p675-mel-w24-1",
          n: 39,
          description: "Stable disease at week 24",
          containedIn: "p675-mel-w24"
        },
        {
          id: "p675-mel-w24-2",
          n: 160,
          description: "Partial response at week 24",
          containedIn: "p675-mel-w24"
        },
        {
          id: "p675-mel-w24-3",
          n: 42,
          description: "Complete response at week 24",
          containedIn: "p675-mel-w24"
        },
        {
          id: "p675-mel-pattern-0",
          n: 36,
          description: "Followed by PR/CR at week 18 or 24",
          containedIn: "p675-mel-w12-1"
        },
        {
          id: "p675-mel-pattern-1",
          n: 48,
          description: "Followed by no response/no progression b at week 18 or 24",
          containedIn: "p675-mel-w12-1"
        },
        {
          id: "p675-mel-pattern-2",
          n: 23,
          description: "Followed by progression before week 24",
          containedIn: "p675-mel-w12-1"
        }
      ],
      bindings: [],
      claims: [],
      defeaters: []
    },
    "hodgkin-lymphoma": {
      cohorts: [
        {
          id: "p675-hd",
          n: 116,
          description: "HD0801, advanced Hodgkin lymphoma with bulky disease at diagnosis and complete metabolic response after ABVD",
          trial: "fil-hd0801"
        },
        {
          id: "p675-hd-pp",
          n: 107,
          description: "Received the allocated management, excluding nine assigned radiotherapy",
          containedIn: "p675-hd",
          trial: "fil-hd0801"
        }
      ],
      bindings: [],
      claims: [],
      defeaters: []
    }
  },
  readings: [
    [
      "34543477-pfs",
      "jp",
      "progression-free-survival",
      "The Japanese subgroup was small. Tests were nominal and one-sided. Some patients assigned chemotherapy later received pembrolizumab.",
      "Among patients enrolled in KEYNOTE-024 in Japan with untreated metastatic non-small-cell lung cancer with high PD-L1 expression and no sensitising EGFR or ALK alteration, the hazard ratio for progression or death by central review for pembrolizumab versus platinum-based chemotherapy was 0.25 (95% CI 0.1 to 0.64)."
    ],
    [
      "34543477-inv",
      "jp",
      "progression-free-survival",
      "The Japanese subgroup was small. Tests were nominal and one-sided. Some patients assigned chemotherapy later received pembrolizumab.",
      "Among patients enrolled in KEYNOTE-024 in Japan with untreated metastatic non-small-cell lung cancer with high PD-L1 expression and no sensitising EGFR or ALK alteration, the hazard ratio for progression or death by investigator review for pembrolizumab versus platinum-based chemotherapy was 0.22 (95% CI 0.1 to 0.49)."
    ],
    [
      "34543477-os",
      "jp",
      "overall-survival",
      "The Japanese subgroup was small. Tests were nominal and one-sided. Some patients assigned chemotherapy later received pembrolizumab.",
      "Among patients enrolled in KEYNOTE-024 in Japan with untreated metastatic non-small-cell lung cancer with high PD-L1 expression and no sensitising EGFR or ALK alteration, the hazard ratio for death for pembrolizumab versus platinum-based chemotherapy was 0.39 (95% CI 0.17 to 0.91)."
    ],
    [
      "34543477-orr",
      "jp",
      "objective-response",
      "The Japanese subgroup was small. Tests were nominal and one-sided. Some patients assigned chemotherapy later received pembrolizumab.",
      "Among patients enrolled in KEYNOTE-024 in Japan with untreated metastatic non-small-cell lung cancer with high PD-L1 expression and no sensitising EGFR or ALK alteration, the investigator-assessed response rate was 67% among 21 patients on pembrolizumab and 32% among 19 on chemotherapy."
    ],
    [
      "34543477-related",
      "jp",
      "adverse-event",
      "The Japanese subgroup was small. Tests were nominal and one-sided. Some patients assigned chemotherapy later received pembrolizumab.",
      "Among patients enrolled in KEYNOTE-024 in Japan with untreated metastatic non-small-cell lung cancer with high PD-L1 expression and no sensitising EGFR or ALK alteration, treatment-related adverse events occurred in 21 of 21 patients on pembrolizumab and 18 of 19 on chemotherapy."
    ],
    [
      "34543477-severe",
      "jp",
      "adverse-event",
      "The Japanese subgroup was small. Tests were nominal and one-sided. Some patients assigned chemotherapy later received pembrolizumab.",
      "Among patients enrolled in KEYNOTE-024 in Japan with untreated metastatic non-small-cell lung cancer with high PD-L1 expression and no sensitising EGFR or ALK alteration, grade 3 to 5 treatment-related adverse events occurred in 8 of 21 patients on pembrolizumab and 9 of 19 on chemotherapy."
    ],
    [
      "34543477-stop",
      "jp",
      "treatment-discontinuation",
      "The Japanese subgroup was small. Tests were nominal and one-sided. Some patients assigned chemotherapy later received pembrolizumab.",
      "Among patients enrolled in KEYNOTE-024 in Japan with untreated metastatic non-small-cell lung cancer with high PD-L1 expression and no sensitising EGFR or ALK alteration, discontinuation due to treatment-related adverse events occurred in 4 of 21 patients on pembrolizumab and 1 of 19 on chemotherapy."
    ],
    [
      "34543477-fatal",
      "jp",
      "adverse-event",
      "The Japanese subgroup was small. Tests were nominal and one-sided. Some patients assigned chemotherapy later received pembrolizumab.",
      "Among patients enrolled in KEYNOTE-024 in Japan with untreated metastatic non-small-cell lung cancer with high PD-L1 expression and no sensitising EGFR or ALK alteration, death due to treatment-related adverse events occurred in 0 of 21 patients on pembrolizumab and 1 of 19 on chemotherapy."
    ],
    [
      "34543477-immune",
      "jp",
      "adverse-event",
      "The Japanese subgroup was small. Tests were nominal and one-sided. Some patients assigned chemotherapy later received pembrolizumab.",
      "Among patients enrolled in KEYNOTE-024 in Japan with untreated metastatic non-small-cell lung cancer with high PD-L1 expression and no sensitising EGFR or ALK alteration, immune-mediated adverse events and infusion reactions occurred in 11 of 21 patients on pembrolizumab and 4 of 19 on chemotherapy."
    ],
    [
      "34543477-immune-severe",
      "jp",
      "adverse-event",
      "The Japanese subgroup was small. Tests were nominal and one-sided. Some patients assigned chemotherapy later received pembrolizumab.",
      "Among patients enrolled in KEYNOTE-024 in Japan with untreated metastatic non-small-cell lung cancer with high PD-L1 expression and no sensitising EGFR or ALK alteration, grade 3 to 5 immune-mediated adverse events and infusion reactions occurred in 4 of 21 patients on pembrolizumab and 1 of 19 on chemotherapy."
    ],
    [
      "34553296-pfs",
      "asia",
      "progression-free-survival",
      "The Asian subgroup was outside the planned regional comparisons. Tumour characteristics differed between arms.",
      "Among patients enrolled in NALA in Asia with metastatic HER2-positive breast cancer after at least two HER2-directed regimens, the hazard ratio for progression or death for neratinib plus capecitabine versus lapatinib plus capecitabine was 0.58 (95% CI 0.41 to 0.81)."
    ],
    [
      "34553296-os",
      "asia",
      "overall-survival",
      "The Asian subgroup was outside the planned regional comparisons. Tumour characteristics differed between arms.",
      "Among patients enrolled in NALA in Asia with metastatic HER2-positive breast cancer after at least two HER2-directed regimens, the hazard ratio for death for neratinib plus capecitabine versus lapatinib plus capecitabine was 0.79 (95% CI 0.56 to 1.12)."
    ],
    [
      "34553296-stop",
      "asia",
      "treatment-discontinuation",
      "The Asian subgroup was outside the planned regional comparisons. Tumour characteristics differed between arms.",
      "Among patients enrolled in NALA in Asia with metastatic HER2-positive breast cancer after at least two HER2-directed regimens, discontinuation due to treatment-emergent adverse events occurred in 12 of 104 patients on neratinib plus capecitabine and 14 of 98 on lapatinib plus capecitabine."
    ],
    [
      "34553296-hospital",
      "asia",
      "adverse-event",
      "The Asian subgroup was outside the planned regional comparisons. Tumour characteristics differed between arms.",
      "Among patients enrolled in NALA in Asia with metastatic HER2-positive breast cancer after at least two HER2-directed regimens, hospitalisation due to treatment-emergent adverse events occurred in 31 of 104 patients on neratinib plus capecitabine and 34 of 98 on lapatinib plus capecitabine."
    ],
    [
      "34553296-teae-0",
      "asia",
      "adverse-event",
      "The Asian subgroup was outside the planned regional comparisons. Tumour characteristics differed between arms.",
      "Among patients enrolled in NALA in Asia with metastatic HER2-positive breast cancer after at least two HER2-directed regimens, severe diarrhoea occurred in 26 of 104 patients on neratinib plus capecitabine and 6 of 98 on lapatinib plus capecitabine."
    ],
    [
      "34553296-orr",
      "asia",
      "objective-response",
      "The Asian subgroup was outside the planned regional comparisons. Tumour characteristics differed between arms.",
      "Among patients enrolled in NALA in Asia with metastatic HER2-positive breast cancer after at least two HER2-directed regimens, among those with measurable disease, 33 of 81 patients on neratinib plus capecitabine and 27 of 84 on lapatinib plus capecitabine had a confirmed response."
    ],
    [
      "34571336-w12-1-48",
      "mel",
      "overall-survival",
      "This post hoc analysis selected patients by response during treatment. It cannot show whether continuing pembrolizumab caused longer survival.",
      "Among patients who received pembrolizumab for advanced melanoma in KEYNOTE-001 and KEYNOTE-006, estimated survival 48 months after week 12 among patients with stable disease was 47.7% (95% CI 36.6 to 58.1)."
    ],
    [
      "34571336-w12-2-48",
      "mel",
      "overall-survival",
      "This post hoc analysis selected patients by response during treatment. It cannot show whether continuing pembrolizumab caused longer survival.",
      "Among patients who received pembrolizumab for advanced melanoma in KEYNOTE-001 and KEYNOTE-006, estimated survival 48 months after week 12 among patients with partial response was 73.0% (95% CI 64.7 to 79.6)."
    ],
    [
      "34571336-w12-3-48",
      "mel",
      "overall-survival",
      "This post hoc analysis selected patients by response during treatment. It cannot show whether continuing pembrolizumab caused longer survival.",
      "Among patients who received pembrolizumab for advanced melanoma in KEYNOTE-001 and KEYNOTE-006, estimated survival 48 months after week 12 among patients with complete response was 95.2% (95% CI 70.7 to 99.3)."
    ],
    [
      "34571336-w24-1-48",
      "mel",
      "overall-survival",
      "This post hoc analysis selected patients by response during treatment. It cannot show whether continuing pembrolizumab caused longer survival.",
      "Among patients who received pembrolizumab for advanced melanoma in KEYNOTE-001 and KEYNOTE-006, estimated survival 48 months after week 24 among patients with stable disease was 66.0% (95% CI 47.0 to 79.5)."
    ],
    [
      "34571336-w24-2-48",
      "mel",
      "overall-survival",
      "This post hoc analysis selected patients by response during treatment. It cannot show whether continuing pembrolizumab caused longer survival.",
      "Among patients who received pembrolizumab for advanced melanoma in KEYNOTE-001 and KEYNOTE-006, estimated survival 48 months after week 24 among patients with partial response was 75.2% (95% CI 67.0 to 81.6)."
    ],
    [
      "34571336-w24-3-48",
      "mel",
      "overall-survival",
      "This post hoc analysis selected patients by response during treatment. It cannot show whether continuing pembrolizumab caused longer survival.",
      "Among patients who received pembrolizumab for advanced melanoma in KEYNOTE-001 and KEYNOTE-006, estimated survival 48 months after week 24 among patients with complete response was 97.6% (95% CI 83.9 to 99.7)."
    ],
    [
      "34597375-efs",
      "hd",
      "event-free-survival",
      "The trial missed its primary endpoint and could not reliably detect a smaller benefit. Some patients assigned radiotherapy did not receive it.",
      "Among HD0801 participants with advanced Hodgkin lymphoma with bulky disease at diagnosis and complete metabolic response after ABVD, the hazard ratio for an event for consolidation radiotherapy versus observation was 1.5 (95% CI 0.6 to 3.5)."
    ],
    [
      "34597375-efs-two",
      "hd",
      "event-free-survival",
      "The trial missed its primary endpoint and could not reliably detect a smaller benefit. Some patients assigned radiotherapy did not receive it.",
      "Among HD0801 participants with advanced Hodgkin lymphoma with bulky disease at diagnosis and complete metabolic response after ABVD, two-year event-free survival was 87.8% with radiotherapy and 85.8% with observation among 116 patients."
    ],
    [
      "34597375-efs-pp",
      "hd",
      "event-free-survival",
      "The trial missed its primary endpoint and could not reliably detect a smaller benefit. Some patients assigned radiotherapy did not receive it. This analysis excluded patients who did not receive assigned radiotherapy.",
      "Among HD0801 participants with advanced Hodgkin lymphoma with bulky disease at diagnosis and complete metabolic response after ABVD, the hazard ratio for an event for consolidation radiotherapy versus observation was 1.1 (95% CI 0.4 to 2.8) in the per-protocol analysis."
    ],
    [
      "34597375-pfs",
      "hd",
      "progression-free-survival",
      "The trial missed its primary endpoint and could not reliably detect a smaller benefit. Some patients assigned radiotherapy did not receive it.",
      "Among HD0801 participants with advanced Hodgkin lymphoma with bulky disease at diagnosis and complete metabolic response after ABVD, the hazard ratio for progression or death for consolidation radiotherapy versus observation was 1.2 (95% CI 0.5 to 3)."
    ],
    [
      "34597375-pfs-two",
      "hd",
      "progression-free-survival",
      "The trial missed its primary endpoint and could not reliably detect a smaller benefit. Some patients assigned radiotherapy did not receive it.",
      "Among HD0801 participants with advanced Hodgkin lymphoma with bulky disease at diagnosis and complete metabolic response after ABVD, two-year progression-free survival was 91.3% with radiotherapy and 85.8% with observation among 116 patients."
    ],
    [
      "34597375-pfs-pp",
      "hd",
      "progression-free-survival",
      "The trial missed its primary endpoint and could not reliably detect a smaller benefit. Some patients assigned radiotherapy did not receive it. This analysis excluded patients who did not receive assigned radiotherapy.",
      "Among HD0801 participants with advanced Hodgkin lymphoma with bulky disease at diagnosis and complete metabolic response after ABVD, the hazard ratio for progression or death for consolidation radiotherapy versus observation was 0.7 (95% CI 0.2 to 2.1) in the per-protocol analysis."
    ]
  ],
  rules: {
    ...DEFAULT_RULES,
    inference: (r, c) => c.design.slice === "melanoma-io" ? "observational-rate" : DEFAULT_RULES.inference(r, c),
    kind: r => r.endpointType === "safety" ? "safety" : descriptiveAnalysis(r) ? "rate" : "effect",
  },
});
