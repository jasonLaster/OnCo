import type { ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { ADJUVANT, FIRST_LINE, FIRST_LINE_FAVORABLE, FIRST_LINE_INTERMEDIATE_POOR } from "./situations";

/**
 * Each cited result's population, endpoint and treatments, in the slice's vocabulary. A dimension is set only where the
 * paper or its registry says so:
 * - KEYNOTE-564 (NCT03142334): "renal cell carcinoma (RCC) with clear cell component with or without sarcomatoid
 *   features", intermediate-high risk, high risk or M1 no evidence of disease, after nephrectomy.
 * - IMmotion010 (NCT03024996): "RCC with a component of either clear cell histology or sarcomatoid histology": a
 *   sarcomatoid tumour need not have a clear-cell component, so histology is bound as both values.
 * - CheckMate 914 (NCT03138512): "a predominantly clear cell histology, including participants with sarcomatoid features".
 * - CLEAR (NCT02811861): "RCC with a clear-cell component". CheckMate 214, KEYNOTE-426 and CheckMate 9ER state clear-cell
 *   disease in their abstracts.
 * First-line trials enrolled every IMDC risk group; where a paper reports a risk group on its own the binding sets
 * `imdcRisk`, otherwise it is left open. Adjuvant placebo and the sunitinib comparator carry the comparator kind.
 */
type B = ResultBindingInput;
const bind = (population: Situation, endpoint: B["endpoint"], intervention: string[], comparator: string[], comparatorKind: B["comparatorKind"]) =>
  (ids: string[]): B[] => ids.map(result => ({ result, population, endpoint, intervention, comparator, comparatorKind }));
const versusPlacebo = (population: Situation, endpoint: B["endpoint"], intervention: string[]) => bind(population, endpoint, intervention, [], "placebo");
const versusSunitinib = (population: Situation, endpoint: B["endpoint"], intervention: string[]) => bind(population, endpoint, intervention, ["sunitinib"], "active");

const imm010: Situation = { ...ADJUVANT, rccHistology: ["clear-cell", "non-clear-cell"] };
const intermediate: Situation = { ...FIRST_LINE, imdcRisk: ["intermediate"] };
const poor: Situation = { ...FIRST_LINE, imdcRisk: ["poor"] };

const NIVO_IPI = ["nivolumab", "ipilimumab"];
const PEMBRO_AXI = ["pembrolizumab", "axitinib"];
const NIVO_CABO = ["nivolumab", "cabozantinib"];
const LENVA_PEMBRO = ["lenvatinib", "pembrolizumab"];

export const bindings: B[] = [
  /* Adjuvant: placebo-controlled, after nephrectomy. */
  ...versusPlacebo(ADJUVANT, "disease-free-survival", ["pembrolizumab"])(["kn564-dfs-hr-itt-2021", "kn564-dfs-24m-itt-2021", "kn564-dfs-hr-itt-2024", "kn564-dfs-hr-itt-2026", "kn564-dfs-5y-itt-2026"]),
  ...versusPlacebo(ADJUVANT, "overall-survival", ["pembrolizumab"])(["kn564-os-hr-itt-2021", "kn564-os-hr-itt-2024", "kn564-os-48m-itt-2024", "kn564-os-hr-itt-2026", "kn564-os-5y-itt-2026"]),
  ...versusPlacebo(ADJUVANT, "adverse-event", ["pembrolizumab"])(["kn564-serious-ae-2024", "kn564-grade34-related-ae-2024"]),
  ...versusPlacebo(imm010, "disease-free-survival", ["atezolizumab"])(["imm010-dfs-hr-itt-2022"]),
  ...versusPlacebo(ADJUVANT, "disease-free-survival", NIVO_IPI)(["cm914a-dfs-hr-itt-2023"]),
  ...versusPlacebo(ADJUVANT, "adverse-event", NIVO_IPI)(["cm914a-grade3-5-ae-2023"]),
  ...versusPlacebo(ADJUVANT, "disease-free-survival", ["nivolumab"])(["cm914b-dfs-hr-itt-2025", "cm914b-dfs-18m-itt-2025"]),

  /* CheckMate 214: nivolumab plus ipilimumab against sunitinib; intermediate or poor risk is the coprimary population. */
  ...versusSunitinib(FIRST_LINE_INTERMEDIATE_POOR, "overall-survival", NIVO_IPI)(["cm214-os-hr-ip-2018", "cm214-os-18m-ip-2018", "cm214-os-hr-ip-2024", "cm214-os-hr-ip-2026", "cm214-os-108m-ip-2026"]),
  ...versusSunitinib(FIRST_LINE, "overall-survival", NIVO_IPI)(["cm214-os-hr-itt-2024", "cm214-os-hr-itt-2026", "cm214-os-108m-itt-2026"]),
  ...versusSunitinib(FIRST_LINE_FAVORABLE, "overall-survival", NIVO_IPI)(["cm214-os-hr-fav-2024", "cm214-os-hr-fav-2026", "cm214-os-108m-fav-2026"]),
  ...versusSunitinib(FIRST_LINE_INTERMEDIATE_POOR, "progression-free-survival", NIVO_IPI)(["cm214-pfs-90m-ip-2024", "cm214-pfs-96m-ip-2026"]),
  ...versusSunitinib(FIRST_LINE_FAVORABLE, "progression-free-survival", NIVO_IPI)(["cm214-pfs-90m-fav-2024", "cm214-pfs-96m-fav-2026"]),
  ...versusSunitinib(FIRST_LINE, "adverse-event", NIVO_IPI)(["cm214-grade34-trae-2026"]),

  /* KEYNOTE-426: pembrolizumab plus axitinib against sunitinib, every risk group. */
  ...versusSunitinib(FIRST_LINE, "overall-survival", PEMBRO_AXI)(["kn426-os-hr-itt-2019", "kn426-os-hr-itt-2020", "kn426-os-hr-itt-2023", "kn426-os-hr-itt-2025"]),

  /* CheckMate 9ER: nivolumab plus cabozantinib against sunitinib. */
  ...versusSunitinib(FIRST_LINE, "overall-survival", NIVO_CABO)(["cm9er-os-hr-itt-2021", "cm9er-os-hr-itt-2022", "cm9er-os-hr-itt-2024", "cm9er-os-hr-itt-2026", "cm9er-os-60m-itt-2026"]),
  ...versusSunitinib(intermediate, "overall-survival", NIVO_CABO)(["cm9er-os-hr-int-2024"]),
  ...versusSunitinib(poor, "overall-survival", NIVO_CABO)(["cm9er-os-hr-poor-2024"]),
  ...versusSunitinib(FIRST_LINE_INTERMEDIATE_POOR, "overall-survival", NIVO_CABO)(["cm9er-os-hr-ip-2024"]),
  ...versusSunitinib(FIRST_LINE_FAVORABLE, "overall-survival", NIVO_CABO)(["cm9er-os-hr-fav-2024"]),
  ...versusSunitinib(FIRST_LINE_INTERMEDIATE_POOR, "progression-free-survival", NIVO_CABO)(["cm9er-pfs-hr-ip-2024"]),
  ...versusSunitinib(FIRST_LINE_FAVORABLE, "progression-free-survival", NIVO_CABO)(["cm9er-pfs-hr-fav-2024"]),
  ...versusSunitinib(FIRST_LINE, "adverse-event", NIVO_CABO)(["cm9er-grade34-trae-2026"]),

  /* CLEAR: lenvatinib plus pembrolizumab against sunitinib (the third, lenvatinib plus everolimus, arm is not bound here). */
  ...versusSunitinib(FIRST_LINE, "overall-survival", LENVA_PEMBRO)(["clear-os-hr-itt-2021", "clear-os-hr-itt-2024", "clear-os-36m-itt-2024"]),
  ...versusSunitinib(FIRST_LINE_INTERMEDIATE_POOR, "overall-survival", LENVA_PEMBRO)(["clear-os-hr-ip-2024"]),
];
