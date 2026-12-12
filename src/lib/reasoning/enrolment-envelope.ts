import { cohortParents, type Cohort, type CnsEnvelope, type EnrolmentEnvelope } from "./argument";
import type { DecisionOption } from "./decision";
import { numericBands, situationBranches, type AtomicValues, type Dimension, type Situation, type SituationOrUnion } from "./situation";

/**
 * TRIAL ENROLMENT ENVELOPES: WHETHER THE TRIALS BEHIND AN OPTION COULD HAVE ENROLLED THIS PATIENT.
 *
 * An option's `appliesTo` says whom its evidence speaks for on the dimensions it is written on. A trial's protocol also
 * set bounds the option rarely writes down: a performance status of 0 or 1, an age of 18 to 75, no active brain
 * metastases, a creatinine clearance of at least 30 mL/min. A patient outside those bounds can be "eligible" for the
 * option and still be someone no trial behind it admitted. This module reads the envelope a cohort declares
 * (`EnrolmentEnvelopeSchema` in argument.ts) against a patient, as a side channel: it never changes eligibility or a
 * verdict, and a caller (the tumour board) decides what to print.
 *
 *   resolveCohortEnvelope    the envelope a cohort declares, or inherits from its one parent; never a guess between two.
 *   evaluateEnrolmentEnvelope one finding per criterion: inside, outside, unknown (stated, but the patient's facts do not
 *                            decide it), or not-stated (the protocol bound is not recorded).
 *   optionEnrolment          the same across the root cohorts of an option's supporting evidence.
 *
 * MONOTONE. A measured atom (`ecogScore`, `ageYears`, `creatinineClearanceMlMin`, `lvefPercent`) is read before the band
 * it refines (`performanceStatus`, `ageBand`, `renalFunction`, `cardiacFunction`); a patient stated as several possible
 * values is inside only if every value is, and outside only if every value is. So learning more about a patient whose
 * finding is settled never reverses it: narrowing can move unknown to a settled answer, never inside to outside.
 *
 * Bounds are inclusive and ages are completed years: `ageMax: 75` admits a patient of 75 years and 11 months.
 */

export type EnvelopeFit = "inside" | "outside" | "unknown" | "not-stated";
export type EnvelopeCriterion = "ecog" | "age" | "cns" | "renal" | "cardiac";

/** The part of an argument graph this module reads. `ArgumentGraph` satisfies it. */
export type EnvelopeGraph = {
  readonly cohorts: ReadonlyMap<string, Cohort>;
  readonly claims: ReadonlyMap<string, { readonly evidence: readonly { readonly result?: string; readonly direction: string }[] }>;
  readonly results: ReadonlyMap<string, { readonly result: unknown }>;
  readonly bindings?: ReadonlyMap<string, { readonly result: string; readonly population: SituationOrUnion }>;
};

type Patient = Partial<Situation>;

// ---------------------------------------------------------------------------------------------------------------------
// Resolution through `containedIn`
// ---------------------------------------------------------------------------------------------------------------------

export type ResolvedEnvelope =
  | { cohort: string; envelope: EnrolmentEnvelope; from: string; inherited: boolean }
  | { cohort: string; envelope: undefined; reason: "unknown-cohort" | "none" | "ambiguous" | "cycle"; parents?: string[] };

/**
 * The envelope a cohort declares, or the nearest one up a chain of single parents. A cohort with two or more parents
 * and no envelope of its own does not inherit: its parents' protocols may differ, and choosing one would be a guess.
 */
export function resolveCohortEnvelope(g: Pick<EnvelopeGraph, "cohorts">, cohortId: string): ResolvedEnvelope {
  const seen = new Set<string>();
  for (let cur = cohortId; ;) {
    const c = g.cohorts.get(cur);
    if (!c) return { cohort: cohortId, envelope: undefined, reason: cur === cohortId ? "unknown-cohort" : "none" };
    if (c.envelope) return { cohort: cohortId, envelope: c.envelope, from: cur, inherited: cur !== cohortId };
    seen.add(cur);
    const parents = cohortParents(c);
    if (!parents.length) return { cohort: cohortId, envelope: undefined, reason: "none" };
    if (parents.length > 1) return { cohort: cohortId, envelope: undefined, reason: "ambiguous", parents };
    if (seen.has(parents[0])) return { cohort: cohortId, envelope: undefined, reason: "cycle" };
    cur = parents[0];
  }
}

