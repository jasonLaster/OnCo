import { z } from "zod";
import { InterventionSchema, PRIOR_OUTCOMES, interventionKey, lineInClass, type PriorLine } from "./intervention";
import { excludesSubtype } from "./subtype-exclusions";
import { OTHER_VALUE, minimizeMissing } from "./eligibility";
import {
  DIMENSIONS, DIMENSION_IMPLICATIONS, DIMENSION_NAMES, RequirementSchema, SituationOrUnionSchema, SituationSchema, cancerRelation, dimensionRelation, evaluateCompositeRequirement,
  inDimensionOrder, normalizeSituation, situationBranches, situationDimensions, situationGaps, type AtomicValues, type Dimension, type DimensionGap, type Situation,
} from "./situation";

export { PriorLineSchema, type PriorLine } from "./intervention";
import type { ArgumentGraph } from "./argument";
// A cycle with patient-safety.ts, which reads evaluations; each module uses the other only inside functions.
import { CYTOTOXIC, assayResolvedPatient, optionDrugs, safetyCriteria } from "./patient-safety";

/**
 * DECISIONS AS DATA (Strategy 10).
 *
 * Decision tools in `src/data/decision-tools/` currently encode patient-state branching in hand-written `decide()`
 * functions and state numbers in prose. Across the five pilot slices, tracing those cards exposed population
 * mismatches, superseded cuts, and missing biomarker branches.
 *
 * This module defines a pure data representation of a clinical decision: options scoped to a typed `Situation`
 * (or a union of situations for disjunctive trial eligibility such as `ypN+ OR inoperable`), arguments for and
 * against each option citing claim ids in the `ArgumentGraph`, explicit absence claims under `uncertainties`,
 * and sequencing constraints (`requiresPrior`, `conflictsWith`). Nothing here alters a rendered page.
 */

const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "ids are kebab-case");

const scopeValues = z.union([z.literal("any"), z.array(z.string()).min(1)]);
export const DecisionArgumentSchema = z.strictObject({
  claim: id,
  /** Short clinical label explaining why this claim weighs for or against the option. */
  summary: z.string().min(1),
  /** The summary explains this exact difference between the option and the scope detected in a cited record. */
  scopeNote: z.strictObject({
    record: id, branch: z.number().int().nonnegative(), dimension: z.enum(DIMENSION_NAMES),
    option: scopeValues, detected: scopeValues,
  }).optional(),
}).refine(a => !a.scopeNote || a.summary.trim().length > 20, "Explain the scope limit in the argument summary");

