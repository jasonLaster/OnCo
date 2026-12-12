import type { ArgumentGraph } from "./argument";
import { evaluateDecision, optionSituations, type DecisionModel, type DecisionOption, type OptionEvaluation } from "./decision";
import { DRUG_CLASSES, interventionDrugs } from "./intervention";
import { DIMENSION_NAMES, normalizeSituation, type Dimension, type Situation } from "./situation";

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
 */

// ---------------------------------------------------------------------------------------------------------------------
// Drugs
// ---------------------------------------------------------------------------------------------------------------------

/** Regimens the corpus names with one id, by their component drugs. Definitions of the acronyms, nothing more. */
export const REGIMEN_COMPONENTS: { readonly [regimen: string]: readonly string[] } = {
  folfirinox: ["fluorouracil", "leucovorin", "irinotecan", "oxaliplatin"],
  nalirifox: ["liposomal-irinotecan", "fluorouracil", "leucovorin", "oxaliplatin"],
  folfox: ["fluorouracil", "leucovorin", "oxaliplatin"],
  capox: ["capecitabine", "oxaliplatin"],
  "gemcitabine-nab-paclitaxel": ["gemcitabine", "nab-paclitaxel"],
  "relatlimab-nivolumab": ["relatlimab", "nivolumab"],
};

/** An option's drugs with every regimen id expanded into its components; exact ids, never fragments of one. */
export function optionDrugs(o: DecisionOption): string[] {
  return [...new Set(interventionDrugs(o.intervention).flatMap(d => [d, ...(REGIMEN_COMPONENTS[d] ?? [])]))];
}

/** PD-1, PD-L1, CTLA-4 and LAG-3 antibodies. */
export const CHECKPOINT_INHIBITORS: readonly string[] = [...new Set([
  ...DRUG_CLASSES["pd1-pdl1-inhibitor"], "pembrolizumab", "nivolumab", "ipilimumab", "atezolizumab", "durvalumab", "avelumab",
  "tremelimumab", "relatlimab", "dostarlimab", "cemiplimab",
])];

export const ANTHRACYCLINES: readonly string[] = ["doxorubicin", "epirubicin"];
export const HER2_DIRECTED: readonly string[] = ["trastuzumab", "pertuzumab", "trastuzumab-emtansine", "trastuzumab-deruxtecan"];
export const NEUROTOXIC: readonly string[] = ["oxaliplatin", "paclitaxel", "nab-paclitaxel", "docetaxel", "enfortumab-vedotin", "bortezomib", "cisplatin", "vincristine"];
export const ILD_HIGH_RISK_ADCS: readonly string[] = ["trastuzumab-deruxtecan", "datopotamab-deruxtecan"];

/** Cytotoxic chemotherapy among the corpus drugs, for the fitness gates. */
export const CYTOTOXIC: readonly string[] = [
  "docetaxel", "paclitaxel", "nab-paclitaxel", "cabazitaxel", "cisplatin", "carboplatin", "oxaliplatin", "capecitabine", "fluorouracil",
  "gemcitabine", "irinotecan", "liposomal-irinotecan", "pemetrexed", "cyclophosphamide", "doxorubicin", "epirubicin", "vincristine",
  "etoposide", "cytarabine", "temozolomide", "lomustine",
];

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
  | "plasma-ctdna-negative" | "pdl1-assay";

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
  match: (drugs: readonly string[]) => { drugs: string[]; severity: SafetySeverity; note?: string } | undefined;
  basis: string;
};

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
  { id: "fitness-not-fit", kind: "unverified-fitness", dimension: "treatmentFitness", when: ["not-fit"], match: severeFitness, basis: FITNESS_BASIS },
  { id: "fitness-less-fit", kind: "unverified-fitness", dimension: "treatmentFitness", when: ["less-fit", "not-fit"], match: reducedFitness, basis: FITNESS_BASIS },
  { id: "performance-status-3-4", kind: "unverified-fitness", dimension: "performanceStatus", when: ["3-4"], match: severeFitness, basis: FITNESS_BASIS },
  { id: "performance-status-2", kind: "unverified-fitness", dimension: "performanceStatus", when: ["2", "3-4"], match: reducedFitness, basis: FITNESS_BASIS },
];

/**
 * Biomarker dimensions a negative result is written on, and the value that says negative. A negative plasma result with
 * no tissue test cannot carry it.
 */
export const ASSAY_NEGATIVE_VALUES: { readonly [D in Dimension]?: string } = {
  driverAlteration: "no-egfr-alk",
  brafV600: "wild-type",
  esr1Mutation: "wild-type",
  pi3kAktPten: "unaltered",
  hrrAlteration: "none-detected",
  tumourBrca: "wild-type",
};

export const PDL1_DIMENSIONS: readonly Dimension[] = ["pdl1TumourCells", "pdl1Cps", "javelinPdL1"];

const PLASMA_BASIS = "A negative plasma ctDNA result does not exclude an actionable alteration: a tumour that sheds little DNA reads negative whatever it carries. A targeted treatment is not ruled out on it without a tissue test.";
const PDL1_BASIS = "The PD-L1 assays (22C3, 28-8, SP142, SP263) and their scoring are not interchangeable at every cut-point, and this graph does not record which assay each trial validated. A result is read against a trial's cut-point only when it comes from that trial's assay or one shown concordant at it.";

/** Every dimension a safety gate reads. */
export const SAFETY_DIMENSIONS: readonly Dimension[] = [...new Set<Dimension>([...SAFETY_GATES.map(g => g.dimension), "specimenSource", "pdl1Assay"])];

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
 * Safety alerts for a model's options, for one patient. Drug gates (`SAFETY_GATES`) look at every option the patient is
 * not ineligible for; assay gates (`ASSAY_GATES`) also at an option the assay result ruled out, since that is the
 * targeted treatment a false negative would cost. `evaluations` saves re-evaluating when the caller has them.
 */
export function contraindicationAlertsFor(
  g: ArgumentGraph, model: DecisionModel, patient: Situation, evaluations?: readonly Pick<OptionEvaluation, "id" | "eligibility">[],
): SafetyAlert[] {
  const parents = g.cancerParents;
  const eligibility = new Map((evaluations ?? evaluateDecision(g, model, patient)).map(e => [e.id, e.eligibility]));
  const modelReads = readDimensions(model, parents);
  const out: SafetyAlert[] = [];
  for (const o of model.options) {
    const reads = optionReads(o, parents);
    const drugs = optionDrugs(o);
    const open = eligibility.get(o.id) !== "ineligible";

    if (open && drugs.length) {
      const fired = new Set<string>();
      for (const gate of SAFETY_GATES) {
        const values = valuesOf(patient, gate.dimension);
        if (!values || !allIn(values, gate.when) || reads.has(gate.dimension)) continue;
        const m = gate.match(drugs);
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
          detail: ruledOut
            ? `${o.id} was ruled out because ${d} = ${negative}, but that result is a negative plasma ctDNA test with no tissue test; test tissue before ruling it out`
            : `${o.id} applies because ${d} = ${negative}, but that result is a negative plasma ctDNA test with no tissue test; an actionable alteration is not excluded`,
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
  }
  return out;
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