/** The cohorts with no parent that a cohort lies inside, across every parent; itself when it has none. */
export function envelopeRootCohorts(g: Pick<EnvelopeGraph, "cohorts">, cohortId: string): string[] {
  const roots: string[] = [];
  const seen = new Set([cohortId]);
  const queue = [cohortId];
  while (queue.length) {
    const cur = queue.shift()!;
    const parents = cohortParents(g.cohorts.get(cur));
    if (!parents.length) roots.push(cur);
    for (const p of parents) if (!seen.has(p)) { seen.add(p); queue.push(p); }
  }
  return roots.sort();
}

// ---------------------------------------------------------------------------------------------------------------------
// Criteria
// ---------------------------------------------------------------------------------------------------------------------

/** An integer interval, inclusive; `hi` Infinity for no upper bound. */
type Span = { lo: number; hi: number };

function spanFit(patient: Span, admitted: Span): "inside" | "outside" | "unknown" {
  if (patient.lo >= admitted.lo && patient.hi <= admitted.hi) return "inside";
  if (patient.hi < admitted.lo || patient.lo > admitted.hi) return "outside";
  return "unknown";
}

/** `performanceStatus` bands as ECOG/WHO score spans. */
const ECOG_BANDS: Readonly<Record<string, Span>> = { "0-1": { lo: 0, hi: 1 }, "2": { lo: 2, hi: 2 }, "3-4": { lo: 3, hi: 4 } };

/**
 * `ageBand` values as spans of completed years, from the band definition in situation.ts, so a new cut there is read
 * here without change.
 */
function ageBandSpan(value: string): Span | undefined {
  const b = numericBands("ageBand").find(x => x.value === value);
  if (!b) return undefined;
  const lo = b.minInclusive ? Math.ceil(b.min) : Math.floor(b.min) + 1;
  const hi = b.max === undefined ? Infinity : b.maxInclusive ? Math.floor(b.max) : Math.ceil(b.max) - 1;
  return { lo, hi };
}

/** `renalFunction` bands in mL/min: below 30, 30 up to 60, 60 or more (situation.ts). Upper bounds exclusive. */
const RENAL_BANDS: Readonly<Record<string, { lo: number; hiExclusive: number }>> = {
  "crcl-under-30": { lo: 0, hiExclusive: 30 }, "crcl-30-to-59": { lo: 30, hiExclusive: 60 }, "crcl-60-or-higher": { lo: 60, hiExclusive: Infinity },
};

/**
 * Brain-metastasis states against a protocol's CNS bound. `unknown` where the bound does not decide the state: a
 * protocol admitting asymptomatic metastases does not say whether an untreated lesion was symptomatic. Leptomeningeal
 * disease is read by the envelope's own `leptomeningeal` field where it is stated, and is outside a protocol that admits
 * no active or untreated CNS disease.
 */
const CNS_FIT: Readonly<Record<CnsEnvelope, Readonly<Record<string, "inside" | "outside" | "unknown">>>> = {
  excluded: { none: "inside", "stable-treated": "outside", "active-untreated": "outside", "active-progressing": "outside", leptomeningeal: "outside" },
  "treated-stable-only": { none: "inside", "stable-treated": "inside", "active-untreated": "outside", "active-progressing": "outside", leptomeningeal: "outside" },
  "asymptomatic-allowed": { none: "inside", "stable-treated": "inside", "active-untreated": "unknown", "active-progressing": "unknown", leptomeningeal: "unknown" },
  "active-allowed": { none: "inside", "stable-treated": "inside", "active-untreated": "inside", "active-progressing": "inside", leptomeningeal: "unknown" },
  required: { none: "outside", "stable-treated": "inside", "active-untreated": "inside", "active-progressing": "inside", leptomeningeal: "unknown" },
};