export const DecisionOptionSchema = z.strictObject({
  id,
  label: z.string().min(1),
  /**
   * Patient situations for which this option is eligible. An array expresses disjunctive eligibility
   * (e.g. DESTINY-Breast05: node-positive at surgery OR inoperable at diagnosis), which a single flat
   * conjunctive `Situation` cannot express.
   */
  appliesTo: SituationOrUnionSchema,
  /**
   * What this option gives: corpus drug ids, or typed non-drug items (`{ kind: "procedure", id }`). Empty for an option
   * that is a decision not to treat, until it is written as `{ kind: "observation", id }`.
   */
  intervention: InterventionSchema.default([]),
  argumentsFor: z.array(DecisionArgumentSchema).default([]),
  argumentsAgainst: z.array(DecisionArgumentSchema).default([]),
  /** Absence claim ids naming questions no trial has yet answered for this option. */
  uncertainties: z.array(id).default([]),
  /** Prior drug ids required before this option (e.g. trastuzumab before extended-adjuvant neratinib). */
  requiresPrior: z.array(id).default([]),
  /** Other option ids in the same decision model that cannot be combined with this option without untested sequencing. */
  conflictsWith: z.array(id).default([]),
  /**
   * Atomic criteria an option needs beyond its situation, when a composite group is not the criterion: NICE's
   * docetaxel discussion needs T3/T4, Gleason 8 to 10 or PSA above 40, which CPG 4 by PSA above 20 alone does not
   * meet. Evaluated against the patient's measured atoms (`EvaluationContext.atoms`).
   */
  atomicCriteria: RequirementSchema.optional(),
  /** Prior lines by drug class the option requires: fulvestrant with a CDK4/6 inhibitor after progression on one. */
  requiresPriorClass: z.array(z.strictObject({ drugClass: id, outcome: z.enum(["progressed", "completed", "any"]).optional() })).min(1).optional(),
  /** Prior lines that rule the option out; with no class, any line of that outcome. `[{ outcome: "any" }]` is first line only. */
  excludesPriorOutcome: z.array(z.strictObject({ drugClass: id.optional(), outcome: z.enum([...PRIOR_OUTCOMES, "any"]) })).min(1).optional(),
  /**
   * The chemotherapy the option's trials gave with it that `intervention` does not name, as alternatives: each inner
   * list is one backbone the protocol allowed, with all of its drugs, and one of them is given. KEYNOTE-355 gave
   * pembrolizumab with nab-paclitaxel, paclitaxel or gemcitabine with carboplatin: `[["nab-paclitaxel"], ["paclitaxel"],
   * ["gemcitabine", "carboplatin"]]`. Read only by the safety gates (`safetyRegimens` in patient-safety.ts), never by
   * eligibility, the evidence or the rechallenge checks; each list rests on the protocol or label cited beside it.
   */
  coAdministered: z.array(z.array(id).min(1)).min(1).optional(),
}).refine(
  o => o.argumentsFor.length > 0 || o.argumentsAgainst.length > 0 || o.uncertainties.length > 0,
  "A decision option must cite at least one claim for, against, or as an uncertainty",
);
export type DecisionOption = z.infer<typeof DecisionOptionSchema>;
export type DecisionOptionInput = z.input<typeof DecisionOptionSchema>;

export const DecisionModelSchema = z.strictObject({
  id,
  title: z.string().min(1),
  /** The overall clinical situation this decision model addresses. */
  situation: SituationSchema,
  options: z.array(DecisionOptionSchema).min(1),
});
export type DecisionModel = z.infer<typeof DecisionModelSchema>;
export type DecisionModelInput = z.input<typeof DecisionModelSchema>;

export const optionSituations = (o: DecisionOption): Situation[] => situationBranches(o.appliesTo);

/** A chemotherapy word in a label: "chemotherapy", "chemoradiotherapy", "chemoembolisation", "platinum", "doublet". */
const CHEMO_WORD = /\b(?:immuno)?chemo(?:therapy|radiotherapy|embolisation|embolization|immunotherapy)?\b|\bplatinum\b|\bdoublet\b/gi;
/**
 * The label before a chemotherapy word places it in the patient's history, not in the option: "after chemotherapy",
 * "following platinum", "without chemotherapy", "instead of chemotherapy", "progression on a platinum doublet". A "then"
 * or "with" after the lead starts a new clause ("after surgery, then chemotherapy"; "after resection with
 * chemotherapy"), and a comma, semicolon or bracket ends it.
 */
const HISTORY_LEAD = /\b(?:after|following|before|without|instead of|progression on|months of|when)\b(?:(?!\b(?:then|with)\b)[^,;()])*$/i;
/** A state the disease is in, not a treatment: "platinum-resistant", "platinum-sensitive", "chemo-refractory". */
const STATE_TAIL = /^[- ](?:resistant|sensitive|refractory)\b/i;

/**
 * A label that says chemotherapy is part of the option ("with chemotherapy", "platinum-based", "chemoradiotherapy"),
 * not only part of the patient's history ("after chemotherapy", "platinum-resistant relapse").
 */
const namesChemotherapy = (label: string): boolean => [...label.matchAll(CHEMO_WORD)].some(m =>
  !HISTORY_LEAD.test(label.slice(0, m.index)) && !STATE_TAIL.test(label.slice(m.index! + m[0].length)));
