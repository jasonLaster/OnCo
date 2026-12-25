import type { Situation } from "./situation";

/**
 * Safety facts a patient states as a dimension, in the words checked trial entry rules use for the same fact.
 *
 * The corpus writes one exclusion two ways. KEYNOTE-426 excludes a solid organ transplant as
 * `immuneHistory: solid-organ-transplant`; KEYNOTE-048 excludes the same transplant as a finding. A patient who stated
 * the dimension failed the first rule and left the second silently `unknown`, so its caveat never showed.
 *
 * Every entry is an entailment: the dimension's own definition (situation/core.ts) makes the finding true. Near misses
 * are left out and stay unknown: a history of interstitial lung disease does not say steroids were needed, or that it is
 * current; hepatitis B surface antigen does not say "active"; a grade 2 neuropathy does not say "symptomatic";
 * therapeutic anticoagulation does not say warfarin. Only true facts are written, never "no": the point is to show a
 * failed rule, and an absent history is not evidence for each rule's wording.
 *
 * Every finding named here is one a checked rule in the pinned edition uses (dimension-findings.test.ts).
 */
type Entailment = {
  dimension:
    | "priorIld"
    | "immuneHistory"
    | "hbvStatus"
    | "baselineNeuropathy"
    | "pregnancyStatus"
    | "cnsMetastasisStatus"
    | "clinicalStage"
    | "thymicHistology"
    | "ksGraft";
  values: readonly string[];
  findings: readonly string[];
};

const ACTIVE_CNS = ["active-untreated", "active-progressing"];
const BRAIN = [...ACTIVE_CNS, "stable-treated"];
const ANY_CNS = [...BRAIN, "leptomeningeal"];

