import type { EvidenceLine } from "@/lib/reasoning/argument";
import batch from "../paper-results-fulltext-pool502-trials-2026-12-18.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const ai = { kind: "strategy", id: "aromatase-inhibitor" } as const;
const designs = {
  solo: {
    slice: "ovarian-recurrent",
    population: { cancer: "platinum-sensitive-ovarian-cancer", germlineBrca: ["pathogenic-variant"], ovarianGrade: ["high-grade"] },
    intervention: ["olaparib"], comparator: [{ kind: "strategy", id: "investigator-choice-single-agent-chemotherapy" }],
    comparatorKind: "active", regimen: "Olaparib versus a single non-platinum chemotherapy after at least two platinum regimens",
  },
  paola: {
    slice: "ovarian-maintenance",
    population: { cancer: "ovarian", clinicalStage: ["III", "IV"], ovarianGrade: ["high-grade"],
      platinumResponse: ["complete-or-partial", "no-evidence-of-disease"], firstLineBevacizumab: ["given"] },
    intervention: ["olaparib", "bevacizumab"], comparator: ["bevacizumab"], comparatorKind: "active",
    regimen: "Maintenance olaparib or placebo with bevacizumab in the older subgroup",
  },
  dd: {
    slice: "t-cell-lymphoma",
    population: { cancer: "cutaneous-t-cell-lymphoma", tclSetting: ["ctcl-after-one-systemic", "ctcl-after-multiple-systemic"] },
    intervention: ["denileukin-diftitox"], comparator: [], comparatorKind: "none",
    regimen: "Denileukin diftitox-cxdl in previously treated CD25-positive disease, stages IA to IIIB",
  },
  mecca: {
    slice: "metastatic-hrpos",
    population: { cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], phase: ["metastatic-first-line"] },
    intervention: ["capecitabine", ai], comparator: [ai], comparatorKind: "active",
    regimen: "Continuous low-dose capecitabine plus an aromatase inhibitor versus an aromatase inhibitor alone",
  },
} as const satisfies Record<string, PoolDesign>;

// These are overlapping views of the same comparison. Keep both sides of each
// split beside the primary estimate, including the two imprecise estimates.
const meccaContrast = {
  intervention: [...designs.mecca.intervention],
  comparator: [...designs.mecca.comparator],
  regimen: designs.mecca.regimen,
};
function meccaStratum(result: string, group: string, direction: "supports" | "disputes"): EvidenceLine & { result: string } {
  const applicability: Record<string, string> = {
    subgroup: "The report does not say whether this split was planned in advance.",
    analysis: "The subgroup analyses were exploratory. They cannot show on their own that treatment works differently across groups.",
  };
  const uncertainty = direction === "disputes" ? " The interval crosses no effect. A benefit in this subgroup remains uncertain." : "";
  return {
    result, direction, applicability, inference: "randomized-subgroup",
    overlapNote: group + " These women also contribute to the overall estimate." + uncertainty,
  };
}
const meccaPfs: (EvidenceLine & { result: string })[] = [
  { result: "39746176-pfs", direction: "supports", inference: "randomized-comparison", applicability: {} },
  meccaStratum("39746176-pfs-de-novo", "Metastatic disease at first diagnosis.", "disputes"),
  meccaStratum("39746176-pfs-recurrent", "Disease that returned after initial treatment.", "supports"),
  meccaStratum("39746176-pfs-bone", "Spread to bone alone.", "supports"),
  meccaStratum("39746176-pfs-other", "Spread to other sites.", "supports"),
  meccaStratum("39746176-pfs-prior", "Previous hormone therapy.", "supports"),
  meccaStratum("39746176-pfs-naive", "No previous hormone therapy.", "disputes"),
  {
    result: "39746176-pfs-sensitivity", direction: "supports", inference: "randomized-subgroup",
    applicability: { subgroup: "The article does not establish that this exclusion was planned in advance." },
    overlapNote: "This repeats the primary analysis after excluding prior adjuvant aromatase inhibitor use. The baseline table and text disagree on the number excluded.",
  },
  {
    result: "39746176-interaction", direction: "supports", inference: "randomized-subgroup",
    applicability: { analysis: "This exploratory test leaves uncertainty about a difference by prior hormone therapy." },
    overlapNote: "This tests whether prior hormone therapy modified the effect in the same trial. It supplies no independent estimate of benefit.",
  },
];

