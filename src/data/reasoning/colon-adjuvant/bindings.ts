import type { ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";

/**
 * Each cited result's population, endpoint and treatments, in the slice's vocabulary. A dimension is set only where
 * the paper says so. Conventions, because the vocabulary has no field for them:
 * - Duration. IDEA, SCOT and the duration analyses compare 3 with 6 months of the same drugs, so intervention and
 *   comparator are the same list. The treatment model has no duration, and the binding cannot say which arm is
 *   shorter; the claim's statement says it.
 * - Regimen. A fluoropyrimidine is written as the drug given (fluorouracil for FOLFOX, LV5FU2 and FL; capecitabine
 *   for CAPOX). Folinic acid is not listed: every comparison here gives it in both arms or neither.
 * - Strategy. DYNAMIC and DYNAMIC-III randomize a ctDNA-guided policy against standard management; neither arm is a
 *   drug, so both lists are empty and comparatorKind is active.
 * - Pooled trial sets. ACCENT's oxaliplatin trials include NSABP C-07 (bolus fluorouracil) and others; the binding
 *   uses the common reading, oxaliplatin added to a fluoropyrimidine.
 */
const COLON: Situation = { cancer: "colorectal", primarySite: ["colon"], phase: ["adjuvant-after-primary-surgery"] };
const COLON_OR_RECTUM: Situation = { cancer: "colorectal", primarySite: ["colon", "rectum"], phase: ["adjuvant-after-primary-surgery"] };
const III: Situation = { ...COLON, clinicalStage: ["III"] };
const II: Situation = { ...COLON, clinicalStage: ["II"] };
const II_III: Situation = { ...COLON, clinicalStage: ["II", "III"] };

type B = ResultBindingInput;
const bind = (population: Situation, endpoint: B["endpoint"], intervention: string[], comparator: string[], comparatorKind: B["comparatorKind"]) =>
  (ids: string[]): B[] => ids.map(result => ({ result, population, endpoint, intervention, comparator, comparatorKind }));

const OX = ["oxaliplatin"];
const CAPOX = ["oxaliplatin", "capecitabine"];
const FOLFOX = ["oxaliplatin", "fluorouracil"];
const FU = ["fluorouracil"];
const ATEZO_FOLFOX = ["atezolizumab", "oxaliplatin", "fluorouracil"];
const duration = (population: Situation, endpoint: B["endpoint"], drugs: string[]) => bind(population, endpoint, drugs, drugs, "active");
const addOxaliplatin = (population: Situation, endpoint: B["endpoint"]) => bind(population, endpoint, FOLFOX, FU, "active");
const strategy = (population: Situation, endpoint: B["endpoint"]) => bind(population, endpoint, [], [], "active");
const association = (population: Situation, endpoint: B["endpoint"], exposure: string[] = []) => bind(population, endpoint, exposure, [], "none");

/* IDEA, stage III: duration randomized, regimen chosen by patient and physician beforehand. */
const ideaLow: Situation = { ...III, stageIIIRiskGroup: ["t1-3-n1"] };
const ideaHigh: Situation = { ...III, stageIIIRiskGroup: ["t4-or-n2"] };
const older: Situation = { ...III, ageBand: ["70-or-older"] };
/* IDEA high-risk stage II and SCOT enrolled colon and rectal cancer. SCOT's high-risk stage II and stage III cannot be
 * written as one situation (high risk qualifies stage II only), so its binding leaves stage II risk open. */
const ideaHrs2: Situation = { ...COLON_OR_RECTUM, clinicalStage: ["II"], stageIIRisk: ["high-risk"] };
const scot: Situation = { ...COLON_OR_RECTUM, clinicalStage: ["II", "III"] };
/* QUASAR: colon or rectal cancer, mostly stage II; the paper does not restrict stage. */
const quasar: Situation = { cancer: "colorectal", primarySite: ["colon", "rectum"], phase: ["adjuvant-after-primary-surgery"] };

export const bindings: B[] = [
  { result: "achieve-psn-3y", population: III, endpoint: "adverse-event", intervention: OX, comparator: OX,
    comparatorKind: "active", regimen: "3-months-vs-6-months" },
  ...duration(III, "disease-free-survival", OX)(["idea-dfs-hr-mitt-2018", "idea-dfs-3y-mitt-2018", "idea-dfs-hr-mitt-2020"]).map(b => (b.result === "idea-dfs-hr-mitt-2020" ? { ...b, regimen: "3-months-vs-6-months" } : b)),
  ...duration(III, "overall-survival", OX)(["idea-os-hr-mitt-2020", "idea-os-5y-mitt-2020"]),
  ...duration(III, "disease-free-survival", CAPOX)(["idea-dfs-hr-capox-2018", "idea-dfs-3y-capox-2018", "idea-dfs-hr-capox-2020"]),
  ...duration(III, "overall-survival", CAPOX)(["idea-os-hr-capox-2020"]),
  ...duration(III, "disease-free-survival", FOLFOX)(["idea-dfs-hr-folfox-2018", "idea-dfs-3y-folfox-2018", "idea-dfs-hr-folfox-2020"]),
  ...duration(III, "overall-survival", FOLFOX)(["idea-os-hr-folfox-2020"]),
  ...duration(ideaLow, "disease-free-survival", OX)(["idea-dfs-hr-low-risk-2018", "idea-dfs-3y-low-risk-2018", "idea-dfs-hr-low-risk-2020"]),
  ...duration(ideaLow, "overall-survival", OX)(["idea-os-hr-low-risk-2020", "idea-os-5y-low-risk-2020"]),
  ...duration(ideaHigh, "disease-free-survival", OX)(["idea-dfs-hr-high-risk-2018", "idea-dfs-3y-high-risk-2018", "idea-dfs-hr-high-risk-2020"]),
  ...duration(ideaHigh, "overall-survival", OX)(["idea-os-hr-high-risk-2020", "idea-os-5y-high-risk-2020"]),
  ...duration(ideaLow, "disease-free-survival", CAPOX)(["idea-dfs-hr-low-risk-capox-2018", "idea-dfs-3y-low-risk-capox-2018", "idea-dfs-hr-low-risk-capox-2020", "idea-dfs-3y-low-risk-capox-2020"]),
  ...duration(ideaLow, "overall-survival", CAPOX)(["idea-os-hr-low-risk-capox-2020"]),
  ...duration(ideaHigh, "disease-free-survival", CAPOX)(["idea-dfs-hr-high-risk-capox-2018", "idea-dfs-3y-high-risk-capox-2018", "idea-dfs-hr-high-risk-capox-2020", "idea-dfs-3y-high-risk-capox-2020"]),
  ...duration(ideaHigh, "overall-survival", CAPOX)(["idea-os-hr-high-risk-capox-2020"]),
  ...duration(III, "adverse-event", OX)(["idea-neurotoxicity-grade2-2020"]),
  ...duration(III, "adverse-event", CAPOX)(["idea-neurotoxicity-grade2-capox-2018", "idea-neurotoxicity-grade2-capox-2020"]),
  ...duration(III, "adverse-event", FOLFOX)(["idea-neurotoxicity-grade2-folfox-2018", "idea-neurotoxicity-grade2-folfox-2020"]),
  // The risk-group rates pool both durations: a prognostic split, not a comparison of treatments.
  ...association(III, "disease-free-survival", OX)(["idea-dfs-by-risk-group-2020"]),
  ...association(III, "overall-survival", OX)(["idea-os-5y-by-risk-group-2020"]),

  ...duration(ideaHrs2, "disease-free-survival", OX)(["idea-hrs2-dfs-hr-mitt", "idea-hrs2-dfs-5y-mitt"]),
  ...duration(ideaHrs2, "disease-free-survival", CAPOX)(["idea-hrs2-dfs-hr-capox"]),
  ...duration(ideaHrs2, "disease-free-survival", FOLFOX)(["idea-hrs2-dfs-hr-folfox"]),
  ...duration(ideaHrs2, "adverse-event", OX)(["idea-hrs2-neuropathy-grade2"]),

  ...duration(scot, "disease-free-survival", OX)(["scot-dfs-hr-itt-2018", "scot-dfs-3y-itt-2018", "scot-dfs-hr-itt-2026", "scot-dfs-5y-itt-2026"]),
  ...duration(scot, "overall-survival", OX)(["scot-os-hr-itt-2026", "scot-os-5y-itt-2026"]),
  ...duration(scot, "adverse-event", OX)(["scot-neuropathy-grade2-2018"]),

  // Older people: the duration comparison within IDEA, and the age comparison among everyone given oxaliplatin.
  ...duration(older, "time-to-recurrence", OX)(["accent-idea-ttr-hr-3m-vs-6m-age70-2024"]),
  ...association(III, "time-to-recurrence", OX)(["accent-idea-ttr-hr-age70-2024"]),
  ...association(III, "adverse-event", CAPOX)(["accent-idea-grade3-diarrhoea-capox-by-age-2024"]),

  /* Adding oxaliplatin. */
  ...addOxaliplatin(II_III, "disease-free-survival")(["mosaic-dfs-hr-itt-2004", "mosaic-dfs-3y-itt-2004", "mosaic-dfs-hr-itt-2009", "mosaic-dfs-5y-itt-2009"]),
  ...addOxaliplatin(II_III, "overall-survival")(["mosaic-os-hr-itt-2009", "mosaic-os-6y-itt-2009", "mosaic-os-hr-itt-2015", "mosaic-os-10y-itt-2015"]),
  ...addOxaliplatin(III, "overall-survival")(["mosaic-os-hr-stage3-2009", "mosaic-os-6y-stage3-2009", "mosaic-os-hr-stage3-2015", "mosaic-os-10y-stage3-2015", "accent-oxaliplatin-os-hr-stage3-2024"]),
  ...addOxaliplatin(II, "overall-survival")(["mosaic-os-hr-stage2-2015", "mosaic-os-10y-stage2-2015", "accent-oxaliplatin-os-hr-stage2-2024"]),
  ...addOxaliplatin({ ...II, stageIIRisk: ["high-risk"] }, "overall-survival")(["accent-oxaliplatin-os-hr-high-risk-stage2-2024"]),
  ...addOxaliplatin({ ...II_III, mismatchRepair: ["deficient"] }, "disease-free-survival")(["mosaic-dfs-hr-dmmr-2015"]),
  ...addOxaliplatin({ ...II_III, mismatchRepair: ["deficient"] }, "overall-survival")(["mosaic-os-hr-dmmr-2015"]),
  ...addOxaliplatin({ ...III, mismatchRepair: ["deficient"] }, "overall-survival")(["accent-msi-os-ahr-oxaliplatin-stage3"]),
  ...addOxaliplatin({ ...II_III, ageBand: ["70-or-older"] }, "disease-free-survival")(["accent-oxaliplatin-dfs-hr-age70-2013"]),
  ...addOxaliplatin({ ...II_III, ageBand: ["70-or-older"] }, "overall-survival")(["accent-oxaliplatin-os-hr-age70-2013"]),
  ...addOxaliplatin(II_III, "overall-survival")(["accent-oxaliplatin-age-interaction-os-2013"]),
  ...bind(II_III, "adverse-event", FOLFOX, [], "none")(["mosaic-grade3-neuropathy-on-treatment-2004", "mosaic-grade3-neuropathy-48m-2009"]),

  /* Fluorouracil against surgery alone, by mismatch repair. */
  ...bind({ ...II_III, mismatchRepair: ["proficient"] }, "disease-free-survival", FU, [], "observation")(["sargent-dfs-hr-pmmr"]),
  ...bind({ ...II_III, mismatchRepair: ["deficient"] }, "disease-free-survival", FU, [], "observation")(["sargent-dfs-hr-dmmr"]),
  ...bind({ ...II, mismatchRepair: ["deficient"] }, "overall-survival", FU, [], "observation")(["sargent-os-hr-dmmr-stage2-pooled"]),
  // Microsatellite instability against stability, among people given oxaliplatin: N1 and N2 cannot be written with the
  // risk-group dimension (T4 N1 is high risk), so the binding is stage III.
  ...association(III, "overall-survival", FOLFOX)(["accent-msi-vs-mss-os-ahr-n1", "accent-msi-vs-mss-os-ahr-n2"]),

  /* ATOMIC. */
  ...bind({ ...III, mismatchRepair: ["deficient"] }, "disease-free-survival", ATEZO_FOLFOX, FOLFOX, "active")(["atomic-dfs-hr-itt", "atomic-dfs-3y-itt"]),
  ...bind({ ...III, mismatchRepair: ["deficient"] }, "overall-survival", ATEZO_FOLFOX, FOLFOX, "active")(["atomic-os-hr-itt", "atomic-os-5y-itt"]),
  ...bind({ ...III, mismatchRepair: ["deficient"] }, "adverse-event", ATEZO_FOLFOX, FOLFOX, "active")(["atomic-grade3-4-adverse-events"]),

  /* QUASAR. */
  ...bind(quasar, "overall-survival", FU, [], "observation")(["quasar-death-rr-itt", "quasar-absolute-survival-gain-modelled"]),
  ...bind(quasar, "time-to-recurrence", FU, [], "observation")(["quasar-recurrence-rr-itt"]),

  /* ctDNA. */
  ...strategy(II, "recurrence-free-survival")(["dynamic-rfs-2y-itt", "dynamic-rfs-hr-itt-2022", "dynamic-rfs-5y-itt-2025", "dynamic-rfs-hr-itt-2025"]),
  ...strategy(II, "overall-survival")(["dynamic-os-5y-itt-2025", "dynamic-os-hr-itt-2025"]),
  ...strategy(II, "treatment-received")(["dynamic-chemotherapy-received-itt"]),
  ...strategy({ ...II, mismatchRepair: ["deficient"] }, "recurrence-free-survival")(["dynamic-rfs-5y-dmmr-2025"]),
  ...association(II, "recurrence-free-survival")(["dynamic-rfs-3y-by-ctdna-guided-arm", "dynamic-rfs-5y-ctdna-positive-treated-vs-negative-observed-2025", "dynamic-rfs-hr-ctdna-positive-treated-vs-negative-observed-2025"]),
  ...association(III, "recurrence-free-survival")(["dynamic-iii-rfs-3y-by-ctdna"]),
  ...strategy({ ...III, ctdna: ["not-detected"] }, "recurrence-free-survival")(["dynamic-iii-rfs-3y-ctdna-negative-deescalation"]),
  ...strategy({ ...III, ctdna: ["not-detected"] }, "treatment-received")(["dynamic-iii-oxaliplatin-use-ctdna-negative"]),
  ...strategy({ ...III, ctdna: ["not-detected"] }, "adverse-event")(["dynamic-iii-hospitalization-ctdna-negative"]),
  ...strategy({ ...III, ctdna: ["detected"] }, "recurrence-free-survival")(["dynamic-iii-rfs-2y-ctdna-positive-escalation"]),
  ...association({ ...COLON, clinicalStage: ["I", "II", "III"] }, "disease-free-survival")(["galaxy-dfs-hr-ctdna-stage1-3-colon-2024"]),
];
