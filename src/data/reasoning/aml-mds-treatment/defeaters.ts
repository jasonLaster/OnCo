import type { Defeater } from "@/lib/reasoning/argument";

const vialeCPrimary = {
  label: "6-month follow-up of VIALE-C, Blood Cancer Journal, abstract", checkedOn: "2026-12-11",
  url: "https://pubmed.ncbi.nlm.nih.gov/34599139/",
  text: "At the primary analysis, the study did not meet its primary endpoint of a statistically significant improvement in overall survival (OS), however, ~60% of patients had been on study for ≤6-months.",
};

export const defeaters: Defeater[] = [
  {
    id: "aml-viale-c-primary-not-significant", kind: "undercutting", status: "residual", target: { claim: "aml-viale-c-os" },
    statement: "The planned primary analysis of VIALE-C did not show a statistically significant survival benefit, and its report says so. The later estimate that does reach significance comes from additional follow-up that the primary report calls unplanned, so it is not evidence that the trial met its endpoint. The claim states both analyses, and this model does not treat venetoclax with low-dose cytarabine as having a proven survival benefit.",
    basis: { quote: vialeCPrimary },
  },
  {
    id: "aml-viale-c-interval-differs", kind: "undercutting", status: "residual", target: { claim: "aml-viale-c-os" },
    statement: "The two reports of the additional follow-up print the upper limit of the survival interval differently, and this model keeps both values rather than choosing one. The difference does not change the reading, but it shows the later estimate is not a settled figure.",
    basis: { result: "aml-viale-c-os-hr-2021" },
  },
  {
    id: "aml-viale-a-comparator", kind: "undermining", status: "residual", target: { claim: "aml-viale-a-os" },
    statement: "The control group in VIALE-A received azacitidine with placebo. The trial does not compare venetoclax with azacitidine against intensive induction chemotherapy, so it does not show which is better for a person fit enough to receive either.",
    basis: { result: "aml-viale-a-os-hr-2024" },
  },
  {
    id: "aml-agile-post-hoc-small", kind: "undercutting", status: "residual", target: { claim: "aml-agile-os" },
    statement: "The long-term survival analysis of AGILE was post hoc, in a small trial, and the upper limit of the median survival with ivosidenib was not reached. The estimate is large and consistent with the primary report, but it rests on few patients.",
    basis: { result: "aml-agile-os-hr-2025" },
  },
  {
    id: "aml-ratify-population", kind: "undermining", status: "residual", target: { claim: "aml-ratify-os" },
    statement: "RATIFY enrolled younger adults only, and its abstract prints one-sided p values with no confidence interval for either survival estimate. The estimates do not describe older people with a FLT3 mutation, who were not studied.",
    basis: { result: "aml-ratify-os-hr-2017" },
  },
  {
    id: "aml-quantum-first-itd-only", kind: "undermining", status: "residual", target: { claim: "aml-quantum-first-os" },
    statement: "QuANTUM-First enrolled people with a FLT3 internal tandem duplication. Its estimate does not describe a FLT3 mutation in the tyrosine kinase domain alone, for which RATIFY is the randomised evidence for midostaurin in this model.",
    basis: { result: "aml-quantum-first-os-hr-2023" },
  },
  {
    id: "aml-quantum-first-qtc-not-reported", kind: "undercutting", status: "open", target: { claim: "aml-quantum-first-safety" },
    statement: "The abstract read here reports adverse events in general and does not report QTc prolongation or other cardiac findings. The safety claim does not describe the cardiac risk of quizartinib, which has to be read from the full trial report and the product information before the drug is chosen.",
    basis: { result: "aml-quantum-first-grade3-ae-2023" },
  },
  {
    id: "aml-cpx-351-population", kind: "undermining", status: "residual", target: { claim: "aml-cpx-351-os" },
    statement: "The CPX-351 trial was open label and enrolled older adults with high-risk or secondary AML only. Its estimate does not describe younger adults or other types of AML, and its comparison was standard cytarabine and daunorubicin chemotherapy, not venetoclax with azacitidine.",
    basis: { result: "aml-cpx-351-os-hr-2021" },
  },
  {
    id: "aml-quazar-no-hazard-ratio", kind: "undercutting", status: "residual", target: { claim: "aml-quazar-os" },
    statement: "The abstract prints median survival and p values and no hazard ratio or confidence interval, so the size of the benefit cannot be read as a ratio here. The estimate describes people in remission who were not candidates for transplantation and does not describe those who go on to transplant.",
    basis: { result: "aml-quazar-os-median-2020" },
  },
  {
    id: "aml-admiral-efs-interval", kind: "undercutting", status: "residual", target: { claim: "aml-admiral-efs" },
    statement: "The interval for the event-free survival hazard ratio includes no difference and median event-free survival was short in both groups, so ADMIRAL does not show an event-free survival benefit. Its benefit is in overall survival and remission.",
    basis: { result: "aml-admiral-efs-hr-2019" },
  },
  {
    id: "aml-augment-kmt2ar-single-arm", kind: "undermining", status: "residual", target: { claim: "aml-augment-kmt2ar" },
    statement: "These figures come from a single group with no comparator, so they show what happened to people given revumenib and not what they would have gained over another treatment. The group was enrolled as acute leukaemia, which the abstract does not restrict to AML, from infancy to older age, so the estimate does not describe AML alone.",
    basis: { result: "aml-augment-kmt2ar-crh-2025" },
  },
  {
    id: "aml-augment-kmt2ar-toxicity", kind: "undercutting", status: "residual", target: { claim: "aml-augment-kmt2ar" },
    statement: "The remission figures come with severe differentiation syndrome and QTc prolongation, reported in the safety claim. Revumenib is not a drug with benefit alone, and the abstract does not say how many of these events were fatal or led to stopping treatment.",
    basis: { result: "aml-augment-kmt2ar-differentiation-syndrome-2025" },
  },
  {
    id: "aml-augment-npm1-short-remission", kind: "undercutting", status: "residual", target: { claim: "aml-augment-npm1" },
    statement: "The median duration of remission was short, and the group had no comparator. The abstract reports no survival result, so it does not show that these remissions lengthen life, although some allowed a stem-cell transplant.",
    basis: { result: "aml-augment-npm1-duration-2025" },
  },
  {
    id: "aml-paradigm-early-phase", kind: "undermining", status: "residual", target: { claim: "aml-paradigm-efs" },
    statement: "PARADIGM is a randomised phase II trial with event-free survival as its primary endpoint, and its abstract reports no overall survival result. It excluded core binding factor fusions, FLT3 mutations and, in younger patients, NPM1 mutations, so its estimate does not describe those groups.",
    basis: { result: "aml-paradigm-efs-hr-2026" },
  },
];
