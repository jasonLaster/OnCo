import type { ArgumentGraph } from "./argument";
import {
  evaluateDecision, evidenceEligibility, optionSituations, type DecisionModel, type DecisionOption, type EvaluationContext, type OptionEvaluation,
} from "./decision";
import { evaluateInteractionGates, deriveInteractionClasses } from "./interaction-gates";
import { DRUG_CLASSES, interventionDrugs, strategyAlternatives, strategyDrugs, type PriorLine } from "./intervention";
import { DIMENSION_NAMES, cancerRelation, normalizeSituation, type AtomicValues, type Dimension, type Situation } from "./situation";
import { cyp2d6Alerts, fertilityCounselling, pregnancyAlerts, type FertilityPrompt, type ReproductiveGateId } from "./reproductive-safety";

/**
 * PATIENT SAFETY: WHAT THE BOARD WAS TOLD AND WHAT IT MUST NOT IGNORE.
 *
 * A decision model decides eligibility only on the dimensions its options are written on. Everything else the patient
 * states is invisible to it. Measured on `fdd03f328`: one of 29 models reads `checkpointEligibility`, so a patient
 * stated to be ineligible for a checkpoint inhibitor was still offered nivolumab with ipilimumab in melanoma, kidney,
 * lung and bladder cancer; a patient stated unfit was still offered the docetaxel triplet in prostate cancer and the
 * isatuximab quadruplet in myeloma. Nothing said the fact had been ignored.
 *
 * This module answers two questions the evidence cannot:
 *
 *   unreadFactsFor              which facts the patient states that no option of the model is written on, so that no
 *                               supplied fact is ever silently dropped.
 *   contraindicationAlertsFor   which options give a drug that a stated fact rules out or puts on hold, by universal
 *                               safety gates (`SAFETY_GATES`), and which options rest on an assay result that cannot
 *                               carry the weight put on it (`ASSAY_GATES`).
 *
 * A gate fires only when every value the patient states on its dimension is a value it acts on: a patient whose
 * creatinine clearance is stated as "60 or higher, or 30 to 59" is not yet ruled out of cisplatin. A gate never fires on
 * an option whose own evidence is written on the dimension: that option's eligibility already decides it. When the model
 * reads the dimension in other options but not this one, the model's authors have considered it, and the gate defers to
 * them: it warns, and does not exclude.
 *
 * Severity:
 *   contraindicated   the option must not be given; the board excludes it from the ranking and from what is pending.
 *   hold              the option must not be started until the fact is reassessed (a cardiac review, a lung review, a
 *                     fitness review); the board excludes it too, and says why.
 *   warning           the option stays where the evidence puts it, with the caution attached.
 *
 * The bases are clinical definitions and class labelling, not findings of the graph; no number here is drawn from a
 * trial, and nothing here changes what the evidence says about an option (its verdict). It changes only whether the
 * board may offer it to this patient.
 *
 * Three further answers reach the engine itself (`evaluateDecision`, `compareOptions`, `validatePlan`), not only the board:
 *
 *   safetyCriteria              a contraindicated or held option on a dimension that describes whom a trial enrolled
 *                               (`ELIGIBILITY_GATE_DIMENSIONS`: checkpoint eligibility, fitness, performance status) is
 *                               ineligible, as a criterion of kind "contraindication"; and a cisplatin option is
 *                               ineligible when measured organ function meets the consensus definition of cisplatin
 *                               ineligibility, whatever nominal `platinumFitness` was stated. The reserved safety
 *                               dimensions stay board-only: the browser mirror evaluates them too, and sees no drugs.
 *   assayResolvedPatient        a stated biomarker result its own measurements contradict (MMR immunohistochemistry
 *                               against MSI) or cannot carry (a negative plasma test with tissue untested) is withdrawn,
 *                               so the options that turn on it are undetermined and name the dimension.
 *   contextSafetyFindings       patient-specific cautions from measured atoms and treatment history: ejection fraction,
 *                               active ILD, neuropathy grade, cumulative anthracycline dose, platinum-free interval,
 *                               Lu-PSMA doses given, FDG/PSMA discordance, myeloma frailty, and recurrence within 12
 *                               months of the same drug or class.
 */

// ---------------------------------------------------------------------------------------------------------------------
// Drugs
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Regimens the corpus names with one id, by their component drugs. Definitions of the acronyms, nothing more: each is
 * the component list of the corpus record of the same id (src/data/regimens.ts, src/data/spikes). 7+3 gives an
 * anthracycline that is daunorubicin or idarubicin, so both are listed, as an option allowing carboplatin lists it
 * beside cisplatin. CPX-351 is daunorubicin and cytarabine in one liposome. `patient-safety.test.ts` fails if an option
 * gives a corpus regimen or combined formulation that is not expanded here.
 */
export const REGIMEN_COMPONENTS: { readonly [regimen: string]: readonly string[] } = {
  folfirinox: ["fluorouracil", "leucovorin", "irinotecan", "oxaliplatin"],
  nalirifox: ["liposomal-irinotecan", "fluorouracil", "leucovorin", "oxaliplatin"],
  folfox: ["fluorouracil", "leucovorin", "oxaliplatin"],
  folfiri: ["fluorouracil", "leucovorin", "irinotecan"],
  folfoxiri: ["fluorouracil", "leucovorin", "oxaliplatin", "irinotecan"],
  flot: ["fluorouracil", "leucovorin", "oxaliplatin", "docetaxel"],
  capox: ["capecitabine", "oxaliplatin"],
  "gemcitabine-nab-paclitaxel": ["gemcitabine", "nab-paclitaxel"],
  "relatlimab-nivolumab": ["relatlimab", "nivolumab"],
  "cytarabine-7-3": ["cytarabine", "daunorubicin", "idarubicin"],
  "cpx-351": ["daunorubicin", "cytarabine"],
};

/**
 * An option's drugs with every regimen id expanded into its components, and the drugs of every strategy that names
 * them (intervention.ts `STRATEGY_COMPONENTS`: BrECADD, escalated BEACOPP, ABVD, cabozantinib or vandetanib); exact
 * ids, never fragments of one.
 */
export function optionDrugs(o: DecisionOption): string[] {
  return [...new Set([...interventionDrugs(o.intervention), ...strategyDrugs(o.intervention)].flatMap(d => [d, ...(REGIMEN_COMPONENTS[d] ?? [])]))];
}

/**
 * The regimens the safety gates read for an option: its own drugs (`optionDrugs`) once for each backbone its trials
 * allowed (`DecisionOption.coAdministered`), with that backbone's drugs added and regimen ids expanded; just its own
 * drugs when no backbone is declared. Only the safety gates read it: eligibility, the evidence, `rechallengeWarnings`
 * and `validatePlan` keep to `optionDrugs`, since a backbone the protocol let the investigator choose is not a drug the
 * option is known to have given.
 */
export function safetyRegimens(o: Pick<DecisionOption, "intervention" | "coAdministered">): string[][] {
  const own = optionDrugs(o as DecisionOption);
  if (!o.coAdministered?.length) return [own];
  return o.coAdministered.map(alt => [...new Set([...own, ...alt.flatMap(d => [d, ...(REGIMEN_COMPONENTS[d] ?? [])])])]);
}

/** PD-1 and PD-L1 antibodies outside `DRUG_CLASSES`: tislelizumab (anti-PD-1, Tevimbra) and sugemalimab (anti-PD-L1, Cejemly). */
const OTHER_PD1_PDL1: readonly string[] = ["dostarlimab", "cemiplimab", "tislelizumab", "sugemalimab", "retifanlimab"];

/** PD-1, PD-L1, CTLA-4 and LAG-3 antibodies. */
export const CHECKPOINT_INHIBITORS: readonly string[] = [...new Set([
  ...DRUG_CLASSES["pd1-pdl1-inhibitor"], "pembrolizumab", "nivolumab", "ipilimumab", "atezolizumab", "durvalumab", "avelumab",
  "tremelimumab", "relatlimab", ...OTHER_PD1_PDL1,
])];

export const ANTHRACYCLINES: readonly string[] = ["doxorubicin", "epirubicin", "daunorubicin", "idarubicin"];
/** HER2-directed drugs; each label asks for the ejection fraction before the first dose. Zanidatamab: Ziihera, section 5.3. */
export const HER2_DIRECTED: readonly string[] = ["trastuzumab", "pertuzumab", "trastuzumab-emtansine", "trastuzumab-deruxtecan", "zanidatamab"];
export const NEUROTOXIC: readonly string[] = [
  "oxaliplatin", "paclitaxel", "nab-paclitaxel", "docetaxel", "enfortumab-vedotin", "bortezomib", "cisplatin", "vincristine", "brentuximab-vedotin",
  "polatuzumab-vedotin",
];
export const ILD_HIGH_RISK_ADCS: readonly string[] = ["trastuzumab-deruxtecan", "datopotamab-deruxtecan"];
/** EGFR tyrosine kinase inhibitors; interstitial lung disease is a labelled toxicity of the class. */
export const EGFR_TKIS: readonly string[] = [...new Set([...DRUG_CLASSES["egfr-tki"], "lazertinib"])];
/**
 * Other drugs whose US label carries interstitial lung disease or pneumonitis as a warning: EGFR tyrosine kinase
 * inhibitors (Tagrisso 5.1), the CDK4/6 inhibitors (Verzenio, Ibrance, Kisqali: "ILD/pneumonitis"), alpelisib (Piqray:
 * "severe pneumonitis and interstitial lung disease") and gemcitabine ("pulmonary toxicity, including interstitial
 * pneumonitis", 5.4). Read from DailyMed on 2026-12-11. The deruxtecan conjugates and checkpoint inhibitors have their own.
 */
export const ILD_LABELLED: readonly string[] = [...new Set([...EGFR_TKIS, ...DRUG_CLASSES["cdk46-inhibitor"], "alpelisib", "gemcitabine"])];
export const PLATINUMS: readonly string[] = [...DRUG_CLASSES.platinum];
/** Lutetium-177 vipivotide tetraxetan (Lu-PSMA-617), under the ids the corpus gives it. */
export const LU_PSMA: readonly string[] = ["pluvicto", "lutetium-177-vipivotide-tetraxetan"];