const additions = {
  "ovarian-recurrent": {
    cohorts: [
      { id: "p502-solo", trial: "solo3", n: 266, description: "SOLO3 randomised population" },
      { id: "p502-solo-two", trial: "solo3", n: 134, containedIn: "p502-solo", description: "Two previous lines of chemotherapy" },
      { id: "p502-solo-later", trial: "solo3", n: 132, containedIn: "p502-solo", description: "At least three previous lines of chemotherapy" },
      { id: "p502-solo-three", trial: "solo3", n: 67, containedIn: "p502-solo-later", description: "Three previous lines of chemotherapy" },
      { id: "p502-solo-four", trial: "solo3", n: 65, containedIn: "p502-solo-later", description: "At least four previous lines of chemotherapy" },
      { id: "p502-solo-measurable", trial: "solo3", n: 223, containedIn: "p502-solo", description: "Measurable disease at baseline by central review" },
      { id: "p502-solo-measurable-two", trial: "solo3", n: 114, containedIn: ["p502-solo-two", "p502-solo-measurable"], description: "Measurable disease after two lines" },
      { id: "p502-solo-measurable-later", trial: "solo3", n: 109, containedIn: ["p502-solo-later", "p502-solo-measurable"], description: "Measurable disease after at least three lines" },
      { id: "p502-solo-measurable-three", trial: "solo3", n: 59, containedIn: ["p502-solo-three", "p502-solo-measurable-later"], description: "Measurable disease after three lines" },
      { id: "p502-solo-measurable-four", trial: "solo3", n: 50, containedIn: ["p502-solo-four", "p502-solo-measurable-later"], description: "Measurable disease after at least four lines" },
      { id: "p502-solo-plasma", trial: "solo3", n: 170, containedIn: "p502-solo", description: "Evaluable plasma before treatment" },
      { id: "p502-solo-reversion", trial: "solo3", n: 6, containedIn: "p502-solo-plasma", description: "Baseline BRCA reversion, all treated with olaparib" },
    ], bindings: [], claims: [], defeaters: [],
  },
  "ovarian-maintenance": {
    cohorts: [
      { id: "p502-paola-older", trial: "paola-1", n: 142, containedIn: "paola-itt", description: "PAOLA-1 patients aged 70 or older at diagnosis" },
      { id: "p502-paola-ola", trial: "paola-1", n: 535, containedIn: "paola-itt", overlapsWith: ["p502-paola-older"], description: "Olaparib plus bevacizumab age comparison" },
      { id: "p502-gvs-ola", trial: "paola-1", n: 82, containedIn: ["p502-paola-older", "p502-paola-ola"], description: "Older olaparib recipients with a baseline geriatric vulnerability score" },
      { id: "p502-gvs-placebo", trial: "paola-1", n: 30, containedIn: "p502-paola-older", description: "Older placebo recipients with a baseline geriatric vulnerability score" },
    ], bindings: [], claims: [], defeaters: [],
  },
  "t-cell-lymphoma": {
    cohorts: [
      { id: "p502-dd-full", trial: "e7777-ctcl", n: 98, description: "Full analysis set at the selected dose, including lead-in patients" },
      { id: "p502-dd-local", trial: "e7777-ctcl", n: 71, containedIn: "p502-dd-full", description: "Investigator eligibility and response assessment" },
      { id: "p502-dd", trial: "e7777-ctcl", n: 69, containedIn: "p502-dd-local", description: "Primary efficacy set by central review" },
      { id: "p502-dd-resp-central", trial: "e7777-ctcl", n: 25, containedIn: "p502-dd", description: "Responders by independent review" },
      { id: "p502-dd-resp-local", trial: "e7777-ctcl", n: 30, containedIn: "p502-dd-local", description: "Responders by investigator review" },
      { id: "p502-dd-skin", trial: "e7777-ctcl", n: 64, containedIn: "p502-dd", description: "Paired skin assessments" },
      { id: "p502-dd-safety", trial: "e7777-ctcl", n: 69, containedIn: "p502-dd-full", description: "Stage IA to IIIB safety set" },
    ], bindings: [], claims: [], defeaters: [],
  },
  "metastatic-hrpos": {
    cohorts: [
      { id: "p502-mecca-all", trial: "mecca", n: 263, description: "All women randomly assigned in MECCA" },
      { id: "p502-mecca", trial: "mecca", n: 254, containedIn: "p502-mecca-all", description: "Started treatment with follow-up available" },
      { id: "p502-mecca-measurable", trial: "mecca", containedIn: "p502-mecca", description: "Measurable disease by RECIST" },
    ],
    bindings: meccaPfs.map(line => ({
      result: line.result, population: designs.mecca.population, endpoint: "progression-free-survival" as const,
      comparatorKind: designs.mecca.comparatorKind, ...meccaContrast,
    })),
    claims: [{
      id: "39746176-pfs-claim", kind: "effect", situation: designs.mecca.population, ...meccaContrast,
      outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
      statement: "In MECCA for first-line hormone receptor-positive, HER2-negative metastatic breast cancer, adding continuous low-dose capecitabine to an aromatase inhibitor reduced the hazard of progression or death in the 254 women analysed out of 263 randomly assigned (hazard ratio 0.58, 95% confidence interval 0.43 to 0.76), with uncertain variation by prior hormone therapy (interaction P = 0.054).",
      evidence: meccaPfs,
    }],
    defeaters: [{
      id: "39746176-pfs-claim-limit", target: { claim: "39746176-pfs-claim" }, basis: { result: "39746176-pfs" },
      kind: "undercutting", status: "residual",
      statement: "The open-label trial excluded women who did not start treatment or lacked follow-up. The comparison was with an aromatase inhibitor alone. Benefit remains uncertain in women with metastatic disease at diagnosis or no prior hormone therapy.",
    }],
  },
} as const satisfies SliceAdditions;