export const DIMENSION_FINDINGS: readonly Entailment[] = [
  // "A history of non-infectious interstitial lung disease or pneumonitis, including drug-induced."
  { dimension: "priorIld", values: ["history-of-ild"], findings: [
    "history-of-ild", "past-medical-history-of-ild", "history-of-interstitial-lung-disease", "interstitial-lung-disease-history",
    "pre-existing-ild",
    "active-or-history-of-interstitial-lung-disease", "known-history-of-or-evidence-of-interstitial-lung-disease",
    "active-or-past-interstitial-lung-disease-or-pneumonitis-including-drug-induced-or-radiation",
    "previous-clinical-diagnosis-of-non-infectious-interstitial-lung-disease-including-noninfectious-pneumonitis",
  ] },
  // "A solid-organ transplant, or active autoimmune disease needing systemic treatment."
  { dimension: "immuneHistory", values: ["solid-organ-transplant"], findings: [
    "prior-solid-organ-transplantation", "prior-solid-organ-transplant", "solid-organ-transplant-history", "organ-transplant-history",
    "solid-organ-transplant-recipient",
    "history-of-organ-transplant", "history-of-organ-transplantation", "known-history-of-organ-transplantation",
    "previous-organ-transplantation", "prior-organ-transplantation", "allogenic-tissue-or-solid-organ-transplant",
    "history-of-allogeneic-tissue-or-solid-organ-transplant", "prior-allogeneic-tissue-or-solid-organ-transplant",
    "prior-allogenic-tissue-or-solid-organ-transplant", "previous-allogeneic-tissue-or-solid-organ-transplant",
    "previous-allogenic-tissue-or-organ-transplant", "prior-allogeneic-stem-cell-or-solid-organ-transplantation",
    "prior-allogeneic-bone-marrow-transplantation-or-solid-organ-transplant",
    "prior-organ-transplantation-or-other-cause-of-severe-immunodeficiency",
  ] },
  { dimension: "immuneHistory", values: ["active-autoimmune-disease"], findings: [
    "active-autoimmune-disease", "active-known-autoimmune-disease", "known-active-autoimmune-disease", "known-autoimmune-disease",
    "current-autoimmune-disease", "active-known-or-suspected-autoimmune-disease", "active-or-recent-known-or-suspected-autoimmune-disease",
    "history-of-or-current-autoimmune-disease", "active-or-history-of-autoimmune-disease-or-deficiency",
    "active-or-prior-documented-autoimmune-or-inflammatory-disorders", "active-autoimmune-disease-requiring-treatment",
    "active-autoimmune-disease-requiring-systemic-treatment-in-past-2-years",
    "active-autoimmune-disease-requiring-systemic-treatment-in-the-past-2-years",
    "active-autoimmune-disease-requiring-systemic-treatment-within-past-2-years",
    "autoimmune-disease-requiring-systemic-treatment-within-the-past-2-years",
  ] },
  // Only findings that name the surface antigen.
  { dimension: "hbvStatus", values: ["hbsag-positive"], findings: [
    "hbsag-positive", "hbsag-positivity", "hepatitis-b-hbsag-positive", "hepatitis-b-surface-antigen-positive",
    "known-hepatitis-b-surface-antigen-positive", "known-hepatitis-b-infection-or-hepatitis-b-surface-antigen-positive",
    "known-hepatitis-b-with-hepatitis-b-surface-antigen-reactive", "positive-hepatitis-b-surface-antigen-test-at-screening",
    "positive-serology-for-hepatitis-b-surface-antigen",
  ] },
  { dimension: "baselineNeuropathy", values: ["grade-2-or-higher"], findings: [
    "current-nci-ctcae-version-4-0-grade-2-or-higher-peripheral-neuropathy", "peripheral-neuropathy", "peripheral-neuropathy-from-any-cause",
    "pre-existing-neuropathy", "pre-existing-peripheral-neuropathy",
    "grade-1-peripheral-neuropathy-with-pain-or-grade-2-or-higher-peripheral-neuropathy-per-nci-ctcae-version-5-0",
  ] },
  { dimension: "pregnancyStatus", values: ["pregnant"], findings: ["pregnant", "pregnancy"] },
  { dimension: "cnsMetastasisStatus", values: ACTIVE_CNS, findings: [
    "active-brain-metastases", "active-cns-metastases", "active-central-nervous-system-metastases", "known-active-central-nervous-system-metastases",
    "untreated-or-uncontrolled-brain-metastases",
  ] },
  { dimension: "cnsMetastasisStatus", values: [...ACTIVE_CNS, "leptomeningeal"], findings: [
    "known-active-cns-metastases-and-or-carcinomatous-meningitis", "known-active-cns-metastases-or-carcinomatous-meningitis",
  ] },
  { dimension: "cnsMetastasisStatus", values: BRAIN, findings: [
    "brain-metastasis", "known-brain-metastasis", "known-brain-metastases", "known-central-nervous-system-brain-metastases",
    "brain-metastases-any-history-or-current",
  ] },
  { dimension: "cnsMetastasisStatus", values: ANY_CNS, findings: [
    "known-cns-metastases", "current-cns-metastases", "central-nervous-system-metastasis", "presence-or-history-of-cns-metastases",
    "known-history-of-cns-metastases",
  ] },
  { dimension: "cnsMetastasisStatus", values: ["leptomeningeal"], findings: [
    "leptomeningeal-disease", "leptomeningeal-metastases", "leptomeningeal-carcinomatosis", "meningeal-carcinomatosis", "carcinomatosis-meningitis",
    "known-carcinomatous-meningitis", "history-or-known-leptomeningeal-disease", "active-or-past-leptomeningeal-disease",
  ] },
  // Exact clinical stage, thymic histology, and Kaposi graft entailments used by checked safety elevatedRiskWhen rules.
  { dimension: "clinicalStage", values: ["IV"], findings: ["stage-iv-disease"] },
  { dimension: "thymicHistology", values: ["thymoma"], findings: ["thymoma"] },
  { dimension: "ksGraft", values: ["kidney", "liver", "lung", "other-organ"], findings: ["solid-organ-transplant-recipient"] },
];

/** The findings a stated situation makes true. A dimension with several values entails only what every one of them does. */
export function entailedFindings(situation: Situation): string[] {
  return DIMENSION_FINDINGS.flatMap(e => {
    const stated = situation[e.dimension] as readonly string[] | undefined;
    return stated?.length && stated.every(v => e.values.includes(v)) ? e.findings : [];
  });
}