/** Cytotoxic chemotherapy among the corpus drugs, for the fitness gates. */
export const CYTOTOXIC: readonly string[] = [
  "docetaxel", "paclitaxel", "nab-paclitaxel", "cabazitaxel", "cisplatin", "carboplatin", "oxaliplatin", "capecitabine", "fluorouracil",
  "gemcitabine", "irinotecan", "liposomal-irinotecan", "pemetrexed", "cyclophosphamide", "doxorubicin", "epirubicin", "vincristine",
  "etoposide", "cytarabine", "temozolomide", "lomustine", "daunorubicin", "idarubicin",
];

/**
 * Fluoropyrimidines: fluorouracil and its oral prodrugs, which DPD inactivates. Not trifluridine with tipiracil: the
 * Lonsurf label says trifluridine "is mainly eliminated by metabolism via thymidine phosphorylase", and says nothing of
 * DPD (DailyMed, read 2026-12-11), so a DPD-deficient patient is not thereby barred from it.
 */
export const FLUOROPYRIMIDINES: readonly string[] = ["fluorouracil", "capecitabine", "tegafur", "tegafur-uracil", "s-1"];
/** Drugs whose active metabolite (SN-38) UGT1A1 clears: irinotecan and the conjugate that carries it. */
export const SN38_DRUGS: readonly string[] = ["irinotecan", "liposomal-irinotecan", "sacituzumab-govitecan"];
/** Antibodies and other drugs that block VEGF signalling, with a labelled bleeding risk. */
export const ANTI_VEGF: readonly string[] = ["bevacizumab", "bevacizumab-glioma", "ramucirumab", "aflibercept"];
/**
 * The interaction classes, derived from the corpus interaction table (src/data/interactions.ts, each agent citing its US
 * prescribing information on DailyMed, CYP classes from the FDA interaction tables and QT risk from CredibleMeds where
 * the label is silent) by `deriveInteractionClasses` (interaction-gates.ts). A drug added to that table with the
 * property is gated here with no second list to keep in step.
 */
const INTERACTION_CLASSES = deriveInteractionClasses();
/**
 * Drugs this engine gated before the interaction table held them, kept so that no gate narrows: arsenic trioxide
 * (Trisenox, boxed warning for QT prolongation) and mobocertinib (Exkivity, boxed warning for QTc prolongation) for QT,
 * and futibatinib (Lytgobi, which avoids strong CYP3A inhibitors and inducers) for CYP3A4. No decision model gives one.
 */
const QT_OUTSIDE_TABLE: readonly string[] = ["arsenic-trioxide", "mobocertinib"];
const CYP3A4_OUTSIDE_TABLE: readonly string[] = ["futibatinib"];

/** Drugs whose label sets a baseline QTc below which treatment is not started. */
export const QT_START_THRESHOLD: readonly string[] = ["ribociclib", "vandetanib"];
/** Every drug the interaction table flags as QT-prolonging (label warning, or CredibleMeds known or possible risk). */
export const QT_PROLONGING: readonly string[] = [...new Set([...INTERACTION_CLASSES.qt, ...QT_START_THRESHOLD, ...QT_OUTSIDE_TABLE])].sort();
/** The other QT-prolonging drugs, whose effect is monitored rather than a bar to starting. */
export const QT_MONITORED: readonly string[] = QT_PROLONGING.filter(d => !QT_START_THRESHOLD.includes(d));
/** Anti-CD20 antibodies, which carry a boxed warning for hepatitis B reactivation. */
export const ANTI_CD20: readonly string[] = ["rituximab", "obinutuzumab", "ofatumumab"];
/** CAR T-cell products, each of whose US labels warns of hepatitis B reactivation and asks for HBV screening before cell collection. */
export const CAR_T: readonly string[] = [
  "axicabtagene-ciloleucel", "lisocabtagene-maraleucel", "brexucabtagene-autoleucel", "tisagenlecleucel", "ciltacabtagene-autoleucel", "idecabtagene-vicleucel",
];
/** CD20 by CD3 bispecific antibodies. Their US labels name no hepatitis B warning (DailyMed, read 2026-12-12). */
export const CD20_BISPECIFICS: readonly string[] = ["epcoritamab", "glofitamab", "mosunetuzumab"];
export const BTK_INHIBITORS: readonly string[] = ["ibrutinib", "acalabrutinib", "zanubrutinib", "pirtobrutinib"];
export const ANTI_CD38: readonly string[] = ["daratumumab", "isatuximab"];
/**
 * Drugs whose current US label names hepatitis B reactivation, other than the anti-CD20 antibodies. Read on DailyMed on
 * 2026-12-12: the six CAR T-cell labels (Yescarta, Breyanzi, Tecartus, Kymriah, Carvykti, Abecma: "Hepatitis B virus
 * (HBV) reactivation, in some cases resulting in fulminant hepatitis, hepatic failure, and death"); Calquence (5.1,
 * opportunistic infections "have included ... hepatitis B virus reactivation"); Brukinsa (5.2, "Infections due to
 * hepatitis B virus (HBV) reactivation have occurred"); Imbruvica (6.2, postmarketing "hepatitis B reactivation"); and
 * Darzalex (adverse reactions: "Hepatitis B virus reactivation has been reported in less than 1% of patients
 * (including fatal cases)"). Jaypirca, Sarclisa, Epkinly, Columvi, Lunsumio and Vidaza name none.
 */
export const HBV_LABELLED: readonly string[] = [...CAR_T, "ibrutinib", "acalabrutinib", "zanubrutinib", "daratumumab"];
/**
 * Hormonal treatment, which the ASCO provisional clinical opinion on hepatitis B (Hwang and colleagues, J Clin Oncol
 * 2020) says "should not pose a substantial risk of HBV reactivation" on its own: endocrine therapy, androgen receptor
 * pathway inhibitors, GnRH agonists and antagonists, somatostatin analogues, and recombinant thyrotropin.
 */
export const HORMONAL: readonly string[] = [
  ...DRUG_CLASSES["endocrine-therapy"], "elacestrant", "abiraterone", "enzalutamide", "apalutamide", "darolutamide",
  "goserelin", "leuprolide", "degarelix", "relugolix", "triptorelin", "octreotide", "lanreotide", "octreotide-lanreotide", "thyrotropin-alfa",
];
/**
 * Drugs a strong CYP3A4 inhibitor or inducer acts on, from the interaction table: every CYP3A4 substrate, and a drug
 * whose label gives guidance for that perpetrator alone (vandetanib and fruquintinib have inducer guidance only).
 */
export const CYP3A4_INHIBITOR_TARGETS: readonly string[] = [...new Set([...INTERACTION_CLASSES.cyp3a4InhibitorTargets, ...CYP3A4_OUTSIDE_TABLE])].sort();
export const CYP3A4_INDUCER_TARGETS: readonly string[] = [...new Set([...INTERACTION_CLASSES.cyp3a4InducerTargets, ...CYP3A4_OUTSIDE_TABLE])].sort();
/** The CYP3A4 substrates of the interaction table. A drug not here is not thereby free of interactions. */
export const CYP3A4_SUBSTRATES: readonly string[] = [...new Set([...INTERACTION_CLASSES.cyp3a4Substrates, ...CYP3A4_OUTSIDE_TABLE])].sort();

/**
 * The label guidance the interaction table gives for each drug an interaction gate acts on, with its source, for the
 * alert's note. Venetoclax is left to the gate's own disease-specific note.
 */
function interactionNote(drugs: readonly string[], patient: Parameters<typeof evaluateInteractionGates>[1], gate: "qt-prolongation" | "drug-interaction-cyp3a4"): string | undefined {
  const found = evaluateInteractionGates(drugs.filter(d => d !== "venetoclax"), patient).filter(f => f.gate === gate);
  return found.length ? `label guidance: ${found.map(f => `${f.drug}: ${f.detail} (${f.source})`).join("; ")}` : undefined;
}

/** Drugs that modulate another rather than treat the cancer; not counted as an agent of a regimen. */
const MODULATORS = ["leucovorin"];

/**
 * An intensive regimen, for a patient stated unfit: two or more cytotoxic drugs (FOLFIRINOX, a platinum doublet), a
 * cytotoxic drug with another anticancer drug (the docetaxel triplet, chemo-immunotherapy), or four or more agents (a
 * myeloma quadruplet). Androgen deprivation is not written as a drug in the corpus, so the docetaxel triplet counts as
 * docetaxel with darolutamide.
 */
export function isIntensiveRegimen(drugs: readonly string[]): boolean {
  const regimenIds = new Set(Object.keys(REGIMEN_COMPONENTS));
  const agents = drugs.filter(d => !MODULATORS.includes(d) && !regimenIds.has(d));
  const cyto = agents.filter(d => CYTOTOXIC.includes(d)).length;
  return cyto >= 2 || (cyto >= 1 && agents.length >= 2) || agents.length >= 4;
}

// ---------------------------------------------------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------------------------------------------------

export type SafetySeverity = "contraindicated" | "hold" | "warning";

export type SafetyGateId =
  | "checkpoint-ineligible" | "cisplatin-renal" | "cardiac-lvef" | "neuropathy" | "ild-deruxtecan" | "ild-checkpoint"
  | "fitness-not-fit" | "fitness-less-fit" | "performance-status-3-4" | "performance-status-2"
  | "plasma-ctdna-negative" | "pdl1-assay"
  // Universal clinical safety gates (Wave 11A).
  | "hepatic-function" | "varices-bleeding" | "dpyd-deficiency" | "ugt1a1-homozygous" | "qt-prolongation" | "hbv-reactivation"
  | "transplant-autoimmune" | "drug-interaction-cyp3a4"
  // A treatment given before a planned resection, for a patient stated unresectable (Wave 13A).
  | "preoperative-unresectable"
  // Labelled pneumonitis beyond the conjugates and checkpoint inhibitors, and capecitabine in renal impairment (Wave 14A).
  | "ild-labelled" | "capecitabine-renal"
  // Pemetrexed below its renal floor, and the reproductive and CYP2D6 gates of reproductive-safety.ts (Wave 16A).
  | "pemetrexed-renal" | ReproductiveGateId;

