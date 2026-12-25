import { LABEL_SPECIFIC_SAFETY_RULES, labelSpecificSafetyAlerts, type LabelSpecificDimension, type LabelSpecificGateId } from "./label-specific-safety";
import {
  homozygous28, measuredHepaticBand, MODERATE_CYP3A4, readsMeasuredHepaticBand, withoutRepeatedHepatic, type CheckpointAtom, type RechallengeRule, type GENOTYPE_REVIEWS, type METHOTREXATE_INTERACTIONS,
} from "./safety-rules-compiled";
import {
  FITNESS_GATES, HEPATIC_FITNESS_GATES, REGIMEN_COMPONENTS, isIntensiveRegimen, systemic, topicalDrugs,
} from "./safety-fitness";
export { CYTOTOXIC, REGIMEN_COMPONENTS, TOPICAL_OPTIONS, isIntensiveRegimen, topicalDrugs } from "./safety-fitness";
import { organScreen } from "./patient-safety-organ";
import { labelRenalGates, type OrganGate } from "@/lib/reasoning/workbench-safety-organ";
import { CYP3A4_LABEL_TARGETS, DDI_EXPOSURES, statedCyp3a4Gates, type DdiGate } from "@/lib/reasoning/workbench-safety-ddi";
import {
  ANTHRACYCLINE_CUMULATIVE_BASIS, CARDIAC_LVEF_BASIS, CISPLATIN_CUMULATIVE_BASIS, CISPLATIN_CUMULATIVE_REVIEW_MG_M2, ILD_LABELLED_BASIS,
  atomReviewAlerts, rechallengeAlerts, ACTIVE_ILD_BASIS, CABAZITAXEL_NEUROPATHY_BASIS, TIP_NEUROPATHY_BASIS, backboneSeverity, isPenileTip, neuropathyBand, measuredSafetyFacts, mediastinalRadiotherapyFinding,
  METHOTREXATE_RENAL_BASIS, PDL1_BASIS, PLASMA_BASIS, PREOPERATIVE_BASIS, UNRESECTABLE_LITE, anthracyclineCumulativeLite, methotrexateRenalLite,
} from "@/lib/reasoning/workbench-safety";
import { ddiAlertsFor } from "./patient-safety-ddi";
import type { ArgumentGraph } from "./argument";
import {
  evaluateDecision, evidenceEligibility, optionCriteria, optionSituations, type DecisionModel, type DecisionOption, type EvaluationContext, type OptionEvaluation,
} from "./decision";
import { evaluateInteractionGates, deriveInteractionClasses } from "./interaction-gates";
import { DRUG_CLASSES, interventionDrugs, interventionKey, strategyAlternatives, strategyDrugs, type PriorLine } from "./intervention";
import { DIMENSION_NAMES, normalizeSituation, type AtomicValues, type Dimension, type Situation } from "./situation";
import { INDETERMINATE_ASSAY_VALUES_LITE } from "./eligibility";
import { dimensionLabel, dimensionValueLabel } from "./reasoning-labels";
import {
  PREGNANCY_FETAL_HARM_BASIS, PREGNANCY_NO_STATEMENT_BASIS, PREGNANCY_UNCHECKED_BASIS,
  cyp2d6Alerts, fertilityCounselling, pregnancyAlerts, radiotherapyItems, radiotherapyPregnancyAlerts,
  type FertilityPrompt, type ReproductiveGateId,
} from "./reproductive-safety";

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
 *                               active ILD, neuropathy grade, cumulative anthracycline or cisplatin dose, QTc, platinum-free interval,
 *                               Lu-PSMA doses given, FDG/PSMA discordance, myeloma frailty, and recurrence within 12
 *                               months of the same drug or class.
 */

// ---------------------------------------------------------------------------------------------------------------------
// Drugs
// ---------------------------------------------------------------------------------------------------------------------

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
 * drugs when no backbone is declared. The board and plan screen these combinations. The evidence and
 * `rechallengeWarnings` keep to `optionDrugs`, since a backbone the protocol let the investigator choose is not a drug the
 * option is known to have given.
 */
export function safetyRegimens(o: Pick<DecisionOption, "intervention" | "coAdministered">): string[][] {
  const own = optionDrugs(o as DecisionOption);
  if (!o.coAdministered?.length) return [own];
  return o.coAdministered.map(alt => [...new Set([...own, ...alt.flatMap(d => [d, ...(REGIMEN_COMPONENTS[d] ?? [])])])]);
}

/**
 * PD-1 and PD-L1 antibodies outside `DRUG_CLASSES`, bispecifics included: tislelizumab (anti-PD-1, Tevimbra), sugemalimab
 * (anti-PD-L1, Cejemly) and the others whose stored drug record names PD-1 or PD-L1 as a target.
 */
const OTHER_PD1_PDL1: readonly string[] = ["dostarlimab", "cemiplimab", "tislelizumab", "sugemalimab", "retifanlimab", "camrelizumab", "toripalimab", "sintilimab",
  "sasanlimab", "cosibelimab", "ivonescimab", "cadonilimab", "penpulimab", "zimberelimab", "serplulimab", "envafolimab", "adebrelimab", "socazolimab", "balstilimab"];

/** PD-1, PD-L1, CTLA-4 and LAG-3 antibodies. */
export const CHECKPOINT_INHIBITORS: readonly string[] = [...new Set([
  ...DRUG_CLASSES["pd1-pdl1-inhibitor"], "pembrolizumab", "nivolumab", "ipilimumab", "atezolizumab", "durvalumab", "avelumab",
  "tremelimumab", "relatlimab", ...OTHER_PD1_PDL1,
])];

/**
 * The anthracycline class as the labels count it for cardiac toxicity: the anthracyclines, their liposomal forms
 * (pegylated liposomal doxorubicin, and the liposomal daunorubicin of Kaposi sarcoma) and the anthracenedione
 * mitoxantrone. The liposomal doxorubicin label asks for the ejection fraction before the first dose and says "Include
 * prior use of other anthracyclines or anthracenediones in calculations of cumulative dose"; the mitoxantrone label asks
 * for a baseline ejection fraction in every patient (DailyMed, read 2026-12-12). Each drug of the list carries the
 * reduced-ejection-fraction hold, the pretreatment ejection fraction screen and the cumulative-dose hold.
 */
export const ANTHRACYCLINES: readonly string[] = [
  "doxorubicin", "epirubicin", "daunorubicin", "idarubicin", "pegylated-liposomal-doxorubicin", "liposomal-daunorubicin", "mitoxantrone",
];
/** HER2-directed drugs; each label asks for the ejection fraction before the first dose. Zanidatamab: Ziihera, section 5.3. */
export const HER2_DIRECTED: readonly string[] = ["trastuzumab", "pertuzumab", "trastuzumab-emtansine", "trastuzumab-deruxtecan", "zanidatamab"];
/**
 * Targeted drugs whose US label asks for the ejection fraction before the first dose and withholds or stops the drug
 * when it falls, without setting a starting threshold: trametinib (Mekinist) and ripretinib (Qinlock).
 */
export const LVEF_LABELLED: readonly string[] = ["trametinib", "ripretinib"];
export const LVEF_LABELLED_BASIS = "The trametinib and ripretinib labels ask for the ejection fraction before the first dose and withhold or stop the drug when it falls (Mekinist: \"Assess LVEF by echocardiogram or multigated acquisition (MUGA) scan before initiation of MEKINIST as a single agent or with dabrafenib\"; Qinlock: \"Assess ejection fraction by echocardiogram or MUGA scan prior to initiating QINLOCK\"; DailyMed, read 2026-12-12). Neither sets a starting threshold. With the fraction already reduced, the board flags it for a cardiac review before starting.";
/**
 * Drugs whose US label carries a boxed warning of heart failure without asking for the ejection fraction before the
 * first dose: ponatinib (Iclusig). Not in `LVEF_LABELLED`, so no LVEF screen is asked on its account; with the
 * fraction stated reduced, the `cardiac-lvef-labelled` gate warns on it as well.
 */
export const HEART_FAILURE_BOXED: readonly string[] = ["ponatinib"];
export const HEART_FAILURE_BOXED_BASIS = "The ponatinib label carries a boxed warning of heart failure and arterial occlusive events (Iclusig; DailyMed, setid 16d804b6-4957-43ee-b18c-3b36ec37c5ac, read 2026-12-12): \"Heart failure, including fatalities, occurred in ICLUSIG-treated patients. Monitor for heart failure and manage patients as clinically indicated. Interrupt or discontinue ICLUSIG for new or worsening heart failure\"; \"Arterial occlusive events (AOEs), including fatalities, have occurred in ICLUSIG-treated patients.\" It sets no ejection fraction below which treatment is not started. With the fraction already reduced, the board flags it for a cardiac review before starting.";
/** The drugs and basis of the `cardiac-lvef-labelled` gate: the LVEF-labelled drugs and the heart-failure boxed warning. */
export const CARDIAC_LVEF_LABELLED_DRUGS: readonly string[] = [...LVEF_LABELLED, ...HEART_FAILURE_BOXED];
export const CARDIAC_LVEF_LABELLED_BASIS = `${LVEF_LABELLED_BASIS} ${HEART_FAILURE_BOXED_BASIS}`;
export const NEUROTOXIC: readonly string[] = [
  "oxaliplatin", "paclitaxel", "nab-paclitaxel", "docetaxel", "cabazitaxel", "enfortumab-vedotin", "bortezomib", "cisplatin", "vincristine", "brentuximab-vedotin",
  "polatuzumab-vedotin",
];
export const ILD_HIGH_RISK_ADCS: readonly string[] = ["trastuzumab-deruxtecan", "datopotamab-deruxtecan"];
/** EGFR tyrosine kinase inhibitors; interstitial lung disease is a labelled toxicity of the class. */
export const EGFR_TKIS: readonly string[] = [...new Set([...DRUG_CLASSES["egfr-tki"], "lazertinib"])];
/**
 * Other drugs whose US label carries interstitial lung disease or pneumonitis as a warning: EGFR tyrosine kinase
 * inhibitors (Tagrisso 5.1), the CDK4/6 inhibitors (Verzenio, Ibrance, Kisqali: "ILD/pneumonitis"), alpelisib (Piqray:
 * "severe pneumonitis and interstitial lung disease") and gemcitabine ("pulmonary toxicity, including interstitial
 * pneumonitis", 5.4). Read from DailyMed on 2026-12-11. Bleomycin added from its boxed warning on 2026-12-12:
 * "The most frequent presentation is pneumonitis occasionally progressing to pulmonary fibrosis."
 * The deruxtecan conjugates and checkpoint inhibitors have their own.
 */
/**
 * Drugs whose US label warns of interstitial lung disease or pneumonitis. The everolimus (Afinitor, 5.1), methotrexate
 * (5.10), carmustine (boxed warning) and busulfan (Busulfex, 5.6) labels were read on DailyMed on 2026-12-12; their words
 * are in `ILD_LABELLED_BASIS`.
 */
export const ILD_LABELLED: readonly string[] = [...new Set([
  ...EGFR_TKIS, ...DRUG_CLASSES["cdk46-inhibitor"], "alpelisib", "gemcitabine", "bleomycin", "everolimus", "methotrexate", "carmustine", "busulfan",
  // Their labels stop or withhold treatment for pneumonitis that arises on it (`ILD_LABELLED_BASIS`).
  "trastuzumab", "trastuzumab-emtansine", "alectinib", "lorlatinib", "olaparib",
  "sotorasib", "trametinib", "selpercatinib", "enfortumab-vedotin", "mirvetuximab-soravtansine", "amivantamab", "pazopanib", "nab-paclitaxel",
])];
export const PLATINUMS: readonly string[] = [...DRUG_CLASSES.platinum];
/** Lutetium-177 vipivotide tetraxetan (Lu-PSMA-617), under the ids the corpus gives it. */
export const LU_PSMA: readonly string[] = ["pluvicto", "lutetium-177-vipivotide-tetraxetan"];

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

/**
 * Drugs whose US label sets a baseline QTc above which treatment is not started, with that limit in milliseconds
 * (DailyMed, read 2026-12-12). Kisqali: "Initiate treatment with KISQALI only in patients with QTcF values less than
 * 450 ms"; Caprelsa: "Do not start CAPRELSA treatment in patients whose QTcF interval is greater than 450 ms"; Vanflyta:
 * "Do not initiate treatment with VANFLYTA or escalate the VANFLYTA dose if the QT interval corrected by Fridericia's
 * formula (QTcF) is greater than 450 ms"; Vonjo: "Avoid use of VONJO in patients with a baseline QTc of >480 msec."
 * Revuforj: "Do not initiate REVUFORJ in patients with QTcF > 450 msec." (read 2026-12-24).
 */
export const QT_START_LIMIT_MS: { readonly [drug: string]: number } = { ribociclib: 450, vandetanib: 450, quizartinib: 450, revumenib: 450, pacritinib: 480 };
/** Kisqali starts treatment only below its limit ("less than 450 ms"), so a QTcF of exactly 450 ms bars it; the others bar only above theirs. */
const QT_BARRED_AT_LIMIT: readonly string[] = ["ribociclib"];
/** Whether a measured QTc bars starting a drug of `QT_START_LIMIT_MS`, by that drug's own label. */
export const qtcBarsStart = (drug: string, qtcMs: number): boolean =>
  drug in QT_START_LIMIT_MS && (QT_BARRED_AT_LIMIT.includes(drug) ? qtcMs >= QT_START_LIMIT_MS[drug] : qtcMs > QT_START_LIMIT_MS[drug]);
