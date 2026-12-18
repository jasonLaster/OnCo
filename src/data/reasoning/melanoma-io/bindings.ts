import type { ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";

/**
 * Each cited result's population, endpoint and treatments, in the slice's vocabulary. A dimension is set only where
 * the paper or its ClinicalTrials.gov record (read 2026-12-11) says so; where they are silent it stays open.
 * - NADINA (NCT04949113): resectable stage III "of cutaneous or unknown primary origin with one or more macroscopic
 *   lymph node metastases (clinical detectable)"; uveal and mucosal melanoma excluded.
 * - S1801 (NCT03698019): "clinically detectable stage III ... or stage IV resectable melanoma"; mucosal and acral
 *   eligible, uveal not.
 * - KEYNOTE-054: "complete resection of cutaneous melanoma metastatic to lymph node", AJCC seventh edition IIIA (a
 *   metastasis over 1 mm), IIIB or IIIC. Seventh-edition IIIA is nodal disease found microscopically, so how the nodes
 *   were found is left open.
 * - CheckMate 238 (NCT02388906): resected IIIB, IIIC or IV; ocular or uveal melanoma excluded.
 * - COMBI-AD (NCT01682083): resected stage III cutaneous melanoma with BRAF V600E or V600K; mucosal and ocular excluded.
 * - CheckMate 067 (NCT01844505): unresectable stage III or IV, previously untreated; ocular melanoma excluded.
 * - RELATIVITY-047 (NCT03470922): unresectable stage III or IV, no prior systemic therapy for it; uveal excluded.
 * - DREAMseq (NCT02224781): metastatic or unresectable BRAF V600-mutant melanoma, "whether cutaneous, acral or mucosal
 *   primary"; uveal excluded.
 * - SECOMBIT (NCT02631447): unresectable stage III or stage IV BRAF V600-mutant melanoma, untreated for metastatic
 *   disease; "mucosal melanoma (but not those with ocular melanoma)" eligible.
 */
const MEL: Situation = { cancer: "melanoma" };
const NO_UVEAL: Situation["melanomaPrimary"] = ["cutaneous", "unknown-primary", "mucosal"];

type B = ResultBindingInput;
const bind = (population: B["population"], endpoint: B["endpoint"], intervention: string[], comparator: string[], comparatorKind: B["comparatorKind"], regimen?: string) =>
  (ids: string[]): B[] => ids.map(result => ({ result, population, endpoint, intervention, comparator, comparatorKind, ...(regimen ? { regimen } : {}) }));

/** The strategies compared before surgery: neoadjuvant treatment with response-adapted adjuvant, against surgery then adjuvant. */
export const NADINA_REGIMEN = "neoadjuvant-response-adapted-vs-adjuvant";
export const S1801_REGIMEN = "perioperative-vs-adjuvant";
/** DREAMseq randomized the first regimen; the second was given at progression. */
export const DREAMSEQ_REGIMEN = "immunotherapy-first-vs-targeted-first";

const nadina: Situation = { ...MEL, clinicalStage: ["III"], melanomaNodalPresentation: ["clinically-detected"], melanomaPrimary: ["cutaneous", "unknown-primary"], phase: ["neoadjuvant"] };
const s1801: Situation = { ...MEL, clinicalStage: ["III", "IV"], melanomaNodalPresentation: ["clinically-detected"], melanomaPrimary: NO_UVEAL, phase: ["neoadjuvant"] };
const keynote054: Situation = { ...MEL, clinicalStage: ["III"], melanomaPrimary: ["cutaneous"], phase: ["adjuvant-after-primary-surgery"] };
const checkmate238: Situation = { ...MEL, clinicalStage: ["III", "IV"], melanomaPrimary: NO_UVEAL, phase: ["adjuvant-after-primary-surgery"] };
const combiAd: Situation = { ...MEL, clinicalStage: ["III"], brafV600: ["mutant"], melanomaPrimary: ["cutaneous"], phase: ["adjuvant-after-primary-surgery"] };
const checkmate067: Situation = { ...MEL, clinicalStage: ["III", "IV"], melanomaPrimary: NO_UVEAL, phase: ["metastatic-first-line"] };
const relativity: Situation = { ...MEL, clinicalStage: ["III", "IV"], melanomaPrimary: NO_UVEAL, phase: ["metastatic-first-line"] };
const dreamseq: Situation = { ...MEL, clinicalStage: ["III", "IV"], brafV600: ["mutant"], melanomaPrimary: NO_UVEAL, phase: ["metastatic-first-line"] };
const secombit: Situation = { ...MEL, clinicalStage: ["III", "IV"], brafV600: ["mutant"], melanomaPrimary: NO_UVEAL, phase: ["metastatic-first-line"] };

const IPI_NIVO = ["ipilimumab", "nivolumab"];
const BRAF_MEK = ["dabrafenib", "trametinib"];

export const bindings: B[] = [
  ...bind(nadina, "event-free-survival", IPI_NIVO, ["nivolumab"], "active", NADINA_REGIMEN)(["nadina-efs-hr-2024", "nadina-efs-12m-2024"]),
  ...bind(nadina, "adverse-event", IPI_NIVO, ["nivolumab"], "active", NADINA_REGIMEN)(["nadina-grade3-ae-2024"]),
  ...bind(nadina, "major-pathologic-response", IPI_NIVO, [], "none")(["nadina-mpr-2024"]),
  ...bind(nadina, "recurrence-free-survival", IPI_NIVO, [], "none")(["nadina-rfs-12m-by-response-2024"]),

  ...bind(s1801, "event-free-survival", ["pembrolizumab"], ["pembrolizumab"], "active", S1801_REGIMEN)(["s1801-efs-2y-2023", "s1801-efs-logrank-2023"]),
  ...bind(s1801, "adverse-event", ["pembrolizumab"], ["pembrolizumab"], "active", S1801_REGIMEN)(["s1801-grade3-trae-2023"]),

  ...bind(keynote054, "recurrence-free-survival", ["pembrolizumab"], [], "placebo")(["keynote-054-rfs-hr-2018", "32946353-rfs-hr", "32946353-rfs-3y", "keynote-054-rfs-hr-7y-2024", "keynote-054-rfs-7y-2024"]),
  ...bind(keynote054, "adverse-event", ["pembrolizumab"], [], "placebo")(["keynote-054-grade3-trae-2018", "32946353-grade3-trae"]),

  ...bind(checkmate238, "recurrence-free-survival", ["nivolumab"], ["ipilimumab"], "active")(["checkmate-238-rfs-hr-2017", "checkmate-238-rfs-hr-5y-2023", "checkmate-238-rfs-hr-9y", "checkmate-238-rfs-9y"]),
  ...bind(checkmate238, "overall-survival", ["nivolumab"], ["ipilimumab"], "active")(["checkmate-238-os-hr-9y", "checkmate-238-os-9y"]),
  ...bind(checkmate238, "adverse-event", ["nivolumab"], ["ipilimumab"], "active")(["checkmate-238-grade3-4-trae-2017"]),

  ...bind(combiAd, "recurrence-free-survival", BRAF_MEK, [], "placebo")(["combi-ad-rfs-hr-2017", "combi-ad-rfs-hr-final"]),
  ...bind(combiAd, "overall-survival", BRAF_MEK, [], "placebo")(["combi-ad-os-hr-2017", "combi-ad-os-hr-final", "combi-ad-os-hr-v600e-final"]),

  ...bind(checkmate067, "overall-survival", IPI_NIVO, ["ipilimumab"], "active")([
    "checkmate-067-os-hr-nivo-ipi-vs-ipi-10y", "checkmate-067-os-10y", "checkmate-067-os-median-5y", "checkmate-067-os-median-6-5y", "checkmate-067-os-median-10y",
  ]),
  ...bind(checkmate067, "overall-survival", ["nivolumab"], ["ipilimumab"], "active")(["checkmate-067-os-hr-nivo-vs-ipi-10y"]),
  ...bind(checkmate067, "overall-survival", IPI_NIVO, ["nivolumab"], "active")(["checkmate-067-os-hr-nivo-ipi-vs-nivo-10y"]),
  ...bind({ ...checkmate067, brafV600: ["mutant"] }, "overall-survival", IPI_NIVO, ["nivolumab"], "active")(["checkmate-067-os-6-5y-braf-mutant"]),
  ...bind(checkmate067, "adverse-event", IPI_NIVO, ["nivolumab"], "active")(["checkmate-067-grade3-4-trae-2015"]),

  ...bind(relativity, "progression-free-survival", ["relatlimab-nivolumab"], ["nivolumab"], "active")([
    "relativity-047-pfs-hr-2022", "relativity-047-pfs-hr-2023", "relativity-047-pfs-hr-3y", "relativity-047-pfs-hr-5y",
  ]),
  ...bind(relativity, "overall-survival", ["relatlimab-nivolumab"], ["nivolumab"], "active")([
    "relativity-047-os-hr-2023", "relativity-047-os-hr-3y", "relativity-047-os-hr-5y", "relativity-047-os-3y",
  ]),
  ...bind(relativity, "adverse-event", ["relatlimab-nivolumab"], ["nivolumab"], "active")(["relativity-047-grade3-4-trae-2023"]),

  ...bind(dreamseq, "overall-survival", IPI_NIVO, BRAF_MEK, "active", DREAMSEQ_REGIMEN)(["dreamseq-os-2y"]),
  ...bind(dreamseq, "adverse-event", IPI_NIVO, BRAF_MEK, "active", DREAMSEQ_REGIMEN)(["dreamseq-grade3-trae"]),
  ...bind(dreamseq, "treatment-received", [...IPI_NIVO, ...BRAF_MEK], [], "none", DREAMSEQ_REGIMEN)(["dreamseq-crossover"]),

  ...bind(secombit, "overall-survival", ["encorafenib", "binimetinib", ...IPI_NIVO], [], "none", "three-noncomparative-sequences")(["secombit-os-2y"]),
];