/** Gates on measured atoms and treatment history (`EvaluationContext`), and the one caution on myeloma frailty. */
export type ContextGateId =
  | "cisplatin-measured" | "cardiac-lvef-measured" | "ild-measured" | "neuropathy-measured" | "anthracycline-cumulative"
  | "platinum-free-interval" | "lu-psma-doses" | "fdg-psma-discordance" | "frailty-intensive" | "early-retreatment";

export type SafetyAlert = {
  option: string;
  gate: SafetyGateId;
  kind: "contraindication" | "unverified-fitness" | "assay-sensitivity";
  severity: SafetySeverity;
  /** The patient fact that set the gate off. */
  dimension: Dimension;
  values: readonly string[];
  /** The option's drugs that trip the gate; empty for an assay gate. */
  drugs: string[];
  /** The model reads the dimension in other options, so the gate warns instead of excluding. */
  deferredToModel: boolean;
  detail: string;
  basis: string;
};

export type ContraindicatedOption = {
  option: string;
  /** The stronger of its alerts: contraindicated over hold. */
  severity: "contraindicated" | "hold";
  dimensions: Dimension[];
  reasons: SafetyAlert[];
};

export type UnreadFact = {
  dimension: Dimension;
  values: readonly string[];
  /** A safety gate reads the dimension, so the fact was checked against the options' drugs though the evidence was not. */
  screened: boolean;
  note: string;
};

// ---------------------------------------------------------------------------------------------------------------------
// Gates
// ---------------------------------------------------------------------------------------------------------------------

type DrugGate = {
  id: SafetyGateId;
  kind: "contraindication" | "unverified-fitness";
  dimension: Dimension;
  /** The patient's stated values must all be among these. */
  when: readonly string[];
  /** The drugs of an option the gate acts on, and how severely; undefined when the option is untouched. */
  match: (drugs: readonly string[], setting?: GateSetting) => { drugs: string[]; severity: SafetySeverity; note?: string } | undefined;
  basis: string;
};

/**
 * What a gate may know besides the drugs: the patient's cancer (or the model's), the corpus hierarchy, and the values
 * stated on the gate's dimension (each among its `when`). Without it, a gate assumes no cancer and the gravest value.
 */
type GateSetting = {
  cancer: string; parents?: ReadonlyMap<string, string>; values?: readonly string[];
  /** Groups of drugs of which the option gives one (intervention.ts `strategyAlternatives`): cabozantinib or vandetanib. */
  alternatives?: readonly (readonly string[])[];
};

/** Of `found`, the drugs the option may replace with another of its alternatives outside `barred`, and that alternative. */
function replaceable(found: readonly string[], barred: readonly string[], setting?: GateSetting): { drug: string; by: string[] }[] {
  return found.flatMap(drug => {
    const group = setting?.alternatives?.find(g => g.includes(drug));
    const by = group?.filter(d => !barred.includes(d)) ?? [];
    return by.length ? [{ drug, by }] : [];
  });
}
/** The cancer is the one named or a subtype of it. */
const within = (s: GateSetting | undefined, cancer: string) => s !== undefined && ["match", "broader"].includes(cancerRelation(s.cancer, cancer, s.parents));

const among = (list: readonly string[]) => (drugs: readonly string[]) => drugs.filter(d => list.includes(d));
const hit = (list: readonly string[], severity: SafetySeverity) => (drugs: readonly string[]) => {
  const found = among(list)(drugs);
  return found.length ? { drugs: found, severity } : undefined;
};
/** Every anticancer drug of the option; a fitness concern bears on any systemic treatment. */
const systemic = (drugs: readonly string[]) => drugs.filter(d => !MODULATORS.includes(d) && !(d in REGIMEN_COMPONENTS));

const severeFitness = (drugs: readonly string[]) => {
  const all = systemic(drugs);
  if (!all.length) return undefined;
  return isIntensiveRegimen(drugs)
    ? { drugs: all, severity: "hold" as const, note: "an intensive multi-agent regimen" }
    : { drugs: all, severity: "warning" as const };
};
const reducedFitness = (drugs: readonly string[]) => {
  const all = systemic(drugs);
  return all.some(d => CYTOTOXIC.includes(d)) || isIntensiveRegimen(drugs) ? { drugs: all, severity: "warning" as const } : undefined;
};

const ILD_LABELLED_BASIS = "Interstitial lung disease or pneumonitis is a labelled warning of EGFR tyrosine kinase inhibitors, the CDK4/6 inhibitors, alpelisib and gemcitabine, sometimes fatal. A history of ILD or pneumonitis needs a pulmonary review and a plan for monitoring before one is started.";

/**
 * A gate of reproductive-safety.ts, as a drug gate: the finding that module gives for these drugs and the stated values,
 * with its own severity and detail. One module decides; this one only carries the finding to the board.
 */
const reproductive = (gate: ReproductiveGateId) => (drugs: readonly string[], setting?: GateSetting) => {
  const found = gate === "cyp2d6-tamoxifen"
    ? cyp2d6Alerts(drugs, { cyp2d6Comedication: [...(setting?.values ?? ["strong-inhibitor"])] } as Situation)
    : pregnancyAlerts(drugs, { pregnancyStatus: [...(setting?.values ?? ["pregnant"])] } as Situation);
  const a = found.find(x => x.gate === gate);
  return a ? { drugs: a.drugs, severity: a.severity, note: a.detail } : undefined;
};
/** The basis reproductive-safety.ts gives for a gate, with the sources it cites for a drug that trips it. */
function reproductiveBasis(gate: ReproductiveGateId, drug: string): string {
  const a = (gate === "cyp2d6-tamoxifen" ? cyp2d6Alerts([drug], { cyp2d6Comedication: ["strong-inhibitor"] }) : pregnancyAlerts([drug], { pregnancyStatus: ["pregnant"] }))
    .find(x => x.gate === gate)!;
  return gate === "cyp2d6-tamoxifen"
    ? `${a.basis} Sources: ${a.sources.map(x => x.label).join("; ")}.`
    : `${a.basis} Each drug's US label was read on DailyMed (reproductive-safety.ts names the label read for each).`;
}

const PEMETREXED_BASIS = "The US pemetrexed label says: \"Do not administer Pemetrexed Injection if the creatinine clearance is less than 45 mL/min\" (Cockcroft-Gault), and withholds it until clearance is 45 mL/min or more (DailyMed, setid 7ac04ab7-7f8c-46ce-ab56-a7a08cd02ab3, read 2026-12-12). The interaction table (src/data/interactions.ts) records the same floor: \"Not recommended for CrCl below 45.\"";

const FITNESS_BASIS = "The trials behind these options enrolled people with good performance status; the model does not say whether this option's evidence covers a patient this unwell, and an intensive multi-agent regimen should not be started before a fitness review.";

