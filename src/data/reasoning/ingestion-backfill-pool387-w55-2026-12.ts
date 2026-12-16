import batch from "../paper-results-fulltext-pool387-w55-2026-12.json";
import { definePool } from "./ingestion-pool";

// Pool 387 (wave 2026-12-w55):
// - PMID 35963179 (PMC9434416): Powell et al., ESMO Open 2022, pooled drug-related
//   ILD/pneumonitis across nine phase I/II trastuzumab deruxtecan monotherapy studies.
//   The HER2-positive breast cancer subset treated at 5.4 mg/kg q3w (n = 245) binds
//   into metastatic-her2 as uncontrolled safety rate descriptions; pan-tumor, mixed-HER2
//   and qualitative Cox results stay unbound in the JSON.
// - PMID 36447540 (PMC9700411): Hassanlouei et al., Med J Islam Repub Iran 2022,
//   Iran national colorectal cancer FIT screening program (2018-2019). Descriptive
//   population screening report with no matching oncology treatment slice; kept unbound.
export const pool387 = definePool({
  pool: 387,
  results: batch,
  prefix: "p387-tdxd-",
  additions: {
    "metastatic-her2": {
      cohorts: [
        {
          id: "p387-tdxd-pool",
          description: "Pooled safety population across early-phase trastuzumab deruxtecan monotherapy studies.",
          n: 1150,
        },
        {
          id: "p387-tdxd-her2bc-54",
          description: "HER2-positive breast cancer subset treated at the standard trastuzumab deruxtecan dose.",
          containedIn: "p387-tdxd-pool",
          n: 245,
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
  },
  designs: {
    her2bc54: {
      slice: "metastatic-her2",
      population: {
        cancer: "breast-cancer",
        receptorStatus: ["her2-positive"],
        phase: ["metastatic-later-line"],
      },
      intervention: ["trastuzumab-deruxtecan"],
      comparatorKind: "none",
    },
  },
  limits: {
    pooledSafety: "Retrospective independent adjudication across heavily pretreated patients enrolled largely before updated toxicity monitoring guidelines; study heterogeneity precludes individual risk stratification.",
  },
  rules: {
    uncontrolled: {
      when: () => true,
      note: "Pooled across early-phase single-arm trastuzumab deruxtecan monotherapy studies without a concurrent control arm. ",
    },
  },
  readings: [
    [
      "her2bc54-ild-any",
      "her2bc54",
      "adverse-event",
      "pooledSafety",
      "In the pooled trastuzumab deruxtecan monotherapy analysis, adjudicated drug-related interstitial lung disease or pneumonitis occurred in 16.3% (40 of 245) of patients in the HER2-positive breast cancer subgroup.",
    ],
    [
      "her2bc54-ild-g1",
      "her2bc54",
      "adverse-event",
      "pooledSafety",
      "In the pooled trastuzumab deruxtecan monotherapy analysis, mild (grade one) adjudicated drug-related interstitial lung disease or pneumonitis occurred in 3.7% (9 of 245) of patients in the HER2-positive breast cancer subgroup.",
    ],
    [
      "her2bc54-ild-g2",
      "her2bc54",
      "adverse-event",
      "pooledSafety",
      "In the pooled trastuzumab deruxtecan monotherapy analysis, moderate (grade two) adjudicated drug-related interstitial lung disease or pneumonitis occurred in 9.0% (22 of 245) of patients in the HER2-positive breast cancer subgroup.",
    ],
    [
      "her2bc54-ild-g3",
      "her2bc54",
      "adverse-event",
      "pooledSafety",
      "In the pooled trastuzumab deruxtecan monotherapy analysis, severe (grade three) adjudicated drug-related interstitial lung disease or pneumonitis occurred in 0.8% (2 of 245) of patients in the HER2-positive breast cancer subgroup.",
    ],
    [
      "her2bc54-ild-g4",
      "her2bc54",
      "adverse-event",
      "pooledSafety",
      "In the pooled trastuzumab deruxtecan monotherapy analysis, 0 of 245 patients in the HER2-positive breast cancer subgroup had life-threatening (grade four) adjudicated drug-related interstitial lung disease or pneumonitis.",
    ],
    [
      "her2bc54-ild-g5",
      "her2bc54",
      "adverse-event",
      "pooledSafety",
      "In the pooled trastuzumab deruxtecan monotherapy analysis, fatal adjudicated drug-related interstitial lung disease or pneumonitis occurred in 2.9% (7 of 245) of patients in the HER2-positive breast cancer subgroup.",
    ],
  ],
});