/** A strategy item that is chemotherapy by name ("strategy:further-chemotherapy", "strategy:platinum-doublet"). */
const strategyChemotherapy = (o: Pick<DecisionOption, "intervention">): boolean =>
  o.intervention.map(interventionKey).some(k => /^strategy:.*(?:chemo|platinum)/.test(k));

export type UndeclaredBackbone = { model: string; option: string; label: string };

/**
 * Options whose label gives chemotherapy (`namesChemotherapy`: not a mention of past chemotherapy) or whose
 * intervention names a chemotherapy strategy, that neither `intervention` nor `coAdministered` gives as drugs: a hidden
 * backbone, which the safety gates cannot see. A cytotoxic drug in the option's own drugs (`CYTOTOXIC`, regimens expanded)
 * counts as declared. `scripts/reasoning/lint.ts` prints them; each is a backbone still to be read from its protocol.
 */
export function undeclaredBackbones(models: readonly DecisionModel[]): UndeclaredBackbone[] {
  return models.flatMap(m => m.options
    .filter(o => (namesChemotherapy(o.label) || strategyChemotherapy(o)) && !o.coAdministered?.length && !optionDrugs(o).some(d => CYTOTOXIC.includes(d)))
    .map(o => ({ model: m.id, option: o.id, label: o.label })));
}

export type Eligibility = "applies" | "ineligible" | "undetermined";

/**
 * What an undetermined option turns on: a dimension of the schema, or `cancer` when the patient's cancer is stated only
 * at a level above the one the option's evidence enrolled (biliary tract cancer, for a trial of cholangiocarcinoma and
 * gallbladder cancer). `cancer` is listed first; it is decided by naming the subtype.
 */
export type MissingDimension = Dimension | "cancer";

export type OptionEvaluation = {
  id: string;
  label: string;
  /** True exactly when `eligibility` is "applies"; kept for callers written before eligibility had three values. */
  applies: boolean;
  /**
   * applies: the patient lies inside some branch of `appliesTo`. ineligible: every branch is contradicted by something
   * the patient's situation states. undetermined: no branch applies, none is contradicted by what is known, and at
   * least one would be decided by a dimension the patient leaves open or states only as several possible values.
   */
  eligibility: Eligibility;
  /** The dimensions whose values would decide an undetermined option, across its undetermined branches. */
  missingDimensions: MissingDimension[];
  /**
   * What else decided eligibility, beyond the situation: an atomic criterion or a prior-line rule that was met, failed
   * or could not be judged. Empty for an option that states neither.
   */
  criteria: { kind: "atomic-criteria" | "requires-prior-line" | "excluded-by-prior-line" | "contraindication"; eligibility: Eligibility; detail: string }[];
  /** Eligibility by the situation alone, before `criteria`. */
  situationEligibility: Eligibility;
  /** Minimum set of dimension gaps preventing `patient` from matching any eligibility branch of `appliesTo`. */
  eligibilityGaps: DimensionGap[];
  argumentsFor: { claim: string; summary: string; openDoubts: number; acceptedDoubts: number; independentCohorts: number }[];
  argumentsAgainst: { claim: string; summary: string; openDoubts: number; acceptedDoubts: number; independentCohorts: number }[];
  uncertainties: { claim: string; statement: string; ongoingTrials: string[] }[];
  openDefeaters: string[];
};

/**
 * Three-valued eligibility of a patient for a union of branches.
 *
 * On each dimension a branch restricts, the patient is inside it (match or narrower), outside it (differs: no value in
 * common), or not yet placed (the patient leaves the dimension open, or states several values of which only some are
 * inside). A branch applies when the patient is inside it on every dimension, is contradicted when the patient is
 * outside it on any, and is undetermined otherwise. A patient in a different cancer is outside every branch.
 *
 * This is the reading a disjunctive eligibility rule needs: DESTINY-Breast05 enrolled people node-positive at surgery
 * OR stage III at diagnosis, so a stage II patient whose nodes are not yet known is neither eligible nor ineligible,
 * and the answer turns on `residualNodes` alone.
 */
