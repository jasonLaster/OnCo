import { enrolmentEnvelopesWave15 } from "@/data/reasoning/enrolment-envelopes-wave15";
import { enrolmentEnvelopesWave16, type Wave16Envelope } from "@/data/reasoning/enrolment-envelopes-wave16";
import type { ArgumentGraph } from "./argument";
import { HER2_DIMENSIONS, evaluateDecision, resolveHer2Reflex, type DecisionModel, type DecisionOption, type EvaluationContext, type MissingDimension, type OptionEvaluation, type PriorLine } from "./decision";
import { ENVELOPE_CRITERIA, PRIOR_THERAPY_EXCLUSIONS, optionEnrolment, resolveCohortEnvelope, type EnvelopeCriterion, type EnvelopeFinding, type EnvelopeGraph, type OptionEnrolment, type ReadEnvelope } from "./enrolment-envelope";
import { DRUG_CLASSES, interventionDrugs, lineInClass } from "./intervention";
import {
  contraindicationAlertsFor, excludedOptions, fertilityCounsellingFor, optionDrugs, readDimensions, safetyRegimens, unreadFactsFor, type ContraindicatedOption, type SafetyAlert, type SafetyContext, type UnreadFact,
} from "./patient-safety";
import { reproductiveSafetyFindings, type FertilityPrompt } from "./reproductive-safety";
import { acquiredResistanceFindings } from "./acquired-resistance";
import { requiredScreensFor, type RequiredScreen, type ScreenDimension } from "./pretreatment-screens";
import { GRADE_TIERS, compareOptions, dominates, type GradeTier, type OptionComparison } from "./reasoner";
import {
  DIMENSIONS, DIMENSION_IMPLICATIONS, DIMENSION_NAMES, cancerAncestors, cancerRelation, type AtomicValues, type Dimension, type Situation,
} from "./situation";

export { minimalMissingDimensions } from "./decision";

/**
 * THE TUMOR BOARD: what a careful board can say about a patient's options, and what it must not.
 *
 * `compareOptions` (reasoner.ts) lays a decision model's options side by side for one patient. Read as a board's
 * answer, it said more than the evidence does:
 *
 *   - it ranked an option whose required prior treatment the patient never had (tucatinib after T-DXd, first, for a
 *     patient who had not had T-DXd), because it took no treatment history;
 *   - it ranked options whose eligibility turns on a test not yet done (pembrolizumab first for stage IV NSCLC with the
 *     driver alteration untested), because undetermined options were sorted after eligible ones, not left out;
 *   - it put every option in one total order, breaking ties between options no trial compared by their ids, so that
 *     renaming an option could change which one came first;
 *   - it listed ineligible options in the ranking, so a patient no option covers still got a list;
 *   - it evaluated situations that cannot exist (a pathologic complete response with positive nodes) as if they could.
 *
 * `compareOptionsForBoard` answers instead with:
 *
 *   strata              open options layered by head-to-head dominance and one evidence rule. An option with
 *                       arguments only against it sits below every option with an argument for it. This does not
 *                       assert a trial comparison. Within each layer ids serve only to order the display.
 *   comparable          the head-to-head edges that order them, each with its claim.
 *   pending             options whose eligibility turns on what is not yet known, with the smallest set of tests that
 *                       decides each (`minimalMissingDimensions`) and the prior treatment not recorded.
 *   nextTests           those tests, by how many pending options each would settle.
 *   prerequisiteUnmet   options whose required prior treatment (`requiresPrior`, `requiresPriorClass`) the history
 *                       given does not contain. They are settled, not pending: the history is what it is.
 *   coverage            full: options are open and nothing is pending. partial: something is pending. none: no option
 *                       is open or pending, so the model does not cover this patient; the strata are then empty.
 *   conflicts           what makes the situation impossible (`situationConflicts`). A situation with a conflict is
 *                       rejected: nothing is ranked, nothing is pending, and the conflicts are the answer.
 *   rechallenge         options that re-use a drug, or a drug of the same class, the patient has had
 *                       (`rechallengeWarnings`).
 *   contraindicated     options the evidence leaves open or pending but a stated patient fact rules out or puts on hold
 *                       (patient-safety.ts: a checkpoint inhibitor for a patient ineligible for one, cisplatin below a
 *                       creatinine clearance of 60, an intensive regimen for a patient stated unfit). They are taken out
 *                       of the strata and out of what is pending, with the reasons and the facts behind them. Their
 *                       verdict is untouched: it is what the evidence says, and a contraindication does not change that.
 *   safetyWarnings      cautions that leave an option where it is: neuropathy, a negative plasma ctDNA result standing
 *                       in for a tissue test, a PD-L1 assay, a fitness the model does not read.
 *   unreadFacts         every fact the patient states that no option of the model is written on, always returned, so
 *                       that no supplied fact is silently dropped (`unreadFactsFor`).
 *   requiredScreens     safety tests an open or pending option's drugs call for before the first dose that the patient
 *                       has not stated (pretreatment-screens.ts: DPYD before a fluoropyrimidine, hepatitis B serology
 *                       before a B-cell directed drug, the ejection fraction before an anthracycline or HER2-directed
 *                       drug, a baseline ECG before a QT-prolonging drug). A side channel: it changes no verdict, no
 *                       ranking and no pending test.
 *   enrolment           for each open or pending option, whether the trials behind it could have enrolled this patient
 *                       (enrolment-envelope.ts, over the cohorts' own envelopes and the eighteen quoted in
 *                       enrolment-envelopes-wave15.ts), and `outsideEnrolment`, the options every recorded protocol
 *                       behind which leaves the patient out. A side channel, like the screens.
 *   caveats             what a reader must know before relying on an open or pending option's evidence for this patient:
 *                       a stated fact outside, or not settled by, the trials' recorded enrolment; a performance status or
 *                       brain-metastasis state for which no enrolment limit is recorded; a supporting analysis restricted
 *                       to people without brain metastases; leptomeningeal disease, never read as parenchymal brain
 *                       metastases; receptor conversion between the primary and a metastatic biopsy; and, on every
 *                       option whatever its eligibility, progression on an EGFR, ALK or KIT inhibitor, to be re-tested
 *                       for acquired resistance before the next line (acquired-resistance.ts). A side channel.
 *   counselling         a prompt to discuss fertility preservation before an option whose drugs' labels report impaired
 *                       fertility (reproductive-safety.ts, NICE NG257). A side channel.
 *
 * HER2-low is stated two ways in the schema: `her2LowStatus` (low, ultralow, zero) and `her2Expression` (low, zero, for
 * IHC 0). By their definitions they say the same thing, so a patient who states one is read on the other too
 * (`bridgeHer2Low`), and a patient who states both in contradiction is rejected (`SITUATION_EXCLUSIONS`).
 *
 * Nothing here estimates a benefit, and nothing orders two options because their trials reported different numbers:
 * that would be a cross-trial comparison. The board's order is only what the head-to-head evidence orders.
 */

// ---------------------------------------------------------------------------------------------------------------------
// Contradictory situations
// ---------------------------------------------------------------------------------------------------------------------

/**
 * A pair of facts that cannot both hold of one person. When the patient's values on `when.dimension` are all among
 * `when.values` and their values on `forbids.dimension` are all among `forbids.values`, no person fits the situation.
 * A patient who states several values on either side is not in conflict: some combination of them is possible.
 */
export type ExclusionRule = {
  id: string;
  /** Cancers (and their descendants) the rule applies to; omitted for every cancer the two dimensions are used in. */
  cancers?: readonly string[];
  when: { dimension: Dimension; values: readonly string[] };
  /**
   * The facts `when` rules out. Omitted, the cancer itself is the other fact: `when` cannot hold of anyone with one of
   * `cancers` (a neuroendocrine carcinoma is never a well-differentiated tumour), and `cancers` is then required.
   */
  forbids?: { dimension: Dimension; values: readonly string[] };
  basis: string;
};

const ALL = <D extends Dimension>(d: D): readonly string[] => DIMENSIONS[d];

/**
 * Definitions, not findings: each rule follows from what the dimensions mean, as their own comments in situation.ts
 * define them. A rule that needs a study to support it does not belong here.
 */
