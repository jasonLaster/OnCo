import type { PaperResult } from "@/lib/paper-result";

/** PubMed-keyed results from the article itself. Group labels preserve the comparison the authors made. */
export const paperResults: Record<string, PaperResult[]> = {
  "32895401": [{
    kind: "observed-proportion", endpoint: "Detectable plasma ctDNA",
    population: "Patients with TNBC and an evaluable blood draw before cycle two",
    assessment: "Before the second cycle of neoadjuvant chemotherapy", groupBasis: "observed-outcome",
    groups: [
      { group: "Residual tumour at surgery", numerator: 15, denominator: 18 },
      { group: "Pathological complete response at surgery", numerator: 2, denominator: 6 },
    ],
  }],
  "32966830": [
    {
      kind: "observed-proportion", endpoint: "Pathological complete response",
      population: "All randomized patients", assessment: "At surgery", groupBasis: "assigned-treatment",
      groups: [
        { group: "Atezolizumab plus chemotherapy", numerator: 95, denominator: 165 },
        { group: "Placebo plus chemotherapy", numerator: 69, denominator: 168 },
      ],
      hypothesisTest: { pValue: 0.0044, prespecifiedAlpha: 0.0184, sidedness: "one-sided" },
    },
    {
      kind: "observed-proportion", endpoint: "Pathological complete response",
      population: "PD-L1-expressing tumour-infiltrating immune cells covering at least 1% of tumour area",
      assessment: "At surgery", groupBasis: "assigned-treatment",
      groups: [
        { group: "Atezolizumab plus chemotherapy", numerator: 53, denominator: 77 },
        { group: "Placebo plus chemotherapy", numerator: 37, denominator: 75 },
      ],
      hypothesisTest: { pValue: 0.021, prespecifiedAlpha: 0.0184, sidedness: "one-sided" },
    },
  ],
  "32053137": [{
    kind: "model-estimated-proportion", endpoint: "Pathological complete response",
    population: "Triple-negative biomarker signature in I-SPY 2", assessment: "At surgery",
    groupBasis: "assigned-treatment", method: "Bayesian model in an adaptively randomized trial",
    groups: [
      { group: "Pembrolizumab plus neoadjuvant chemotherapy", estimatedPercent: 60 },
      { group: "Neoadjuvant chemotherapy control", estimatedPercent: 22 },
    ],
  }],
  "37161793": [
    {
      kind: "analytical-detection", assay: "Tumour-informed hybrid capture sequencing",
      sampleContext: "Plasma from patients with breast cancer", measurand: "ctDNA allele fraction",
      metric: "lowest-observed", value: 2.4, unit: "ppm",
    },
    {
      kind: "analytical-detection", assay: "Tumour-informed multiplex PCR targeting structural variants",
      sampleContext: "Plasma from patients with breast cancer", measurand: "ctDNA allele fraction",
      metric: "lowest-observed", value: 4.7, unit: "ppm",
    },
  ],
  "38484152": [
    {
      kind: "analytical-detection", assay: "NeXT Personal representative panel",
      sampleContext: "Analytical range study, 190 measurements", measurand: "ctDNA signal",
      metric: "mean-detection-threshold", value: 1.67, unit: "ppm",
    },
    {
      kind: "analytical-detection", assay: "NeXT Personal representative panel",
      sampleContext: "Contrived cfDNA dilution series from matched tumour and normal cell lines",
      measurand: "ctDNA concentration", metric: "lod95", value: 3.45, unit: "ppm",
    },
  ],
  "41062831": [{
    kind: "hazard-ratio", event: "Death from any cause",
    population: "Overall HER2-low cohort in the updated DESTINY-Breast04 analysis",
    treatment: "Trastuzumab deruxtecan", referenceTreatment: "Physician's choice of chemotherapy",
    estimate: 0.69, confidenceInterval: { levelPercent: 95, lower: 0.55, upper: 0.86 },
  }],
  "39039250": [{
    kind: "model-discrimination", model: "Pan-cancer detector built on Virchow",
    predictionTask: "Cancer detection on histopathology", evaluationPopulation: "Nine common and seven rare cancers",
    evaluationUnit: "Specimen", auroc: 0.95,
  }],
};