export function eligibilityOf(patient: Situation, appliesTo: Situation | readonly Situation[], cancerParents?: ReadonlyMap<string, string>): { eligibility: Eligibility; missingDimensions: MissingDimension[] } {
  const own = sameCancerEligibility(patient, appliesTo, cancerParents);
  if (own.eligibility === "applies") return own;
  // A patient stated at a parent cancer (biliary tract cancer) is not outside a branch written for one of its subtypes
  // (cholangiocarcinoma): the subtype is not yet known. Each subtype a branch names is tried in the patient's place; if
  // any is not ruled out by what else the patient states, the option is undetermined and turns on `cancer`, with
  // whatever the subtype's own branches still leave open. A cancer outside the patient's family stays ineligible.
  const subtypes = subtypeCancers(patient.cancer, appliesTo, cancerParents);
  const narrowed = subtypes.map(cancer => sameCancerEligibility({ ...patient, cancer }, appliesTo, cancerParents)).filter(r => r.eligibility !== "ineligible");
  if (!narrowed.length) return own;
  const open = new Set<Dimension>([...own.missingDimensions, ...narrowed.flatMap(r => r.missingDimensions)] as Dimension[]);
  return { eligibility: "undetermined", missingDimensions: ["cancer", ...inDimensionOrder(open)] };
}

/** The cancers a branch is written on that lie strictly below the patient's, in branch order, each once. */
export function subtypeCancers(cancer: string, appliesTo: Situation | readonly Situation[], cancerParents?: ReadonlyMap<string, string>): string[] {
  return [...new Set(situationBranches(appliesTo as Situation | Situation[]).map(b => b.cancer))]
    .filter(c => cancerRelation(c, cancer, cancerParents) === "broader");
}

/** `eligibilityOf` for the patient's cancer as stated: a branch on a subtype of it is outside, as for any other cancer. */
function sameCancerEligibility(patient: Situation, appliesTo: Situation | readonly Situation[], cancerParents?: ReadonlyMap<string, string>): { eligibility: Eligibility; missingDimensions: Dimension[] } {
  const raw = branchEligibility(patient, appliesTo, cancerParents);
  return raw.missingDimensions.length < 2 ? raw : { eligibility: raw.eligibility, missingDimensions: minimalMissingDimensions(appliesTo, patient, cancerParents, raw.missingDimensions) };
}

/** Dimensions a declared implication reads or writes: every value of these is tried, since unnamed values differ. */
const IMPLICATION_DIMENSIONS = new Set<Dimension>(DIMENSION_IMPLICATIONS.flatMap(r => [r.if.dimension, r.then.dimension]));

/**
 * The dimensions an undetermined option names, cut to a complete and 1-minimal set (`minimizeMissing`): a dimension
 * stays only when the other named ones cannot decide without it. `named` is what the branches leave open, as
 * `eligibilityOf` computes it before this step; omitted, it is computed. Candidate values per dimension: the values the
 * patient lists, when they list several; otherwise one per value a branch writes or implies, and one for any other
 * value. The browser mirror (`eligibility.ts`) chooses the same candidates, so the two agree exactly.
 */
