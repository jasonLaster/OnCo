import { cohortParents, type Cohort, type CnsEnvelope, type EnrolmentEnvelope } from "./argument";
import { ageConditionalSpan, ageConditionalWords, type AgeConditional } from "./age-conditional";
import type { DecisionOption } from "./decision";
import { numericBands, situationBranches, type AtomicValues, type Dimension, type Situation, type SituationOrUnion } from "./situation";
import { priorTherapyExclusionsWave23 } from "@/data/reasoning/envelopes-wave23-breast-gynae";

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
 *   resolveCohortEnvelope    the envelope a cohort declares, merged field by field with what its chain of single
 *                            parents declares (a sub-cohort lies inside its parent's protocol). A cohort in two or more
 *                            parents inherits only the bounds every parent states alike; never a guess between two.
 *   evaluateEnrolmentEnvelope one finding per criterion: inside, outside, unknown (stated, but the patient's facts do not
 *                            decide it), or not-stated (the protocol bound is not recorded).
 *   optionEnrolment          the same across the cohorts of an option's supporting evidence, its claims' premises
 *                            included: each result's nearest cohort with an envelope, or its root cohorts when none
 *                            resolves.
 *   PRIOR_THERAPY_EXCLUSIONS treatment a protocol barred, read from a stated history atom beside the envelope, which has
 *                            no field for it (Wave 26A). Only a history the bar names puts a patient outside.
 *
 * MONOTONE. A measured atom (`ecogScore`, `ageYears`, `creatinineClearanceMlMin`, `lvefPercent`) is read before the band
 * it refines (`performanceStatus`, `ageBand`, `renalFunction`, `cardiacFunction`); a patient stated as several possible
 * values is inside only if every value is, and outside only if every value is. So learning more about a patient whose
 * finding is settled never reverses it within that population. A measured age below 18 overrides the adult convention
 * for an unmeasured "under 70" band (see ageBandSpan).
 *
 * UNRECORDED IS NOT INSIDE. A criterion the patient states (ECOG 3, say) that no recorded bound covers is `not-stated`
 * for that criterion, and a cohort with such a finding is at best `unknown` overall, never `inside`: nobody recorded
 * whether the protocol admitted that patient. Stating such a fact can move inside to unknown, never to outside.
 *
 * CONDITIONAL AGES. Where admission in part of the age range also turned on a condition (`ageConditional`: younger only
 * with a comorbidity, say), an age in that part is `unknown`, never `inside`, and counts even when the option's own
 * `appliesTo` restricts age. An age outside the hard bounds is still outside.
 *
 * Bounds are inclusive and ages are completed years: `ageMax: 75` admits a patient of 75 years and 11 months. Where an
 * envelope carries the wider fields of the Wave 15 and 16 datasets (`EnvelopeExtensions`), an exclusive floor
 * (`lvefMinExclusive`, `renalMinCrClExclusive`) excludes the floor itself, a lower clearance floor for women
 * (`renalMinCrClFemale`) leaves the band between the two floors unknown (sex is not a fact read here), and a serum
 * creatinine route (`renalSerumCreatinineAlternative`) means a clearance below the floor is unknown, not outside.
 */

export type EnvelopeFit = "inside" | "outside" | "unknown" | "not-stated";
export type EnvelopeCriterion = "ecog" | "age" | "cns" | "renal" | "cardiac";

/** The part of an argument graph this module reads. `ArgumentGraph` satisfies it. */
export type EnvelopeGraph = {
  readonly cohorts: ReadonlyMap<string, Cohort>;
  readonly claims: ReadonlyMap<string, {
    readonly evidence: readonly { readonly result?: string; readonly direction: string }[];
    /** Claims this one rests on (argument.ts `ClaimSchema.premises`). */
    readonly premises?: readonly string[];
  }>;
  readonly results: ReadonlyMap<string, { readonly result: unknown }>;
  readonly bindings?: ReadonlyMap<string, { readonly result: string; readonly population: SituationOrUnion }>;
};

type Patient = Partial<Situation>;

/**
 * Fields of the Wave 15 and 16 envelope datasets that `EnrolmentEnvelopeSchema` does not carry. Read when present, so
 * that a caller passing them gets the protocol's exact floor instead of an inclusive approximation.
 */
export type EnvelopeExtensions = {
  /** The ejection-fraction floor itself is excluded: `LVEF <= 45%` excluded means 45 is outside and 46 inside. */
  lvefMinExclusive?: boolean;
  /** The clearance floor itself is excluded: `CrCl > 60 mL/min`. */
  renalMinCrClExclusive?: boolean;
  /** A lower clearance floor for women. */
  renalMinCrClFemale?: number;
  /** Another way to meet the renal criterion (a serum creatinine limit), in the protocol's words. */
  renalSerumCreatinineAlternative?: string;
  /**
   * A Karnofsky floor. No criterion here reads it (a Karnofsky threshold is not converted into an ECOG score); it is
   * resolved with the rest so that the board can report it, inherited or agreed by two parents like any other bound.
   */
  kpsMin?: number;
};
/** An envelope as this module reads it: the schema's fields and, where present, the extensions. */
export type ReadEnvelope = EnrolmentEnvelope & EnvelopeExtensions;

// ---------------------------------------------------------------------------------------------------------------------
// Resolution through `containedIn`
// ---------------------------------------------------------------------------------------------------------------------

export type ResolvedEnvelope =
  | {
    cohort: string; envelope: ReadEnvelope;
    /** The nearest cohort, the cohort itself or an ancestor, that declares an envelope. */
    from: string;
    /** Whether that nearest envelope is an ancestor's. */
    inherited: boolean;
    /** Every cohort whose envelope contributed a field, nearest first. */
    chain: string[];
    /** Cohorts with two or more parents whose shared bounds were read, nearest first (`agreedParentEnvelope`). */
    pooled?: string[];
  }
  | { cohort: string; envelope: undefined; reason: "unknown-cohort" | "none" | "ambiguous" | "cycle"; parents?: string[] };

/**
 * Fields merged as one: a cohort that states any of a group states the whole group, so a child's inclusive floor is
 * never read with its parent's `lvefMinExclusive`, nor a child's clearance floor with its parent's floor for women.
 */
const FIELD_GROUPS: readonly (readonly (keyof ReadEnvelope)[])[] = [
  ["ecogMax"], ["ageMin"], ["ageMax"], ["ageConditional"], ["cns"], ["leptomeningeal"],
  ["renalMinCrCl", "renalMinCrClExclusive", "renalMinCrClFemale", "renalSerumCreatinineAlternative"],
  ["lvefMin", "lvefMinExclusive"], ["kpsMin"],
];

/** A sub-cohort's envelope over its parent's: the child's own groups, the parent's for the rest, figures merged. */
function mergeEnvelope(child: ReadEnvelope, parent: ReadEnvelope): ReadEnvelope {
  const out: Record<string, unknown> = {};
  for (const group of FIELD_GROUPS) {
    const from = group.some(f => child[f] !== undefined) ? child : parent;
    for (const f of group) if (from[f] !== undefined) out[f] = from[f];
  }
  const notes = [...new Set([child.organNotes, parent.organNotes].filter((n): n is string => !!n))];
  if (notes.length) out.organNotes = notes.join("; ");
  if (child.enrolled || parent.enrolled) out.enrolled = { ...parent.enrolled, ...child.enrolled };
  const same = (a: { url: string; text: string }, b: { url: string; text: string }) => a.url === b.url && a.text === b.text;
  out.sources = [...child.sources, ...parent.sources.filter(x => !child.sources.some(c => same(c, x)))];
  return out as ReadEnvelope;
}

/**
 * The bounds every parent's envelope states alike, field group by field group (`FIELD_GROUPS`), with the parents'
 * sources; undefined when no group is stated by all of them with one value. Enrolled figures and organ notes are not
 * carried: they describe each parent's own enrolment, not the pooled cohort's.
 */
function agreedParentEnvelope(parents: readonly ReadEnvelope[]): ReadEnvelope | undefined {
  const out: Record<string, unknown> = {};
  let agreed = false;
  for (const group of FIELD_GROUPS) {
    if (!parents.every(e => group.some(f => e[f] !== undefined))) continue;
    if (new Set(parents.map(e => JSON.stringify(group.map(f => e[f] ?? null)))).size !== 1) continue;
    for (const f of group) if (parents[0][f] !== undefined) out[f] = parents[0][f];
    agreed = true;
  }
  // A condition one parent records and another does not cannot be pooled, and the age bounds without it would admit
  // people the condition left undecided. Inherit no age bound then: the pooled age rule reads as not recorded.
  if (out.ageConditional === undefined && parents.some(e => e.ageConditional !== undefined)) {
    delete out.ageMin;
    delete out.ageMax;
    agreed = Object.keys(out).length > 0;
  }
  if (!agreed) return undefined;
  const sources = parents.flatMap(e => e.sources);
  out.sources = sources.filter((x, i) => sources.findIndex(y => y.url === x.url && y.text === x.text) === i);
  return out as ReadEnvelope;
}

/**
 * The envelope a cohort declares, merged field by field with every envelope up its chain of single parents: a
 * sub-cohort lies inside its parent's protocol, so a bound the parent recorded and the child did not still holds for
 * it, and an enrolled figure the parent reported is not dropped. The nearer cohort's own value wins. A cohort with
 * two or more parents inherits only what every parent's resolved envelope states alike (`agreedParentEnvelope`): a
 * bound on which their protocols differ, or that one of them does not record, is not inherited, since choosing one
 * would be a guess. With nothing agreed it inherits nothing, and the reason is `ambiguous`.
 */
export function resolveCohortEnvelope(g: Pick<EnvelopeGraph, "cohorts">, cohortId: string): ResolvedEnvelope {
  return resolveFrom(g, cohortId, new Set());
}

function resolveFrom(g: Pick<EnvelopeGraph, "cohorts">, cohortId: string, visited: ReadonlySet<string>): ResolvedEnvelope {
  const seen = new Set<string>(visited);
  const found: { id: string; envelope: ReadEnvelope; chain?: string[]; pooled?: true }[] = [];
  const done = (reason: "none" | "ambiguous" | "cycle", parents?: string[]): ResolvedEnvelope => {
    if (!found.length) return { cohort: cohortId, envelope: undefined, reason, ...(parents ? { parents } : {}) };
    const envelope = found.slice(1).reduce((acc, x) => mergeEnvelope(acc, x.envelope), found[0].envelope);
    const chain = [...new Set(found.flatMap(x => x.chain ?? [x.id]))];
    const pooled = found.filter(x => x.pooled).map(x => x.id);
    return {
      cohort: cohortId, envelope, from: found[0].id, inherited: found[0].id !== cohortId || !!found[0].pooled, chain, ...(pooled.length ? { pooled } : {}),
    };
  };
  for (let cur = cohortId; ;) {
    const c = g.cohorts.get(cur);
    if (!c) return cur === cohortId ? { cohort: cohortId, envelope: undefined, reason: "unknown-cohort" } : done("none");
    if (c.envelope) found.push({ id: cur, envelope: c.envelope });
    seen.add(cur);
    const parents = cohortParents(c);
    if (!parents.length) return done("none");
    if (parents.length > 1) {
      if (parents.some(p => seen.has(p))) return done("cycle");
      const resolved = parents.map(p => resolveFrom(g, p, seen));
      const envelopes = resolved.flatMap(r => (r.envelope ? [r.envelope] : []));
      const agreed = envelopes.length === parents.length ? agreedParentEnvelope(envelopes) : undefined;
      if (!agreed) return done("ambiguous", parents);
      // Filed under the pooled cohort itself: neither parent alone is where its bounds come from.
      found.push({ id: cur, envelope: agreed, chain: [cur, ...resolved.flatMap(r => (r.envelope ? r.chain : []))], pooled: true });
      return done("none");
    }
    if (seen.has(parents[0])) return done("cycle");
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
function ageBandSpan(value: string, ageMin?: number): Span | undefined {
  const b = numericBands("ageBand").find(x => x.value === value);
  if (!b) return undefined;
  const lo = b.minInclusive ? Math.ceil(b.min) : Math.floor(b.min) + 1;
  const hi = b.max === undefined ? Infinity : b.maxInclusive ? Math.floor(b.max) : Math.ceil(b.max) - 1;
  // At the standard adult trial floor, "under 70" means 18–69. The generic band starts at birth,
  // which would make every such adult comparison uncertain. Never clip to a higher trial floor
  // or to its ceiling. Measured ages and the consistency check below still use the actual age.
  return { lo: value === "under-70" && ageMin === 18 ? 18 : lo, hi };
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
  stated: (e: ReadEnvelope) => boolean;
  /** Whether what the patient states reaches a range where admission also turned on a condition. */
  conditional?: (e: ReadEnvelope, p: { atom?: number; values?: readonly string[] }) => boolean;
  bound: (e: ReadEnvelope) => string;
  /** A measured value against the bound; undefined when the value cannot be read (not a valid score, say). */
  atomFit?: (e: ReadEnvelope, v: number) => "inside" | "outside" | "unknown" | undefined;
  bandFit: (e: ReadEnvelope, value: string) => "inside" | "outside" | "unknown";
  /** Whether a measured value lies in a band; undefined where the band is not numeric. */
  inBand?: (value: string, v: number) => boolean | undefined;
  /**
   * How many such people the cohort enrolled, when the patient is in the group the figure counts. Read whether or not
   * the protocol's bound is recorded: a trial that reports 0% ECOG 2 says something even without a stated limit.
   */
  enrolled?: (e: ReadEnvelope, p: { atom?: number; values?: readonly string[] }) => { percent: number; of: string } | undefined;
};

const ageSpan = (e: ReadEnvelope): Span => ({ lo: e.ageMin ?? 0, hi: e.ageMax ?? Infinity });

/** Whether a patient's span of ages reaches the admitted part of the conditional range. */
function meetsCondition(e: ReadEnvelope, patient: Span): boolean {
  if (!e.ageConditional) return false;
  const c = ageConditionalSpan(e.ageConditional);
  const a = ageSpan(e);
  return Math.max(patient.lo, c.lo, a.lo) <= Math.min(patient.hi, c.hi, a.hi);
}

/** The fit of a span of ages: the hard bounds first, then unknown wherever the condition would have to be met. */
function ageFit(e: ReadEnvelope, patient: Span): "inside" | "outside" | "unknown" {
  const fit = spanFit(patient, ageSpan(e));
  return fit === "inside" && meetsCondition(e, patient) ? "unknown" : fit;
}

const yearsOf = (v: number): Span => ({ lo: Math.floor(v), hi: Math.floor(v) });

/** The age bounds in words, with any condition: a bound printed without it would read as the whole rule. */
function ageBound(e: ReadEnvelope): string {
  const hard = e.ageMin === undefined && e.ageMax === undefined ? ""
    : e.ageMax === undefined ? `aged ${e.ageMin} or older` : e.ageMin === undefined ? `aged ${e.ageMax} or younger` : `aged ${e.ageMin} to ${e.ageMax}`;
  // A subgroup may inherit a condition on ages its own bounds leave out: it says nothing about this cohort.
  if (!e.ageConditional || !meetsCondition(e, { lo: 0, hi: Infinity })) return hard;
  const words = ageConditionalWords(e.ageConditional);
  return hard ? `${hard} (${words.charAt(0).toLowerCase()}${words.slice(1)})` : words;
}

/** The ejection fraction below which the board reads a measured LVEF as reduced (patient-safety.ts, `cardiac-lvef-measured`). */
const LVEF_REDUCED_BELOW = 50;

/** The clearance floors: the general one and, where the protocol sets one, the lower floor for women. */
const renalFloors = (e: ReadEnvelope): { hi: number; lo: number } => {
  const floors = [e.renalMinCrCl!, ...(e.renalMinCrClFemale !== undefined ? [e.renalMinCrClFemale] : [])];
  return { hi: Math.max(...floors), lo: Math.min(...floors) };
};
/** Whether a clearance meets a floor, inclusive unless the protocol excludes the floor itself. */
const meetsRenal = (e: ReadEnvelope, v: number, floor: number) => (e.renalMinCrClExclusive ? v > floor : v >= floor);
/**
 * A clearance, or every clearance of a band, against the floors: inside when it meets the higher floor, outside when it
 * misses the lower one and the protocol gives no other route in, unknown between the floors or with another route.
 */
function renalFit(e: ReadEnvelope, allMeet: (floor: number) => boolean, noneMeet: (floor: number) => boolean): "inside" | "outside" | "unknown" {
  const { hi, lo } = renalFloors(e);
  if (allMeet(hi)) return "inside";
  if (noneMeet(lo)) return e.renalSerumCreatinineAlternative ? "unknown" : "outside";
  return "unknown";
}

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
    stated: e => e.ageMin !== undefined || e.ageMax !== undefined || e.ageConditional !== undefined,
    bound: ageBound,
    conditional: (e, p) => {
      if (p.atom !== undefined) return meetsCondition(e, yearsOf(p.atom));
      return !!p.values?.some(v => {
        const s = ageBandSpan(v, e.ageMin);
        return !!s && meetsCondition(e, s);
      });
    },
    atomFit: (e, v) => (Number.isFinite(v) && v >= 0 ? ageFit(e, yearsOf(v)) : undefined),
    bandFit: (e, value) => {
      const s = ageBandSpan(value, e.ageMin);
      return s ? ageFit(e, s) : "unknown";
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
    bound: e => [
      e.renalMinCrClExclusive ? `creatinine clearance above ${e.renalMinCrCl} mL/min` : `creatinine clearance ${e.renalMinCrCl} mL/min or more`,
      e.renalMinCrClFemale !== undefined ? ` (${e.renalMinCrClFemale} for women)` : "",
      e.renalSerumCreatinineAlternative ? `, or ${e.renalSerumCreatinineAlternative.replace(/^or\s+/i, "").replace(/\.$/, "")}` : "",
    ].join(""),
    atomFit: (e, v) => (Number.isFinite(v) && v >= 0 ? renalFit(e, f => meetsRenal(e, v, f), f => !meetsRenal(e, v, f)) : undefined),
    bandFit: (e, value) => {
      const b = RENAL_BANDS[value];
      if (!b) return "unknown";
      // Every clearance in [lo, hiExclusive) meets a floor when lo does; none does when the band ends at or below it.
      return renalFit(e, f => meetsRenal(e, b.lo, f), f => b.hiExclusive <= f);
    },
    inBand: (value, v) => (RENAL_BANDS[value] ? v >= RENAL_BANDS[value].lo && v < RENAL_BANDS[value].hiExclusive : undefined),
  },
  {
    id: "cardiac", dimension: "cardiacFunction", encodedBy: ["cardiacFunction"], atom: "lvefPercent",
    stated: e => e.lvefMin !== undefined,
    bound: e => (e.lvefMinExclusive ? `left ventricular ejection fraction above ${e.lvefMin}%` : `left ventricular ejection fraction ${e.lvefMin}% or more`),
    atomFit: (e, v) => (Number.isFinite(v) && v >= 0 && v <= 100 ? ((e.lvefMinExclusive ? v > e.lvefMin! : v >= e.lvefMin!) ? "inside" : "outside") : undefined),
    // `cardiacFunction` is read against the treating team's own threshold, not a number, so it cannot decide a
    // protocol's numeric bound either way. Only a measured fraction does.
    bandFit: () => "unknown",
    // The one contradiction that holds whatever the team's threshold: a fraction below 50%, which the board already
    // treats as reduced before an anthracycline or HER2-directed drug (patient-safety.ts, the measured LVEF gate),
    // stated as preserved. A measured 50% or more stated as reduced is left alone: some teams' thresholds are higher.
    inBand: (value, v) => {
      if (value === "lvef-preserved") return v >= LVEF_REDUCED_BELOW;
      return value === "lvef-reduced" && v < LVEF_REDUCED_BELOW ? true : undefined;
    },
  },
];

export const ENVELOPE_CRITERIA: readonly EnvelopeCriterion[] = CRITERIA.map(c => c.id);

export type EnvelopeFinding = {
  criterion: EnvelopeCriterion;
  dimension: Dimension;
  fit: EnvelopeFit;
  /** The protocol's bound in words; empty when not stated. */
  bound: string;
  /**
   * What decided it: a measured atom, the band(s) the patient states, or nothing the patient states. On a `not-stated`
   * finding, what the patient states that no recorded bound reads (`none` when the patient states nothing on it).
   */
  via: "atom" | "band" | "none";
  /** The patient's measured value or stated bands. */
  patient?: number | readonly string[];
  /** A measured atom outside every band the patient states: the atom was read, and the facts should be reconciled. */
  conflict?: true;
  /** How many people like this patient were enrolled, when the cohort reports it: admitted is not represented. */
  enrolled?: { percent: number; of: string };
  /**
   * The option's own `appliesTo` restricts this dimension, so eligibility already decides it; not counted, unless a
   * condition applies here (`conditional`), which no restriction of the dimension states.
   */
  encodedByOption?: true;
  /** The patient's age falls where admission also turned on a condition (`bound` says which). Never `inside`. */
  conditional?: true;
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

/** A measurement that can be read at all: not negative, an ECOG score a whole number to 4, an ejection fraction to 100. */
const readableAtom = (spec: CriterionSpec, v: number | undefined): v is number =>
  v !== undefined && v >= 0 && (spec.id === "ecog" ? Number.isInteger(v) && v <= 4 : spec.id === "cardiac" ? v <= 100 : true);

function findingFor(spec: CriterionSpec, e: ReadEnvelope | undefined, patient: Patient, atoms?: AtomicValues): EnvelopeFinding {
  const base = { criterion: spec.id, dimension: spec.dimension };
  const values = patient[spec.dimension] as readonly string[] | undefined;
  const raw = atomValue(atoms, spec.atom);
  const measured = readableAtom(spec, raw) ? raw : undefined;
  // A measurement outside every band the patient states, whatever the protocol records: the facts need reconciling.
  const conflict = measured !== undefined && !!values?.length && values.every(v => spec.inBand?.(v, measured) === false);
  const extras = (enrolled: { percent: number; of: string } | undefined) => ({ ...(conflict ? { conflict: true as const } : {}), ...(enrolled ? { enrolled } : {}) });
  if (!e || !spec.stated(e)) {
    // No bound recorded: say what the patient states on it, and how many such people were enrolled where reported.
    const told = measured !== undefined ? { via: "atom" as const, patient: measured }
      : values?.length ? { via: "band" as const, patient: values } : { via: "none" as const };
    const enrolled = e && told.via !== "none" ? spec.enrolled?.(e, { atom: measured, values }) : undefined;
    return { ...base, fit: "not-stated", bound: "", ...told, ...extras(enrolled) };
  }
  const bound = spec.bound(e);
  const atomFit = measured !== undefined ? spec.atomFit?.(e, measured) : undefined;
  const flag = (fit: EnvelopeFit, p: { atom?: number; values?: readonly string[] }) =>
    (fit === "unknown" && spec.conditional?.(e, p) ? { conditional: true as const } : {});
  if (atomFit && measured !== undefined) {
    return { ...base, fit: atomFit, bound, via: "atom", patient: measured, ...flag(atomFit, { atom: measured }), ...extras(spec.enrolled?.(e, { atom: measured, values })) };
  }
  if (!values?.length) return { ...base, fit: "unknown", bound, via: "none" };
  const fit = combine(values.map(v => spec.bandFit(e, v)));
  return { ...base, fit, bound, via: "band", patient: values, ...flag(fit, { values }), ...extras(spec.enrolled?.(e, { values })) };
}

/** A criterion the patient states that no recorded bound reads, and that the option does not itself decide. */
const unrecordedButStated = (f: EnvelopeFinding) => f.fit === "not-stated" && f.via !== "none" && !f.encodedByOption;

/**
 * A cohort's findings summarised: outside if any counted criterion is; inside only if every counted criterion is and no
 * criterion the patient states goes unrecorded; not-stated if no criterion is recorded.
 */
export function envelopeVerdict(findings: readonly EnvelopeFinding[]): EnvelopeFit {
  const counted = findings.filter(f => f.fit !== "not-stated" && (!f.encodedByOption || f.conditional));
  if (!counted.length) return "not-stated";
  if (counted.some(f => f.fit === "outside")) return "outside";
  return counted.every(f => f.fit === "inside") && !findings.some(unrecordedButStated) ? "inside" : "unknown";
}

/** The criteria whose measured value lies outside every band the patient states, in criterion order. */
const conflictsOf = (findings: readonly EnvelopeFinding[]): EnvelopeCriterion[] =>
  ENVELOPE_CRITERIA.filter(c => findings.some(f => f.criterion === c && f.conflict));

/**
 * Treatment a protocol barred before enrolment, which `EnrolmentEnvelopeSchema` has no field for: a stated history atom
 * whose value is among `outside` puts a patient outside the cohort and every sub-cohort inside it through single
 * parents. Any other value, or none, decides nothing: a bar on several treatments is not met by denying one of them.
 */
export type PriorTherapyExclusion = {
  cohortId: string;
  nctId: string;
  /** The atom (`AtomicValues`) the history is stated on. */
  atom: string;
  /** The stated values the bar excludes. */
  outside: readonly string[];
  /** The bar in words, for printing. */
  bound: string;
  sources: readonly { readonly label: string; readonly url: string; readonly text: string; readonly checkedOn: string }[];
};

export const PRIOR_THERAPY_EXCLUSIONS: readonly PriorTherapyExclusion[] = [...priorTherapyExclusionsWave23];

/** A prior-therapy bar the patient's stated history meets. */
export type HistoryFinding = { atom: string; value: string; fit: "outside"; bound: string; from: string };

/** The cohort and its ancestors through single parents, nearest first: a sub-cohort lies inside its parent's protocol. */
function singleParentChain(g: Pick<EnvelopeGraph, "cohorts">, cohortId: string): string[] {
  const out: string[] = [];
  for (let id: string | undefined = cohortId; id && !out.includes(id);) {
    out.push(id);
    const parents = cohortParents(g.cohorts.get(id));
    id = parents.length === 1 ? parents[0] : undefined;
  }
  return out;
}

/** The prior-therapy bars of a cohort's chain that the stated history meets. */
function historyFindings(g: Pick<EnvelopeGraph, "cohorts">, cohortId: string, atoms?: AtomicValues): HistoryFinding[] {
  if (!atoms) return [];
  const chain = singleParentChain(g, cohortId);
  return PRIOR_THERAPY_EXCLUSIONS.flatMap(x => {
    const v = atoms[x.atom];
    return chain.includes(x.cohortId) && typeof v === "string" && x.outside.includes(v)
      ? [{ atom: x.atom, value: v, fit: "outside" as const, bound: x.bound, from: x.cohortId }] : [];
  });
}

/** A cohort's verdict with its met prior-therapy bars: any bar met puts the patient outside. */
const withHistory = (fit: EnvelopeFit, history: readonly HistoryFinding[] | undefined): EnvelopeFit => (history?.length ? "outside" : fit);

export type CohortEnrolment = {
  cohort: string;
  /** The nearest cohort whose envelope was read: the cohort itself, or the single-parent ancestor it inherits from. */
  from?: string;
  inherited: boolean;
  /** Every cohort whose envelope contributed a field, nearest first (`resolveCohortEnvelope`). */
  chain?: string[];
  /** Why no envelope was read, when none was. */
  missing?: "unknown-cohort" | "none" | "ambiguous" | "cycle";
  fit: EnvelopeFit;
  findings: EnvelopeFinding[];
  /** Criteria whose measured value lies outside every band the patient states: reconcile the facts. Absent when none. */
  conflicts?: EnvelopeCriterion[];
  /** The protocol's other organ criteria, in its words, for printing. */
  organNotes?: string;
  /** Prior-therapy bars the stated history meets (`PRIOR_THERAPY_EXCLUSIONS`). Absent when none. */
  history?: HistoryFinding[];
};

/** One finding per criterion for a cohort's envelope against a patient's situation and measured atoms. */
export function evaluateEnrolmentEnvelope(g: Pick<EnvelopeGraph, "cohorts">, cohortId: string, patient: Patient, atoms?: AtomicValues): CohortEnrolment {
  const r = resolveCohortEnvelope(g, cohortId);
  const findings = CRITERIA.map(spec => findingFor(spec, r.envelope, patient, atoms));
  const history = historyFindings(g, cohortId, atoms);
  const fit = withHistory(envelopeVerdict(findings), history);
  const conflicts = conflictsOf(findings);
  const flagged = { ...(conflicts.length ? { conflicts } : {}), ...(history.length ? { history } : {}) };
  if (r.envelope === undefined) return { cohort: cohortId, inherited: false, missing: r.reason, fit, findings, ...flagged };
  return {
    cohort: cohortId, from: r.from, inherited: r.inherited, chain: r.chain, ...(r.envelope.organNotes ? { organNotes: r.envelope.organNotes } : {}),
    fit, findings, ...flagged,
  };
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

/** An option's `argumentsFor` claims and every claim they rest on (`premises`), transitively, each once. */
function claimsWithPremises(g: EnvelopeGraph, option: Pick<DecisionOption, "argumentsFor">): string[] {
  const out: string[] = [];
  const visit = (id: string) => {
    if (out.includes(id)) return;
    out.push(id);
    for (const p of g.claims.get(id)?.premises ?? []) visit(p);
  };
  for (const a of option.argumentsFor) visit(a.claim);
  return out;
}

/**
 * The cohorts whose envelopes speak for an option, sorted. For each result supporting its `argumentsFor` claims, or a
 * claim they rest on (a practice claim may cite its trial only through a premise, as the short-course glioblastoma
 * claim cites Perry): the
 * nearest cohort with an envelope, the result's own cohort or an ancestor (`resolveCohortEnvelope` merges in what its
 * ancestors declare), so a sub-cohort with its own envelope is read rather than skipped for its root; where no envelope
 * resolves (none recorded, two parents, a cycle), the result's root cohorts, as `optionRootCohorts` gives them.
 */
export function optionEnvelopeCohorts(g: EnvelopeGraph, option: Pick<DecisionOption, "argumentsFor">): string[] {
  const out = new Set<string>();
  for (const claim of claimsWithPremises(g, option)) {
    for (const line of g.claims.get(claim)?.evidence ?? []) {
      if (line.direction !== "supports" || !line.result) continue;
      const c = resultCohort(g, line.result);
      if (!c) continue;
      const r = resolveCohortEnvelope(g, c);
      if (r.envelope) out.add(r.from);
      else for (const root of envelopeRootCohorts(g, c)) out.add(root);
    }
  }
  return [...out].sort();
}

/** The criteria an option's `appliesTo` already encodes: every branch restricts one of the dimensions it reads. */
export function encodedCriteria(option: Pick<DecisionOption, "appliesTo">): EnvelopeCriterion[] {
  const branches = situationBranches(option.appliesTo);
  return CRITERIA.filter(c => branches.every(b => c.encodedBy.some(d => b[d] !== undefined))).map(c => c.id);
}

export type OptionEnrolment = {
  option: string;
  /**
   * inside: some cohort behind the option has every stated criterion inside, and no fact the patient states goes
   * unrecorded in it. outside: every cohort with a stated
   * criterion has one outside. unknown: neither. not-stated: no cohort behind the option states a criterion.
   */
  fit: EnvelopeFit;
  cohorts: CohortEnrolment[];
  /** Criteria skipped because the option's own `appliesTo` decides them. */
  encoded: EnvelopeCriterion[];
  /**
   * Criteria where a measured value lies outside every band the patient states, in any cohort read: the measurement
   * decided the finding and the stated facts disagree with it. Absent when none.
   */
  conflicts?: EnvelopeCriterion[];
};

export function optionEnrolment(
  g: EnvelopeGraph, option: Pick<DecisionOption, "id" | "appliesTo" | "argumentsFor">, patient: Patient, atoms?: AtomicValues,
): OptionEnrolment {
  const encoded = encodedCriteria(option);
  const cohorts = optionEnvelopeCohorts(g, option).map(id => {
    const c = evaluateEnrolmentEnvelope(g, id, patient, atoms);
    const findings = c.findings.map(f => (encoded.includes(f.criterion) ? { ...f, encodedByOption: true as const } : f));
    return { ...c, findings, fit: withHistory(envelopeVerdict(findings), c.history) };
  });
  const stated = cohorts.filter(c => c.fit !== "not-stated");
  const fit: EnvelopeFit = !stated.length ? "not-stated"
    : stated.some(c => c.fit === "inside") ? "inside"
      : stated.every(c => c.fit === "outside") ? "outside" : "unknown";
  const conflicts = ENVELOPE_CRITERIA.filter(c => cohorts.some(x => x.conflicts?.includes(c)));
  return { option: option.id, fit, cohorts, encoded, ...(conflicts.length ? { conflicts } : {}) };
}

// ---------------------------------------------------------------------------------------------------------------------
// Guards: number grounding and agreement with the cohort's situation
// ---------------------------------------------------------------------------------------------------------------------

export type EnvelopeNumber = { field: string; value: number };

/** Every number an envelope states: its bounds and its enrolled figures. */
export function envelopeNumbers(e: ReadEnvelope): EnvelopeNumber[] {
  const out: EnvelopeNumber[] = [];
  for (const field of ["ecogMax", "ageMin", "ageMax", "renalMinCrCl", "renalMinCrClFemale", "lvefMin"] as const) {
    const v = e[field];
    if (v !== undefined) out.push({ field, value: v });
  }
  for (const field of ["min", "max"] as const) {
    const v = e.ageConditional?.[field];
    if (v !== undefined) out.push({ field: `ageConditional.${field}`, value: v });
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
export function envelopeNumberGrounding(e: ReadEnvelope): EnvelopeNumber[] {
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
export function envelopeSituationDisagreements(e: ReadEnvelope, situation: SituationOrUnion): EnvelopeDisagreement[] {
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

// ---------------------------------------------------------------------------------------------------------------------
// Wave 15 / 16+ envelope attachment (shared by tumour board, candidate discovery, and enrolment-envelope translations)
// ---------------------------------------------------------------------------------------------------------------------

/** Minimal shape of a Wave 15 / 16+ protocol envelope row so `enrolment-envelope.ts` stays decoupled from data facades. */
export type WaveEnvelopeSource = {
  readonly cohortId: string;
  readonly nctId: string;
  readonly ecogMax?: number;
  readonly ageMin?: number;
  readonly ageMax?: number;
  readonly ageConditional?: AgeConditional;
  readonly cns?: CnsEnvelope;
  readonly kpsMin?: number;
  readonly renalMinCrCl?: number;
  readonly renalMinCrClExclusive?: boolean;
  readonly renalMinCrClFemale?: number;
  readonly renalSerumCreatinineAlternative?: string;
  readonly lvefMin?: number;
  readonly lvefMinExclusive?: boolean;
  readonly enrolled: Readonly<Record<string, number | undefined>>;
  readonly sources: readonly {
    readonly label: string;
    readonly url: string;
    readonly text: string;
    readonly checkedOn: string;
    readonly supports: readonly string[];
  }[];
};

/**
 * Convert a Wave 15 / 16+ envelope row to the `ReadEnvelope` shape `enrolment-envelope.ts` reads, forwarding
 * exclusive lower bounds, lower female clearance floors, Karnofsky floor, and serum-creatinine alternatives.
 */
export function waveEnvelopeToReadEnvelope(r: WaveEnvelopeSource): ReadEnvelope {
  const enrolled = Object.keys(r.enrolled).length ? { enrolled: { ...r.enrolled } } : {};
  return {
    ...(r.ecogMax !== undefined ? { ecogMax: r.ecogMax } : {}),
    ...(r.ageMin !== undefined ? { ageMin: r.ageMin } : {}),
    ...(r.ageMax !== undefined ? { ageMax: r.ageMax } : {}),
    ...(r.ageConditional ? { ageConditional: { ...r.ageConditional } } : {}),
    ...(r.cns !== undefined ? { cns: r.cns } : {}),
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

/**
 * Build a cohort-id → ReadEnvelope lookup merging Wave 15 and Wave 16+ envelopes. When Wave 16+ refreshes a registry
 * criterion for a cohort already in Wave 15 without repeating published `enrolled.*` observations, preserve those
 * observations and their citations from Wave 15.
 */
export function buildWaveEnvelopeMap(
  wave15: readonly WaveEnvelopeSource[],
  wave16: readonly WaveEnvelopeSource[],
): Map<string, ReadEnvelope> {
  const out = new Map<string, ReadEnvelope>();
  for (const r of wave15) out.set(r.cohortId, waveEnvelopeToReadEnvelope(r));
  for (const r of wave16) {
    const previous = wave15.find(p => p.cohortId === r.cohortId && p.nctId === r.nctId);
    if (!previous || Object.keys(r.enrolled).length) {
      out.set(r.cohortId, waveEnvelopeToReadEnvelope(r));
    } else {
      const observations = previous.sources.filter(s => s.supports.some(key => key.startsWith("enrolled.")));
      out.set(
        r.cohortId,
        waveEnvelopeToReadEnvelope({ ...r, enrolled: previous.enrolled, sources: [...r.sources, ...observations] }),
      );
    }
  }
  return out;
}

/**
 * Return an `EnvelopeGraph` view over `g` with wave envelopes attached to every cohort that declares none of its own.
 * Preserves any cohort's own envelope and never mutates `g`.
 */
export function attachWaveEnvelopes<G extends EnvelopeGraph>(
  g: G,
  waveEnvelopes: ReadonlyMap<string, ReadEnvelope>,
): EnvelopeGraph {
  const cohorts = new Map(g.cohorts);
  for (const [id, envelope] of waveEnvelopes) {
    const c = cohorts.get(id);
    if (c && !c.envelope) cohorts.set(id, { ...c, envelope });
  }
  return { cohorts, claims: g.claims, results: g.results, ...(g.bindings ? { bindings: g.bindings } : {}) };
}
