const THYROID = ["thyroid"] as const;

export const endocrine = {
  // Thyroid cancer (src/data/reasoning/thyroid-treatment). The differentiated trials enrolled papillary and follicular
  // disease together, so histology is written out on the thyroid parent. `dtcPathT` separates a single tumour of 1 cm
  // or less from several, because ESTIMABL2 randomised only the multifocal ones.
  thyroidHistology: { values: ["differentiated", "medullary", "anaplastic"], cancers: THYROID },
  thyroidSurgery: { values: ["total-thyroidectomy", "lobectomy"], cancers: THYROID },
  dtcPathT: { values: ["t1a-unifocal", "t1a-multifocal", "t1b", "t2", "t3", "t4"], cancers: THYROID },
  dtcNodes: { values: ["n0-or-nx", "n1a", "n1b"], cancers: THYROID },
  raiRefractory: { values: ["refractory", "not-refractory"], cancers: THYROID },
  thyroidPriorTki: { values: ["none", "given"], cancers: THYROID },
  mtcRetStatus: { values: ["ret-mutant", "no-ret-mutation"], cancers: THYROID },
  thyroidDiseaseCourse: { values: ["progressive-or-symptomatic", "stable-and-asymptomatic"], cancers: THYROID },
  netSetting: { values: ["unresectable-first-line", "metastatic-first-line", "unresectable-progressive", "metastatic-progressive", "other"], cancers: ["neuroendocrine"] },
  netPrimary: { values: ["pancreas", "midgut", "hindgut", "other-gastrointestinal", "lung", "other-extrapancreatic", "unknown-primary"], cancers: ["neuroendocrine"] },
  netGrade: { values: ["grade-1", "grade-2", "grade-3", "lung-carcinoid", "poorly-differentiated"], cancers: ["neuroendocrine"] },
  netKi67: { values: ["below-10", "10-through-20", "above-20-through-55", "above-55"], cancers: ["neuroendocrine"] },
  /** Positivity across target lesions on somatostatin receptor imaging. Missing or inconclusive imaging stays open. */
  netSstr: { values: ["positive", "mixed-or-negative"], cancers: ["neuroendocrine"] },
  netFunctional: { values: ["functioning", "nonfunctioning"], cancers: ["neuroendocrine"] },
  netPriorOctreotide: { values: ["progressed-on-fixed-dose-octreotide", "other"], cancers: ["neuroendocrine"] },
  /** Progression or intolerance after the active therapy specified for this primary site in CABINET. */
  netCabinetPrior: { values: ["qualifying-prior-therapy", "no-qualifying-prior-therapy"], cancers: ["neuroendocrine"] },
  netPriorPrrt: { values: ["no-prrt-after-systemic-treatment", "no-prrt-no-systemic-treatment", "prior-prrt"], cancers: ["neuroendocrine"] },
  // Adrenocortical carcinoma (src/data/reasoning/adrenocortical-carcinoma).
  /** The phase of care: after the tumour was removed, first systemic treatment of advanced disease, or later. */
  accSetting: { values: ["resected", "advanced-first-line", "previously-treated"], cancers: ["adrenocortical"] },
  /** Surgical margin: complete (R0), microscopically positive (R1) or unknown (RX). */
  accResectionMargin: { values: ["r0", "r1", "rx"], cancers: ["adrenocortical"] },
  /** Ki-67 index of the removed tumour, at the 10% threshold ADIUVO and the ESE-ENSAT guideline use. */
  accKi67: { values: ["10-or-less", "over-10"], cancers: ["adrenocortical"] },
  /** ENSAT stage of the removed tumour. */
  accStage: { values: ["i-ii", "iii"], cancers: ["adrenocortical"] },
  /** Whether platinum-based chemotherapy has been given, which the avelumab cohort required. */
  accPriorPlatinum: { values: ["given", "not-given"], cancers: ["adrenocortical"] },
} as const;