type CriterionSpec = {
  id: EnvelopeCriterion;
  /** The band dimension the criterion reads. */
  dimension: Dimension;
  /** Dimensions whose restriction in an option's `appliesTo` already encodes the criterion. */
  encodedBy: readonly Dimension[];
  atom?: string;
  stated: (e: EnrolmentEnvelope) => boolean;
  bound: (e: EnrolmentEnvelope) => string;
  atomFit?: (e: EnrolmentEnvelope, v: number) => "inside" | "outside" | undefined;
  bandFit: (e: EnrolmentEnvelope, value: string) => "inside" | "outside" | "unknown";
  /** Whether a measured value lies in a band; undefined where the band is not numeric. */
  inBand?: (value: string, v: number) => boolean | undefined;
  /** How many such people the cohort enrolled, when the patient is in the group the figure counts. */
  enrolled?: (e: EnrolmentEnvelope, p: { atom?: number; values?: readonly string[] }) => { percent: number; of: string } | undefined;
};

const ageSpan = (e: EnrolmentEnvelope): Span => ({ lo: e.ageMin ?? 0, hi: e.ageMax ?? Infinity });

const CRITERIA: readonly CriterionSpec[] = [
  {
    id: "ecog", dimension: "performanceStatus", encodedBy: ["performanceStatus"], atom: "ecogScore",
    stated: e => e.ecogMax !== undefined,
    bound: e => `ECOG performance status ${e.ecogMax === 0 ? "0" : `0 to ${e.ecogMax}`}`,
    atomFit: (e, v) => (Number.isInteger(v) && v >= 0 && v <= 4 ? (v <= e.ecogMax! ? "inside" : "outside") : undefined),
    bandFit: (e, value) => (ECOG_BANDS[value] ? spanFit(ECOG_BANDS[value], { lo: 0, hi: e.ecogMax! }) : "unknown"),
    inBand: (value, v) => (ECOG_BANDS[value] ? v >= ECOG_BANDS[value].lo && v <= ECOG_BANDS[value].hi : undefined),
    enrolled: (e, p) => {
      const two = p.atom !== undefined ? p.atom === 2 : p.values?.length === 1 && p.values[0] === "2";
      return two && e.enrolled?.ecog2Percent !== undefined ? { percent: e.enrolled.ecog2Percent, of: "ECOG 2" } : undefined;
    },
  },
  {
    id: "age", dimension: "ageBand", encodedBy: ["ageBand", "myelomaAge", "chlAge", "allAge", "gbmAgeGroup"], atom: "ageYears",
    stated: e => e.ageMin !== undefined || e.ageMax !== undefined,
    bound: e => e.ageMax === undefined ? `aged ${e.ageMin} or older` : e.ageMin === undefined ? `aged ${e.ageMax} or younger` : `aged ${e.ageMin} to ${e.ageMax}`,
    atomFit: (e, v) => (Number.isFinite(v) && v >= 0 ? (spanFit({ lo: Math.floor(v), hi: Math.floor(v) }, ageSpan(e)) as "inside" | "outside") : undefined),
    bandFit: (e, value) => {
      const s = ageBandSpan(value);
      return s ? spanFit(s, ageSpan(e)) : "unknown";
    },
    inBand: (value, v) => {
      const s = ageBandSpan(value);
      return s ? Math.floor(v) >= s.lo && Math.floor(v) <= s.hi : undefined;
    },
    enrolled: (e, p) => (p.atom !== undefined && p.atom >= 75 && e.enrolled?.age75PlusPercent !== undefined
      ? { percent: e.enrolled.age75PlusPercent, of: "aged 75 or older" } : undefined),
  },
  {
    id: "cns", dimension: "cnsMetastasisStatus", encodedBy: ["cnsMetastasisStatus"],
    stated: e => e.cns !== undefined || e.leptomeningeal !== undefined,
    bound: e => [e.cns && `brain metastases ${e.cns.replace(/-/g, " ")}`, e.leptomeningeal && `leptomeningeal disease ${e.leptomeningeal}`].filter(Boolean).join("; "),
    bandFit: (e, value) => {
      if (value === "leptomeningeal" && e.leptomeningeal) return e.leptomeningeal === "allowed" ? "inside" : "outside";
      if (!e.cns) return "unknown";
      return CNS_FIT[e.cns][value] ?? "unknown";
    },
    enrolled: (e, p) => (p.values?.length && p.values.every(v => v !== "none") && e.enrolled?.cnsPercent !== undefined
      ? { percent: e.enrolled.cnsPercent, of: "with brain metastases" } : undefined),
  },
  {
    id: "renal", dimension: "renalFunction", encodedBy: ["renalFunction"], atom: "creatinineClearanceMlMin",
    stated: e => e.renalMinCrCl !== undefined,
    bound: e => `creatinine clearance ${e.renalMinCrCl} mL/min or more`,
    atomFit: (e, v) => (Number.isFinite(v) && v >= 0 ? (v >= e.renalMinCrCl! ? "inside" : "outside") : undefined),
    bandFit: (e, value) => {
      const b = RENAL_BANDS[value];
      if (!b) return "unknown";
      const m = e.renalMinCrCl!;
      return b.lo >= m ? "inside" : b.hiExclusive <= m ? "outside" : "unknown";
    },
    inBand: (value, v) => (RENAL_BANDS[value] ? v >= RENAL_BANDS[value].lo && v < RENAL_BANDS[value].hiExclusive : undefined),
  },
  {
    id: "cardiac", dimension: "cardiacFunction", encodedBy: ["cardiacFunction"], atom: "lvefPercent",
    stated: e => e.lvefMin !== undefined,
    bound: e => `left ventricular ejection fraction ${e.lvefMin}% or more`,
    atomFit: (e, v) => (Number.isFinite(v) && v >= 0 && v <= 100 ? (v >= e.lvefMin! ? "inside" : "outside") : undefined),
    // `cardiacFunction` is read against the treating team's own threshold, not a number, so it cannot decide a
    // protocol's numeric bound either way. Only a measured fraction does.
    bandFit: () => "unknown",
  },
];