export const SAFETY_GATES: readonly DrugGate[] = [
  {
    id: "checkpoint-ineligible", kind: "contraindication", dimension: "checkpointEligibility", when: ["ineligible"],
    match: hit(CHECKPOINT_INHIBITORS, "contraindicated"),
    basis: "The patient is stated to be ineligible for a checkpoint inhibitor (for example active autoimmune disease, an organ transplant, or a prior severe immune-related toxicity). An option that gives a PD-1, PD-L1, CTLA-4 or LAG-3 antibody cannot be offered.",
  },
  {
    id: "cisplatin-renal", kind: "contraindication", dimension: "renalFunction", when: ["crcl-30-to-59", "crcl-under-30"],
    match: drugs => {
      if (!drugs.includes("cisplatin")) return undefined;
      return drugs.includes("carboplatin")
        ? { drugs: ["cisplatin"], severity: "warning", note: "the option allows carboplatin in place of cisplatin, and only carboplatin can be given" }
        : { drugs: ["cisplatin"], severity: "contraindicated" };
    },
    basis: "Creatinine clearance below 60 mL/min is the renal criterion of the consensus definition of cisplatin ineligibility (Galsky and colleagues); cisplatin is renally cleared and nephrotoxic.",
  },
  {
    id: "capecitabine-renal", kind: "contraindication", dimension: "renalFunction", when: ["crcl-30-to-59", "crcl-under-30"],
    match: (drugs, setting) => {
      if (!drugs.includes("capecitabine")) return undefined;
      const severe = !setting?.values || setting.values.every(v => v === "crcl-under-30");
      if (!severe) return { drugs: ["capecitabine"], severity: "warning", note: "the labels reduce the starting dose at a clearance of 30 to 50 mL/min" };
      return drugs.includes("fluorouracil")
        ? { drugs: ["capecitabine"], severity: "warning", note: "the option allows infusional fluorouracil in place of capecitabine, and only that can be given" }
        : { drugs: ["capecitabine"], severity: "hold", note: "below 30 mL/min the EU summary contraindicates it and the US label gives no dose" };
    },
    basis: "Below a creatinine clearance of 30 mL/min the European summary of product characteristics for capecitabine (Xeloda, section 4.3) contraindicates it, and the US label (section 8.6) establishes no dose and allows it only where no alternative exists, at a reduced starting dose with close monitoring; it is not started there before an oncology and renal review. From 30 to 50 mL/min the US label reduces the dose by 25% (section 2.7) and the EU summary reduces a 1,250 mg/m² starting dose to 75% (section 4.2); the clearance is measured, and the dose set from it, before starting.",
  },
  {
    id: "pemetrexed-renal", kind: "contraindication", dimension: "renalFunction", when: ["crcl-30-to-59", "crcl-under-30"],
    match: (drugs, setting) => {
      if (!drugs.includes("pemetrexed")) return undefined;
      const severe = !setting?.values || setting.values.every(v => v === "crcl-under-30");
      return severe
        ? { drugs: ["pemetrexed"], severity: "hold", note: "a clearance below 30 mL/min is under the label's floor of 45 mL/min: not given until it is 45 or more" }
        : { drugs: ["pemetrexed"], severity: "warning", note: "the band of 30 to 59 mL/min straddles the label's floor of 45 mL/min: measure the clearance before the first dose" };
    },
    basis: PEMETREXED_BASIS,
  },
  {
    id: "cardiac-lvef", kind: "contraindication", dimension: "cardiacFunction", when: ["lvef-reduced"],
    match: hit([...ANTHRACYCLINES, ...HER2_DIRECTED], "hold"),
    basis: "Anthracyclines and HER2-directed drugs can reduce the left ventricular ejection fraction. With the fraction already reduced, they are not started without a cardiac review.",
  },
  {
    id: "neuropathy", kind: "contraindication", dimension: "baselineNeuropathy", when: ["grade-2-or-higher"],
    match: hit(NEUROTOXIC, "warning"),
    basis: "Platinum drugs, taxanes, vinca alkaloids, bortezomib and enfortumab vedotin cause or worsen peripheral neuropathy; with grade 2 or worse neuropathy before treatment, the drug, dose or schedule needs review.",
  },
  {
    id: "ild-deruxtecan", kind: "contraindication", dimension: "priorIld", when: ["history-of-ild"],
    match: hit(ILD_HIGH_RISK_ADCS, "hold"),
    basis: "Interstitial lung disease is a labelled, sometimes fatal toxicity of deruxtecan conjugates, and their registration trials excluded people with a history of non-infectious ILD or pneumonitis that needed steroids; the evidence does not cover this patient.",
  },
  {
    id: "ild-checkpoint", kind: "contraindication", dimension: "priorIld", when: ["history-of-ild"],
    match: hit(CHECKPOINT_INHIBITORS, "warning"),
    basis: "Pneumonitis is a recognised immune-related toxicity of checkpoint inhibitors; a history of ILD or pneumonitis needs review before one is given.",
  },
  {
    id: "ild-labelled", kind: "contraindication", dimension: "priorIld", when: ["history-of-ild"],
    match: hit(ILD_LABELLED, "warning"),
    basis: ILD_LABELLED_BASIS,
  },
  // Universal clinical safety gates (Wave 11A). Each acts only on a value the patient states, and on named drugs.
  {
    id: "hepatic-function", kind: "unverified-fitness", dimension: "hepaticFunction", when: ["severely-impaired"], match: severeFitness,
    basis: "The trials behind these options enrolled people with adequate liver function. With severe hepatic impairment (Child-Pugh C, or bilirubin well above the upper limit of normal) the evidence does not cover this patient, many anticancer drugs are cleared by the liver, and an intensive regimen is not started before a hepatology and dosing review.",
  },
  {
    id: "hepatic-function", kind: "unverified-fitness", dimension: "hepaticFunction", when: ["moderately-impaired", "severely-impaired"], match: reducedFitness,
    basis: "The trials behind these options enrolled people with adequate liver function. With hepatic impairment the evidence may not cover this patient, and the labels of many cytotoxic and targeted drugs reduce or withhold the dose; dosing needs review before starting.",
  },
  {
    id: "varices-bleeding", kind: "contraindication", dimension: "varicesBleedingRisk", when: ["unscreened", "untreated-high-risk-or-recent-bleed"],
    match: hit(ANTI_VEGF, "hold"),
    basis: "Bleeding, including variceal bleeding, is a labelled risk of drugs that block VEGF. IMbrave150, the trial behind atezolizumab with bevacizumab in liver cancer, required an upper endoscopy and treatment of varices at bleeding risk before enrolment. Varices not yet assessed, or at high risk and untreated, are assessed and managed before such a drug is started.",
  },
  {
    id: "dpyd-deficiency", kind: "contraindication", dimension: "dpydStatus", when: ["poor-metaboliser"],
    match: hit(FLUOROPYRIMIDINES, "contraindicated"),
    basis: "Dihydropyrimidine dehydrogenase (DPD) inactivates fluorouracil and capecitabine. With complete DPD deficiency the drugs accumulate and can cause severe or fatal toxicity, and the European Medicines Agency contraindicates them.",
  },
  {
    id: "dpyd-deficiency", kind: "contraindication", dimension: "dpydStatus", when: ["intermediate-metaboliser"],
    match: hit(FLUOROPYRIMIDINES, "warning"),
    basis: "Dihydropyrimidine dehydrogenase (DPD) inactivates fluorouracil and capecitabine. With partial DPD deficiency, pharmacogenetic guidelines (CPIC) and the European Medicines Agency advise a reduced starting dose, increased if tolerated; the trials' doses assume normal DPD activity.",
  },
  {
    id: "ugt1a1-homozygous", kind: "contraindication", dimension: "ugt1a1Genotype", when: ["homozygous-28"],
    match: hit(SN38_DRUGS, "warning"),
    basis: "UGT1A1 clears SN-38, the active metabolite of irinotecan and the payload of sacituzumab govitecan. People homozygous for UGT1A1*28 have more severe neutropenia and diarrhoea; the irinotecan label advises a reduced starting dose and the sacituzumab govitecan label close monitoring.",
  },
  {
    id: "qt-prolongation", kind: "contraindication", dimension: "baselineQtc", when: ["qtc-over-480"],
    match: (drugs, setting) => {
      const found = among(QT_START_THRESHOLD)(drugs);
      if (!found.length) return undefined;
      const note = interactionNote(found, { baselineQtc: ["qtc-over-480"] }, "qt-prolongation");
      // An option that lets the physician give another drug in its place (cabozantinib or vandetanib) is not held.
      const swap = replaceable(found, QT_START_THRESHOLD, setting);
      return swap.length === found.length
        ? { drugs: found, severity: "warning", note: [`the option allows ${swap.map(s => `${s.by.join(" or ")} in place of ${s.drug}`).join(", ")}, and only that can be started`, note].filter(Boolean).join("; ") }
        : { drugs: found, severity: "hold", note };
    },
    basis: "Ribociclib and vandetanib prolong the QT interval, and their US labels start treatment only when the baseline corrected QT (QTcF) is below 450 ms (Kisqali: \"Initiate treatment with KISQALI only in patients with QTcF values less than 450 ms\"; Caprelsa: \"Do not start CAPRELSA treatment in patients whose QTcF interval is greater than 450 ms\"; DailyMed, read 2026-12-12), so a QTc above 480 ms bars starting either. Electrolytes and other QT-prolonging medicines are reviewed and the ECG repeated before either is considered.",
  },
  {
    id: "qt-prolongation", kind: "contraindication", dimension: "baselineQtc", when: ["qtc-over-480"],
    match: drugs => {
      const found = among(QT_MONITORED)(drugs);
      return found.length ? { drugs: found, severity: "warning", note: interactionNote(found, { baselineQtc: ["qtc-over-480"] }, "qt-prolongation") } : undefined;
    },
    basis: "These drugs prolong the QT interval: a warning on their US label, or a known or possible risk on the CredibleMeds list (the interaction table, src/data/interactions.ts). With a corrected QT already above 480 ms, electrolytes, other QT-prolonging medicines and ECG monitoring need review before starting.",
  },
  {
    id: "hbv-reactivation", kind: "contraindication", dimension: "hbvStatus", when: ["hbsag-positive", "resolved-anti-hbc-positive"],
    match: hit(ANTI_CD20, "hold"),
    basis: "Anti-CD20 antibodies carry a boxed warning for hepatitis B reactivation, which can cause fulminant hepatitis, in people with current or resolved infection. Antiviral prophylaxis is started before the antibody, and the liver monitored; without it, the antibody is not started.",
  },
  {
    id: "hbv-reactivation", kind: "contraindication", dimension: "hbvStatus", when: ["hbsag-positive", "resolved-anti-hbc-positive"],
    match: hit(HBV_LABELLED, "warning"),
    basis: "The US labels of the CAR T-cell products, acalabrutinib, zanubrutinib, ibrutinib and daratumumab name hepatitis B reactivation, which can cause fulminant hepatitis, hepatic failure and death; the CAR T-cell labels ask for HBV screening before cells are collected. With current or past infection (surface antigen, or core antibody alone), a clinician experienced in hepatitis B plans antiviral prophylaxis or monitoring of HBV DNA and liver tests before treatment starts.",
  },
  {
    id: "hbv-reactivation", kind: "contraindication", dimension: "hbvStatus", when: ["hbsag-positive"],
    match: drugs => {
      const found = systemic(drugs).filter(d => !HORMONAL.includes(d));
      return found.length ? { drugs: found, severity: "warning" } : undefined;
    },
    basis: "With chronic hepatitis B (surface antigen positive), the ASCO provisional clinical opinion (Hwang and colleagues, J Clin Oncol 2020) advises antiviral prophylaxis for anyone receiving any systemic anticancer therapy other than hormonal therapy alone, through treatment and for at least 12 months after it, with care coordinated with a clinician experienced in hepatitis B.",
  },
  {
    id: "hbv-reactivation", kind: "contraindication", dimension: "hbvStatus", when: ["resolved-anti-hbc-positive"],
    match: drugs => {
      const found = systemic(drugs).filter(d => !HORMONAL.includes(d));
      return found.length ? { drugs: found, severity: "warning" } : undefined;
    },
    basis: "With past hepatitis B (surface antigen negative, core antibody positive), the ASCO provisional clinical opinion (Hwang and colleagues, J Clin Oncol 2020) advises monitoring the surface antigen and alanine aminotransferase during systemic anticancer therapy not clearly associated with a high risk of reactivation, and starting antiviral therapy if HBV reactivates; anti-CD20 antibodies and stem-cell transplantation instead call for prophylaxis.",
  },
  {
    id: "transplant-autoimmune", kind: "contraindication", dimension: "immuneHistory", when: ["solid-organ-transplant", "active-autoimmune-disease"],
    match: hit(CHECKPOINT_INHIBITORS, "hold"),
    basis: "Checkpoint inhibitors can provoke rejection of a transplanted organ and flares of autoimmune disease, and their registration trials excluded people with a solid-organ transplant or active autoimmune disease needing systemic treatment. The evidence does not cover this patient; a checkpoint inhibitor is not started without a transplant or specialist review.",
  },
  {
    id: "drug-interaction-cyp3a4", kind: "contraindication", dimension: "cyp3a4Comedication", when: ["strong-inducer"],
    match: drugs => {
      const found = drugs.filter(d => CYP3A4_INDUCER_TARGETS.includes(d));
      if (!found.length) return undefined;
      const guidance = interactionNote(found, { cyp3a4Comedication: ["strong-inducer"] }, "drug-interaction-cyp3a4");
      return found.includes("lorlatinib")
        ? { drugs: found, severity: "contraindicated", note: ["the lorlatinib label contraindicates a strong CYP3A inducer, for liver toxicity", guidance].filter(Boolean).join("; ") }
        : { drugs: found, severity: "warning", note: guidance };
    },
    basis: "A strong CYP3A4 inducer lowers the exposure of drugs cleared by CYP3A4 (the substrates and inducer guidance of the interaction table, src/data/interactions.ts), so the dose the trials tested may not reach the effect they measured. Their labels avoid the combination or adjust the dose; a pharmacist reviews the medicines before starting.",
  },
  {
    id: "drug-interaction-cyp3a4", kind: "contraindication", dimension: "cyp3a4Comedication", when: ["strong-inhibitor"],
    match: (drugs, setting) => {
      const found = drugs.filter(d => CYP3A4_INHIBITOR_TARGETS.includes(d));
      if (!found.length) return undefined;
      const guidance = interactionNote(found, { cyp3a4Comedication: ["strong-inhibitor"], cancer: setting?.cancer }, "drug-interaction-cyp3a4");
      if (!found.includes("venetoclax")) return { drugs: found, severity: "warning", note: guidance };
      if (within(setting, "aml")) {
        return { drugs: found, severity: "warning", note: "in AML the venetoclax label does not bar a strong CYP3A inhibitor such as an azole antifungal: it gives a reduced ramp-up and dose (10, 20 and 50 mg, then 70 mg with posaconazole or 100 mg with another strong inhibitor), and the full dose 2 to 3 days after the inhibitor stops" };
      }
      return within(setting, "cll")
        ? { drugs: found, severity: "hold", note: "the venetoclax label contraindicates a strong CYP3A inhibitor at initiation and during the dose ramp-up in CLL/SLL, for tumour lysis syndrome" }
        : { drugs: found, severity: "hold", note: "the venetoclax label contraindicates a strong CYP3A inhibitor at initiation and during ramp-up in CLL/SLL and gives a reduced ramp-up for AML; for this cancer it gives neither, so the interaction is reviewed before starting" };
    },
    basis: "A strong CYP3A4 inhibitor raises the exposure of drugs cleared by CYP3A4 (the substrates and inhibitor guidance of the interaction table, src/data/interactions.ts), and with it their toxicity. Their labels avoid the combination or reduce the dose; a pharmacist reviews the medicines before starting. For venetoclax the US label (Venclexta, sections 2.6, 4 and 7.1) contraindicates a strong CYP3A inhibitor at initiation and during ramp-up in CLL/SLL, for tumour lysis syndrome, and in AML reduces the dose instead.",
  },
  // Pregnancy and tamoxifen with a CYP2D6 inhibitor (reproductive-safety.ts, Wave 15B; wired to the board in Wave 16A).
  {
    id: "pregnancy-contraindicated", kind: "contraindication", dimension: "pregnancyStatus", when: ["pregnant"],
    match: reproductive("pregnancy-contraindicated"), basis: reproductiveBasis("pregnancy-contraindicated", "lenalidomide"),
  },
  {
    id: "pregnancy-fetal-harm", kind: "contraindication", dimension: "pregnancyStatus", when: ["pregnant"],
    match: reproductive("pregnancy-fetal-harm"), basis: reproductiveBasis("pregnancy-fetal-harm", "tamoxifen"),
  },
  {
    id: "cyp2d6-tamoxifen", kind: "contraindication", dimension: "cyp2d6Comedication", when: ["strong-inhibitor", "moderate-inhibitor"],
    match: reproductive("cyp2d6-tamoxifen"), basis: reproductiveBasis("cyp2d6-tamoxifen", "tamoxifen"),
  },
  { id: "fitness-not-fit", kind: "unverified-fitness", dimension: "treatmentFitness", when: ["not-fit"], match: severeFitness, basis: FITNESS_BASIS },
  { id: "fitness-less-fit", kind: "unverified-fitness", dimension: "treatmentFitness", when: ["less-fit", "not-fit"], match: reducedFitness, basis: FITNESS_BASIS },
  { id: "performance-status-3-4", kind: "unverified-fitness", dimension: "performanceStatus", when: ["3-4"], match: severeFitness, basis: FITNESS_BASIS },
  { id: "performance-status-2", kind: "unverified-fitness", dimension: "performanceStatus", when: ["2", "3-4"], match: reducedFitness, basis: FITNESS_BASIS },
];

