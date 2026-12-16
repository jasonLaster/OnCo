import batch from "../paper-results-fulltext-pool432-w74-2026-12.json";
import { definePool, type PoolDesign, type PoolRules } from "./ingestion-pool";

// Pool 432 (wave 2026-12-w74):
// - PMID 26287849 (VE-BASKET, Hyman et al., NEJM 2015, NCT01524978): single-arm basket trial of
//   vemurafenib across BRAF V600-mutated nonmelanoma cancers. Wired into metastatic-nsclc,
//   thyroid-treatment (anaplastic), and metastatic-colorectal (vemurafenib monotherapy and
//   vemurafenib plus cetuximab). ECD/LCH, cholangiocarcinoma, PXA, multiple myeloma, and pooled
//   monotherapy safety remain unbound (no matching treatment-decision slice or BRAF dimension).
// - PMID 26761625 (CCSS, Armstrong et al., NEJM 2016): retrospective survivorship cohort examining
//   15-year late mortality trends across treatment eras (1970-1999). Descriptive and observational
//   with no matching clinical treatment slice; results remain unbound at paper level.

const designs = {
  nsclc: {
    slice: "metastatic-nsclc",
    population: {
      cancer: "nsclc",
      clinicalStage: ["IV"],
      phase: ["metastatic-first-line", "metastatic-later-line"],
      driverAlteration: ["braf-v600e"],
      performanceStatus: ["0-1", "2"],
    },
    intervention: ["vemurafenib"],
    comparator: [],
    comparatorKind: "none",
  },
  atc: {
    slice: "thyroid-treatment",
    population: {
      cancer: "thyroid",
      thyroidHistology: ["anaplastic"],
      phase: ["metastatic-later-line"],
    },
    intervention: ["vemurafenib"],
    comparator: [],
    comparatorKind: "none",
  },
  crcMono: {
    slice: "metastatic-colorectal",
    population: {
      cancer: "colorectal",
      phase: ["metastatic-later-line"],
      brafStatus: ["v600e"],
      performanceStatus: ["0-1", "2"],
    },
    intervention: ["vemurafenib"],
    comparator: [],
    comparatorKind: "none",
  },
  crcCetux: {
    slice: "metastatic-colorectal",
    population: {
      cancer: "colorectal",
      phase: ["metastatic-later-line"],
      brafStatus: ["v600e"],
      performanceStatus: ["0-1", "2"],
    },
    intervention: ["vemurafenib", "cetuximab"],
    comparator: [],
    comparatorKind: "none",
  },
} satisfies Record<string, PoolDesign>;

const limits = {
  nsclcResp:
    "Small single-arm basket cohort with investigator-assessed response, no multiplicity adjustment, and a minority of enrolled patients carrying non-V600E or unknown BRAF V600 subtypes.",
  nsclcSurv:
    "Small single-arm basket cohort with preliminary time-to-event estimates while the study remained open, heavy censoring for overall survival, and an unstated survival clock start in the main report.",
  atcResp:
    "Very small single-arm basket cohort with wide confidence intervals, investigator-assessed response, and no multiplicity adjustment; cohort restricted to BRAF V600E-mutated anaplastic thyroid cancer.",
  crcMono:
    "Very small single-arm basket cohort in heavily pretreated colorectal cancer with no multiplicity adjustment and a small subset with unknown BRAF V600 subtype; survival clock start is not explicitly stated in the main report.",
  crcCetux:
    "Small single-arm protocol-amended cohort including dose-escalation and expansion patients, substantial prior anti-EGFR exposure, no multiplicity adjustment, and a small subset with unknown BRAF V600 subtype.",
} as const;

const rules: PoolRules = {
  kind: (r) => (r.endpointType === "safety" ? "safety" : "rate"),
  inference: () => "single-arm",
  applicability: (r) => {
    const notes: Record<string, string> = {};
    notes.imprecise = "Small single-arm basket cohort produces wide confidence intervals around the estimate.";
    if ("maturity" in r && r.maturity && !r.maturity.final) {
      notes.immature = "Preliminary estimate from an ongoing basket study with substantial censoring.";
    }
    return notes;
  },
  uncontrolled: {
    when: () => true,
    note: "Non-randomised single-arm basket cohort without a concurrent control group.",
  },
};

