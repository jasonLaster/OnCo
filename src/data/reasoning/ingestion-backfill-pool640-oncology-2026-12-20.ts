import batch from "../paper-results-fulltext-pool640-oncology-2026-12-20.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const beaconPop = {
  cancer: "colorectal",
  phase: ["metastatic-later-line"],
  brafStatus: ["v600e"],
  priorCrcLines: ["one", "two"],
  priorRafMekEgfr: ["none"],
} as const;

const tripletePop = {
  cancer: "colorectal",
  phase: ["metastatic-first-line"],
  rasStatus: ["wild-type"],
  brafStatus: ["wild-type"],
} as const;

const kn590Base = {
  cancer: "esophageal",
  phase: ["metastatic-first-line"],
  resectability: ["locally-advanced", "metastatic"],
} as const;

const egofactPop = {
  cancer: "breast-cancer",
  clinicalStage: ["I", "II", "III"],
  phase: ["neoadjuvant", "adjuvant-after-primary-surgery"],
  menopausalStatus: ["premenopausal"],
} as const;

const designs = {
  beaconTriplet: {
    slice: "metastatic-colorectal",
    population: beaconPop,
    intervention: ["encorafenib", "binimetinib", "cetuximab"],
    comparator: [{ kind: "strategy", id: "chemotherapy-plus-egfr-antibody" }],
    comparatorKind: "active",
  },
  beaconDoublet: {
    slice: "metastatic-colorectal",
    population: beaconPop,
    intervention: ["encorafenib", "cetuximab"],
    comparator: [{ kind: "strategy", id: "chemotherapy-plus-egfr-antibody" }],
    comparatorKind: "active",
  },
  beaconTripletVsDoublet: {
    slice: "metastatic-colorectal",
    population: beaconPop,
    intervention: ["encorafenib", "binimetinib", "cetuximab"],
    comparator: ["encorafenib", "cetuximab"],
    comparatorKind: "active",
  },
  triplete: {
    slice: "metastatic-colorectal",
    population: tripletePop,
    intervention: ["folfoxiri", "panitumumab"],
    comparator: ["folfox", "panitumumab"],
    comparatorKind: "active",
  },
  kn590Jp: {
    slice: "oesophageal-treatment",
    population: kn590Base,
    intervention: ["pembrolizumab", "cisplatin", "fluorouracil"],
    comparator: ["cisplatin", "fluorouracil"],
    comparatorKind: "placebo",
  },
  kn590JpEscc: {
    slice: "oesophageal-treatment",
    population: { ...kn590Base, oesophagealHistology: ["squamous"] },
    intervention: ["pembrolizumab", "cisplatin", "fluorouracil"],
    comparator: ["cisplatin", "fluorouracil"],
    comparatorKind: "placebo",
  },
  kn590JpCps10: {
    slice: "oesophageal-treatment",
    population: { ...kn590Base, oesophagealCps: ["10-or-more"] },
    intervention: ["pembrolizumab", "cisplatin", "fluorouracil"],
    comparator: ["cisplatin", "fluorouracil"],
    comparatorKind: "placebo",
  },
  kn590JpEsccCps10: {
    slice: "oesophageal-treatment",
    population: { ...kn590Base, oesophagealHistology: ["squamous"], oesophagealCps: ["10-or-more"] },
    intervention: ["pembrolizumab", "cisplatin", "fluorouracil"],
    comparator: ["cisplatin", "fluorouracil"],
    comparatorKind: "placebo",
  },
  egofact: {
    slice: "breast-survivorship",
    population: egofactPop,
    intervention: [
      { kind: "strategy", id: "gnrha-during-chemotherapy" },
      { kind: "strategy", id: "breast-chemotherapy" },
    ],
    comparator: [{ kind: "strategy", id: "breast-chemotherapy" }],
    comparatorKind: "active",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "metastatic-colorectal": {
    cohorts: [
      { id: "p640-beacon-fas", description: "BEACON CRC, full analysis set for patient-reported quality of life", containedIn: "mcrc-beacon", trial: "beacon-crc", n: 665 },
      { id: "p640-triplete-itt", description: "TRIPLETE, intention-to-treat population", trial: "triplete", n: 435 },
      { id: "p640-triplete-safety", description: "TRIPLETE, safety population receiving at least one dose", containedIn: "p640-triplete-itt", trial: "triplete", n: 431 },
      { id: "p640-triplete-liver-only", description: "TRIPLETE, liver-only metastatic disease subgroup", containedIn: "p640-triplete-itt", trial: "triplete", n: 167 },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "oesophageal-treatment": {
    cohorts: [
      { id: "p640-kn590-jp", description: "KEYNOTE-590, Japanese subgroup", containedIn: "oes-key", trial: "keynote-590", n: 141 },
      { id: "p640-kn590-jp-escc", description: "KEYNOTE-590, Japanese patients with esophageal squamous cell carcinoma", containedIn: "p640-kn590-jp", trial: "keynote-590", n: 126 },
      { id: "p640-kn590-jp-cps10", description: "KEYNOTE-590, Japanese patients with PD-L1 CPS 10 or higher", containedIn: "p640-kn590-jp", trial: "keynote-590", n: 84 },
      { id: "p640-kn590-jp-escc-cps10", description: "KEYNOTE-590, Japanese patients with ESCC and PD-L1 CPS 10 or higher", containedIn: "p640-kn590-jp-escc", trial: "keynote-590", n: 76 },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "breast-survivorship": {
    cohorts: [
      { id: "p640-egofact-all", description: "EGOFACT, premenopausal women with operable stage I to III breast cancer included in the ovarian reserve analysis", trial: "egofact", n: 330 },
      { id: "p640-egofact-poi6m", description: "EGOFACT, women who developed premature ovarian insufficiency at 6 months after chemotherapy", containedIn: "p640-egofact-all", trial: "egofact", n: 87 },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const beaconQolLimit =
  "Quality of life was a secondary endpoint in an open-label trial, where awareness of treatment assignment can influence patient-reported scores and fewer patients remained assessable in later cycles.";

const beaconTripletVsDoubletLimit =
  "Quality of life was a secondary endpoint in an open-label trial that was not powered to compare the triplet and doublet arms.";

const tripleteMissedPrimaryLimit =
  "TRIPLETE did not meet its primary endpoint of improving objective response rate, and tumour assessments were investigator-reported without blinded central review.";

const kn590JpLimit =
  "This regional subgroup analysis of KEYNOTE-590 was not controlled for multiplicity and had no alpha allocated to treatment comparisons.";

const kn590JpSafetyLimit =
  "This regional safety summary covers the Japanese subgroup of KEYNOTE-590 without formal hypothesis testing between arms.";

export const pool640 = definePool({
  pool: 640,
  results: batch,
  additions,
  designs,
  rules: {
    kind: (r) =>
      r.endpointType === "safety"
        ? "safety"
        : r.analysis === "primary" && !r.subgroup
          ? "effect"
          : "rate",
    inference: (r) =>
      r.subgroup ? "randomized-subgroup" : "randomized-comparison",
  },
  readings: [
    // BEACON CRC QoL (35653981)
    [
      "35653981-eortc-ghs-triplet-hr",
      "beaconTriplet",
      "quality-of-life",
      beaconQolLimit,
      "In BEACON CRC, for previously treated BRAF V600E-mutant metastatic colorectal cancer, the hazard ratio for definitive 10% deterioration in EORTC Global Health Status with encorafenib, binimetinib, and cetuximab versus control was 0.65 (95% CI 0.52 to 0.80).",
    ],
    [
      "35653981-eortc-ghs-doublet-hr",
      "beaconDoublet",
      "quality-of-life",
      beaconQolLimit,
      "In BEACON CRC, for previously treated BRAF V600E-mutant metastatic colorectal cancer, the hazard ratio for definitive 10% deterioration in EORTC Global Health Status with encorafenib plus cetuximab versus control was 0.61 (95% CI 0.49 to 0.75).",
    ],
    [
      "35653981-eortc-emotional-triplet-vs-doublet-hr",
      "beaconTripletVsDoublet",
      "quality-of-life",
      beaconTripletVsDoubletLimit,
      "In BEACON CRC, for previously treated BRAF V600E-mutant metastatic colorectal cancer, the hazard ratio for definitive deterioration in EORTC emotional functioning with encorafenib, binimetinib, and cetuximab versus encorafenib plus cetuximab was 0.76 (95% CI 0.60 to 0.95).",
    ],
    [
      "35653981-factc-crc-triplet-hr",
      "beaconTriplet",
      "quality-of-life",
      beaconQolLimit,
      "In BEACON CRC, for previously treated BRAF V600E-mutant metastatic colorectal cancer, the hazard ratio for definitive deterioration on the FACT-C colorectal cancer subscale with encorafenib, binimetinib, and cetuximab versus control was 0.58 (95% CI 0.47 to 0.71).",
    ],
    [
      "35653981-factc-crc-doublet-hr",
      "beaconDoublet",
      "quality-of-life",
      beaconQolLimit,
      "In BEACON CRC, for previously treated BRAF V600E-mutant metastatic colorectal cancer, the hazard ratio for definitive deterioration on the FACT-C colorectal cancer subscale with encorafenib plus cetuximab versus control was 0.53 (95% CI 0.43 to 0.66).",
    ],
    [
      "35653981-factc-fwb-triplet-hr",
      "beaconTriplet",
      "quality-of-life",
      beaconQolLimit,
      "In BEACON CRC, for previously treated BRAF V600E-mutant metastatic colorectal cancer, the hazard ratio for definitive 10% deterioration on the FACT-C functional well-being subscale with encorafenib, binimetinib, and cetuximab versus control was 0.62 (95% CI 0.50 to 0.76).",
    ],
    [
      "35653981-factc-fwb-doublet-hr",
      "beaconDoublet",
      "quality-of-life",
      beaconQolLimit,
      "In BEACON CRC, for previously treated BRAF V600E-mutant metastatic colorectal cancer, the hazard ratio for definitive 10% deterioration on the FACT-C functional well-being subscale with encorafenib plus cetuximab versus control was 0.58 (95% CI 0.47 to 0.72).",
    ],

    // TRIPLETE primary report (35666229)
    [
      "35666229-orr-or",
      "triplete",
      "objective-response",
      "Tumour responses were investigator-assessed without blinded central review, and the confidence interval crosses no effect.",
      "In TRIPLETE, for first-line unresectable RAS and BRAF wild-type metastatic colorectal cancer, the odds ratio for objective response with mFOLFOXIRI plus panitumumab versus modified FOLFOX plus panitumumab was 0.87 (95% CI 0.56 to 1.34; P = 0.526), crossing no effect.",
    ],
    [
      "35666229-cr",
      "triplete",
      "complete-response",
      tripleteMissedPrimaryLimit,
      "In TRIPLETE, for first-line unresectable RAS and BRAF wild-type metastatic colorectal cancer, complete response occurred in 15 of 218 patients (7%) with mFOLFOXIRI plus panitumumab and 15 of 217 patients (7%) with modified FOLFOX plus panitumumab.",
    ],
    [
      "35666229-pfs-hr",
      "triplete",
      "progression-free-survival",
      `${tripleteMissedPrimaryLimit} Progression-free survival was a secondary endpoint, the proportional hazards assumption was violated, and the confidence interval crosses no effect.`,
      "In TRIPLETE, for first-line unresectable RAS and BRAF wild-type metastatic colorectal cancer at 26.5 months median follow-up, the progression-free survival hazard ratio with mFOLFOXIRI plus panitumumab versus modified FOLFOX plus panitumumab was 0.88 (95% CI 0.70 to 1.11; log-rank P = 0.277), crossing no effect.",
    ],
    [
      "35666229-pfs-rmst-26m",
      "triplete",
      "progression-free-survival",
      `${tripleteMissedPrimaryLimit} This 26-month restricted mean survival time analysis was post hoc and the confidence interval crosses no effect.`,
      "In TRIPLETE, for first-line unresectable RAS and BRAF wild-type metastatic colorectal cancer, the post hoc 26-month restricted mean progression-free survival was 14.3 months with mFOLFOXIRI plus panitumumab versus 13.6 months with modified FOLFOX plus panitumumab (difference 0.62 months, 95% CI -0.99 to 2.22; P = 0.451).",
    ],
    [
      "35666229-grade34-ae",
      "triplete",
      "adverse-event",
      "Safety was assessed in patients who received at least one dose of study treatment in an open-label trial.",
      "In TRIPLETE, for first-line unresectable RAS and BRAF wild-type metastatic colorectal cancer, grade 3 to 4 adverse events occurred in 151 of 218 patients (69%) with mFOLFOXIRI plus panitumumab and 121 of 213 patients (57%) with modified FOLFOX plus panitumumab.",
    ],
    [
      "35666229-grade34-diarrhea",
      "triplete",
      "adverse-event",
      "Safety was assessed in patients who received at least one dose of study treatment in an open-label trial.",
      "In TRIPLETE, for first-line unresectable RAS and BRAF wild-type metastatic colorectal cancer, grade 3 to 4 diarrhoea occurred in 51 of 218 patients (23%) with mFOLFOXIRI plus panitumumab and 14 of 213 patients (7%) with modified FOLFOX plus panitumumab.",
    ],
    [
      "35666229-tr-death",
      "triplete",
      "adverse-event",
      "Safety was assessed in patients who received at least one dose of study treatment in an open-label trial.",
      "In TRIPLETE, for first-line unresectable RAS and BRAF wild-type metastatic colorectal cancer, treatment-related deaths occurred in 3 of 218 patients (1%) with mFOLFOXIRI plus panitumumab and 0 of 213 patients with modified FOLFOX plus panitumumab.",
    ],

    // KEYNOTE-590 Japanese subgroup (35668304)
    [
      "35668304-os-all-hr",
      "kn590Jp",
      "overall-survival",
      `${kn590JpLimit} The confidence interval crosses no effect.`,
      "In the Japanese subgroup of KEYNOTE-590 for advanced or metastatic oesophageal cancer, the interim overall survival hazard ratio with first-line pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 0.71 (95% CI 0.47 to 1.09), crossing no effect.",
    ],
    [
      "35668304-os-escc-hr",
      "kn590JpEscc",
      "overall-survival",
      `${kn590JpLimit} The confidence interval crosses no effect.`,
      "In the Japanese oesophageal squamous cell carcinoma subgroup of KEYNOTE-590, the interim overall survival hazard ratio with first-line pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 0.69 (95% CI 0.44 to 1.08), crossing no effect.",
    ],
    [
      "35668304-os-cps10-hr",
      "kn590JpCps10",
      "overall-survival",
      kn590JpLimit,
      "In the Japanese PD-L1 CPS 10 or higher subgroup of KEYNOTE-590 for advanced or metastatic oesophageal cancer, the interim overall survival hazard ratio with first-line pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 0.58 (95% CI 0.35 to 0.98).",
    ],
    [
      "35668304-os-escc-cps10-hr",
      "kn590JpEsccCps10",
      "overall-survival",
      kn590JpLimit,
      "In the Japanese oesophageal squamous cell carcinoma PD-L1 CPS 10 or higher subgroup of KEYNOTE-590, the interim overall survival hazard ratio with first-line pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 0.55 (95% CI 0.32 to 0.94).",
    ],
    [
      "35668304-pfs-all-hr",
      "kn590Jp",
      "progression-free-survival",
      kn590JpLimit,
      "In the Japanese subgroup of KEYNOTE-590 for advanced or metastatic oesophageal cancer, the progression-free survival hazard ratio with first-line pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 0.58 (95% CI 0.40 to 0.84).",
    ],
    [
      "35668304-pfs-escc-hr",
      "kn590JpEscc",
      "progression-free-survival",
      kn590JpLimit,
      "In the Japanese oesophageal squamous cell carcinoma subgroup of KEYNOTE-590, the progression-free survival hazard ratio with first-line pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 0.57 (95% CI 0.38 to 0.85).",
    ],
    [
      "35668304-pfs-cps10-hr",
      "kn590JpCps10",
      "progression-free-survival",
      kn590JpLimit,
      "In the Japanese PD-L1 CPS 10 or higher subgroup of KEYNOTE-590 for advanced or metastatic oesophageal cancer, the progression-free survival hazard ratio with first-line pembrolizumab plus chemotherapy versus placebo plus chemotherapy was 0.36 (95% CI 0.22 to 0.61).",
    ],
    [
      "35668304-orr-all",
      "kn590Jp",
      "objective-response",
      kn590JpLimit,
      "In the Japanese subgroup of KEYNOTE-590 for advanced or metastatic oesophageal cancer, objective response occurred in 42 of 74 patients (56.8%) with pembrolizumab plus chemotherapy and 26 of 67 patients (38.8%) with placebo plus chemotherapy.",
    ],
    [
      "35668304-grade35-trae",
      "kn590Jp",
      "adverse-event",
      kn590JpSafetyLimit,
      "In the Japanese subgroup of KEYNOTE-590 for advanced or metastatic oesophageal cancer, grade 3 to 5 treatment-related adverse events occurred in 55 of 74 patients (74.3%) with pembrolizumab plus chemotherapy and 41 of 67 patients (61.2%) with placebo plus chemotherapy.",
    ],
    [
      "35668304-ae-discontinuation",
      "kn590Jp",
      "treatment-discontinuation",
      kn590JpSafetyLimit,
      "In the Japanese subgroup of KEYNOTE-590 for advanced or metastatic oesophageal cancer, all-cause adverse events led to discontinuation in 19 of 74 patients (25.7%) with pembrolizumab plus chemotherapy and 14 of 67 patients (20.9%) with placebo plus chemotherapy.",
    ],
    [
      "35668304-trae-discontinuation",
      "kn590Jp",
      "treatment-discontinuation",
      kn590JpSafetyLimit,
      "In the Japanese subgroup of KEYNOTE-590 for advanced or metastatic oesophageal cancer, treatment-related adverse events led to discontinuation in 15 of 74 patients (20.3%) with pembrolizumab plus chemotherapy and 11 of 67 patients (16.4%) with placebo plus chemotherapy.",
    ],
    [
      "35668304-tr-death",
      "kn590Jp",
      "adverse-event",
      kn590JpSafetyLimit,
      "In the Japanese subgroup of KEYNOTE-590 for advanced or metastatic oesophageal cancer, treatment-related deaths occurred in 2 of 74 patients (2.7%) with pembrolizumab plus chemotherapy and 1 of 67 patients (1.5%) with placebo plus chemotherapy.",
    ],
    [
      "35668304-imae",
      "kn590Jp",
      "adverse-event",
      kn590JpSafetyLimit,
      "In the Japanese subgroup of KEYNOTE-590 for advanced or metastatic oesophageal cancer, immune-mediated adverse events occurred in 21 of 74 patients (28.4%) with pembrolizumab plus chemotherapy and 9 of 67 patients (13.4%) with placebo plus chemotherapy.",
    ],

    // EGOFACT ovarian reserve (35691250)
    [
      "35691250-poi12m-gnrha-or",
      "egofact",
      "premature-ovarian-insufficiency",
      "This secondary multivariable logistic regression defined premature ovarian insufficiency biochemically by serum AMH below 0.5 ng/mL rather than clinical pregnancy or live-birth outcomes.",
      "In EGOFACT, for premenopausal women with operable stage I to III breast cancer receiving chemotherapy, the multivariable odds ratio for premature ovarian insufficiency at 12 months with GnRHa co-treatment versus chemotherapy alone was 0.090 (95% CI 0.045 to 0.183; P < 0.001).",
    ],
  ],
});