export const ENVELOPE_CRITERIA: readonly EnvelopeCriterion[] = CRITERIA.map(c => c.id);

export type EnvelopeFinding = {
  criterion: EnvelopeCriterion;
  dimension: Dimension;
  fit: EnvelopeFit;
  /** The protocol's bound in words; empty when not stated. */
  bound: string;
  /** What decided it: a measured atom, the band(s) the patient states, or nothing the patient states. */
  via: "atom" | "band" | "none";
  /** The patient's measured value or stated bands. */
  patient?: number | readonly string[];
  /** A measured atom outside every band the patient states: the atom was read, and the facts should be reconciled. */
  conflict?: true;
  /** How many people like this patient were enrolled, when the cohort reports it: admitted is not represented. */
  enrolled?: { percent: number; of: string };
  /** The option's own `appliesTo` restricts this dimension, so eligibility already decides it; not counted. */
  encodedByOption?: true;
};

const atomValue = (atoms: AtomicValues | undefined, key: string | undefined): number | undefined => {
  const v = key ? atoms?.[key] : undefined;
  return typeof v === "number" && Number.isFinite(v) ? v : undefined;
};

/** Every value inside: inside. Every value outside: outside. Otherwise unknown. Monotone under narrowing. */
function combine(fits: readonly ("inside" | "outside" | "unknown")[]): "inside" | "outside" | "unknown" {
  if (fits.length && fits.every(f => f === "inside")) return "inside";
  if (fits.length && fits.every(f => f === "outside")) return "outside";
  return "unknown";
}

function findingFor(spec: CriterionSpec, e: EnrolmentEnvelope | undefined, patient: Patient, atoms?: AtomicValues): EnvelopeFinding {
  const base = { criterion: spec.id, dimension: spec.dimension };
  if (!e || !spec.stated(e)) return { ...base, fit: "not-stated", bound: "", via: "none" };
  const bound = spec.bound(e);
  const values = patient[spec.dimension] as readonly string[] | undefined;
  const measured = atomValue(atoms, spec.atom);
  const atomFit = measured !== undefined ? spec.atomFit?.(e, measured) : undefined;
  if (atomFit && measured !== undefined) {
    const out: EnvelopeFinding = { ...base, fit: atomFit, bound, via: "atom", patient: measured };
    if (values?.length && values.every(v => spec.inBand?.(v, measured) === false)) out.conflict = true;
    const enrolled = spec.enrolled?.(e, { atom: measured, values });
    return enrolled ? { ...out, enrolled } : out;
  }
  if (!values?.length) return { ...base, fit: "unknown", bound, via: "none" };
  const out: EnvelopeFinding = { ...base, fit: combine(values.map(v => spec.bandFit(e, v))), bound, via: "band", patient: values };
  const enrolled = spec.enrolled?.(e, { values });
  return enrolled ? { ...out, enrolled } : out;
}