export const pool432 = definePool({
  pool: 432,
  results: batch,
  additions: {
    "metastatic-nsclc": {
      cohorts: [
        {
          id: "p432-veb-nsclc",
          description: "VE-BASKET BRAF V600-mutated non-small-cell lung cancer cohort treated with vemurafenib",
          n: 20,
        },
        {
          id: "p432-veb-nsclc-eval",
          description: "VE-BASKET BRAF V600-mutated non-small-cell lung cancer patients with at least one postbaseline assessment or early withdrawal",
          n: 19,
          containedIn: "p432-veb-nsclc",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "thyroid-treatment": {
      cohorts: [
        {
          id: "p432-veb-atc",
          description: "VE-BASKET BRAF V600E-mutated anaplastic thyroid cancer cohort treated with vemurafenib",
          n: 7,
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "metastatic-colorectal": {
      cohorts: [
        {
          id: "p432-veb-crc-mono",
          description: "VE-BASKET BRAF V600-mutated colorectal cancer cohort treated with vemurafenib monotherapy",
          n: 10,
        },
        {
          id: "p432-veb-crc-cetux",
          description: "VE-BASKET BRAF V600-mutated colorectal cancer cohort treated with vemurafenib plus cetuximab",
          n: 27,
        },
        {
          id: "p432-veb-crc-cetux-eval",
          description: "VE-BASKET BRAF V600-mutated colorectal cancer patients treated with vemurafenib plus cetuximab with at least one postbaseline assessment",
          n: 26,
          containedIn: "p432-veb-crc-cetux",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
  },
  designs,
  limits,
  rules,
  readings: [
    [
      "26287849-nsclc-orr",
      "nsclc",
      "objective-response",
      "nsclcResp",
      "In the VE-BASKET study, vemurafenib produced an objective response in 8 of 19 evaluable patients (42%, 95% CI 20 to 67) with BRAF V600-mutated non-small-cell lung cancer.",
    ],
    [
      "26287849-nsclc-pfs-median",
      "nsclc",
      "progression-free-survival",
      "nsclcSurv",
      "In the VE-BASKET non-small-cell lung cancer cohort, median progression-free survival with vemurafenib was 7.3 months (95% CI 3.5 to 10.8) among 20 treated patients.",
    ],
    [
      "26287849-nsclc-pfs-12m",
      "nsclc",
      "progression-free-survival",
      "nsclcSurv",
      "In the VE-BASKET non-small-cell lung cancer cohort, the 12-month progression-free survival rate with vemurafenib was 23% (95% CI 6 to 46) among 20 treated patients.",
    ],
    [
      "26287849-nsclc-os-12m",
      "nsclc",
      "overall-survival",
      "nsclcSurv",
      "In the VE-BASKET non-small-cell lung cancer cohort, the preliminary 12-month overall survival rate with vemurafenib was 66% (95% CI 36 to 85), with 15 of 20 patients censored.",
    ],
    [
      "26287849-atc-orr",
      "atc",
      "objective-response",
      "atcResp",
      "In the VE-BASKET anaplastic thyroid cancer cohort, vemurafenib produced an objective response in 2 of 7 patients (29%, 95% CI 4 to 71).",
    ],
    [
      "26287849-atc-cr",
      "atc",
      "complete-response",
      "atcResp",
      "In the VE-BASKET anaplastic thyroid cancer cohort, 1 of 7 patients (14%) achieved a complete response with vemurafenib.",
    ],
    [
      "26287849-crc-mono-orr",
      "crcMono",
      "objective-response",
      "crcMono",
      "In the VE-BASKET colorectal cancer monotherapy cohort, no objective responses were observed among 10 patients treated with vemurafenib alone.",
    ],
    [
      "26287849-crc-mono-pfs-median",
      "crcMono",
      "progression-free-survival",
      "crcMono",
      "In the VE-BASKET colorectal cancer monotherapy cohort, median progression-free survival with vemurafenib alone was 4.5 months (95% CI 1.0 to 5.5) among 10 patients.",
    ],
    [
      "26287849-crc-mono-os-median",
      "crcMono",
      "overall-survival",
      "crcMono",
      "In the VE-BASKET colorectal cancer monotherapy cohort, median overall survival with vemurafenib alone was 9.3 months (95% CI 5.6 to not reached) among 10 patients.",
    ],
    [
      "26287849-crc-cetux-orr",
      "crcCetux",
      "objective-response",
      "crcCetux",
      "In the VE-BASKET colorectal cancer combination cohort, vemurafenib plus cetuximab produced an objective response in 1 of 26 evaluable patients (4%).",
    ],
    [
      "26287849-crc-cetux-pfs-median",
      "crcCetux",
      "progression-free-survival",
      "crcCetux",
      "In the VE-BASKET colorectal cancer combination cohort, median progression-free survival with vemurafenib plus cetuximab was 3.7 months (95% CI 1.8 to 5.1) among 27 patients.",
    ],
    [
      "26287849-crc-cetux-os-median",
      "crcCetux",
      "overall-survival",
      "crcCetux",
      "In the VE-BASKET colorectal cancer combination cohort, median overall survival with vemurafenib plus cetuximab was 7.1 months (95% CI 4.4 to not reached) among 27 patients.",
    ],
  ],
});
