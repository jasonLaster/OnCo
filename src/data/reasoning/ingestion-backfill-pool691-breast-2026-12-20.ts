import batch from "../paper-results-fulltext-pool691-breast-2026-12-20.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";
import type { Situation } from "@/lib/reasoning/situation";

const tnbcNac: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["II", "III"],
  phase: ["neoadjuvant"],
  neoadjuvantImmunotherapy: ["not-given"],
};

const tnbcPostNac: Situation = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["II", "III"],
  phase: ["post-neoadjuvant"],
  neoadjuvantImmunotherapy: ["not-given"],
};

const designs = {
  postNacCtdnaProg: {
    slice: "tnbc-residual",
    population: tnbcPostNac,
    intervention: [],
    comparator: [],
    comparatorKind: "observation",
  },
  preNacCtdnaProg: {
    slice: "tnbc-residual",
    population: tnbcNac,
    intervention: [],
    comparator: [],
    comparatorKind: "observation",
  },
  preNacRate: {
    slice: "tnbc-residual",
    population: tnbcNac,
    intervention: [],
    comparator: [],
    comparatorKind: "none",
  },
  postNacRate: {
    slice: "tnbc-residual",
    population: tnbcPostNac,
    intervention: [],
    comparator: [],
    comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "tnbc-residual": {
    cohorts: [
      {
        id: "p691-ortolan-study-cohort",
        description:
          "Ortolan and colleagues prospective single-centre cohort of non-metastatic stage II–III triple-negative breast cancer treated with neoadjuvant chemotherapy with primary tumour NGS and at least two serial blood samples (n = 31).",
        n: 31,
      },
      {
        id: "p691-ortolan-post-nac-ctdna",
        description:
          "Ortolan and colleagues non-metastatic triple-negative breast cancer patients with evaluable post-neoadjuvant ctDNA by personalized ddPCR (n = 23: 10 ctDNA-positive, 13 undetectable).",
        n: 23,
        containedIn: "p691-ortolan-study-cohort",
      },
      {
        id: "p691-ortolan-pre-nac-ctdna",
        description:
          "Ortolan and colleagues non-metastatic triple-negative breast cancer patients with evaluable baseline pre-neoadjuvant ctDNA by personalized ddPCR (n = 13: 10 ctDNA-positive, 3 undetectable).",
        n: 13,
        containedIn: "p691-ortolan-study-cohort",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

// PMID 23035882 (Bastien 2012, GEICAM/9906) enrolled mixed breast cancer subtypes (79% ER+, 14% HER2+, 12% TNBC)
// in adjuvant chemotherapy and has no matching mixed-subtype adjuvant breast slice, so its results remain at paper level.
export const pool691 = definePool({
  pool: 691,
  results: batch,
  additions,
  designs,
  rules: {
    applicability: (r) => {
      const notes: Record<string, string> = {};
      if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
        notes.imprecise = "Wide 95% confidence interval crosses no effect due to small sample size.";
      }
      return notes;
    },
    kind: (r) => (r.groupBasis === "measured-characteristic" ? "prognosis" : "rate"),
    inference: (r) => (r.groupBasis === "measured-characteristic" ? "prognostic-association" : "observational-rate"),
    uncontrolled: {
      when: (r) => r.groupBasis === "single-group",
      note: "Single-group observational cohort with no concurrent comparator arm.",
    },
  },
  readings: [
    [
      "33743331-post-nac-ctdna-efs-2y",
      "postNacCtdnaProg",
      "event-free-survival",
      "Observational single-centre biomarker cohort with small group sizes (n = 10 and n = 13) and wide confidence intervals; the abstract reports different 2-year event-free survival figures from the Results text.",
      "In Ortolan and colleagues, among patients with non-metastatic triple-negative breast cancer treated with neoadjuvant chemotherapy, 2-year event-free survival was 40.0% (95% CI 18.7% to 85.5%; n = 10) with detectable post-neoadjuvant ctDNA versus 83.9% (95% CI 65.7% to 100%; n = 13) with undetectable ctDNA.",
    ],
    [
      "33743331-post-nac-ctdna-efs-hr-unadj",
      "postNacCtdnaProg",
      "event-free-survival",
      "Observational unadjusted Firth Cox analysis in a small cohort (n = 23) with a wide confidence interval that crosses no effect.",
      "In Ortolan and colleagues, among patients with non-metastatic triple-negative breast cancer treated with neoadjuvant chemotherapy (n = 23), the unadjusted hazard ratio for event-free survival comparing detectable (n = 10) versus undetectable (n = 13) post-neoadjuvant ctDNA was 2.65 (95% CI 0.74 to 9.44), which crosses no effect.",
    ],
    [
      "33743331-post-nac-ctdna-efs-hr-adj",
      "postNacCtdnaProg",
      "event-free-survival",
      "Observational Firth Cox analysis adjusted via a linear predictor score in a small cohort (n = 23) with a wide confidence interval that crosses no effect.",
      "In Ortolan and colleagues, among patients with non-metastatic triple-negative breast cancer treated with neoadjuvant chemotherapy (n = 23), the adjusted hazard ratio for event-free survival comparing detectable versus undetectable post-neoadjuvant ctDNA was 1.91 (95% CI 0.51 to 7.08), which crosses no effect.",
    ],
    [
      "33743331-pre-nac-ctdna-efs-2y",
      "preNacCtdnaProg",
      "event-free-survival",
      "Observational baseline biomarker comparison with very small group sizes (n = 10 and n = 3) and wide overlapping confidence intervals.",
      "In Ortolan and colleagues, among patients with non-metastatic triple-negative breast cancer treated with neoadjuvant chemotherapy, 2-year event-free survival was 57.1% (95% CI 32.6% to 100%; n = 10) with detectable baseline pre-neoadjuvant ctDNA versus 66.7% (95% CI 30.0% to 100%; n = 3) with undetectable ctDNA.",
    ],
    [
      "33743331-pre-nac-ctdna-detection",
      "preNacRate",
      "ctdna-detection",
      "Single-centre observational cohort with a small pre-neoadjuvant evaluable sample (n = 13) using tumour-informed personalized droplet digital PCR.",
      "In Ortolan and colleagues, circulating tumour DNA was detected prior to neoadjuvant chemotherapy in 10 of 13 evaluable patients (77%) with non-metastatic triple-negative breast cancer.",
    ],
    [
      "33743331-post-nac-ctdna-detection",
      "postNacRate",
      "ctdna-detection",
      "Single-centre observational cohort with a small post-neoadjuvant evaluable sample (n = 23) using tumour-informed personalized droplet digital PCR.",
      "In Ortolan and colleagues, circulating tumour DNA was detected after completion of neoadjuvant chemotherapy in 10 of 23 evaluable patients (43%) with non-metastatic triple-negative breast cancer.",
    ],
    [
      "33743331-pcr-rate",
      "preNacRate",
      "pathologic-complete-response",
      "Single-centre observational cohort restricted to patients with primary tumour sequencing and serial blood samples (n = 31).",
      "In Ortolan and colleagues, pathological complete response was observed in 4 of 31 patients (12.9%) in the study cohort with non-metastatic triple-negative breast cancer treated with neoadjuvant chemotherapy.",
    ],
  ],
});
