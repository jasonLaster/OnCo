import type { ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { BREAST_RT } from "../breast-radiotherapy/situations";

/**
 * Each cited result's population, endpoint and treatments, in the slice's vocabulary. A dimension is set only where
 * the paper (or its registry record) says so; where a paper is silent, the dimension stays open and the gap against
 * a claim shows as "broader" rather than being filled in. Sources for the dimensions that are not in the result's
 * own population text:
 * - CREATE-X enrolled from 2007 to 2015 (UMIN000000843), before neoadjuvant immunotherapy existed.
 * - OlympiA 2026 (PMID 42636977): "OlympiA fully enrolled before pembrolizumab was licensed as neoadjuvant therapy in
 *   breast cancer so no patients received this drug".
 * - Ma 2025 and Tavares 2026 state no patient received pembrolizumab; Tavares's cohort all had carboplatin.
 */
const TN: Situation = { cancer: "breast-cancer", receptorStatus: ["triple-negative"] };
const HER2_NEGATIVE: Situation = { cancer: "breast-cancer", receptorStatus: ["triple-negative", "hr-positive-her2-negative"] };
const RESIDUAL: Situation["pathologicResponse"] = ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"];
const NO_IO = { neoadjuvantImmunotherapy: ["not-given" as const] };
const POST_NAC = { phase: ["post-neoadjuvant" as const], pathologicResponse: RESIDUAL };
const EITHER_PHASE: Situation["phase"] = ["post-neoadjuvant", "adjuvant-after-primary-surgery"];

type B = ResultBindingInput;
const bind = (population: Situation, endpoint: B["endpoint"], intervention: B["intervention"], comparator: string[], comparatorKind: B["comparatorKind"], assay?: string) =>
  (ids: string[]): B[] => ids.map(result => ({ result, population, endpoint, intervention, comparator, comparatorKind, assay }));
const versusNothing = (population: Situation, endpoint: B["endpoint"], drug: string) => bind(population, endpoint, [drug], [], "observation");
const versusPlacebo = (population: Situation, endpoint: B["endpoint"], drug: string) => bind(population, endpoint, [drug], [], "placebo");

/* Capecitabine, randomized. */
const createXTnbc: Situation = { ...TN, ...POST_NAC, ...NO_IO };
const createXAll: Situation = { ...HER2_NEGATIVE, ...POST_NAC, ...NO_IO };
const cibomaAll: Situation = { ...TN, phase: EITHER_PHASE, ...NO_IO };
const cibomaNeoadjuvant: Situation = { ...TN, phase: ["post-neoadjuvant"], ...NO_IO };
const cibomaNonBasal: Situation = { ...cibomaAll, intrinsicSubtype: ["non-basal"] };
const cibomaBasal: Situation = { ...cibomaAll, intrinsicSubtype: ["basal"] };
const sysucc: Situation = { ...TN, phase: EITHER_PHASE, ...NO_IO };
const ea1131Basal: Situation = { ...TN, clinicalStage: ["II", "III"], ...POST_NAC, intrinsicSubtype: ["basal"], ...NO_IO };
const allBreast: Situation = { cancer: "breast-cancer" };

/* Capecitabine, observational. */
const residualTn: Situation = { ...TN, ...POST_NAC };
const residualTnNoIo: Situation = { ...TN, ...POST_NAC, ...NO_IO };
const residualTnAfterPlatinum: Situation = { ...residualTnNoIo, neoadjuvantPlatinum: ["given"] };

/* Olaparib. */
const gBrca = { germlineBrca: ["pathogenic-variant" as const] };
const olympiaAll: Situation = { ...HER2_NEGATIVE, ...gBrca, phase: EITHER_PHASE, ...NO_IO };
const olympiaTnbc: Situation = { ...TN, ...gBrca, phase: EITHER_PHASE, ...NO_IO };
const olympiaNeoadjuvant: Situation = { ...HER2_NEGATIVE, ...gBrca, ...POST_NAC, ...NO_IO };
const olympiaTnbcNeoadjuvant: Situation = { ...TN, ...gBrca, ...POST_NAC, ...NO_IO };

/* Pembrolizumab and other checkpoint antibodies. KEYNOTE-522 randomized before neoadjuvant treatment; its RCB classes
 * were formed at surgery, after randomization. */
const kn522 = (pathologicResponse?: Situation["pathologicResponse"]): Situation => ({ ...TN, clinicalStage: ["II", "III"], phase: ["neoadjuvant"], ...(pathologicResponse ? { pathologicResponse } : {}) });
const kn522PembroArmResidual: Situation = { ...TN, clinicalStage: ["II", "III"], ...POST_NAC, neoadjuvantImmunotherapy: ["given"], adjuvantImmunotherapy: ["given"] };
const geparNuevoResidual: Situation = { ...TN, phase: ["neoadjuvant"], pathologicResponse: RESIDUAL };
const aBrave: Situation = { ...TN, phase: EITHER_PHASE };
const aBraveStratumB: Situation = { ...TN, ...POST_NAC };
const residualNoIoRcb23: Situation = { ...TN, ...POST_NAC, pathologicResponse: ["rcb-ii", "rcb-iii"], ...NO_IO };
const oxel: Situation = { ...TN, ...POST_NAC, ...NO_IO };
const melanoma: Situation = { cancer: "melanoma", disease: ["melanoma"], phase: ["adjuvant-after-primary-surgery"] };

/* Timing and radiotherapy. */
const tnAdjuvantAfterSurgery: Situation = { ...TN, clinicalStage: ["I", "II", "III"], phase: ["adjuvant-after-primary-surgery"] };
const breastAdjuvant: Situation = { cancer: "breast-cancer", clinicalStage: ["I", "II", "III"], phase: EITHER_PHASE };
const residualTnRt: Situation = { ...TN, ...POST_NAC };
const inflammatoryAnySubtype: Situation = { cancer: "breast-cancer", clinicalStage: ["III"], phase: ["post-neoadjuvant"] };

/* Prognosis. Symmans and Yau count complete responses too; Lee excluded immunotherapy; I-SPY 2 and Stecklein include some. */
const symmans: Situation = { ...TN, phase: ["neoadjuvant"], ...NO_IO, neoadjuvantAnthracyclineTaxane: ["given"] };
const yau: Situation = { ...TN, phase: ["neoadjuvant"] };
const lee: Situation = { ...TN, ...POST_NAC, ...NO_IO };
const ispy2Residual: Situation = { ...TN, ...POST_NAC };
const steckleinRcb23: Situation = { ...TN, ...POST_NAC, pathologicResponse: ["rcb-ii", "rcb-iii"] };
const magbanua = (rcb: "rcb-ii" | "rcb-iii"): Situation => ({ cancer: "breast-cancer", ...POST_NAC, pathologicResponse: [rcb] });

/* Sacituzumab govitecan, metastatic. */
const metastaticLater: Situation = { ...TN, phase: ["metastatic-later-line"] };
const metastaticFirst: Situation = { ...TN, phase: ["metastatic-first-line"] };
// ASCENT-04 / KEYNOTE-D19 (NCT05382286): https://www.merck.com/product/usa/pi_circulars/k/keytruda/keytruda_pi.pdf
const ascent04 = (endpoint: B["endpoint"]) => bind(metastaticFirst, endpoint,
  ["sacituzumab-govitecan", "pembrolizumab"], ["pembrolizumab"], "active", "PD-L1 IHC 22C3 pharmDx (CPS ≥10)");

export const bindings: B[] = [
  ...versusNothing(createXTnbc, "disease-free-survival", "capecitabine")(["create-x-dfs-hr-tnbc", "create-x-dfs-rate-tnbc"]),
  ...versusNothing(createXTnbc, "overall-survival", "capecitabine")(["create-x-os-hr-tnbc", "create-x-os-rate-tnbc"]),
  ...versusNothing(createXAll, "disease-free-survival", "capecitabine")(["create-x-dfs-hr-itt", "create-x-dfs-5y-itt"]),
  ...versusNothing(createXAll, "overall-survival", "capecitabine")(["create-x-os-hr-itt", "create-x-os-5y-itt"]),
  ...bind(createXAll, "adverse-event", ["capecitabine"], [], "none")(["create-x-hand-foot-syndrome-capecitabine"]),
  ...versusNothing(cibomaAll, "disease-free-survival", "capecitabine")(["geicam-ciboma-dfs-hr-itt"]),
  ...versusNothing(cibomaAll, "overall-survival", "capecitabine")(["geicam-ciboma-os-hr-itt"]),
  ...versusNothing(cibomaNeoadjuvant, "disease-free-survival", "capecitabine")(["geicam-ciboma-dfs-hr-neoadjuvant"]),
  ...versusNothing(cibomaNonBasal, "disease-free-survival", "capecitabine")(["geicam-ciboma-dfs-hr-nonbasal"]),
  ...versusNothing(cibomaNonBasal, "overall-survival", "capecitabine")(["geicam-ciboma-os-hr-nonbasal"]),
  ...versusNothing(cibomaBasal, "disease-free-survival", "capecitabine")(["geicam-ciboma-dfs-hr-basal"]),
  ...versusNothing({ ...cibomaAll, intrinsicSubtype: ["non-basal"] }, "distant-disease-free-survival", "capecitabine")(["geicam-ciboma-pam50-drfs-hr-nonbasal"]),
  ...versusNothing({ ...cibomaAll, intrinsicSubtype: ["basal"] }, "distant-disease-free-survival", "capecitabine")(["geicam-ciboma-pam50-drfs-hr-basal"]),
  ...bind(cibomaAll, "adverse-event", ["capecitabine"], [], "observation")(["geicam-ciboma-grade3plus-ae", "geicam-ciboma-hand-foot-grade3"]),
  ...versusNothing(sysucc, "disease-free-survival", "capecitabine")(["sysucc-001-dfs-hr-fas-2021", "sysucc-001-dfs-hr-fas-10y"]),
  ...versusNothing(sysucc, "overall-survival", "capecitabine")(["sysucc-001-os-hr-fas-2021", "sysucc-001-os-hr-fas-10y"]),
  ...bind(ea1131Basal, "invasive-disease-free-survival", ["capecitabine"], [], "none")(["ea1131-idfs-3y-basal"]),
  ...bind(ea1131Basal, "overall-survival", ["capecitabine"], [], "none")(["ea1131-os-3y-basal"]),
  ...bind(ea1131Basal, "invasive-disease-free-survival", ["carboplatin", "cisplatin"], ["capecitabine"], "active")(["ea1131-idfs-hr-basal"]),
  ...versusNothing(allBreast, "disease-free-survival", "capecitabine")(["gbg-ipd-capecitabine-dfs-hr-addition"]),
  ...versusNothing(allBreast, "overall-survival", "capecitabine")(["gbg-ipd-capecitabine-os-hr-addition"]),

  ...versusNothing(residualTn, "recurrence-free-survival", "capecitabine")(["strahan-2025-rfs-hr-capecitabine"]),
  ...versusNothing(residualTn, "overall-survival", "capecitabine")(["strahan-2025-os-hr-capecitabine"]),
  ...versusNothing(residualTnAfterPlatinum, "disease-free-survival", "capecitabine")(["tavares-2026-dfs-hr-capecitabine"]),
  ...versusNothing(residualTnAfterPlatinum, "overall-survival", "capecitabine")(["tavares-2026-os-hr-capecitabine"]),
  ...versusNothing({ ...residualTnNoIo, clinicalStage: ["II", "III"] }, "disease-free-survival", "capecitabine")(["ma-henan-dfs-hr-capecitabine-adjusted"]),
  ...versusNothing({ ...residualTnNoIo, clinicalStage: ["II", "III"] }, "overall-survival", "capecitabine")(["ma-henan-os-hr-capecitabine-adjusted"]),
  ...versusNothing(residualTn, "disease-free-survival", "capecitabine")(["oner-ankara-dfs-hr-capecitabine", "graciano-colombia-dfs-hr-capecitabine-psm"]),
  ...versusNothing(residualTn, "overall-survival", "capecitabine")(["oner-ankara-os-hr-capecitabine", "graciano-colombia-os-hr-capecitabine-psm"]),
  // The pembrolizumab-alone group is mostly people with a complete response, so the population is not only residual disease.
  ...bind({ ...TN, phase: ["post-neoadjuvant"], neoadjuvantImmunotherapy: ["given"], adjuvantImmunotherapy: ["given"] }, "treatment-discontinuation", ["capecitabine", "pembrolizumab"], ["pembrolizumab"], "active")(["neo-real-discontinuation-by-adjuvant-regimen"]),

  ...versusPlacebo(olympiaAll, "invasive-disease-free-survival", "olaparib")(["olympia-idfs-hr-itt-2021", "olympia-idfs-hr-itt-2022", "olympia-idfs-hr-itt-2026"]),
  ...versusPlacebo(olympiaAll, "overall-survival", "olaparib")(["olympia-os-hr-itt-2021", "olympia-os-hr-itt-2022", "olympia-os-hr-itt-2026"]),
  ...versusPlacebo(olympiaTnbc, "invasive-disease-free-survival", "olaparib")(["olympia-idfs-hr-tnbc-2021", "olympia-idfs-hr-tnbc-2022", "olympia-idfs-hr-tnbc-2026"]),
  ...versusPlacebo(olympiaTnbc, "overall-survival", "olaparib")(["olympia-os-hr-tnbc-2022", "olympia-os-hr-tnbc-2026"]),
  ...versusPlacebo(olympiaNeoadjuvant, "invasive-disease-free-survival", "olaparib")(["olympia-idfs-hr-neoadjuvant-2021", "olympia-idfs-hr-neoadjuvant-2022", "olympia-idfs-hr-neoadjuvant-2026"]),
  ...versusPlacebo(olympiaNeoadjuvant, "overall-survival", "olaparib")(["olympia-os-hr-neoadjuvant-2022", "olympia-os-hr-neoadjuvant-2026"]),
  ...versusPlacebo(olympiaTnbcNeoadjuvant, "invasive-disease-free-survival", "olaparib")(["olympia-idfs-hr-tnbc-neoadjuvant-2021", "olympia-idfs-3y-tnbc-neoadjuvant-2021"]),
  ...bind(olympiaAll, "treatment-discontinuation", ["olaparib"], [], "placebo")(["olympia-ae-discontinuation-safety-2021"]),

  ...bind(kn522(), "adverse-event", ["pembrolizumab", "paclitaxel", "carboplatin", { kind: "strategy", id: "doxorubicin-or-epirubicin" }, "cyclophosphamide"], [], "none")(["keynote-522-fatal-sepsis-with-mi"]),
  ...bind({ ...TN, phase: ["neoadjuvant"], clinicalStage: ["I", "II", "III"] }, "adverse-event", ["pembrolizumab", "carboplatin", "docetaxel"], [], "none")(["neopact-death-after-mi"]),
  ...bind(kn522(["rcb-ii"]), "event-free-survival", ["pembrolizumab"], [], "placebo")(["keynote-522-efs-hr-rcb2", "keynote-522-efs-36m-rcb2"]),
  ...bind(kn522(["rcb-iii"]), "event-free-survival", ["pembrolizumab"], [], "placebo")(["keynote-522-efs-hr-rcb3", "keynote-522-efs-36m-rcb3"]),
  ...bind(kn522(["rcb-i"]), "event-free-survival", ["pembrolizumab"], [], "placebo")(["keynote-522-efs-hr-rcb1", "keynote-522-efs-36m-rcb1"]),
  ...bind(kn522(["pcr"]), "event-free-survival", ["pembrolizumab"], [], "placebo")(["keynote-522-efs-hr-rcb0", "keynote-522-efs-36m-rcb0"]),
  ...bind(kn522(), "event-free-survival", ["pembrolizumab"], [], "placebo")(["keynote-522-efs-hr-itt-2022", "keynote-522-efs-36m-itt", "keynote-522-efs-hr-itt-2020"]),
  ...bind(kn522(), "overall-survival", ["pembrolizumab"], [], "placebo")(["keynote-522-os-60m-itt"]),
  ...bind(kn522PembroArmResidual, "event-free-survival", ["pembrolizumab"], [], "none")(["licata-keynote-522-efs-events-48m-rd", "licata-keynote-522-early-share-of-48m-events-rd"]),
  ...bind(geparNuevoResidual, "invasive-disease-free-survival", ["durvalumab"], [], "placebo")(["geparnuevo-idfs-hr-residual-disease", "geparnuevo-idfs-3y-residual-disease"]),
  ...versusNothing(aBrave, "disease-free-survival", "avelumab")(["a-brave-dfs-hr-itt", "a-brave-dfs-3y-itt"]),
  ...versusNothing(aBrave, "overall-survival", "avelumab")(["a-brave-os-hr", "a-brave-os-3y"]),
  ...versusNothing(aBraveStratumB, "disease-free-survival", "avelumab")(["a-brave-dfs-hr-stratum-b", "a-brave-dfs-3y-stratum-b"]),
  ...bind(residualNoIoRcb23, "adverse-event", ["nivolumab", "ipilimumab"], ["capecitabine"], "active")(["breastimmune-03-grade3-irae-safety"]),
  ...bind(residualNoIoRcb23, "disease-free-survival", ["nivolumab", "ipilimumab"], ["capecitabine"], "active")(["breastimmune-03-dfs-hr-itt"]),
  ...bind(residualNoIoRcb23, "overall-survival", ["nivolumab", "ipilimumab"], ["capecitabine"], "active")(["breastimmune-03-os-hr-itt"]),
  ...bind(oxel, "invasive-disease-free-survival", ["nivolumab", "capecitabine"], ["capecitabine"], "active")(["oxel-idfs-2y-itt"]),
  ...bind(oxel, "adverse-event", ["nivolumab", "capecitabine"], ["capecitabine"], "active")(["oxel-grade3-trae-capecitabine-arms"]),
  ...bind({ ...TN, ...POST_NAC, neoadjuvantImmunotherapy: ["given"], adjuvantImmunotherapy: ["given"] }, "adverse-event", ["capecitabine", "pembrolizumab"], ["capecitabine", "pembrolizumab"], "active")(["boucher-yale-capecitabine-discontinuation", "boucher-yale-capecitabine-dose-held"]),
  ...bind(melanoma, "recurrence-free-survival", ["intismeran-autogene", "pembrolizumab"], ["pembrolizumab"], "active")(["interpath-001-rfs-hr-after-6m-itt", "interpath-001-rfs-hr-before-6m-itt"]),

  ...bind(tnAdjuvantAfterSurgery, "overall-survival", [], [], "none")(["gagliato-os-hr-tnbc-ttc-61d-plus", "gagliato-os-hr-tnbc-ttc-31-60d"]),
  ...bind(breastAdjuvant, "overall-survival", [], [], "none")(["hanna-bmj-os-hr-per-4wk-breast-adjuvant-chemo"]),
  ...bind(residualTnRt, "adverse-event", ["capecitabine", BREAST_RT], [], "none")(["trod-0624-dermatitis-grade-3"]),
  ...bind(residualTnRt, "disease-free-survival", ["capecitabine", BREAST_RT], [], "none")(["kim-krog-dfs-4y-concurrent-vs-sequential-rt-capecitabine"]),
  ...bind(residualTnRt, "adverse-event", ["olaparib", BREAST_RT], [], "none")(["radioparp-acute-grade-3-radiodermatitis"]),
  ...bind(inflammatoryAnySubtype, "adverse-event", ["olaparib", BREAST_RT], [], "observation")(["s1706-grade-3-radiation-dermatitis"]),

  ...bind(symmans, "recurrence-free-survival", [], [], "none")(["symmans-rfs-10y-by-rcb-class-tnbc", "symmans-rfs-hr-per-rcb-unit-tnbc-full-model"]),
  ...bind(yau, "event-free-survival", [], [], "none")(["yau-efs-hr-per-rcb-unit-tnbc-adjusted"]),
  ...bind(ispy2Residual, "event-free-survival", [], [], "none")(["ispy2-efs-hr-per-rcb-unit-tnbc-residual-adjusted", "ispy2-efs-hr-io-arm-vs-control-tnbc-residual-adjusted"]),
  ...bind(lee, "disease-free-survival", [], [], "none")(["lee-dfs-hr-lvi-residual-tnbc-adjusted", "lee-dfs-5y-by-lvi-residual-tnbc"]),
  ...versusNothing(lee, "disease-free-survival", "capecitabine")(["lee-dfs-5y-capecitabine-0-factor-residual-tnbc", "lee-dfs-5y-capecitabine-1-factor-residual-tnbc", "lee-dfs-5y-capecitabine-2-factor-residual-tnbc"]),
  ...bind(residualTn, "distant-disease-free-survival", [], [], "none")(["kennedy-ffdm-hr-lvsi-tnbc-residual"]),
  ...bind(steckleinRcb23, "event-free-survival", [], [], "none")(["stecklein-efs-hr-ctdna-tnbc-rcb-2-3-adjusted"]),
  ...bind(magbanua("rcb-iii"), "distant-disease-free-survival", [], [], "none")(["magbanua-drfs-hr-ctdna-neg-t3-rcb-iii"]),
  ...bind(magbanua("rcb-ii"), "distant-disease-free-survival", [], [], "none")(["magbanua-drfs-hr-ctdna-neg-t3-rcb-ii"]),
  ...bind(residualTn, "recurrence-free-survival", [], [], "none")(["luen-rfs-hr-per-10pct-rd-tils-tnbc"]),

  ...bind(metastaticLater, "progression-free-survival", ["sacituzumab-govitecan"], [], "active")(["ascent-pfs-hr-brain-metastasis-negative"]),
  ...bind(metastaticLater, "overall-survival", ["sacituzumab-govitecan"], [], "active")(["ascent-os-hr-brain-metastasis-negative", "ascent-os-median-brain-metastasis-negative"]),
  ...bind(metastaticFirst, "progression-free-survival", ["sacituzumab-govitecan"], [], "active")(["ascent-03-pfs-hr-itt"]),
  ...ascent04("progression-free-survival")(["ascent-04-pfs-hr-itt", "ascent-04-pfs-median-itt"]),
  ...bind(metastaticFirst, "adverse-event", ["sacituzumab-govitecan"], [], "active")(["ascent-03-grade3-ae-safety"]),
  ...bind(metastaticFirst, "treatment-discontinuation", ["sacituzumab-govitecan"], [], "active")(["ascent-03-ae-discontinuation-safety"]),
  ...ascent04("adverse-event")(["ascent-04-grade3-ae-safety"]),
  ...ascent04("treatment-discontinuation")(["ascent-04-ae-discontinuation-safety"]),
];
