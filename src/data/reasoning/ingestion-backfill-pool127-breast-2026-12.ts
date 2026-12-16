import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool127-breast-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { NEOADJUVANT_TNBC, STAGE_II_III_TNBC } from "./tnbc-residual/situations";

// SHA-256 of Europe PMC fullTextXML before parsing.
// PMC7907367 fff0f939856edf50be76c5d49180ea538968c08174a926093651ed95b59561f0
// PMC9953797 188f558cfa7caf27a8e0ecd3c8615d85878f255a6953d0c07fadc60491575748
// PMC11461162 ee240f6935d29efdc979b051b2e9f6cd726b0b5b372a746c29b2b4928dfe622e
// PMC13264094 0798029d436b77cb1b32090a0dedde65bfb654def0a20240dcc21ccb0cf63f56

// The EFS clock follows the original trial report (keynote-522-efs-hr-itt-2022).
// The quality-of-life paper repeats that analysis and reports the same cutoff.
// The MRI paper's nodal rows do not reconcile with their totals. Table 1
// gives one test per characteristic, never a test for each pair of categories.
const limits = {
  slide: "The pathologist scored broad bands of infiltration. The interval includes no association and the model does not adjust for stage or treatment.",
  multiple: "The authors tested many cell types. The false discovery rate was high. These unadjusted estimates depend on the scale of the inferred cell abundance and cannot predict benefit from a drug.",
  replication: "The interval includes both lower and higher hazards. Treatment and nodal status differed between cohorts, limiting comparison with the earlier series.",
  caseMix: "Only patients with serial scans and pathology contributed. Some groups were very small. The test covers the whole characteristic and cannot establish a difference between individual groups.",
  scan: "The researchers chose imaging thresholds using these same patients and grouped scans by the later surgical result. The averages cannot establish whether a patient can safely omit surgery or change treatment.",
  prior: "This is the earlier trial comparison in the same participants. It cannot isolate the effect of postoperative treatment or establish an overall survival benefit.",
  tox: "This paper repeats selected severe events across both treatment phases. Categories can overlap, and the rates cannot identify when the symptoms occurred.",
  immune: "These events span both treatment phases. A zero count cannot exclude rare harm, and general quality-of-life questionnaires may miss immune reactions.",
  pro: "The trial lacked power for these questionnaire comparisons. Multiple testing and missing responses limit interpretation. Similar means cannot establish equivalence.",
  post: "Fewer patients started postoperative treatment on the pembrolizumab arm. This selected comparison used a new baseline and cannot isolate the effect of treatment after surgery.",
  panel: "The panels share genes and use overlapping patient series. A survival association cannot establish who benefits from chemotherapy or predict complete response in an individual.",
  adjusted: "Adjustment cannot remove all differences between expression groups. These models reuse the same cohort and cannot show that changing treatment based on the score improves survival.",
};