export function minimalMissingDimensions(appliesTo: Situation | readonly Situation[], patient: Situation, cancerParents?: ReadonlyMap<string, string>, named?: readonly Dimension[]): Dimension[] {
  const openSets: Dimension[][] = [];
  const raw = branchEligibility(patient, appliesTo, cancerParents, openSets);
  const missing = named ?? raw.missingDimensions;
  if (raw.eligibility !== "undetermined" || missing.length < 2) return [...missing];
  const branches = situationBranches(appliesTo as Situation | Situation[]);
  const normPatient = normalizeSituation(patient, cancerParents);
  const candidates = (d: string): readonly string[] => {
    const dim = d as Dimension;
    const own = normPatient[dim] as readonly string[] | undefined;
    if (own) return own;
    if (IMPLICATION_DIMENSIONS.has(dim)) return DIMENSIONS[dim];
    const values = new Set<string>();
    for (const b of branches) {
      for (const v of (b[dim] as readonly string[] | undefined) ?? []) values.add(v);
      for (const v of (normalizeSituation(b, cancerParents)[dim] as readonly string[] | undefined) ?? []) values.add(v);
    }
    return [...values, OTHER_VALUE];
  };
  const kept = minimizeMissing({
    missing,
    candidates,
    decide: fill => branchEligibility({ ...patient, ...Object.fromEntries(Object.entries(fill).map(([k, v]) => [k, [v]])) } as Situation, appliesTo, cancerParents).eligibility,
    necessaryByStructure: d => openSets.every(o => o.includes(d as Dimension)),
  });
  return inDimensionOrder(kept);
}

/**
 * Eligibility with every dimension an undetermined branch leaves open named, before `minimalMissingDimensions` cuts
 * the list. The compiled decision aids (decision-compiler.ts) use it, because their browser program unions the open
 * branches the same way and must give the same cards; naming the minimal set there is a change to what a tool page
 * shows, and waits for the owner.
 */
export function openEligibilityOf(patient: Situation, appliesTo: Situation | readonly Situation[], cancerParents?: ReadonlyMap<string, string>): { eligibility: Eligibility; missingDimensions: MissingDimension[] } {
  const own = branchEligibility(patient, appliesTo, cancerParents);
  if (own.eligibility === "applies") return own;
  const subtypes = subtypeCancers(patient.cancer, appliesTo, cancerParents);
  const narrowed = subtypes.map(cancer => branchEligibility({ ...patient, cancer }, appliesTo, cancerParents)).filter(r => r.eligibility !== "ineligible");
  if (!narrowed.length) return own;
  const open = new Set<Dimension>([...own.missingDimensions, ...narrowed.flatMap(r => r.missingDimensions)]);
  return { eligibility: "undetermined", missingDimensions: ["cancer", ...inDimensionOrder(open)] };
}

function branchEligibility(patient: Situation, appliesTo: Situation | readonly Situation[], cancerParents?: ReadonlyMap<string, string>, openSets?: Dimension[][]): { eligibility: Eligibility; missingDimensions: Dimension[] } {
  const missing = new Set<Dimension>();
  let undetermined = false;
  for (const b of situationBranches(appliesTo as Situation | Situation[])) {
    const cancer = cancerRelation(b.cancer, patient.cancer, cancerParents);
    if (cancer !== "match" && cancer !== "narrower") continue;
    if (excludesSubtype(b, patient.cancer, cancerParents, patient.analExtent)) continue;
    const open: Dimension[] = [];
    let contradicted = false;
    // A branch binds on what it writes and on what that implies (`normalizeSituation`).
    // Only the dimensions either holds a key for are read: the rest are open on both, and bind nothing.
    const implied = normalizeSituation(b, cancerParents);
    for (const d of situationDimensions(b, implied)) {
      if (!b[d] && !implied[d]) continue;
      // A specialist's low-risk GTN classification already includes stages I–III.
      // Ask for the classification once. A separately supplied stage must still agree.
      if (d === "clinicalStage" && !patient.clinicalStage && b.cancer === "gestational-trophoblastic"
        && b.gtnSetting?.every(v => v === "low" || v === "upper-low" || v === "adverse")
        && b.clinicalStage?.length === 3 && !b.clinicalStage.includes("IV")) continue;
      const rel = dimensionRelation(implied, patient, d, cancerParents);
      if (rel === "match" || rel === "narrower") continue;
      if (rel === "differs") { contradicted = true; break; }
      open.push(d);
    }
    if (contradicted) continue;
    if (!open.length) return { eligibility: "applies", missingDimensions: [] };
    undetermined = true;
    openSets?.push(open);
    // A dimension the branch only implies is settled by supplying the one it is implied from, so it is named only
    // when nothing the branch writes is open.
    const written = open.filter(d => b[d]);
    (written.length ? written : open).forEach(d => missing.add(d));
  }
  return undetermined
    ? { eligibility: "undetermined", missingDimensions: inDimensionOrder(missing) }
    : { eligibility: "ineligible", missingDimensions: [] };
}