/** A cohort's findings summarised: outside if any counted criterion is, inside if all are, not-stated if none is stated. */
export function envelopeVerdict(findings: readonly EnvelopeFinding[]): EnvelopeFit {
  const counted = findings.filter(f => f.fit !== "not-stated" && !f.encodedByOption);
  if (!counted.length) return "not-stated";
  if (counted.some(f => f.fit === "outside")) return "outside";
  return counted.every(f => f.fit === "inside") ? "inside" : "unknown";
}

export type CohortEnrolment = {
  cohort: string;
  /** The cohort whose envelope was read: the cohort itself, or the single-parent ancestor it inherits from. */
  from?: string;
  inherited: boolean;
  /** Why no envelope was read, when none was. */
  missing?: "unknown-cohort" | "none" | "ambiguous" | "cycle";
  fit: EnvelopeFit;
  findings: EnvelopeFinding[];
  /** The protocol's other organ criteria, in its words, for printing. */
  organNotes?: string;
};

/** One finding per criterion for a cohort's envelope against a patient's situation and measured atoms. */
export function evaluateEnrolmentEnvelope(g: Pick<EnvelopeGraph, "cohorts">, cohortId: string, patient: Patient, atoms?: AtomicValues): CohortEnrolment {
  const r = resolveCohortEnvelope(g, cohortId);
  const findings = CRITERIA.map(spec => findingFor(spec, r.envelope, patient, atoms));
  const fit = envelopeVerdict(findings);
  if (r.envelope === undefined) return { cohort: cohortId, inherited: false, missing: r.reason, fit, findings };
  return { cohort: cohortId, from: r.from, inherited: r.inherited, ...(r.envelope.organNotes ? { organNotes: r.envelope.organNotes } : {}), fit, findings };
}

// ---------------------------------------------------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------------------------------------------------

const resultCohort = (g: Pick<EnvelopeGraph, "results">, result: string): string | undefined => {
  const r = g.results.get(result)?.result;
  const c = r && typeof r === "object" ? (r as { cohort?: unknown }).cohort : undefined;
  return typeof c === "string" ? c : undefined;
};

/** The root cohorts of the results that support an option's `argumentsFor` claims, sorted. */
export function optionRootCohorts(g: EnvelopeGraph, option: Pick<DecisionOption, "argumentsFor">): string[] {
  const roots = new Set<string>();
  for (const a of option.argumentsFor) {
    for (const line of g.claims.get(a.claim)?.evidence ?? []) {
      if (line.direction !== "supports" || !line.result) continue;
      const c = resultCohort(g, line.result);
      if (c) for (const root of envelopeRootCohorts(g, c)) roots.add(root);
    }
  }
  return [...roots].sort();
}

/** The criteria an option's `appliesTo` already encodes: every branch restricts one of the dimensions it reads. */
export function encodedCriteria(option: Pick<DecisionOption, "appliesTo">): EnvelopeCriterion[] {
  const branches = situationBranches(option.appliesTo);
  return CRITERIA.filter(c => branches.every(b => c.encodedBy.some(d => b[d] !== undefined))).map(c => c.id);
}

export type OptionEnrolment = {
  option: string;
  /**
   * inside: some cohort behind the option has every stated criterion inside. outside: every cohort with a stated
   * criterion has one outside. unknown: neither. not-stated: no cohort behind the option states a criterion.
   */
  fit: EnvelopeFit;
  cohorts: CohortEnrolment[];
  /** Criteria skipped because the option's own `appliesTo` decides them. */
  encoded: EnvelopeCriterion[];
};

export function optionEnrolment(
  g: EnvelopeGraph, option: Pick<DecisionOption, "id" | "appliesTo" | "argumentsFor">, patient: Patient, atoms?: AtomicValues,
): OptionEnrolment {
  const encoded = encodedCriteria(option);
  const cohorts = optionRootCohorts(g, option).map(id => {
    const c = evaluateEnrolmentEnvelope(g, id, patient, atoms);
    const findings = c.findings.map(f => (encoded.includes(f.criterion) ? { ...f, encodedByOption: true as const } : f));
    return { ...c, findings, fit: envelopeVerdict(findings) };
  });
  const stated = cohorts.filter(c => c.fit !== "not-stated");
  const fit: EnvelopeFit = !stated.length ? "not-stated"
    : stated.some(c => c.fit === "inside") ? "inside"
      : stated.every(c => c.fit === "outside") ? "outside" : "unknown";
  return { option: option.id, fit, cohorts, encoded };
}