/** Drugs whose label sets a baseline QTc above which treatment is not started (`QT_START_LIMIT_MS`). */
export const QT_START_THRESHOLD: readonly string[] = Object.keys(QT_START_LIMIT_MS).sort();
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
 * Drugs whose US label warns of serious and fatal bleeding, for the anticoagulation and bleeding-risk gates (Wave 19B):
 * the BTK inhibitors and pacritinib. Each label's words are quoted in `BLEEDING_LABEL_QUOTES`.
 */
export const BLEEDING_LABELLED: readonly string[] = [...BTK_INHIBITORS, "pacritinib"];
/** What each BTK inhibitor label says of bleeding and of anticoagulants or antithrombotic agents (DailyMed, read 2026-12-12). */
export const BTK_BLEEDING_LABEL_QUOTES = "Imbruvica (ibrutinib, 5.1): \"Fatal bleeding events have occurred in patients who received IMBRUVICA.\" and \"Use of either anticoagulant or antiplatelet agents concomitantly with IMBRUVICA increases the risk of major hemorrhage.\" Calquence (acalabrutinib, 5.2): \"Fatal and serious hemorrhagic events have occurred in patients treated with CALQUENCE.\" and \"Use of antithrombotic agents concomitantly with CALQUENCE may further increase the risk of hemorrhage.\" Brukinsa (zanubrutinib, 5.1): \"Fatal and serious hemorrhage has occurred in patients with hematological malignancies treated with BRUKINSA.\" and \"Coadministration of BRUKINSA with antiplatelet or anticoagulant medications may further increase the risk of hemorrhage.\" Jaypirca (pirtobrutinib, 5.2): \"Fatal and serious hemorrhage has occurred with JAYPIRCA.\" and \"Consider the risks and benefits of antithrombotic agents when co-administered with JAYPIRCA.\"";
/** What each label says of bleeding and of anticoagulants or antithrombotic agents (DailyMed, read 2026-12-12). */
export const BLEEDING_LABEL_QUOTES = `${BTK_BLEEDING_LABEL_QUOTES} Vonjo (pacritinib, 5.1): "Grade ≥3 bleeding events (defined as requiring transfusion or invasive intervention) occurred in 15% of patients treated with VONJO compared to 7% of patients treated on the control arm." and "Avoid use of VONJO in patients with active bleeding and hold VONJO 7 days prior to any planned surgical or invasive procedures." The Vonjo label does not name anticoagulants.`;
export const BLEEDING_ANTICOAGULATION_BASIS = `The US labels of the BTK inhibitors and pacritinib warn of serious and fatal haemorrhage, and the BTK inhibitor labels say anticoagulant or antithrombotic agents add to the bleeding risk (DailyMed, read 2026-12-12). ${BLEEDING_LABEL_QUOTES} With therapeutic anticoagulation, the need for the anticoagulant and the bleeding risk are reviewed with the treating team and a pharmacist before starting, and the patient is monitored for bleeding.`;
/**
 * Drugs whose US label warns, under Warnings and Precautions, of severe or fatal haemorrhage, beyond `BLEEDING_LABELLED`
 * (Wave 21C, DailyMed, read 2026-12-12): the VEGF-pathway antibodies and kinase inhibitors, ponatinib, dasatinib,
 * trastuzumab emtansine and avapritinib. Each label's words are in `BLEEDING_HIGH_RISK_QUOTES`. Sorafenib was read and
 * is not here: its label (Nexavar, 5.2) says "An increased risk of bleeding may occur" and reports fatal bleeding at
 * rates "similar" to placebo, so it does not attribute severe or fatal haemorrhage to the drug. They act on the
 * bleeding-risk gate only; the anticoagulation gate keeps to the labels that name anticoagulants.
 */
export const BLEEDING_HIGH_RISK_EXTRA: readonly string[] = [
  "bevacizumab", "ramucirumab", "cabozantinib", "regorafenib", "lenvatinib", "sunitinib", "axitinib", "pazopanib", "vandetanib", "fruquintinib",
  "ponatinib", "dasatinib", "trastuzumab-emtansine", "avapritinib",
];
/** The drugs of the bleeding-risk gate: the BTK inhibitors and pacritinib, and `BLEEDING_HIGH_RISK_EXTRA`. */
export const BLEEDING_HIGH_RISK_LABELLED: readonly string[] = [...BLEEDING_LABELLED, ...BLEEDING_HIGH_RISK_EXTRA];
/** What each label of `BLEEDING_HIGH_RISK_EXTRA` says of haemorrhage, under Warnings and Precautions (DailyMed, read 2026-12-12). */
export const BLEEDING_HIGH_RISK_QUOTES = "Avastin (bevacizumab, 5.3): \"Severe or fatal hemorrhage, including hemoptysis, gastrointestinal bleeding, hematemesis, CNS hemorrhage, epistaxis, and vaginal bleeding, occurred up to 5-fold more frequently in patients receiving Avastin compared to patients receiving chemotherapy alone.\" Cyramza (ramucirumab, highlights of 5.1): \"CYRAMZA increases the risk of hemorrhage and gastrointestinal hemorrhage, including severe and fatal events.\" Cabometyx (cabozantinib, 5.1): \"CABOMETYX can cause severe and fatal hemorrhages.\" Stivarga (regorafenib, 5.3): \"The incidence of fatal hemorrhagic events was 0.7%, involving the central nervous system or the respiratory, gastrointestinal, or genitourinary tracts.\" Lenvima (lenvatinib, 5.12): \"Serious including fatal hemorrhagic events can occur with LENVIMA.\" Sutent (sunitinib, 5.5): \"Hemorrhagic events, some of which were fatal, have involved the gastrointestinal tract, respiratory tract, tumor, urinary tract, and brain.\" Inlyta (axitinib, 5.4): \"Fatal hemorrhage was reported in 1/359 patients (<1%) receiving INLYTA (gastric hemorrhage) and 3/355 patients (1%) receiving sorafenib.\" Votrient (pazopanib, 5.4): \"In the RCC trials, fatal hemorrhage occurred in 0.9% of 586 patients, and cerebral/intracranial hemorrhage was observed in < 1% (2/586) of patients treated with VOTRIENT.\" Caprelsa (vandetanib, 5.5): \"Serious hemorrhagic events, including fatalities, occurred in patients treated with CAPRELSA.\" Fruzaqla (fruquintinib, 5.2): \"FRUZAQLA can cause serious hemorrhagic events, which may be fatal.\" Iclusig (ponatinib, 5.10): \"Fatal and serious hemorrhage events have occurred in patients who received ICLUSIG.\" Sprycel (dasatinib, 5.2): \"SPRYCEL can cause serious and fatal bleeding.\" Kadcyla (trastuzumab emtansine, 5.6): \"Cases of hemorrhagic events, including central nervous system, respiratory, and gastrointestinal hemorrhage, have been reported in clinical trials with KADCYLA. Some of these bleeding events resulted in fatal outcomes.\" Ayvakit (avapritinib, 5.1): \"Serious intracranial hemorrhage may occur with AYVAKIT treatment; fatal events occurred in less than 1% of patients.\"";
export const BLEEDING_HIGH_RISK_BASIS = `The US labels of the BTK inhibitors and pacritinib warn of serious and fatal haemorrhage (DailyMed, read 2026-12-12). ${BLEEDING_LABEL_QUOTES} The labels of the VEGF-pathway antibodies and kinase inhibitors, ponatinib, dasatinib, trastuzumab emtansine and avapritinib warn of severe or fatal haemorrhage too (DailyMed, read 2026-12-12). ${BLEEDING_HIGH_RISK_QUOTES} With a high bleeding risk as the treating team judges it, that risk is reviewed before one of these drugs is started, and the patient is monitored for bleeding.`;
/**
 * Drugs whose current US label names hepatitis B reactivation, other than the anti-CD20 antibodies. Read on DailyMed on
 * 2026-12-12: the six CAR T-cell labels (Yescarta, Breyanzi, Tecartus, Kymriah, Carvykti, Abecma: "Hepatitis B virus
 * (HBV) reactivation, in some cases resulting in fulminant hepatitis, hepatic failure, and death"); Calquence (5.1,
 * opportunistic infections "have included ... hepatitis B virus reactivation"); Brukinsa (5.2, "Infections due to
 * hepatitis B virus (HBV) reactivation have occurred"); Imbruvica (6.2, postmarketing "hepatitis B reactivation"); and
 * Darzalex (adverse reactions: "Hepatitis B virus reactivation has been reported in less than 1% of patients
 * (including fatal cases)"). Jaypirca, Sarclisa, Epkinly, Columvi, Lunsumio and Vidaza name none. Of the JAK
 * inhibitors, Jakafi asks, before treatment, to "Inquire about past infections, including tuberculosis, herpes simplex,
 * herpes zoster, and hepatitis B", and reports HBV-DNA increases in chronic infection (5.2); Ojjaara (5.1) says
 * "Monitor for signs and symptoms of infection, including reactivation of hepatitis B" under the heading "Hepatitis B
 * Reactivation" (read 2026-12-12). Inrebic and Vonjo name none.
 */
export const HBV_LABELLED: readonly string[] = [...CAR_T, "ibrutinib", "acalabrutinib", "zanubrutinib", "daratumumab", "ruxolitinib", "momelotinib"];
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
export const CYP3A4_INHIBITOR_TARGETS: readonly string[] = [...new Set([...INTERACTION_CLASSES.cyp3a4InhibitorTargets, ...CYP3A4_OUTSIDE_TABLE, ...CYP3A4_LABEL_TARGETS])].sort();
export const CYP3A4_INDUCER_TARGETS: readonly string[] = [...new Set([...INTERACTION_CLASSES.cyp3a4InducerTargets, ...CYP3A4_OUTSIDE_TABLE, ...CYP3A4_LABEL_TARGETS])].sort();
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

// ---------------------------------------------------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------------------------------------------------

export type SafetySeverity = "contraindicated" | "hold" | "warning";

export type SafetyContext = EvaluationContext & {
  safetyHolds?: readonly { kind: string; severity: SafetySeverity }[];
};

/** Some callers retain timeline holds separately from measured atoms. Preserve the hold either way. */
function safetyAtoms({ atoms, safetyHolds }: SafetyContext) {
  if (atoms?.checkpointRechallengeHold !== "hold" && safetyHolds?.some(h => h.kind === "checkpoint-rechallenge" && h.severity === "hold"))
    return { ...atoms, checkpointRechallengeHold: "hold" };
  return atoms;
}

export type SafetyGateId =
  | LabelSpecificGateId | RechallengeRule["gate"] | "checkpoint-rechallenge" | "bleomycin-cumulative"
  | OrganGate
  | DdiGate
  | typeof GENOTYPE_REVIEWS[number]["gate"] | "comedication-conflict"
  | "checkpoint-ineligible" | "cisplatin-renal" | "cardiac-lvef" | "neuropathy" | "ild-deruxtecan" | "ild-checkpoint"
  | "fitness-not-fit" | "fitness-less-fit" | "performance-status-3-4" | "performance-status-2"
  | "plasma-ctdna-negative" | "pdl1-assay"
  // Universal clinical safety gates (Wave 11A).
  | "hepatic-function" | "varices-bleeding" | "dpyd-deficiency" | "ugt1a1-homozygous" | "qt-prolongation" | "hbv-reactivation"
  | "transplant-autoimmune" | "drug-interaction-cyp3a4"
  // A treatment given before a planned resection, for a patient stated unresectable (Wave 13A).
  | "preoperative-unresectable"
  | "bleomycin-renal" | "ifosfamide-renal"
  // Labelled pneumonitis beyond the conjugates and checkpoint inhibitors, and capecitabine in renal impairment (Wave 14A).
  | "ild-labelled" | "capecitabine-renal"
  // Pemetrexed below its renal floor, and the reproductive and CYP2D6 gates of reproductive-safety.ts (Wave 16A).
  | "pemetrexed-renal" | ReproductiveGateId
  // A reduced ejection fraction before a drug whose label asks for it before the first dose (Wave 17B1).
  | "cardiac-lvef-labelled"
  | "cisplatin-cumulative"
  // Anticoagulation and a high bleeding risk before a drug whose label warns of serious bleeding (Wave 19B).
  | "bleeding-anticoagulation" | "bleeding-high-risk"
  // Mitomycin's serum creatinine limit and vorasidenib's hepatotoxicity warning (Wave 21C).
  | "mitomycin-renal" | "vorasidenib-hepatic"
  // Ibrutinib's hepatic dosing, the HEPZATO KIT's contraindications, and prophylactic anticoagulation with a BTK
  // inhibitor (Wave 22D).
  | "ibrutinib-hepatic" | "bleeding-anticoagulation-prophylactic"
  | "hepatic-perfusion-liver" | "hepatic-perfusion-varices" | "hepatic-perfusion-anticoagulation" | "hepatic-perfusion-bleeding"
  | "hepatic-perfusion-cardiac" | "hepatic-perfusion-cns"
  // A platinum-free interval under six months, on the board as in the plan, the option's own platinum or a backbone's (Wave 26A).
  | "platinum-free-interval"
  // Methotrexate's renal label, and the cumulative anthracycline dose on the board as in the plan (December 2026).
  | "methotrexate-renal" | "anthracycline-cumulative" | "anthracycline-after-mediastinal-radiotherapy";