/**
 * What is known about a patient beyond their situation. `atoms`: measured values a composite group is made of (PSA,
 * grade group, T stage). `priorLines`: treatment already had, by drug or class and outcome; undefined when the history
 * is not known, which leaves an option with a history rule undetermined rather than judged.
 */
export type EvaluationContext = { atoms?: AtomicValues; priorLines?: readonly PriorLine[] };

export const HER2_DIMENSIONS: readonly Dimension[] = [
  "receptorStatus", "primaryReceptorStatus", "metastaticReceptorStatus", "her2Status", "her2Expression",
  "her2LowStatus", "gastricHer2", "biliaryHer2", "ovarianHer2",
];

const assayText = (value: AtomicValues[string]) => typeof value === "string" ? value.trim().toLowerCase() : undefined;

/** Withdraw provisional calls before the board checks for conflicts or translates between HER2-low scales. */
export function resolveHer2Reflex(patient: Situation, atoms?: AtomicValues): Situation {
  if (!patient.her2Reflex?.includes("ihc-2-pending-ish")
    && !(assayText(atoms?.her2Ihc) === "2+" && assayText(atoms?.her2Ish) === "untested")) return patient;
  const pending: Situation = { ...patient, her2Reflex: ["ihc-2-pending-ish"] };
  for (const d of HER2_DIMENSIONS) delete pending[d];
  return pending;
}

/** Use the same two MSI groups as the MMR immunohistochemistry check in assayResolvedPatient. */
function msiGroup(value: AtomicValues[string]) {
  const result = assayText(value);
  if (!result) return;
  if (["high", "msi-high", "msi-h", "unstable"].includes(result)) return "high";
  if (["stable", "mss", "low", "msi-low", "msi-l"].includes(result)) return "stable";
}

/** Reconcile paired methods once for all options. Agreement alone cannot supply a missing diagnosis. */
function resolveAssayMethods(raw: Situation, atoms?: AtomicValues) {
  const patient = resolveHer2Reflex(raw, atoms);
  if (!atoms) return { patient, atoms };
  const dna = assayText(atoms.fusionDna), rna = assayText(atoms.fusionRna);
  const holdFusion = (dna === "positive" && (rna === "negative" || rna === "untested"))
    || (dna === "negative" && rna === "positive");
  const msi = new Set([atoms.msi, atoms.msiPcr, atoms.msiNgs].map(msiGroup).filter(v => v !== undefined));
  const resolved = holdFusion || msi.size > 1 ? { ...patient } : patient;
  if (msi.size > 1) delete resolved.mismatchRepair;
  if (holdFusion) {
    // A driver panel can also record point mutations. Only withdraw a stated fusion or rearrangement.
    for (const d of situationDimensions(patient)) {
      if (patient[d]?.some(v => /\b(?:fusion|rearranged|rearrangement)\b/i.test(v))) delete resolved[d];
    }
  }
  // A method-specific result also has to agree with MMR IHC, even when no generic MSI atom was supplied.
  return { patient: resolved, atoms: msi.size === 1 ? { ...atoms, msi: [...msi][0] } : atoms };
}