export const SITUATION_EXCLUSIONS: readonly ExclusionRule[] = [
  {
    id: "gtn-stage-iv-is-high-risk", cancers: ["gestational-trophoblastic"],
    when: { dimension: "clinicalStage", values: ["IV"] }, forbids: { dimension: "gtnSetting", values: ["low", "upper-low", "adverse"] },
    basis: "In conventional gestational trophoblastic neoplasia, FIGO stage IV is high risk even with a score below 7. Check the stage and risk group together (FIGO 2025 update, PMC12411817).",
  },
  {
    id: "pcr-is-node-negative", cancers: ["breast-cancer"],
    when: { dimension: "pathologicResponse", values: ["pcr"] }, forbids: { dimension: "residualNodes", values: ["ypn-positive"] },
    basis: "A pathologic complete response is no residual invasive cancer in the breast or the nodes (ypT0/Tis ypN0); positive nodes at surgery are residual disease.",
  },
  {
    id: "mhspc-has-not-progressed-on-arpi", cancers: ["prostate"],
    when: { dimension: "prostateDiseaseState", values: ["mhspc"] }, forbids: { dimension: "arpiProgression", values: ALL("arpiProgression") },
    basis: "arpiProgression records how soon the cancer progressed on an androgen receptor pathway inhibitor given with castration, which is castration-resistant disease, not hormone-sensitive disease.",
  },
  {
    id: "no-arpi-progression-without-arpi", cancers: ["prostate"],
    when: { dimension: "priorArpi", values: ["not-given"] }, forbids: { dimension: "arpiProgression", values: ALL("arpiProgression") },
    basis: "Progression on an androgen receptor pathway inhibitor needs one to have been given.",
  },
  {
    id: "her2-positive-is-not-her2-low", cancers: ["breast-cancer"],
    when: { dimension: "receptorStatus", values: ["her2-positive"] }, forbids: { dimension: "her2LowStatus", values: ALL("her2LowStatus") },
    basis: "HER2-low, HER2-ultralow and HER2-zero are categories within HER2-negative disease (the her2LowStatus definition).",
  },
  {
    id: "her2-positive-has-no-her2-negative-expression", cancers: ["breast-cancer"],
    when: { dimension: "receptorStatus", values: ["her2-positive"] }, forbids: { dimension: "her2Expression", values: ALL("her2Expression") },
    basis: "her2Expression grades HER2-negative disease as zero or low (the her2Expression definition); HER2-positive disease is neither.",
  },
  {
    id: "her2-low-is-her2-expression-low", cancers: ["breast-cancer"],
    when: { dimension: "her2LowStatus", values: ["her2-low"] }, forbids: { dimension: "her2Expression", values: ["zero"] },
    basis: "HER2-low is IHC 1+, or IHC 2+ with a negative in situ hybridisation test, in both dimensions' definitions; her2Expression zero is IHC 0.",
  },
  {
    id: "her2-zero-or-ultralow-is-her2-expression-zero", cancers: ["breast-cancer"],
    when: { dimension: "her2LowStatus", values: ["her2-ultralow", "her2-zero"] }, forbids: { dimension: "her2Expression", values: ["low"] },
    basis: "HER2-ultralow and HER2-zero are both IHC 0, the first with faint membrane staining (the her2LowStatus definition); her2Expression low is IHC 1+ or 2+.",
  },
  {
    id: "triple-negative-is-hormone-receptor-negative", cancers: ["breast-cancer"],
    when: { dimension: "receptorStatus", values: ["triple-negative"] }, forbids: { dimension: "hormoneReceptor", values: ["positive"] },
    basis: "Triple-negative disease is negative for oestrogen and progesterone receptors and for HER2.",
  },
  {
    id: "hr-positive-is-hormone-receptor-positive", cancers: ["breast-cancer"],
    when: { dimension: "receptorStatus", values: ["hr-positive-her2-negative"] }, forbids: { dimension: "hormoneReceptor", values: ["negative"] },
    basis: "Hormone receptor-positive disease is not hormone receptor-negative.",
  },
  {
    id: "first-line-lymphoma-has-not-relapsed", cancers: ["dlbcl"],
    when: { dimension: "dlbclLine", values: ["first-line"] }, forbids: { dimension: "dlbclRelapseTiming", values: ALL("dlbclRelapseTiming") },
    basis: "dlbclRelapseTiming records when first-line therapy failed; during first-line treatment nothing has failed yet.",
  },
  {
    id: "first-line-lymphoma-has-had-no-car-t", cancers: ["dlbcl"],
    when: { dimension: "dlbclLine", values: ["first-line"] }, forbids: { dimension: "priorCarT", values: ["given"] },
    basis: "A line of treatment after CAR T-cell therapy is not the first line.",
  },
  // Neuroendocrine neoplasms of the digestive system: the 2019 WHO classification (Nagtegaal and colleagues,
  // Histopathology 2020, table 2) grades G1 at a Ki-67 index below 3%, G2 at 3 to 20% and G3 above 20%, and "the final
  // grade is based on whichever of the two proliferation indexes places the neoplasm in the higher-grade category".
  // A grade 3 tumour may be graded by its mitotic rate with a lower Ki-67, so grade 3 forbids no Ki-67 band.
  {
    id: "net-grade-1-has-ki67-below-3", cancers: ["neuroendocrine"],
    when: { dimension: "netGrade", values: ["grade-1"] }, forbids: { dimension: "netKi67", values: ["10-through-20", "above-20-through-55", "above-55"] },
    basis: "A grade 1 neuroendocrine tumour has a Ki-67 index below 3% (WHO 2019); a Ki-67 of 10% or more grades it at least grade 2.",
  },
  {
    id: "net-grade-2-has-ki67-at-most-20", cancers: ["neuroendocrine"],
    when: { dimension: "netGrade", values: ["grade-2"] }, forbids: { dimension: "netKi67", values: ["above-20-through-55", "above-55"] },
    basis: "A grade 2 neuroendocrine tumour has a Ki-67 index of 3 to 20% (WHO 2019); above 20% the tumour is grade 3, whatever its mitotic rate.",
  },
  {
    id: "nec-is-poorly-differentiated", cancers: ["extrapulmonary-nec"],
    when: { dimension: "netGrade", values: ["grade-1", "grade-2", "grade-3", "lung-carcinoid"] },
    basis: "A neuroendocrine carcinoma is poorly differentiated by definition (WHO 2019, small-cell or large-cell type); the grades of a well-differentiated neuroendocrine tumour, and a lung carcinoid, are a different neoplasm.",
  },
  {
    id: "grade-3-net-is-grade-3", cancers: ["grade-3-net"],
    when: { dimension: "netGrade", values: ["grade-1", "grade-2", "lung-carcinoid", "poorly-differentiated"] },
    basis: "A grade 3 well-differentiated neuroendocrine tumour is graded 3 and well differentiated (WHO 2019); grade 1 or 2, a lung carcinoid, or a poorly differentiated carcinoma is a different neoplasm.",
  },
  ...(["priorMyelomaLines", "lenalidomideRefractory", "lastRegimenRefractory", "priorBcma", "myelomaExposure"] as const).map((d): ExclusionRule => ({
    id: `newly-diagnosed-myeloma-has-no-${d.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}`, cancers: ["multiple-myeloma"],
    when: { dimension: "myelomaSetting", values: ["newly-diagnosed"] },
    forbids: { dimension: d, values: d === "priorBcma" ? ["car-t", "adc", "car-t-and-adc", "bispecific-or-other"] : d === "myelomaExposure" ? ["pi-imid-only", "triple-class", "triple-class-refractory"] : d === "priorMyelomaLines" ? ALL(d) : ["yes"] },
    basis: "Newly diagnosed myeloma has had no myeloma treatment, so it has no prior lines, no refractoriness and no prior drug exposure.",
  })),
];

/** `dimensions` holds one dimension when the conflict is between a fact and the cancer itself. */
export type SituationConflict = { rule: string; dimensions: [Dimension, Dimension] | [Dimension]; detail: string; basis: string };

const valuesOf = (s: Situation, d: Dimension) => s[d] as readonly string[] | undefined;
const allIn = (vs: readonly string[] | undefined, set: readonly string[]) => Boolean(vs && vs.length && vs.every(v => set.includes(v)));
const inCancers = (cancer: string, cancers: readonly string[] | undefined, parents?: ReadonlyMap<string, string>) =>
  !cancers || cancers.some(c => c === cancer || cancerAncestors(cancer, parents).includes(c));

/**
 * What makes a patient's situation impossible: a pair of stated facts that a declared exclusion
 * (`SITUATION_EXCLUSIONS`) or a declared implication (`DIMENSION_IMPLICATIONS`, read both ways) rules out together.
 * Empty for every situation some person can be in. Conservative by construction: a patient who lists several values
 * on a dimension conflicts only when every combination does.
 */
