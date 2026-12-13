import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool139-heme-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { relapsed } from "./cll-treatment/situations";
import { arms as cml } from "./cml-treatment/bindings";
import { t315i } from "./cml-treatment/situations";
import { maia } from "./myeloma-treatment/bindings";
import { bcmaNaive, relapse } from "./myeloma-treatment/situations";

// SHA-256 of the NCBI PMC author manuscripts (efetch JATS).
// PMC3886799 4b30afff8a669b4fe517ddfc57c74a39e2275ea0648b1326afb47be7ac087fb5
// PMC7107002 d027b424e8330297db6b66fd59421de1eb797dd6db860120125907ccdadf36ed
// PMC10045721 2912f0dae898f20207ce08f171faebce173e8c95254281f1db44bae554938b82
// PMC10783021 e6e0a9e6eb1212473d83794c3195e6944ceb8e9a170527c45f811fd65d979867

const limits = {
  cyto: "Response in this heavily pretreated population cannot establish a survival benefit. Later PACE follow-up includes these same patients.",
  mutation: "Age and dose intensity differed across cohorts. The adjusted analysis did not identify the mutation itself as an independent predictor of response.",
  paceTime: "This early estimate concerns chronic-phase disease only. The manuscript does not specify the survival clock in the main text. Later follow-up includes the same cohort.",
  paceTox: "The table includes events investigators considered at least possibly related to treatment. These rates apply to chronic-phase disease and cannot describe all leukaemia cohorts.",
  stop: "Patients could also stop because of progression. A discontinuation rate misses toxic effects managed without stopping treatment.",
  pool: "The trial pooled different doses and follow-up periods. A response cannot establish how long disease control lasts.",
  sequence: "The expansion cohort enrolled later, with a revised dose schedule and monitoring. Direct comparisons with escalation would mix these changes with differences between patients.",
  del: "This small subgroup included only patients with documented deletion. The response rate cannot establish whether the deletion predicts benefit.",
  venTime: "Follow-up was shorter in the expansion cohort. These estimates depend on censoring, and the main text does not define the exact survival time origin.",
  tls: "This early escalation schedule changed during the study. The observed risk cannot be applied directly to the later expansion schedule.",
  venTox: "The study combined different doses and exposure times. Some patients already had low neutrophil counts at entry.",
  interim: "This was a planned interim analysis. The same patients contribute to later MAIA follow-up, and progression-free survival alone cannot establish longer life.",
  age: "This prespecified subgroup estimate does not test whether the benefit differed by age.",
  immature: "The planned final survival analysis required more deaths. This early result cannot establish equal survival and later follow-up is available.",
  counts: "These crude percentages ignore censoring. They cannot replace a survival estimate at a fixed time.",
  depth: "Response depth is a surrogate. A deeper response alone cannot establish a survival benefit.",
  exposure: "The safety analysis included treated patients only. Treatment lasted longer in the daratumumab group, giving more time for events to occur.",
  fatal: "A fatal event during treatment need not have been caused by a study drug. The safety analysis excludes patients who never started treatment.",
  carResponse: "This small dose-escalation study primarily assessed safety. Only infused participants contributed to response, and the contribution of crenigacestat cannot be isolated.",
  prior: "The comparison by prior BCMA therapy was post hoc. Previously exposed participants had received more lines of therapy, so the effect of prior exposure cannot be separated.",
  carTime: "The small infused cohort received different cell doses. The upper confidence limit was not reached and the manuscript does not specify the survival time origin.",
  plate: "Recovery was assessed after infusion in a post hoc analysis. Some participants already had severe thrombocytopenia before lymphodepletion.",
  window: "The planned adverse event window after infusion ended at day 28. Later complications could fall outside this window.",
  fatalCar: "The authors attributed both deaths to treatment. Both occurred after the planned safety window, and this small study cannot isolate the contribution of each component.",
  crs: "The investigators reported different severity distributions with the original and retrospective grading systems. The any-grade rate includes mild events.",
  icans: "Investigators applied consensus grading retrospectively. A concurrent fungal brain infection complicated assessment in one participant.",
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind"> & {
  slice: string;
  population: Situation;
};

