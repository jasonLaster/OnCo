import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool126-heme-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms as cml } from "./cml-treatment/bindings";
import { arms as hodgkin } from "./hodgkin-lymphoma/bindings";
import { arms as tcell } from "./t-cell-lymphoma/bindings";

// SHA-256 of the NCBI PMC author manuscripts (efetch JATS).
// PMC4086808 321d518b24b8ec482070f31811b9a7aa26c03125220cfc732b7e248f7e10924d
// PMC5901965 d00387cc1bdb372bb19a2899655490b3c4e25217def477ec4725b07cf5f054a8
// PMC6436818 744a6f41a6f9a04aaad023656c98b8efb7e43b2f845339a989859c6270174eaf
// PMC11488644 6089af0e43351cff162e4e1906b8d16a785a83d42e1538f8462ae0c05e36809f

const limits = {
  conventional: "Investigators chose a conventional option before randomisation. The pooled comparison cannot establish the same benefit against each option separately.",
  counts: "These totals depend on the length of follow-up. They do not account for censoring or estimate survival at a fixed time.",
  cyto: "The trial specified these subgroups in advance. A result within a subgroup cannot establish that the treatment effect differs by cytogenetic risk.",
  early: "The authors attributed most early deaths to the underlying disease. These counts include deaths from any cause and cannot establish treatment toxicity.",
  cytopenia: "The laboratory toxicity analysis excluded people who never started treatment. The comparison combines different conventional treatments.",
  infection: "This analysis counted infections requiring intravenous antimicrobials per patient-year. The comparison varied with the preselected therapy and cannot predict an individual’s probability of infection.",
  cross: "Most patients assigned interferon plus cytarabine crossed over to imatinib. Survival status was missing for many participants. The nominal comparison cannot isolate the effect of staying on either treatment.",
  events: "The trial counted loss of response as well as progression and death during treatment. Frequent crossover and unequal treatment duration complicate the long-term comparison.",
  sokal: "The Sokal score describes risk at diagnosis. These estimates omit adjustment for unknown survival status and cannot establish that imatinib works better in one risk group.",
  missing: "The survival estimate depended on assumptions about patients whose vital status was unknown. Unknown status cannot be counted as death.",
  stop: "Stopping treatment captures only some adverse events. Other reasons for stopping and differences in exposure affect the observed frequency.",
  related: "Investigators judged whether serious events were drug related. Collection of information on other adverse events ended earlier.",
  any: "These serious events include all causes. The study cannot determine how many were caused by imatinib.",
  progress: "Central review counted subsequent systemic chemotherapy for residual or progressive disease as an event. A progression-free estimate does not measure overall survival.",
  salcl: "This prespecified secondary analysis was restricted to centrally confirmed systemic anaplastic large cell lymphoma. The trial lacked power to compare effects across histological subtypes.",
  ecOs: "Median survival was still unknown in both groups at this analysis. The later report follows the same participants and provides no independent replication.",
  fatal: "The authors report deaths associated with adverse events. The small counts and uncertain attribution limit comparisons of treatment-related mortality.",
  treated: "The safety analysis included only patients who received treatment. Events may overlap and cannot be added to estimate the total risk of harm.",
  nerve: "These treatment-emergent events include mild symptoms. The incidence during treatment does not show how often symptoms persisted.",
  interim: "The planned interim analysis crossed the efficacy boundary. The later analysis followed the same participants for longer. The manuscript and indexed abstract differ in how they report the P value.",
  age: "The prespecified age comparisons lacked statistical power. The authors’ description of consistency cannot establish equal benefit at every age.",
  event: "This secondary outcome also counted unplanned lymphoma treatment without progression. Follow-up was short and the trial lacked power for secondary outcomes.",
  os: "Few deaths occurred during follow-up. The confidence interval for the hazard ratio reaches the null value, so longer overall survival remains uncertain.",
  component: "Patients could stop the individual drug and continue chemotherapy. The trial allowed dose reductions for brentuximab vedotin but prohibited them for nivolumab.",
  growth: "The protocol required growth factor prophylaxis with brentuximab vedotin and left it optional with nivolumab. These rates reflect that policy.",
  enzyme: "This includes laboratory abnormalities of any grade. An elevated enzyme level alone cannot establish severe liver injury or its cause.",
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind"> & {
  slice: string;
  population: Situation;
};