/** Gates on measured atoms and treatment history (`EvaluationContext`), and the one caution on myeloma frailty. */
export type ContextGateId =
  | "anthracycline-after-mediastinal-radiotherapy"
  | "cisplatin-measured" | "cardiac-lvef-measured" | "ild-measured" | "neuropathy-measured" | "anthracycline-cumulative"
  | "platinum-free-interval" | "lu-psma-doses" | "fdg-psma-discordance" | "frailty-intensive" | "early-retreatment"
  // A measured QTc against each drug's own starting limit (Wave 17B1).
  | "qtc-measured"
  | "cisplatin-cumulative"
  // A measured QTc outside the physiological range, anticoagulation and bleeding risk as atoms (Wave 19B).
  | "qtc-implausible" | "bleeding-anticoagulation" | "bleeding-high-risk";

export type SafetyAlert = {
  option: string;
  gate: SafetyGateId;
  kind: "contraindication" | "unverified-fitness" | "assay-sensitivity";
  severity: SafetySeverity;
  /** A stated dimension or the measured cumulative exposure that set the gate off. */
  dimension: Dimension | LabelSpecificDimension | CheckpointAtom | RechallengeRule["anyOf"][number]["atom"] | "priorBleomycinUnits" | typeof METHOTREXATE_INTERACTIONS[number]["atom"]
    | "tpmtStatus" | "nudt15Status" | "priorCisplatinMgM2" | "platinumFreeMonths" | "egfr" | "bilirubin"
    | "priorDoxorubicinMgM2" | "priorEpirubicinMgM2" | "priorLiposomalDoxorubicinMgM2" | "priorMediastinalRadiotherapyGy";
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
  dimensions: SafetyAlert["dimension"][];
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
  /** Written for systemic treatment: a drug the option applies to the skin (`TOPICAL_OPTIONS`) is not read (Wave 19B). */
  systemicOnly?: boolean;
};

/**
 * What a gate may know besides the drugs: the patient's cancer (or the model's), the corpus hierarchy, and the values
 * stated on the gate's dimension (each among its `when`). Without it, a gate assumes no cancer and the gravest value.
 */
type GateSetting = {
  /** A measured clearance that crossed this drug’s label limit. */
  clearance?: number;
  cancer: string; parents?: ReadonlyMap<string, string>; values?: readonly string[];
  /** Groups of drugs of which the option gives one (intervention.ts `strategyAlternatives`): cabozantinib or vandetanib. */
  alternatives?: readonly (readonly string[])[];
  /** The option's drugs applied to the skin (`topicalDrugs`), which a gate on a systemic label does not read. */
  topical?: readonly string[];
  /** The decision option id, for route-specific labels such as topical fluorouracil (`ROUTE_LABELS`). */
  optionId?: string;
  /** The procedures the option gives (`optionProcedures`): melphalan by percutaneous hepatic perfusion (Wave 22D). */
  procedures?: readonly string[];
};

/** Of `found`, the drugs the option may replace with another of its alternatives outside `barred`, and that alternative. */
function replaceable(found: readonly string[], barred: readonly string[], setting?: GateSetting): { drug: string; by: string[] }[] {
  return found.flatMap(drug => {
    const group = setting?.alternatives?.find(g => g.includes(drug));
    const by = group?.filter(d => !barred.includes(d)) ?? [];
    return by.length ? [{ drug, by }] : [];
  });
}
const among = (list: readonly string[]) => (drugs: readonly string[]) => drugs.filter(d => list.includes(d));
/** Of `drugs`, those in `list` the option gives into the body, not on the skin. */
const systemicAmong = (list: readonly string[], setting?: GateSetting) => (drugs: readonly string[]) =>
  drugs.filter(d => list.includes(d) && !setting?.topical?.includes(d));
const hit = (list: readonly string[], severity: SafetySeverity) => (drugs: readonly string[]) => {
  const found = among(list)(drugs);
  return found.length ? { drugs: found, severity } : undefined;
};
// DailyMed, 2026-12-12. See DAILYMED_SETIDS in reproductive-safety.ts for the two labels.
// Bleomycin, Precautions: "Patients with creatinine clearance values of less than 50 mL/min should be treated
// with caution and their renal function should be carefully monitored during the administration of bleomycin."
const BLEOMYCIN_RENAL_BASIS = "The US bleomycin label warns that kidney impairment slows elimination. Check the exact creatinine clearance. Below 50 mL/min, monitor kidney function closely and review whether a lower dose is needed. Pneumonitis can progress to pulmonary fibrosis. Lung toxicity was more common in patients over 70.";
// DailyMed, 2026-12-12 (setid 9dd0e3f2-0938-4c57-8d09-040b5405b44f, Meitheal). The threshold is a serum creatinine; the
// stated band is a clearance, so neither band proves it is crossed. Below 30 mL/min the drug is held until it is known.
export const MITOMYCIN_RENAL_BASIS = "The US mitomycin label (Mitomycin for Injection, WARNINGS; DailyMed, setid 9dd0e3f2-0938-4c57-8d09-040b5405b44f, read 2026-12-12) says: \"Patients receiving mitomycin should be observed for evidence of renal toxicity. Mitomycin should not be given to patients with a serum creatinine greater than 1.7 mg percent.\" A milligram percent is a milligram per decilitre. Its boxed warning reports haemolytic uraemic syndrome with irreversible renal failure, most cases at doses of 60 mg or more. A creatinine clearance does not give the serum creatinine, so it is measured before the first dose: below 30 mL/min mitomycin is not started until the serum creatinine is known to be 1.7 mg/dL or lower, and from 30 to 59 mL/min it is checked before starting.";
// DailyMed, 2026-12-12 (Voranigo, setid 31405fee-55b7-4857-987e-2724ee76be84): 5.1 Hepatotoxicity and 8.7 Hepatic
// Impairment. The label sets no hepatic threshold for starting; severe impairment was not studied.
export const VORASIDENIB_HEPATIC_BASIS = "The US vorasidenib label (Voranigo; DailyMed, setid 31405fee-55b7-4857-987e-2724ee76be84, read 2026-12-12) warns (5.1): \"VORANIGO can cause hepatic transaminase elevations, which can lead to hepatic failure, hepatic necrosis, and autoimmune hepatitis.\" It says: \"Monitor liver laboratory tests (AST, ALT, GGT, total bilirubin and alkaline phosphatase) prior to the start of VORANIGO, every 2 weeks during the first 2 months of treatment, then monthly for the first 2 years of treatment, and as clinically indicated, with more frequent testing in patients who develop transaminase elevations.\" Under Hepatic Impairment (8.7) it recommends no dose adjustment for mild or moderate (Child-Pugh A or B) impairment and says \"The pharmacokinetics and safety of vorasidenib in patients with severe hepatic impairment (Child‑Pugh Class C) have not been studied.\" With liver function already impaired, the liver tests and the monitoring plan are reviewed before starting.";
// DailyMed, 2026-12-12 (Imbruvica, setid 0dfd0279-ff17-4ea9-89be-9803c71bab44): 2.4 Dosage Modifications for Use in
// Hepatic Impairment and 8.6 Hepatic Impairment, for adults with B-cell malignancies.
export const IBRUTINIB_HEPATIC_BASIS = "The US ibrutinib label (Imbruvica; DailyMed, setid 0dfd0279-ff17-4ea9-89be-9803c71bab44, read 2026-12-12) says, for adults with B-cell malignancies (8.6): \"Avoid use of IMBRUVICA in patients with severe hepatic impairment (Child-Pugh class C).\" and \"Reduce the recommended dose when administering IMBRUVICA to patients with mild or moderate hepatic impairment (Child-Pugh class A and B).\" Its dosage section (2.4) says: \"The recommended dosage is 140 mg daily for patients with mild hepatic impairment (Child-Pugh class A).\" and \"The recommended dosage is 70 mg daily for patients with moderate hepatic impairment (Child-Pugh class B).\" It asks to \"Monitor patients more frequently for adverse reactions of IMBRUVICA\". With severe hepatic impairment ibrutinib is not started; with lesser impairment the Child-Pugh class is confirmed and the dose set from it before starting.";

/**
 * Procedures by which melphalan is given into the liver with the HEPZATO KIT, by corpus procedure id. Isolated hepatic
 * perfusion (SCANDIUM) is an open operation that does not use the kit, so the kit's label does not speak for it.
 */
export const HEPATIC_DELIVERY_PROCEDURES: readonly string[] = ["percutaneous-hepatic-perfusion"];
/** The procedures an option gives, by the ids of its `procedure:` intervention keys, without qualifiers. */
export function optionProcedures(o: Pick<DecisionOption, "intervention">): string[] {
  return [...new Set(o.intervention.map(interventionKey).flatMap(k => {
    const m = /^procedure:([^()]+)/.exec(k);
    return m ? [m[1]] : [];
  }))];
}
/** The option gives melphalan by percutaneous hepatic perfusion (the HEPZATO KIT), read from its drugs and procedures. */
const hepaticDelivery = (drugs: readonly string[], setting?: GateSetting): boolean =>
  drugs.includes("melphalan") && !!setting?.procedures?.some(p => HEPATIC_DELIVERY_PROCEDURES.includes(p));
// DailyMed, 2026-12-12 (HEPZATO KIT, setid 4f83c8f7-4cc0-4219-88d5-7cfddce91198): boxed warning, 4 CONTRAINDICATIONS and
// 5.1 Peri-Procedural Complications. Each quotation is the label's.
export const HEPZATO_BASIS = "Melphalan given into the liver by percutaneous hepatic perfusion is the HEPZATO KIT, whose US label (DailyMed, setid 4f83c8f7-4cc0-4219-88d5-7cfddce91198, read 2026-12-12) carries a boxed warning: \"Severe peri-procedural complications including hemorrhage, hepatocellular injury, and thromboembolic events may occur via hepatic intra-arterial administration of HEPZATO.\" It contraindicates the kit (section 4) in patients with \"Active intracranial metastases or brain lesions with a propensity to bleed\"; \"Liver failure, portal hypertension, or known varices at risk for bleeding\"; \"Uncorrectable coagulopathy\"; and \"Inability to safely undergo general anesthesia, including active cardiac conditions including, but not limited to, unstable coronary syndromes (unstable or severe angina or myocardial infarction), worsening or new-onset congestive heart failure, significant arrhythmias, or severe valvular disease\". Under Peri-Procedural Complications (5.1) it says: \"Administration of HEPZATO requires general anesthesia and extracorporeal bypass of circulation which may cause life threatening or fatal adverse effects.\"; \"Due to the risk of bleeding, do not use in patients with uncorrectable coagulopathies\"; and \"Discontinue anticoagulation with warfarin or other oral anticoagulants prior to the procedure; resume when hemostasis has been restored after the procedure, provided no bleeding complications have been observed.\" A stated fact that meets one of these contraindications rules the procedure out; one that may meet it holds the procedure until the interventional, anaesthetic and treating teams have reviewed it.";
/** Prophylactic anticoagulation with a BTK inhibitor: the BTK inhibitor labels name anticoagulants without a dose. */
export const BLEEDING_PROPHYLACTIC_BASIS = `The US labels of the BTK inhibitors warn of serious and fatal haemorrhage and say anticoagulant or antithrombotic agents add to the bleeding risk, without limiting that to a treatment dose (DailyMed, read 2026-12-12). ${BTK_BLEEDING_LABEL_QUOTES} With a prophylactic dose of an anticoagulant, the added bleeding risk is reviewed with the treating team before starting, and the patient is monitored for bleeding. A warning, not a hold.`;


/**
 * A gate of reproductive-safety.ts, as a drug gate: the finding that module gives for these drugs and the stated values,
 * with its own severity and detail. One module decides; this one only carries the finding to the board.
 */
const reproductive = (gate: ReproductiveGateId) => (drugs: readonly string[], setting?: GateSetting) => {
  const found = gate === "cyp2d6-tamoxifen"
    ? cyp2d6Alerts(drugs, { cyp2d6Comedication: (setting?.values ?? ["strong-inhibitor"]) as Situation["cyp2d6Comedication"] })
    : pregnancyAlerts(drugs, { pregnancyStatus: (setting?.values ?? ["pregnant"]) as Situation["pregnancyStatus"] }, setting?.optionId ? { optionId: setting.optionId } : undefined);
  const a = found.find(x => x.gate === gate);
  return a ? { drugs: a.drugs.map(d => (d === "fluorouracil-topical" ? "fluorouracil" : d)), severity: a.severity, note: a.detail } : undefined;
};
/** The basis reproductive-safety.ts gives for a gate, with the sources it cites for a drug that trips it. */
function reproductiveBasis(gate: ReproductiveGateId, drug: string): string {
  if (gate === "pregnancy-fetal-harm") return `${PREGNANCY_FETAL_HARM_BASIS} Each drug's US label was read on DailyMed (reproductive-safety.ts names the label read for each).`;
  if (gate === "pregnancy-label-no-statement") return `${PREGNANCY_NO_STATEMENT_BASIS} Each drug's US label was read on DailyMed (reproductive-safety.ts quotes its pregnancy section).`;
  if (gate === "pregnancy-label-unchecked") return PREGNANCY_UNCHECKED_BASIS;
  const a = (gate === "cyp2d6-tamoxifen" ? cyp2d6Alerts([drug], { cyp2d6Comedication: ["strong-inhibitor"] }) : pregnancyAlerts([drug], { pregnancyStatus: ["pregnant"] }))
    .find(x => x.gate === gate)!;
  return gate === "cyp2d6-tamoxifen"
    ? `${a.basis} Sources: ${a.sources.map(x => x.label).join("; ")}.`
    : `${a.basis} Each drug's US label was read on DailyMed (reproductive-safety.ts names the label read for each).`;
}