const ven: Design = {
  slice: "cll-treatment", population: relapsed, intervention: ["venetoclax"], comparator: [], comparatorKind: "none",
};
const car: Design = {
  slice: "myeloma-treatment", population: relapse,
  intervention: [{ kind: "strategy", id: "fcarh143-with-crenigacestat" }], comparator: [], comparatorKind: "none",
};
const designs = {
  pace: { slice: "cml-treatment", ...cml.pace },
  mutant: { slice: "cml-treatment", ...cml.pace, population: t315i },
  ven,
  deletion: { ...ven, population: { ...relapsed, cllTp53Status: ["del17p-or-tp53-mutated"] } },
  maia: {
    slice: "myeloma-treatment", population: maia.situation, intervention: maia.intervention,
    comparator: maia.comparator, comparatorKind: "active",
  },
  car,
  naive: { ...car, population: bcmaNaive },
  prior: { ...car, population: { ...relapse, priorBcma: ["car-t", "adc", "car-t-and-adc", "bispecific-or-other"] } },
} satisfies Record<string, Design>;

// The two early-phase trials without a corpus trial record keep their registration in the description.
const additions: Record<string, SliceAddition> = {
  "cml-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p139-pace-t315i", trial: "cml-pace", containedIn: "cml-pace-evaluable", n: 64, description: "PACE chronic-phase CML cohort with confirmed T315I" },
      { id: "p139-pace-resistant", trial: "cml-pace", containedIn: "cml-pace-evaluable", n: 203, description: "PACE chronic-phase CML cohort with resistance or intolerance to dasatinib or nilotinib" },
    ],
  },
  "cll-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p139-ven", n: 116, description: "NCT01328626, venetoclax recipients with relapsed or refractory CLL or SLL" },
      { id: "p139-ven-escalation", containedIn: "p139-ven", n: 56, description: "Venetoclax dose-escalation cohort" },
      { id: "p139-ven-expansion", containedIn: "p139-ven", n: 60, description: "Venetoclax expansion cohort" },
      { id: "p139-ven-del17p", containedIn: "p139-ven", n: 31, description: "Venetoclax recipients with chromosome 17p deletion in Table 3" },
    ],
  },
  "myeloma-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p139-maia-older", trial: "maia", containedIn: "mm-maia", description: "MAIA participants aged 75 or older" },
      { id: "p139-car", n: 18, description: "NCT03502577, participants infused with FCARH143 in the crenigacestat combination trial" },
      { id: "p139-car-naive", containedIn: "p139-car", n: 11, description: "Infused participants without prior BCMA therapy" },
      { id: "p139-car-prior", containedIn: "p139-car", n: 7, description: "Infused participants with prior BCMA therapy" },
    ],
  },
};