const designs = {
  aza: {
    slice: "aml-mds-treatment", population: { cancer: "mds-higher-risk" }, intervention: ["azacitidine"],
    comparatorKind: "active", comparator: [{ kind: "strategy", id: "preselected-conventional-care" }],
  },
  iris: { slice: "cml-treatment", ...cml.iris, comparator: ["interferon-alfa", "cytarabine"], comparatorKind: "active" },
  imatinib: { slice: "cml-treatment", ...cml.iris },
  echelon: { slice: "t-cell-lymphoma", ...tcell.echelon },
  swog: { slice: "hodgkin-lymphoma", ...hodgkin.swog },
} satisfies Record<string, Design>;

const additions: Record<string, SliceAddition> = {
  "aml-mds-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p126-aza-safety", trial: "aza-001", containedIn: "mds-aza-001", n: 340, description: "AZA-001 safety population, 175 and 165 by arm in Table 4" },
      ...["poor", "intermediate", "good"].map(risk => ({
        id: "p126-aza-" + risk, trial: "aza-001", containedIn: "mds-aza-001", description: "AZA-001 participants with " + risk + " cytogenetic prognosis",
      })),
      { id: "p126-aza-del7", trial: "aza-001", containedIn: "mds-aza-001", n: 57, description: "AZA-001 participants with monosomy 7 or deletion of 7q, 30 and 27 by arm" },
    ],
  },
  "cml-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p126-iris-safety", trial: "cml-iris", containedIn: "cml-iris-imatinib", n: 551, description: "IRIS patients receiving first-line imatinib in the safety analysis" },
      ...["high", "intermediate", "low"].map(risk => ({
        id: "p126-iris-" + risk, trial: "cml-iris", containedIn: "cml-iris-imatinib", description: "IRIS imatinib group, " + risk + " Sokal score at baseline",
      })),
    ],
  },
  "t-cell-lymphoma": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p126-ec-salcl", trial: "echelon-2", containedIn: "tcl-echelon", description: "ECHELON-2 participants with centrally confirmed systemic anaplastic large cell lymphoma" },
    ],
  },
  "hodgkin-lymphoma": { bindings: [], claims: [], defeaters: [], cohorts: [] },
};