// ---------------------------------------------------------------------------------------------------------------------
// Guards: number grounding and agreement with the cohort's situation
// ---------------------------------------------------------------------------------------------------------------------

export type EnvelopeNumber = { field: string; value: number };

/** Every number an envelope states: its bounds and its enrolled figures. */
export function envelopeNumbers(e: EnrolmentEnvelope): EnvelopeNumber[] {
  const out: EnvelopeNumber[] = [];
  for (const field of ["ecogMax", "ageMin", "ageMax", "renalMinCrCl", "lvefMin"] as const) {
    const v = e[field];
    if (v !== undefined) out.push({ field, value: v });
  }
  for (const [field, v] of Object.entries(e.enrolled ?? {})) if (typeof v === "number") out.push({ field: `enrolled.${field}`, value: v });
  return out;
}

/** The figures written in a quote: NFKC, a middle dot or decimal comma as a point, grouped thousands joined. */
export function quoteNumbers(text: string): number[] {
  const t = text.normalize("NFKC").replace(/·/g, ".").replace(/(\d),(\d{3})(?!\d)/g, "$1$2").replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2");
  return [...t.matchAll(/\d+(?:\.\d+)?/g)].map(m => Number(m[0]));
}

/**
 * The numbers of an envelope that none of its source quotes contains. Empty when every bound and every enrolled
 * figure is written in a quote. A bound that is a default rather than a quoted figure does not belong in an envelope.
 */
export function envelopeNumberGrounding(e: EnrolmentEnvelope): EnvelopeNumber[] {
  const quoted = e.sources.flatMap(s => quoteNumbers(s.text));
  return envelopeNumbers(e).filter(n => !quoted.some(q => Math.abs(q - n.value) < 1e-9));
}

/** Corpus-wide: every cohort envelope's ungrounded numbers. Empty on a sound corpus. */
export function auditEnvelopeGrounding(g: Pick<EnvelopeGraph, "cohorts">): (EnvelopeNumber & { cohort: string })[] {
  return [...g.cohorts.values()].flatMap(c => (c.envelope ? envelopeNumberGrounding(c.envelope).map(n => ({ cohort: c.id, ...n })) : []));
}

export type EnvelopeDisagreement = { criterion: EnvelopeCriterion; dimension: Dimension; values: string[]; bound: string; branch: number };

/**
 * Where a situation restricts a criterion's dimension to values the envelope admits nobody from: a population said to
 * hold ECOG 2 patients in a cohort whose protocol stopped at 1. Values the envelope only partly decides are not
 * disagreements. Empty when the two agree.
 */
export function envelopeSituationDisagreements(e: EnrolmentEnvelope, situation: SituationOrUnion): EnvelopeDisagreement[] {
  const out: EnvelopeDisagreement[] = [];
  situationBranches(situation).forEach((b, branch) => {
    for (const spec of CRITERIA) {
      if (!spec.stated(e)) continue;
      const values = b[spec.dimension] as readonly string[] | undefined;
      const outside = (values ?? []).filter(v => spec.bandFit(e, v) === "outside");
      if (outside.length) out.push({ criterion: spec.id, dimension: spec.dimension, values: outside, bound: spec.bound(e), branch });
    }
  });
  return out;
}

/** Corpus-wide: each result binding whose population disagrees with the envelope its cohort resolves to. */
export function auditEnvelopeSituationAgreement(g: EnvelopeGraph): { result: string; cohort: string; disagreements: EnvelopeDisagreement[] }[] {
  const out: { result: string; cohort: string; disagreements: EnvelopeDisagreement[] }[] = [];
  for (const b of g.bindings?.values() ?? []) {
    const cohort = resultCohort(g, b.result);
    const env = cohort ? resolveCohortEnvelope(g, cohort).envelope : undefined;
    if (!cohort || !env) continue;
    const disagreements = envelopeSituationDisagreements(env, b.population);
    if (disagreements.length) out.push({ result: b.result, cohort, disagreements });
  }
  return out;
}
