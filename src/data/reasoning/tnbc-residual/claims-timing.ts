import type { ClaimInput } from "@/lib/reasoning/argument";
import { METASTATIC_TNBC, RESIDUAL_AFTER_IO } from "./situations";

/** Timing after surgery, and what is borrowed from other settings: a melanoma vaccine and metastatic ADC trials. */
export const timingClaims: ClaimInput[] = [
  {
    id: "delay-to-adjuvant-chemotherapy",
    statement: "In triple-negative disease treated with surgery first, starting adjuvant chemotherapy late was associated with worse overall survival (Gagliato, hazard ratio 1.54, 95% CI 1.09 to 2.18, for 61 days or more against 30 days or fewer), and across breast cancer each 4-week delay carried a hazard ratio of 1.09 in pooled cohorts; no study measures delay to post-neoadjuvant treatment.",
    kind: "prognosis",
    situation: RESIDUAL_AFTER_IO,
    outcome: { endpoint: "overall-survival" },
    evidence: [
      { result: "gagliato-os-hr-tnbc-ttc-61d-plus", direction: "supports", inference: "observational-comparison",
        applicability: { phase: "Adjuvant chemotherapy after surgery first: no neoadjuvant treatment, no residual disease to classify, no immunotherapy.",
          pathologicResponse: "No neoadjuvant treatment, so no response.", neoadjuvantImmunotherapy: "None; treated 1997 to 2011.",
          clinicalStage: "Stage I to III.", subgroup: "Triple-negative disease within the whole cohort.", analysis: "Exploratory, as the extraction labels it." } },
      { result: "hanna-bmj-os-hr-per-4wk-breast-adjuvant-chemo", direction: "supports", inference: "observational-comparison",
        applicability: { receptorStatus: "All breast cancer.", phase: "Adjuvant chemotherapy after surgery.", pathologicResponse: "Not restricted.",
          neoadjuvantImmunotherapy: "Not stated.", clinicalStage: "Stage I to III." } },
    ],
  },
  {
    id: "vaccine-late-effect-is-melanoma-evidence",
    statement: "The only randomized evidence that a personalized vaccine added to adjuvant pembrolizumab lowers recurrence is in melanoma, where the effect appeared after 6 months (hazard ratio 0.42, 95% CI 0.30 to 0.58) and not before (hazard ratio 0.99, 95% CI 0.66 to 1.49).",
    kind: "translation",
    situation: RESIDUAL_AFTER_IO,
    intervention: ["intismeran-autogene"],
    assumption: "Applying a melanoma vaccine effect to triple-negative breast cancer assumes the same mechanism, tumour antigen load and immune setting. No breast cancer trial of intismeran autogene has reported, and the slice holds no search that shows one is registered.",
    evidence: [
      { result: "interpath-001-rfs-hr-after-6m-itt", direction: "supports", inference: "cross-trial",
        applicability: { cancer: "Melanoma.", receptorStatus: "Melanoma has no receptor status.", clinicalStage: "Stage IIB to IV melanoma.",
          phase: "Adjuvant after complete resection of melanoma.", pathologicResponse: "No neoadjuvant treatment.", neoadjuvantImmunotherapy: "No neoadjuvant treatment." } },
      { result: "interpath-001-rfs-hr-before-6m-itt", direction: "supports", inference: "cross-trial",
        applicability: { cancer: "Melanoma.", receptorStatus: "Melanoma has no receptor status.", clinicalStage: "Stage IIB to IV melanoma.",
          phase: "Adjuvant after complete resection of melanoma.", pathologicResponse: "No neoadjuvant treatment.", neoadjuvantImmunotherapy: "No neoadjuvant treatment." },
        overlapNote: "The same trial's piecewise estimate before 6 months: cited for the delay, which matters because most residual-disease recurrences after neoadjuvant pembrolizumab come early." },
    ],
  },
  {
    id: "sacituzumab-metastatic-effect",
    statement: "In metastatic triple-negative disease, sacituzumab govitecan lengthened progression-free survival against chemotherapy as later-line treatment (ASCENT hazard ratio 0.41, 95% CI 0.32 to 0.52) and as first-line treatment for people not candidates for a PD-1 or PD-L1 antibody (ASCENT-03 hazard ratio 0.62, 95% CI 0.50 to 0.77).",
    kind: "effect",
    situation: METASTATIC_TNBC,
    outcome: { endpoint: "progression-free-survival" },
    intervention: ["sacituzumab-govitecan"],
    evidence: [
      { result: "ascent-pfs-hr-brain-metastasis-negative", direction: "supports", inference: "randomized-comparison",
        applicability: {} },
      { result: "ascent-03-pfs-hr-itt", direction: "supports", inference: "randomized-comparison",
        applicability: {} },
    ],
  },
  {
    id: "sacituzumab-adjuvant-effect-untested",
    statement: "Whether sacituzumab govitecan prevents recurrence after surgery is untested: its effect is measured only in metastatic disease (hazard ratio 0.41 as later-line treatment), and no randomized adjuvant trial of an antibody-drug conjugate in residual triple-negative disease has reported.",
    kind: "translation",
    situation: RESIDUAL_AFTER_IO,
    intervention: ["sacituzumab-govitecan"],
    premises: ["sacituzumab-metastatic-effect", "no-reported-rct-adjuvant-adc-in-residual-tnbc"],
    assumption: "Shrinking measurable metastatic disease and preventing recurrence from micrometastases are different effects; a planner that converts a metastatic progression-free survival hazard ratio into an adjuvant one assumes they are the same size.",
  },
];