const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string][] = [
  ["p126-aza-os-median", "aza", "overall-survival", "conventional", "Median overall survival was 24.5 months with azacitidine and 15 months with conventional care."],
  ["p126-aza-os-2y", "aza", "overall-survival", "conventional", "At 2 years, estimated overall survival was 50.8% with azacitidine and 26.2% with conventional care."],
  ["p126-aza-deaths", "aza", "overall-survival", "counts", "By last follow-up, 82 people assigned azacitidine and 113 assigned conventional care had died."],
  ["p126-aza-os-poor", "aza", "overall-survival", "cyto", "In the poor cytogenetic risk group, the hazard ratio for death with azacitidine versus conventional care was 0.53."],
  ["p126-aza-os-intermediate", "aza", "overall-survival", "cyto", "In the intermediate cytogenetic risk group, the hazard ratio for death with azacitidine versus conventional care was 0.44."],
  ["p126-aza-os-good", "aza", "overall-survival", "cyto", "In the good cytogenetic risk group, the hazard ratio for death with azacitidine versus conventional care was 0.59."],
  ["p126-aza-os-del7", "aza", "overall-survival", "cyto", "Among patients with monosomy 7 or deletion of 7q, the hazard ratio for death with azacitidine versus conventional care was 0.34."],
  ["p126-aza-early", "aza", "overall-survival", "early", "In the first 3 months of treatment, 20 of 179 assigned azacitidine and 16 of 179 assigned conventional care died."],
  ["p126-aza-neutropenia", "aza", "adverse-event", "cytopenia", "Grade 3 or 4 neutropenia occurred in 91% with azacitidine and 76% with conventional care."],
  ["p126-aza-thrombocytopenia", "aza", "adverse-event", "cytopenia", "Grade 3 or 4 thrombocytopenia occurred in 85% with azacitidine and 80% with conventional care."],
  ["p126-aza-anaemia", "aza", "adverse-event", "cytopenia", "Grade 3 or 4 anaemia occurred in 57% with azacitidine and 68% with conventional care."],
  ["p126-aza-infection-interaction", "aza", "adverse-event", "infection", "The difference in infection rates between azacitidine and conventional care varied with the treatment selected before randomisation (interaction P=0.0004)."],
  ["p126-aza-infection-rate", "aza", "adverse-event", "infection", "The rate ratio for infections requiring intravenous treatment was 0.66 for azacitidine versus conventional care."],
  ["p126-iris-os", "iris", "overall-survival", "cross", "With extensive crossover, the nominal hazard ratio for death was 0.74 for initial imatinib versus interferon alfa plus cytarabine."],
  ["p126-iris-efs", "iris", "event-free-survival", "events", "At 10 years, estimated event-free survival was 79.6% with initial imatinib and 56.6% with interferon alfa plus cytarabine."],
  ["p126-iris-sokal-high", "imatinib", "overall-survival", "sokal", "Among patients assigned imatinib with a high Sokal score, estimated overall survival at 10 years was 68.6%."],
  ["p126-iris-sokal-intermediate", "imatinib", "overall-survival", "sokal", "Among patients assigned imatinib with an intermediate Sokal score, estimated overall survival at 10 years was 80.3%."],
  ["p126-iris-sokal-low", "imatinib", "overall-survival", "sokal", "Among patients assigned imatinib with a low Sokal score, estimated overall survival at 10 years was 89.9%."],
  ["p126-iris-unknown", "imatinib", "overall-survival", "missing", "At 10 years, survival status was unknown for 111 patients (20.1%) assigned imatinib."],
  ["p126-iris-stop", "imatinib", "treatment-discontinuation", "stop", "Adverse events led 6.9% of patients assigned imatinib to stop study treatment."],
  ["p126-iris-related", "imatinib", "adverse-event", "related", "Serious adverse events considered related to imatinib were reported in 51 patients (9.3%) receiving first-line imatinib."],
  ["p126-iris-cardiac", "imatinib", "adverse-event", "any", "Serious cardiac adverse events of any cause were reported in 39 patients (7.1%) receiving first-line imatinib."],
  ["p126-iris-neoplasm", "imatinib", "adverse-event", "any", "Serious adverse events involving a second neoplasm were reported in 62 patients (11.3%) receiving first-line imatinib."],
  ["p126-ec-pfs-3y", "echelon", "progression-free-survival", "progress", "At 3 years, estimated progression-free survival was 57.1% with brentuximab vedotin plus CHP and 44.4% with CHOP."],
  ["p126-ec-pfs-salcl", "echelon", "progression-free-survival", "salcl", "In centrally confirmed systemic anaplastic large cell lymphoma, the hazard ratio for a progression-free survival event with brentuximab vedotin plus CHP versus CHOP was 0.59."],
  ["p126-ec-os", "echelon", "overall-survival", "ecOs", "At the initial analysis, the hazard ratio for death with brentuximab vedotin plus CHP versus CHOP was 0.66."],
  ["p126-ec-deaths", "echelon", "overall-survival", "counts", "At the initial analysis, 51 patients assigned brentuximab vedotin plus CHP and 73 assigned CHOP had died."],
  ["p126-ec-os-median", "echelon", "overall-survival", "ecOs", "Median overall survival had yet to be reached in either group after a median follow-up of 42.1 months."],
  ["p126-ec-stop", "echelon", "treatment-discontinuation", "stop", "Treatment discontinuation due to adverse events occurred in 6% with brentuximab vedotin plus CHP and 7% with CHOP."],
  ["p126-ec-fatal", "echelon", "adverse-event", "fatal", "Adverse events leading to death occurred in 3% with brentuximab vedotin plus CHP and 4% with CHOP."],
  ["p126-ec-infection", "echelon", "adverse-event", "treated", "Grade 3 or higher infections occurred in 19% with brentuximab vedotin plus CHP and 14% with CHOP."],
  ["p126-ec-febrile", "echelon", "adverse-event", "treated", "Febrile neutropenia occurred in 18% with brentuximab vedotin plus CHP and 15% with CHOP."],
  ["p126-ec-pn", "echelon", "adverse-event", "nerve", "Treatment-emergent peripheral neuropathy occurred in 52% with brentuximab vedotin plus CHP and 55% with CHOP."],
  ["p126-ec-severe", "echelon", "adverse-event", "treated", "Grade 3 or higher adverse events occurred in 66% with brentuximab vedotin plus CHP and 65% with CHOP."],
  ["p126-swog-interim", "swog", "progression-free-survival", "interim", "At the planned interim analysis the hazard ratio for progression or death with nivolumab plus AVD versus brentuximab vedotin plus AVD was 0.48."],
  ["p126-swog-events", "swog", "progression-free-survival", "interim", "There were 30 progression-free survival events with nivolumab plus AVD and 58 with brentuximab vedotin plus AVD at the interim analysis."],
  ["p126-swog-pfs-1y", "swog", "progression-free-survival", "interim", "At 1 year, estimated progression-free survival was 94% with nivolumab plus AVD and 86% with brentuximab vedotin plus AVD."],
  ["p126-swog-age", "swog", "progression-free-survival", "age", "The investigators described the progression-free survival comparison as generally consistent across the prespecified age groups."],
  ["p126-swog-efs-2y", "swog", "event-free-survival", "event", "At 2 years, estimated event-free survival was 90% with nivolumab plus AVD and 81% with brentuximab vedotin plus AVD."],
  ["p126-swog-efs-hr", "swog", "event-free-survival", "event", "The stratified hazard ratio for an event with nivolumab plus AVD versus brentuximab vedotin plus AVD was 0.50."],
  ["p126-swog-os", "swog", "overall-survival", "os", "The hazard ratio for death with nivolumab plus AVD versus brentuximab vedotin plus AVD was 0.39, with a 95% confidence interval of 0.15 to 1.0."],
  ["p126-swog-deaths", "swog", "overall-survival", "os", "There were 7 deaths with nivolumab plus AVD and 14 with brentuximab vedotin plus AVD."],
  ["p126-swog-stop", "swog", "treatment-discontinuation", "component", "In the respective AVD combinations, 9.4% stopped nivolumab and 22.2% stopped brentuximab vedotin."],
  ["p126-swog-gcsf", "swog", "treatment-received", "growth", "Growth factor support was used in 56.3% with nivolumab plus AVD and 96.7% with brentuximab vedotin plus AVD."],
  ["p126-swog-alt", "swog", "adverse-event", "enzyme", "Alanine aminotransferase increased in 33% with nivolumab plus AVD and 42% with brentuximab vedotin plus AVD."],
];

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