const extra: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p127-tcga-slides", n: 103, description: "TCGA triple-negative cancers with lymphocyte scores from a pathologist." },
    { id: "p127-met-cib", n: 196, description: "METABRIC triple-negative cancers with overall survival and expression data for CIBERSORT." },
    { id: "p127-met-panel", n: 276, description: "METABRIC triple-negative breast cancer series used to evaluate the lymphocyte signatures." },
    { id: "p127-breast-neoadjuvant", n: 1141, trial: "keynote-522", containedIn: "keynote-522-itt", description: "QLQ-BR23 analysis before surgery." },
    { id: "p127-breast-adjuvant", n: 844, trial: "keynote-522", containedIn: "keynote-522-itt", description: "QLQ-BR23 analysis after surgery." },
    { id: "p127-vas-neoadjuvant", n: 1146, trial: "keynote-522", containedIn: "keynote-522-itt", description: "EQ-5D analysis before surgery." },
    { id: "p127-vas-adjuvant", n: 850, trial: "keynote-522", containedIn: "keynote-522-itt", description: "EQ-5D analysis after surgery." },
  ],
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind"> & { population: Situation };
const tnbc: Situation = { cancer: "breast-cancer", receptorStatus: ["triple-negative"] };
const observation = (id: string) => ({ kind: "observation" as const, id });
const measured = (id: string, population = tnbc): Design => ({
  population, intervention: [observation(id)], comparatorKind: "none",
});
const panel = (id: string): Design => ({
  population: tnbc, intervention: [observation("high-" + id)], comparator: [observation("low-" + id)], comparatorKind: "active",
});
const kn: Design = { population: STAGE_II_III_TNBC, intervention: ["pembrolizumab"], comparatorKind: "placebo" };
const designs = {
  til: measured("histological-lymphocyte-infiltration"),
  cd8: measured("cd8-t-cell-abundance"),
  cd4: measured("activated-memory-cd4-t-cell-abundance"),
  m1: measured("m1-macrophage-abundance"),
  gd: measured("gamma-delta-t-cell-abundance"),
  panel30: panel("til-30-expression"),
  panel80: panel("til-80-expression"),
  stage: measured("clinical-stage", NEOADJUVANT_TNBC),
  size: measured("clinical-t-category", NEOADJUVANT_TNBC),
  histology: measured("histologic-type", NEOADJUVANT_TNBC),
  volume: measured("functional-tumour-volume-on-mri", NEOADJUVANT_TNBC),
  kn,
  post: { ...kn, population: { ...STAGE_II_III_TNBC, phase: ["post-neoadjuvant"] } },
} satisfies Record<string, Design>;

