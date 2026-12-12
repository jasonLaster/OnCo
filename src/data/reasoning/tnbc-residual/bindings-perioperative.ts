import type { ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";

/**
 * Population, endpoint and treatments of the results the early and perioperative argument cites. A dimension is set
 * only where the paper says so. The argument's endpoint list has no quality-of-life or lead-time endpoint, so
 * patient-reported scores are filed under adverse-event and ctDNA lead time under ctdna-detection.
 */
const TN: Situation = { cancer: "breast-cancer", receptorStatus: ["triple-negative"] };
const NEO: Situation = { ...TN, phase: ["neoadjuvant"] };
const NEO_II_III: Situation = { ...NEO, clinicalStage: ["II", "III"] };
const NEO_I_III: Situation = { ...NEO, clinicalStage: ["I", "II", "III"] };
const EITHER_PHASE: Situation["phase"] = ["post-neoadjuvant", "adjuvant-after-primary-surgery"];
const RESIDUAL: Situation["pathologicResponse"] = ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"];
const NO_IO = { neoadjuvantImmunotherapy: ["not-given" as const] };

type B = ResultBindingInput;
const bind = (population: Situation, endpoint: B["endpoint"], intervention: B["intervention"], comparator: B["comparator"], comparatorKind: B["comparatorKind"]) =>
  (ids: string[]): B[] => ids.map(result => ({ result, population, endpoint, intervention, comparator, comparatorKind }));

/* GeparNuevo: durvalumab was given only with neoadjuvant chemotherapy; cT1b-cT4a-d, stage not restricted. */
const geparNuevoPcr: Situation = { ...NEO, pathologicResponse: ["pcr"] };
const anti = { kind: "strategy" as const, id: "adjuvant-anti-pd-1" };
const melanoma: Situation = { cancer: "melanoma", disease: ["melanoma"], phase: ["adjuvant-after-primary-surgery"] };
const realWorldEarly: Situation = { ...TN, phase: ["neoadjuvant", "post-neoadjuvant"] };
const kn522Adjuvant: Situation = { ...TN, clinicalStage: ["II", "III"], phase: ["post-neoadjuvant"] };
const residualTn: Situation = { ...TN, phase: ["post-neoadjuvant"], pathologicResponse: RESIDUAL };
const cbcsg: Situation = { ...TN, phase: ["adjuvant-after-primary-surgery"], ...NO_IO };
const garciaMurillas: Situation = { cancer: "breast-cancer", phase: ["neoadjuvant", "adjuvant-after-primary-surgery"] };
const cTrak: Situation = { ...TN, phase: EITHER_PHASE };

export const perioperativeBindings: B[] = [
  ...bind(NEO, "pathologic-complete-response", ["durvalumab"], [], "placebo")(["geparnuevo-pcr-rate-itt-2019", "geparnuevo-pcr-or-itt-2019", "geparnuevo-pcr-or-window-cohort-2019", "geparnuevo-pcr-window-interaction-2019"]),
  ...bind(NEO, "adverse-event", ["durvalumab"], [], "placebo")(["geparnuevo-thyroid-irae-any-grade-2019"]),
  ...bind(NEO, "invasive-disease-free-survival", ["durvalumab"], [], "placebo")(["geparnuevo-idfs-hr-itt-2026", "geparnuevo-idfs-hr-node-positive-2026", "geparnuevo-idfs-nodal-interaction-2026", "geparnuevo-no-adjuvant-continuation-any-response-2026"]),
  ...bind(NEO, "distant-disease-free-survival", ["durvalumab"], [], "placebo")(["geparnuevo-ddfs-hr-itt-2026"]),
  ...bind(NEO, "overall-survival", ["durvalumab"], [], "placebo")(["geparnuevo-os-hr-itt-2026"]),
  ...bind(geparNuevoPcr, "invasive-disease-free-survival", ["durvalumab"], [], "placebo")(["geparnuevo-idfs-hr-pcr"]),

  ...bind(NEO_II_III, "pathologic-complete-response", ["carboplatin", "veliparib"], [], "placebo")(["brightness-pcr-carbo-veliparib-vs-paclitaxel"]),
  ...bind(NEO_II_III, "pathologic-complete-response", ["veliparib"], [], "placebo")(["brightness-pcr-carbo-veliparib-vs-carboplatin"]),
  ...bind(NEO_II_III, "adverse-event", ["carboplatin", "veliparib"], [], "placebo")(["brightness-grade34-neutropenia"]),
  ...bind(NEO_II_III, "event-free-survival", ["carboplatin", "veliparib"], [], "placebo")(["brightness-efs-hr-carbo-veliparib-vs-paclitaxel"]),
  ...bind(NEO_II_III, "event-free-survival", ["veliparib"], [], "placebo")(["brightness-efs-hr-carbo-veliparib-vs-carboplatin"]),
  ...bind(NEO_II_III, "event-free-survival", ["carboplatin"], [], "placebo")(["brightness-efs-hr-carboplatin-vs-paclitaxel-posthoc"]),
  ...bind(NEO_II_III, "pathologic-complete-response", ["carboplatin"], [], "none")(["calgb-40603-pcr-breast-carboplatin", "calgb-40603-pcr-breast-axilla-carboplatin"]),
  ...bind(NEO_I_III, "pathologic-complete-response", ["pembrolizumab", "carboplatin", "docetaxel"], [], "none")(["neopact-pcr-rate"]),
  ...bind(NEO_I_III, "event-free-survival", ["pembrolizumab", "carboplatin", "docetaxel"], [], "none")(["neopact-efs-3y-itt", "neopact-efs-3y-by-response"]),
  ...bind(NEO_I_III, "overall-survival", ["pembrolizumab", "carboplatin", "docetaxel"], [], "none")(["neopact-os-3y-itt"]),
  ...bind(NEO_I_III, "adverse-event", ["pembrolizumab", "carboplatin", "docetaxel"], [], "none")(["neopact-grade3-trae", "neopact-grade3-immune-adverse-events"]),

  ...bind(cbcsg, "disease-free-survival", ["capecitabine"], [], "none")(["cbcsg010-dfs-hr-mitt", "cbcsg010-dfs-5y-mitt"]),
  ...bind(cbcsg, "overall-survival", ["capecitabine"], [], "none")(["cbcsg010-os-5y-mitt"]),
  ...bind(cbcsg, "adverse-event", ["capecitabine"], [], "none")(["cbcsg010-hand-foot-grade3", "cbcsg010-grade3-neutropenia"]),

  ...bind(residualTn, "distant-disease-free-survival", [], [], "none")(["bre12-158-ddfs-hr-ctdna", "bre12-158-ddfs-24m-ctdna"]),
  ...bind(residualTn, "disease-free-survival", [], [], "none")(["bre12-158-dfs-hr-ctdna"]),
  ...bind(residualTn, "overall-survival", [], [], "none")(["bre12-158-os-hr-ctdna"]),
  ...bind(garciaMurillas, "recurrence-free-survival", [], [], "none")(["garcia-murillas-rfs-hr-ctdna-during-followup", "garcia-murillas-rfs-hr-ctdna-at-diagnosis"]),
  ...bind(garciaMurillas, "ctdna-detection", [], [], "none")(["garcia-murillas-ctdna-lead-time-combined", "garcia-murillas-extracranial-relapse-detected", "garcia-murillas-brain-only-relapse-detected"]),
  ...bind(cTrak, "ctdna-detection", [], [], "none")(["c-trak-tn-ctdna-detection-12m", "c-trak-tn-metastases-at-ctdna-detection-intervention", "c-trak-tn-relapse-without-prior-ctdna"]),
  ...bind(cTrak, "ctdna-detection", ["pembrolizumab"], [], "none")(["c-trak-tn-sustained-clearance-on-pembrolizumab"]),

  ...bind(NEO_II_III, "adverse-event", ["pembrolizumab"], [], "placebo")(["keynote-522-qol-ghs-diff-neoadjuvant-wk21", "keynote-522-qol-physical-diff-neoadjuvant-wk21"]),
  ...bind(kn522Adjuvant, "adverse-event", ["pembrolizumab"], [], "placebo")(["keynote-522-qol-ghs-diff-adjuvant-wk24", "keynote-522-qol-physical-diff-adjuvant-wk24"]),
  ...bind(realWorldEarly, "adverse-event", ["pembrolizumab"], [], "none")(["rw-two-centre-irae-any-grade", "rw-two-centre-grade3-irae-events", "rw-two-centre-irae-unresolved-at-last-followup", "rw-two-centre-colitis-deaths", "neo-real-irae-any-grade", "neo-real-irae-grade3-or-higher", "us-19-site-irae-any-grade", "us-19-site-irae-grade3-or-higher"]),
  ...bind(realWorldEarly, "treatment-discontinuation", ["pembrolizumab"], [], "none")(["rw-two-centre-irae-pembrolizumab-discontinued"]),
  ...bind(melanoma, "adverse-event", [anti], [], "none")(["melanoma-adjuvant-anti-pd1-chronic-irae", "melanoma-adjuvant-anti-pd1-chronic-irae-persisting", "melanoma-adjuvant-anti-pd1-acute-irae"]),
];