for (const [result, route, endpoint, limitation, statement] of readings) {
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 126 result " + result);
  const { slice, population, comparatorKind, ...contrast }: Design = designs[route];
  const extra = additions[slice];
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });

  const id = result + "-claim";
  const limit = limits[limitation];
  const single = r.groupBasis === "single-group";
  const randomized = !single && r.endpointType !== "safety"
    && (r.kind === "relative-effect" || r.kind === "landmark-rate" || r.kind === "median-time-to-event"
      || r.kind === "effect-modification-claim");
  const applicability: Record<string, string> = {};
  if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
  if (r.analysis === "interim" || r.maturity?.final === false) applicability.immature = limit;

  extra.claims.push({
    id, statement, situation: population, ...contrast, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: r.endpointType === "safety" ? "safety" : randomized ? "effect" : "rate",
    evidence: [{
      result, direction: "supports", applicability,
      inference: single ? "single-arm" : randomized ? (r.subgroup || r.kind === "effect-modification-claim" ? "randomized-subgroup" : "randomized-comparison")
        : "rate-description",
    }],
  });
  extra.defeaters.push({
    id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
    kind: "undercutting", status: single ? "open" : "residual",
    statement: single ? "This analysis has no control group. " + limit : limit,
  });
}

export function appendPool126(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
