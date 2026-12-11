import type { ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { RESIDUAL_HER2, RESIDUAL_HER2_NODE_POSITIVE } from "./situations";

/**
 * Each cited result's population, endpoint and treatments, in the slice's vocabulary. A dimension is set only where
 * the paper, its registry record or its US label says so; where they are silent the dimension stays open and the gap
 * against a claim shows as "broader". Sources for dimensions not in the result's own population text:
 * - KATHERINE: the Kadcyla label (DailyMed, read 2026-12-11) says 20% had another HER2-targeted agent with
 *   trastuzumab before surgery, 94% of them pertuzumab, so the trial counts single and dual blockade.
 * - DESTINY-Breast05: the Enhertu label (DailyMed, read 2026-12-11) says 21% had single and 79% dual HER2-targeted
 *   neoadjuvant therapy. Its population is node-positive at surgery or inoperable at diagnosis; the second group can be
 *   node-negative, so nodes stay open.
 * - ExteNET: "completed neoadjuvant and adjuvant chemotherapy plus trastuzumab", enrolled 2009 to 2011.
 * - Symmans 2017 H+T/FEC: neoadjuvant trastuzumab with paclitaxel then FEC, and adjuvant trastuzumab, for all.
 */
const HER2: Situation = { cancer: "breast-cancer", receptorStatus: ["her2-positive"] };
const RESIDUAL: Situation["pathologicResponse"] = ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"];
const POST_NAC = { phase: ["post-neoadjuvant" as const], pathologicResponse: RESIDUAL };
const SINGLE_OR_DUAL: Situation["neoadjuvantHer2Therapy"] = ["single", "dual"];

type B = ResultBindingInput;
const bind = (population: Situation, endpoint: B["endpoint"], intervention: string[], comparator: string[], comparatorKind: B["comparatorKind"]) =>
  (ids: string[]): B[] => ids.map(result => ({ result, population, endpoint, intervention, comparator, comparatorKind }));

/* KATHERINE: T-DM1 against trastuzumab after surgery. */
const katherine: Situation = { ...HER2, ...POST_NAC, neoadjuvantHer2Therapy: SINGLE_OR_DUAL };
const tdm1VsTrastuzumab = (population: Situation, endpoint: B["endpoint"]) => bind(population, endpoint, ["trastuzumab-emtansine"], ["trastuzumab"], "active");

/* DESTINY-Breast05: T-DXd against T-DM1. */
const db05: Situation = { ...HER2, ...POST_NAC, neoadjuvantHer2Therapy: SINGLE_OR_DUAL };
const tdxdVsTdm1 = (endpoint: B["endpoint"]) => bind(db05, endpoint, ["trastuzumab-deruxtecan"], ["trastuzumab-emtansine"], "active");

/* ExteNET: a year of neratinib against placebo after a year of trastuzumab. */
const extenet: Situation = { ...HER2, phase: ["extended-adjuvant"], adjuvantHer2Therapy: ["trastuzumab"] };
const extenetResidual: Situation = { ...extenet, hormoneReceptor: ["positive"], pathologicResponse: RESIDUAL };

/* APHINITY: pertuzumab or placebo added to adjuvant chemotherapy and trastuzumab after primary surgery. */
const aphinityNodePositive: Situation = { ...HER2, phase: ["adjuvant-after-primary-surgery"] };

/* Jia 2026: adjuvant T-DM1 or trastuzumab plus pertuzumab after anthracycline-free neoadjuvant dual blockade, by choice. */
const jia: Situation = { ...HER2, ...POST_NAC, neoadjuvantHer2Therapy: ["dual"], neoadjuvantAnthracyclineTaxane: ["not-given"] };

/* Prognosis. Symmans and Yau count complete responses too, and their clocks start before surgery. */
const symmansHer2: Situation = { ...HER2, phase: ["neoadjuvant"], neoadjuvantHer2Therapy: ["single"], neoadjuvantAnthracyclineTaxane: ["given"], adjuvantHer2Therapy: ["trastuzumab"] };
const yau = (hormoneReceptor: "positive" | "negative", pathologicResponse?: Situation["pathologicResponse"]): Situation =>
  ({ ...HER2, hormoneReceptor: [hormoneReceptor], phase: ["neoadjuvant"], neoadjuvantHer2Therapy: SINGLE_OR_DUAL, ...(pathologicResponse ? { pathologicResponse } : {}) });

export const bindings: B[] = [
  ...tdm1VsTrastuzumab(katherine, "invasive-disease-free-survival")(["katherine-idfs-hr-itt-2019", "katherine-idfs-3y-itt-2019", "katherine-idfs-hr-itt-2025", "katherine-idfs-7y-itt-2025"]),
  ...tdm1VsTrastuzumab(katherine, "overall-survival")(["katherine-os-hr-itt-2025", "katherine-os-7y-itt-2025"]),
  ...tdm1VsTrastuzumab(katherine, "adverse-event")(["katherine-grade3-ae-2025"]),
  ...tdm1VsTrastuzumab(katherine, "cns-recurrence")(["katherine-cns-first-recurrence"]),
  ...tdm1VsTrastuzumab({ ...katherine, neoadjuvantAnthracyclineTaxane: ["given"] }, "invasive-disease-free-survival")(["katherine-idfs-hr-anthracycline-nact"]),
  ...tdm1VsTrastuzumab({ ...katherine, neoadjuvantAnthracyclineTaxane: ["not-given"] }, "invasive-disease-free-survival")(["katherine-idfs-hr-non-anthracycline-nact"]),
  ...bind(katherine, "adverse-event", ["trastuzumab-emtansine"], [], "none")(["katherine-tdm1-grade3-4-thrombocytopenia-by-prior-platinum"]),

  ...tdxdVsTdm1("invasive-disease-free-survival")(["db05-idfs-hr-itt", "db05-idfs-3y-itt"]).map(b => (b.result === "db05-idfs-hr-itt" ? { ...b, population: [RESIDUAL_HER2_NODE_POSITIVE, { ...RESIDUAL_HER2, clinicalStage: ["III" as const] }] } : b)),
  ...tdxdVsTdm1("disease-free-survival")(["db05-dfs-hr-itt"]),
  ...tdxdVsTdm1("adverse-event")(["db05-ild-adjudicated"]),

  ...bind(extenet, "invasive-disease-free-survival", ["neratinib"], [], "placebo")(["extenet-idfs-hr-itt-5y", "extenet-idfs-5y-itt"]),
  ...bind(extenet, "overall-survival", ["neratinib"], [], "placebo")(["extenet-os-hr-itt"]),
  ...bind(extenet, "adverse-event", ["neratinib"], [], "placebo")(["extenet-grade3-diarrhoea"]),
  ...bind(extenetResidual, "invasive-disease-free-survival", ["neratinib"], [], "placebo")(["extenet-idfs-hr-hrpos-1y-residual"]),
  ...bind(extenetResidual, "overall-survival", ["neratinib"], [], "placebo")(["extenet-os-hr-hrpos-1y-residual"]),

  ...bind(aphinityNodePositive, "invasive-disease-free-survival", ["pertuzumab"], [], "placebo")(["aphinity-idfs-hr-node-positive-2024", "aphinity-idfs-8y-node-positive-2024"]),

  ...bind(jia, "invasive-disease-free-survival", ["trastuzumab-emtansine"], ["trastuzumab", "pertuzumab"], "active")(["jia-idfs-hr-tdm1-vs-hp-residual-adjusted", "jia-idfs-3y-tdm1-vs-hp-residual"]),

  ...bind(symmansHer2, "recurrence-free-survival", [], [], "none")(["symmans-rfs-10y-by-rcb-class-her2-htfec", "symmans-rfs-5y-by-rcb-class-her2-htfec", "symmans-rfs-hr-per-rcb-unit-her2-htfec"]),
  ...bind(yau("negative"), "event-free-survival", [], [], "none")(["yau-efs-hr-per-rcb-unit-hrneg-her2pos-targeted-adjusted"]),
  ...bind(yau("positive"), "event-free-survival", [], [], "none")(["yau-efs-hr-per-rcb-unit-hrpos-her2pos-targeted-adjusted"]),
  ...bind(yau("positive", ["pcr", "rcb-i"]), "event-free-survival", [], [], "none")(["yau-efs-10y-rcb0-vs-rcb1-hrpos-her2pos-targeted"]),
];
