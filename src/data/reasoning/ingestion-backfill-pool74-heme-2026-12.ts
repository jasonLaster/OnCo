import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms as amlArms } from "./aml-mds-treatment/bindings";
import { fitHighRisk } from "./aml-mds-treatment/situations";
import { arms as cllArms } from "./cll-treatment/bindings";
import { olderFirst, olderUnmutatedFirst } from "./cll-treatment/situations";
import { centralFish } from "./dlbcl-treatment/bindings";
import { AFTER_CAR_T, POLARIX_POP, THIRD_LINE_PLUS } from "./dlbcl-treatment/situations";

// SHA-256 of live Europe PMC fullTextXML responses
// PMC6127025 c5a051f84e7d63837d5f0b58545a34eb8f261d5ce8f9b122beefe36cb4a9e5aa
// PMC10115554 6ab1a389b3425195c46d39237f44aec53c88084b899a8d8cb08b05617383f9b4
// PMC11855994 b85eaed144e723651ba85ef7639e489d085e99c66c682136dc01945a0ea44464
// PMC12680271 ceb53e26157a6bc9098581d5bc7f61e076647713238834547dbb202a2b202a2b

// Cohort sizes include sums of the two printed arm counts. No counts are inferred from rounded rates.
// Existing abstract results remain in their owning batches. New rows add counts, intervals or outcomes.
const aml: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p74-a-treated", trial: "cpx-351-301", description: "Study 301 patients who started induction chemotherapy", n: 304, containedIn: "aml-cpx-351" },
    { id: "p74-a-one", trial: "cpx-351-301", description: "Patients receiving one induction cycle", n: 205, containedIn: "p74-a-treated" },
    { id: "p74-a-two", trial: "cpx-351-301", description: "Patients receiving two induction cycles", n: 99, containedIn: "p74-a-treated" },
    { id: "p74-a-remission", trial: "cpx-351-301", description: "Patients achieving complete remission with or without full count recovery", n: 125, containedIn: "p74-a-treated", overlapsWith: ["p74-a-one", "p74-a-two"] },
    { id: "p74-a-early", trial: "cpx-351-301", description: "Patients in remission after initial induction", containedIn: "p74-a-remission", overlapsWith: ["p74-a-one", "p74-a-two"] },
    { id: "p74-a-transplant", trial: "cpx-351-301", description: "Patients who underwent allogeneic transplantation", n: 91, containedIn: "p74-a-treated", overlapsWith: ["p74-a-one", "p74-a-two", "p74-a-remission", "p74-a-early"] },
    { id: "p74-a-liposomal", trial: "cpx-351-301", description: "Patients receiving CPX-351", n: 153, containedIn: "p74-a-treated", overlapsWith: ["p74-a-one", "p74-a-two", "p74-a-remission", "p74-a-transplant"] },
    { id: "p74-a-standard", trial: "cpx-351-301", description: "Patients receiving 7+3", n: 151, containedIn: "p74-a-treated", overlapsWith: ["p74-a-one", "p74-a-two", "p74-a-remission", "p74-a-transplant"] },
  ],
};
const lymphoma: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p74-e-naive", trial: "epcore-nhl-1", description: "No prior CAR T-cell therapy", n: 96, containedIn: "epcore-nhl-1-lbcl" },
    { id: "p74-e-refractory", trial: "epcore-nhl-1", description: "Primary refractory disease", n: 96, containedIn: "epcore-nhl-1-lbcl", overlapsWith: ["epcore-nhl-1-prior-cart", "p74-e-naive"] },
    { id: "p74-e-responders", trial: "epcore-nhl-1", description: "Epcoritamab responders by independent review", n: 99, containedIn: "epcore-nhl-1-lbcl", overlapsWith: ["p74-e-refractory", "epcore-nhl-1-prior-cart", "p74-e-naive"] },
    { id: "p74-e-complete", trial: "epcore-nhl-1", description: "Complete responders by independent review", n: 61, containedIn: "p74-e-responders", overlapsWith: ["p74-e-refractory", "epcore-nhl-1-prior-cart", "p74-e-naive"] },
    { id: "p74-e-tested", trial: "epcore-nhl-1", description: "Patients evaluable for circulating tumour DNA residual disease", n: 107, containedIn: "epcore-nhl-1-lbcl", overlapsWith: ["p74-e-refractory", "epcore-nhl-1-prior-cart", "p74-e-naive", "p74-e-responders", "p74-e-complete"] },
    { id: "p74-e-negative", trial: "epcore-nhl-1", description: "Patients with undetectable residual disease", n: 49, containedIn: "p74-e-tested", overlapsWith: ["p74-e-responders", "p74-e-complete"] },
    { id: "p74-e-crs", trial: "epcore-nhl-1", description: "Patients with cytokine release syndrome", n: 78, containedIn: "epcore-nhl-1-lbcl", overlapsWith: ["p74-e-refractory", "epcore-nhl-1-prior-cart", "p74-e-naive", "p74-e-responders", "p74-e-complete", "p74-e-tested"] },
    { id: "p74-e-prior-response", trial: "epcore-nhl-1", description: "Responders with prior CAR T-cell therapy", containedIn: "epcore-nhl-1-prior-cart", overlapsWith: ["p74-e-responders"] },
    { id: "p74-e-prior-complete", trial: "epcore-nhl-1", description: "Complete responders with prior CAR T-cell therapy", containedIn: "p74-e-prior-response", overlapsWith: ["p74-e-complete"] },
    { id: "p74-e-naive-response", trial: "epcore-nhl-1", description: "Responders without prior CAR T-cell therapy", containedIn: "p74-e-naive", overlapsWith: ["p74-e-responders"] },
    { id: "p74-e-naive-complete", trial: "epcore-nhl-1", description: "Complete responders without prior CAR T-cell therapy", containedIn: "p74-e-naive-response", overlapsWith: ["p74-e-complete"] },
    { id: "p74-e-first-dose", trial: "epcore-nhl-1", description: "Cytokine release syndrome after the first full dose", containedIn: "p74-e-crs" },
    { id: "p74-e-quality", trial: "epcore-nhl-1", description: "Patients reporting quality of life during epcoritamab therapy", containedIn: "epcore-nhl-1-lbcl" },
    { id: "p74-p-expanded", trial: "polarix", description: "POLARIX global population plus the Chinese extension cohort", n: 1000, overlapsWith: ["polarix-itt", "polarix-abc", "polarix-dhl-central", "polarix-dhl-investigator"] },
    { id: "p74-p-safety", trial: "polarix", description: "POLARIX safety-evaluable patients, population for secondary cancer counts not specified", containedIn: "p74-p-expanded", overlapsWith: ["polarix-itt"] },
  ],
};
const cll: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p74-s-safety", trial: "sequoia", description: "SEQUOIA participants who started assigned treatment", n: 467, containedIn: "cll-sequoia-ab" },
    { id: "p74-s-zan", trial: "sequoia", description: "Randomised to zanubrutinib", n: 241, containedIn: "cll-sequoia-ab", overlapsWith: ["p74-s-safety"] },
    { id: "p74-s-br", trial: "sequoia", description: "Randomised to bendamustine plus rituximab", n: 238, containedIn: "cll-sequoia-ab", overlapsWith: ["p74-s-safety"] },
    { id: "p74-s-progression", trial: "sequoia", description: "Zanubrutinib patients with primary progression", n: 30, containedIn: "p74-s-zan", overlapsWith: ["p74-s-safety"] },
    { id: "p74-s-btk", trial: "sequoia", description: "Progressing patients with evaluable samples for BTK sequencing", n: 9, containedIn: "p74-s-progression" },
    { id: "p74-s-mutated", trial: "sequoia", description: "Randomised patients with mutated IGHV", containedIn: "cll-sequoia-ab", overlapsWith: ["p74-s-zan", "p74-s-br", "p74-s-safety"] },
    { id: "p74-s-unmutated", trial: "sequoia", description: "Randomised patients with unmutated IGHV", n: 248, containedIn: "cll-sequoia-ab", overlapsWith: ["p74-s-zan", "p74-s-br", "p74-s-safety"] },
    { id: "p74-s-known", trial: "sequoia", description: "Zanubrutinib arm with known IGHV status", n: 234, containedIn: "p74-s-zan", overlapsWith: ["p74-s-mutated", "p74-s-unmutated", "p74-s-safety"] },
    { id: "p74-s-zan-treated", trial: "sequoia", description: "Patients on zanubrutinib in the safety analysis", n: 240, containedIn: "p74-s-safety", overlapsWith: ["p74-s-zan"] },
    { id: "p74-s-patient-single", trial: "sequoia", description: "Patient with C481S detected at progression", n: 1, containedIn: "p74-s-btk" },
    { id: "p74-s-patient-double", trial: "sequoia", description: "Patient with C481S and L528W detected at progression", n: 1, containedIn: "p74-s-btk" },
    { id: "p74-s-model-arm", trial: "sequoia", description: "SEQUOIA severe infection model for Treatment (zanubrutinib v BR)", containedIn: "p74-s-safety", overlapsWith: ["p74-s-zan", "p74-s-br"] },
    { id: "p74-s-model-age", trial: "sequoia", description: "SEQUOIA severe infection model for Age (≥65 vs <65 years)", containedIn: "p74-s-safety", overlapsWith: ["p74-s-zan", "p74-s-br"] },
    { id: "p74-s-model-anc", trial: "sequoia", description: "SEQUOIA severe infection model for ANC (≤1.5 v >1.5 × 10⁹/L)", containedIn: "p74-s-safety", overlapsWith: ["p74-s-zan", "p74-s-br"] },
    { id: "p74-s-model-ecog", trial: "sequoia", description: "SEQUOIA severe infection model for ECOG PS (≥1 v 0)", containedIn: "p74-s-safety", overlapsWith: ["p74-s-zan", "p74-s-br"] },
    { id: "p74-s-model-ighv", trial: "sequoia", description: "SEQUOIA severe infection model for IGHV genes (unmutated v mutated)", containedIn: "p74-s-safety", overlapsWith: ["p74-s-zan", "p74-s-br"] },
  ],
};

