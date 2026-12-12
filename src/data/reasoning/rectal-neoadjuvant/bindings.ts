import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { DMMR, LOCAL, OPRA_WW, PRODIGE, PROSPECT, RAPIDO } from "./situations";

// Drug ids alone cannot distinguish opposite orders of the same therapy. Regimen identifies the comparison.
// FOLFOX and CAPOX are alternatives within the RAPIDO and OPRA protocols.
export const shortCourse = { intervention: ["capox", "folfox"], comparator: ["capecitabine"], regimen: "short-rt-consolidation-vs-crt-optional-adjuvant" };
export const induction = { intervention: ["folfirinox"], comparator: ["capecitabine"], regimen: "induction-mfolfirinox-crt-vs-crt-both-adjuvant" };
export const sequence = { intervention: ["folfox", "capox"], comparator: ["folfox", "capox"], regimen: "induction-vs-consolidation" };
export const selective = { intervention: ["folfox"], comparator: ["capecitabine", "fluorouracil"], regimen: "folfox-selective-vs-routine-crt" };
export const blockade = { intervention: ["dostarlimab"], regimen: "dostarlimab-monotherapy" };

function bind(population: Situation, endpoint: Endpoint, treatment: Pick<ResultBindingInput, "intervention" | "comparator" | "regimen">, ...ids: string[]): ResultBindingInput[] {
  return ids.map(result => ({ result, population, endpoint, ...treatment, comparatorKind: treatment.comparator ? "active" : "none" }));
}

export const bindings: ResultBindingInput[] = [
  ...bind(RAPIDO, "disease-related-treatment-failure", shortCourse, "rapido-drtf-3y", "rapido-drtf-5y"),
  ...bind(RAPIDO, "adverse-event", shortCourse, "rapido-diarrhoea"),
  ...bind(PRODIGE, "adverse-event", induction, "prodige23-serious"),
  ...bind(RAPIDO, "local-treatment-failure", shortCourse, "rapido-lrf"),
  ...bind(RAPIDO, "local-recurrence", shortCourse, "rapido-lrr"),
  ...bind(PRODIGE, "disease-free-survival", induction, "prodige23-dfs-3y", "prodige23-dfs-7y"),
  ...bind(PRODIGE, "overall-survival", induction, "prodige23-os-7y"),
  ...bind(LOCAL, "adverse-event", sequence, "opra-grade3"),
  ...bind(LOCAL, "tme-free-survival", sequence, "opra-tme-free-3y", "opra-tme-free-5y"),
  ...bind(LOCAL, "disease-free-survival", sequence, "opra-dfs-3y", "opra-dfs-5y"),
  ...bind(OPRA_WW, "local-regrowth", sequence, "opra-regrowth"),
  ...bind(OPRA_WW, "local-regrowth", {}, "opra-regrowth-timing"),
  // Alliance N1048 defines DFS from randomization (ASCO LBA2, doi:10.1200/JCO.2023.41.17_suppl.LBA2).
  ...bind(PROSPECT, "disease-free-survival", selective, "prospect-dfs-hr", "prospect-dfs-hr-itt", "prospect-dfs-5y"),
  ...bind(PROSPECT, "treatment-received", { intervention: ["folfox"] }, "prospect-crt-preop", "prospect-crt-any"),
  ...bind(DMMR, "clinical-complete-response", blockade, "cercek-ccr-2022", "cercek-sustained-2022"),
  ...bind({ ...DMMR, clinicalStage: ["I", "II", "III"] }, "clinical-complete-response", blockade, "cercek-ccr-2025", "cercek-sustained-2025"),
];