const limits = {
  solo: "The trial was open label. It compared olaparib with non-platinum chemotherapy in people with an inherited BRCA mutation.",
  survival: "The survival test was descriptive. More people in the chemotherapy group withdrew early or later took a PARP inhibitor. The interval crosses no effect.",
  lines: "The authors split the trial by prior treatment after the fact. The groups were small and the interval crosses no effect.",
  linesResponse: "The authors examined these small groups after the fact. The comparison cannot establish which patients benefit most.",
  older: "This planned exploratory subgroup included older patients who had completed initial treatment. Few had high vulnerability scores.",
  qol: "This exploratory comparison included selected older patients with some missing questionnaires. The interval crosses no effect.",
  dd: "The trial selected people with CD25-positive disease and pooled patients from the dose study and main study.",
  stage: "The small subgroups leave considerable uncertainty about response rates.",
  mecca: "The trial excluded people without treatment or follow-up after randomisation. The control was hormone therapy alone.",
  meccaSub: "These exploratory estimates come from smaller groups. Differences between them could be due to chance.",
};

export const pool502 = definePool({
  pool: 502, results: batch, additions, designs, limits, prefix: "",
  rules: {
    kind: (r, c) => r.endpointType === "safety" ? "safety" : c.design === designs.dd || r.subgroup ? "rate" : "effect",
    inference: (r, c) => c.design === designs.dd ? "single-arm" : r.endpointType === "safety" ? "rate-description"
      : r.subgroup || r.kind === "interaction-test" ? "randomized-subgroup" : "randomized-comparison",
    uncontrolled: { when: (_, c) => c.design === designs.dd, note: "Everyone received the drug. There was no control arm." },
  },
  readings: [
    ["39668137-response-odds", "solo", "objective-response", "solo", "In SOLO3, for platinum-sensitive relapsed ovarian cancer with an inherited BRCA mutation, comparing olaparib with non-platinum chemotherapy in measurable disease, the odds ratio for tumour response was 2.53 (95% confidence interval 1.4 to 4.58)."],
    ["39668137-pfs", "solo", "progression-free-survival", "solo", "In SOLO3, for platinum-sensitive relapsed ovarian cancer with an inherited BRCA mutation, comparing olaparib with non-platinum chemotherapy, the hazard ratio for progression or death was 0.62 (95% confidence interval 0.43 to 0.91)."],
    ["39668137-os", "solo", "overall-survival", "survival", "In SOLO3, for platinum-sensitive relapsed ovarian cancer with an inherited BRCA mutation, comparing olaparib with non-platinum chemotherapy, the hazard ratio for death was 1.07 (95% confidence interval 0.76 to 1.49)."],
    ["39668137-os-median", "solo", "overall-survival", "survival", "In SOLO3 for platinum-sensitive relapsed ovarian cancer with an inherited BRCA mutation, median survival was 34.9 months among 178 people assigned olaparib and 32.9 months among 88 assigned non-platinum chemotherapy."],
    ["39668137-os-two", "solo", "overall-survival", "lines", "In SOLO3, for platinum-sensitive relapsed ovarian cancer with an inherited BRCA mutation, comparing olaparib with non-platinum chemotherapy after two prior lines of chemotherapy, the hazard ratio for death was 0.83 (95% confidence interval 0.51 to 1.38)."],
    ["39668137-os-later", "solo", "overall-survival", "lines", "In SOLO3, for platinum-sensitive relapsed ovarian cancer with an inherited BRCA mutation, comparing olaparib with non-platinum chemotherapy after at least three prior lines of chemotherapy, the hazard ratio for death was 1.33 (95% confidence interval 0.84 to 2.18)."],
    ["39668137-response-all", "solo", "objective-response", "solo", "In SOLO3 for measurable platinum-sensitive relapsed ovarian cancer, central reviewers saw an unconfirmed response in 109 of 151 people on olaparib and 37 of 72 on non-platinum chemotherapy."],
    ["39668137-response-two", "solo", "objective-response", "linesResponse", "In SOLO3 for measurable platinum-sensitive relapsed ovarian cancer after two previous lines of chemotherapy, central reviewers saw an unconfirmed response in 65 of 76 people on olaparib and 23 of 38 on non-platinum chemotherapy."],
    ["39668137-response-three", "solo", "objective-response", "linesResponse", "In SOLO3 for measurable platinum-sensitive relapsed ovarian cancer after three previous lines of chemotherapy, central reviewers saw an unconfirmed response in 25 of 37 people on olaparib and 7 of 22 on non-platinum chemotherapy."],
    ["39668137-response-later", "solo", "objective-response", "linesResponse", "In SOLO3 for measurable platinum-sensitive relapsed ovarian cancer after at least three previous lines of chemotherapy, central reviewers saw an unconfirmed response in 44 of 75 people on olaparib and 14 of 34 on non-platinum chemotherapy."],
    ["39668137-response-four", "solo", "objective-response", "linesResponse", "In SOLO3 for measurable platinum-sensitive relapsed ovarian cancer after at least four previous lines of chemotherapy, central reviewers saw an unconfirmed response in 19 of 38 people on olaparib and 7 of 12 on non-platinum chemotherapy."],
    ["39673779-older-severe", "paola", "adverse-event", "older", "In the older subgroup of PAOLA-1 after first-line treatment for advanced ovarian cancer, an adverse event of grade three or higher occurred in 71 of 104 people on olaparib plus bevacizumab and 23 of 38 on placebo plus bevacizumab."],
    ["39673779-older-anaemia", "paola", "adverse-event", "older", "In the older subgroup of PAOLA-1 after first-line treatment for advanced ovarian cancer, anaemia of grade three or higher occurred in 22 of 104 people on olaparib plus bevacizumab and 0 of 38 on placebo plus bevacizumab."],
    ["39673779-older-hypertension", "paola", "adverse-event", "older", "In the older subgroup of PAOLA-1 after first-line treatment for advanced ovarian cancer, high blood pressure of grade three or higher occurred in 28 of 104 people on olaparib plus bevacizumab and 15 of 38 on placebo plus bevacizumab."],
    ["39673779-older-neutropenia", "paola", "adverse-event", "older", "In the older subgroup of PAOLA-1 after first-line treatment for advanced ovarian cancer, neutropenia of grade three or higher occurred in 10 of 104 people on olaparib plus bevacizumab and 4 of 38 on placebo plus bevacizumab."],
    ["39673779-older-platelets", "paola", "adverse-event", "older", "In the older subgroup of PAOLA-1 after first-line treatment for advanced ovarian cancer, low platelets of grade three or higher occurred in 2 of 104 people on olaparib plus bevacizumab and 1 of 38 on placebo plus bevacizumab."],
    ["39673779-older-lymphopenia", "paola", "adverse-event", "older", "In the older subgroup of PAOLA-1 after first-line treatment for advanced ovarian cancer, low lymphocyte counts of grade three or higher occurred in 9 of 104 people on olaparib plus bevacizumab and 1 of 38 on placebo plus bevacizumab."],
    ["39673779-older-stop", "paola", "treatment-discontinuation", "older", "In the older subgroup of PAOLA-1 after first-line treatment for advanced ovarian cancer, treatment discontinuation due to side effects occurred in 28 of 104 people on olaparib plus bevacizumab and 4 of 38 on placebo plus bevacizumab."],
    ["39673779-qol-global", "paola", "quality-of-life", "qol", "In the older subgroup of PAOLA-1 after first-line treatment for advanced ovarian cancer, the adjusted difference in global health scores for olaparib versus placebo with bevacizumab was +4.47 points (95% confidence interval -0.49 to 9.42)."],
    ["39673779-qol-cognition", "paola", "quality-of-life", "qol", "In the older subgroup of PAOLA-1 after first-line treatment for advanced ovarian cancer, the adjusted difference in cognitive functioning scores for olaparib versus placebo with bevacizumab was +4.82 points (95% confidence interval -0.57 to 10.21)."],
    ["39673779-qol-attitude", "paola", "quality-of-life", "older", "In the older subgroup of PAOLA-1 after first-line treatment for advanced ovarian cancer, the adjusted difference in attitude to disease and treatment scores for olaparib versus placebo with bevacizumab was +6.82 points (95% confidence interval 0.25 to 13.4)."],
    ["39700456-response", "dd", "objective-response", "dd", "In the Foss trial of denileukin diftitox-cxdl for previously treated cutaneous T-cell lymphoma, independent reviewers found responses in 25 of 69 people (36.2%, 95% confidence interval 25.0% to 48.7%)."],
    ["39700456-local-response", "dd", "objective-response", "dd", "In the Foss trial of denileukin diftitox-cxdl for previously treated cutaneous T-cell lymphoma, investigators found responses in 30 of 71 people in their assessment group."],
    ["39700456-grs-3", "dd", "complete-response", "dd", "In the Foss trial of denileukin diftitox-cxdl for previously treated cutaneous T-cell lymphoma, independent reviewers found complete responses in 6 of 69 people."],
    ["39700456-response-early", "dd", "objective-response", "stage", "In the Foss trial of denileukin diftitox-cxdl for previously treated cutaneous T-cell lymphoma, the response rate in people with stage IA, IB or IIA was 36.7% (95% confidence interval 19.9% to 56.1%)."],
    ["39700456-response-iib", "dd", "objective-response", "stage", "In the Foss trial of denileukin diftitox-cxdl for previously treated cutaneous T-cell lymphoma, the response rate in people with stage IIB was 45.8% (95% confidence interval 25.6% to 67.2%)."],
    ["39700456-response-iii", "dd", "objective-response", "stage", "In the Foss trial of denileukin diftitox-cxdl for previously treated cutaneous T-cell lymphoma, the response rate in people with stage IIIA or IIIB was 20% (95% confidence interval 4.3% to 48.1%)."],
    ["39700456-response-prior", "dd", "objective-response", "stage", "In the Foss trial of denileukin diftitox-cxdl for previously treated cutaneous T-cell lymphoma, the response rate in people with prior treatment with an HDAC inhibitor, brentuximab vedotin or mogamulizumab was 35.3% (95% confidence interval 19.7% to 53.5%)."],
    ["39700456-ae-2", "dd", "adverse-event", "dd", "In the Foss trial of denileukin diftitox-cxdl for previously treated cutaneous T-cell lymphoma, 68 of 69 people in the safety analysis had an adverse event during treatment."],
    ["39700456-ae-3", "dd", "adverse-event", "dd", "In the Foss trial of denileukin diftitox-cxdl for previously treated cutaneous T-cell lymphoma, 30 of 69 people in the safety analysis had an adverse event of grade three or higher."],
    ["39700456-ae-5", "dd", "adverse-event", "dd", "In the Foss trial of denileukin diftitox-cxdl for previously treated cutaneous T-cell lymphoma, 26 of 69 people in the safety analysis had a serious adverse event."],
    ["39700456-ae-6", "dd", "adverse-event", "dd", "In the Foss trial of denileukin diftitox-cxdl for previously treated cutaneous T-cell lymphoma, 0 of 69 people in the safety analysis had a fatal serious adverse event."],
    ["39700456-ae-11", "dd", "treatment-discontinuation", "dd", "In the Foss trial of denileukin diftitox-cxdl for previously treated cutaneous T-cell lymphoma, 8 of 69 people in the safety analysis stopped the drug because of a treatment-emergent adverse event."],
    ["39700456-special-infusion", "dd", "adverse-event", "dd", "In the Foss trial of denileukin diftitox-cxdl for previously treated cutaneous T-cell lymphoma, 73.9% of 69 people had an infusion reaction under the study definition of events of special interest."],
    ["39700456-special-allergy", "dd", "adverse-event", "dd", "In the Foss trial of denileukin diftitox-cxdl for previously treated cutaneous T-cell lymphoma, 68.1% of 69 people had hypersensitivity under the study definition of events of special interest."],
    ["39700456-special-liver", "dd", "adverse-event", "dd", "In the Foss trial of denileukin diftitox-cxdl for previously treated cutaneous T-cell lymphoma, 36.2% of 69 people had liver toxicity under the study definition of events of special interest."],
    ["39700456-special-leak", "dd", "adverse-event", "dd", "In the Foss trial of denileukin diftitox-cxdl for previously treated cutaneous T-cell lymphoma, 20.3% of 69 people had capillary leak syndrome under the study definition of events of special interest."],
    ["39700456-special-leak-severe", "dd", "adverse-event", "dd", "In the Foss trial of denileukin diftitox-cxdl for previously treated cutaneous T-cell lymphoma, 5.8% of 69 people had capillary leak syndrome of grade three or higher under the study definition of events of special interest."],
    ["39746176-os", "mecca", "overall-survival", "mecca", "In MECCA for first-line treatment of hormone receptor-positive, HER2-negative metastatic breast cancer, comparing low-dose capecitabine plus an aromatase inhibitor with an aromatase inhibitor alone in 254 of 263 women randomly assigned, the hazard ratio for death was 0.58 (95% confidence interval 0.37 to 0.93)."],
    ["39746176-pfs-median", "mecca", "progression-free-survival", "mecca", "In MECCA for hormone receptor-positive, HER2-negative metastatic breast cancer, median time to progression or death was 20.9 months in 126 women starting capecitabine plus an aromatase inhibitor and 11.9 months in 128 starting an aromatase inhibitor alone."],
    ["39746176-response", "mecca", "objective-response", "mecca", "In MECCA for first-line treatment of hormone receptor-positive, HER2-negative metastatic breast cancer, comparing low-dose capecitabine plus an aromatase inhibitor with an aromatase inhibitor alone, the odds ratio for objective response was 1.79 (95% confidence interval 1.04 to 3.08)."],
    ["39746176-measurable", "mecca", "objective-response", "meccaSub", "In MECCA for first-line treatment of hormone receptor-positive, HER2-negative metastatic breast cancer, comparing low-dose capecitabine plus an aromatase inhibitor with an aromatase inhibitor alone in women with measurable disease, the odds ratio for objective response was 2.05 (95% confidence interval 1.16 to 3.61)."],
    ["39746176-stop", "mecca", "treatment-discontinuation", "mecca", "In MECCA for first-line hormone receptor-positive, HER2-negative metastatic breast cancer, treatment discontinuation because of side effects occurred in 21 of 126 women on capecitabine plus an aromatase inhibitor and 7 of 128 on an aromatase inhibitor alone."],
    ["39746176-ast", "mecca", "adverse-event", "mecca", "In MECCA for first-line hormone receptor-positive, HER2-negative metastatic breast cancer, a grade three rise in aspartate aminotransferase occurred in 3 of 126 women on capecitabine plus an aromatase inhibitor and 1 of 128 on an aromatase inhibitor alone."],
  ],
});
