import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Europe PMC fullTextXML, SHA-256 of each JATS response.
// PMC10060155 4d6c93eb78416712346c8cc0f9966226955be12424f4482ee732f326fe05a43e
// PMC12664381 ec6a8e3a47426363e94d73f346a4219e5e63617086dd0416c70ad8dd3adec5bc
// PMC11687943 6b7308630aed2dc73cd973c73d17d9ff6b92992054496e0301221734944eb506
// PMC10957466 0a865ff7eb79aa13928a0e6cb28d18849f1cc997c59fdf1cf25c84abac7dc074

function addition(): SliceAddition {
  return { claims: [], bindings: [], cohorts: [], defeaters: [] };
}

const leukaemia = addition();
const by19 = addition();
const cord = addition();
const additions: Record<string, SliceAddition> = {
  "aml-mds-treatment": leukaemia,
  "all-treatment": by19,
  "dlbcl-treatment": cord,
};

export function appendPool63(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    claims: [...slice.claims, ...extra.claims],
    bindings: [...slice.bindings, ...extra.bindings],
    cohorts: [...slice.cohorts, ...extra.cohorts],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

const acute: Situation = { cancer: "leukaemia" };
const aml: Situation = { cancer: "aml", amlSetting: ["relapsed-refractory"] };
const all: Situation = { cancer: "all-leukemia", allSetting: ["relapsed-refractory"] };
const ball: Situation = { ...all, allLineage: ["b-cell"] };
const cll: Situation = { cancer: "cll" };
const nhl: Situation = { cancer: "non-hodgkin-lymphoma" };
const dlbcl: Situation = { cancer: "dlbcl" };
const byMixed: Situation[] = [{ cancer: "all-leukemia" }, nhl, cll, { cancer: "cml" }];
const nkMixed: Situation[] = [dlbcl, nhl, cll, { cancer: "all-leukemia" }];

const pooled = "The study pooled several B-cell cancers. The estimate cannot be assigned to a single diagnosis.";
const episodes = "The safety denominator counts infusions. Some patients contributed twice, so the rate cannot be read as an individual risk.";
const evaluation = "The response analysis excluded some infused patients and combined different diagnoses and response criteria.";
const centre = "The centres treated different age groups and diagnoses. Their small response samples cannot support a comparison between centres.";
const small = "The small subgroup gives an uncertain estimate. The study did not establish a difference between subgroups.";
const nhlLimit = "The response analysis reports six patients with lymphoma, although the abstract lists five. The denominator here follows the response section.";
const selected = "This estimate is conditional on an earlier response, a further treatment or an available assessment. It cannot describe everyone who started therapy.";
const cyto = "This measures disappearance of a chromosome abnormality in patients who had already cleared blasts. It cannot establish clinical remission in the full cohort.";
const escalation = "Doses varied during escalation. Treatment-emergent events include complications of the underlying leukaemia.";
const early = "The dose escalation study explored response in selected leukaemias with a KMT2A rearrangement or an NPM1 mutation.";
const survival = "Follow-up was limited and some patients subsequently received transplants. Survival cannot be attributed to the study treatment alone.";
const safety = "The safety analysis included all treated patients with KMT2A rearrangements. Events occurring on treatment can also reflect the underlying illness.";
const interim = "Enrolment stopped early for efficacy. These interim results concern centrally confirmed KMT2A rearrangements and may change with follow-up.";
const threshold = "The trial tested a protocol response threshold. The threshold gives no estimate of how patients would have fared on another treatment.";
const nkLimit = "The study combined dose escalation and expansion across different diagnoses. Its follow-up ended after a year.";
const conditioning = "The safety table includes events through day 40 regardless of cause. Lymphodepleting chemotherapy also caused blood count changes.";

function study(slice: SliceAddition, intervention: ResultBindingInput["intervention"], regimen: string) {
  return (id: string, population: Situation | Situation[], endpoint: Endpoint, statement: string, limit: string, notes: string[] = []) => {
    const situation = Array.isArray(population) ? population[0] : population;
    const applicability = Object.fromEntries(notes.map(key => [key, limit]));
    if (Array.isArray(population)) applicability.cancer = pooled;
    const treatment = { intervention, comparator: [], regimen };
    slice.bindings.push({ result: id, population, endpoint, ...treatment, comparatorKind: "none" });
    slice.claims.push({
      id, situation, statement, outcome: { endpoint }, ...treatment,
      kind: endpoint === "adverse-event" || endpoint === "treatment-discontinuation" ? "safety" : "rate",
      evidence: [{ result: id, direction: "supports", inference: "single-arm", applicability }],
    });
    slice.defeaters.push({
      id: id + "-no-control", target: { claim: id }, basis: { result: id }, kind: "undercutting",
      status: "open", statement: "There was no concurrent control group. " + limit,
    });
  };
}

// PMID 36922593
leukaemia.cohorts.push(
  { id: "p63-rev-all", trial: "augment-101", n: 68,
    description: "AUGMENT-101 dose escalation, all treated patients with relapsed or refractory acute leukaemia" },
  { id: "p63-rev-eval", trial: "augment-101", n: 60, containedIn: "p63-rev-all",
    description: "AUGMENT-101 dose escalation, evaluable patients with KMT2A rearrangement or mutated NPM1" },
  { id: "p63-rev-cr", trial: "augment-101", n: 18, containedIn: "p63-rev-eval",
    description: "AUGMENT-101 dose escalation, patients achieving complete remission with full or partial count recovery" },
  { id: "p63-rev-cyto", trial: "augment-101", n: 25, containedIn: "p63-rev-kmt",
    description: "AUGMENT-101 dose escalation, KMT2A-rearranged disease with morphologic clearance assessed for cytogenetic response" },
  { id: "p63-rev-aml", trial: "augment-101", n: 49, containedIn: "p63-rev-eval",
    description: "AUGMENT-101 dose escalation, evaluable patients with acute myeloid leukaemia" },
  { id: "p63-rev-all-lineage", trial: "augment-101", n: 10, containedIn: "p63-rev-eval",
    description: "AUGMENT-101 dose escalation, evaluable patients with acute lymphoblastic leukaemia" },
  { id: "p63-rev-child", trial: "augment-101", n: 8, containedIn: "p63-rev-eval",
    description: "AUGMENT-101 dose escalation, evaluable patients younger than 18 years" },
  { id: "p63-rev-adult", trial: "augment-101", n: 52, containedIn: "p63-rev-eval",
    description: "AUGMENT-101 dose escalation, evaluable adults" },
  { id: "p63-rev-kmt", trial: "augment-101", n: 46, containedIn: "p63-rev-eval",
    description: "AUGMENT-101 dose escalation, evaluable patients with rearranged KMT2A" },
  { id: "p63-rev-npm", trial: "augment-101", n: 14, containedIn: "p63-rev-eval",
    description: "AUGMENT-101 dose escalation, evaluable patients with mutated NPM1" },
);
const rev = study(leukaemia, ["revumenib"], "AUGMENT-101 dose escalation in relapsed or refractory acute leukaemia");
rev("p63-rev-crh", acute, "complete-response",
  "During revumenib dose escalation, 18 of 60 evaluable patients achieved complete remission with full or partial blood count recovery.", early, ["analysis"]);
rev("p63-rev-mrd", acute, "mrd-negativity",
  "Among patients in complete remission with full or partial recovery on revumenib, 14 of 18 had no detectable residual disease.", selected, ["subgroup", "analysis"]);
rev("p63-rev-orr", acute, "objective-response",
  "During revumenib dose escalation, 32 of 60 evaluable patients responded, including those who reached a morphologic leukaemia-free state.", early, ["analysis"]);
rev("p63-rev-aml", aml, "objective-response",
  "During revumenib dose escalation, 27 of 49 patients with acute myeloid leukaemia achieved morphologic remission.", small, ["subgroup", "analysis"]);
rev("p63-rev-all-lineage", all, "objective-response",
  "During revumenib dose escalation, 4 of 10 patients with acute lymphoblastic leukaemia achieved morphologic remission.", small, ["subgroup", "analysis"]);
rev("p63-rev-child", acute, "objective-response",
  "During revumenib dose escalation, 4 of 8 evaluable paediatric patients achieved morphologic remission.", small, ["subgroup", "analysis"]);
rev("p63-rev-adult", acute, "objective-response",
  "During revumenib dose escalation, 28 of 52 evaluable adults achieved morphologic remission.", small, ["subgroup", "analysis"]);
rev("p63-rev-kmt-orr", acute, "objective-response",
  "In the revumenib dose escalation study, 27 of 46 patients with rearranged KMT2A had an overall response.", small, ["subgroup", "analysis"]);
rev("p63-rev-kmt-crh", acute, "complete-response",
  "In the revumenib dose escalation study, 15 of 46 patients with rearranged KMT2A had complete remission with full or partial count recovery.", small, ["subgroup", "analysis"]);
rev("p63-rev-kmt-cr", acute, "complete-response",
  "In the revumenib dose escalation study, 9 of 46 patients with rearranged KMT2A had complete remission with full count recovery.", small, ["subgroup", "analysis"]);
rev("p63-rev-npm-orr", acute, "objective-response",
  "In the revumenib dose escalation study, 5 of 14 patients with mutated NPM1 had an overall response.", small, ["subgroup", "analysis"]);
rev("p63-rev-npm-crh", acute, "complete-response",
  "In the revumenib dose escalation study, 3 of 14 patients with mutated NPM1 had complete remission with full or partial count recovery.", small, ["subgroup", "analysis"]);
rev("p63-rev-npm-cr", acute, "complete-response",
  "In the revumenib dose escalation study, 3 of 14 patients with mutated NPM1 had complete remission with full count recovery.", small, ["subgroup", "analysis"]);
rev("p63-rev-cyto", acute, "complete-response",
  "After morphologic clearance on revumenib, 16 of 25 patients with rearranged KMT2A achieved a complete cytogenetic response.", cyto, ["subgroup", "analysis"]);
rev("p63-rev-os", acute, "overall-survival",
  "Median overall survival in the revumenib dose escalation efficacy cohort was 7 months.", survival, ["analysis"]);
rev("p63-rev-ae", acute, "adverse-event",
  "During revumenib dose escalation, 99% of patients had an adverse event.", escalation);
rev("p63-rev-related", acute, "adverse-event",
  "During revumenib dose escalation, 78% of patients had an adverse event judged related to treatment.", escalation);
rev("p63-rev-qt", acute, "adverse-event",
  "During revumenib dose escalation, investigators reported QT prolongation in 56% of patients.", escalation);
rev("p63-rev-nausea", acute, "adverse-event",
  "During revumenib dose escalation, investigators reported nausea in 50% of patients.", escalation);
rev("p63-rev-vomiting", acute, "adverse-event",
  "During revumenib dose escalation, investigators reported vomiting in 40% of patients.", escalation);
rev("p63-rev-severe-febrile", acute, "adverse-event",
  "During revumenib dose escalation, investigators reported grade 3 or higher febrile neutropenia in 31% of patients.", escalation);
rev("p63-rev-severe-thrombocytopenia", acute, "adverse-event",
  "During revumenib dose escalation, investigators reported grade 3 or higher thrombocytopenia in 19% of patients.", escalation);
rev("p63-rev-severe-sepsis", acute, "adverse-event",
  "During revumenib dose escalation, investigators reported grade 3 or higher sepsis in 18% of patients.", escalation);
rev("p63-rev-related-qt", acute, "adverse-event",
  "During revumenib dose escalation, investigators reported treatment-related QT prolongation in 53% of patients.", escalation);
rev("p63-rev-related-severe", acute, "adverse-event",
  "During revumenib dose escalation, investigators reported grade 3 or 4 treatment-related adverse events in 16% of patients.", escalation);
rev("p63-rev-related-qt-severe", acute, "adverse-event",
  "During revumenib dose escalation, investigators reported grade 3 treatment-related QT prolongation in 13% of patients.", escalation);
rev("p63-rev-diff", acute, "adverse-event",
  "During revumenib dose escalation, investigators reported grade 2 differentiation syndrome in 16% of patients.", escalation);
rev("p63-rev-related-diarrhoea", acute, "adverse-event",
  "During revumenib dose escalation, investigators reported grade 3 treatment-related diarrhoea in 3% of patients.", escalation);
rev("p63-rev-related-hypercalcaemia", acute, "adverse-event",
  "During revumenib dose escalation, investigators reported grade 3 treatment-related hypercalcaemia in 2% of patients.", escalation);
rev("p63-rev-related-tumour", acute, "adverse-event",
  "During revumenib dose escalation, investigators reported grade 3 treatment-related tumour lysis syndrome in 2% of patients.", escalation);
rev("p63-rev-related-anaemia", acute, "adverse-event",
  "During revumenib dose escalation, investigators reported grade 3 treatment-related anaemia in 3% of patients.", escalation);
rev("p63-rev-related-asthenia", acute, "adverse-event",
  "During revumenib dose escalation, investigators reported grade 3 treatment-related asthenia in 2% of patients.", escalation);
rev("p63-rev-related-fatigue", acute, "adverse-event",
  "During revumenib dose escalation, investigators reported grade 3 treatment-related fatigue in 2% of patients.", escalation);
rev("p63-rev-related-neutropenia", acute, "adverse-event",
  "During revumenib dose escalation, investigators reported grade 3 treatment-related neutropenia in 2% of patients.", escalation);
rev("p63-rev-related-thrombocytopenia", acute, "adverse-event",
  "During revumenib dose escalation, investigators reported grade 3 treatment-related thrombocytopenia in 2% of patients.", escalation);
rev("p63-rev-related-hypokalaemia", acute, "adverse-event",
  "During revumenib dose escalation, investigators reported grade 3 treatment-related hypokalaemia in 2% of patients.", escalation);
rev("p63-rev-severe-related-neutropenia", acute, "adverse-event",
  "During revumenib dose escalation, investigators reported grade 4 treatment-related neutropenia in 2% of patients.", escalation);
rev("p63-rev-severe-related-thrombocytopenia", acute, "adverse-event",
  "During revumenib dose escalation, investigators reported grade 4 treatment-related thrombocytopenia in 2% of patients.", escalation);
rev("p63-rev-stop", acute, "treatment-discontinuation",
  "No patient permanently stopped revumenib because of a treatment-related adverse event during dose escalation.", escalation);

// PMID 41322200
by19.cohorts.push(
  { id: "p63-by-all", n: 23,
    description: "BY19 (NCT05333302), all 23 patients infused for relapsed or refractory B-cell cancers" },
  { id: "p63-by-episodes", n: 27, overlapsWith: ["p63-by-all"],
    description: "BY19 safety analysis of 27 treatment episodes in 23 patients, including repeat infusions" },
  { id: "p63-by-eval", n: 20, containedIn: "p63-by-all",
    description: "BY19, 20 patients evaluable for response across both centres" },
  { id: "p63-by-v", n: 7, containedIn: "p63-by-eval",
    description: "BY19, patients treated in Vitebsk (VRCCC)" },
  { id: "p63-by-b", n: 13, containedIn: "p63-by-eval",
    description: "BY19, evaluable patients at the Belarusian paediatric oncology centre (BRC POHI)" },
  { id: "p63-by-ball", n: 14, containedIn: "p63-by-eval",
    description: "BY19, evaluable patients with relapsed or refractory B-cell acute lymphoblastic leukaemia" },
  { id: "p63-by-nhl", n: 6, containedIn: "p63-by-eval",
    description: "BY19, six patients in the reported non-Hodgkin lymphoma response analysis" },
  { id: "p63-by-repeat", n: 4, containedIn: "p63-by-all",
    description: "BY19, patients with B-cell acute lymphoblastic leukaemia receiving another infusion" },
  { id: "p63-by-graft", n: 8, containedIn: "p63-by-ball",
    description: "BY19, responders with B-cell acute lymphoblastic leukaemia who went on to transplant" },
  { id: "p63-by-ball-surv", containedIn: "p63-by-all", overlapsWith: ["p63-by-ball"],
    description: "BY19, infused patients with B-cell acute lymphoblastic leukaemia" },
  { id: "p63-by-nhl-surv", containedIn: "p63-by-all", overlapsWith: ["p63-by-nhl"],
    description: "BY19, infused patients with non-Hodgkin lymphoma" },
);
const by = study(by19, [{ kind: "strategy", id: "by19-cd19-car-t" }], "BY19 after lymphodepletion");
by("p63-by-ae", byMixed, "adverse-event",
  "The BY19 team recorded treatment-emergent adverse events in 92.6% of treatment episodes.", episodes);
by("p63-by-crs", byMixed, "adverse-event",
  "The BY19 team recorded cytokine release syndrome in 67% of treatment episodes.", episodes);
by("p63-by-severe-crs", byMixed, "adverse-event",
  "The BY19 team recorded grade 3 or higher cytokine release syndrome in 19% of treatment episodes.", episodes);
by("p63-by-icans", byMixed, "adverse-event",
  "The BY19 team recorded immune effector cell-associated neurotoxicity syndrome in 44% of treatment episodes.", episodes);
by("p63-by-severe-icans", byMixed, "adverse-event",
  "The BY19 team recorded grade 3 or higher immune effector cell-associated neurotoxicity syndrome in 18.5% of treatment episodes.", episodes);
by("p63-by-early-0", byMixed, "adverse-event",
  "The BY19 team recorded early blood cell toxicity in 81.5% of treatment episodes.", episodes);
by("p63-by-early-1", byMixed, "adverse-event",
  "The BY19 team recorded early grade 3 blood cell toxicity in 7.4% of treatment episodes.", episodes);
by("p63-by-early-2", byMixed, "adverse-event",
  "The BY19 team recorded early grade 4 blood cell toxicity in 74.1% of treatment episodes.", episodes);
by("p63-by-late-0", byMixed, "adverse-event",
  "The BY19 team recorded late blood cell toxicity in 29.6% of treatment episodes.", episodes);
by("p63-by-late-1", byMixed, "adverse-event",
  "The BY19 team recorded late grade 2 blood cell toxicity in 18.5% of treatment episodes.", episodes);
by("p63-by-late-2", byMixed, "adverse-event",
  "The BY19 team recorded late grade 4 blood cell toxicity in 11.1% of treatment episodes.", episodes);
by("p63-by-anaemia-0", byMixed, "adverse-event",
  "The BY19 team recorded anaemia in 96% of treatment episodes.", episodes);
by("p63-by-anaemia-1", byMixed, "adverse-event",
  "The BY19 team recorded grade 3 anaemia in 37% of treatment episodes.", episodes);
by("p63-by-anaemia-2", byMixed, "adverse-event",
  "The BY19 team recorded grade 4 anaemia in 3.7% of treatment episodes.", episodes);
by("p63-by-platelets-0", byMixed, "adverse-event",
  "The BY19 team recorded thrombocytopenia in 92.5% of treatment episodes.", episodes);
by("p63-by-platelets-1", byMixed, "adverse-event",
  "The BY19 team recorded grade 3 thrombocytopenia in 33% of treatment episodes.", episodes);
by("p63-by-platelets-2", byMixed, "adverse-event",
  "The BY19 team recorded grade 4 thrombocytopenia in 44.4% of treatment episodes.", episodes);
by("p63-by-eval-orr", byMixed, "objective-response",
  "After BY19, 16 of 20 evaluable patients had an objective response.", evaluation);
by("p63-by-eval-cr", byMixed, "complete-response",
  "After BY19, 15 of 20 evaluable patients had complete remission.", evaluation);
by("p63-by-v-orr", byMixed, "objective-response",
  "After BY19, 6 of 7 patients in Vitebsk had an objective response.", centre, ["subgroup"]);
by("p63-by-v-cr", byMixed, "complete-response",
  "After BY19, 5 of 7 patients in Vitebsk had complete remission.", centre, ["subgroup"]);
by("p63-by-b-cr", byMixed, "complete-response",
  "After BY19, 10 of 13 evaluable patients at the paediatric oncology centre had complete remission.", centre, ["subgroup"]);
by("p63-by-nhl-orr", nhl, "objective-response",
  "After BY19, 5 of 6 patients in the reported lymphoma subgroup had an objective response.", nhlLimit, ["subgroup"]);
by("p63-by-nhl-cr", nhl, "complete-response",
  "After BY19, 5 of 6 patients in the reported lymphoma subgroup had complete remission.", nhlLimit, ["subgroup"]);
by("p63-by-ball-orr", ball, "objective-response",
  "After BY19, 11 of 14 evaluable patients with B-cell acute lymphoblastic leukaemia had an objective response.", small, ["subgroup"]);
by("p63-by-ball-cr", ball, "complete-response",
  "After BY19, 10 of 14 evaluable patients with B-cell acute lymphoblastic leukaemia had complete remission.", small, ["subgroup"]);
by("p63-by-ball-mrd", ball, "mrd-negativity",
  "After BY19, 8 of 14 evaluable patients with B-cell acute lymphoblastic leukaemia had remission with no measurable residual disease by flow cytometry.", small, ["subgroup"]);
by("p63-by-os", byMixed, "overall-survival",
  "Across the BY19 cohort, median overall survival had not been reached.", survival);
by("p63-by-pfs", byMixed, "progression-free-survival",
  "Across the BY19 cohort, median progression-free survival was 23 months.", survival);
by("p63-by-graft-remission", ball, "complete-response",
  "After BY19 and transplant, six of eight B-cell leukaemia responders remained in complete remission.", selected, ["subgroup"]);
by("p63-by-repeat", ball, "objective-response",
  "Two of four patients responded to a second BY19 infusion.", selected, ["subgroup"]);
by("p63-by-ball-pfs", ball, "progression-free-survival",
  "After BY19, estimated progression-free survival at 12 months was 48.3% in B-cell acute lymphoblastic leukaemia.", survival, ["subgroup"]);
by("p63-by-nhl-pfs", nhl, "progression-free-survival",
  "After BY19, estimated progression-free survival at 12 months was 83.3% in non-Hodgkin lymphoma.", survival, ["subgroup"]);

// PMID 39121437
leukaemia.cohorts.push(
  { id: "p63-aug-mrd", trial: "augment-101", n: 10, containedIn: "aml-augment-kmt2ar-efficacy",
    description: "AUGMENT-101 phase II, patients in complete remission with full or partial recovery and local residual disease testing" },
  { id: "p63-aug-cns", trial: "augment-101", n: 5, containedIn: "aml-augment-kmt2ar-efficacy",
    description: "AUGMENT-101 phase II, efficacy population with CNS disease at the last relapse" },
  { id: "p63-aug-graft", trial: "augment-101", n: 14, containedIn: "aml-augment-kmt2ar-efficacy",
    description: "AUGMENT-101 phase II, responders who received an allogeneic transplant" },
);
const aug = study(leukaemia, ["revumenib"], "AUGMENT-101 expansion in relapsed or refractory KMT2A-rearranged acute leukaemia");
aug("p63-aug-crh", acute, "complete-response",
  "At the interim analysis of revumenib, 13 of 57 patients achieved complete remission with full or partial blood count recovery.", threshold, ["immature"]);
aug("p63-aug-os", acute, "overall-survival",
  "At the interim analysis of revumenib, median overall survival was 8 months.", survival, ["immature"]);
aug("p63-aug-mrd", acute, "mrd-negativity",
  "Of 10 tested patients in complete remission with full or partial recovery on revumenib, 7 had no detectable residual disease.", selected, ["subgroup", "immature"]);
aug("p63-aug-cns", acute, "objective-response",
  "Among five patients with central nervous system disease at the last relapse, one responded to revumenib.", small, ["subgroup", "immature"]);
aug("p63-aug-maintenance", acute, "treatment-received",
  "After transplant, 7 of 14 recipients resumed revumenib.", selected, ["subgroup", "immature"]);
aug("p63-aug-cr", acute, "complete-response",
  "In the revumenib expansion cohort, 10 of 57 patients had complete remission as their best response.", interim, ["immature"]);
aug("p63-aug-crh-only", acute, "complete-response",
  "In the revumenib expansion cohort, 3 of 57 patients had complete remission with partial count recovery as their best response.", interim, ["immature"]);
aug("p63-aug-cri", acute, "complete-response",
  "In the revumenib expansion cohort, 1 of 57 patients had complete remission with incomplete count recovery as their best response.", interim, ["immature"]);
aug("p63-aug-crp", acute, "complete-response",
  "In the revumenib expansion cohort, 11 of 57 patients had complete remission with incomplete platelet recovery as their best response.", interim, ["immature"]);
aug("p63-aug-mlfs", acute, "objective-response",
  "In the revumenib expansion cohort, 10 of 57 patients had a morphologic leukaemia-free state as their best response.", interim, ["immature"]);
aug("p63-aug-pr", acute, "objective-response",
  "In the revumenib expansion cohort, 1 of 57 patients had partial remission as their best response.", interim, ["immature"]);
aug("p63-aug-any-treatment-emergent-adverse-event", acute, "adverse-event",
  "In the revumenib expansion cohort, 98.9% of patients had an adverse event during treatment.", safety);
aug("p63-aug-nausea", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded nausea in 44.7% of treated patients.", safety);
aug("p63-aug-febrile-neutropenia", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded febrile neutropenia in 38.3% of treated patients.", safety);
aug("p63-aug-diarrhoea", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded diarrhoea in 35.1% of treated patients.", safety);
aug("p63-aug-oedema", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded oedema in 31.9% of treated patients.", safety);
aug("p63-aug-vomiting", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded vomiting in 30.9% of treated patients.", safety);
aug("p63-aug-neutropenia", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded neutropenia in 29.8% of treated patients.", safety);
aug("p63-aug-transaminitis", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded transaminitis in 28.7% of treated patients.", safety);
aug("p63-aug-differentiation-syndrome", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded differentiation syndrome in 27.7% of treated patients.", safety);
aug("p63-aug-hypokalaemia", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded hypokalaemia in 27.7% of treated patients.", safety);
aug("p63-aug-epistaxis", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded epistaxis in 26.6% of treated patients.", safety);
aug("p63-aug-qtc-prolongation", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded QTc prolongation in 25.5% of treated patients.", safety);
aug("p63-aug-thrombocytopenia", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded thrombocytopenia in 23.4% of treated patients.", safety);
aug("p63-aug-abdominal-pain", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded abdominal pain in 23.4% of treated patients.", safety);
aug("p63-aug-rash", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded rash in 23.4% of treated patients.", safety);
aug("p63-aug-anaemia", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded anaemia in 22.3% of treated patients.", safety);
aug("p63-aug-constipation", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded constipation in 22.3% of treated patients.", safety);
aug("p63-aug-decreased-appetite", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded decreased appetite in 22.3% of treated patients.", safety);
aug("p63-aug-fatigue", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded fatigue in 21.3% of treated patients.", safety);
aug("p63-aug-any-grade-3-or-higher-adverse-event", acute, "adverse-event",
  "In the revumenib expansion cohort, 91.5% of patients had a grade 3 or higher adverse event.", safety);
aug("p63-aug-grade-3-or-higher-febrile-neutropenia", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded grade 3 or higher febrile neutropenia in 37.2% of treated patients.", safety);
aug("p63-aug-grade-3-or-higher-neutropenia", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded grade 3 or higher neutropenia in 28.7% of treated patients.", safety);
aug("p63-aug-grade-3-or-higher-thrombocytopenia", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded grade 3 or higher thrombocytopenia in 21.3% of treated patients.", safety);
aug("p63-aug-grade-3-or-higher-anaemia", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded grade 3 or higher anaemia in 18.1% of treated patients.", safety);
aug("p63-aug-grade-3-or-higher-differentiation-syndrome", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded grade 3 or higher differentiation syndrome in 16% of treated patients.", safety);
aug("p63-aug-grade-3-or-higher-qtc-prolongation", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded grade 3 or higher QTc prolongation in 13.8% of treated patients.", safety);
aug("p63-aug-grade-3-or-higher-sepsis", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded grade 3 or higher sepsis in 11.7% of treated patients.", safety);
aug("p63-aug-grade-3-or-higher-hypokalaemia", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded grade 3 or higher hypokalaemia in 10.6% of treated patients.", safety);
aug("p63-aug-adverse-events-leading-to-dose-reduction", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded adverse events leading to dose reduction in 9.6% of treated patients.", safety);
aug("p63-aug-adverse-events-leading-to-dose-interruption", acute, "adverse-event",
  "In the revumenib expansion cohort, investigators recorded adverse events leading to dose interruption in 43.6% of treated patients.", safety);
aug("p63-aug-adverse-events-leading-to-drug-discontinuation", acute, "treatment-discontinuation",
  "In the revumenib expansion cohort, investigators recorded adverse events leading to drug discontinuation in 12.8% of treated patients.", safety);
aug("p63-aug-fatal", acute, "adverse-event",
  "In the revumenib expansion cohort, 14 of 94 patients had a fatal adverse event on treatment or within 30 days after the last dose.", safety);
aug("p63-aug-ds-three", acute, "adverse-event",
  "In the revumenib expansion cohort, 14.9% of treated patients had grade 3 differentiation syndrome.", safety);
aug("p63-aug-ds-four", acute, "adverse-event",
  "In the revumenib expansion cohort, 1.1% of treated patients had grade 4 differentiation syndrome.", safety);
aug("p63-aug-neuropathy", acute, "adverse-event",
  "Peripheral neuropathy occurred in 3.2% of patients in the revumenib expansion cohort.", safety);

// PMID 38238616
cord.cohorts.push(
  { id: "p63-nk-all", trial: "nct03056339", n: 37, overlapsWith: ["car-nk-lymphoma-cr-cohort"],
    description: "Cord blood CAR-NK trial, relapsed or refractory CD19-positive B-cell cancers" },
  { id: "p63-nk-ind", trial: "nct03056339", n: 6, containedIn: "p63-nk-all",
    description: "Cord blood CAR-NK trial, low-grade non-Hodgkin lymphoma" },
  { id: "p63-nk-cll", trial: "nct03056339", n: 6, containedIn: "p63-nk-all",
    description: "Cord blood CAR-NK trial, chronic lymphocytic leukaemia without transformation" },
  { id: "p63-nk-rt", trial: "nct03056339", n: 5, containedIn: "p63-nk-all",
    description: "Cord blood CAR-NK trial, chronic lymphocytic leukaemia with Richter transformation" },
  { id: "p63-nk-pr", trial: "nct03056339", n: 8, containedIn: "p63-nk-all",
    description: "Cord blood CAR-NK recipients with partial response at day 30" },
);
const nk = study(cord, [{ kind: "strategy", id: "cd19-car-nk" }], "Cord blood CAR19/IL-15 NK cells after lymphodepletion");
nk("p63-nk-cr100", nkMixed, "complete-response",
  "At day 100 after CAR-NK infusion, 11 of 37 patients had a complete response.", nkLimit);
nk("p63-nk-cr-year", nkMixed, "complete-response",
  "Within a year of CAR-NK infusion, 14 of 37 patients had achieved a complete response.", nkLimit);
nk("p63-nk-conversion", nkMixed, "complete-response",
  "After CAR-NK therapy, four of eight patients with a partial response on day +30 later reached complete response.", selected, ["subgroup"]);
nk("p63-nk-cll-cr", cll, "complete-response",
  "Within a year of CAR-NK infusion, 3 of 6 patients with chronic lymphocytic leukaemia without transformation achieved complete response.", small, ["subgroup"]);
nk("p63-nk-rt-cr", cll, "complete-response",
  "Within a year of CAR-NK infusion, 1 of 5 patients with Richter transformation achieved complete response.", small, ["subgroup"]);
nk("p63-nk-nk-ind-pfs", nhl, "progression-free-survival",
  "In the CAR-NK study, estimated progression-free survival at 1 year was 50% among patients with low-grade non-Hodgkin lymphoma.", small, ["subgroup"]);
nk("p63-nk-nk-ind-os", nhl, "overall-survival",
  "In the CAR-NK study, estimated overall survival at 1 year was 100% among patients with low-grade non-Hodgkin lymphoma.", small, ["subgroup"]);
nk("p63-nk-nk-cll-pfs", cll, "progression-free-survival",
  "In the CAR-NK study, estimated progression-free survival at 1 year was 33.3% among patients with chronic lymphocytic leukaemia without transformation.", small, ["subgroup"]);
nk("p63-nk-nk-cll-os", cll, "overall-survival",
  "In the CAR-NK study, estimated overall survival at 1 year was 83.3% among patients with chronic lymphocytic leukaemia without transformation.", small, ["subgroup"]);
nk("p63-nk-nk-rt-pfs", cll, "progression-free-survival",
  "In the CAR-NK study, estimated progression-free survival at 1 year was 20% among patients with Richter transformation.", small, ["subgroup"]);
nk("p63-nk-nk-rt-os", cll, "overall-survival",
  "In the CAR-NK study, estimated overall survival at 1 year was 20% among patients with Richter transformation.", small, ["subgroup"]);
nk("p63-nk-dlbcl-pfs", dlbcl, "progression-free-survival",
  "In the CAR-NK study, estimated progression-free survival at 1 year was 29.4% among patients with diffuse large B-cell lymphoma.", small, ["subgroup"]);
nk("p63-nk-dlbcl-os", dlbcl, "overall-survival",
  "In the CAR-NK study, estimated overall survival at 1 year was 64.7% among patients with diffuse large B-cell lymphoma.", small, ["subgroup"]);
nk("p63-nk-crs", nkMixed, "adverse-event",
  "In the CAR-NK study, 1 patient developed grade 1 cytokine release syndrome.", nkLimit);
nk("p63-nk-gvhd", nkMixed, "adverse-event",
  "In the CAR-NK study, no patients developed graft-versus-host disease.", nkLimit);
nk("p63-nk-neuro", nkMixed, "adverse-event",
  "In the CAR-NK study, no patients developed neurotoxicity.", nkLimit);
nk("p63-nk-neutropenia-iv", nkMixed, "adverse-event",
  "In the CAR-NK trial, investigators recorded grade IV neutropenia in 29 of 37 patients.", conditioning);
nk("p63-nk-lymphopenia-iv", nkMixed, "adverse-event",
  "In the CAR-NK trial, investigators recorded grade IV lymphopenia in 37 of 37 patients.", conditioning);
nk("p63-nk-thrombocytopenia-iv", nkMixed, "adverse-event",
  "In the CAR-NK trial, investigators recorded grade IV thrombocytopenia in 6 of 37 patients.", conditioning);
nk("p63-nk-thrombocytopenia-iii", nkMixed, "adverse-event",
  "In the CAR-NK trial, investigators recorded grade III thrombocytopenia in 4 of 37 patients.", conditioning);
nk("p63-nk-anaemia-iii", nkMixed, "adverse-event",
  "In the CAR-NK trial, investigators recorded grade III anaemia in 18 of 37 patients.", conditioning);
nk("p63-nk-febrile-neutropenia-iii", nkMixed, "adverse-event",
  "In the CAR-NK trial, investigators recorded grade III febrile neutropenia in 4 of 37 patients.", conditioning);
nk("p63-nk-viral-infection-iii", nkMixed, "adverse-event",
  "In the CAR-NK trial, investigators recorded grade III viral infection in 3 of 37 patients.", conditioning);
nk("p63-nk-bacterial-infection-iii", nkMixed, "adverse-event",
  "In the CAR-NK trial, investigators recorded grade III bacterial infection in 1 of 37 patients.", conditioning);