const ORDER: Record<Eligibility, number> = { applies: 0, undetermined: 1, ineligible: 2 };
const worst = (xs: Eligibility[]): Eligibility => xs.reduce((a, b) => (ORDER[b] > ORDER[a] ? b : a), "applies" as Eligibility);

/** Whether a prior line meets an outcome a rule names: "any" is every outcome, otherwise the same outcome. */
const outcomeMeets = (l: PriorLine, outcome: string | undefined) => outcome === undefined || outcome === "any" || l.outcome === outcome;

/**
 * An option's atomic criteria and prior-line rules, judged for one patient. Each is three-valued. A prerequisite is met
 * by a prior line of the class with the outcome it names; a line of another class never meets it. An exclusion is met
 * by any line matching it. Unknown history (no `priorLines`) and unmeasured atoms leave a rule undetermined.
 */
export function optionCriteria(opt: DecisionOption, context: EvaluationContext = {}): OptionEvaluation["criteria"] {
  const out: OptionEvaluation["criteria"] = [];
  if (opt.atomicCriteria) {
    const r = evaluateCompositeRequirement(opt.atomicCriteria, context.atoms ?? {});
    out.push({ kind: "atomic-criteria", eligibility: r.eligibility, detail: r.eligibility === "undetermined" ? `turns on ${r.missing.join(", ")}, not measured` : r.eligibility === "applies" ? "atomic criteria met" : "atomic criteria not met by the measured values" });
  }
  const lines = context.priorLines;
  for (const req of opt.requiresPriorClass ?? []) {
    const what = `a prior ${req.drugClass} line${req.outcome && req.outcome !== "any" ? ` that ${req.outcome}` : ""}`;
    if (!lines) { out.push({ kind: "requires-prior-line", eligibility: "undetermined", detail: `requires ${what}; history not given` }); continue; }
    const met = lines.some(l => lineInClass(l, req.drugClass) && outcomeMeets(l, req.outcome));
    out.push({ kind: "requires-prior-line", eligibility: met ? "applies" : "ineligible", detail: met ? `${what} recorded` : `requires ${what}; none recorded` });
  }
  for (const ex of opt.excludesPriorOutcome ?? []) {
    const what = `a prior ${ex.drugClass ?? "treatment"} line${ex.outcome !== "any" ? ` that ${ex.outcome}` : ""}`;
    if (!lines) { out.push({ kind: "excluded-by-prior-line", eligibility: "undetermined", detail: `excluded after ${what}; history not given` }); continue; }
    const hit = lines.find(l => (ex.drugClass === undefined || lineInClass(l, ex.drugClass)) && outcomeMeets(l, ex.outcome));
    out.push({ kind: "excluded-by-prior-line", eligibility: hit ? "ineligible" : "applies", detail: hit ? `excluded after ${what}: ${hit.drug ?? hit.drugClass} (${hit.outcome})` : `no ${what}` });
  }
  return out;
}

/**
 * Eligibility by the evidence alone: the situation and every criterion but a safety contraindication. The board keeps
 * an option a contraindication rules out under the evidence's verdict, and says it is contraindicated.
 */
export function evidenceEligibility(ev: Pick<OptionEvaluation, "eligibility"> & Partial<Pick<OptionEvaluation, "criteria" | "situationEligibility">>): Eligibility {
  return ev.criteria && ev.situationEligibility
    ? worst([ev.situationEligibility, ...ev.criteria.filter(c => c.kind !== "contraindication").map(c => c.eligibility)])
    : ev.eligibility;
}