const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string][] = [
  ["p139-pace-mcyr", "pace", "objective-response", "cyto", "In chronic-phase CML, 56% had a major cytogenetic response to ponatinib by 12 months."],
  ["p139-pace-t315i", "mutant", "objective-response", "mutation", "Among those with chronic-phase CML and the T315I mutation, 70% had a major cytogenetic response by 12 months."],
  ["p139-pace-resistant", "pace", "objective-response", "mutation", "Among those with chronic-phase CML and resistance or intolerance to dasatinib or nilotinib, 51% had a major cytogenetic response by 12 months."],
  ["p139-pace-ccyr", "pace", "objective-response", "cyto", "In the initial PACE report, 46% of participants with chronic-phase CML had a complete cytogenetic response."],
  ["p139-pace-mmr", "pace", "objective-response", "cyto", "In the initial PACE report, 34% of participants with chronic-phase CML had a major molecular response."],
  ["p139-pace-pfs", "pace", "progression-free-survival", "paceTime", "In chronic-phase CML, estimated progression-free survival at 12 months was 80% with ponatinib."],
  ["p139-pace-os", "pace", "overall-survival", "paceTime", "In chronic-phase CML, estimated overall survival at 12 months was 94% with ponatinib."],
  ["p139-pace-thrombocytopenia", "pace", "adverse-event", "paceTox", "In the chronic-phase CML safety population, 86 patients (32%) had grade 3 or 4 thrombocytopenia attributed to ponatinib."],
  ["p139-pace-neutropenia", "pace", "adverse-event", "paceTox", "In the chronic-phase CML safety population, 38 patients (14%) had grade 3 or 4 neutropenia attributed to ponatinib."],
  ["p139-pace-pancreatitis", "pace", "adverse-event", "paceTox", "In the chronic-phase CML safety population, 17 patients (6%) had grade 3 or 4 pancreatitis attributed to ponatinib."],
  ["p139-pace-stop", "pace", "treatment-discontinuation", "stop", "In chronic-phase CML, 13% stopped ponatinib because of adverse events."],
  ["p139-ven-orr", "ven", "objective-response", "pool", "Across venetoclax dose groups, 79% of 116 patients had a response."],
  ["p139-ven-cr", "ven", "complete-response", "pool", "Across venetoclax dose groups, 20% of 116 patients had a complete response, including those with incomplete count recovery."],
  ["p139-ven-escalation", "ven", "objective-response", "sequence", "In the venetoclax dose-escalation cohort, 77% of 56 patients responded."],
  ["p139-ven-expansion", "ven", "objective-response", "sequence", "In the venetoclax expansion cohort, 82% of 60 patients responded."],
  ["p139-ven-del17p", "deletion", "objective-response", "del", "In CLL with deletion 17p, 71% responded to venetoclax."],
  ["p139-ven-pfs", "ven", "progression-free-survival", "venTime", "Median progression-free survival in the venetoclax dose-escalation cohort was 25 months."],
  ["p139-ven-os", "ven", "overall-survival", "venTime", "Across all venetoclax doses, estimated overall survival at 2 years was 84%."],
  ["p139-ven-tls", "ven", "adverse-event", "tls", "In the dose-escalation cohort, 10 of 56 patients (18%) developed clinical or laboratory-only tumour lysis syndrome."],
  ["p139-ven-clinical-tls", "ven", "adverse-event", "tls", "In the dose-escalation cohort, 3 of 56 patients developed clinical tumour lysis syndrome, including one fatal case."],
  ["p139-ven-tls-expansion", "ven", "adverse-event", "sequence", "In the expansion cohort, one of 60 patients had laboratory evidence of tumour lysis syndrome and none had clinical sequelae."],
  ["p139-ven-neutropenia", "ven", "adverse-event", "venTox", "Among venetoclax recipients, 33 of 116 (28%) had grade 4 neutropenia."],
  ["p139-ven-febrile", "ven", "adverse-event", "venTox", "Among venetoclax recipients, 7 of 116 (6%) had serious febrile neutropenia."],
  ["p139-maia-pfs-30m", "maia", "progression-free-survival", "interim", "At 30 months, estimated progression-free survival was 70.6% with daratumumab added to lenalidomide and dexamethasone and 55.6% with lenalidomide and dexamethasone alone."],
  ["p139-maia-pfs-median", "maia", "progression-free-survival", "interim", "Median progression-free survival had yet to be reached with daratumumab and was 31.9 months in the control group at this analysis."],
  ["p139-maia-older", "maia", "progression-free-survival", "age", "In patients aged 75 or older, the hazard ratio for progression or death with added daratumumab was 0.63."],
  ["p139-maia-os", "maia", "overall-survival", "immature", "After a median follow-up of 28 months, neither MAIA group had reached median overall survival."],
  ["p139-maia-deaths", "maia", "overall-survival", "counts", "At the interim analysis, 62 patients (16.8%) in the daratumumab group and 76 (20.6%) in the control group had died."],
  ["p139-maia-cr", "maia", "complete-response-or-better", "depth", "Complete response or better occurred in 47.6% with added daratumumab and 24.9% with the control regimen."],
  ["p139-maia-neutropenia", "maia", "adverse-event", "exposure", "Grade 3 or 4 neutropenia occurred in 50% with added daratumumab and 35.3% with the control regimen."],
  ["p139-maia-pneumonia", "maia", "adverse-event", "exposure", "Grade 3 or 4 pneumonia occurred in 13.7% with added daratumumab and 7.9% with the control regimen."],
  ["p139-maia-infections", "maia", "adverse-event", "exposure", "Grade 3 or 4 infections occurred in 32.1% with added daratumumab and 23.3% with the control regimen."],
  ["p139-maia-serious", "maia", "adverse-event", "exposure", "Serious adverse events occurred in 62.9% with added daratumumab and 62.7% with the control regimen."],
  ["p139-maia-stop", "maia", "treatment-discontinuation", "stop", "Adverse events led to treatment discontinuation in 7.1% with added daratumumab and 15.9% with the control regimen."],
  ["p139-maia-fatal", "maia", "adverse-event", "fatal", "Adverse events resulting in death occurred in 25 patients (6.9%) with added daratumumab and 23 (6.3%) with the control regimen."],
  ["p139-car-orr", "car", "objective-response", "carResponse", "Of 18 patients infused with BCMA CAR T cells alongside crenigacestat, 16 (89%) responded."],
  ["p139-car-naive", "naive", "objective-response", "prior", "Among patients without prior BCMA therapy, 11 of 11 (100%) responded to the combination."],
  ["p139-car-prior", "prior", "objective-response", "prior", "Among patients with prior BCMA therapy, 5 of 7 (71%) responded to the combination."],
  ["p139-car-scr", "car", "stringent-complete-response", "carResponse", "Eight of 18 patients (44%) had a stringent complete response."],
  ["p139-car-pfs", "car", "progression-free-survival", "carTime", "With median follow-up of 36 months, median progression-free survival was 11 months with BCMA CAR T cells and crenigacestat."],
  ["p139-car-os", "car", "overall-survival", "carTime", "With median follow-up of 36 months, median overall survival was 42 months with BCMA CAR T cells and crenigacestat."],
  ["p139-car-platelet-time", "car", "adverse-event", "plate", "The median time to platelet recovery to at least 50,000/μL after CAR T-cell infusion was 38 days."],
  ["p139-car-platelet-60d", "car", "adverse-event", "plate", "At 60 days after CAR T-cell infusion, 66% had platelet recovery to at least 50,000/μL."],
  ["p139-car-severe-infection", "car", "adverse-event", "window", "Three of 18 participants had grade 3 or higher infections."],
  ["p139-car-serious", "car", "adverse-event", "window", "Serious adverse events occurred in 17 of 18 participants (94%)."],
  ["p139-car-fatal", "car", "adverse-event", "fatalCar", "Two of 18 patients had treatment-related deaths outside the 28-day adverse event reporting period."],
  ["p139-car-crs", "car", "adverse-event", "crs", "Cytokine release syndrome of any grade occurred in 94% of patients receiving the combination."],
  ["p139-car-icans", "car", "adverse-event", "icans", "Retrospective grading identified immune effector cell-associated neurotoxicity syndrome in 7 patients (39%)."],
];

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

for (const [result, route, endpoint, limitation, statement] of readings) {
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 139 result " + result);
  const { slice, population, comparatorKind, ...contrast }: Design = designs[route];
  const extra = additions[slice];
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });

  const id = result + "-claim";
  const limit = limits[limitation];
  const single = r.groupBasis === "single-group";
  const randomized = !single && r.endpointType === "clinical" && r.kind !== "reported-percentage";
  const applicability: Record<string, string> = {};
  if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
  if (r.analysis === "post-hoc") applicability.analysis = limit;
  if (r.analysis === "interim") applicability.immature = limit;

  extra.claims.push({
    id, statement, situation: population, ...contrast, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: r.endpointType === "safety" ? "safety" : randomized ? "effect" : "rate",
    evidence: [{
      result, direction: "supports", applicability,
      inference: single ? "single-arm" : randomized ? (r.subgroup ? "randomized-subgroup" : "randomized-comparison")
        : "rate-description",
    }],
  });
  extra.defeaters.push({
    id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
    kind: "undercutting", status: single ? "open" : "residual",
    statement: single ? "This study had no control group. " + limit : limit,
  });
}

export function appendPool139(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