export function situationConflicts(patient: Situation, cancerParents?: ReadonlyMap<string, string>): SituationConflict[] {
  const out: SituationConflict[] = [];
  for (const r of SITUATION_EXCLUSIONS) {
    if (!inCancers(patient.cancer, r.cancers, cancerParents)) continue;
    const a = valuesOf(patient, r.when.dimension);
    if (!r.forbids) {
      if (r.cancers?.length && allIn(a, r.when.values)) {
        out.push({ rule: r.id, dimensions: [r.when.dimension], detail: `${r.when.dimension}=${a!.join("|")} in ${patient.cancer}`, basis: r.basis });
      }
      continue;
    }
    const b = valuesOf(patient, r.forbids.dimension);
    if (allIn(a, r.when.values) && allIn(b, r.forbids.values)) {
      out.push({ rule: r.id, dimensions: [r.when.dimension, r.forbids.dimension], detail: `${r.when.dimension}=${a!.join("|")} with ${r.forbids.dimension}=${b!.join("|")}`, basis: r.basis });
    }
  }
  for (const r of DIMENSION_IMPLICATIONS) {
    if (!inCancers(patient.cancer, r.cancers, cancerParents)) continue;
    const a = valuesOf(patient, r.if.dimension), b = valuesOf(patient, r.then.dimension);
    if (allIn(a, r.if.values) && b && b.length && !b.some(v => r.then.values.includes(v))) {
      out.push({ rule: r.id, dimensions: [r.if.dimension, r.then.dimension], detail: `${r.if.dimension}=${a!.join("|")} with ${r.then.dimension}=${b.join("|")}`, basis: r.basis });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// Rechallenge
// ---------------------------------------------------------------------------------------------------------------------

/**
 * How long after the last dose of a drug the disease came back. "on-treatment": it progressed while the drug was being
 * given. The 12-month cut is a way of describing the interval, as treatment-resistance definitions in this field do;
 * the engine does not hold that a longer interval restores sensitivity, and reports the exposure either way.
 */
export const TREATMENT_FREE_INTERVALS = ["on-treatment", "under-12-months", "12-months-or-more"] as const;
export type TreatmentFreeInterval = (typeof TREATMENT_FREE_INTERVALS)[number];

/**
 * Classes whose members share a target, so that relapse on one bears on giving another. From `DRUG_CLASSES`, without
 * the classes too broad to stand for a shared target (`endocrine-therapy` holds tamoxifen and the aromatase inhibitors;
 * `platinum` re-treatment turns on a platinum-free interval the class cannot see) and without the ADC payload classes,
 * which `validatePlan` checks as cross-resistance. Androgen receptor pathway inhibitors are added here, for the
 * metastatic prostate model. The ALK and KIT inhibitor classes are left out for now: their next drug is given because
 * the last one failed, and the board reports that progression as acquired resistance to re-test
 * (acquired-resistance.ts), not as a rechallenge.
 */
export const RECHALLENGE_CLASSES: { readonly [drugClass: string]: readonly string[] } = {
  ...Object.fromEntries(Object.entries(DRUG_CLASSES).filter(([c]) => !["endocrine-therapy", "platinum", "top1i-adc", "alk-tki", "kit-tki"].includes(c))),
  "androgen-receptor-pathway-inhibitor": ["abiraterone", "enzalutamide", "apalutamide", "darolutamide"],
};

export type RechallengeWarning = {
  kind: "prior-exposure";
  option: string;
  /** The drug the option gives, and the prior drug it shares with or resembles. */
  drug: string;
  prior: string;
  relation: "same-drug" | "same-class";
  drugClass?: string;
  /**
   * warning: the disease came back on the drug or within 12 months of it. exposure: 12 months or more after it; still
   * a prior exposure the option's evidence may not cover. undetermined: the treatment-free interval is not known, so
   * whether this is relapse on the drug is open.
   */
  status: "warning" | "exposure" | "undetermined";
  detail: string;
};

const PRIOR_EXPOSURE_DIM = /^(?:prior|neoadjuvant|adjuvant|firstLine|urothelialNac|urothelialFirstLine)/;

/** Claims with results that give `later` to people whose prior-treatment situation dimension already names `earlier`. */
function measuredAfter(g: ArgumentGraph, earlier: string, later: string): string[] {
  return [...g.claims.values()].filter(c => c.kind !== "absence" && c.evidence.some(l => l.result)
    && interventionDrugs(c.intervention).includes(later)
    && DIMENSION_NAMES.some(d => PRIOR_EXPOSURE_DIM.test(d) && (c.situation[d] as readonly string[] | undefined)?.includes(earlier))).map(c => c.id);
}

/**
 * Whether an option re-uses a drug, or a drug of the same class (`RECHALLENGE_CLASSES`), that the patient has had.
 * Silent when the prior drug is unrelated, when the option's evidence required that drug or class before it
 * (`requiresPrior`, a required drug that carries it, `requiresPriorClass`: postMONARCH's abemaciclib after a CDK4/6
 * inhibitor was measured in exactly those people), and when a claim of the graph measured the option's drug after it.
 */
export function rechallengeWarnings(
  g: ArgumentGraph, model: DecisionModel, option: string | DecisionOption, priorDrugs: readonly string[], priorLines: readonly PriorLine[] = [],
  treatmentFreeInterval?: TreatmentFreeInterval | string,
): RechallengeWarning[] {
  const opt = typeof option === "string" ? model.options.find(o => o.id === option) : option;
  if (!opt) return [];
  const prior = [...new Set([...priorDrugs, ...priorLines.flatMap(l => (l.drug ? [l.drug] : []))])];
  const priorClasses = new Set(priorLines.flatMap(l => (l.drug ? [] : l.drugClass ? [l.drugClass] : [])));
  const required = new Set(opt.requiresPrior);
  const requiredClasses = new Set((opt.requiresPriorClass ?? []).map(r => r.drugClass));
  const exempt = (p: string, cls?: string) => required.has(p) || [...required].some(r => r.startsWith(`${p}-`))
    || (cls !== undefined && requiredClasses.has(cls)) || Object.entries(RECHALLENGE_CLASSES).some(([c, ds]) => ds.includes(p) && requiredClasses.has(c));
  const status: RechallengeWarning["status"] = treatmentFreeInterval === undefined || !(TREATMENT_FREE_INTERVALS as readonly string[]).includes(treatmentFreeInterval)
    ? "undetermined" : treatmentFreeInterval === "12-months-or-more" ? "exposure" : "warning";
  const when = status === "undetermined" ? "the treatment-free interval is not known" : `the disease came back ${treatmentFreeInterval === "on-treatment" ? "on it" : treatmentFreeInterval === "under-12-months" ? "within 12 months of it" : "12 months or more after it"}`;
  const out: RechallengeWarning[] = [];
  // A fixed combination named by one id (relatlimab-nivolumab) gives each of its components: nivolumab after
  // pembrolizumab is a PD-1 rechallenge whether it is written alone or inside the combination.
  for (const drug of optionDrugs(opt)) {
    for (const p of prior) {
      const shared = p === drug ? undefined : Object.keys(RECHALLENGE_CLASSES).find(c => RECHALLENGE_CLASSES[c].includes(p) && RECHALLENGE_CLASSES[c].includes(drug));
      if (p !== drug && !shared) continue;
      if (exempt(p, shared) || measuredAfter(g, p, drug).length) continue;
      out.push({
        kind: "prior-exposure", option: opt.id, drug, prior: p, relation: p === drug ? "same-drug" : "same-class", ...(shared ? { drugClass: shared } : {}), status,
        detail: `this option gives ${drug} after ${p === drug ? "the same drug" : `${p} (both ${shared})`}; ${when}, and no claim in the graph measured ${drug} after ${p}`,
      });
    }
    for (const cls of priorClasses) {
      if (!RECHALLENGE_CLASSES[cls]?.includes(drug) || requiredClasses.has(cls)) continue;
      out.push({ kind: "prior-exposure", option: opt.id, drug, prior: cls, relation: "same-class", drugClass: cls, status, detail: `this option gives ${drug} after a prior ${cls} line; ${when}` });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// The board
// ---------------------------------------------------------------------------------------------------------------------

export type BoardVerdict = OptionComparison["verdict"] | "prerequisite-unmet";

export type Prerequisite = { drug: string; status: "met" | "carried" | "unmet" | "unknown"; detail: string };

/** Includes the argument-by-argument transferability advisory for the board's reconciled patient. */
export type BoardOption = Omit<OptionComparison, "verdict" | "dominatedBy"> & {
  verdict: BoardVerdict;
  /** Options open for this patient that a head-to-head claim shows to have the stronger case on every count. */
  dominatedBy: string[];
  prerequisites: Prerequisite[];
  /** Atomic criteria and prior-line rules, judged with the atoms and prior lines given (`optionCriteria`). */
  criteria: OptionEvaluation["criteria"];
  rechallenge: RechallengeWarning[];
  /** Safety alerts on this option (patient-safety.ts). One of severity contraindicated or hold takes it out of the ranking. */
  safety: SafetyAlert[];
  /** Safety tests this option's drugs call for that the patient has not stated (pretreatment-screens.ts); never its verdict. */
  requiredScreens: RequiredScreen[];
  /**
   * Whether the trials behind the option could have enrolled this patient (`optionEnrolment`), for an open or pending
   * option when the patient states a fact an enrolment envelope reads. Never its verdict.
   */
  enrolment?: OptionEnrolment;
  /** What a reader must know before relying on this option's evidence for this patient (`boardCaveats`); never its verdict. */
  caveats: BoardCaveat[];
  /** Fertility-preservation prompts for this option's drugs (`fertilityCounsellingFor`); never its verdict. */
  counselling: FertilityPrompt[];
};

/**
 * A caveat on an option's evidence for this patient. It changes nothing the board decides: an option keeps its verdict,
 * eligibility, place in the strata and pending tests.
 *
 *   enrolment-outside        the stated fact is outside the enrolment of every recorded trial behind the option
 *   enrolment-uncertain      the recorded enrolment limits do not settle whether the patient would have been admitted
 *   enrolment-unrecorded     a performance status of 2 or worse, or active brain metastases, and no limit is recorded
 *   cns-evidence-restricted  a supporting claim's analysis was of people without brain metastases, and the patient has them
 *   leptomeningeal           leptomeningeal disease, kept apart from parenchymal brain metastases
 *   receptor-conversion      the primary tumour and a metastatic biopsy give different receptor types
 *   her2-reflex              HER2 IHC 2+ awaits in situ hybridisation before this option can be assessed
 *   acquired-resistance      the disease progressed on an EGFR, ALK or KIT inhibitor: re-test for the mechanism before the
 *                            next line (acquired-resistance.ts). Raised on every option, whatever its eligibility.
 *
 * A caveat's detail and basis are prose for a reader: a fact as words, a cohort by its description, never an id.
 */
export type BoardCaveat = {
  option: string;
  kind: "enrolment-outside" | "enrolment-uncertain" | "enrolment-unrecorded" | "cns-evidence-restricted" | "leptomeningeal" | "receptor-conversion" | "her2-reflex" | "acquired-resistance"
    | "prior-therapy-outside";
  /** The stated dimension, or "priorTherapy" for a treatment history the protocol barred (a stated atom, not a dimension). */
  dimension: Dimension | "priorTherapy";
  values: readonly string[];
  detail: string;
  basis: string;
  /** The cohorts whose enrolment record the caveat reads. */
  cohorts?: string[];
  /** The supporting claims whose analysis the caveat reads. */
  claims?: string[];
};

/** An option the evidence leaves open or pending, excluded by a patient fact; `verdict` is still the evidence's. */
export type BoardContraindicated = ContraindicatedOption & { verdict: BoardVerdict };

export type BoardPending = { option: string; missing: MissingDimension[]; missingPrior: string[]; missingCriteria: string[] };

export type BoardComparison = {
  model: string;
  options: BoardOption[];
  strata: string[][];
  comparable: { winner: string; loser: string; claim: string }[];
  /**
   * Open options a claim compares head to head, whether or not either case is stronger on every count. A pair here and
   * not in `comparable` was compared by a trial, but the certainty of the two cases does not order them.
   */
  headToHead: { a: string; b: string; claims: string[] }[];
  pending: BoardPending[];
  nextTests: { dimension: MissingDimension; resolves: string[] }[];
  coverage: "full" | "partial" | "none";
  conflicts: SituationConflict[];
  /** True when `conflicts` is not empty: the situation cannot exist, so nothing was ranked or left pending. */
  rejected: boolean;
  prerequisiteUnmet: string[];
  rechallenge: RechallengeWarning[];
  /** Options a stated patient fact rules out or puts on hold; never in `strata` or `pending`. */
  contraindicated: BoardContraindicated[];
  /** Safety alerts of severity warning on options the board still ranks or holds pending. */
  safetyWarnings: SafetyAlert[];
  /** Facts the patient states that no option of the model is written on. Returned even when the situation is rejected. */
  unreadFacts: UnreadFact[];
  /** Each unstated pre-treatment screen, with the open or pending options that call for it. Empty when rejected. */
  requiredScreens: { dimension: ScreenDimension; test: string; options: string[]; basis: string; sources: readonly string[] }[];
  /** Open or pending options every recorded trial protocol behind which leaves this patient out (`BoardOption.enrolment`). */
  outsideEnrolment: string[];
};

export type BoardOptions = SafetyContext & {
  /** Drugs already given. Omitted with `priorLines` too, the history is unknown and every prerequisite is pending. */
  priorDrugs?: readonly string[];
  /** A legacy timeline may also report lifetime exposure in priorDrugs. Only the current primary can
   * satisfy a prerequisite. Null means no history is known for this primary, even after JSON replay. */
  priorDrugsForPrimary?: readonly string[] | null;
  treatmentFreeInterval?: TreatmentFreeInterval | string;
};

const tierIndex = (t: GradeTier): number => (t === "untested" ? GRADE_TIERS.length : GRADE_TIERS.indexOf(t));
const OPEN: readonly BoardVerdict[] = ["supported", "uncertain", "contested"];
const byId = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Whether a prior drug satisfies a required one: the same drug, or one that carries it (T-DM1 carries trastuzumab). */
function prerequisiteStatus(req: string, given: ReadonlySet<string> | undefined): Prerequisite {
  if (!given) return { drug: req, status: "unknown", detail: `requires ${req} before it; treatment history not given` };
  if (given.has(req)) return { drug: req, status: "met", detail: `${req} given` };
  const via = [...given].filter(x => x.startsWith(`${req}-`));
  if (via.length) return { drug: req, status: "carried", detail: `requires ${req}; given ${via.join(", ")}, which carries it, though not as the evidence required` };
  return { drug: req, status: "unmet", detail: `requires ${req} before it; not in the history given` };
}

/** Longest-path layering of a strict partial order given by `above` (winner -> losers). */
function layer(ids: readonly string[], beats: ReadonlyMap<string, ReadonlySet<string>>): string[][] {
  const depth = new Map<string, number>();
  const visit = (x: string, seen: Set<string>): number => {
    if (depth.has(x)) return depth.get(x)!;
    if (seen.has(x)) throw new Error(`dominance cycle through ${x}`);
    seen.add(x);
    let d = 0;
    for (const w of ids) if (w !== x && beats.get(w)?.has(x)) d = Math.max(d, visit(w, seen) + 1);
    seen.delete(x);
    depth.set(x, d);
    return d;
  };
  ids.forEach(x => visit(x, new Set()));
  const strata: string[][] = [];
  for (const [x, d] of depth) (strata[d] ??= []).push(x);
  return strata.filter(Boolean).map(s => s.sort(byId));
}

// ---------------------------------------------------------------------------------------------------------------------
// HER2-low, stated either way
// ---------------------------------------------------------------------------------------------------------------------

/** her2LowStatus as her2Expression: low is IHC 1+ or 2+ with negative ISH; ultralow and zero are both IHC 0. */
const HER2_LOW_AS_EXPRESSION: Readonly<Record<string, string>> = { "her2-low": "low", "her2-ultralow": "zero", "her2-zero": "zero" };
/** her2Expression as her2LowStatus: IHC 0 is ultralow or zero, which her2Expression cannot tell apart. */
const HER2_EXPRESSION_AS_LOW: Readonly<Record<string, readonly string[]>> = { low: ["her2-low"], zero: ["her2-ultralow", "her2-zero"] };

export type Her2Bridge = { patient: Situation; bridged: { from: Dimension; to: Dimension }[] };

/**
 * A breast cancer patient who states HER2-low on one of its two dimensions, read on the other as well, so that an option
 * written on either recognises it. Only an unstated dimension is filled; a patient who states both is left as stated
 * (and rejected when the two contradict, by `SITUATION_EXCLUSIONS`). IHC 0 stated as her2Expression zero becomes the
 * two values it may be, ultralow or zero, never one of them.
 */
export function bridgeHer2Low(patient: Situation, cancerParents?: ReadonlyMap<string, string>): Her2Bridge {
  if (!inCancers(patient.cancer, ["breast-cancer"], cancerParents)) return { patient, bridged: [] };
  const low = valuesOf(patient, "her2LowStatus"), expression = valuesOf(patient, "her2Expression");
  const fill = (from: Dimension, to: Dimension, values: string[]): Her2Bridge =>
    values.length ? { patient: { ...patient, [to]: values } as Situation, bridged: [{ from, to }] } : { patient, bridged: [] };
  if (low?.length && !expression?.length) {
    return fill("her2LowStatus", "her2Expression", [...new Set(low.flatMap(v => (HER2_LOW_AS_EXPRESSION[v] ? [HER2_LOW_AS_EXPRESSION[v]] : [])))]);
  }
  if (expression?.length && !low?.length) {
    return fill("her2Expression", "her2LowStatus", [...new Set(expression.flatMap(v => HER2_EXPRESSION_AS_LOW[v] ?? []))]);
  }
  return { patient, bridged: [] };
}

// ---------------------------------------------------------------------------------------------------------------------
// Enrolment envelopes and caveats
// ---------------------------------------------------------------------------------------------------------------------

type BoardEnvelope = ReadEnvelope & Pick<Wave16Envelope, "kpsMin">;

/**
 * A Wave 15 or Wave 16 envelope in the `ReadEnvelope` shape `enrolment-envelope.ts` reads, forwarding exclusive lower
 * bounds, lower female clearance floors, and serum-creatinine alternatives directly to the engine.
 */
function wave15Envelope(r: Wave16Envelope): BoardEnvelope {
  const enrolled = Object.keys(r.enrolled).length ? { enrolled: { ...r.enrolled } } : {};
  return {
    ...(r.ecogMax !== undefined ? { ecogMax: r.ecogMax } : {}), ageMin: r.ageMin, ...(r.ageMax !== undefined ? { ageMax: r.ageMax } : {}), cns: r.cns,
    ...(r.kpsMin !== undefined ? { kpsMin: r.kpsMin } : {}),
    ...(r.renalMinCrCl !== undefined ? { renalMinCrCl: r.renalMinCrCl } : {}),
    ...(r.renalMinCrClExclusive ? { renalMinCrClExclusive: true } : {}),
    ...(r.renalMinCrClFemale !== undefined ? { renalMinCrClFemale: r.renalMinCrClFemale } : {}),
    ...(r.renalSerumCreatinineAlternative ? { renalSerumCreatinineAlternative: r.renalSerumCreatinineAlternative } : {}),
    ...(r.lvefMin !== undefined ? { lvefMin: r.lvefMin } : {}),
    ...(r.lvefMinExclusive ? { lvefMinExclusive: true } : {}),
    ...enrolled,
    sources: r.sources.map(x => ({ label: x.label, url: x.url, text: x.text, checkedOn: x.checkedOn })),
  };
}

// A protocol refresh can share a cohort with Wave 15. Preserve published enrolment
// observations and their citations when only the registry criteria were refreshed.
const WAVE15_ENVELOPES: ReadonlyMap<string, BoardEnvelope> = new Map([
  ...enrolmentEnvelopesWave15.map(r => [r.cohortId, wave15Envelope(r)] as const),
  ...enrolmentEnvelopesWave16.map(r => {
    const previous = enrolmentEnvelopesWave15.find(p => p.cohortId === r.cohortId && p.nctId === r.nctId);
    if (!previous || Object.keys(r.enrolled).length) return [r.cohortId, wave15Envelope(r)] as const;
    const observations = previous.sources.filter(s => s.supports.some(key => key.startsWith("enrolled.")));
    return [r.cohortId, wave15Envelope({ ...r, enrolled: previous.enrolled, sources: [...r.sources, ...observations] })] as const;
  }),
]);
const envelopeGraphs = new WeakMap<ArgumentGraph, EnvelopeGraph>();

/** The graph's cohorts with the Wave 15 envelopes attached where a cohort declares none of its own. */
export function envelopeGraph(g: ArgumentGraph): EnvelopeGraph {
  const cached = envelopeGraphs.get(g);
  if (cached) return cached;
  const cohorts = new Map(g.cohorts);
  for (const [id, envelope] of WAVE15_ENVELOPES) {
    const c = cohorts.get(id);
    if (c && !c.envelope) cohorts.set(id, { ...c, envelope });
  }
  const out: EnvelopeGraph = { cohorts, claims: g.claims, results: g.results };
  envelopeGraphs.set(g, out);
  return out;
}

const CRITERION_DIMENSION: Readonly<Record<EnvelopeCriterion, Dimension>> = {
  ecog: "performanceStatus", age: "ageBand", cns: "cnsMetastasisStatus", renal: "renalFunction", cardiac: "cardiacFunction",
};
const CRITERION_ATOM: Readonly<Partial<Record<EnvelopeCriterion, string>>> = {
  ecog: "ecogScore", age: "ageYears", renal: "creatinineClearanceMlMin", cardiac: "lvefPercent",
};
const ENVELOPE_ATOMS = Object.values(CRITERION_ATOM);

/** Whether the patient states a fact an enrolment envelope reads, so that `optionEnrolment` can say something. */
function envelopeFactsStated(patient: Situation, atoms?: AtomicValues): boolean {
  return ENVELOPE_CRITERIA.some(c => valuesOf(patient, CRITERION_DIMENSION[c])?.length) || ENVELOPE_ATOMS.some(a => typeof atoms?.[a!] === "number")
    // A treatment history a protocol bars (`PRIOR_THERAPY_EXCLUSIONS`) is read beside the envelope, so it alone is enough.
    || PRIOR_THERAPY_EXCLUSIONS.some(x => typeof atoms?.[x.atom] === "string");
}

const ACTIVE_CNS: readonly string[] = ["active-untreated", "active-progressing"];
const POOR_PERFORMANCE: readonly string[] = ["2", "3-4"];

/** A claim statement about an analysis of people without brain metastases, not one that included both. */
const WITHOUT_BRAIN_METASTASES = /(?<!\bwith and )\bwithout (?:known |active |untreated )?brain metastases\b|\bbrain metastases (?:were |was )?excluded\b|\bexclud\w* (?:people |patients )?with (?:known |active |untreated )?brain metastases\b/i;

const ENVELOPE_BASIS = "A trial's protocol set who could enter it, and its result was measured in those people. The bounds are quoted from the trial registry or the paper (the cohort's enrolment envelope). Where none is recorded the board says so and does not assume one. A caveat changes no verdict and no ranking.";
const CNS_RESTRICTED_BASIS = "A result measured only in people without brain metastases says nothing direct about the effect in people with them; transferring it is an extrapolation. A caveat changes no verdict and no ranking.";
const LEPTOMENINGEAL_BASIS = "Leptomeningeal disease is a separate state from parenchymal brain metastases (as the patient profile defines brain-metastasis states), and a protocol that admits brain metastases may still exclude it. A caveat changes no verdict and no ranking.";
const CONVERSION_BASIS = "Hormone receptor and HER2 status can differ between the primary tumour and a later biopsy of metastatic disease (receptor conversion). The options are written on the receptor type the treatment decision rests on, so it must be set from the biopsy the treating team accepts. A caveat changes no verdict and no ranking.";

const findingValues = (f: EnvelopeFinding): string[] => (f.patient === undefined ? [] : typeof f.patient === "number" ? [String(f.patient)] : [...f.patient]);
const enrolledNote = (f: EnvelopeFinding) => (f.enrolled ? ` (${f.enrolled.percent}% of those enrolled were ${f.enrolled.of})` : "");

const NUMBER = /^\d+(?:\.\d+)?$/;
/** Each stated value, or measured number, of a dimension a caveat reads, as a reader reads it. */
const FACT_WORDS: Partial<Record<Dimension, (v: string) => string>> = {
  performanceStatus: v => `ECOG performance status ${v.replace("-", " to ")}`,
  ageBand: v => `age ${v.replace(/-/g, " ")}`,
  cnsMetastasisStatus: v => ({
    none: "no brain metastases", "stable-treated": "treated, stable brain metastases", "active-untreated": "active, untreated brain metastases",
    "active-progressing": "active, progressing brain metastases", leptomeningeal: "leptomeningeal disease",
  } as Record<string, string>)[v] ?? `brain metastases (${v.replace(/-/g, " ")})`,
  renalFunction: v => (NUMBER.test(v) ? `creatinine clearance ${v} mL/min` : ({
    "crcl-60-or-higher": "creatinine clearance 60 mL/min or more", "crcl-30-to-59": "creatinine clearance 30 to 59 mL/min", "crcl-under-30": "creatinine clearance under 30 mL/min",
  } as Record<string, string>)[v] ?? `kidney function (${v.replace(/-/g, " ")})`),
  cardiacFunction: v => (NUMBER.test(v) ? `left ventricular ejection fraction ${v}%` : ({
    "lvef-preserved": "a preserved left ventricular ejection fraction", "lvef-reduced": "a reduced left ventricular ejection fraction",
  } as Record<string, string>)[v] ?? `heart function (${v.replace(/-/g, " ")})`),
};
const RECEPTOR_WORDS: Readonly<Record<string, string>> = {
  "triple-negative": "triple negative", "hr-positive-her2-negative": "hormone receptor positive and HER2 negative", "her2-positive": "HER2 positive",
};
/** A stated fact in words, for a caveat's detail: never a dimension's or a value's id. */
function factWords(dimension: Dimension, values: readonly string[]): string {
  const say = FACT_WORDS[dimension] ?? ((v: string) => RECEPTOR_WORDS[v] ?? v.replace(/-/g, " "));
  return values.map(say).join(" or ");
}
const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A treatment history a protocol barred, as a reader reads it, by its atom (`PRIOR_THERAPY_EXCLUSIONS`). */
const HISTORY_WORDS: Readonly<Record<string, string>> = {
  priorDefinitivePelvicRadiotherapy: "definitive pelvic radiotherapy already given for the cervical cancer",
};

/** A cohort as a reader knows it: its description, without a closing full stop; never its id. */
function cohortWords(g: ArgumentGraph, cohort: string | undefined): string {
  const d = cohort ? envelopeGraph(g).cohorts.get(cohort)?.description : undefined;
  return d ? d.replace(/\.\s*$/, "") : "a trial behind this option";
}

/**
 * What a reader must know before relying on an option's evidence for this patient: see `BoardCaveat`. A side channel,
 * read from the enrolment envelopes, the supporting claims' statements and the stated facts.
 */
export function boardCaveats(
  g: ArgumentGraph, opt: DecisionOption, patient: Situation, atoms: AtomicValues | undefined, enrolment: OptionEnrolment | undefined, safety: readonly SafetyAlert[],
): BoardCaveat[] {
  const out: BoardCaveat[] = [];
  const encoded = new Set(enrolment?.encoded ?? []);
  const cns = valuesOf(patient, "cnsMetastasisStatus");
  const leptomeningeal = allIn(cns, ["leptomeningeal"]);

  for (const criterion of ENVELOPE_CRITERIA) {
    if (!enrolment) continue;
    const measuredOutside = enrolment.cohorts.some(c => c.findings.some(x => x.criterion === criterion && x.via === "atom" && x.fit === "outside"));
    if (encoded.has(criterion) && !measuredOutside) continue;
    const dimension = CRITERION_DIMENSION[criterion];
    const stated = enrolment.cohorts.flatMap(c => {
      const f = c.findings.find(x => x.criterion === criterion);
      // A measured atom that explicitly falls outside the protocol envelope (e.g., ageYears: 17 vs ageMin: 18)
      // must surface an enrolment-outside caveat even when the option encodes a categorical age band.
      return f && f.fit !== "not-stated" && (!f.encodedByOption || (f.via === "atom" && f.fit === "outside")) ? [{ cohort: c.from ?? c.cohort, f }] : [];
    });
    if (stated.length) {
      const told = stated.filter(x => x.f.via !== "none");
      if (!told.length || stated.some(x => x.f.fit === "inside")) continue;
      const values = findingValues(told[0].f);
      const bounds = stated.map(x => `${cohortWords(g, x.cohort)}: ${x.f.bound}${enrolledNote(x.f)}`).join("; ");
      const fact = factWords(dimension, values);
      if (stated.every(x => x.f.fit === "outside")) {
        out.push({ option: opt.id, kind: "enrolment-outside", dimension, values, cohorts: stated.map(x => x.cohort), basis: ENVELOPE_BASIS,
          detail: `${sentence(fact)} is outside the enrolment of every recorded trial behind this option (${bounds}): its result was not measured in people like this patient on that count, so it is extrapolated here` });
      } else {
        out.push({ option: opt.id, kind: "enrolment-uncertain", dimension, values, cohorts: stated.map(x => x.cohort), basis: ENVELOPE_BASIS,
          detail: `${sentence(fact)}: the recorded enrolment of the trials behind this option (${bounds}) does not settle whether this patient would have been admitted; check the protocol before relying on its result` });
      }
      continue;
    }
    // No directly comparable limit. Check for a bound on a different performance scale first.
    const ecog = typeof atoms?.ecogScore === "number" ? atoms.ecogScore : undefined;
    const values = valuesOf(patient, dimension);
    if (criterion === "ecog" && ((ecog !== undefined && ecog >= 2) || (ecog === undefined && allIn(values, POOR_PERFORMANCE)))) {
      const v = ecog !== undefined ? [String(ecog)] : [...values!];
      // A Karnofsky bound survives inheritance (and a pooled cohort's parents' agreement), but cannot decide an ECOG
      // score. Report it even when the board also raises a separate fitness warning for the stated performance status.
      const kps = enrolment.cohorts.flatMap(c => {
        const envelope = c.from ? resolveCohortEnvelope(envelopeGraph(g), c.from).envelope : undefined;
        return envelope?.kpsMin === undefined ? [] : [{ id: c.from!, min: envelope.kpsMin }];
      });
      if (kps.length) {
        const bounds = [...new Set(kps.map(k => `KPS ≥ ${k.min}`))].join(" or ");
        out.push({ option: opt.id, kind: "enrolment-uncertain", dimension, values: v, cohorts: kps.map(k => k.id), basis: ENVELOPE_BASIS,
          detail: `The trial used the Karnofsky performance scale (${bounds}). ECOG ${v.join(" or ")} alone cannot establish whether this requirement was met.` });
        continue;
      }
      if (safety.some(a => a.dimension === dimension)) continue;
      out.push({ option: opt.id, kind: "enrolment-unrecorded", dimension, values: v, basis: ENVELOPE_BASIS,
        detail: `${sentence(factWords("performanceStatus", v))}: no enrolment limit on performance status is recorded here for the trials behind this option, so whether they admitted anyone this unwell is not known; read the protocol before extrapolating its result` });
    }
    if (criterion === "cns" && allIn(values, ACTIVE_CNS) && !safety.some(a => a.dimension === dimension)) {
      out.push({ option: opt.id, kind: "enrolment-unrecorded", dimension, values: [...values!], basis: ENVELOPE_BASIS,
        detail: `${sentence(factWords("cnsMetastasisStatus", values!))}: no brain-metastasis limit is recorded here for the trials behind this option, so whether they admitted active brain metastases is not known; CNS-directed treatment and the protocol's brain-metastasis criteria need review before relying on its result` });
    }
  }

  // A treatment the protocol barred, already given (`PRIOR_THERAPY_EXCLUSIONS`): the history behind an "outside" verdict,
  // in words. The envelope has no field for it, so the criteria above never print it. One caveat per bar.
  const said = new Set<string>();
  for (const c of enrolment?.cohorts ?? []) for (const h of c.history ?? []) {
    const key = `${h.from}\u0000${h.atom}`;
    if (said.has(key)) continue;
    said.add(key);
    out.push({ option: opt.id, kind: "prior-therapy-outside", dimension: "priorTherapy", values: [h.value], cohorts: [h.from], basis: ENVELOPE_BASIS,
      detail: `${sentence(HISTORY_WORDS[h.atom] ?? "a treatment already given")} is outside the enrolment of the trial behind this option (${cohortWords(g, h.from)}: ${h.bound}): its protocol barred it, so the result was not measured in people like this patient and is extrapolated here` });
  }

  // A supporting analysis of people without brain metastases, for a patient with them.
  if (cns?.length && !cns.includes("none") && !encoded.has("cns")) {
    const restricted = opt.argumentsFor.flatMap(a => {
      const c = g.claims.get(a.claim);
      if (!c) return [];
      const byStatement = WITHOUT_BRAIN_METASTASES.test(c.statement);
      const bySituation = allIn(valuesOf(c.situation, "cnsMetastasisStatus"), ["none"]);
      return byStatement || bySituation ? [{ id: c.id, statement: c.statement }] : [];
    });
    if (restricted.length) {
      out.push({ option: opt.id, kind: "cns-evidence-restricted", dimension: "cnsMetastasisStatus", values: [...cns], claims: restricted.map(r => r.id), basis: CNS_RESTRICTED_BASIS,
        detail: `${sentence(factWords("cnsMetastasisStatus", cns))}: ${restricted.length > 1 ? `${restricted.length} supporting results rest on analyses` : "a supporting result rests on an analysis"} that excluded people with brain metastases ("${restricted[0].statement}"), so the result may not transfer to this patient` });
    }
  }

  if (leptomeningeal && !encoded.has("cns")) {
    const recorded = (enrolment?.cohorts ?? []).flatMap(c => {
      const e = envelopeGraphCohortLepto(g, c.from);
      return e ? [`${cohortWords(g, c.from)}: leptomeningeal disease ${e}`] : [];
    });
    out.push({ option: opt.id, kind: "leptomeningeal", dimension: "cnsMetastasisStatus", values: [...cns!], basis: LEPTOMENINGEAL_BASIS,
      detail: `Leptomeningeal disease is not parenchymal brain metastasis, and ${recorded.length ? `the recorded enrolment says ${recorded.join("; ")}` : "no record here says whether the trials behind this option admitted it"}; this option's evidence does not cover it without that check, and leptomeningeal disease needs neuro-oncology review` });
  }

  // Receptor conversion: the primary and a metastatic biopsy give different receptor types.
  const primary = valuesOf(patient, "primaryReceptorStatus"), metastatic = valuesOf(patient, "metastaticReceptorStatus");
  if (primary?.length && metastatic?.length && !primary.some(v => metastatic.includes(v))) {
    const decision = valuesOf(patient, "receptorStatus");
    out.push({ option: opt.id, kind: "receptor-conversion", dimension: "metastaticReceptorStatus", values: [...metastatic], basis: CONVERSION_BASIS,
      detail: `The primary tumour is ${factWords("primaryReceptorStatus", primary)} but the metastatic biopsy is ${factWords("metastaticReceptorStatus", metastatic)}: the receptor type is discordant between the primary tumour and the metastatic biopsy (receptor conversion); confirm the metastatic result and select treatment on the type the board accepts`
        + (decision?.length ? `, stated here as ${factWords("receptorStatus", decision)}` : "; the receptor type these options are written on is not stated") });
  }
  return out;
}

/** The leptomeningeal policy a cohort's envelope records, if any. */
function envelopeGraphCohortLepto(g: ArgumentGraph, cohort: string | undefined): string | undefined {
  return cohort ? envelopeGraph(g).cohorts.get(cohort)?.envelope?.leptomeningeal : undefined;
}

/**
 * A board's comparison of a decision model's options for one patient (see the module comment). `opts.priorDrugs` and
 * `opts.priorLines` give the treatment history; with neither, the history is unknown, and an option with a
 * prerequisite is pending on it rather than assumed met or unmet.
 */
export function compareOptionsForBoard(g: ArgumentGraph, model: DecisionModel, rawPatient: Situation, opts: BoardOptions = {}): BoardComparison {
  // Scope both named prerequisites and the fallback that turns a drug into a line of unknown outcome.
  if (opts.priorDrugsForPrimary !== undefined) opts = { ...opts, priorDrugs: opts.priorDrugsForPrimary ?? undefined };
  const patient = resolveHer2Reflex(rawPatient, opts.atoms);
  const conflicts = situationConflicts(patient, g.cancerParents);
  const historyKnown = opts.priorDrugs !== undefined || opts.priorLines !== undefined;
  const given = historyKnown ? new Set([...(opts.priorDrugs ?? []), ...(opts.priorLines ?? []).flatMap(l => (l.drug ? [l.drug] : []))]) : undefined;
  const unreadFacts = unreadFactsFor(model, patient, g.cancerParents).filter(f => {
    if (f.dimension !== "her2Reflex") return true;
    const read = readDimensions(model, g.cancerParents);
    return !HER2_DIMENSIONS.some(d => read.has(d));
  });
  if (conflicts.length) {
    return {
      model: model.id, options: [], strata: [], comparable: [], headToHead: [], pending: [], nextTests: [], coverage: "none", conflicts, rejected: true,
      prerequisiteUnmet: [], rechallenge: [], contraindicated: [], safetyWarnings: [], unreadFacts, requiredScreens: [], outsideEnrolment: [],
    };
  }
  return boardFor(g, model, bridgeHer2Low(patient, g.cancerParents), unreadFacts, opts, historyKnown, given, conflicts);
}

const REPRODUCTIVE_GATES: ReadonlySet<string> = new Set(["pregnancy-contraindicated", "pregnancy-fetal-harm", "pregnancy-label-no-statement", "pregnancy-label-unchecked", "cyp2d6-tamoxifen"]);

/**
 * A reproductive or CYP2D6 alert its option's own drugs raised, with the drugs of the backbones its trials allowed
 * (`safetyRegimens`) that the same gate reads added. patient-safety.ts consults a backbone only when the option's own
 * drugs leave a gate silent, so a pregnant patient was told about the option's own drug and not about the
 * chemotherapy its trials gave with it. The severity stays the alert's own; the detail names the backbone drugs added.
 */
function withReproductiveBackbones(alerts: SafetyAlert[], options: ReadonlyMap<string, DecisionOption>, patient: Situation): SafetyAlert[] {
  return alerts.map(a => {
    const o = options.get(a.option);
    if (!REPRODUCTIVE_GATES.has(a.gate) || !o?.coAdministered?.length) return a;
    const drugs = [...new Set(safetyRegimens(o).flat())];
    const found = reproductiveSafetyFindings(drugs, patient, { optionId: o.id }).alerts.find(f => f.gate === a.gate);
    const extra = [...new Set((found?.drugs ?? []).map(d => (d === "fluorouracil-topical" ? "fluorouracil" : d)))].filter(d => !a.drugs.includes(d));
    if (!extra.length) return a;
    return { ...a, drugs: [...a.drugs, ...extra], detail: `${a.detail}; a backbone the trials allowed with it also gives ${extra.join(", ")}, which the same label warning covers` };
  });
}

function boardFor(
  g: ArgumentGraph, model: DecisionModel, bridge: Her2Bridge, rawUnread: UnreadFact[], opts: BoardOptions,
  historyKnown: boolean, given: ReadonlySet<string> | undefined, conflicts: SituationConflict[],
): BoardComparison {
  const patient = bridge.patient;
  // A fact read through its bridged twin was weighed, so it is not unread.
  const read = bridge.bridged.length ? readDimensions(model, g.cancerParents) : undefined;
  const unreadFacts = rawUnread.filter(f => !bridge.bridged.some(b => b.from === f.dimension && read!.has(b.to)));
  const base = compareOptions(g, model, patient);
  // A prior-line rule needs lines; drugs alone are lines of unknown outcome, which meet only a rule asking for any.
  const lines: EvaluationContext["priorLines"] = opts.priorLines ?? (opts.priorDrugs ? opts.priorDrugs.map(drug => ({ drug, outcome: "ongoing" as const })) : undefined);
  const context = { atoms: opts.atoms, priorLines: lines, safetyHolds: opts.safetyHolds };
  const evaluated = new Map(evaluateDecision(g, model, patient, context).map(o => [o.id, o]));
  const modelOptions = new Map(model.options.map(o => [o.id, o]));
  const alerts = withReproductiveBackbones(contraindicationAlertsFor(g, model, patient, [...evaluated.values()], context), modelOptions, patient);
  const resistance = acquiredResistanceFindings(patient, opts.priorLines, g.cancerParents);
  const excluded = new Map(excludedOptions(alerts).map(c => [c.option, c]));

  const options: BoardOption[] = base.options.map(b => {
    const ev = evaluated.get(b.id)!;
    const opt = modelOptions.get(b.id)!;
    const prerequisites = opt.requiresPrior.map(r => prerequisiteStatus(r, given));
    // With drugs but no lines, a line's outcome is unknown: a class rule that asks for one is pending, not unmet.
    const classRules = ev.criteria.filter(c => c.kind === "requires-prior-line").map((c, k) => {
      const req = opt.requiresPriorClass?.[k];
      const outcomeUnknown = !opts.priorLines && req?.outcome && req.outcome !== "any" && [...(given ?? [])].some(d => lineInClass({ drug: d, outcome: "ongoing" }, req.drugClass));
      return outcomeUnknown && c.eligibility === "ineligible" ? { ...c, eligibility: "undetermined" as const, detail: `${c.detail}; a ${req!.drugClass} drug was given, with its outcome not recorded` } : c;
    });
    // A contraindication criterion is the board's to report, as contraindicated under the evidence's own verdict.
    const otherCriteria = ev.criteria.filter(c => c.kind !== "requires-prior-line" && c.kind !== "contraindication");
    const unmet = prerequisites.some(p => p.status === "unmet") || classRules.some(c => c.eligibility === "ineligible");
    const unknownPrior = prerequisites.some(p => p.status === "unknown") || classRules.some(c => c.eligibility === "undetermined");
    let verdict: BoardVerdict;
    if (ev.situationEligibility === "ineligible" || otherCriteria.some(c => c.eligibility === "ineligible")) verdict = "ineligible";
    else if (unmet) verdict = "prerequisite-unmet";
    else if (ev.situationEligibility === "undetermined" || unknownPrior || otherCriteria.some(c => c.eligibility === "undetermined")) verdict = "undetermined";
    else {
      // The verdict compareOptions gives an eligible option, from the same graded arguments: supported needs a
      // comparative (effect) claim of moderate certainty or better, so uncontrolled rates alone stay uncertain.
      verdict = b.against.length && tierIndex(b.strongestAgainst) <= tierIndex(b.strongestFor) ? "contested"
        : tierIndex(b.strongestFor) <= 1 && tierIndex(b.strongestComparative) <= 1 && b.openDefeaters.length === 0 ? "supported" : "uncertain";
    }
    const open = OPEN.includes(verdict) || verdict === "undetermined";
    const rechallenge = historyKnown && open ? rechallengeWarnings(g, model, opt, opts.priorDrugs ?? [], opts.priorLines ?? [], opts.treatmentFreeInterval) : [];
    const safety = alerts.filter(a => a.option === b.id);
    const enrolment = open && envelopeFactsStated(patient, opts.atoms) ? optionEnrolment(envelopeGraph(g), opt, patient, opts.atoms) : undefined;
    const caveats = open ? boardCaveats(g, opt, patient, opts.atoms, enrolment, safety) : [];
    if (open && patient.her2Reflex && HER2_DIMENSIONS.some(d => ev.missingDimensions.includes(d))) {
      caveats.push({
        option: opt.id, kind: "her2-reflex", dimension: "her2Reflex", values: patient.her2Reflex,
        detail: "HER2 IHC is 2+. Obtain the reflex in situ hybridisation (ISH, for example FISH) result before choosing treatment based on HER2 status.",
        basis: "The reported IHC 2+ result is awaiting confirmation. Apply the HER2 criteria for this cancer and treatment when the result is available.",
      });
    }
    return {
      ...b, applies: OPEN.includes(verdict) && !excluded.has(b.id), eligibility: ev.eligibility, missingDimensions: ev.situationEligibility === "undetermined" ? ev.missingDimensions : [],
      verdict, dominatedBy: [], prerequisites, criteria: [...otherCriteria, ...classRules], rechallenge, safety,
      requiredScreens: open ? requiredScreensFor(opt, patient, g.cancerParents, opts.atoms) : [],
      ...(enrolment ? { enrolment } : {}),
      caveats: [
        ...caveats,
        // Whatever the option's eligibility: after progression on these inhibitors every option may be the wrong one.
        ...resistance.map((r): BoardCaveat => ({ option: b.id, kind: "acquired-resistance", dimension: r.dimension, values: r.values, detail: r.detail, basis: r.basis })),
      ],
      counselling: open ? fertilityCounsellingFor(opt, patient) : [],
    };
  });

  // A contraindication takes an option the evidence leaves open or pending out of both; one already out stays as it was.
  const safetyExcluded = (o: BoardOption) => excluded.has(o.id) && (OPEN.includes(o.verdict) || o.verdict === "undetermined");
  const contraindicated: BoardContraindicated[] = options.filter(safetyExcluded).map(o => ({ ...excluded.get(o.id)!, verdict: o.verdict }));
  const available = options.filter(o => OPEN.includes(o.verdict) && !safetyExcluded(o));
  const pairOf = new Map(base.pairs.filter(p => p.relation === "head-to-head").flatMap(p => [[`${p.a}\u0000${p.b}`, p], [`${p.b}\u0000${p.a}`, p]]));
  const beats = new Map<string, Set<string>>();
  const comparable: BoardComparison["comparable"] = [];
  for (const loser of available) {
    for (const winner of available) {
      if (winner === loser) continue;
      const pair = pairOf.get(`${winner.id}\u0000${loser.id}`);
      if (!pair) continue;
      const claims = pair.claims;
      // compareOptions' dominance: a stronger case on every count, between options a claim compares head to head, and
      // never over an option a head-to-head claim favours.
      if (dominates(winner, loser, pair)) {
        loser.dominatedBy.push(winner.id);
        (beats.get(winner.id) ?? beats.set(winner.id, new Set()).get(winner.id)!).add(loser.id);
        for (const claim of claims) comparable.push({ winner: winner.id, loser: loser.id, claim });
      }
    }
    loser.dominatedBy.sort(byId);
  }
  comparable.sort((x, y) => byId(x.winner, y.winner) || byId(x.loser, y.loser) || byId(x.claim, y.claim));
  const openIds = new Set(available.map(o => o.id));
  const headToHead = base.pairs.filter(p => p.relation === "head-to-head" && openIds.has(p.a) && openIds.has(p.b))
    .map(p => (byId(p.a, p.b) <= 0 ? { a: p.a, b: p.b, claims: [...p.claims].sort(byId) } : { a: p.b, b: p.a, claims: [...p.claims].sort(byId) }))
    .sort((x, y) => byId(x.a, y.a) || byId(x.b, y.b));
  // Keep negative trials visible, below every open option with evidence in its favour.
  // Only the layering graph gets these edges. comparable and dominatedBy require a real
  // head-to-head claim. An option with no arguments either way gets no new edges.
  const againstOnly = available.filter(o => !o.for.length && o.against.length);
  if (againstOnly.length) {
    for (const o of available) {
      if (!o.for.length) continue;
      const below = beats.get(o.id) ?? new Set<string>();
      for (const other of againstOnly) below.add(other.id);
      beats.set(o.id, below);
    }
  }
  const strata = layer(available.map(o => o.id), beats);

  const pending: BoardPending[] = options.filter(o => o.verdict === "undetermined" && !safetyExcluded(o)).map(o => ({
    option: o.id,
    missing: o.missingDimensions,
    missingPrior: o.prerequisites.filter(p => p.status === "unknown").map(p => p.drug)
      .concat(o.criteria.filter(c => c.kind === "requires-prior-line" && c.eligibility === "undetermined").map(c => c.detail)),
    missingCriteria: o.criteria.filter(c => c.kind !== "requires-prior-line" && c.eligibility === "undetermined").map(c => c.detail),
  }));
  const resolves = new Map<MissingDimension, string[]>();
  for (const p of pending) for (const d of p.missing) (resolves.get(d) ?? resolves.set(d, []).get(d)!).push(p.option);
  const nextTests = [...resolves].map(([dimension, ids]) => ({ dimension, resolves: ids.sort(byId) }))
    .sort((a, b) => b.resolves.length - a.resolves.length || DIMENSION_NAMES.indexOf(a.dimension as Dimension) - DIMENSION_NAMES.indexOf(b.dimension as Dimension));

  const openOrPending = new Set([...available.map(o => o.id), ...pending.map(p => p.option)]);
  const screens = new Map<ScreenDimension, BoardComparison["requiredScreens"][number]>();
  for (const o of options) {
    if (!openOrPending.has(o.id)) continue;
    for (const r of o.requiredScreens) {
      const s = screens.get(r.dimension) ?? screens.set(r.dimension, { dimension: r.dimension, test: r.test, options: [], basis: r.basis, sources: r.sources }).get(r.dimension)!;
      s.options.push(o.id);
    }
  }
  return {
    model: model.id, options, strata, comparable, headToHead, pending, nextTests,
    coverage: available.length === 0 && pending.length === 0 ? "none" : pending.length ? "partial" : "full",
    conflicts, rejected: false,
    prerequisiteUnmet: options.filter(o => o.verdict === "prerequisite-unmet").map(o => o.id).sort(byId),
    rechallenge: options.flatMap(o => o.rechallenge),
    contraindicated,
    safetyWarnings: options.filter(o => openOrPending.has(o.id)).flatMap(o => o.safety.filter(a => a.severity === "warning")),
    unreadFacts,
    requiredScreens: [...screens.values()].map(s => ({ ...s, options: s.options.sort(byId) }))
      .sort((a, b) => DIMENSION_NAMES.findIndex(d => d === a.dimension) - DIMENSION_NAMES.findIndex(d => d === b.dimension)),
    outsideEnrolment: options.filter(o => openOrPending.has(o.id) && o.enrolment?.fit === "outside").map(o => o.id).sort(byId),
  };
}

/** A board's answer with the options it would put first: the top stratum, once contraindicated options are taken out. */
export type TumorBoardAssessment = BoardComparison & { topOptions: string[] };

/**
 * The tumor board's assessment of one patient: `compareOptionsForBoard`, with `topOptions` the top stratum. A
 * contraindicated option is never among them, and every fact the patient gave is either read by the model or listed in
 * `unreadFacts`.
 */
export function tumorBoard(g: ArgumentGraph, model: DecisionModel, patient: Situation, opts: BoardOptions = {}): TumorBoardAssessment {
  const b = compareOptionsForBoard(g, model, patient, opts);
  return { ...b, topOptions: [...(b.strata[0] ?? [])] };
}

// ---------------------------------------------------------------------------------------------------------------------
// Trajectories
// ---------------------------------------------------------------------------------------------------------------------

export type TrajectoryStep = {
  model: DecisionModel;
  patient: Situation;
  option: string;
  /** How the step's treatment ended. relapsed: the disease came back after it; progressed: it grew while on it. */
  outcome?: "completed" | "progressed" | "relapsed";
  /** Time from the last treatment to this step's decision, for rechallenge (`rechallengeWarnings`). */
  treatmentFreeInterval?: TreatmentFreeInterval;
};

export type TrajectoryIssue = {
  step: number;
  kind: "unknown-option" | "situation-conflict" | "derived-contradiction" | "state-regression" | "cancer-change"
    | "ineligible" | "prerequisite-unmet" | "undetermined" | "prior-exposure" | "contraindicated" | "safety-warning";
  severity: "error" | "warning";
  detail: string;
};

/**
 * Dimensions a treatment history settles. When the drugs given before a step include one of `drugs` (given at a step
 * whose phase is among `atPhases`, when stated), the step's patient cannot state a value among `forbids`. With
 * `requiresHistory`, the converse holds when the whole history is given (`initialPrior`): a patient who states one of
 * `requiresHistory` must have had one of `drugs`.
 */
export type DerivedDimension = {
  dimension: Dimension;
  cancers: readonly string[];
  drugs: readonly string[];
  atPhases?: readonly string[];
  forbids: readonly string[];
  requiresHistory?: readonly string[];
};

const ARPI = RECHALLENGE_CLASSES["androgen-receptor-pathway-inhibitor"];
const PD1 = DRUG_CLASSES["pd1-pdl1-inhibitor"];

export const DERIVED_DIMENSIONS: readonly DerivedDimension[] = [
  { dimension: "priorArpi", cancers: ["prostate"], drugs: ARPI, forbids: ["not-given"], requiresHistory: ["given"] },
  { dimension: "priorTaxane", cancers: ["prostate"], drugs: ["docetaxel", "cabazitaxel", "paclitaxel"], forbids: ["not-given"], requiresHistory: ["given"] },
  { dimension: "priorCarT", cancers: ["dlbcl"], drugs: ["axicabtagene-ciloleucel", "lisocabtagene-maraleucel", "tisagenlecleucel"], forbids: ["not-given"], requiresHistory: ["given"] },
  { dimension: "priorBcma", cancers: ["multiple-myeloma"], drugs: ["ciltacabtagene-autoleucel", "idecabtagene-vicleucel"], forbids: ["none", "adc", "bispecific-or-other"] },
  { dimension: "neoadjuvantImmunotherapy", cancers: ["breast-cancer", "lung-cancer", "urothelial"], drugs: PD1, atPhases: ["neoadjuvant"], forbids: ["not-given"] },
  { dimension: "adjuvantImmunotherapy", cancers: ["breast-cancer", "lung-cancer", "urothelial", "melanoma", "rcc"], drugs: PD1, atPhases: ["adjuvant-after-primary-surgery", "post-neoadjuvant"], forbids: ["not-given"] },
  { dimension: "adjuvantChemotherapy", cancers: ["lung-cancer"], drugs: ["cisplatin", "carboplatin"], atPhases: ["adjuvant-after-primary-surgery"], forbids: ["not-given"] },
];

const CURATIVE_PHASES = ["neoadjuvant", "post-neoadjuvant", "adjuvant-after-primary-surgery", "extended-adjuvant"];
const METASTATIC_PHASES = ["metastatic-first-line", "metastatic-later-line", "metastatic-maintenance"];

/**
 * States a disease does not leave once it is in them. Each pair: once an earlier step is wholly in `from`, a later
 * step may not be wholly in `to`.
 */
const ONE_WAY: { dimension: Dimension; from: readonly string[]; to: readonly string[]; why: string }[] = [
  { dimension: "prostateDiseaseState", from: ["mcrpc"], to: ["mhspc"], why: "castration-resistant disease does not become hormone-sensitive again" },
  { dimension: "phase", from: METASTATIC_PHASES, to: CURATIVE_PHASES, why: "treatment of metastatic disease does not return to the treatment of a primary tumour" },
  { dimension: "phase", from: ["metastatic-later-line"], to: ["metastatic-first-line"], why: "a later line does not come before the first" },
  { dimension: "dlbclLine", from: ["second-line", "third-line-or-later"], to: ["first-line"], why: "a later line does not come before the first" },
  { dimension: "dlbclLine", from: ["third-line-or-later"], to: ["second-line"], why: "a later line does not come before an earlier one" },
  { dimension: "myelomaSetting", from: ["relapsed-refractory"], to: ["newly-diagnosed"], why: "relapsed disease is not newly diagnosed" },
];

/**
 * Follow one patient across decision models: each step's option is checked for that step's situation, with every drug
 * of earlier steps (and `initialPrior`) as treatment already given. Beyond each step's own checks, a step must agree
 * with the steps before it: a dimension the history settles (`DERIVED_DIMENSIONS`: abiraterone given means prior ARPI
 * given) may not be stated otherwise, a one-way state may not reverse (`ONE_WAY`), and the cancer may not change.
 * Errors make the trajectory invalid; undetermined eligibility and rechallenge are warnings.
 *
 * `initialPrior` is the treatment before the first step. Given, the history is complete, and a step that states a
 * prior treatment no step gave (prior ARPI given, with no ARPI anywhere) contradicts it. Omitted, earlier treatment is
 * unknown, and only what the trajectory itself gave is checked.
 */
export function validateTrajectory(g: ArgumentGraph, steps: readonly TrajectoryStep[], initialPrior?: readonly string[]) {
  const issues: TrajectoryIssue[] = [];
  const given: { drug: string; step: number; phase?: readonly string[] }[] = (initialPrior ?? []).map(drug => ({ drug, step: -1 }));
  const lines: PriorLine[] = (initialPrior ?? []).map(drug => ({ drug, outcome: "completed" }));
  const results: { index: number; model: string; option: string; verdict: BoardVerdict | "unknown-option"; issues: TrajectoryIssue[] }[] = [];
  steps.forEach((s, i) => {
    const mine: TrajectoryIssue[] = [];
    const add = (kind: TrajectoryIssue["kind"], severity: TrajectoryIssue["severity"], detail: string) => mine.push({ step: i, kind, severity, detail });
    const cancers = [s.patient.cancer, ...cancerAncestors(s.patient.cancer, g.cancerParents)];

    for (const c of situationConflicts(s.patient, g.cancerParents)) add("situation-conflict", "error", `${c.rule}: ${c.detail}`);
    if (i > 0) {
      const prev = steps[i - 1].patient;
      // One cancer, or one within the other (muscle-invasive bladder cancer, then metastatic urothelial carcinoma).
      if (cancerRelation(prev.cancer, s.patient.cancer, g.cancerParents) === "differs") add("cancer-change", "error", `step ${i - 1} is ${prev.cancer} and step ${i} is ${s.patient.cancer}`);
    }
    for (let j = 0; j < i; j++) {
      for (const w of ONE_WAY) {
        const before = valuesOf(steps[j].patient, w.dimension), now = valuesOf(s.patient, w.dimension);
        if (allIn(before, w.from) && allIn(now, w.to)) add("state-regression", "error", `${w.dimension} ${before!.join("|")} at step ${j}, then ${now!.join("|")} at step ${i}: ${w.why}`);
      }
    }
    for (const r of DERIVED_DIMENSIONS) {
      if (!r.cancers.some(c => cancers.includes(c))) continue;
      const stated = valuesOf(s.patient, r.dimension);
      if (!stated) continue;
      const hits = given.filter(x => r.drugs.includes(x.drug) && (!r.atPhases || (x.phase !== undefined && x.phase.every(p => r.atPhases!.includes(p)))));
      if (hits.length && allIn(stated, r.forbids)) {
        add("derived-contradiction", "error", `${r.dimension}=${stated.join("|")}, but ${hits.map(h => `${h.drug} (${h.step < 0 ? "before the first step" : `step ${h.step}`})`).join(", ")} was given before it`);
      } else if (!hits.length && initialPrior !== undefined && r.requiresHistory && allIn(stated, r.requiresHistory)
        && !given.some(x => r.drugs.includes(x.drug))) {
        add("derived-contradiction", "error", `${r.dimension}=${stated.join("|")}, but no ${r.dimension} drug is in the complete history given`);
      }
    }

    const opt = s.model.options.find(o => o.id === s.option);
    let verdict: BoardVerdict | "unknown-option" = "unknown-option";
    if (!opt) add("unknown-option", "error", `${s.model.id} has no option ${s.option}`);
    else {
      // The interval runs from the last treatment: stated for this step, or on treatment when the step before it
      // progressed. It says nothing of drugs from steps further back, which are reported with the interval open.
      const prevStep = i > 0 ? steps[i - 1] : undefined;
      const interval = s.treatmentFreeInterval ?? (prevStep?.outcome === "progressed" ? "on-treatment" : undefined);
      const board = situationConflicts(s.patient, g.cancerParents).length
        ? undefined
        : compareOptionsForBoard(g, s.model, s.patient, { priorDrugs: given.map(x => x.drug), priorLines: lines });
      const bo = board?.options.find(o => o.id === s.option);
      if (bo) {
        verdict = bo.verdict;
        if (bo.verdict === "ineligible") add("ineligible", "error", `${s.option} does not apply: ${bo.eligibilityGaps.map(x => `${x.dimension} (${x.kind})`).join(", ") || "a criterion rules it out"}`);
        if (bo.verdict === "prerequisite-unmet") add("prerequisite-unmet", "error", bo.prerequisites.filter(p => p.status === "unmet").map(p => p.detail).concat(bo.criteria.filter(c => c.kind === "requires-prior-line" && c.eligibility === "ineligible").map(c => c.detail)).join("; "));
        if (bo.verdict === "undetermined") add("undetermined", "warning", `${s.option} turns on ${bo.missingDimensions.join(", ") || "what is not yet known"}`);
        const ci = board!.contraindicated.find(c => c.option === s.option);
        if (ci) add("contraindicated", "error", `${s.option} is ${ci.severity === "hold" ? "on hold" : "contraindicated"}: ${ci.reasons.map(r => r.detail).join("; ")}`);
        for (const w of bo.safety.filter(a => a.severity === "warning")) add("safety-warning", "warning", w.detail);
        const last = given.filter(x => x.step === i - 1).map(x => x.drug);
        const earlier = given.filter(x => x.step !== i - 1 && !last.includes(x.drug)).map(x => x.drug);
        const warnings = bo.verdict === "ineligible" || bo.verdict === "prerequisite-unmet" ? [] : [
          ...rechallengeWarnings(g, s.model, opt, last, [], interval),
          ...rechallengeWarnings(g, s.model, opt, earlier, []),
        ];
        for (const w of warnings) add("prior-exposure", "warning", `${w.detail} (${w.status})`);
      }
      const outcome: PriorLine["outcome"] = s.outcome === "completed" ? "completed" : s.outcome ? "progressed" : "completed";
      for (const drug of optionDrugs(opt)) {
        given.push({ drug, step: i, phase: valuesOf(s.patient, "phase") });
        lines.push({ drug, outcome });
      }
    }
    issues.push(...mine);
    results.push({ index: i, model: s.model.id, option: s.option, verdict, issues: mine });
  });
  return { valid: !issues.some(x => x.severity === "error"), steps: results, issues, priorDrugs: [...new Set(given.map(x => x.drug))] };
}