/**
 * Driver dimensions a negative result is written on, and the value that says negative. A negative plasma result with
 * no tissue test cannot carry it, whether stated as `specimenSource` or measured as the `plasmaDriver` atom.
 */
export const DRIVER_NEGATIVE_VALUES: { readonly [D in Dimension]?: string } = {
  driverAlteration: "no-egfr-alk",
  brafV600: "wild-type",
  esr1Mutation: "wild-type",
  pi3kAktPten: "unaltered",
  hrrAlteration: "none-detected",
  tumourBrca: "wild-type",
};

/**
 * Every biomarker dimension a stated negative plasma ctDNA result (`specimenSource`) cannot carry: the drivers, and
 * colorectal RAS and BRAF, mismatch repair (microsatellite status read from plasma) and FLT3 in AML. A tumour that
 * sheds little DNA reads wild-type or stable whatever it carries. The `plasmaDriver` atom stays on the drivers alone.
 */
export const ASSAY_NEGATIVE_VALUES: { readonly [D in Dimension]?: string } = {
  ...DRIVER_NEGATIVE_VALUES,
  rasStatus: "wild-type",
  brafStatus: "wild-type",
  mismatchRepair: "proficient",
  flt3Status: "wild-type",
};

/** Where the confirming test is done, when it is not the tumour tissue: FLT3 is tested on the leukaemic cells. */
const REFLEX_SPECIMEN: { readonly [D in Dimension]?: string } = {
  flt3Status: "in AML the confirming test is on the leukaemic cells of the bone marrow or blood, not on cell-free DNA",
};

export const PDL1_DIMENSIONS: readonly Dimension[] = ["pdl1TumourCells", "pdl1Cps", "javelinPdL1"];

const PLASMA_BASIS = "A negative plasma ctDNA result does not exclude an actionable alteration: a tumour that sheds little DNA reads negative whatever it carries. A targeted treatment is not ruled out on it without a tissue test.";
const PDL1_BASIS = "The PD-L1 assays (22C3, 28-8, SP142, SP263) and their scoring are not interchangeable at every cut-point, and this graph does not record which assay each trial validated. A result is read against a trial's cut-point only when it comes from that trial's assay or one shown concordant at it.";

/** Every dimension a safety gate reads. */
export const SAFETY_DIMENSIONS: readonly Dimension[] = [...new Set<Dimension>([...SAFETY_GATES.map(g => g.dimension), "specimenSource", "pdl1Assay", "resectability"])];

/** Resectability values that rule out an operation: locally advanced here means unresectable (situation.ts). */
const UNRESECTABLE: readonly string[] = ["locally-advanced", "metastatic"];

const PREOPERATIVE_BASIS = "Treatment given before surgery presupposes an operation. The trials behind an option written only for the preoperative (neoadjuvant) phase enrolled people whose disease was judged resectable, so their evidence does not cover a patient whose disease is stated locally advanced and unresectable, or metastatic. Whether disease is resectable is a judgement for the surgical team; this gate acts only on what was stated.";

// ---------------------------------------------------------------------------------------------------------------------
// What a model reads
// ---------------------------------------------------------------------------------------------------------------------

/** The dimensions an option's branches restrict, once declared implications are applied. */
export function optionReads(o: DecisionOption, cancerParents?: ReadonlyMap<string, string>): Set<Dimension> {
  const out = new Set<Dimension>();
  for (const b of optionSituations(o)) {
    const n = normalizeSituation(b, cancerParents);
    for (const d of DIMENSION_NAMES) if (n[d]) out.add(d);
  }
  return out;
}

/** The dimensions a model reads: its own situation and every option's branches, with implications applied. */
export function readDimensions(model: DecisionModel, cancerParents?: ReadonlyMap<string, string>): Set<Dimension> {
  const out = new Set<Dimension>();
  const n = normalizeSituation(model.situation, cancerParents);
  for (const d of DIMENSION_NAMES) if (n[d]) out.add(d);
  for (const o of model.options) for (const d of optionReads(o, cancerParents)) out.add(d);
  return out;
}

/** The dimensions a patient states, in schema order. A full-domain restriction of an exhaustive dimension states nothing. */
function statedDimensions(patient: Situation, cancerParents?: ReadonlyMap<string, string>): Dimension[] {
  const n = normalizeSituation(patient, cancerParents);
  return DIMENSION_NAMES.filter(d => (patient[d] as readonly string[] | undefined)?.length && n[d]);
}

const valuesOf = (s: Situation, d: Dimension) => s[d] as readonly string[] | undefined;
const allIn = (vs: readonly string[] | undefined, set: readonly string[]) => Boolean(vs && vs.length && vs.every(v => set.includes(v)));

/**
 * Every fact the patient states on a dimension no option of the model, and not the model's own situation, is written
 * on. The model's evidence did not evaluate it, so its answer holds whatever the fact is; the note says so, and says
 * whether a safety gate checked the fact against the options' drugs. `cancer` is not a dimension and is never reported.
 * The browser mirror is `unreadDimensionsLite` (eligibility.ts).
 */
