import type { ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import {
  AFTER_CAR_T, EARLY_FAILURE, EARLY_FAILURE_ELIGIBLE, INELIGIBLE_EARLY_FAILURE, INELIGIBLE_RELAPSED, INELIGIBLE_SECOND_LINE, INELIGIBLE_THIRD_LINE,
  POLARIX_ABC, POLARIX_POP, THIRD_LINE_PLUS,
} from "./situations";

/**
 * Each cited result's population, endpoint and treatments, in the slice's vocabulary. A dimension is set only where the
 * paper says so. Where the abstract is silent the dimension stays open, which the graph reads as broader:
 * - POLARIX (PMID 34904799): "previously untreated intermediate-risk or high-risk DLBCL". The International Prognostic
 *   Index 2 to 5 entry is the corpus trial record's reading (paper-polarix-polatuzumab-rchp-nejm-2022); the abstracts
 *   read here do not print it.
 * - ZUMA-7 (PMID 34891224): "refractory to or had relapsed no more than 12 months after first-line chemoimmunotherapy".
 *   Its abstract does not say who was fit for transplant, so `transplantEligibility` is open. BELINDA (PMID 34904798)
 *   is the same: "refractory to or progressing within 12 months after first-line therapy".
 * - TRANSFORM (PMID 35717989): "candidates for autologous HSCT", the only second-line CAR T-cell trial that says so.
 * - STARGLO (PMID 39550172): "transplant-ineligible ... after one or more previous therapies".
 * - EPCORE NHL-1 (PMID 36548927) and the glofitamab phase 2 (PMID 36507690): at least two prior lines.
 * The treatment each arm was given with a shared backbone is not named: gemcitabine and oxaliplatin in STARGLO, and
 * lymphodepleting chemotherapy before each CAR T-cell product.
 */
type B = ResultBindingInput;
const bind = (population: Situation, endpoint: B["endpoint"], intervention: string[], comparator: string[], comparatorKind: B["comparatorKind"], assay?: string) =>
  (ids: string[]): B[] => ids.map(result => ({ result, population, endpoint, intervention, comparator, comparatorKind, assay }));

const POLA = ["polatuzumab-vedotin"];
const AXI = ["axicabtagene-ciloleucel"];
const LISO = ["lisocabtagene-maraleucel"];
const TISA = ["tisagenlecleucel"];
const GLOFIT = ["glofitamab"];
const EPCOR = ["epcoritamab"];

/* Salvage chemoimmunotherapy then autologous transplant is a strategy, not one drug: the comparator list is empty and the kind says "active". */
const transformPop: Situation = EARLY_FAILURE_ELIGIBLE;
// POLARIX, https://pmc.ncbi.nlm.nih.gov/articles/PMC12680271/ (Table 1 and subgroup analyses).
// The investigator classification does not document a uniform central assay.
export const centralFish = "Central FISH (double-hit or triple-hit lymphoma)";
export const cellOfOrigin = "Cell of origin by gene-expression profiling";
const abc: Situation = POLARIX_ABC;

export const bindings: B[] = [
  ...bind(POLARIX_POP, "progression-free-survival", POLA, ["vincristine"], "active")(["polarix-pfs-hr-itt-2022", "polarix-pfs-2y-itt-2022", "polarix-pfs-hr-itt-5y", "polarix-pfs-5y-itt"]),
  ...bind(POLARIX_POP, "progression-free-survival", POLA, ["vincristine"], "active", centralFish)(["polarix-pfs-hr-dhl-central-5y"]),
  ...bind(POLARIX_POP, "progression-free-survival", POLA, ["vincristine"], "active")(["polarix-pfs-hr-dhl-investigator-5y"]),
  ...bind(POLARIX_POP, "overall-survival", POLA, ["vincristine"], "active")(["polarix-os-hr-itt-2022", "polarix-os-hr-itt-5y"]),
  ...bind(abc, "progression-free-survival", POLA, ["vincristine"], "active", cellOfOrigin)(["polarix-pfs-hr-abc-5y"]),
  ...bind(abc, "overall-survival", POLA, ["vincristine"], "active", cellOfOrigin)(["polarix-os-hr-abc-5y"]),

  ...bind(EARLY_FAILURE, "event-free-survival", AXI, [], "active")(["zuma7-efs-hr-itt-2022", "zuma7-efs-median-2022", "zuma7-efs-24m-itt-2022"]),
  ...bind(EARLY_FAILURE, "progression-free-survival", AXI, [], "active")(["zuma7-pfs-hr-itt-2023"]),
  ...bind(EARLY_FAILURE, "overall-survival", AXI, [], "active")(["zuma7-os-2y-interim-2022", "zuma7-os-hr-itt-2023", "zuma7-os-4y-itt-2023", "zuma7-os-median-2023"]),
  ...bind(EARLY_FAILURE, "objective-response", AXI, [], "active")(["zuma7-response-2022"]),
  ...bind(EARLY_FAILURE, "complete-response", AXI, [], "active")(["zuma7-cr-2022"]),
  ...bind(EARLY_FAILURE, "adverse-event", AXI, [], "active")(["zuma7-crs-grade3plus-2022", "zuma7-neuro-grade3plus-2022"]),

  ...bind(transformPop, "event-free-survival", LISO, [], "active")(["transform-efs-hr-interim-2022", "transform-efs-median-interim-2022", "transform-efs-hr-primary-2023", "transform-efs-hr-3y-2025", "transform-efs-median-3y-2025"]),
  ...bind(transformPop, "complete-response", LISO, [], "active")(["transform-cr-primary-2023"]),
  ...bind(transformPop, "overall-survival", LISO, [], "active")(["transform-os-hr-3y-2025", "transform-os-36m-3y-2025", "transform-os-hr-crossover-adjusted-3y-2025"]),
  ...bind(transformPop, "treatment-received", LISO, [], "active")(["transform-crossover-3y-2025"]),
  ...bind(transformPop, "adverse-event", LISO, [], "active")(["transform-crs-grade3-2022", "transform-neuro-grade3-2022"]),

  ...bind(EARLY_FAILURE, "event-free-survival", TISA, [], "active")(["belinda-efs-hr-itt-2022", "belinda-efs-median-2022"]),
  ...bind(EARLY_FAILURE, "objective-response", TISA, [], "active")(["belinda-response-2022"]),
  ...bind(EARLY_FAILURE, "clinical-progression", TISA, [], "active")(["belinda-week6-progression-2022"]),
  ...bind(EARLY_FAILURE, "time-to-treatment", TISA, [], "none")(["belinda-manufacturing-interval-2022"]),
  ...bind(EARLY_FAILURE, "treatment-received", TISA, [], "active")(["belinda-treatment-received-2022"]),

  ...bind(INELIGIBLE_RELAPSED, "overall-survival", GLOFIT, ["rituximab"], "active")(["starglo-os-hr-primary-2024", "starglo-os-hr-updated-2024", "starglo-os-median-updated-2024", "starglo-os-hr-3y-2026", "starglo-os-36m-3y-2026"]),
  ...bind(INELIGIBLE_RELAPSED, "progression-free-survival", GLOFIT, ["rituximab"], "active")(["starglo-pfs-hr-3y-2026"]),
  ...bind(INELIGIBLE_RELAPSED, "complete-response", GLOFIT, ["rituximab"], "active")(["starglo-cr-3y-2026"]),
  ...bind(INELIGIBLE_SECOND_LINE, "overall-survival", GLOFIT, ["rituximab"], "active")(["starglo-os-36m-2l-3y-2026"]),
  ...bind(INELIGIBLE_EARLY_FAILURE, "overall-survival", GLOFIT, ["rituximab"], "active")(["starglo-os-36m-2l-early-failure-3y-2026"]),
  ...bind(INELIGIBLE_THIRD_LINE, "overall-survival", GLOFIT, ["rituximab"], "active")(["starglo-os-36m-3lplus-3y-2026"]),
  ...bind(INELIGIBLE_RELAPSED, "adverse-event", GLOFIT, ["rituximab"], "active")(["starglo-crs-2024", "starglo-fatal-ae-3y-2026"]),

  ...bind(THIRD_LINE_PLUS, "objective-response", EPCOR, [], "none")(["epcore-orr-2023", "epcore-orr-3y-2026"]),
  ...bind(THIRD_LINE_PLUS, "complete-response", EPCOR, [], "none")(["epcore-cr-2023", "epcore-cr-3y-2026"]),
  ...bind(THIRD_LINE_PLUS, "overall-survival", EPCOR, [], "none")(["epcore-os-median-3y-2026"]),
  ...bind(THIRD_LINE_PLUS, "progression-free-survival", EPCOR, [], "none")(["epcore-pfs-median-3y-2026"]),
  ...bind(THIRD_LINE_PLUS, "adverse-event", EPCOR, [], "none")(["epcore-crs-any-2023", "epcore-crs-grade3-2023", "epcore-icans-2023"]),
  ...bind(AFTER_CAR_T, "objective-response", EPCOR, [], "none")(["epcore-orr-prior-cart-2023"]),
  ...bind(AFTER_CAR_T, "complete-response", EPCOR, [], "none")(["epcore-cr-prior-cart-2023"]),

  ...bind(THIRD_LINE_PLUS, "complete-response", GLOFIT, [], "none")(["np30179-cr-2022"]),
  ...bind(THIRD_LINE_PLUS, "progression-free-survival", GLOFIT, [], "none")(["np30179-pfs-12m-2022"]),
  ...bind(THIRD_LINE_PLUS, "adverse-event", GLOFIT, [], "none")(["np30179-crs-any-2022", "np30179-crs-grade3plus-2022"]),
  ...bind(AFTER_CAR_T, "complete-response", GLOFIT, [], "none")(["np30179-cr-prior-cart-2022"]),
];
