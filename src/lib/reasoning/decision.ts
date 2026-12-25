import type { DecisionModel, DecisionOption } from "./decision-schema";
import { interventionKey, lineInClass, type PriorLine } from "./intervention";
import { excludesSubtype } from "./subtype-exclusions";
import { OTHER_VALUE, minimizeMissing } from "./eligibility";
import {
  DIMENSIONS, DIMENSION_IMPLICATIONS, cancerRelation, dimensionRelation, evaluateCompositeRequirement,
  inDimensionOrder, normalizeSituation, situationBranches, situationDimensions, situationGaps, type AtomicValues, type Dimension, type DimensionGap, type Situation,
} from "./situation";

export * from "./decision-schema";
export { PriorLineSchema, type PriorLine } from "./intervention";
import type { ArgumentGraph } from "./argument";
import type { Patient, Source } from "./criterion";
import { awaitsBreastProcedure, careSettingConflict, excludesPostSurgeryPrimaryBreast } from "./eligibility";
import { invasiveMarginCaveats } from "./invasive-margin-caveat";
import { closeInvasiveMarginAfterConservation, closestDcisRadialMargin, isUnder } from "./margin-clearance";
// A cycle with patient-safety.ts, which reads evaluations; each module uses the other only inside functions.
import { CYTOTOXIC, assayResolvedPatient, optionDrugs, safetyCriteria } from "./patient-safety";
import {
  DCIS_WBI_MARGIN_RULE,
  describeEligibilityGapReason,
  describeSetAsideReason,
  evaluateDoubtAppliesWhen,
  evaluateTrialRules,
  resolveCohortTrialIds,
  situationToPatient,
  type SetAsideDoubt,
  type TrialCaveat,
} from "./trial-eligibility";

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

/**
 * Structured, traceable reason why an option was ruled out (`eligibility === "ineligible"`).
 * Combines situation/population mismatches, failed criteria/contraindications, and any failed
 * checked trial entry rules on the linked trial(s), preserving verbatim chart quotes and registry
 * provenance when available.
 */