/**
 * Evaluate every option in a `DecisionModel` by default. A plan may supply just the options for the current step.
 * An option applies when `patient` falls within at least one situation branch in `option.appliesTo` and meets its
 * atomic criteria and prior-line rules; it is undetermined when what would decide it is not yet known (`eligibilityOf`,
 * `optionCriteria`), and ineligible when anything known rules it out.
 *
 * Patient safety decides too (patient-safety.ts). A stated result the context's measurements contradict or cannot carry
 * is withdrawn first (`assayResolvedPatient`: discordant MMR immunohistochemistry and MSI, a negative plasma test with
 * tissue untested, an indeterminate assay), so an option that turns on it is undetermined and names it. And
 * `safetyCriteria` adds what rules an option out for this patient whatever its evidence: a checkpoint inhibitor for a person stated ineligible for one, an
 * intensive regimen for a person stated unfit, cisplatin for a person whose measured organ function meets the consensus
 * definition of cisplatin ineligibility.
 */
export function evaluateDecision(
  graph: ArgumentGraph, model: DecisionModel, rawPatient: Situation, context: EvaluationContext = {},
  options: readonly DecisionOption[] = model.options,
): OptionEvaluation[] {
  const assays = resolveAssayMethods(rawPatient, context.atoms);
  return options.map(opt => {
    const branches = optionSituations(opt);
    // Per option: an indeterminate assay stays for an option whose own trial enrolled the indeterminate group.
    const patient = assayResolvedPatient(assays.patient, assays.atoms, branches).patient;
    const situational = eligibilityOf(patient, branches, graph.cancerParents);
    const criteria = [...optionCriteria(opt, context), ...safetyCriteria(model, opt, patient, context, graph.cancerParents)];
    const eligibility = worst([situational.eligibility, ...criteria.map(c => c.eligibility)]);
    const missingDimensions = eligibility === "undetermined" ? situational.missingDimensions : [];
    const applies = eligibility === "applies";
    // A patient narrower than a branch is inside it on that dimension; only the other gaps stand in the way.
    const eligibilityGaps = situational.eligibility === "applies"
      ? []
      : branches.map(b => excludesSubtype(b, patient.cancer, graph.cancerParents, patient.analExtent)
        ? b.cancer === "localised-anal-cancer" && patient.analExtent
          ? [{ dimension: "analExtent", kind: "differs", claim: DIMENSIONS.analExtent.filter(v => v !== "metastatic"), result: patient.analExtent } satisfies DimensionGap]
          : [{ dimension: "cancer", kind: "differs", claim: [b.cancer], result: [patient.cancer] } satisfies DimensionGap]
        : situationGaps(b, patient, graph.cancerParents).filter(g => g.kind !== "narrower")).sort((a, b) => a.length - b.length)[0] ?? [];

    const summarize = (args: { claim: string; summary: string }[]) =>
      args.map(a => {
        const s = graph.standing(a.claim);
        return {
          claim: a.claim,
          summary: a.summary,
          openDoubts: s.own.open + s.inherited.open,
          acceptedDoubts: s.own.residual + s.inherited.residual,
          independentCohorts: s.independentCohorts,
        };
      });

    const citedClaims = new Set([
      ...opt.argumentsFor.map(a => a.claim),
      ...opt.argumentsAgainst.map(a => a.claim),
      ...opt.uncertainties,
    ]);
    const openDefeaters = [...new Set(
      [...citedClaims].flatMap(cid =>
        [cid, ...graph.premisesOf(cid)].flatMap(c =>
          graph.defeatersOn(c).filter(d => d.status === "open").map(d => d.id),
        ),
      ),
    )];

    const uncertainties = opt.uncertainties.map(cid => {
      const c = graph.claims.get(cid);
      const ongoingTrials = [...new Set(c?.searches.flatMap(s => s.ongoingTrials ?? []) ?? [])];
      return { claim: cid, statement: c?.statement ?? "", ongoingTrials };
    });

    return {
      id: opt.id,
      label: opt.label,
      applies,
      eligibility,
      missingDimensions,
      criteria,
      situationEligibility: situational.eligibility,
      eligibilityGaps,
      argumentsFor: summarize(opt.argumentsFor),
      argumentsAgainst: summarize(opt.argumentsAgainst),
      uncertainties,
      openDefeaters,
    };
  });
}
