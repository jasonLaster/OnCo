import batch from "../paper-results-fulltext-pool428-w72-2026-12.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

// Pool 428 (wave 72):
// - 29033130 (Riaz et al., Cell 2017; CA209-038 / NCT01621490): translational melanoma immunotherapy study with two
//   wireable single-arm clinical RECIST v1.1 objective response rates (Ipi-N and Ipi-P WES cohorts) bound to melanoma-io;
//   all genomic, transcriptomic, TCR-seq and biomarker-stratified survival results stay unbound.
// - 29456616 (Stenning-Persivale et al., Ecancermedicalscience 2018): descriptive Lima registry five-year survival and
//   mortality-incidence ratio validation study (no treatment comparisons; unbound).

const designs = {
  cm038IpiN: {
    slice: "melanoma-io",
    population: {
      cancer: "melanoma",
      clinicalStage: ["III", "IV"],
      phase: ["metastatic-first-line", "metastatic-later-line"],
    },
    intervention: ["nivolumab"],
    comparator: [],
    comparatorKind: "none",
    regimen: "nivolumab 3 mg/kg every 2 weeks",
  },
  cm038IpiP: {
    slice: "melanoma-io",
    population: {
      cancer: "melanoma",
      clinicalStage: ["III", "IV"],
      phase: ["metastatic-later-line"],
    },
    intervention: ["nivolumab"],
    comparator: [],
    comparatorKind: "none",
    regimen: "nivolumab 3 mg/kg every 2 weeks",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  wesIpiN:
    "Reported as a percentage only, without response counts or a confidence interval, in the biopsy-evaluable whole-exome sequencing subset of ipilimumab-naive patients in CA209-038 rather than all accrued patients; prior non-ipilimumab systemic therapy, primary melanoma site, and stage mix within the subset were not broken down.",
  wesIpiP:
    "Reported as a percentage only, without response counts or a confidence interval, in the biopsy-evaluable whole-exome sequencing subset of ipilimumab-progressed patients in CA209-038 rather than all accrued patients; primary melanoma site and stage mix within the subset were not broken down.",
} as const;

export const pool428 = definePool({
  pool: 428,
  results: batch,
  additions: {
    "melanoma-io": {
      claims: [],
      defeaters: [],
      bindings: [],
      cohorts: [
        {
          id: "p428-cm038-wes",
          description:
            "CA209-038 (NCT01621490) advanced melanoma patients with sufficient pre-therapy biopsy tissue for whole-exome sequencing (68 of 85 accrued)",
          n: 68,
        },
        {
          id: "p428-cm038-wes-ipin",
          description: "CA209-038 ipilimumab-naive advanced melanoma patients with pre-therapy whole-exome sequencing",
          n: 33,
          containedIn: "p428-cm038-wes",
        },
        {
          id: "p428-cm038-wes-ipip",
          description: "CA209-038 ipilimumab-progressed advanced melanoma patients with pre-therapy whole-exome sequencing",
          n: 35,
          containedIn: "p428-cm038-wes",
        },
      ],
    },
  },
  designs,
  limits,
  rules: {
    kind: () => "rate",
    inference: () => "single-arm",
    applicability: () => ({
      analysis:
        "Biopsy-selected whole-exome sequencing subset of CA209-038 reported without response counts or a confidence interval.",
      subgroup: "Stratified by prior ipilimumab exposure within the exploratory whole-exome sequencing subset.",
    }),
    uncontrolled: {
      when: () => true,
      note: "Single-arm pharmacodynamic cohort with no concurrent control arm. ",
    },
  },
  readings: [
    [
      "29033130-wes-orr-ipi-n",
      "cm038IpiN",
      "objective-response",
      "wesIpiN",
      "In the ipilimumab-naive whole-exome sequencing subset of CA209-038, nivolumab produced a 21% objective response rate.",
    ],
    [
      "29033130-wes-orr-ipi-p",
      "cm038IpiP",
      "objective-response",
      "wesIpiP",
      "In the ipilimumab-progressed whole-exome sequencing subset of CA209-038, nivolumab produced a 22% objective response rate.",
    ],
  ],
});