export type RuledOutReason = {
  kind: "situation-mismatch" | "criterion" | "trial-entry-rule";
  reason: string;
  dimension?: Dimension | "cancer";
  expected?: string[];
  stated?: string[];
  criterionKind?: OptionEvaluation["criteria"][number]["kind"];
  ruleId?: string;
  trialId?: string;
  trialLabel?: string;
  source?: Source;
  chartQuotes?: string[];
};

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
  /** Clear, traceable reasons why this option was ruled out when `eligibility === "ineligible"` (empty otherwise). */
  ruledOutReasons: RuledOutReason[];
  argumentsFor: { claim: string; summary: string; openDoubts: number; acceptedDoubts: number; independentCohorts: number }[];
  argumentsAgainst: { claim: string; summary: string; openDoubts: number; acceptedDoubts: number; independentCohorts: number }[];
  uncertainties: { claim: string; statement: string; ongoingTrials: string[] }[];
  openDefeaters: string[];
  /** Open doubts set aside for this patient/situation because a checked `appliesWhen` rule positively evaluated to `not-met`. */
  setAsideDoubts: SetAsideDoubt[];
  /** Q2 advisory trial entry-rule caveats from failed `checked` rules on linked trials. Never removes the option. */
  trialCaveats: TrialCaveat[];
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
    const open: Dimension[] = awaitsBreastProcedure(b, patient) ? ["breastProcedure"] : [];
    let contradicted = Boolean(careSettingConflict(b, patient, cancerParents));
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
    const written = open.filter(d => b[d] || d === "breastProcedure");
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
export type EvaluationContext = { atoms?: AtomicValues; priorLines?: readonly PriorLine[]; patientFacts?: Patient };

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
    let situational = eligibilityOf(patient, branches, graph.cancerParents);
    // NICE advises re-excision or mastectomy when a margin is involved or close after conservation, so the first operation
    // does not settle the choice of surgery. It turns on whether another is planned.
    if (situational.eligibility === "ineligible" && closeInvasiveMarginAfterConservation(patient, context.patientFacts)) {
      const surgery = branches.filter(b => excludesPostSurgeryPrimaryBreast(b, patient));
      const again = eligibilityOf({ ...patient, breastProcedure: ["conservation", "planning"] }, surgery, graph.cancerParents);
      if (surgery.length && again.eligibility !== "ineligible") {
        const missing = again.missingDimensions.filter((d): d is Dimension => d !== "cancer");
        situational = { eligibility: "undetermined", missingDimensions: [
          ...(again.missingDimensions.includes("cancer") ? ["cancer" as const] : []), ...inDimensionOrder(new Set<Dimension>(["breastProcedure", ...missing])) ] };
      }
    }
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

    // Ruled out only by a point in care the branch does not write: say which stated fact did it.
    if (situational.eligibility === "ineligible" && !eligibilityGaps.some(g => g.kind === "differs")) {
      const past = branches.map(b => careSettingConflict(b, patient, graph.cancerParents)).find(c => c !== undefined);
      if (past) eligibilityGaps.push({ kind: "differs", ...past });
    }

    // A starting dose can have a narrower range than the treatment itself.
    // Keep subgroup evidence visible by default. Only explicitly conditional
    // arguments require a known match, including for the open-defeater list.
    const applicable = (args: DecisionOption["argumentsFor"]) => args.filter(a => {
      if (!a.requireClaimMatch) return true;
      const claim = graph.claims.get(a.claim);
      return applies && claim && eligibilityOf(patient, claim.situation, graph.cancerParents).eligibility === "applies";
    });
    const argumentsFor = applicable(opt.argumentsFor);
    const argumentsAgainst = [...applicable(opt.argumentsAgainst)];
    const doubtPatient = situationToPatient(patient, graph.cancerParents, context.patientFacts, context.atoms, context.priorLines);

    // Verified DCIS <2 mm margin guideline (SSO/ASTRO/ASCO PMC5477830 & NICE NG101 1.4.4-1.4.6):
    // When DCIS without invasion has a recorded surgical margin clearance below 2 mm after breast conservation,
    // surface the 2 mm DCIS guideline caveat and re-excision discussion claims rather than treating WBI as settled
    // clear-margin invasive therapy.
    const dcisMarginCaveats: TrialCaveat[] = [];
    if (
      model.id === "breast-surgery-decision" &&
      opt.id === "whole-breast" &&
      patient.cancer === "ductal-carcinoma-in-situ" &&
      patient.breastProcedure?.includes("conservation")
    ) {
      const marginKey = JSON.stringify(["marginClearanceMm", "mm"]);
      const marginFact = doubtPatient.facts[marginKey];
      const dcisRule =
        marginFact && !("values" in marginFact) && marginFact.min === undefined && marginFact.max === 2
          ? {
              ...DCIS_WBI_MARGIN_RULE,
              criterion: {
                ...(DCIS_WBI_MARGIN_RULE.criterion as Extract<typeof DCIS_WBI_MARGIN_RULE.criterion, { atom: "number" }>),
                minExclusive: true,
              },
            }
          : DCIS_WBI_MARGIN_RULE;
      const marginEval = evaluateTrialRules("sso-astro-asco-dcis-margin", [dcisRule], doubtPatient);
      if (marginEval.caveats.length > 0) {
        dcisMarginCaveats.push(...marginEval.caveats);
        const existingAgainst = new Set(argumentsAgainst.map(a => a.claim));
        // NICE's margin advice covers radial margins, not a close anterior (skin) or posterior (chest wall) one.
        const dcisMarginArgs: { claim: string; summary: string }[] = !isUnder(closestDcisRadialMargin(doubtPatient), 2) ? [] : [
          { claim: "bsurg-margin", summary: "NICE NG101 (1.4.4) considers further surgery (re-excision or mastectomy) for DCIS alone when radial margin clearance is below 2 mm." },
          { claim: "bsurg-margin-change", summary: "NICE retained the 2 mm threshold for DCIS alone when adopting 1 mm for invasive cancer." },
          { claim: "bsurg-share", summary: "NICE NG101 (1.4.6) calls for shared decision-making weighing the benefits and risks of further surgery." },
        ];
        for (const extra of dcisMarginArgs) {
          if (!existingAgainst.has(extra.claim) && graph.claims.has(extra.claim)) {
            argumentsAgainst.push(extra);
          }
        }
      }
    }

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
      ...argumentsFor.map(a => a.claim),
      ...argumentsAgainst.map(a => a.claim),
      ...opt.uncertainties,
    ]);
    const openDefeaters: string[] = [];
    const setAsideDoubts: SetAsideDoubt[] = [];
    const seenDefeaters = new Set<string>();
    for (const cid of citedClaims) {
      for (const c of [cid, ...graph.premisesOf(cid)]) {
        for (const d of graph.defeatersOn(c)) {
          if (d.status !== "open" || seenDefeaters.has(d.id)) continue;
          seenDefeaters.add(d.id);
          if (d.appliesWhen) {
            const scope = evaluateDoubtAppliesWhen(d.id, d.appliesWhen, doubtPatient);
            if (scope.setAside) {
              setAsideDoubts.push({
                id: d.id,
                kind: d.kind,
                statement: d.statement,
                ruleId: scope.ruleId,
                reason: describeSetAsideReason(d.appliesWhen, scope.witness, doubtPatient),
                witness: scope.witness,
                source: d.appliesWhen.source,
              });
              continue;
            }
          }
          openDefeaters.push(d.id);
        }
      }
    }

    const uncertainties = opt.uncertainties.map(cid => {
      const c = graph.claims.get(cid);
      const ongoingTrials = [...new Set(c?.searches.flatMap(s => s.ongoingTrials ?? []) ?? [])];
      return { claim: cid, statement: c?.statement ?? "", ongoingTrials };
    });

    // Q2: evaluate checked trial entry rules on linked supporting trials as advisory caveats only (never remove option).
    const trialCaveats: TrialCaveat[] = [...dcisMarginCaveats];
    if (graph.trialRules.size > 0) {
      const linkedTrialIds = new Set<string>();
      for (const a of argumentsFor) {
        const claim = graph.claims.get(a.claim);
        if (!claim) continue;
        for (const line of claim.evidence) {
          if (!line.result) continue;
          const cohort = (graph.results.get(line.result)?.result as { cohort?: string } | undefined)?.cohort;
          if (!cohort) continue;
          const chain = graph.cohortChain(cohort);
          for (const cId of chain) {
            const tId = graph.cohorts.get(cId)?.trial;
            if (tId) {
              for (const resolvedId of resolveCohortTrialIds(chain, tId)) {
                linkedTrialIds.add(resolvedId);
              }
            }
          }
        }
      }
      const seenRuleIds = new Set<string>();
      for (const trialId of [...linkedTrialIds].sort()) {
        const rules = graph.trialRulesFor(trialId);
        if (!rules.length) continue;
        const evalRes = evaluateTrialRules(trialId, [...rules], doubtPatient);
        for (const caveat of evalRes.caveats) {
          if (seenRuleIds.has(caveat.ruleId)) continue;
          seenRuleIds.add(caveat.ruleId);
          trialCaveats.push(caveat);
        }
      }
    }

    trialCaveats.push(...invasiveMarginCaveats(opt, patient, context.patientFacts));

    const ruledOutReasons: RuledOutReason[] = [];
    if (eligibility === "ineligible") {
      for (const gap of eligibilityGaps) {
        if (gap.kind !== "differs") continue;
        const quote = gap.dimension !== "cancer" ? doubtPatient.factQuotes?.[gap.dimension] : undefined;
        ruledOutReasons.push({
          kind: "situation-mismatch",
          dimension: gap.dimension,
          ...(Array.isArray(gap.claim) ? { expected: [...gap.claim] } : {}),
          ...(Array.isArray(gap.result) ? { stated: [...gap.result] } : {}),
          reason: describeEligibilityGapReason(gap),
          ...(quote ? { chartQuotes: [quote] } : {}),
        });
      }
      for (const c of criteria) {
        if (c.eligibility !== "ineligible") continue;
        ruledOutReasons.push({
          kind: "criterion",
          criterionKind: c.kind,
          reason: c.detail,
        });
      }
      for (const caveat of trialCaveats) {
        ruledOutReasons.push({
          kind: "trial-entry-rule",
          ruleId: caveat.ruleId,
          trialId: caveat.trialId,
          trialLabel: caveat.trialLabel,
          reason: caveat.reason,
          source: caveat.source,
          ...(caveat.chartQuotes?.length ? { chartQuotes: caveat.chartQuotes } : {}),
        });
      }
    }

    return {
      id: opt.id,
      label: opt.label,
      applies,
      eligibility,
      missingDimensions,
      criteria,
      situationEligibility: situational.eligibility,
      eligibilityGaps,
      ruledOutReasons,
      argumentsFor: summarize(argumentsFor),
      argumentsAgainst: summarize(argumentsAgainst),
      uncertainties,
      openDefeaters,
      setAsideDoubts,
      trialCaveats,
    };
  });
}