const additions: Record<string, SliceAddition> = {
  "aml-mds-treatment": aml,
  "cll-treatment": cll,
  "dlbcl-treatment": lymphoma,
};

export function appendPool74(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    claims: [...slice.claims, ...extra.claims],
    bindings: [...slice.bindings, ...extra.bindings],
    cohorts: [...slice.cohorts, ...extra.cohorts],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

const limits = {
  earlyCut: "These estimates come from the original analysis in older adults with high-risk or secondary AML. Later follow-up is available.",
  induction: "The number of induction cycles depended on earlier response and tolerance. Randomisation does not protect this comparison.",
  remission: "Only patients who reached remission contributed. Recovery and duration in this selected group cannot be assumed for everyone starting treatment.",
  transplant: "Patients had to survive and remain fit for transplantation. The comparison among recipients can reflect that selection.",
  exposure: "Adverse events were collected for longer with CPX-351. Five patients assigned standard chemotherapy did not start it.",
  subtypes: "The authors describe separate subgroup findings. They do not report a test showing that treatment effects differ between these groups.",
  deathCount: "The safety analysis includes treated participants. The primary survival analysis used a different set of deaths.",
  response: "Independent review used Lugano criteria in a mixed large B-cell lymphoma cohort. A response need not translate into longer survival.",
  duration: "Only responders contributed. The upper confidence limit was not reached. The main text does not define the exact starting point for response duration.",
  complete: "A complete response selects people who remained well enough to reach it. Estimates in this group cannot describe all treated patients.",
  survival: "Follow-up was short at this first report. Later follow-up can change the survival estimate.",
  residual: "Only patients with evaluable circulating tumour DNA contributed. The association cannot show whether acting on a residual disease test improves outcomes.",
  prior: "Prior treatment and refractory disease were not randomly assigned. Subgroup responses cannot identify which patients benefit more.",
  fatal: "The investigators attributed only the fatal neurotoxicity event to treatment and noted several possible contributing factors.",
  toxicity: "The dose-expansion cohort included several lymphoma subtypes. Events during treatment may have other causes.",
  crs: "This analysis selects patients who developed cytokine release syndrome. Treatment decisions also depended on severity.",
  stopping: "The disposition analysis lists eleven stops due to adverse events. The safety analysis counts twelve with an event leading to discontinuation.",
  quality: "The main text gives no score differences or completion counts. Patients remaining on therapy may differ from those stopping early.",
  sequoia: "This open-label update used descriptive, one-sided tests. Participants could switch to zanubrutinib after progression.",
  ighv: "IGHV was a baseline stratification factor. Separate subgroup estimates do not show that treatment benefit differs by IGHV status.",
  censor: "This sensitivity analysis censored deaths due to COVID-19. Its estimates depend on the censoring assumptions.",
  window: "Zanubrutinib was continuous and chemotherapy was time limited. These counts include events after treatment and use preferred terms.",
  special: "The authors grouped adverse events of interest across terms. Exposure and observation time differed substantially between arms.",
  os: "The survival interval includes no difference. Crossover after progression may influence this comparison.",
  sequencing: "Samples were optional and only nine of thirty patients with progression had evaluable material. Mutation frequency in all patients who progressed is unknown.",
  direction: "The text does not identify the reference stratum. IGHV status was measured and the interval includes no difference.",
  emergent: "Exposure differed between arms. The text describes treatment-emergent events and Table A1 also includes events after treatment.",
  rates: "The denominator is accumulated time to first event or end of exposure. These rates are not percentages of patients.",
  model: "This logistic regression describes associations with severe infection. The table gives no model-specific sample size or treatment interaction.",
  subsequent: "Subsequent treatments depend on relapse, access and clinical choice. Their use does not measure comparative efficacy of salvage therapies.",
  expanded: "The expanded analysis includes the global trial population and the Chinese extension. It is not independent confirmation.",
  causes: "Some deaths had unknown causes or dates. Counts and competing-risk estimates answer different questions.",
  fish: "The small double-hit and triple-hit groups differed by testing method. Both confidence intervals include no effect and are very wide.",
  late: "Late surveillance was restricted to serious events attributed to treatment. The text does not specify whether counts refer to the global or expanded safety population.",
  efs: "The report gives the direction in the main text and refers readers to the supplement for the curve.",
  cns: "Few such events occurred. These counts cannot establish whether either regimen prevents central nervous system relapse.",
  riskGroups: "The subgroups overlap and may have baseline imbalances. The report does not give a formal interaction test.",
  expandedOs: "The expanded population overlaps the global cohort and the interval includes no survival difference.",
};

const inferences = {
  randomized: "randomized-comparison",
  stratum: "randomized-subgroup",
  describe: "rate-description",
  single: "single-arm",
  marker: "prognostic-association",
  observed: "observational-comparison",
} as const;

type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "assay">;
function report(slice: SliceAddition, population: Situation, arms: Arms) {
  const { intervention, comparator = [] } = arms;
  return (id: string, endpoint: Endpoint, design: keyof typeof inferences, statement: string, limit: string, notes: string[] = []) => {
    const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation" || endpoint === "second-primary";
    const randomized = design === "randomized" || design === "stratum";
    const uncontrolled = design === "single" || design === "marker" || design === "observed";
    slice.bindings.push({ result: id, population, endpoint, ...arms, comparatorKind: comparator.length ? "active" : "none" });
    slice.claims.push({
      id, situation: population, statement, intervention, comparator, outcome: { endpoint },
      kind: safety ? "safety" : randomized ? "effect" : design === "marker" ? "prognosis" : "rate",
      evidence: [{ result: id, direction: "supports", inference: inferences[design],
        applicability: Object.fromEntries(notes.map(key => [key, limit])) }],
    });
    slice.defeaters.push({
      id: id + (uncontrolled ? "-no-control" : "-limit"), kind: "undercutting", status: "open",
      target: { claim: id }, basis: { result: id },
      statement: uncontrolled ? "There is no randomised control for this estimate. " + limit : limit,
    });
  };
}

const cpx = report(aml, fitHighRisk, amlArms.cpx);
const liposomal = report(aml, fitHighRisk, { intervention: amlArms.cpx.intervention });
const standard = report(aml, fitHighRisk, { intervention: amlArms.cpx.comparator });
const cpxPooled = report(aml, fitHighRisk, { intervention: [{ kind: "strategy", id: "induction-chemotherapy" }] });
const epcoritamab = { intervention: ["epcoritamab"] };
const epcore = report(lymphoma, THIRD_LINE_PLUS, epcoritamab);
const priorCart = report(lymphoma, AFTER_CAR_T, epcoritamab);
const noCart = report(lymphoma, { ...THIRD_LINE_PLUS, priorCarT: ["not-given"] }, epcoritamab);
// SEQUOIA excluded known del(17p), but Table 1 includes patients with TP53 mutations.
const sequoia = report(cll, olderFirst, cllArms.sequoia);
const mutated = report(cll, { ...olderFirst, cllIghvStatus: ["mutated"] }, cllArms.sequoia);
const unmutated = report(cll, olderUnmutatedFirst, cllArms.sequoia);
const zan = report(cll, olderFirst, cllArms.sequoiaSingle);
const br = report(cll, olderFirst, { intervention: cllArms.sequoia.comparator });
const risk = report(cll, olderFirst, {});
const pola = { intervention: ["polatuzumab-vedotin"], comparator: ["vincristine"] };
const polarix = report(lymphoma, POLARIX_POP, pola);
const central = report(lymphoma, POLARIX_POP, { ...pola, assay: centralFish });

// PMID 30024784
cpx("p74-a-os-1y", "overall-survival", "randomized",
  "Estimated 1-year survival was 41.5% with CPX-351 and 27.6% with 7+3.", limits.earlyCut);
cpx("p74-a-os-2y", "overall-survival", "randomized",
  "Estimated 2-year survival was 31.1% with CPX-351 and 12.3% with 7+3.", limits.earlyCut);
cpx("p74-a-deaths-analysis", "overall-survival", "describe",
  "The primary survival analysis included 104 deaths with CPX-351 and 132 with 7+3.", limits.earlyCut);
cpx("p74-a-os-strata", "overall-survival", "describe",
  "The authors reported longer survival with CPX-351 across age groups and in therapy-related AML, AML following MDS or CMML, wild-type FLT3 and favourable or intermediate cytogenetic risk groups.", limits.subtypes);
cpx("p74-a-remission-strata", "complete-response", "describe",
  "The authors reported higher remission rates with CPX-351 across age groups and AML subtypes, including MDS-related cytogenetics.", limits.subtypes);
cpx("p74-a-cr", "complete-response", "randomized",
  "Complete remission with count recovery occurred in 37.3% with CPX-351 and 25.6% with 7+3.", limits.earlyCut);
cpx("p74-a-one-remission", "complete-response", "describe",
  "Among patients who had one induction cycle, 58 of 105 with CPX-351 and 34 of 100 with 7+3 achieved remission.", limits.induction, ["subgroup"]);
cpx("p74-a-two-remission", "complete-response", "describe",
  "Among patients who had two induction cycles, 15 of 48 with CPX-351 and 18 of 51 with 7+3 achieved remission.", limits.induction, ["subgroup"]);
cpx("p74-a-efs-med", "event-free-survival", "randomized",
  "Median event-free survival was 2.53 months with CPX-351 and 1.31 months with 7+3.", limits.earlyCut);
cpx("p74-a-efs-hr", "event-free-survival", "randomized",
  "The hazard ratio for induction failure, relapse or death with CPX-351 versus 7+3 was 0.74.", limits.earlyCut);
cpx("p74-a-duration", "complete-response", "describe",
  "Median remission duration was 6.93 months with CPX-351 and 6.11 months with 7+3.", limits.remission, ["subgroup"]);
cpx("p74-a-hct", "treatment-received", "describe",
  "After CPX-351, 52 of 153 patients underwent transplantation compared with 39 of 156 after 7+3.", limits.transplant);
cpx("p74-a-hct-cr", "complete-response", "describe",
  "At transplantation, 30 of 52 CPX-351 recipients and 19 of 39 recipients of 7+3 were in complete remission.", limits.transplant, ["subgroup"]);
cpx("p74-a-hct-cri", "complete-response", "describe",
  "At transplantation, 10 of 52 CPX-351 recipients and 5 of 39 recipients of 7+3 were in complete remission with incomplete count recovery.", limits.transplant, ["subgroup"]);
cpx("p74-a-hct-os", "overall-survival", "observed",
  "Among transplant recipients, the hazard ratio for death from transplantation onward was 0.46 for CPX-351 versus 7+3.", limits.transplant, ["subgroup", "analysis"]);
cpx("p74-a-repeat", "treatment-received", "describe",
  "Among patients starting treatment, 31.4% with CPX-351 and 33.8% with 7+3 received a second induction cycle.", limits.induction);
cpx("p74-a-first-consolidation", "treatment-received", "describe",
  "Among patients starting treatment, 32% with CPX-351 and 21.2% with 7+3 received a first consolidation cycle.", limits.induction);
cpx("p74-a-second-consolidation", "treatment-received", "describe",
  "Among patients starting treatment, 15% with CPX-351 and 7.9% with 7+3 received a second consolidation cycle.", limits.induction);
cpx("p74-a-length", "treatment-received", "describe",
  "The median treatment phase lasted 62 days with CPX-351 and 41 days with 7+3.", limits.induction);
cpx("p74-a-fn", "adverse-event", "describe",
  "Grade 3 to 5 febrile neutropenia occurred in 68% with CPX-351 and 70.9% with 7+3.", limits.exposure, ["confounded"]);
cpx("p74-a-pneumonia", "adverse-event", "describe",
  "Grade 3 to 5 pneumonia occurred in 19.6% with CPX-351 and 14.6% with 7+3.", limits.exposure, ["confounded"]);
cpx("p74-a-hypoxia", "adverse-event", "describe",
  "Grade 3 to 5 hypoxia occurred in 13.1% with CPX-351 and 15.2% with 7+3.", limits.exposure, ["confounded"]);
cpx("p74-a-infection", "adverse-event", "describe",
  "Any-grade infection-related events occurred in 92.8% with CPX-351 and 92.7% with 7+3.", limits.exposure, ["confounded"]);
cpx("p74-a-infection-severe", "adverse-event", "describe",
  "Grade 3 to 5 infection-related events occurred in 83.7% with CPX-351 and 86.1% with 7+3.", limits.exposure, ["confounded"]);
cpx("p74-a-infection-fatal", "adverse-event", "describe",
  "Grade 5 infection-related events occurred in 7.2% with CPX-351 and 2.6% with 7+3.", limits.exposure, ["confounded"]);
cpx("p74-a-bleeding", "adverse-event", "describe",
  "Any-grade bleeding occurred in 74.5% with CPX-351 and 59.6% with 7+3.", limits.exposure, ["confounded"]);
cpx("p74-a-bleeding-severe", "adverse-event", "describe",
  "Grade 3 to 5 bleeding occurred in 11.8% with CPX-351 and 8.6% with 7+3.", limits.exposure, ["confounded"]);
cpx("p74-a-bleeding-fatal", "adverse-event", "describe",
  "Grade 5 bleeding occurred in 2.6% with CPX-351 and 2.6% with 7+3.", limits.exposure, ["confounded"]);
cpxPooled("p74-a-stop", "treatment-discontinuation", "single",
  "Five patients across the two induction groups stopped treatment because of adverse events.", limits.exposure);
liposomal("p74-a-stop-failure", "treatment-discontinuation", "single",
  "One patient stopped CPX-351 because of cardiac failure.", limits.exposure);
liposomal("p74-a-stop-cardiomyopathy", "treatment-discontinuation", "single",
  "One patient stopped CPX-351 because of cardiomyopathy.", limits.exposure);
liposomal("p74-a-stop-renal", "treatment-discontinuation", "single",
  "One patient stopped CPX-351 because of acute renal failure.", limits.exposure);
standard("p74-a-stop-ejection", "treatment-discontinuation", "single",
  "Two patients stopped 7+3 because of decreased ejection fraction.", limits.exposure);
cpx("p74-a-ae-rate", "adverse-event", "describe",
  "Median adverse event rates were 75.68 per patient-year with CPX-351 and 87.22 with 7+3.", limits.exposure, ["confounded"]);
cpx("p74-a-neutrophil", "adverse-event", "describe",
  "Among patients in remission after initial induction, median time to neutrophil recovery was 35 days with CPX-351 and 29 days with 7+3.", limits.remission, ["subgroup", "confounded"]);
cpx("p74-a-platelet", "adverse-event", "describe",
  "Among patients in remission after initial induction, median time to platelet recovery was 36.5 days with CPX-351 and 29 days with 7+3.", limits.remission, ["subgroup", "confounded"]);
cpx("p74-a-safety-deaths", "overall-survival", "describe",
  "The safety report recorded 106 deaths with CPX-351 and 128 with 7+3.", limits.deathCount, ["confounded"]);

// PMID 36548927
epcore("p74-e-stop-all", "treatment-discontinuation", "single",
  "In EPCORE NHL-1, 106 patients stopped epcoritamab.", limits.toxicity);
epcore("p74-e-stop-pd", "treatment-discontinuation", "single",
  "In EPCORE NHL-1, 83 patients stopped epcoritamab because of disease progression.", limits.toxicity);
epcore("p74-e-stop-ae", "treatment-discontinuation", "single",
  "In EPCORE NHL-1, 11 patients stopped epcoritamab because of adverse events.", limits.stopping);
epcore("p74-e-stop-transplant", "treatment-discontinuation", "single",
  "In EPCORE NHL-1, 7 patients stopped epcoritamab to undergo allogeneic transplantation.", limits.toxicity);
epcore("p74-e-stop-withdrawal", "treatment-discontinuation", "single",
  "In EPCORE NHL-1, 4 patients stopped epcoritamab after withdrawal.", limits.toxicity);
epcore("p74-e-stop-cart", "treatment-discontinuation", "single",
  "In EPCORE NHL-1, 1 patient stopped epcoritamab to receive CAR T-cell therapy.", limits.toxicity);
epcore("p74-e-ongoing", "treatment-received", "single",
  "At the cutoff, 51 patients (32.5%) were still receiving epcoritamab.", limits.survival);
epcore("p74-e-orr-count", "objective-response", "single",
  "Independent review found an objective response in 99 of 157 epcoritamab recipients.", limits.response);
epcore("p74-e-cr-count", "complete-response", "single",
  "Independent review found a complete response in 61 of 157 epcoritamab recipients.", limits.response);
epcore("p74-e-dor", "objective-response", "single",
  "Median duration of response to epcoritamab was 12 months.", limits.duration);
epcore("p74-e-cr-dor", "complete-response", "single",
  "Median duration of response was not reached among complete responders to epcoritamab.", limits.complete);
epcore("p74-e-cr-dor-6m", "complete-response", "single",
  "An estimated 88.7% of complete responders to epcoritamab remained in response at 6 months.", limits.complete);
epcore("p74-e-cr-dor-9m", "complete-response", "single",
  "An estimated 88.7% of complete responders to epcoritamab remained in response at 9 months.", limits.complete);
epcore("p74-e-ttr", "objective-response", "single",
  "Median time to response with epcoritamab was 1.4 months.", limits.response);
epcore("p74-e-ttcr", "complete-response", "single",
  "Median time to complete response with epcoritamab was 2.7 months.", limits.complete);
epcore("p74-e-conversion", "complete-response", "single",
  "Nine epcoritamab recipients went from partial to complete response at or after the week 36 assessment.", limits.complete);
epcore("p74-e-pfs", "progression-free-survival", "single",
  "Median progression-free survival with epcoritamab was 4.4 months.", limits.survival);
epcore("p74-e-pfs-6m", "progression-free-survival", "single",
  "Estimated progression-free survival at 6 months with epcoritamab was 43.9%.", limits.survival);
epcore("p74-e-cr-pfs", "progression-free-survival", "single",
  "Median progression-free survival was not reached among complete responders to epcoritamab.", limits.complete);
epcore("p74-e-early-progression", "clinical-progression", "single",
  "In the first 6 weeks of epcoritamab, the study recorded disease progression in 28 patients.", limits.toxicity);
epcore("p74-e-early-deaths", "overall-survival", "single",
  "In the first 6 weeks of epcoritamab, the study recorded death in 8 patients.", limits.toxicity);
epcore("p74-e-early-pd-death", "disease-specific-survival", "single",
  "In the first 6 weeks of epcoritamab, the study recorded death from progression in 5 patients.", limits.toxicity);
epcore("p74-e-early-ae-death", "adverse-event", "single",
  "In the first 6 weeks of epcoritamab, the study recorded death associated with an adverse event in 3 patients.", limits.toxicity);
epcore("p74-e-os", "overall-survival", "single",
  "Median overall survival was not reached at the first EPCORE NHL-1 analysis.", limits.survival);
epcore("p74-e-mrd", "mrd-negativity", "single",
  "Of 107 evaluable epcoritamab recipients, 49 had undetectable residual disease.", limits.residual);
epcore("p74-e-mrd-6m", "mrd-negativity", "single",
  "Among patients who achieved undetectable residual disease, an estimated 78.7% remained negative at 6 months.", limits.residual);
epcore("p74-e-mrd-pfs", "progression-free-survival", "marker",
  "In the EPCORE NHL-1 landmark analysis, patients with undetectable residual disease had longer progression-free survival than those with detectable disease.", limits.residual);
epcore("p74-e-agreement", "objective-response", "single",
  "Independent review and investigators agreed in 82.8% of epcoritamab response assessments.", limits.response);
epcore("p74-e-kappa", "objective-response", "single",
  "The kappa statistic for agreement on epcoritamab response was 0.77.", limits.response);
epcore("p74-e-refractory-orr", "objective-response", "single",
  "Among patients with primary refractory disease, the overall response rate with epcoritamab was 55.2%.", limits.prior);
epcore("p74-e-refractory-cr", "complete-response", "single",
  "Among patients with primary refractory disease, the complete response rate with epcoritamab was 30.2%.", limits.prior);
noCart("p74-e-naive-orr", "objective-response", "single",
  "Among patients without prior CAR T-cell therapy, the overall response rate with epcoritamab was 68.8%.", limits.prior);
noCart("p74-e-naive-cr", "complete-response", "single",
  "Among patients without prior CAR T-cell therapy, the complete response rate with epcoritamab was 41.7%.", limits.prior);
priorCart("p74-e-prior-dor", "objective-response", "single",
  "Among responders with prior CAR T-cell therapy, median duration of response to epcoritamab was 9.7 months.", limits.prior);
priorCart("p74-e-prior-cr-dor", "complete-response", "single",
  "Among complete responders with prior CAR T-cell therapy, median duration of response to epcoritamab was not reached.", limits.complete);
noCart("p74-e-naive-dor", "objective-response", "single",
  "Among responders without prior CAR T-cell therapy, median duration of response to epcoritamab was 12 months.", limits.prior);
noCart("p74-e-naive-cr-dor", "complete-response", "single",
  "Among complete responders without prior CAR T-cell therapy, median duration of response to epcoritamab was not reached.", limits.complete);
epcore("p74-e-severe", "adverse-event", "single",
  "EPCORE NHL-1 reported grade 3 or higher adverse events in 61.1% of patients.", limits.toxicity);
epcore("p74-e-related", "adverse-event", "single",
  "EPCORE NHL-1 reported grade 3 or higher treatment-related adverse events in 26.8% of patients.", limits.toxicity);
epcore("p74-e-related-crs", "adverse-event", "single",
  "EPCORE NHL-1 reported treatment-related cytokine release syndrome in 49.7% of patients.", limits.toxicity);
epcore("p74-e-injection", "adverse-event", "single",
  "EPCORE NHL-1 reported treatment-related injection site reactions in 19.7% of patients.", limits.toxicity);
epcore("p74-e-related-neutropenia", "adverse-event", "single",
  "EPCORE NHL-1 reported treatment-related neutropenia in 17.8% of patients.", limits.toxicity);
epcore("p74-e-late-crs", "adverse-event", "single",
  "The only serious treatment-related event after week 12 was one case of grade 1 cytokine release syndrome.", limits.toxicity);
epcore("p74-e-stop-teae", "treatment-discontinuation", "single",
  "The safety analysis identified 12 epcoritamab recipients who stopped because of a treatment-emergent adverse event.", limits.stopping);
epcore("p74-e-stop-related", "treatment-discontinuation", "single",
  "The safety analysis identified 3 epcoritamab recipients who stopped because of a treatment-related adverse event.", limits.stopping);
epcore("p74-e-stop-icans", "treatment-discontinuation", "single",
  "One patient stopped epcoritamab because of neurotoxicity syndrome.", limits.stopping);
epcore("p74-e-stop-crs", "treatment-discontinuation", "single",
  "One patient stopped epcoritamab because of cytokine release syndrome.", limits.stopping);
epcore("p74-e-stop-clippers", "treatment-discontinuation", "single",
  "One patient stopped epcoritamab because chronic inflammation in the brainstem worsened.", limits.stopping);
epcore("p74-e-icans-1", "adverse-event", "single",
  "Grade 1 neurotoxicity syndrome occurred in 7 epcoritamab recipients.", limits.toxicity);
epcore("p74-e-icans-2", "adverse-event", "single",
  "Grade 2 neurotoxicity syndrome occurred in 2 epcoritamab recipients.", limits.toxicity);
epcore("p74-e-crs-1", "adverse-event", "single",
  "Grade 1 cytokine release syndrome occurred in 50 epcoritamab recipients.", limits.toxicity);
epcore("p74-e-crs-2", "adverse-event", "single",
  "Grade 2 cytokine release syndrome occurred in 24 epcoritamab recipients.", limits.toxicity);
epcore("p74-e-crs-3", "adverse-event", "single",
  "Grade 3 cytokine release syndrome occurred in 4 epcoritamab recipients. No grade 4 or 5 cytokine release syndrome was observed.", limits.toxicity);
epcore("p74-e-lysis-3", "adverse-event", "single",
  "Grade 3 clinical tumour lysis syndrome occurred in 2 epcoritamab recipients.", limits.toxicity);
epcore("p74-e-fatal-all", "adverse-event", "single",
  "In EPCORE NHL-1, 9 patients (5.7%) experienced fatal treatment-emergent adverse events.", limits.fatal);
epcore("p74-e-fatal-covid", "adverse-event", "single",
  "The epcoritamab study reported 2 fatal COVID-19 events.", limits.fatal);
epcore("p74-e-fatal-icans", "adverse-event", "single",
  "The epcoritamab study reported 1 fatal neurotoxicity event.", limits.fatal);
epcore("p74-e-fatal-mi", "adverse-event", "single",
  "The epcoritamab study reported 1 fatal myocardial infarction.", limits.fatal);
epcore("p74-e-fatal-liver", "adverse-event", "single",
  "The epcoritamab study reported 1 fatal hepatotoxicity event.", limits.fatal);
epcore("p74-e-fatal-pml", "adverse-event", "single",
  "The epcoritamab study reported one fatal case of progressive multifocal leukoencephalopathy.", limits.fatal);
epcore("p74-e-fatal-loc", "adverse-event", "single",
  "The epcoritamab study reported one death recorded as loss of consciousness.", limits.fatal);
epcore("p74-e-fatal-health", "adverse-event", "single",
  "One death in the epcoritamab study was recorded as general health deterioration.", limits.fatal);
epcore("p74-e-fatal-pe", "adverse-event", "single",
  "The epcoritamab study reported 1 fatal pulmonary embolism.", limits.fatal);
epcore("p74-e-crs-resolved", "adverse-event", "single",
  "Of 78 patients with cytokine release syndrome on epcoritamab, 77 had resolution.", limits.crs);
epcore("p74-e-crs-tocilizumab", "adverse-event", "single",
  "Of 78 patients with cytokine release syndrome on epcoritamab, 22 received tocilizumab.", limits.crs);
epcore("p74-e-crs-steroids", "adverse-event", "single",
  "Of 78 patients with cytokine release syndrome on epcoritamab, 16 received additional corticosteroids.", limits.crs);
epcore("p74-e-crs-onset", "adverse-event", "single",
  "After the first full epcoritamab dose, median time to onset of cytokine release syndrome was 0.8 days.", limits.crs);
epcore("p74-e-crs-resolution", "adverse-event", "single",
  "After the first full epcoritamab dose, median time to resolution of cytokine release syndrome was 2 days.", limits.crs);
epcore("p74-e-covid", "adverse-event", "single",
  "EPCORE NHL-1 recorded COVID-19-related events in 10 patients.", limits.toxicity);
epcore("p74-e-neutropenia", "adverse-event", "single",
  "EPCORE NHL-1 recorded neutropenia in 34 patients.", limits.toxicity);
epcore("p74-e-fn", "adverse-event", "single",
  "EPCORE NHL-1 recorded febrile neutropenia in 4 patients.", limits.toxicity);
epcore("p74-e-related-fn", "adverse-event", "single",
  "EPCORE NHL-1 recorded treatment-related febrile neutropenia in 1 patient.", limits.toxicity);
epcore("p74-e-gcsf", "adverse-event", "single",
  "EPCORE NHL-1 recorded a need for granulocyte colony-stimulating factor in 16 patients.", limits.toxicity);
epcore("p74-e-quality", "quality-of-life", "single",
  "Patients reported improvements in lymphoma symptoms and quality of life during epcoritamab treatment.", limits.quality);

// PMID 39647999
sequoia("p74-s-pfs-ci", "progression-free-survival", "randomized",
  "The SEQUOIA progression-free survival hazard ratio for zanubrutinib versus bendamustine and rituximab was 0.29 (95% CI 0.21 to 0.40).", limits.sequoia);
sequoia("p74-s-pfs-60", "progression-free-survival", "randomized",
  "At 60 months, estimated progression-free survival was 75.8% with zanubrutinib and 40.1% with bendamustine and rituximab.", limits.sequoia);
mutated("p74-s-mutated-ci", "progression-free-survival", "stratum",
  "With mutated IGHV, the progression-free survival hazard ratio for zanubrutinib versus bendamustine and rituximab was 0.40 (95% CI 0.23 to 0.69).", limits.ighv, ["subgroup"]);
unmutated("p74-s-unmutated-median", "progression-free-survival", "stratum",
  "With unmutated IGHV, median progression-free survival was not reached with zanubrutinib and was 33.6 months with bendamustine and rituximab.", limits.ighv, ["subgroup"]);
zan("p74-s-within-ighv", "progression-free-survival", "marker",
  "Within the zanubrutinib group, SEQUOIA reported a progression-free survival hazard ratio of 1.35 by IGHV status. Its interval included no difference.", limits.direction);
sequoia("p74-s-pfs-covid-54", "progression-free-survival", "describe",
  "After censoring COVID-19 deaths, estimated 54-month progression-free survival was 83.2% with zanubrutinib and 45.2% with bendamustine and rituximab.", limits.censor);
sequoia("p74-s-pfs-covid-60", "progression-free-survival", "describe",
  "After censoring COVID-19 deaths, estimated 60-month progression-free survival was 78.7% with zanubrutinib and 40.6% with bendamustine and rituximab.", limits.censor);
sequoia("p74-s-os-covid-54", "overall-survival", "describe",
  "After censoring COVID-19 deaths, estimated 54-month overall survival was 91.3% with zanubrutinib and 87.8% with bendamustine and rituximab.", limits.censor);
sequoia("p74-s-os-covid-60", "overall-survival", "describe",
  "After censoring COVID-19 deaths, estimated 60-month overall survival was 89.4% with zanubrutinib and 86.8% with bendamustine and rituximab.", limits.censor);
sequoia("p74-s-cr", "complete-response", "randomized",
  "Investigators reported complete response with or without count recovery in 20.7% with zanubrutinib and 23.5% with bendamustine and rituximab.", limits.sequoia);
sequoia("p74-s-orr", "objective-response", "randomized",
  "Investigators reported overall response in 97.5% with zanubrutinib and 88.7% with bendamustine and rituximab.", limits.sequoia);
sequoia("p74-s-os-hr", "overall-survival", "randomized",
  "The overall survival hazard ratio for zanubrutinib versus bendamustine and rituximab was 0.89 (95% CI 0.55 to 1.43).", limits.os, ["imprecise"]);
sequoia("p74-s-os-median", "overall-survival", "randomized",
  "Neither SEQUOIA arm had reached median overall survival.", limits.os);
zan("p74-s-stopped", "treatment-discontinuation", "single",
  "In SEQUOIA, 77 patients (32%) discontinued zanubrutinib.", limits.sequoia);
br("p74-s-completed", "treatment-received", "single",
  "In SEQUOIA, 188 patients (79%) completed six cycles of bendamustine and rituximab.", limits.sequoia);
zan("p74-s-stop-ae", "treatment-discontinuation", "single",
  "In SEQUOIA, 20% stopped zanubrutinib because of adverse events.", limits.sequoia);
sequoia("p74-s-progression", "clinical-progression", "describe",
  "SEQUOIA recorded disease progression in 12.4% with zanubrutinib and 41.2% with bendamustine and rituximab.", limits.sequoia);
br("p74-s-crossover", "treatment-received", "single",
  "In the bendamustine and rituximab arm, 59 patients (24.8%) crossed over to zanubrutinib.", limits.sequoia);
sequoia("p74-s-deaths", "overall-survival", "describe",
  "SEQUOIA recorded 34 deaths in each arm.", limits.os);
sequoia("p74-s-fatal", "adverse-event", "describe",
  "Adverse events accounted for 23 deaths with zanubrutinib and 25 with bendamustine and rituximab.", limits.special, ["confounded"]);
zan("p74-s-tested", "clinical-progression", "single",
  "In SEQUOIA, 9 of 30 patients with progression on zanubrutinib had samples for BTK testing.", limits.sequencing);
zan("p74-s-btk-resistant", "clinical-progression", "single",
  "Among the 9 patients tested at progression on zanubrutinib, 2 had a BTK mutation linked to resistance.", limits.sequencing);
zan("p74-s-btk-c481s", "clinical-progression", "single",
  "Among the 9 patients tested at progression on zanubrutinib, 1 had C481S alone.", limits.sequencing);
zan("p74-s-btk-double", "clinical-progression", "single",
  "Among the 9 patients tested at progression on zanubrutinib, 1 had both C481S and L528W.", limits.sequencing);
zan("p74-s-exposure-single", "treatment-received", "single",
  "The patient with C481S alone at progression had received zanubrutinib for 51 months.", limits.sequencing);
zan("p74-s-exposure-double", "treatment-received", "single",
  "The patient with C481S plus L528W at progression had received zanubrutinib for 60 months.", limits.sequencing);
sequoia("p74-s-teae-any", "adverse-event", "describe",
  "SEQUOIA reported treatment-emergent adverse events in 95.4% with zanubrutinib and 94.3% with bendamustine and rituximab.", limits.emergent, ["confounded"]);
sequoia("p74-s-teae-severe", "adverse-event", "describe",
  "SEQUOIA reported grade 3 or higher treatment-emergent adverse events in 67.9% with zanubrutinib and 74.4% with bendamustine and rituximab.", limits.emergent, ["confounded"]);
sequoia("p74-s-interest-infection", "adverse-event", "describe",
  "SEQUOIA recorded any-grade infection in 79.6% with zanubrutinib and 65.6% with bendamustine and rituximab.", limits.special, ["confounded"]);
sequoia("p74-s-interest-infection-severe", "adverse-event", "describe",
  "SEQUOIA recorded grade 3 or higher infection in 30% with zanubrutinib and 22.5% with bendamustine and rituximab.", limits.special, ["confounded"]);
sequoia("p74-s-interest-bleeding", "adverse-event", "describe",
  "SEQUOIA recorded any-grade bleeding in 52.1% with zanubrutinib and 13.2% with bendamustine and rituximab.", limits.special, ["confounded"]);
sequoia("p74-s-interest-bleeding-severe", "adverse-event", "describe",
  "SEQUOIA recorded grade 3 or higher bleeding in 7.5% with zanubrutinib and 1.8% with bendamustine and rituximab.", limits.special, ["confounded"]);
sequoia("p74-s-interest-hypertension", "adverse-event", "describe",
  "SEQUOIA recorded any-grade hypertension in 22.9% with zanubrutinib and 13.7% with bendamustine and rituximab.", limits.special, ["confounded"]);
sequoia("p74-s-interest-neutropenia", "adverse-event", "describe",
  "SEQUOIA recorded any-grade neutropenia in 17.1% with zanubrutinib and 56.8% with bendamustine and rituximab.", limits.special, ["confounded"]);
sequoia("p74-s-interest-neutropenia-severe", "adverse-event", "describe",
  "SEQUOIA recorded grade 3 or higher neutropenia in 12.5% with zanubrutinib and 51.1% with bendamustine and rituximab.", limits.special, ["confounded"]);
sequoia("p74-s-interest-anaemia", "adverse-event", "describe",
  "SEQUOIA recorded any-grade anaemia in 9.6% with zanubrutinib and 21.1% with bendamustine and rituximab.", limits.special, ["confounded"]);
sequoia("p74-s-interest-anaemia-severe", "adverse-event", "describe",
  "SEQUOIA recorded grade 3 or higher anaemia in 0.8% with zanubrutinib and 2.6% with bendamustine and rituximab.", limits.special, ["confounded"]);
sequoia("p74-s-interest-thrombocytopenia", "adverse-event", "describe",
  "SEQUOIA recorded any-grade thrombocytopenia in 7.1% with zanubrutinib and 18.5% with bendamustine and rituximab.", limits.special, ["confounded"]);
sequoia("p74-s-interest-thrombocytopenia-severe", "adverse-event", "describe",
  "SEQUOIA recorded grade 3 or higher thrombocytopenia in 2.5% with zanubrutinib and 8.4% with bendamustine and rituximab.", limits.special, ["confounded"]);
sequoia("p74-s-interest-af", "adverse-event", "describe",
  "SEQUOIA recorded any-grade atrial fibrillation or flutter in 7.1% with zanubrutinib and 3.5% with bendamustine and rituximab.", limits.special, ["confounded"]);
sequoia("p74-s-interest-second", "second-primary", "describe",
  "SEQUOIA recorded second primary malignancy in 23.8% with zanubrutinib and 15% with bendamustine and rituximab.", limits.special, ["confounded"]);
sequoia("p74-s-interest-skin", "second-primary", "describe",
  "SEQUOIA recorded skin cancer in 12.9% with zanubrutinib and 8.8% with bendamustine and rituximab.", limits.special, ["confounded"]);
sequoia("p74-s-preferred-any", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade adverse events in 229 of 240 patients with zanubrutinib and 221 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-any-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher adverse events in 163 of 240 patients with zanubrutinib and 189 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-serious", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade serious adverse events in 137 of 240 patients with zanubrutinib and 129 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-serious-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher serious adverse events in 119 of 240 patients with zanubrutinib and 116 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-covid-19", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade COVID-19 in 93 of 240 patients with zanubrutinib and 28 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-covid-19-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher COVID-19 in 22 of 240 patients with zanubrutinib and 4 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-contusion", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade contusion in 53 of 240 patients with zanubrutinib and 9 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-contusion-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher contusion in 0 of 240 patients with zanubrutinib and 0 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-diarrhea", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade diarrhoea in 50 of 240 patients with zanubrutinib and 32 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-diarrhea-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher diarrhoea in 5 of 240 patients with zanubrutinib and 4 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-upper-respiratory-tract-infection", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade upper respiratory tract infection in 49 of 240 patients with zanubrutinib and 31 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-upper-respiratory-tract-infection-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher upper respiratory tract infection in 2 of 240 patients with zanubrutinib and 2 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-hypertension", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade hypertension in 47 of 240 patients with zanubrutinib and 28 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-hypertension-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher hypertension in 29 of 240 patients with zanubrutinib and 14 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-arthralgia", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade arthralgia in 46 of 240 patients with zanubrutinib and 25 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-arthralgia-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher arthralgia in 2 of 240 patients with zanubrutinib and 1 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-fatigue", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade fatigue in 44 of 240 patients with zanubrutinib and 40 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-fatigue-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher fatigue in 4 of 240 patients with zanubrutinib and 2 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-cough", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade cough in 39 of 240 patients with zanubrutinib and 24 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-cough-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher cough in 0 of 240 patients with zanubrutinib and 0 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-rash", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade rash in 34 of 240 patients with zanubrutinib and 46 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-rash-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher rash in 0 of 240 patients with zanubrutinib and 6 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-nausea", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade nausea in 33 of 240 patients with zanubrutinib and 74 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-nausea-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher nausea in 0 of 240 patients with zanubrutinib and 3 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-constipation", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade constipation in 33 of 240 patients with zanubrutinib and 44 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-constipation-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher constipation in 1 of 240 patients with zanubrutinib and 0 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-pneumonia", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade pneumonia in 33 of 240 patients with zanubrutinib and 25 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-pneumonia-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher pneumonia in 15 of 240 patients with zanubrutinib and 12 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-neutropenia", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade neutropenia in 32 of 240 patients with zanubrutinib and 104 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-neutropenia-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher neutropenia in 24 of 240 patients with zanubrutinib and 94 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-vomiting", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade vomiting in 30 of 240 patients with zanubrutinib and 34 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-vomiting-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher vomiting in 0 of 240 patients with zanubrutinib and 3 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-urinary-tract-infection", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade urinary tract infection in 30 of 240 patients with zanubrutinib and 23 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-urinary-tract-infection-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher urinary tract infection in 4 of 240 patients with zanubrutinib and 6 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-headache", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade headache in 29 of 240 patients with zanubrutinib and 24 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-headache-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher headache in 2 of 240 patients with zanubrutinib and 0 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-back-pain", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade back pain in 28 of 240 patients with zanubrutinib and 19 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-back-pain-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher back pain in 0 of 240 patients with zanubrutinib and 2 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-pyrexia", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade pyrexia in 27 of 240 patients with zanubrutinib and 62 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-pyrexia-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher pyrexia in 0 of 240 patients with zanubrutinib and 8 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-edema-peripheral", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade peripheral oedema in 26 of 240 patients with zanubrutinib and 20 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-edema-peripheral-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher peripheral oedema in 2 of 240 patients with zanubrutinib and 0 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-dizziness", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade dizziness in 26 of 240 patients with zanubrutinib and 12 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-dizziness-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher dizziness in 1 of 240 patients with zanubrutinib and 0 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-pain-in-extremity", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade pain in extremity in 26 of 240 patients with zanubrutinib and 15 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-pain-in-extremity-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher pain in extremity in 0 of 240 patients with zanubrutinib and 0 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-pruritus", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade pruritus in 24 of 240 patients with zanubrutinib and 17 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-pruritus-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher pruritus in 0 of 240 patients with zanubrutinib and 0 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-anemia", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade anaemia in 22 of 240 patients with zanubrutinib and 47 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-anemia-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher anaemia in 2 of 240 patients with zanubrutinib and 6 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-thrombocytopenia", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade thrombocytopenia in 14 of 240 patients with zanubrutinib and 32 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-thrombocytopenia-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher thrombocytopenia in 4 of 240 patients with zanubrutinib and 17 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-neutrophil-count-decreased", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade decreased neutrophil count in 8 of 240 patients with zanubrutinib and 28 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-neutrophil-count-decreased-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher decreased neutrophil count in 5 of 240 patients with zanubrutinib and 24 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-hypotension", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade hypotension in 7 of 240 patients with zanubrutinib and 23 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-hypotension-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher hypotension in 2 of 240 patients with zanubrutinib and 5 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-infusion-related-reaction", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded any-grade infusion-related reaction in 1 of 240 patients with zanubrutinib and 43 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-preferred-infusion-related-reaction-severe", "adverse-event", "describe",
  "During and after treatment, SEQUOIA recorded grade 3 or higher infusion-related reaction in 0 of 240 patients with zanubrutinib and 6 of 227 with bendamustine and rituximab.", limits.window, ["confounded"]);
sequoia("p74-s-adjusted-atrial", "adverse-event", "describe",
  "For atrial fibrillation and flutter, SEQUOIA reported 0.13 patients per 100 person-months with zanubrutinib and 0.09 with bendamustine and rituximab.", limits.rates, ["confounded"]);
sequoia("p74-s-adjusted-bleeding", "adverse-event", "describe",
  "For hemorrhage, SEQUOIA reported 1.66 patients per 100 person-months with zanubrutinib and 0.35 with bendamustine and rituximab.", limits.rates, ["confounded"]);
sequoia("p74-s-adjusted-major", "adverse-event", "describe",
  "For major hemorrhage, SEQUOIA reported 0.18 patients per 100 person-months with zanubrutinib and 0.05 with bendamustine and rituximab.", limits.rates, ["confounded"]);
sequoia("p74-s-adjusted-hypertension", "adverse-event", "describe",
  "For hypertension, SEQUOIA reported 0.50 patients per 100 person-months with zanubrutinib and 0.38 with bendamustine and rituximab.", limits.rates, ["confounded"]);
sequoia("p74-s-adjusted-second", "second-primary", "describe",
  "For secondary primary malignancy, SEQUOIA reported 0.50 patients per 100 person-months with zanubrutinib and 0.41 with bendamustine and rituximab.", limits.rates, ["confounded"]);
sequoia("p74-s-adjusted-skin", "second-primary", "describe",
  "For skin cancer, SEQUOIA reported 0.26 patients per 100 person-months with zanubrutinib and 0.23 with bendamustine and rituximab.", limits.rates, ["confounded"]);
sequoia("p74-s-risk-arm", "adverse-event", "describe",
  "In the SEQUOIA severe infection model, the odds ratio for Zanubrutinib versus Bendamustine plus rituximab was 1.203.", limits.model, ["confounded"]);
risk("p74-s-risk-age", "adverse-event", "marker",
  "In the SEQUOIA severe infection model, the odds ratio for Age ≥65 versus Age <65 was 2.057.", limits.model);
risk("p74-s-risk-anc", "adverse-event", "marker",
  "In SEQUOIA, the severe infection odds ratio for a neutrophil count at or below 1.5 versus above 1.5 billion per litre was 0.691.", limits.model);
risk("p74-s-risk-ecog", "adverse-event", "marker",
  "In the SEQUOIA severe infection model, the odds ratio for ECOG ≥1 versus ECOG 0 was 1.663.", limits.model);
risk("p74-s-risk-ighv", "adverse-event", "marker",
  "In the SEQUOIA severe infection model, the odds ratio for Unmutated IGHV versus Mutated IGHV was 1.068.", limits.model);

// PMID 40991874
polarix("p74-p-efs", "event-free-survival", "randomized",
  "POLARIX reported longer event-free survival with Pola-R-CHP than with R-CHOP.", limits.efs);
polarix("p74-p-relative", "treatment-received", "describe",
  "POLARIX reported 37.8% fewer subsequent therapies with Pola-R-CHP than with R-CHOP.", limits.subsequent);
polarix("p74-p-later-any", "treatment-received", "describe",
  "In POLARIX, 25.5% after Pola-R-CHP and 35.3% after R-CHOP received at least one subsequent line of therapy.", limits.subsequent);
polarix("p74-p-later-cart", "treatment-received", "describe",
  "In POLARIX, 2.3% after Pola-R-CHP and 4.1% after R-CHOP received CAR T-cell therapy.", limits.subsequent);
polarix("p74-p-later-bispecific", "treatment-received", "describe",
  "In POLARIX, 1.4% after Pola-R-CHP and 2.1% after R-CHOP received bispecific antibodies.", limits.subsequent);
polarix("p74-p-later-platinum", "treatment-received", "describe",
  "In POLARIX, 9.8% after Pola-R-CHP and 15.5% after R-CHOP received platinum-based systemic therapy.", limits.subsequent);
polarix("p74-p-cns", "cns-recurrence", "describe",
  "POLARIX reported progression or relapse involving the central nervous system in 13 patients with Pola-R-CHP and 15 with R-CHOP.", limits.cns);
polarix("p74-p-os-investigator", "overall-survival", "stratum",
  "For double-hit or triple-hit lymphoma by investigator assessment, the hazard ratio for death with Pola-R-CHP versus R-CHOP was 0.56.", limits.fish, ["subgroup", "analysis", "imprecise"]);
central("p74-p-os-central", "overall-survival", "stratum",
  "For double-hit or triple-hit lymphoma by central assessment, the hazard ratio for death with Pola-R-CHP versus R-CHOP was 2.44.", limits.fish, ["subgroup", "analysis", "imprecise"]);
polarix("p74-p-risk-groups", "progression-free-survival", "describe",
  "POLARIX described favourable trends with Pola-R-CHP in higher-risk groups, including multiple extranodal sites, activated B-cell disease and double expression by immunohistochemistry.", limits.riskGroups, ["analysis"]);
polarix("p74-p-expanded-pfs", "progression-free-survival", "randomized",
  "In the expanded POLARIX population, the progression-free survival hazard ratio for Pola-R-CHP versus R-CHOP was 0.8 (95% CI 0.65 to 0.98).", limits.expanded);
polarix("p74-p-expanded-os", "overall-survival", "randomized",
  "In the expanded POLARIX population, the overall survival hazard ratio for Pola-R-CHP versus R-CHOP was 0.83 (95% CI 0.62 to 1.1).", limits.expandedOs, ["imprecise"]);
polarix("p74-p-expanded-deaths", "overall-survival", "describe",
  "In the expanded POLARIX population, 90 people died with Pola-R-CHP and 107 with R-CHOP.", limits.causes);
polarix("p74-p-deaths-lymphoma", "disease-specific-survival", "describe",
  "In the expanded POLARIX population, deaths associated with progression accounted for 9.2% of the Pola-R-CHP arm and 12.4% of the R-CHOP arm.", limits.causes);
polarix("p74-p-deaths-other", "overall-survival", "describe",
  "In the expanded POLARIX population, deaths unrelated to lymphoma accounted for 5% of the Pola-R-CHP arm and 6% of the R-CHOP arm.", limits.causes);
polarix("p74-p-deaths-unknown", "overall-survival", "describe",
  "In the expanded POLARIX population, deaths of unknown cause accounted for 3.8% of the Pola-R-CHP arm and 3% of the R-CHOP arm.", limits.causes);
polarix("p74-p-risk-two", "disease-specific-survival", "describe",
  "In the expanded POLARIX population, the estimated probability of lymphoma-related death at 2 years was 6.5% with Pola-R-CHP and 7.3% with R-CHOP.", limits.causes);
polarix("p74-p-risk-lymphoma", "disease-specific-survival", "describe",
  "In the expanded POLARIX population, the estimated probability of lymphoma-related death at the reported analysis was 9% with Pola-R-CHP and 12.1% with R-CHOP.", limits.causes);
polarix("p74-p-risk-other", "overall-survival", "describe",
  "In the expanded POLARIX population, the estimated probability of non-lymphoma death at the reported analysis was 8.6% with Pola-R-CHP and 8.9% with R-CHOP.", limits.causes);
polarix("p74-p-cancers", "second-primary", "describe",
  "POLARIX reported 5 secondary malignancies with Pola-R-CHP and 12 with R-CHOP.", limits.late, ["confounded"]);
polarix("p74-p-late", "adverse-event", "describe",
  "POLARIX reported less than 5% difference between arms in haematological toxicities and infections.", limits.late, ["confounded"]);