const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string][] = [
  ["p127-tcga-til-dfs", "til", "disease-free-survival", "slide", "In TCGA, the unadjusted hazard ratio for disease-free survival per unit of pathologist-scored tumour-infiltrating lymphocytes was 0.88."],
  ["p127-tcga-cd8-dfs", "cd8", "disease-free-survival", "multiple", "In TCGA, the unadjusted hazard ratio for disease-free survival per unit of the estimated abundance of CD8 T cells was 0.060 (false discovery rate 0.67)."],
  ["p127-tcga-cd4-os", "cd4", "overall-survival", "multiple", "In TCGA, the unadjusted hazard ratio for overall survival per unit of the estimated abundance of activated memory CD4 T cells was 0.0000063 (false discovery rate 0.28)."],
  ["p127-tcga-cd4-dfs", "cd4", "disease-free-survival", "multiple", "In TCGA, the unadjusted hazard ratio for disease-free survival per unit of the estimated abundance of activated memory CD4 T cells was 0.0000031 (false discovery rate 0.26)."],
  ["p127-tcga-m1-os", "m1", "overall-survival", "multiple", "In TCGA, the unadjusted hazard ratio for overall survival per unit of the estimated abundance of M1 macrophages was 0.00084 (false discovery rate 0.26)."],
  ["p127-tcga-m1-dfs", "m1", "disease-free-survival", "multiple", "In TCGA, the unadjusted hazard ratio for disease-free survival per unit of the estimated abundance of M1 macrophages was 0.012 (false discovery rate 0.61)."],
  ["p127-met-cd8-os", "cd8", "overall-survival", "replication", "In METABRIC, the unadjusted hazard ratio for overall survival per unit of the estimated abundance of CD8 T cells was 1.081 (false discovery rate 1.00)."],
  ["p127-met-cd4-os", "cd4", "overall-survival", "multiple", "In METABRIC, the unadjusted hazard ratio for overall survival per unit of the estimated abundance of activated memory CD4 T cells was 0.091 (false discovery rate 0.74)."],
  ["p127-met-m1-os", "m1", "overall-survival", "multiple", "In METABRIC, the unadjusted hazard ratio for overall survival per unit of the estimated abundance of M1 macrophages was 0.16 (false discovery rate 0.59)."],
  ["p127-met-gd-os", "gd", "overall-survival", "multiple", "In METABRIC, the unadjusted hazard ratio for overall survival per unit of the estimated abundance of gamma delta T cells was 0.0089 (false discovery rate 0.48)."],
  ["p127-mri-stage", "stage", "pathologic-complete-response", "caseMix", "Complete pathological response occurred in 7 of 10 patients with stage I, 34 of 68 with stage II and 8 of 22 with stage III disease."],
  ["p127-mri-size", "size", "pathologic-complete-response", "caseMix", "Complete pathological response occurred in 11 of 15 T1, 30 of 63 T2, 6 of 16 T3 and 2 of 6 T4 tumours."],
  ["p127-mri-histology", "histology", "pathologic-complete-response", "caseMix", "The MRI cohort recorded complete pathological response in 45 of 87 invasive ductal and 3 of 10 metaplastic cancers."],
  ["p127-mri-ftv-3", "volume", "pathologic-complete-response", "scan", "Mean functional tumour volume at baseline, measured one minute after contrast, was 4.22 cubic centimetres without a complete pathological response and 1.25 cubic centimetres with one."],
  ["p127-mri-ftv-4", "volume", "pathologic-complete-response", "scan", "Mean functional tumour volume after two cycles, measured one minute after contrast, was 4.22 cubic centimetres without a complete pathological response and 1.6 cubic centimetres with one."],
  ["p127-mri-ftv-6", "volume", "pathologic-complete-response", "scan", "Mean change from baseline in functional tumour volume after two cycles, measured one minute after contrast, was -48.01% without a complete pathological response and -64.94% with one."],
  ["p127-mri-ftv-9", "volume", "pathologic-complete-response", "scan", "Mean functional tumour volume at baseline, measured two and a half minutes after contrast, was 14.66 cubic centimetres without a complete pathological response and 11.16 cubic centimetres with one."],
  ["p127-mri-ftv-11", "volume", "pathologic-complete-response", "scan", "Mean functional tumour volume after four cycles, measured two and a half minutes after contrast, was 0.93 cubic centimetres without a complete pathological response and 0.49 cubic centimetres with one."],
  ["p127-mri-ftv-12", "volume", "pathologic-complete-response", "scan", "Mean change from baseline in functional tumour volume after two cycles, measured two and a half minutes after contrast, was -47.06% without a complete pathological response and -76.96% with one."],
  ["p127-mri-ftv-13", "volume", "pathologic-complete-response", "scan", "Mean change from baseline in functional tumour volume after four cycles, measured two and a half minutes after contrast, was -71.15% without a complete pathological response and -92.07% with one."],
  ["p127-kn-efs", "kn", "event-free-survival", "prior", "In KEYNOTE-522 (quality-of-life report), the earlier event-free survival hazard ratio of 0.63 for the pembrolizumab regimen versus placebo is repeated."],
  ["p127-kn-neut", "kn", "adverse-event", "tox", "In KEYNOTE-522 (early triple-negative breast cancer), grade 3 or higher treatment-related neutropenia was reported in 34.5% with the pembrolizumab regimen and 33.4% with the placebo regimen."],
  ["p127-kn-anc", "kn", "adverse-event", "tox", "In KEYNOTE-522 (early triple-negative breast cancer), grade 3 or higher treatment-related decreased neutrophil count was reported in 18.6% with the pembrolizumab regimen and 23.1% with the placebo regimen."],
  ["p127-kn-anaemia", "kn", "adverse-event", "tox", "In KEYNOTE-522 (early triple-negative breast cancer), grade 3 or higher treatment-related anaemia was reported in 18% with the pembrolizumab regimen and 14.9% with the placebo regimen."],
  ["p127-kn-alt", "kn", "adverse-event", "tox", "In KEYNOTE-522 (early triple-negative breast cancer), grade 3 or higher treatment-related increased alanine aminotransferase was reported in 5.5% with the pembrolizumab regimen and 2.3% with the placebo regimen."],
  ["p127-kn-immune", "kn", "adverse-event", "immune", "In KEYNOTE-522 (early triple-negative breast cancer), grade 3 or higher immune-mediated adverse events occurred in 12.9% with the pembrolizumab regimen and 1% with the placebo regimen."],
  ["p127-kn-skin", "kn", "adverse-event", "immune", "In KEYNOTE-522 (early triple-negative breast cancer), grade 3 or higher immune-mediated severe skin reaction was reported in 4.7% with the pembrolizumab regimen and 0.3% with the placebo regimen."],
  ["p127-kn-pituitary", "kn", "adverse-event", "immune", "In KEYNOTE-522 (early triple-negative breast cancer), grade 3 or higher immune-mediated hypophysitis was reported in 1.3% with the pembrolizumab regimen and 0% with the placebo regimen."],
  ["p127-kn-adrenal", "kn", "adverse-event", "immune", "In KEYNOTE-522 (early triple-negative breast cancer), grade 3 or higher immune-mediated adrenal insufficiency was reported in 1% with the pembrolizumab regimen and 0% with the placebo regimen."],
  ["p127-kn-mood-pre", "kn", "quality-of-life", "pro", "In KEYNOTE-522 (neoadjuvant phase before surgery), the difference in mean change in emotional functioning was -0.69 points for pembrolizumab versus placebo."],
  ["p127-kn-mood-post", "post", "quality-of-life", "post", "In KEYNOTE-522 (adjuvant phase after surgery), the difference in mean change in emotional functioning was -0.6 points for pembrolizumab versus placebo."],
  ["p127-kn-breast-pre", "kn", "quality-of-life", "pro", "In KEYNOTE-522 (neoadjuvant phase before surgery), the difference in mean change in breast symptoms was -0.13 points for pembrolizumab versus placebo."],
  ["p127-kn-breast-post", "post", "quality-of-life", "post", "In KEYNOTE-522 (adjuvant phase after surgery), the difference in mean change in breast symptoms was 0.29 points for pembrolizumab versus placebo."],
  ["p127-kn-vas-pre", "kn", "quality-of-life", "pro", "In KEYNOTE-522 (neoadjuvant phase before surgery), the difference in mean change in self-rated health was -1.61 points for pembrolizumab versus placebo."],
  ["p127-kn-vas-post", "post", "quality-of-life", "post", "In KEYNOTE-522 (adjuvant phase after surgery), the difference in mean change in self-rated health was -0.59 points for pembrolizumab versus placebo."],
  ["p127-til-km80", "panel80", "recurrence-free-survival", "panel", "In KMPlotter, the hazard ratio for relapse-free survival was 0.38 for high versus low expression of the 80-gene lymphocyte signature."],
  ["p127-til-met80", "panel80", "recurrence-free-survival", "adjusted", "In METABRIC, the adjusted hazard ratio for relapse-free survival was 0.56 for high versus low expression of the 80-gene lymphocyte signature."],
  ["p127-til-met30", "panel30", "recurrence-free-survival", "panel", "In METABRIC, the unadjusted hazard ratio for relapse-free survival was 0.63 for high versus low expression of the 30-gene lymphocyte signature."],
  ["p127-til-adj30", "panel30", "recurrence-free-survival", "adjusted", "In METABRIC, the adjusted hazard ratio for relapse-free survival was 0.64 for high versus low expression of the 30-gene lymphocyte signature."],
  ["p127-til-km30", "panel30", "recurrence-free-survival", "panel", "In KMPlotter, the hazard ratio for relapse-free survival was 0.39 for high versus low expression of the 30-gene lymphocyte signature."],
];

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

for (const [result, route, endpoint, limitation, statement] of readings) {
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 127 result " + result);
  const { population, comparatorKind, ...contrast }: Design = designs[route];
  const id = result + "-claim";
  const limit = limits[limitation];
  const uncontrolled = route !== "kn" && route !== "post";
  const safety = endpoint === "adverse-event";
  const descriptive = route === "post" || safety;
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
  extra.claims.push({
    id, statement, situation: population, ...contrast, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: safety ? "safety" : uncontrolled ? "prognosis" : descriptive ? "rate" : "effect",
    evidence: [{
      result, direction: "supports",
      inference: uncontrolled ? "prognostic-association" : descriptive ? "observational-comparison" : "randomized-comparison",
      applicability: r.analysis === "exploratory" ? { analysis: limit } : {},
    }],
  });
  extra.defeaters.push({
    id: id + (uncontrolled ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
    kind: "undercutting", status: uncontrolled ? "open" : "residual",
    statement: uncontrolled ? "There was no randomised treatment control group. " + limit : limit,
  });
}

export function appendPool127(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  if (name !== "tnbc-residual") return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