/** The pregnancy gates, which read every drug the option may give: its own and every backbone its trials allowed. */
const PREGNANCY_GATES: readonly SafetyGateId[] = ["pregnancy-contraindicated", "pregnancy-fetal-harm", "pregnancy-label-no-statement", "pregnancy-label-unchecked"];

/** Nilotinib's QT label wording, for its hold above 480 ms (Tasigna; DailyMed, setid 6093952a-5248-45cb-ad17-33716a411146, read 2026-12-12). */
const NILOTINIB_QT = "the nilotinib label (Tasigna) carries a boxed warning (\"Tasigna prolongs the QT interval.\"), says under CONTRAINDICATIONS \"Tasigna is contraindicated in patients with hypokalemia, hypomagnesemia, or long QT syndrome\", asks to \"Obtain ECGs to monitor the QTc at baseline, seven days after initiation, and periodically thereafter, and following any dose adjustments\", and, in its dose-adjustment table for ECGs with a QTc greater than 480 msec, says \"Withhold Tasigna, and perform an analysis of serum potassium and magnesium\": not started at this QTc before electrolytes, other QT-prolonging medicines and a repeat ECG are reviewed";

const TOPICAL_FLUOROURACIL_BASIS = "Fluorouracil cream is applied to the skin, and its US label (Efudex, cream and solution; DailyMed, setid 35de1c1c-bef5-46c5-b6f8-ea032147411c, read 2026-12-12) is the one that applies, not the injection's. It says: \"EFUDEX should not be used in patients with dihydropyrimidine dehydrogenase (DPD) enzyme deficiency\", and reports one case of life-threatening systemic toxicity with the topical use of the 5% cream in a patient with DPD enzyme deficiency. It asks for no DPYD test before the cream is used and does not grade the deficiency: with a stated poor metaboliser status the cream is not offered, and with an intermediate one the board warns.";

const PEMETREXED_BASIS = "The US pemetrexed label says: \"Do not administer Pemetrexed Injection if the creatinine clearance is less than 45 mL/min\" (Cockcroft-Gault), and withholds it until clearance is 45 mL/min or more (DailyMed, setid 7ac04ab7-7f8c-46ce-ab56-a7a08cd02ab3, read 2026-12-12). The interaction table (src/data/interactions.ts) records the same floor: \"Not recommended for CrCl below 45.\"";

const SITUATION_GATES: readonly DrugGate[] = [
  ...organScreen.bandGates,
  ...labelRenalGates.map(({ review, ...gate }): DrugGate => ({ ...gate, match: (drugs, setting) => review(drugs, setting?.values, setting?.alternatives) })),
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
    id: "bleomycin-renal", kind: "contraindication", dimension: "renalFunction", when: ["crcl-30-to-59", "crcl-under-30"],
    match: hit(["bleomycin"], "warning"),
    basis: BLEOMYCIN_RENAL_BASIS,
  },
  {
    id: "ifosfamide-renal", kind: "contraindication", dimension: "renalFunction", when: ["crcl-30-to-59", "crcl-under-30"],
    match: hit(["ifosfamide"], "warning"),
    basis: "The US ifosfamide label (IFEX, sections 5.2 and 5.3) identifies impaired kidney function as a risk factor for kidney damage and encephalopathy. Review kidney function before treatment and monitor for confusion during and after treatment. Give mesna and hydration to reduce the risk of haemorrhagic cystitis.",
  },
  {
    id: "mitomycin-renal", kind: "contraindication", dimension: "renalFunction", when: ["crcl-30-to-59", "crcl-under-30"],
    match: (drugs, setting) => {
      if (!drugs.includes("mitomycin")) return undefined;
      const severe = !setting?.values || setting.values.every(v => v === "crcl-under-30");
      return severe
        ? { drugs: ["mitomycin"], severity: "hold", note: "the label says mitomycin should not be given with a serum creatinine greater than 1.7 mg/dL: not started until the serum creatinine is measured" }
        : { drugs: ["mitomycin"], severity: "warning", note: "the label says mitomycin should not be given with a serum creatinine greater than 1.7 mg/dL: measure it before the first dose" };
    },
    basis: MITOMYCIN_RENAL_BASIS,
  },
  {
    id: "pemetrexed-renal", kind: "contraindication", dimension: "renalFunction", when: ["crcl-30-to-59", "crcl-under-30"],
    match: (drugs, setting) => {
      if (!drugs.includes("pemetrexed")) return undefined;
      if (setting?.clearance !== undefined) return { drugs: ["pemetrexed"], severity: "hold", note: "the measured clearance is below the label’s minimum for treatment" };
      const severe = !setting?.values || setting.values.every(v => v === "crcl-under-30");
      return severe
        ? { drugs: ["pemetrexed"], severity: "hold", note: "a clearance below 30 mL/min is under the label's floor of 45 mL/min: not given until it is 45 or more" }
        : { drugs: ["pemetrexed"], severity: "warning", note: "the band of 30 to 59 mL/min straddles the label's floor of 45 mL/min: measure the clearance before the first dose" };
    },
    basis: PEMETREXED_BASIS,
  },
  {
    // Methotrexate's own renal label (December 2026): below 90 mL/min its elimination is reduced, and it can cause
    // irreversible acute renal failure. A measured clearance from 60 to 89 mL/min warns too (`LABEL_RENAL_RULES`).
    id: "methotrexate-renal", kind: "contraindication", dimension: "renalFunction", when: ["crcl-30-to-59", "crcl-under-30"],
    match: (drugs, setting) => {
      const m = methotrexateRenalLite(drugs, setting?.values);
      if (!m) return undefined;
      return {
        ...m,
        note: m.severity === "hold"
          ? "the label says methotrexate elimination is reduced below a clearance of 90 mL/min and that it can cause irreversible acute renal failure: not started until a renal and oncology review"
          : "the label says methotrexate elimination is reduced below a clearance of 90 mL/min: review the dose, hydration and monitoring with the measured clearance before starting",
      };
    },
    basis: METHOTREXATE_RENAL_BASIS,
  },
  {
    id: "cardiac-lvef", kind: "contraindication", dimension: "cardiacFunction", when: ["lvef-reduced"],
    match: hit([...ANTHRACYCLINES, ...HER2_DIRECTED], "hold"),
    basis: CARDIAC_LVEF_BASIS,
  },
  {
    id: "cardiac-lvef-labelled", kind: "contraindication", dimension: "cardiacFunction", when: ["lvef-reduced"],
    match: hit(CARDIAC_LVEF_LABELLED_DRUGS, "warning"),
    basis: CARDIAC_LVEF_LABELLED_BASIS,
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
  ...HEPATIC_FITNESS_GATES,
  {
    // Vorasidenib's own hepatotoxicity warning (Wave 21C). A contraindication-kind gate, so the fitness gates above,
    // which share the dimension, do not silence it.
    id: "vorasidenib-hepatic", kind: "contraindication", dimension: "hepaticFunction", when: ["moderately-impaired", "severely-impaired"],
    match: (drugs, setting) => {
      if (!drugs.includes("vorasidenib")) return undefined;
      const severe = setting?.values?.every(v => v === "severely-impaired") ?? true;
      return {
        drugs: ["vorasidenib"], severity: "warning",
        note: severe
          ? "the label warns of hepatotoxicity, including hepatic failure, and says its safety in severe (Child-Pugh C) hepatic impairment has not been studied: review the liver tests and plan their monitoring before starting"
          : "the label warns of hepatotoxicity, including hepatic failure, and asks for liver tests before the first dose and every 2 weeks for the first 2 months: review them before starting",
      };
    },
    basis: VORASIDENIB_HEPATIC_BASIS,
  },
  {
    // Ibrutinib's own hepatic dosing (Wave 22D). A contraindication-kind gate, so the fitness gates above do not silence it.
    id: "ibrutinib-hepatic", kind: "contraindication", dimension: "hepaticFunction", when: ["moderately-impaired", "severely-impaired"], systemicOnly: true,
    match: (drugs, setting) => {
      if (!drugs.includes("ibrutinib")) return undefined;
      return setting?.values?.every(v => v === "severely-impaired") ?? true
        ? { drugs: ["ibrutinib"], severity: "hold", note: "the label says to avoid ibrutinib in severe (Child-Pugh C) hepatic impairment: not started until the hepatic impairment has been reviewed" }
        : { drugs: ["ibrutinib"], severity: "warning", note: "the label reduces the dose in mild or moderate hepatic impairment, to 140 mg daily in Child-Pugh A and 70 mg daily in Child-Pugh B, and says to avoid it in severe (Child-Pugh C) impairment: confirm the Child-Pugh class and set the dose before starting" };
    },
    basis: IBRUTINIB_HEPATIC_BASIS,
  },
  // Melphalan by percutaneous hepatic perfusion: the HEPZATO KIT label's contraindications (Wave 22D). One gate per
  // dimension, each with its own id, so that none silences another and the browser mirror pairs them by id.
  {
    id: "hepatic-perfusion-liver", kind: "contraindication", dimension: "hepaticFunction", when: ["severely-impaired"],
    match: (drugs, setting) => (hepaticDelivery(drugs, setting)
      ? { drugs: ["melphalan"], severity: "hold", note: "the HEPZATO KIT label contraindicates percutaneous hepatic perfusion in liver failure or portal hypertension: not started until the liver function has been reviewed" }
      : undefined),
    basis: HEPZATO_BASIS,
  },
  {
    id: "hepatic-perfusion-varices", kind: "contraindication", dimension: "varicesBleedingRisk", when: ["unscreened", "untreated-high-risk-or-recent-bleed"],
    match: (drugs, setting) => {
      if (!hepaticDelivery(drugs, setting)) return undefined;
      return setting?.values?.every(v => v === "untreated-high-risk-or-recent-bleed") ?? true
        ? { drugs: ["melphalan"], severity: "contraindicated", note: "the HEPZATO KIT label contraindicates percutaneous hepatic perfusion with known varices at risk for bleeding" }
        : { drugs: ["melphalan"], severity: "hold", note: "the HEPZATO KIT label contraindicates percutaneous hepatic perfusion with known varices at risk for bleeding: not started until varices have been assessed" };
    },
    basis: HEPZATO_BASIS,
  },
  {
    id: "hepatic-perfusion-anticoagulation", kind: "contraindication", dimension: "anticoagulation", when: ["none", "prophylactic", "therapeutic"],
    match: (drugs, setting) => (hepaticDelivery(drugs, setting) && (!setting?.values || setting.values.includes("therapeutic"))
      ? { drugs: ["melphalan"], severity: "hold", note: "the HEPZATO KIT label says to stop warfarin or other oral anticoagulants before the procedure, which carries a boxed warning of haemorrhage: not started until the anticoagulant has been reviewed with the treating team" }
      : undefined),
    basis: HEPZATO_BASIS,
  },
  {
    id: "hepatic-perfusion-bleeding", kind: "contraindication", dimension: "bleedingRisk", when: ["standard", "high"],
    match: (drugs, setting) => (hepaticDelivery(drugs, setting) && (!setting?.values || setting.values.includes("high"))
      ? { drugs: ["melphalan"], severity: "hold", note: "the HEPZATO KIT label contraindicates percutaneous hepatic perfusion with uncorrectable coagulopathy and warns of peri-procedural haemorrhage: not started until the bleeding risk has been assessed and any coagulopathy corrected" }
      : undefined),
    basis: HEPZATO_BASIS,
  },
  {
    id: "hepatic-perfusion-cardiac", kind: "contraindication", dimension: "cardiacFunction", when: ["lvef-reduced"],
    match: (drugs, setting) => (hepaticDelivery(drugs, setting)
      ? { drugs: ["melphalan"], severity: "hold", note: "percutaneous hepatic perfusion needs general anaesthesia, and the HEPZATO KIT label contraindicates it where that cannot be given safely, including worsening or new-onset heart failure: not started until a cardiac and anaesthetic review" }
      : undefined),
    basis: HEPZATO_BASIS,
  },
  {
    id: "hepatic-perfusion-cns", kind: "contraindication", dimension: "cnsMetastasisStatus", when: ["active-untreated", "active-progressing", "leptomeningeal"],
    match: (drugs, setting) => {
      if (!hepaticDelivery(drugs, setting)) return undefined;
      return setting?.values?.every(v => v === "active-untreated" || v === "active-progressing") ?? true
        ? { drugs: ["melphalan"], severity: "contraindicated", note: "the HEPZATO KIT label contraindicates percutaneous hepatic perfusion with active intracranial metastases" }
        : { drugs: ["melphalan"], severity: "hold", note: "the HEPZATO KIT label contraindicates percutaneous hepatic perfusion with active intracranial metastases or brain lesions with a propensity to bleed: not started until the intracranial disease has been reviewed" };
    },
    basis: HEPZATO_BASIS,
  },
  {
    id: "varices-bleeding", kind: "contraindication", dimension: "varicesBleedingRisk", when: ["unscreened", "untreated-high-risk-or-recent-bleed"],
    match: hit(ANTI_VEGF, "hold"),
    basis: "Bleeding, including variceal bleeding, is a labelled risk of drugs that block VEGF. IMbrave150, the trial behind atezolizumab with bevacizumab in liver cancer, required an upper endoscopy and treatment of varices at bleeding risk before enrolment. Varices not yet assessed, or at high risk and untreated, are assessed and managed before such a drug is started.",
  },
  {
    id: "dpyd-deficiency", kind: "contraindication", dimension: "dpydStatus", when: ["poor-metaboliser"],
    match: (drugs, setting) => {
      const found = systemicAmong(FLUOROPYRIMIDINES, setting)(drugs);
      return found.length ? { drugs: found, severity: "contraindicated" } : undefined;
    },
    basis: "Dihydropyrimidine dehydrogenase (DPD) inactivates fluorouracil and capecitabine. With complete DPD deficiency the drugs accumulate and can cause severe or fatal toxicity, and the European Medicines Agency contraindicates them.",
  },
  {
    id: "dpyd-deficiency", kind: "contraindication", dimension: "dpydStatus", when: ["intermediate-metaboliser"],
    match: (drugs, setting) => {
      const found = systemicAmong(FLUOROPYRIMIDINES, setting)(drugs);
      return found.length ? { drugs: found, severity: "warning" } : undefined;
    },
    basis: "Dihydropyrimidine dehydrogenase (DPD) inactivates fluorouracil and capecitabine. With partial DPD deficiency, pharmacogenetic guidelines (CPIC) and the European Medicines Agency advise a reduced starting dose, increased if tolerated; the trials' doses assume normal DPD activity.",
  },
  {
    // Fluorouracil cream, read on its own label rather than the injection's.
    id: "dpyd-deficiency", kind: "contraindication", dimension: "dpydStatus", when: ["poor-metaboliser", "intermediate-metaboliser"],
    match: (drugs, setting) => {
      const found = drugs.filter(d => FLUOROPYRIMIDINES.includes(d) && setting?.topical?.includes(d));
      if (!found.length) return undefined;
      return setting?.values?.every(v => v === "poor-metaboliser")
        ? { drugs: found, severity: "contraindicated", note: "the fluorouracil is a cream, and its label says it should not be used with DPD enzyme deficiency" }
        : { drugs: found, severity: "warning", note: "the fluorouracil is a cream; its label says it should not be used with DPD enzyme deficiency and does not say whether that includes partial deficiency, so this is discussed with the prescriber before the cream is used" };
    },
    basis: TOPICAL_FLUOROURACIL_BASIS,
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
    basis: "Ribociclib, vandetanib, quizartinib, revumenib and pacritinib prolong the QT interval, and their US labels do not start treatment above a baseline corrected QT (DailyMed, read 2026-12-12). Kisqali: \"Initiate treatment with KISQALI only in patients with QTcF values less than 450 ms\"; Caprelsa: \"Do not start CAPRELSA treatment in patients whose QTcF interval is greater than 450 ms\"; Vanflyta: \"Do not initiate treatment with VANFLYTA or escalate the VANFLYTA dose if the QT interval corrected by Fridericia's formula (QTcF) is greater than 450 ms\"; Vonjo: \"Avoid use of VONJO in patients with a baseline QTc of >480 msec.\" Revuforj: \"Do not initiate REVUFORJ in patients with QTcF > 450 msec.\" (DailyMed, setid 6eb3cdbc-0e74-477d-82d6-3bb172d3f63f, read 2026-12-24). A QTc above 480 ms is above every one of these limits, so it bars starting any of them. Electrolytes and other QT-prolonging medicines are reviewed and the ECG repeated before one is considered.",
  },
  {
    id: "qt-prolongation", kind: "contraindication", dimension: "baselineQtc", when: ["qtc-over-480"],
    match: drugs => {
      const found = among(QT_MONITORED)(drugs);
      if (!found.length) return undefined;
      const note = interactionNote(found, { baselineQtc: ["qtc-over-480"] }, "qt-prolongation");
      // Nilotinib is held (Wave 18I): its label withholds it above 480 ms on treatment and contraindicates long QT syndrome.
      return found.includes("nilotinib")
        ? { drugs: found, severity: "hold", note: [NILOTINIB_QT, note].filter(Boolean).join("; ") }
        : { drugs: found, severity: "warning", note };
    },
    basis: "These drugs prolong the QT interval: a warning on their US label, or a known or possible risk on the CredibleMeds list (the interaction table, src/data/interactions.ts). With a corrected QT already above 480 ms, electrolytes, other QT-prolonging medicines and ECG monitoring need review before starting. Nilotinib is held, not only warned: the Tasigna label carries a boxed warning for QT prolongation and sudden deaths, contraindicates it with hypokalaemia, hypomagnesaemia or long QT syndrome, and withholds it when the QTc is above 480 ms on treatment (DailyMed, read 2026-12-12); it sets no starting threshold of its own.",
  },
  {
    id: "hbv-reactivation", kind: "contraindication", dimension: "hbvStatus", systemicOnly: true, when: ["hbsag-positive", "resolved-anti-hbc-positive"],
    match: hit(ANTI_CD20, "hold"),
    basis: "Anti-CD20 antibodies carry a boxed warning for hepatitis B reactivation, which can cause fulminant hepatitis, in people with current or resolved infection. Antiviral prophylaxis is started before the antibody, and the liver monitored; without it, the antibody is not started.",
  },
  {
    id: "hbv-reactivation", kind: "contraindication", dimension: "hbvStatus", systemicOnly: true, when: ["hbsag-positive", "resolved-anti-hbc-positive"],
    match: hit(HBV_LABELLED, "warning"),
    basis: "The US labels of the CAR T-cell products, acalabrutinib, zanubrutinib, ibrutinib and daratumumab name hepatitis B reactivation, which can cause fulminant hepatitis, hepatic failure and death; the CAR T-cell labels ask for HBV screening before cells are collected. The ruxolitinib and momelotinib labels report rising hepatitis B viral load in chronic infection on JAK inhibitors, and the ruxolitinib label asks about past hepatitis B before treatment. With current or past infection (surface antigen, or core antibody alone), a clinician experienced in hepatitis B plans antiviral prophylaxis or monitoring of HBV DNA and liver tests before treatment starts.",
  },
  {
    id: "hbv-reactivation", kind: "contraindication", dimension: "hbvStatus", systemicOnly: true, when: ["hbsag-positive"],
    match: drugs => {
      const found = systemic(drugs).filter(d => !HORMONAL.includes(d));
      return found.length ? { drugs: found, severity: "warning" } : undefined;
    },
    basis: "With chronic hepatitis B (surface antigen positive), the ASCO provisional clinical opinion (Hwang and colleagues, J Clin Oncol 2020) advises antiviral prophylaxis for anyone receiving any systemic anticancer therapy other than hormonal therapy alone, through treatment and for at least 12 months after it, with care coordinated with a clinician experienced in hepatitis B.",
  },
  {
    id: "hbv-reactivation", kind: "contraindication", dimension: "hbvStatus", systemicOnly: true, when: ["resolved-anti-hbc-positive"],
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
  ...statedCyp3a4Gates(CYP3A4_INDUCER_TARGETS, CYP3A4_INHIBITOR_TARGETS,
    (drugs, value, cancer) => interactionNote(drugs, { cyp3a4Comedication: [value], cancer }, "drug-interaction-cyp3a4")),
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
    id: "pregnancy-label-no-statement", kind: "contraindication", dimension: "pregnancyStatus", when: ["pregnant"],
    match: reproductive("pregnancy-label-no-statement"), basis: reproductiveBasis("pregnancy-label-no-statement", "ruxolitinib"),
  },
  {
    id: "pregnancy-label-unchecked", kind: "contraindication", dimension: "pregnancyStatus", when: ["pregnant"],
    match: reproductive("pregnancy-label-unchecked"), basis: reproductiveBasis("pregnancy-label-unchecked", ""),
  },
  {
    id: "cyp2d6-tamoxifen", kind: "contraindication", dimension: "cyp2d6Comedication", when: ["strong-inhibitor", "moderate-inhibitor"],
    match: reproductive("cyp2d6-tamoxifen"), basis: reproductiveBasis("cyp2d6-tamoxifen", "tamoxifen"),
  },
  // Anticoagulation and bleeding risk (Wave 19B). Each acts when the stated values include the one it names, and warns.
  {
    id: "bleeding-anticoagulation", kind: "contraindication", dimension: "anticoagulation", when: ["none", "prophylactic", "therapeutic"],
    match: (drugs, setting) => (setting?.values && !setting.values.includes("therapeutic") ? undefined : hit(BLEEDING_LABELLED, "warning")(drugs)),
    basis: BLEEDING_ANTICOAGULATION_BASIS,
  },
  {
    // A prophylactic dose with a BTK inhibitor (Wave 22D); a treatment dose is the gate above's. Not pacritinib, whose
    // label does not name anticoagulants.
    id: "bleeding-anticoagulation-prophylactic", kind: "contraindication", dimension: "anticoagulation", when: ["none", "prophylactic", "therapeutic"],
    match: (drugs, setting) => {
      const values = setting?.values ?? ["prophylactic"];
      if (!values.includes("prophylactic") || values.includes("therapeutic")) return undefined;
      const found = among(BTK_INHIBITORS)(drugs);
      return found.length ? { drugs: found, severity: "warning", note: "the BTK inhibitor labels say anticoagulant or antithrombotic agents add to the risk of serious bleeding, and do not limit that to a treatment dose: review the anticoagulant with the treating team and monitor for bleeding" } : undefined;
    },
    basis: BLEEDING_PROPHYLACTIC_BASIS,
  },
  {
    id: "bleeding-high-risk", kind: "contraindication", dimension: "bleedingRisk", when: ["standard", "high"],
    match: (drugs, setting) => (setting?.values && !setting.values.includes("high") ? undefined : hit(BLEEDING_HIGH_RISK_LABELLED, "warning")(drugs)),
    basis: BLEEDING_HIGH_RISK_BASIS,
  },
  ...FITNESS_GATES,
];