export function unreadFactsFor(model: DecisionModel, patient: Situation, cancerParents?: ReadonlyMap<string, string>): UnreadFact[] {
  const read = readDimensions(model, cancerParents);
  return statedDimensions(patient, cancerParents).filter(d => !read.has(d)).map(d => {
    const values = valuesOf(patient, d)!;
    const screened = SAFETY_DIMENSIONS.includes(d);
    const fact = `${d} = ${values.join(" or ")}`;
    return {
      dimension: d, values, screened,
      note: screened
        ? `${fact} was given, but no option of "${model.title}" is written on it, so the evidence did not weigh it. The safety gates checked it against each option's drugs; see the contraindications.`
        : `${fact} was given, but no option of "${model.title}" is written on it, so neither the evidence nor any safety gate weighed it. The answer holds whatever it is; a clinician must judge whether it changes anything.`,
    };
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// Contraindications
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Safety alerts for a model's options, for one patient. Drug gates (`SAFETY_GATES`) look at every option the evidence
 * does not rule out; assay gates also at an option the assay result ruled out, since that is the targeted treatment a
 * false negative would cost. `evaluations` saves re-evaluating when the caller has them. Openness is the evidence's
 * (`evidenceEligibility`): an option a contraindication made ineligible is still screened, so the board can say why.
 */
export function contraindicationAlertsFor(
  g: ArgumentGraph, model: DecisionModel, patient: Situation,
  evaluations?: readonly (Pick<OptionEvaluation, "id" | "eligibility"> & Partial<Pick<OptionEvaluation, "criteria" | "situationEligibility">>)[],
): SafetyAlert[] {
  const parents = g.cancerParents;
  const eligibility = new Map((evaluations ?? evaluateDecision(g, model, patient)).map(e => [e.id, evidenceEligibility(e)]));
  return model.options.flatMap(o => optionAlerts(model, o, patient, eligibility.get(o.id) !== "ineligible", parents));
}

const readsCache = new WeakMap<object, Map<unknown, Set<Dimension>>>();
function cached(key: object, parents: ReadonlyMap<string, string> | undefined, compute: () => Set<Dimension>): Set<Dimension> {
  const byParents = readsCache.get(key) ?? readsCache.set(key, new Map()).get(key)!;
  return byParents.get(parents) ?? byParents.set(parents, compute()).get(parents)!;
}

/** Every branch of the option is written only for the preoperative (neoadjuvant) phase. */
function preoperativeOnly(o: DecisionOption, parents?: ReadonlyMap<string, string>): boolean {
  const branches = optionSituations(o);
  return branches.length > 0 && branches.every(b => allIn(normalizeSituation(b, parents).phase, ["neoadjuvant"]));
}

const SEVERITY_ORDER: readonly SafetySeverity[] = ["contraindicated", "hold", "warning"];

/**
 * A gate that its option's own drugs leave silent, read against each backbone the option's trials allowed
 * (`safetyRegimens`). A finding there is always a warning, whatever the gate would say of the backbone alone: the
 * backbone was the investigator's choice in the trial, the model does not say whether it can change, and so the board
 * flags it for review and never excludes on it. The note names the backbones and which of them the gate acts on.
 */
function backboneMatch(gate: DrugGate, o: Pick<DecisionOption, "coAdministered">, backbones: readonly string[][], setting: GateSetting): { drugs: string[]; severity: SafetySeverity; note: string } | undefined {
  if (!backbones.length || !o.coAdministered) return undefined;
  const hits = backbones.map(r => gate.match(r, setting));
  const found = [...new Set(hits.flatMap(h => h?.drugs ?? []))];
  if (!found.length) return undefined;
  const named = o.coAdministered.map((alt, i) => ({ alt: alt.join(" with "), hit: hits[i] }));
  const acting = named.filter(n => n.hit);
  const worst = SEVERITY_ORDER.find(x => acting.some(n => n.hit!.severity === x))!;
  const which = acting.length === named.length
    ? `every backbone the trial allowed (${named.map(n => n.alt).join("; or ")}) gives ${found.join(", ")}`
    : `the backbone${acting.length > 1 ? "s" : ""} ${acting.map(n => n.alt).join("; or ")} give${acting.length > 1 ? "" : "s"} ${found.join(", ")}, and the trial also allowed ${named.filter(n => !n.hit).map(n => n.alt).join("; or ")}`;
  return {
    drugs: found, severity: "warning",
    note: `the trial gave this option with chemotherapy its drug list does not name: ${which}`
      + (worst !== "warning" ? `; given alone, that backbone would be ${worst === "hold" ? "on hold" : "contraindicated"}, so review the backbone before starting` : "")
      + (acting[0].hit!.note ? `; ${acting[0].hit!.note}` : ""),
  };
}

/** One option's safety alerts. `open`: the evidence leaves the option open, so the drug gates apply to it. */
function optionAlerts(model: DecisionModel, o: DecisionOption, patient: Situation, open: boolean, parents?: ReadonlyMap<string, string>): SafetyAlert[] {
  const out: SafetyAlert[] = [];
  const stated = SAFETY_DIMENSIONS.some(d => valuesOf(patient, d)?.length);
  if (!stated) return out;
  const reads = cached(o, parents, () => optionReads(o, parents));
  const modelReads = cached(model, parents, () => readDimensions(model, parents));
  const drugs = optionDrugs(o);
  const setting: GateSetting = { cancer: patient.cancer ?? model.situation.cancer, parents, alternatives: strategyAlternatives(o.intervention) };
  const backbones = o.coAdministered?.length ? safetyRegimens(o) : [];

  if (open && (drugs.length || backbones.length)) {
    const fired = new Set<string>();
    for (const gate of SAFETY_GATES) {
      const values = valuesOf(patient, gate.dimension);
      if (!values || !allIn(values, gate.when) || reads.has(gate.dimension)) continue;
      const m = (drugs.length ? gate.match(drugs, { ...setting, values }) : undefined)
        ?? backboneMatch(gate, o, backbones, { ...setting, values });
      if (!m) continue;
      // The broader of two fitness gates on one dimension (less fit includes not fit) is silent once the narrower,
      // listed first, has spoken. Other gates on one dimension act on different drugs and all speak.
      const key = gate.kind === "unverified-fitness" ? gate.dimension : gate.id;
      if (fired.has(key)) continue;
      fired.add(key);
      const deferred = modelReads.has(gate.dimension);
      const severity: SafetySeverity = deferred ? "warning" : m.severity;
      out.push({
        option: o.id, gate: gate.id, kind: gate.kind, severity, dimension: gate.dimension, values, drugs: m.drugs, deferredToModel: deferred,
        detail: `${o.id} gives ${m.drugs.join(", ")} and ${gate.dimension} = ${values.join(" or ")}`
          + (m.note ? `; ${m.note}` : "")
          + (deferred ? `; the model reads ${gate.dimension} in other options but this option's evidence leaves it open, so this is a warning, not an exclusion` : ""),
        basis: gate.basis,
      });
    }
  }

  // A preoperative option, for a patient stated unresectable. Only where neither the option nor the model reads
  // resectability: a model written on it (pancreatic, gastric, stage III NSCLC) decides it on its own branches.
  const resectability = valuesOf(patient, "resectability");
  if (open && allIn(resectability, UNRESECTABLE) && !modelReads.has("resectability") && preoperativeOnly(o, parents)) {
    out.push({
      option: o.id, gate: "preoperative-unresectable", kind: "contraindication", severity: "contraindicated",
      dimension: "resectability", values: resectability!, drugs, deferredToModel: false,
      detail: `${o.id} is given before a planned resection and resectability = ${resectability!.join(" or ")}`,
      basis: PREOPERATIVE_BASIS,
    });
  }

  // A negative plasma ctDNA result standing in for a tissue test.
  const specimen = valuesOf(patient, "specimenSource");
  if (allIn(specimen, ["plasma-ctdna-negative-tissue-untested"]) && !modelReads.has("specimenSource")) {
    for (const [d, negative] of Object.entries(ASSAY_NEGATIVE_VALUES) as [Dimension, string][]) {
      if (!allIn(valuesOf(patient, d), [negative]) || !reads.has(d)) continue;
      const branches = optionSituations(o).map(b => normalizeSituation(b, parents)[d] as readonly string[] | undefined).filter(Boolean) as (readonly string[])[];
      const restsOnNegative = open && branches.some(vs => vs.includes(negative));
      const ruledOut = !open && branches.length > 0 && branches.every(vs => !vs.includes(negative));
      if (!restsOnNegative && !ruledOut) continue;
      out.push({
        option: o.id, gate: "plasma-ctdna-negative", kind: "assay-sensitivity", severity: "warning", dimension: "specimenSource", values: specimen!, drugs: [], deferredToModel: false,
        detail: (ruledOut
          ? `${o.id} was ruled out because ${d} = ${negative}, but that result is a negative plasma ctDNA test with no tissue test; test tissue before ruling it out`
          : `${o.id} applies because ${d} = ${negative}, but that result is a negative plasma ctDNA test with no tissue test; an actionable alteration is not excluded`)
          + (REFLEX_SPECIMEN[d] ? `; ${REFLEX_SPECIMEN[d]}` : ""),
        basis: PLASMA_BASIS,
      });
    }
  }

  // A PD-L1 result read against a cut-point, with its assay stated.
  const assay = valuesOf(patient, "pdl1Assay");
  if (assay?.length && !modelReads.has("pdl1Assay")) {
    const used = PDL1_DIMENSIONS.filter(d => reads.has(d) && valuesOf(patient, d)?.length);
    if (used.length) {
      out.push({
        option: o.id, gate: "pdl1-assay", kind: "assay-sensitivity", severity: "warning", dimension: "pdl1Assay", values: assay, drugs: [], deferredToModel: false,
        detail: `${o.id}'s eligibility reads ${used.map(d => `${d} = ${valuesOf(patient, d)!.join(" or ")}`).join(", ")}, measured with ${assay.join(" or ")}; confirm the assay is the one the option's trials validated at that cut-point`,
        basis: PDL1_BASIS,
      });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// What reaches the engine
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Dimensions that describe whom a trial enrolled, on which a contraindicated or held option is ineligible in the engine
 * itself, not only on the board. A trial of a checkpoint inhibitor did not enrol a person who cannot receive one, a
 * trial of an intensive regimen did not enrol a person unfit for it, and a trial of treatment before surgery did not
 * enrol a person whose disease cannot be removed. The reserved safety dimensions (`renalFunction` and
 * the rest) are not among them: no option is written on them yet, and the browser mirror, which sees no drugs, must give
 * the same eligibility as the engine for them.
 */
export const ELIGIBILITY_GATE_DIMENSIONS: readonly Dimension[] = ["checkpointEligibility", "treatmentFitness", "performanceStatus", "resectability"];

/** Whether an alert decides eligibility in the engine: an exclusion on an enrolment dimension the model leaves to the gates. */
export const decidesEligibility = (a: SafetyAlert): boolean =>
  a.severity !== "warning" && !a.deferredToModel && ELIGIBILITY_GATE_DIMENSIONS.includes(a.dimension);

const num = (atoms: AtomicValues | undefined, key: string): number | undefined => {
  const v = atoms?.[key];
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : undefined;
};
const text = (atoms: AtomicValues | undefined, key: string): string | undefined => {
  const v = atoms?.[key];
  return typeof v === "string" ? v.trim().toLowerCase() : undefined;
};

const GALSKY_BASIS = "The consensus definition of cisplatin ineligibility (Galsky and colleagues) counts any one of creatinine clearance below 60 mL/min, grade 2 or worse hearing loss, grade 2 or worse peripheral neuropathy, ECOG performance status 2, or NYHA class III heart failure. A measured value meeting it outweighs a nominal cisplatin-eligible flag.";

/** The measured criteria of cisplatin ineligibility a patient meets, in words; empty when none is measured and met. */
export function cisplatinIneligibility(atoms: AtomicValues | undefined): string[] {
  const out: string[] = [];
  const crcl = num(atoms, "creatinineClearanceMlMin");
  if (crcl !== undefined && crcl < 60) out.push(`creatinine clearance ${crcl} mL/min, below 60`);
  const hearing = num(atoms, "hearingLossGrade");
  if (hearing !== undefined && hearing >= 2) out.push(`grade ${hearing} hearing loss`);
  const neuropathy = num(atoms, "neuropathyGrade");
  if (neuropathy !== undefined && neuropathy >= 2) out.push(`grade ${neuropathy} peripheral neuropathy`);
  return out;
}

/**
 * The criteria safety adds to an option's evaluation (`evaluateDecision`). A contraindicated or held option on an
 * enrolment dimension is ineligible, as kind "contraindication"; the board reports it as contraindicated, with the
 * evidence's own verdict. A cisplatin option with no carboplatin alternative is ineligible, as an atomic criterion,
 * when measured organ function meets the consensus definition of cisplatin ineligibility: a nominal `platinumFitness`
 * never outweighs a discordant measurement.
 */
export function safetyCriteria(model: DecisionModel, o: DecisionOption, patient: Situation, context: EvaluationContext = {}, parents?: ReadonlyMap<string, string>): OptionEvaluation["criteria"] {
  const out: OptionEvaluation["criteria"] = [];
  if (ELIGIBILITY_GATE_DIMENSIONS.some(d => valuesOf(patient, d)?.length)) {
    for (const a of optionAlerts(model, o, patient, true, parents)) {
      if (!decidesEligibility(a)) continue;
      out.push({ kind: "contraindication", eligibility: "ineligible", detail: `${a.severity === "hold" ? "on hold" : "contraindicated"}: ${a.detail}. ${a.basis}` });
    }
  }
  const cis = cisplatinIneligibility(context.atoms);
  if (cis.length) {
    const drugs = optionDrugs(o);
    if (drugs.includes("cisplatin") && !drugs.includes("carboplatin")) {
      out.push({ kind: "atomic-criteria", eligibility: "ineligible", detail: `cisplatin ineligible by measurement (${cis.join("; ")}), whatever platinumFitness states. ${GALSKY_BASIS}` });
    }
  }
  return out;
}

const MMR_DEFICIENT = ["deficient", "dmmr", "loss"], MMR_PROFICIENT = ["proficient", "pmmr", "intact", "retained"];
const MSI_HIGH = ["high", "msi-high", "msi-h", "unstable"], MSI_STABLE = ["stable", "mss", "low", "msi-low", "msi-l"];
const UNTESTED = ["untested", "not-tested", "failed", "insufficient"];

/**
 * Assay results that are not results: the test ran and could not classify the tumour. An option written on a definite
 * value of the dimension cannot be decided by one; an option whose own trial enrolled the indeterminate group (CheckMate
 * 548 took methylated or indeterminate MGMT) still can.
 */
export const INDETERMINATE_ASSAY_VALUES: { readonly [D in Dimension]?: readonly string[] } = {
  mgmtMethylation: ["indeterminate"],
};

/**
 * A patient with every stated biomarker result its own measurements cannot carry withdrawn, and why. MMR
 * immunohistochemistry and MSI testing that disagree leave mismatch repair unknown until resolved; a negative plasma
 * driver result with the tissue untested is not a negative result; an indeterminate assay (`INDETERMINATE_ASSAY_VALUES`)
 * is no result at all. The options that turn on the withdrawn dimension are then undetermined and name it. Never
 * translated into the opposite result. `branches`, when given, are one option's: an indeterminate value any of them is
 * written on stays, since that option's evidence speaks for it.
 */
export function assayResolvedPatient(patient: Situation, atoms: AtomicValues | undefined, branches?: readonly Situation[]): { patient: Situation; notes: { dimension: Dimension; detail: string }[] } {
  const notes: { dimension: Dimension; detail: string }[] = [];
  const out: Record<string, unknown> = { ...patient };
  for (const [d, values] of Object.entries(INDETERMINATE_ASSAY_VALUES) as [Dimension, readonly string[]][]) {
    if (!allIn(valuesOf(patient, d), values)) continue;
    if (branches?.some(b => valuesOf(b, d)?.some(v => values.includes(v)))) continue;
    delete out[d];
    notes.push({ dimension: d, detail: `the ${d} assay was ${valuesOf(patient, d)!.join(" or ")}, which is no result: an option written on a definite ${d} value cannot be decided until the test is repeated or another method gives one; it is never read as any definite value` });
  }
  if (!atoms) return { patient: notes.length ? out as Situation : patient, notes };
  const ihc = text(atoms, "mmrIhc"), msi = text(atoms, "msi");
  if (ihc && msi && ((MMR_DEFICIENT.includes(ihc) && MSI_STABLE.includes(msi)) || (MMR_PROFICIENT.includes(ihc) && MSI_HIGH.includes(msi)))) {
    delete out.mismatchRepair;
    notes.push({ dimension: "mismatchRepair", detail: `MMR immunohistochemistry (${ihc}) and MSI testing (${msi}) disagree; mismatchRepair is unknown until the discordance is resolved (repeat testing, or germline and tumour sequencing)` });
  }
  if (text(atoms, "plasmaDriver") === "negative" && UNTESTED.includes(text(atoms, "tissueDriver") ?? "")) {
    for (const [d, negative] of Object.entries(DRIVER_NEGATIVE_VALUES) as [Dimension, string][]) {
      const stated = valuesOf(patient, d);
      if (stated?.length && !allIn(stated, [negative])) continue;
      if (stated?.length) delete out[d];
      if (d === "driverAlteration" || stated?.length) {
        notes.push({ dimension: d, detail: `a negative plasma ctDNA result with the tissue ${text(atoms, "tissueDriver")} does not establish ${d} = ${negative}: a tumour that sheds little DNA reads negative whatever it carries; test tissue` });
      }
    }
  }
  return { patient: notes.length ? out as Situation : patient, notes };
}

export type ContextFinding = {
  gate: ContextGateId;
  severity: SafetySeverity;
  /** The option's drugs that trip it. */
  drugs: string[];
  detail: string;
  basis: string;
};

/** Drug families for an early-recurrence warning: a recurrence within 12 months on one bears on any drug of it. */
const RETREATMENT_FAMILIES: { label: string; drugClass?: string; drugs: readonly string[] }[] = [
  { label: "PD-1/PD-L1 checkpoint inhibitor", drugClass: "pd1-pdl1-inhibitor", drugs: [...new Set([...DRUG_CLASSES["pd1-pdl1-inhibitor"], ...OTHER_PD1_PDL1])] },
  { label: "CTLA-4 checkpoint inhibitor", drugs: ["ipilimumab", "tremelimumab"] },
  { label: "EGFR TKI", drugClass: "egfr-tki", drugs: EGFR_TKIS },
];

const RETREATMENT_BASIS = "Recurrence within 12 months of the last dose of a drug suggests the disease resists it. Evidence for giving the same drug or class again was gathered in people who had not relapsed early on it, so it may not transfer. This is a caution about evidence transfer, not a contraindication.";

function retreatment(drugs: readonly string[], lines: readonly PriorLine[], months: number): ContextFinding[] {
  const out: ContextFinding[] = [];
  const seen = new Set<string>();
  for (const line of lines) {
    const prior = line.drug ?? line.drugClass!;
    const family = RETREATMENT_FAMILIES.find(f => (line.drug && f.drugs.includes(line.drug)) || (line.drugClass && line.drugClass === f.drugClass));
    const same = drugs.filter(d => d === line.drug || (family?.drugs.includes(d) ?? false));
    if (!same.length || seen.has(prior)) continue;
    seen.add(prior);
    const relation = same.includes(line.drug ?? "") ? "the same drug" : `the same class (${family!.label})`;
    out.push({
      gate: "early-retreatment", severity: "warning", drugs: same,
      detail: `recurrence ${months} months after the last dose of ${prior}${family ? ` (${family.label})` : ""}, within 12 months: this option gives ${same.join(", ")}, ${relation}; its evidence was not gathered after early relapse on it`,
      basis: RETREATMENT_BASIS,
    });
  }
  return out;
}

/**
 * Patient-specific cautions from what the evaluation context measures and records, for an option's drugs. Each fires on
 * a measured value or a recorded history, never on its absence, and names the value. Severities as for `SAFETY_GATES`:
 * hold for what must not be started before a specialist review, warning for what the plan carries with it.
 */
export function contextSafetyFindings(drugs: readonly string[], patient: Situation, context: EvaluationContext = {}): ContextFinding[] {
  const out: ContextFinding[] = [];
  const atoms = context.atoms;
  const of = (list: readonly string[]) => drugs.filter(d => list.includes(d));

  const cis = cisplatinIneligibility(atoms);
  if (cis.length && drugs.includes("cisplatin") && drugs.includes("carboplatin")) {
    out.push({ gate: "cisplatin-measured", severity: "warning", drugs: ["cisplatin"], basis: GALSKY_BASIS,
      detail: `cisplatin ineligible by measurement (${cis.join("; ")}); this option allows carboplatin in place of cisplatin, and only carboplatin can be given` });
  }

  const lvef = num(atoms, "lvefPercent");
  const cardiotoxic = of([...ANTHRACYCLINES, ...HER2_DIRECTED]);
  if (lvef !== undefined && lvef < 50 && cardiotoxic.length) {
    out.push({ gate: "cardiac-lvef-measured", severity: "hold", drugs: cardiotoxic,
      detail: `left ventricular ejection fraction (LVEF) ${lvef}%, below 50%, and this option gives ${cardiotoxic.join(", ")}: not started without a cardiac review`,
      basis: "Anthracyclines and HER2-directed drugs can reduce the left ventricular ejection fraction. With the fraction already reduced, they are not started without a cardiac review." });
  }

  const priorAnthracycline = num(atoms, "priorDoxorubicinMgM2");
  const anthracyclines = of(ANTHRACYCLINES);
  if (priorAnthracycline !== undefined && priorAnthracycline >= 400 && anthracyclines.length) {
    out.push({ gate: "anthracycline-cumulative", severity: "hold", drugs: anthracyclines,
      detail: `cumulative anthracycline exposure of ${priorAnthracycline} mg/m² doxorubicin-equivalent already given, and this option gives ${anthracyclines.join(", ")}: a further course adds to a dose at which cardiomyopathy risk is high; cardiac review, and an anthracycline-free alternative considered`,
      basis: "Anthracycline cardiomyopathy rises with the lifetime cumulative dose. A further course is not started at a cumulative doxorubicin-equivalent dose of 400 mg/m² or more without a cardiac review." });
  }

  // The measured atom and the stated dimension are one fact: a history measured here and stated as `priorIld` is
  // spoken for by the Situation gates (`ild-deruxtecan`, `ild-checkpoint`, `ild-labelled`), so it is not said twice.
  const ild = text(atoms, "interstitialLungDisease");
  const statedHistory = allIn(valuesOf(patient, "priorIld"), ["history-of-ild"]);
  if (ild === "active" || (ild === "history" && !statedHistory)) {
    const adcs = of(ILD_HIGH_RISK_ADCS), labelled = of(ILD_LABELLED), checkpoints = of(CHECKPOINT_INHIBITORS);
    const held = ild === "active" ? [...adcs, ...labelled, ...checkpoints] : adcs;
    const warned = ild === "active" ? [] : [...labelled, ...checkpoints];
    const what = ild === "active" ? "active interstitial lung disease (ILD)" : "a history of interstitial lung disease (ILD)";
    const basis = "Interstitial lung disease or pneumonitis is a labelled, sometimes fatal toxicity of deruxtecan conjugates, EGFR tyrosine kinase inhibitors, the CDK4/6 inhibitors, alpelisib and gemcitabine, and an immune-related toxicity of checkpoint inhibitors. With ILD active, none is started without a pulmonary review.";
    if (held.length) out.push({ gate: "ild-measured", severity: "hold", drugs: held, basis, detail: `${what}, and this option gives ${held.join(", ")}, which can cause interstitial pneumonitis: not started without a pulmonary review` });
    if (warned.length) out.push({ gate: "ild-measured", severity: "warning", drugs: warned, basis, detail: `${what}, and this option gives ${warned.join(", ")}, which can cause interstitial pneumonitis: review before starting` });
  }

  const neuropathy = num(atoms, "neuropathyGrade");
  const neurotoxic = of(NEUROTOXIC);
  if (neuropathy !== undefined && neuropathy >= 2 && neurotoxic.length) {
    out.push({ gate: "neuropathy-measured", severity: "warning", drugs: neurotoxic,
      detail: `grade ${neuropathy} peripheral neuropathy before treatment, and this option gives ${neurotoxic.join(", ")}, which causes or worsens neuropathy: drug, dose or schedule needs review`,
      basis: "Platinum drugs, taxanes, vinca alkaloids, bortezomib and vedotin conjugates cause or worsen peripheral neuropathy; with grade 2 or worse neuropathy before treatment, the drug, dose or schedule needs review." });
  }

  const pfi = num(atoms, "platinumFreeMonths");
  const platinums = of(PLATINUMS);
  if (pfi !== undefined && pfi < 6 && platinums.length) {
    out.push({ gate: "platinum-free-interval", severity: "warning", drugs: platinums,
      detail: `platinum-free interval of ${pfi} months, under 6, and this option gives ${platinums.join(", ")} again: recurrence this soon after platinum is read as platinum resistance, and the option's platinum evidence was gathered in people without it`,
      basis: "Recurrence within six months of the last platinum dose is the conventional threshold of platinum resistance; evidence for a platinum regimen gathered in platinum-naive or platinum-sensitive people may not transfer." });
  }

  const luDoses = num(atoms, "priorLuPsmaCycles");
  const lu = of(LU_PSMA);
  if (luDoses !== undefined && luDoses >= 6 && lu.length) {
    out.push({ gate: "lu-psma-doses", severity: "warning", drugs: lu,
      detail: `${luDoses} cycles of Lu-PSMA-617 already given: the labelled course is six doses, so a further cycle is beyond it`,
      basis: "The US prescribing information for lutetium-177 vipivotide tetraxetan gives the course as six doses; retreatment beyond them is outside the label." });
  }

  if (text(atoms, "fdgPsmaDiscordance") === "present" && lu.length) {
    out.push({ gate: "fdg-psma-discordance", severity: "warning", drugs: lu,
      detail: "an FDG-positive lesion without PSMA uptake (FDG/PSMA discordance): a PSMA-targeted radioligand does not reach it, and the evidence for Lu-PSMA-617 was gathered in PSMA-selected disease",
      basis: "Lu-PSMA-617 delivers radiation only where PSMA is expressed. A discordant FDG-positive, PSMA-negative lesion is untreated by it, and the trials selected people by PSMA imaging." });
  }

  if (allIn(valuesOf(patient, "myelomaFrailty"), ["frail"]) && isIntensiveRegimen(drugs)) {
    out.push({ gate: "frailty-intensive", severity: "warning", drugs: systemic(drugs),
      detail: `the patient is frail (myelomaFrailty = frail) and this option is an intensive multi-agent regimen of ${systemic(drugs).join(", ")}: dose, schedule and supportive care need review before starting; a caution, not an exclusion`,
      basis: "Frail people with myeloma have more toxicity and stop treatment more often on multi-agent regimens; frailty is a reason to adapt dosing and supportive care, and is not by itself an exclusion." });
  }

  const months = num(atoms, "monthsSinceLastDose");
  if (months !== undefined && months <= 12 && context.priorLines?.length) out.push(...retreatment(drugs, context.priorLines, months));
  return out;
}

/**
 * Patient-specific safety issues for one option of a plan step: the Situation gates (`SAFETY_GATES`, assay gates) that
 * do not already decide its eligibility, and the context findings. Severity contraindicated or hold is an error.
 */
export function planSafetyIssues(model: DecisionModel, o: DecisionOption, patient: Situation, context: EvaluationContext, open: boolean, parents?: ReadonlyMap<string, string>): { kind: "contraindication" | "safety-warning"; severity: "error" | "warning"; detail: string }[] {
  const issue = (severity: SafetySeverity, detail: string) => severity === "warning"
    ? { kind: "safety-warning" as const, severity: "warning" as const, detail }
    : { kind: "contraindication" as const, severity: "error" as const, detail: `${severity === "hold" ? "on hold" : "contraindicated"}: ${detail}` };
  return [
    ...optionAlerts(model, o, patient, open, parents).filter(a => !decidesEligibility(a)).map(a => issue(a.severity, a.detail)),
    ...(open ? contextSafetyFindings(optionDrugs(o), patient, context) : []).map(f => issue(f.severity, f.detail)),
  ];
}

/**
 * A prompt to discuss fertility preservation before an option whose own drugs include one whose US label reports
 * impaired fertility in treated people (reproductive-safety.ts `fertilityCounselling`, NICE NG257 1.53.1). Silent when
 * the patient has said fertility does not apply. A side channel: it changes no verdict and no ranking.
 */
export function fertilityCounsellingFor(o: DecisionOption, patient: Situation): FertilityPrompt[] {
  const prompt = fertilityCounselling(optionDrugs(o), patient);
  return prompt ? [prompt] : [];
}

/** The options a set of alerts excludes: any with a contraindicated or hold alert, with every alert that excludes it. */
export function excludedOptions(alerts: readonly SafetyAlert[]): ContraindicatedOption[] {
  const by = new Map<string, SafetyAlert[]>();
  for (const a of alerts) if (a.severity !== "warning") (by.get(a.option) ?? by.set(a.option, []).get(a.option)!).push(a);
  return [...by].map(([option, reasons]) => ({
    option,
    severity: reasons.some(r => r.severity === "contraindicated") ? "contraindicated" as const : "hold" as const,
    dimensions: [...new Set(reasons.map(r => r.dimension))],
    reasons,
  }));
}