// Atomic label conditions belong in the registry and proof source, but are not Situation dimensions.
type LabelGate = Omit<DrugGate, "dimension"> & { dimension: LabelSpecificDimension };
export const SAFETY_GATES: readonly (DrugGate | LabelGate)[] = [
  ...SITUATION_GATES,
  ...LABEL_SPECIFIC_SAFETY_RULES.flatMap(rule => rule.anyOf.map((condition): LabelGate => ({
    id: rule.gate, kind: "contraindication", dimension: condition.atom, systemicOnly: true,
    when: "values" in condition ? condition.values : [`${condition.comparator} ${condition.cutoff} ${condition.unit}`],
    match: hit(rule.drugs, rule.severity), basis: rule.basis,
  }))),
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


/** Every Situation dimension a safety gate reads. Atomic measurements are screened separately. */
export const SAFETY_DIMENSIONS: readonly Dimension[] = [...new Set<Dimension>([...SITUATION_GATES.map(g => g.dimension), "anc", "platelets", ...DDI_EXPOSURES, "specimenSource", "pdl1Assay", "resectability"])];

/** Resectability values that rule out an operation: locally advanced here means unresectable (situation.ts). */
const UNRESECTABLE: readonly string[] = UNRESECTABLE_LITE;


// ---------------------------------------------------------------------------------------------------------------------
// Facts in words
// ---------------------------------------------------------------------------------------------------------------------

/**
 * The words the board prints for a stated fact, so that no detail names a schema dimension or value id (Eval v9,
 * `v9-no-internal-ids-on-board`). The structured `dimension` and `values` of an alert keep the ids.
 */
const FACT_WORDS: { readonly [D in Dimension]?: { name: string; values?: { readonly [value: string]: string } } } = {
  checkpointEligibility: { name: "eligibility for a checkpoint inhibitor" },
  renalFunction: { name: "creatinine clearance", values: { "crcl-60-or-higher": "60 mL/min or higher", "crcl-30-to-59": "30 to 59 mL/min", "crcl-under-30": "below 30 mL/min" } },
  cardiacFunction: { name: "left ventricular ejection fraction", values: { "lvef-preserved": "preserved", "lvef-reduced": "reduced" } },
  baselineNeuropathy: { name: "peripheral neuropathy before treatment", values: { "none-or-grade-1": "none or grade 1", "grade-2-or-higher": "grade 2 or worse" } },
  priorIld: { name: "interstitial lung disease or pneumonitis", values: { none: "none", "history-of-ild": "a history of it" } },
  hepaticFunction: { name: "liver function" },
  anc: { name: "absolute neutrophil count" },
  platelets: { name: "platelet count" },
  varicesBleedingRisk: { name: "varices", values: { "screened-and-managed": "screened and managed", unscreened: "not yet screened", "untreated-high-risk-or-recent-bleed": "untreated at high risk, or a recent variceal bleed" } },
  dpydStatus: { name: "DPYD status" },
  ugt1a1Genotype: { name: "UGT1A1 genotype", values: { "not-homozygous-28": "not homozygous for UGT1A1*28", "homozygous-28": "homozygous for UGT1A1*28" } },
  baselineQtc: { name: "baseline QTc", values: { "qtc-480-or-below": "480 ms or below", "qtc-over-480": "above 480 ms" } },
  hbvStatus: { name: "hepatitis B status", values: { "not-infected": "not infected", "hbsag-positive": "surface antigen positive", "resolved-anti-hbc-positive": "past infection (core antibody positive, surface antigen negative)", "on-antiviral-prophylaxis": "on antiviral prophylaxis" } },
  immuneHistory: { name: "immune history", values: { none: "none", "solid-organ-transplant": "a solid-organ transplant", "active-autoimmune-disease": "active autoimmune disease" } },
  cyp3a4Comedication: { name: "CYP3A4 co-medication", values: { none: "none", "strong-inhibitor": "a strong CYP3A4 inhibitor", "moderate-inhibitor": "a moderate CYP3A4 inhibitor", "strong-inducer": "a strong CYP3A4 inducer" } },
  cyp2d6Comedication: { name: "CYP2D6 co-medication" },
  pregnancyStatus: { name: "pregnancy" },
  treatmentFitness: { name: "fitness for treatment" },
  performanceStatus: { name: "performance status", values: { "0-1": "0 to 1", "2": "2", "3-4": "3 to 4" } },
  resectability: { name: "resectability", values: { resectable: "resectable", borderline: "borderline resectable", "locally-advanced": "locally advanced", metastatic: "metastatic" } },
  specimenSource: { name: "specimen tested", values: { tissue: "tissue", "plasma-ctdna-negative-tissue-untested": "a negative plasma ctDNA test with tissue untested" } },
  pdl1Assay: { name: "PD-L1 assay", values: { "22c3": "22C3", "28-8": "28-8", sp142: "SP142", sp263: "SP263" } },
  anticoagulation: { name: "anticoagulation", values: { none: "none", prophylactic: "a prophylactic dose", therapeutic: "a therapeutic dose" } },
  bleedingRisk: { name: "bleeding risk" },
  myelomaFrailty: { name: "frailty" },
  platinumFitness: { name: "cisplatin fitness" },
  driverAlteration: { name: "EGFR or ALK driver", values: { "no-egfr-alk": "no EGFR or ALK alteration" } },
  brafV600: { name: "BRAF V600 status" },
  esr1Mutation: { name: "ESR1 mutation status" },
  pi3kAktPten: { name: "PI3K, AKT or PTEN status" },
  hrrAlteration: { name: "HRR alteration status" },
  tumourBrca: { name: "tumour BRCA status" },
  rasStatus: { name: "RAS status" },
  brafStatus: { name: "BRAF status" },
  mismatchRepair: { name: "mismatch repair status" },
  flt3Status: { name: "FLT3 status" },
  mgmtMethylation: { name: "MGMT methylation" },
};

/** A dimension in words: `renalFunction` is "creatinine clearance". */
export function safetyFactName(d: Dimension): string {
  return FACT_WORDS[d]?.name ?? midSentence(dimensionLabel(d));
}
/** A label begun with a capital, for use mid-sentence: "Wild type" is "wild type"; "ROS1 rearrangement" is kept. */
const midSentence = (w: string) => (/^[A-Z][a-z]/.test(w) ? w.charAt(0).toLowerCase() + w.slice(1) : w);
/** A stated value in words: `crcl-30-to-59` is "30 to 59 mL/min", `wild-type` is "wild type". */
const factValue = (d: Dimension, v: string): string => FACT_WORDS[d]?.values?.[v] ?? midSentence(dimensionValueLabel(d, v));
/** A stated value in words, for a caller that names the test itself (pretreatment-screens.ts). */
export const safetyFactValue = (d: Dimension, v: string): string => factValue(d, v);
/** A stated fact in words: "creatinine clearance stated as 30 to 59 mL/min or below 30 mL/min". */
export function safetyFact(d: Dimension, values: readonly string[]): string {
  return `${safetyFactName(d)} stated as ${values.map(v => factValue(d, v)).join(" or ")}`;
}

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
    const fact = safetyFact(d, values);
    const said = fact.charAt(0).toUpperCase() + fact.slice(1);
    // A moderate inhibitor is screened only for the drugs whose label was read for that strength.
    const unscreened = d === "cyp3a4Comedication" && values.includes("moderate-inhibitor")
      ? [...new Set(model.options.flatMap(o => safetyRegimens(o).flat()))]
        .filter(x => CYP3A4_INHIBITOR_TARGETS.includes(x) && !MODERATE_CYP3A4.some(r => r.drug === x)).sort() : [];
    return {
      dimension: d, values, screened,
      note: screened
        ? `${said} was given, but no option of "${model.title}" is written on it, so the evidence did not weigh it. The safety gates checked it against each option's drugs; see the contraindications.`
          + (unscreened.length ? ` They did not check ${unscreened.join(", ")} at this strength, so ask a pharmacist about ${unscreened.length === 1 ? "it" : "them"}.` : "")
        : `${said} was given, but no option of "${model.title}" is written on it, so neither the evidence nor any safety gate weighed it. The answer holds whatever it is; a clinician must judge whether it changes anything.`,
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
  context: SafetyContext = {},
): SafetyAlert[] {
  const atoms = safetyAtoms(context);
  const parents = g.cancerParents;
  const rows = new Map((evaluations ?? evaluateDecision(g, model, patient, context)).map(e => [e.id, e]));
  const lowClearance = organScreen.clearance("cisplatin-renal", context.atoms?.creatinineClearanceMlMin)?.values.length;
  // A measured risk and its stated band are one fact. Keep this projection out of evidence eligibility.
  const measured = measuredSafetyFacts(context.atoms ?? {}, patient);
  const safetyPatient: Situation = { ...patient, ...measured.facts };
  return model.options.flatMap(o => {
    const row = rows.get(o.id);
    // Measured cisplatin unfitness is an atomic exclusion, so evidenceEligibility alone
    // would hide its own alert. Recheck only the option's declared criteria in this case.
    // An unrelated situation, prior-line or trial criterion must still close the option.
    let open = !row || evidenceEligibility(row) !== "ineligible";
    if (!open && row?.situationEligibility && ((lowClearance && optionDrugs(o).includes("cisplatin")) ||
        (measured.facts.baselineNeuropathy && isPenileTip(model.situation.cancer, optionDrugs(o))))) {
      open = evidenceEligibility({ ...row, criteria: optionCriteria(o, context) }) !== "ineligible";
    }
    const alerts = screenedAlerts(model, o, safetyPatient, open, parents, atoms, measured, g);
    if (open && context.atoms) {
      for (const f of measuredDrugFindings(optionDrugs(o), patient, context.atoms, strategyAlternatives(o.intervention))) {
        const qt = f.gate === "qtc-measured" || f.gate === "qtc-implausible";
        alerts.push({
          option: o.id, gate: qt ? "qt-prolongation" : "cisplatin-cumulative", kind: "contraindication", severity: f.severity,
          dimension: qt ? "baselineQtc" : "priorCisplatinMgM2", values: [String(f.value)], drugs: f.drugs,
          deferredToModel: false, detail: f.detail, basis: f.basis,
        });
      }
      const backbones = o.coAdministered?.length ? safetyRegimens(o) : [];
      const radiation = mediastinalRadiotherapyFinding(optionDrugs(o), context.atoms, backbones);
      if (radiation) {
        const { value, ...finding } = radiation;
        alerts.push({ ...finding, option: o.id, kind: "contraindication", values: [String(value)], deferredToModel: false });
      }
      const pfi = platinumFreeIntervalFinding(optionDrugs(o), backbones, context.atoms);
      if (pfi) {
        alerts.push({
          option: o.id, gate: pfi.gate, kind: "contraindication", severity: pfi.severity, dimension: "platinumFreeMonths",
          values: [String(pfi.value)], drugs: pfi.drugs, deferredToModel: false, detail: pfi.detail, basis: pfi.basis,
        });
      }
      // The cumulative anthracycline dose holds a further course on the board as in the plan (December 2026).
      const cumulative = anthracyclineCumulative(optionDrugs(o), context.atoms);
      if (cumulative) {
        alerts.push({
          option: o.id, gate: "anthracycline-cumulative", kind: "contraindication", severity: cumulative.severity, dimension: cumulative.atom,
          values: [String(cumulative.value)], drugs: cumulative.drugs, deferredToModel: false, detail: cumulative.detail, basis: cumulative.basis,
        });
      }
    }
    return alerts;
  });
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

/** Read each trial combination separately, retaining a block when no permitted alternative escapes it. */
function backboneMatch(gate: DrugGate, o: Pick<DecisionOption, "coAdministered">, backbones: readonly string[][], setting: GateSetting): { drugs: string[]; severity: SafetySeverity; note: string } | undefined {
  if (!backbones.length || !o.coAdministered) return undefined;
  const hits = backbones.map(r => gate.match(r, setting));
  const found = [...new Set(hits.flatMap(h => h?.drugs ?? []))];
  if (!found.length) return undefined;
  const named = o.coAdministered.map((alt, i) => ({ alt: alt.join(" with "), hit: hits[i] }));
  const acting = named.filter(n => n.hit);
  const worst = SEVERITY_ORDER.find(x => acting.some(n => n.hit!.severity === x))!;
  const severity = backboneSeverity(hits, gate.kind === "unverified-fitness");
  const which = acting.length === named.length
    ? `every backbone the trial allowed (${named.map(n => n.alt).join("; or ")}) triggers this check for ${found.join(" or ")}`
    : `the backbone${acting.length > 1 ? "s" : ""} ${acting.map(n => n.alt).join("; or ")} give${acting.length > 1 ? "" : "s"} ${found.join(", ")}, and the trial also allowed ${named.filter(n => !n.hit).map(n => n.alt).join("; or ")}`;
  return {
    drugs: found, severity,
    note: `the trial gave this option with chemotherapy its drug list does not name: ${which}`
      + (severity === "warning" && worst !== "warning" ? `; given alone, that backbone would be ${worst === "hold" ? "on hold" : "contraindicated"}, so review the backbone before starting` : "")
      + (acting[0].hit!.note ? `; ${acting[0].hit!.note}` : ""),
  };
}

/** Board and plan share label, history, organ and interaction checks. Rechallenge holds also apply to closed options. */
function screenedAlerts(
  model: DecisionModel, o: DecisionOption, patient: Situation, open: boolean, parents?: ReadonlyMap<string, string>,
  atoms?: AtomicValues, measurements?: ReturnType<typeof measuredSafetyFacts>, g?: ArgumentGraph,
) {
  const facts: Situation = homozygous28(atoms?.ugt1a1Genotype) ? { ...patient, ugt1a1Genotype: ["homozygous-28"] } : patient;
  const alerts = optionAlerts(model, o, facts, open, parents, atoms, measurements);
  const regimens = safetyRegimens(o);
  if (atoms) alerts.push(...rechallengeAlerts(o.id, regimens, atoms, CHECKPOINT_INHIBITORS));
  if (!open) return alerts;
  alerts.push(...labelSpecificSafetyAlerts(o.id, regimens, atoms, facts, undefined, strategyAlternatives(o.intervention)));
  if (atoms) alerts.push(...atomReviewAlerts(o.id, regimens, atoms,
    d => CYP3A4_INDUCER_TARGETS.includes(d) || CYP3A4_INHIBITOR_TARGETS.includes(d), patient.cyp3a4Comedication));
  if (organScreen.hasInputs(patient, atoms)) alerts.push(...organScreen.alerts(o.id, regimens, patient, atoms, alerts, strategyAlternatives(o.intervention)));
  alerts.push(...ddiAlertsFor(g, o.id, regimens, patient, CYP3A4_SUBSTRATES, atoms));
  return measuredHepaticBand(patient, atoms) ? withoutRepeatedHepatic(alerts, o.id) : alerts;
}

/** One option's safety alerts. `open`: the evidence leaves the option open, so the drug gates apply to it. */
function optionAlerts(
  model: DecisionModel, o: DecisionOption, patient: Situation, open: boolean, parents?: ReadonlyMap<string, string>,
  atoms?: AtomicValues, measurements?: ReturnType<typeof measuredSafetyFacts>,
): SafetyAlert[] {
  const out: SafetyAlert[] = [];
  // Exact clearance resolves bands that straddle different drugs’ limits.
  const clearance = num(atoms, "creatinineClearanceMlMin");
  const measured = clearance !== undefined && clearance >= 0 ? clearance : undefined;
  const hepaticBand = measuredHepaticBand(patient, atoms);
  const stated = SAFETY_DIMENSIONS.some(d => valuesOf(patient, d)?.length);
  if (!stated && measured === undefined && !hepaticBand) return out;
  const reads = cached(o, parents, () => optionReads(o, parents));
  const modelReads = cached(model, parents, () => readDimensions(model, parents));
  const drugs = optionDrugs(o);
  const setting: GateSetting = {
    cancer: patient.cancer ?? model.situation.cancer, parents, alternatives: strategyAlternatives(o.intervention), topical: topicalDrugs(o), optionId: o.id,
    procedures: optionProcedures(o),
  };
  const backbones = o.coAdministered?.length ? safetyRegimens(o) : [];

  if (open && (drugs.length || backbones.length)) {
    const fired = new Set<unknown>();
    for (const gate of SITUATION_GATES) {
      const reading = measured === undefined ? undefined : organScreen.clearance(gate.id, measured);
      const liver = hepaticBand && readsMeasuredHepaticBand(gate.id) ? hepaticBand : undefined;
      const values = reading?.values ?? liver ?? valuesOf(patient, gate.dimension);
      if (!values?.length || (!reading && !allIn(values, gate.when)) || reads.has(gate.dimension)) continue;
      // A gate written for systemic treatment does not read a drug applied to the skin. The pregnancy gates read every
      // drug the option may give, its own and its trials' backbones alike, so that none goes unassessed (Wave 19B).
      const pregnancy = PREGNANCY_GATES.includes(gate.id);
      const read = pregnancy ? [...new Set([...drugs, ...backbones.flat()])]
        : gate.systemicOnly ? drugs.filter(d => !setting.topical?.includes(d)) : drugs;
      const own = read.length ? gate.match(read, { ...setting, values, clearance: reading?.n }) : undefined;
      const m = own ?? (pregnancy ? undefined : backboneMatch(gate, o, gate.systemicOnly ? backbones.map(r => r.filter(d => !setting.topical?.includes(d))) : backbones, { ...setting, values, clearance: reading?.n }));
      if (!m) continue;
      // The broader of two fitness gates on one dimension (less fit includes not fit) is silent once the narrower,
      // listed first, has spoken. Other gates on one dimension act on different drugs and all speak.
      // Each drug a moderate CYP3A4 inhibitor affects has its own gate and its own label action.
      const key = gate.kind === "unverified-fitness" ? gate.dimension : gate.id === "drug-interaction-cyp3a4" ? gate : gate.id;
      if (fired.has(key)) continue;
      fired.add(key);
      const deferred = modelReads.has(gate.dimension);
      const activeIld = gate.dimension === "priorIld" && measurements?.activeIld;
      const tip = gate.id === "neuropathy" && isPenileTip(model.situation.cancer, drugs);
      const severity: SafetySeverity = deferred ? "warning" : tip || (activeIld && own) ? "hold" : m.severity;
      const fact = reading ? `creatinine clearance is ${reading.n} mL/min`
        : liver ? `the measured liver results show ${liver[0] === "severely-impaired" ? "severe" : "moderate"} impairment`
        : gate.dimension === "cardiacFunction" && measurements?.facts.cardiacFunction ? `measured LVEF is ${measurements.lvef}%`
        : safetyFact(gate.dimension, values);
      out.push({
        option: o.id, gate: gate.id, kind: gate.kind, severity, dimension: gate.dimension, values, drugs: m.drugs, deferredToModel: deferred,
        detail: activeIld ? `Active interstitial lung disease (ILD). ${own ? "Arrange a pulmonary review before giving" : "Arrange a pulmonary review if the chosen regimen includes"} ${m.drugs.join(", ")}.`
          : `${o.label} gives ${m.drugs.join(", ")} and ${fact}`
          + (m.note ? `; ${m.note}` : "")
          + (deferred ? `; the model reads ${safetyFactName(gate.dimension)} in other options but this option's evidence leaves it open, so this is a warning, not an exclusion` : ""),
        basis: tip ? TIP_NEUROPATHY_BASIS : activeIld ? ACTIVE_ILD_BASIS : gate.id === "neuropathy" && m.drugs.includes("cabazitaxel") ? CABAZITAXEL_NEUROPATHY_BASIS : gate.basis,
      });
    }
  }

  // Radiotherapy in pregnancy (Wave 21C): an option's radiotherapy has no drug label, so the drug gates above never read
  // it. Read as the pregnancy drug gates are: every stated value pregnant, and the option not written on pregnancy.
  const pregnancyValues = valuesOf(patient, "pregnancyStatus");
  if (open && allIn(pregnancyValues, ["pregnant"]) && !reads.has("pregnancyStatus")) {
    const fields = radiotherapyItems(o.intervention.map(interventionKey));
    for (const a of radiotherapyPregnancyAlerts(fields, patient, model.situation.cancer)) {
      const deferred = modelReads.has("pregnancyStatus");
      out.push({
        option: o.id, gate: a.gate, kind: "contraindication", severity: deferred ? "warning" : a.severity, dimension: "pregnancyStatus",
        values: pregnancyValues!, drugs: a.drugs, deferredToModel: deferred,
        detail: `${o.label} gives radiotherapy and ${safetyFact("pregnancyStatus", pregnancyValues!)}; ${a.detail}`
          + (deferred ? `; the model reads ${safetyFactName("pregnancyStatus")} in other options but this option's evidence leaves it open, so this is a warning, not an exclusion` : ""),
        basis: a.basis,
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
      detail: `${o.label} is given before a planned resection and ${safetyFact("resectability", resectability!)}`,
      basis: PREOPERATIVE_BASIS,
    });
  }

  // A negative plasma ctDNA result standing in for a tissue test. Its detail still names the dimension: Eval v8
  // (`v8-plasma-negative-reflex`) reads it there. Eval v9's prose probe states no specimen, so it never prints.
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
          ? `${o.label} was ruled out because ${d} = ${negative}, but that result is a negative plasma ctDNA test with no tissue test; test tissue before ruling it out`
          : `${o.label} applies because ${d} = ${negative}, but that result is a negative plasma ctDNA test with no tissue test; an actionable alteration is not excluded`)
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
        detail: `${o.label}: eligibility reads ${used.map(d => safetyFact(d, valuesOf(patient, d)!)).join(", ")}, measured with ${assay.map(v => factValue("pdl1Assay", v)).join(" or ")}; confirm the assay is the one the option's trials validated at that cut-point`,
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
  a.severity !== "warning" && !a.deferredToModel && ELIGIBILITY_GATE_DIMENSIONS.some(d => d === a.dimension);

const num = (atoms: AtomicValues | undefined, key: string): number | undefined => {
  const v = atoms?.[key];
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : undefined;
};
const text = (atoms: AtomicValues | undefined, key: string): string | undefined => {
  const v = atoms?.[key];
  return typeof v === "string" ? v.trim().toLowerCase() : undefined;
};

const QT_MEASURED_BASIS = "Ribociclib, vandetanib, quizartinib and revumenib are not started when the baseline QTcF is above 450 ms, and pacritinib is avoided above 480 ms (the US labels of Kisqali, Caprelsa, Vanflyta, Revuforj and Vonjo; DailyMed, read 2026-12-12 and 2026-12-24); Kisqali starts treatment only below 450 ms. Other drugs that prolong the QT interval (the interaction table, src/data/interactions.ts) need review above 480 ms, and nilotinib, which the Tasigna label withholds above 480 ms and contraindicates in long QT syndrome, is held there.";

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
      out.push({ kind: "atomic-criteria", eligibility: "ineligible", detail: `cisplatin ineligible by measurement (${cis.join("; ")}), whatever cisplatin fitness was stated. ${GALSKY_BASIS}` });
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
export const INDETERMINATE_ASSAY_VALUES: { readonly [D in Dimension]?: readonly string[] } = INDETERMINATE_ASSAY_VALUES_LITE;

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
    notes.push({ dimension: d, detail: `the ${safetyFactName(d)} assay was ${valuesOf(patient, d)!.map(v => factValue(d, v)).join(" or ")}, which is no result: an option written on a definite ${safetyFactName(d)} result cannot be decided until the test is repeated or another method gives one; it is never read as any definite value` });
  }
  if (!atoms) return { patient: notes.length ? out as Situation : patient, notes };
  const ihc = text(atoms, "mmrIhc"), msi = text(atoms, "msi");
  if (ihc && msi && ((MMR_DEFICIENT.includes(ihc) && MSI_STABLE.includes(msi)) || (MMR_PROFICIENT.includes(ihc) && MSI_HIGH.includes(msi)))) {
    delete out.mismatchRepair;
    notes.push({ dimension: "mismatchRepair", detail: `MMR immunohistochemistry (${ihc}) and MSI testing (${msi}) disagree; mismatch repair status is unknown until the discordance is resolved (repeat testing, or germline and tumour sequencing)` });
  }
  if (text(atoms, "plasmaDriver") === "negative" && UNTESTED.includes(text(atoms, "tissueDriver") ?? "")) {
    for (const [d, negative] of Object.entries(DRIVER_NEGATIVE_VALUES) as [Dimension, string][]) {
      const stated = valuesOf(patient, d);
      if (stated?.length && !allIn(stated, [negative])) continue;
      if (stated?.length) delete out[d];
      if (d === "driverAlteration" || stated?.length) {
        notes.push({ dimension: d, detail: `a negative plasma ctDNA result with the tissue ${text(atoms, "tissueDriver")} does not establish ${safetyFactName(d)} as ${factValue(d, negative)}: a tumour that sheds little DNA reads negative whatever it carries; test tissue` });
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
 * The physiological range a measured QTc in milliseconds is read in (Wave 18I). A value outside it is a typing or unit
 * error (0.47 written in seconds, 47 or 4700 for 470): it is never read as a QTc, so it neither passes nor holds a
 * drug silently; the board asks for the ECG value to be checked instead.
 */
export const QTC_PLAUSIBLE_MS = { min: 200, max: 900 } as const;
/** A measured QTc (`qtcMs`) in milliseconds, within `QTC_PLAUSIBLE_MS`; undefined when absent or implausible. */
export function measuredQtcMs(atoms: AtomicValues | undefined): number | undefined {
  const ms = num(atoms, "qtcMs");
  return ms !== undefined && ms >= QTC_PLAUSIBLE_MS.min && ms <= QTC_PLAUSIBLE_MS.max ? ms : undefined;
}
/** A `qtcMs` given but outside `QTC_PLAUSIBLE_MS`, as given; undefined when absent or plausible. */
export function implausibleQtcMs(atoms: AtomicValues | undefined): number | undefined {
  const ms = num(atoms, "qtcMs");
  return ms !== undefined && measuredQtcMs(atoms) === undefined ? ms : undefined;
}

type MeasuredDrugFinding = ContextFinding & { gate: "qtc-measured" | "qtc-implausible" | "cisplatin-cumulative"; value: number };

const PLATINUM_FREE_BASIS = "Recurrence within six months of the last platinum dose is the conventional threshold of platinum resistance; evidence for a platinum regimen gathered in platinum-naive or platinum-sensitive people may not transfer.";

/**
 * A platinum-free interval under six months (`platinumFreeMonths`), against the option's own platinum or, where it names
 * none, the platinum of a backbone its trials allowed (`safetyRegimens`): carboplatin in the backbones of bevacizumab
 * for platinum-sensitive ovarian relapse. Shared by the board and the plan (Wave 26A); always a warning.
 */
function platinumFreeIntervalFinding(
  drugs: readonly string[], backbones: readonly (readonly string[])[], atoms: AtomicValues | undefined,
): (ContextFinding & { gate: "platinum-free-interval"; value: number }) | undefined {
  const pfi = num(atoms, "platinumFreeMonths");
  if (pfi === undefined || pfi >= 6) return undefined;
  const own = drugs.filter(d => PLATINUMS.includes(d));
  const found = own.length ? own : [...new Set(backbones.flat())].filter(d => PLATINUMS.includes(d));
  if (!found.length) return undefined;
  const gives = own.length ? `this option gives ${found.join(", ")} again` : `the backbones this option's trials allowed give ${found.join(", ")} again`;
  return {
    gate: "platinum-free-interval", value: pfi, severity: "warning", drugs: found, basis: PLATINUM_FREE_BASIS,
    detail: `platinum-free interval of ${pfi} months, under 6, and ${gives}: recurrence this soon after platinum is read as platinum resistance, and the option's platinum evidence was gathered in people without it`,
  };
}

/**
 * The cumulative anthracycline dose already given, against a further course of any drug of the class (`ANTHRACYCLINES`):
 * a hold at 400 mg/m² of doxorubicin, 900 mg/m² of epirubicin or 450 mg/m² of liposomal doxorubicin (the atoms and doses
 * of ReasoningWorkbenchSafety.ts `ANTHRACYCLINE_CUMULATIVE_ATOMS`, which the browser reads too). Shared by the board and
 * the plan; the dimension is the first atom crossed.
 */
function anthracyclineCumulative(drugs: readonly string[], atoms: AtomicValues | undefined):
  (ContextFinding & { gate: "anthracycline-cumulative"; atom: "priorDoxorubicinMgM2" | "priorEpirubicinMgM2" | "priorLiposomalDoxorubicinMgM2"; value: number }) | undefined {
  const found = drugs.filter(d => ANTHRACYCLINES.includes(d));
  const crossed = anthracyclineCumulativeLite(atoms);
  if (!found.length || !crossed.length) return undefined;
  const given = crossed.map(c => c.atom === "priorDoxorubicinMgM2"
    ? `${c.value} mg/m² doxorubicin-equivalent` : `${c.value} mg/m² of ${c.drug}`).join(" and ");
  const overlap = crossed.length > 1 && crossed[0].atom === "priorDoxorubicinMgM2" ? " The equivalent may include the individual doses." : "";
  return {
    gate: "anthracycline-cumulative", atom: crossed[0].atom, value: crossed[0].value, severity: "hold", drugs: found,
    detail: `Recorded cumulative anthracycline exposure meets the review threshold. Recorded totals include ${given}.${overlap} Review heart risk and consider an anthracycline-free alternative before giving ${found.join(", ")}.`,
    basis: ANTHRACYCLINE_CUMULATIVE_BASIS,
  };
}

/** Shared by the board and the plan. These measurements affect safety, independently of trial eligibility. */
function measuredDrugFindings(
  drugs: readonly string[], patient: Situation, atoms: AtomicValues | undefined, alternatives: readonly (readonly string[])[],
): MeasuredDrugFinding[] {
  const out: MeasuredDrugFinding[] = [];
  const of = (list: readonly string[]) => drugs.filter(d => list.includes(d));
  // The measured QTc and the stated band (`baselineQtc`) are one fact: where the band is stated above 480 ms, the
  // Situation gate speaks. A measured value refines a band of "480 or below" against a 450 ms limit.
  const qtc = measuredQtcMs(atoms);
  if (qtc !== undefined && !allIn(valuesOf(patient, "baselineQtc"), ["qtc-over-480"])) {
    const over = of(QT_START_THRESHOLD).filter(d => qtcBarsStart(d, qtc));
    const swap = replaceable(over, over, { cancer: "", alternatives });
    const held = over.filter(d => !swap.some(s => s.drug === d));
    const limits = (ds: readonly string[]) => ds.map(d => `${d} only ${QT_BARRED_AT_LIMIT.includes(d) ? "below" : "at or below"} ${QT_START_LIMIT_MS[d]} ms`).join(", ");
    if (held.length) {
      out.push({ gate: "qtc-measured", value: qtc, severity: "hold", drugs: held, basis: QT_MEASURED_BASIS,
        detail: `measured QTc ${qtc} ms, and the label starts ${limits(held)}: not started at this QTc; electrolytes and other QT-prolonging medicines are reviewed and the ECG repeated` });
    }
    if (swap.length) {
      out.push({ gate: "qtc-measured", value: qtc, severity: "warning", drugs: swap.map(s => s.drug), basis: QT_MEASURED_BASIS,
        detail: `measured QTc ${qtc} ms, and the label starts ${limits(swap.map(s => s.drug))}; the option allows ${swap.map(s => `${s.by.join(" or ")} in place of ${s.drug}`).join(", ")}, and only that can be started` });
    }
    const nilotinib = qtc > 480 ? of(["nilotinib"]) : [];
    if (nilotinib.length) {
      out.push({ gate: "qtc-measured", value: qtc, severity: "hold", drugs: nilotinib, basis: QT_MEASURED_BASIS,
        detail: `measured QTc ${qtc} ms, above 480 ms; ${NILOTINIB_QT}` });
    }
    const monitored = qtc > 480 ? of(QT_MONITORED).filter(d => d !== "nilotinib") : [];
    if (monitored.length) {
      out.push({ gate: "qtc-measured", value: qtc, severity: "warning", drugs: monitored, basis: QT_MEASURED_BASIS,
        detail: `measured QTc ${qtc} ms, above 480 ms, and this option gives ${monitored.join(", ")}, which prolong the QT interval: electrolytes, other QT-prolonging medicines and ECG monitoring need review before starting` });
    }
  }

  const typo = implausibleQtcMs(atoms);
  const qtDrugs = of(QT_PROLONGING);
  if (typo !== undefined && qtDrugs.length) {
    out.push({ gate: "qtc-implausible", value: typo, severity: "warning", drugs: qtDrugs, basis: QT_MEASURED_BASIS,
      detail: `a QTc of ${typo} was given, outside the ${QTC_PLAUSIBLE_MS.min} to ${QTC_PLAUSIBLE_MS.max} ms a QTc in milliseconds can take (a value in seconds, or a digit missing or added?), so it was not read; this option gives ${qtDrugs.join(", ")}, which prolong the QT interval: check the ECG value before starting` });
  }

  // The review describes when sensory neuropathy often emerges. The label sets no lifetime dose ceiling.
  const prior = num(atoms, "priorCisplatinMgM2");
  if (prior !== undefined && prior >= CISPLATIN_CUMULATIVE_REVIEW_MG_M2 && drugs.includes("cisplatin")) {
    out.push({
      gate: "cisplatin-cumulative", value: prior, severity: "warning", drugs: ["cisplatin"],
      detail: `The cumulative cisplatin dose already given is ${prior} mg/m². Review nerve symptoms, hearing and kidney function before further cisplatin.`,
      basis: CISPLATIN_CUMULATIVE_BASIS,
    });
  }
  return out;
}

/**
 * Patient-specific cautions from what the evaluation context measures and records, for an option's drugs. Each fires on
 * a measured value or a recorded history, never on its absence, and names the value. Severities as for `SAFETY_GATES`:
 * hold for what must not be started before a specialist review, warning for what the plan carries with it.
 */
export function contextSafetyFindings(
  drugs: readonly string[], patient: Situation, context: EvaluationContext = {}, alternatives: readonly (readonly string[])[] = [],
  backbones: readonly (readonly string[])[] = [],
): ContextFinding[] {
  const out: ContextFinding[] = measuredDrugFindings(drugs, patient, context.atoms, alternatives);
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
      basis: CARDIAC_LVEF_BASIS });
  }

  const cumulative = anthracyclineCumulative(drugs, atoms);
  if (cumulative) out.push({ gate: cumulative.gate, severity: cumulative.severity, drugs: cumulative.drugs, detail: cumulative.detail, basis: cumulative.basis });
  const radiation = mediastinalRadiotherapyFinding(drugs, atoms, backbones);
  if (radiation) out.push(radiation);

  // The measured atom and the stated dimension are one fact: a history measured here and stated as `priorIld` is
  // spoken for by the Situation gates (`ild-deruxtecan`, `ild-checkpoint`, `ild-labelled`), so it is not said twice.
  const ild = text(atoms, "interstitialLungDisease");
  const statedHistory = allIn(valuesOf(patient, "priorIld"), ["history-of-ild"]);
  if (ild === "active" || (ild === "history" && !statedHistory)) {
    const adcs = of(ILD_HIGH_RISK_ADCS), labelled = of(ILD_LABELLED), checkpoints = of(CHECKPOINT_INHIBITORS);
    const held = ild === "active" ? [...adcs, ...labelled, ...checkpoints] : adcs;
    const warned = ild === "active" ? [] : [...labelled, ...checkpoints];
    const what = ild === "active" ? "active interstitial lung disease (ILD)" : "a history of interstitial lung disease (ILD)";
    const basis = "Interstitial lung disease or pneumonitis is a labelled, sometimes fatal toxicity of deruxtecan conjugates, EGFR tyrosine kinase inhibitors, the CDK4/6 inhibitors, alpelisib, gemcitabine, bleomycin, everolimus, methotrexate, carmustine and busulfan, and an immune-related toxicity of checkpoint inhibitors. The labels of the other drugs named here withhold or stop treatment for pneumonitis that develops on it, which is not a contraindication before treatment. With ILD active, none is started without a pulmonary review.";
    if (held.length) out.push({ gate: "ild-measured", severity: "hold", drugs: held, basis, detail: `${what}, and this option gives ${held.join(", ")}, which can cause interstitial pneumonitis: not started without a pulmonary review` });
    if (warned.length) out.push({ gate: "ild-measured", severity: "warning", drugs: warned, basis, detail: `${what}, and this option gives ${warned.join(", ")}, which can cause interstitial pneumonitis: review before starting` });
  }

  const neuropathy = num(atoms, "neuropathyGrade");
  const neurotoxic = of(NEUROTOXIC);
  if (neuropathy !== undefined && neuropathy >= 2 && neurotoxic.length) {
    out.push({ gate: "neuropathy-measured", severity: "warning", drugs: neurotoxic,
      detail: `grade ${neuropathy} peripheral neuropathy before treatment, and this option gives ${neurotoxic.join(", ")}, which causes or worsens neuropathy: drug, dose or schedule needs review`,
      basis: neurotoxic.includes("cabazitaxel") ? CABAZITAXEL_NEUROPATHY_BASIS
        : "Platinum drugs, taxanes, vinca alkaloids, bortezomib and vedotin conjugates cause or worsen peripheral neuropathy; with grade 2 or worse neuropathy before treatment, the drug, dose or schedule needs review." });
  }

  const pfi = platinumFreeIntervalFinding(drugs, backbones, atoms);
  if (pfi) out.push({ gate: pfi.gate, severity: pfi.severity, drugs: pfi.drugs, detail: pfi.detail, basis: pfi.basis });

  const luDoses = num(atoms, "priorLuPsmaCycles");
  const lu = of(LU_PSMA);
  if (luDoses !== undefined && luDoses >= 6 && lu.length) {
    out.push({ gate: "lu-psma-doses", severity: "warning", drugs: lu,
      detail: `${luDoses} cycles of Lu-PSMA-617 already given: the labelled course is six doses, so a further cycle is beyond it`,
      basis: "The US prescribing information for lutetium-177 vipivotide tetraxetan gives the course as six doses; retreatment beyond them is outside the label." });
  }

  const fdgPsmaAtom = text(atoms, "fdgPsmaDiscordance");
  const fdgPsmaFact = context.patientFacts?.facts["finding:fdg-psma-discordant-disease"];
  const hasFdgPsmaDiscordance =
    fdgPsmaAtom === "present" ||
    (fdgPsmaAtom === undefined && fdgPsmaFact !== undefined && "values" in fdgPsmaFact && fdgPsmaFact.values.includes("yes"));
  if (hasFdgPsmaDiscordance && lu.length) {
    out.push({ gate: "fdg-psma-discordance", severity: "warning", drugs: lu,
      detail: "an FDG-positive lesion without PSMA uptake (FDG/PSMA discordance): a PSMA-targeted radioligand does not reach it, and the evidence for Lu-PSMA-617 was gathered in PSMA-selected disease",
      basis: "Lu-PSMA-617 delivers radiation only where PSMA is expressed. A discordant FDG-positive, PSMA-negative lesion is untreated by it, and the trials selected people by PSMA imaging." });
  }

  // Anticoagulation and bleeding risk as atoms. A fact also stated on the Situation dimension is spoken for there.
  const bleeders = of(BLEEDING_LABELLED);
  const highRiskBleeders = of(BLEEDING_HIGH_RISK_LABELLED);
  if (bleeders.length && text(atoms, "anticoagulation") === "therapeutic" && !valuesOf(patient, "anticoagulation")?.includes("therapeutic")) {
    out.push({ gate: "bleeding-anticoagulation", severity: "warning", drugs: bleeders, basis: BLEEDING_ANTICOAGULATION_BASIS,
      detail: `therapeutic anticoagulation, and this option gives ${bleeders.join(", ")}, whose labels warn of serious and fatal bleeding: review the anticoagulant and the bleeding risk before starting, and monitor for haemorrhage` });
  }
  if (highRiskBleeders.length && text(atoms, "bleedingRisk") === "high" && !valuesOf(patient, "bleedingRisk")?.includes("high")) {
    out.push({ gate: "bleeding-high-risk", severity: "warning", drugs: highRiskBleeders, basis: BLEEDING_HIGH_RISK_BASIS,
      detail: `a high bleeding risk, and this option gives ${highRiskBleeders.join(", ")}, whose labels warn of serious and fatal bleeding: review the bleeding risk before starting, and monitor for haemorrhage` });
  }

  if (allIn(valuesOf(patient, "myelomaFrailty"), ["frail"]) && isIntensiveRegimen(drugs)) {
    out.push({ gate: "frailty-intensive", severity: "warning", drugs: systemic(drugs),
      detail: `the patient is frail and this option is an intensive multi-agent regimen of ${systemic(drugs).join(", ")}: dose, schedule and supportive care need review before starting; a caution, not an exclusion`,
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
export function planSafetyIssues(model: DecisionModel, o: DecisionOption, patient: Situation, context: SafetyContext, open: boolean, parents?: ReadonlyMap<string, string>, g?: ArgumentGraph): { kind: "contraindication" | "safety-warning"; severity: "error" | "warning"; detail: string }[] {
  const issue = (severity: SafetySeverity, detail: string) => severity === "warning"
    ? { kind: "safety-warning" as const, severity: "warning" as const, detail }
    : { kind: "contraindication" as const, severity: "error" as const, detail: `${severity === "hold" ? "on hold" : "contraindicated"}: ${detail}` };
  const drugs = optionDrugs(o);
  const high = neuropathyBand(patient, isPenileTip(model.situation.cancer, drugs) ? context.atoms : undefined);
  const facts = high ? { ...patient, baselineNeuropathy: high } : patient;
  // The board also reviews drug pairs inherent to the regimen. Only interactions with
  // the patient's own medicines belong among the patient-specific plan issues.
  const alerts = screenedAlerts(model, o, facts, open, parents, safetyAtoms(context), undefined, g)
    .filter(a => !decidesEligibility(a) && a.gate !== "in-plan-cyp3a4-inducer" && a.gate !== "in-plan-cyp3a4-inhibitor");
  const issues = alerts.map(a => issue(a.severity, a.detail));
  if (!open) return issues;
  // IFEX section 2.1: "Administer IFEX with mesna to reduce the incidence or severity of hemorrhagic cystitis"
  // This precaution applies even with normal kidney function. The plan does not track supportive medicines.
  if (drugs.includes("ifosfamide")) {
    issues.push(issue("warning", "Before ifosfamide, check kidney function and confirm the plan for mesna and hydration to reduce the risk of haemorrhagic cystitis. Check urine before each dose and monitor for signs of encephalopathy during and after treatment (US IFEX label, sections 2.1, 5.2 and 5.3)."));
  }
  const backbones = o.coAdministered?.length ? safetyRegimens(o) : [];
  // A timeline toxicity supplies both the stated band and the numeric grade for the same event.
  return issues.concat(contextSafetyFindings(drugs, patient, context, strategyAlternatives(o.intervention), backbones)
    .filter(f => f.gate !== "neuropathy-measured" || !alerts.some(a => a.gate === "neuropathy"))
    .map(f => issue(f.severity, f.detail)));
}

/**
 * A prompt to discuss fertility preservation before an option whose own drugs or co-administered backbones
 * (`safetyRegimens`) include one whose US label reports impaired fertility in treated people (reproductive-safety.ts
 * `fertilityCounselling`, NICE NG257 1.53.1). Silent when the patient has said fertility does not apply. A side channel:
 * it changes no verdict and no ranking.
 */
export function fertilityCounsellingFor(o: DecisionOption, patient: Situation): FertilityPrompt[] {
  const prompt = fertilityCounselling([...new Set(safetyRegimens(o).flat())], patient, { optionId: o.id });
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
