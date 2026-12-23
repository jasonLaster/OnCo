import { z } from "zod";
import { CNS_ENVELOPES, QuoteSchema, type EnrolmentEnvelope as CohortEnvelope } from "./argument-schema";
import type { PriorTherapyExclusion } from "./enrolment-envelope";
import { AgeConditionalSchema } from "./age-conditional";
import type { Wave16Envelope } from "@/data/reasoning/enrolment-envelopes-schema";

/**
 * PROTOCOL SPEC (schema v3, workstream 1D): ONE typed, source-quoted record of what a protocol, label, guideline or
 * consensus vote required of a patient, replacing six detached surfaces:
 *
 *   1. `EnrolmentEnvelopeSchema` in argument-schema.ts (`Cohort.envelope`, the cohort-protocol rows);
 *   2. the Wave 15 envelope dataset and 3. the `Wave16EnvelopeSchema` dataset (every wave 23 to 26 file and the pool
 *      closure rows are `Wave16Envelope`s);
 *   4. `PRIOR_THERAPY_EXCLUSIONS` in enrolment-envelope.ts;
 *   5. `Trial.eligibility`, which only two records carry; and
 *   6. the hardcoded study notes of the retired scripts/eval-agent-ablation/protocols.ts, now the pilot's `summary`s.
 *
 * Nothing here evaluates a patient: `enrolment-envelope.ts` still owns that, and still reads the legacy shapes. This
 * module is the target shape plus a pure, lossless adapter from the legacy shapes: `toWaveEnvelope`, `toCohortProtocol`,
 * `toCohortEnvelope` and `priorTherapyExclusionsFromSpecs` rebuild every legacy row from its spec, and the test file
 * proves the round trip on every row of the live data. A field the legacy data does not carry is simply absent, never
 * defaulted.
 *
 * Conventions kept from the envelopes:
 *  - Bounds are inclusive unless an `exclusive` flag says the floor itself is out (`CrCl > 60`, `LVEF <= 45` excluded).
 *  - Check numeric fields against quotations separately (`protocolSpecNumberGrounding`). A default is not a quotation.
 *  - `unverified` says where a limit must exist but could not be read. It is never a place to park a guess.
 *  - `ProtocolSource.supports` names the legacy field a quotation carries (`ageMin`, `enrolled.cnsPercent`, `notes.cns`).
 *    `LEGACY_FIELD_TO_SPEC_PATH` maps each of them to its place in the spec.
 */

const label = z.string().min(1);
const percent = z.number().min(0).max(100);

// ---------------------------------------------------------------------------------------------------------------------
// Normative provenance
// ---------------------------------------------------------------------------------------------------------------------

/**
 * What kind of document speaks. Separates a trial's entry criteria from a label, a guideline and a vote.
 * `observational-cohort` is an addition to the five kinds the blueprint named: one of the ten pilot studies (a
 * retrospective matched cohort) has no protocol, guideline or vote behind it, and filing it under any of the five would
 * misstate its authority.
 */
export const AUTHORITY_KINDS = [
  "randomized-protocol", "single-arm-protocol", "regulatory-label", "guideline", "consensus-vote", "observational-cohort",
] as const;
export type AuthorityKind = (typeof AUTHORITY_KINDS)[number];

/**
 * What a criterion obliges. A trial's entry bar says whom the evidence is about, not whom treatment is barred to; a
 * safety contraindication is a different thing and must never be read from a trial's absence.
 */
export const GATE_STRENGTHS = [
  "trial-eligibility", "label-indication", "safety-contraindication", "consensus-recommendation",
  // The condition on which the authors of an observational report rested their conclusion. It binds nobody.
  "conclusion-condition",
] as const;
export type GateStrength = (typeof GATE_STRENGTHS)[number];

/**
 * `consensus` is an addition to the blueprint's `unanimous`, `majority` and `no-consensus`: the OPBC panel pre-defined
 * consensus as agreement above 75% and a simple majority as 51 to 75%, and called several results "consensus" without
 * calling them unanimous. Filing those under `unanimous` would invent a vote the paper does not report.
 */
export const CONSENSUS_LEVELS = ["unanimous", "consensus", "majority", "no-consensus"] as const;
export type ConsensusLevel = (typeof CONSENSUS_LEVELS)[number];

/**
 * Where a spec came from. `authored` is hand-encoded from the sources it quotes (the pilot). `cohort-envelope` is an
 * envelope a reasoning slice declares inline on its own `Cohort` (not through a cohort-protocol row).
 */
export const PROTOCOL_ORIGINS = ["wave15-envelope", "wave16-envelope", "cohort-protocol", "cohort-envelope", "prior-therapy-exclusion", "authored"] as const;
export type ProtocolOrigin = (typeof PROTOCOL_ORIGINS)[number];

/** A share worked out from counts in the quotations, as in the envelope datasets. */
const DerivationSchema = z.strictObject({
  numerator: z.array(z.number()).min(1),
  subtract: z.array(z.number()).min(1).optional(),
  denominator: z.array(z.number()).min(1),
  population: label.optional(),
});

/**
 * A quotation (`QuoteSchema`) plus what the envelope datasets add to it: the fields it carries, the registry list it
 * stands in (an exclusion line read alone looks like a requirement) and a derivation. Every `QuoteSchema` is one.
 */
export const ProtocolSourceSchema = QuoteSchema.extend({
  supports: z.array(label).min(1).optional(),
  section: z.enum(["inclusion", "exclusion"]).optional(),
  derivation: DerivationSchema.optional(),
});
export type ProtocolSource = z.infer<typeof ProtocolSourceSchema>;

export const AmendmentSchema = z.strictObject({
  label,
  /** What the amendment changed, in words. */
  change: label,
  /** Spec paths the amendment affects (`imagingSelection[0].requirement`). */
  affects: z.array(label).min(1).optional(),
});
export type Amendment = z.infer<typeof AmendmentSchema>;

/** One vote or recommendation of a panel, with how united the panel was. */
export const ConsensusStatementSchema = z.strictObject({
  statement: label,
  level: z.enum(CONSENSUS_LEVELS),
});
export type ConsensusStatement = z.infer<typeof ConsensusStatementSchema>;

// ---------------------------------------------------------------------------------------------------------------------
// Time: calendar duration and windows
// ---------------------------------------------------------------------------------------------------------------------

export const TIME_UNITS = ["days", "weeks", "months", "years"] as const;

/**
 * Elapsed calendar time, never converted from cycles or fractions. A radiotherapy course of 15 fractions is not "3
 * weeks" unless the source says so, so brief reconstruction must keep both measures separate.
 */
export const CalendarDurationSchema = z.strictObject({
  value: z.number().positive(),
  unit: z.enum(TIME_UNITS),
  /** Written as "about", "up to" or "median" in the source. */
  approximate: z.boolean().optional(),
});
export type CalendarDuration = z.infer<typeof CalendarDurationSchema>;

/**
 * When the rule's therapy event must fall, in calendar time from a reference event. Read it as: the therapy's `measures`
 * event (its last dose, or its completion) lies between `min` and `max` `unit`s `direction` the `relativeTo` event.
 *
 *  - A washout of an excluded drug: `{ measures: "last-dose", direction: "before", min: 4, unit: "weeks", relativeTo:
 *    "trial entry" }`, the last dose at least four weeks before entry.
 *  - A required treatment completed in a window: OlympiA's local therapy, `{ measures: "completion", direction:
 *    "before", min: 2, max: 12, unit: "weeks", relativeTo: "trial entry" }`.
 *
 * Without `direction` a bare "2 to 12 weeks" could be read before or after entry, and a washout (time since a barred
 * drug) could be confused with a completion window (time since a required one).
 */
export const TimeWindowSchema = z.strictObject({
  min: z.number().nonnegative().optional(),
  max: z.number().positive().optional(),
  unit: z.enum(TIME_UNITS),
  /** Which event of the rule's therapy is timed: its last dose (a washout) or its completion (a required course). */
  measures: z.enum(["last-dose", "completion"]),
  /** Whether that event lies before or after `relativeTo`. */
  direction: z.enum(["before", "after"]),
  /** The reference event: "trial entry", "registration", "randomisation". */
  relativeTo: label,
}).refine(w => w.min !== undefined || w.max !== undefined, "A window needs a minimum or a maximum.")
  .refine(w => w.min === undefined || w.max === undefined || w.min <= w.max, "A window's minimum is above its maximum.");
export type TimeWindow = z.infer<typeof TimeWindowSchema>;

export const ScheduleSchema = z.strictObject({
  cycles: z.number().int().positive().optional(),
  fractions: z.number().int().positive().optional(),
  calendarDuration: CalendarDurationSchema.optional(),
  description: label.optional(),
}).refine(s => s.cycles !== undefined || s.fractions !== undefined || s.calendarDuration !== undefined || s.description !== undefined,
  "A schedule states cycles, fractions, a calendar duration or a description.");
export type Schedule = z.infer<typeof ScheduleSchema>;

export const ARM_ROLES = ["experimental", "control", "single-arm", "background"] as const;
export const ArmSpecSchema = z.strictObject({
  key: label,
  label,
  role: z.enum(ARM_ROLES),
  /** The regimen in the protocol's words. */
  regimen: label.optional(),
  /** Several schedules where an arm has phases (induction, then maintenance). Each keeps its own calendar duration. */
  schedules: z.array(ScheduleSchema).min(1).optional(),
});
export type ArmSpec = z.infer<typeof ArmSpecSchema>;

// ---------------------------------------------------------------------------------------------------------------------
// Therapy, crossover and response-adapted branches
// ---------------------------------------------------------------------------------------------------------------------

export const THERAPY_PHASES = ["prior", "neoadjuvant", "concurrent", "adjuvant", "subsequent"] as const;
export const THERAPY_RULE_KINDS = ["required", "permitted", "excluded"] as const;

/**
 * One rule about a treatment: required, permitted or excluded, before entry (`prior`, `neoadjuvant`), alongside the
 * protocol therapy (`concurrent`, `adjuvant`) or after it (`subsequent`). Absorbs `PRIOR_THERAPY_EXCLUSIONS`, whose
 * `atom`, excluded values and bound ride along in `historyAtom` so that the legacy row can be rebuilt exactly.
 */
export const TherapyRuleSchema = z.strictObject({
  agentOrClass: label,
  phase: z.enum(THERAPY_PHASES),
  rule: z.enum(THERAPY_RULE_KINDS),
  /** When the therapy's last dose or completion must fall (see `TimeWindowSchema`). Formerly `washoutWindow`. */
  timeWindow: TimeWindowSchema.optional(),
  note: label.optional(),
  historyAtom: z.strictObject({ atom: label, outside: z.array(label).min(1), bound: label, sourceIndex: z.number().int().nonnegative().optional() }).optional(),
  sources: z.array(ProtocolSourceSchema).min(1).optional(),
});
export type TherapyRule = z.infer<typeof TherapyRuleSchema>;

export const CrossoverSchema = z.strictObject({
  allowed: z.boolean(),
  /** The share of the control arm that in fact crossed over, where the report gives it. */
  actualControlRatePercent: percent.optional(),
  trigger: label.optional(),
}).refine(c => c.allowed || c.actualControlRatePercent === undefined || c.actualControlRatePercent === 0,
  "A protocol without crossover cannot report a crossover rate.");
export type Crossover = z.infer<typeof CrossoverSchema>;

/** A treatment path that depends on how the disease responded (NADINA, a PET-adapted lymphoma regimen). */
export const ResponseAdaptedBranchSchema = z.strictObject({
  trigger: label,
  branch: label,
  note: label.optional(),
});
export type ResponseAdaptedBranch = z.infer<typeof ResponseAdaptedBranchSchema>;

// ---------------------------------------------------------------------------------------------------------------------
// Disease, imaging and biomarker gates
// ---------------------------------------------------------------------------------------------------------------------

export const DiseaseGatesSchema = z.strictObject({
  stageAtEntry: z.strictObject({
    basis: z.enum(["clinical", "pathologic", "clinical-or-pathologic"]),
    stages: z.array(label).min(1),
    text: label.optional(),
  }).optional(),
  operability: z.strictObject({
    requirement: z.enum(["operable", "unresectable", "operable-or-unresectable"]),
    text: label.optional(),
  }).optional(),
  /** What had to remain after treatment, and which findings count or do not. */
  residualDiseaseRule: z.strictObject({
    requirement: z.enum(["required", "excluded", "not-required"]),
    after: label.optional(),
    minInvasiveSizeCm: z.number().positive().optional(),
    minCellularityPercent: percent.optional(),
    /** The cellularity floor itself is out (`over 20%`). */
    cellularityExclusive: z.boolean().optional(),
    /** The smallest nodal deposit that counts when the breast holds none. */
    minNodalDepositMm: z.number().positive().optional(),
    allowedFindings: z.array(label).min(1).optional(),
    excludedFindings: z.array(label).min(1).optional(),
    text: label.optional(),
  }).optional(),
  vascularInvasion: z.strictObject({
    rule: z.enum(THERAPY_RULE_KINDS),
    /** A grade or class (`VP4`). */
    grade: label.optional(),
    text: label.optional(),
  }).optional(),
  imagingSelection: z.array(z.strictObject({
    modality: label,
    requirement: z.enum(["required", "optional", "not-required"]),
    text: label.optional(),
  })).min(1).optional(),
  histologyRequired: z.strictObject({ histologies: z.array(label).min(1), text: label.optional() }).optional(),
  /** The surgical margin the protocol or guideline set. `no-ink-on-tumour` carries no width. */
  marginRule: z.strictObject({
    rule: z.enum(["no-ink-on-tumour", "minimum-negative-width"]),
    minWidthMm: z.number().positive().optional(),
    appliesTo: label,
    text: label.optional(),
  }).refine(m => (m.rule === "minimum-negative-width") === (m.minWidthMm !== undefined), "A width rule states its width and a no-ink rule does not.").optional(),
  /** Anything else about the disease the protocol set that has no typed field (a margin rule, an implant). */
  otherCriteria: z.array(z.strictObject({ criterion: label, requirement: z.enum(THERAPY_RULE_KINDS), text: label.optional() })).min(1).optional(),
});
export type DiseaseGates = z.infer<typeof DiseaseGatesSchema>;

export const SPECIMENS = ["germline-blood", "tumour-tissue", "blood-ctdna", "plasma-ctdna", "other"] as const;
export const COLLECTION_TIMINGS = ["pretreatment", "at-diagnosis", "post-neoadjuvant", "post-all-local-therapy", "other"] as const;

/**
 * A positivity cut-off. `comparator` and `thresholdPercent` describe a set of values; `classifiesAs` says what a value in
 * that set is called. The direction is explicit because protocols state it both ways: OlympiA counts ER or PR `>= 1%` as
 * positive, while ASPRIA counts `< 10%` and ASCENT-05 `<= 10%` as negative. Without `classifiesAs` an ER of 9% would be
 * positive by one rule and negative by the next with nothing in the record to say which reading is meant.
 */
export const PositivityRuleSchema = z.strictObject({
  text: label,
  comparator: z.enum(["<", "<=", ">", ">="]).optional(),
  thresholdPercent: percent.optional(),
  /** What a value meeting `comparator thresholdPercent` is classed as. Required with a comparator. */
  classifiesAs: z.enum(["positive", "negative"]).optional(),
}).refine(r => (r.comparator === undefined) === (r.thresholdPercent === undefined), "A comparator and a threshold come together.")
  .refine(r => (r.comparator === undefined) === (r.classifiesAs === undefined), "A numeric cut-off says whether meeting it is positive or negative.");
export type PositivityRule = z.infer<typeof PositivityRuleSchema>;

/**
 * Classify a percentage by a positivity rule: "positive" or "negative", or undefined when the rule has no numeric
 * cut-off. A value that does not meet the stated cut-off gets the opposite class.
 */
export function classifyByPositivityRule(rule: PositivityRule, valuePercent: number): "positive" | "negative" | undefined {
  const { comparator, thresholdPercent: t, classifiesAs } = rule;
  if (comparator === undefined || t === undefined || classifiesAs === undefined) return undefined;
  const meets = comparator === "<" ? valuePercent < t : comparator === "<=" ? valuePercent <= t
    : comparator === ">" ? valuePercent > t : valuePercent >= t;
  return meets ? classifiesAs : classifiesAs === "positive" ? "negative" : "positive";
}

/** A marker gate: what is tested, in what, when, by which assay, and by what cut-off a result counts as positive. */
export const BiomarkerGateSchema = z.strictObject({
  marker: label,
  requirement: z.enum(["required-positive", "required-negative", "testing-required", "excluded", "permitted"]),
  specimen: z.enum(SPECIMENS).optional(),
  collectionTiming: z.enum(COLLECTION_TIMINGS).optional(),
  assay: label.optional(),
  positivityRule: PositivityRuleSchema.optional(),
  /** Whether the protocol required a confirmed (central or repeat) result rather than the local report. */
  requiredConfirmed: z.boolean().optional(),
});
export type BiomarkerGate = z.infer<typeof BiomarkerGateSchema>;

// ---------------------------------------------------------------------------------------------------------------------
// Fitness and organ bounds (EnrolmentEnvelopeSchema + Wave16EnvelopeSchema + hepatic and pulmonary)
// ---------------------------------------------------------------------------------------------------------------------

export const FitnessSchema = z.strictObject({
  ecogMax: z.number().int().min(0).max(4).optional(),
  /** A Karnofsky floor, never converted into an ECOG score. */
  kpsMin: z.number().int().min(0).max(100).optional(),
  ageMin: z.number().nonnegative().optional(),
  ageMax: z.number().positive().optional(),
  ageConditional: AgeConditionalSchema.optional(),
});

export const CnsBoundSchema = z.strictObject({
  policy: z.enum(CNS_ENVELOPES).optional(),
  /** Whether leptomeningeal disease was admitted, when the protocol says so apart from brain metastases. */
  leptomeningeal: z.enum(["excluded", "allowed"]).optional(),
});

export const RenalBoundSchema = z.strictObject({
  minCrCl: z.number().positive().optional(),
  /** The floor itself is out: `CrCl > 60 mL/min`. */
  exclusive: z.boolean().optional(),
  /** A lower floor for women. */
  female: z.number().positive().optional(),
  /** Another route in, in the protocol's words (a serum creatinine limit). */
  serumCrAlt: label.optional(),
});

export const CardiacBoundSchema = z.strictObject({
  lvefMin: percent.optional(),
  /** The ejection-fraction floor itself is out. */
  lvefExclusive: z.boolean().optional(),
  qtcFMaxMs: z.strictObject({ male: z.number().positive(), female: z.number().positive(), exclusive: z.boolean() }).optional(),
});

export const HepaticBoundSchema = z.strictObject({
  /** The worst Child-Pugh class admitted. */
  childPugh: z.enum(["A", "B", "C"]).optional(),
  note: label.optional(),
});

export const PulmonaryBoundSchema = z.strictObject({
  /** Prior interstitial lung disease or pneumonitis: barred, barred only when active, or admitted. */
  priorIldPneumonitis: z.enum(["excluded", "excluded-if-active", "permitted"]).optional(),
  radiationFibrosisAllowed: z.boolean().optional(),
  note: label.optional(),
});

const EnrolledSchema = z.strictObject({
  ecog2Percent: percent.optional(),
  age75PlusPercent: percent.optional(),
  medianAge: z.number().positive().optional(),
  cnsPercent: percent.optional(),
});

// ---------------------------------------------------------------------------------------------------------------------
// The spec
// ---------------------------------------------------------------------------------------------------------------------

export const ProtocolSpecBaseSchema = z.strictObject({
  specId: label,
  origin: z.enum(PROTOCOL_ORIGINS),
  /** Reasoning cohorts the protocol governs. Absent for a study encoded before it has a cohort. */
  cohortIds: z.array(label).min(1).optional(),
  /** Corpus trial id. */
  trialId: label.optional(),
  nctId: z.string().regex(/^NCT\d{8}$/).optional(),
  pmid: z.string().regex(/^\d{1,9}$/).optional(),
  studyLabel: label.optional(),
  /** Legacy prose for snapshot parity. Use structured fields and caveats for interpretation. */
  summary: label.optional(),
  /**
   * Another spec that readers apply in place of this one for the same cohort. Set on a Wave 15 capture whose cohort
   * also has a Wave 16 capture: the tumour board's envelope map (`WAVE15_ENVELOPES` in tumor-board.ts) lets the Wave 16
   * row win, keeping Wave 15's enrolled actuals only when the Wave 16 row has none and the registry ids agree. Both specs
   * stay, so each capture's quotations remain readable.
   */
  supersededBySpecId: label.optional(),

  // Normative provenance.
  /** Left unset where the source row does not say whether the protocol randomised: an adapter never guesses. */
  authorityKind: z.enum(AUTHORITY_KINDS).optional(),
  gateStrength: z.enum(GATE_STRENGTHS),
  /** One level for a panel that voted as one; per-statement levels go in `consensusStatements`. */
  consensusLevel: z.enum(CONSENSUS_LEVELS).optional(),
  consensusStatements: z.array(ConsensusStatementSchema).min(1).optional(),
  amendments: z.array(AmendmentSchema).min(1).optional(),

  // Fitness and organ bounds.
  fitness: FitnessSchema.optional(),
  cns: CnsBoundSchema.optional(),
  renal: RenalBoundSchema.optional(),
  cardiac: CardiacBoundSchema.optional(),
  hepatic: HepaticBoundSchema.optional(),
  pulmonary: PulmonaryBoundSchema.optional(),
  /** Other organ-function criteria in the protocol's words. Printed, never evaluated. */
  organNotes: label.optional(),
  /** Who was in fact enrolled, only where a paper says. */
  enrolled: EnrolledSchema.optional(),

  // Disease, biomarker and therapy gates.
  diseaseGates: DiseaseGatesSchema.optional(),
  biomarkerGates: z.array(BiomarkerGateSchema).min(1).optional(),
  therapyRules: z.array(TherapyRuleSchema).min(1).optional(),
  crossover: CrossoverSchema.optional(),
  arms: z.array(ArmSpecSchema).min(1).optional(),
  responseAdaptedBranches: z.array(ResponseAdaptedBranchSchema).min(1).optional(),

  /** Keyed by legacy field name (`cns`, `renal`, `kpsMin`): context a bound needs and its number cannot carry. */
  notes: z.record(z.string(), label).optional(),
  /** Keyed by legacy field name: where a limit must exist but could not be read. */
  unverified: z.record(z.string(), label).optional(),
  sources: z.array(ProtocolSourceSchema).min(1),
});

/** A flag that a rule belongs to one authority kind and not another. */
function authorityIssues(s: z.infer<typeof ProtocolSpecBaseSchema>): string[] {
  const out: string[] = [];
  const kind = s.authorityKind;
  if (s.origin === "authored" && !kind) out.push("An authored spec names its authority kind.");
  if (s.origin !== "authored" && s.gateStrength !== "trial-eligibility") out.push("Legacy envelopes encode trial eligibility.");
  if (kind === "guideline" && s.gateStrength !== "consensus-recommendation" && s.gateStrength !== "safety-contraindication") {
    out.push("A guideline states a recommendation or safety contraindication.");
  }
  if ((kind === "randomized-protocol" || kind === "single-arm-protocol") && s.gateStrength !== "trial-eligibility") {
    out.push(`A ${kind} speaks as trial eligibility, not ${s.gateStrength}.`);
  }
  if (kind === "regulatory-label" && s.gateStrength !== "label-indication" && s.gateStrength !== "safety-contraindication") {
    out.push("A regulatory label speaks as a label indication or a safety contraindication.");
  }
  if (kind === "consensus-vote" && s.gateStrength !== "consensus-recommendation") out.push("A consensus vote speaks as a consensus recommendation.");
  if (kind === "observational-cohort" && s.gateStrength !== "conclusion-condition") out.push("An observational cohort speaks as the condition on its authors' conclusion.");
  if (s.gateStrength === "conclusion-condition" && kind !== "observational-cohort") out.push("A conclusion condition belongs to an observational cohort.");
  if ((s.consensusLevel || s.consensusStatements) && kind !== "consensus-vote" && kind !== "guideline") {
    out.push("A consensus level belongs to a consensus vote or a guideline.");
  }
  if (kind === "single-arm-protocol" && s.arms?.some(a => a.role === "control")) out.push("A single-arm protocol has no control arm.");
  return out;
}

export const ProtocolSpecSchema = ProtocolSpecBaseSchema.superRefine((s, ctx) => {
  for (const message of authorityIssues(s)) ctx.addIssue({ code: "custom", message });
  const { ageMin, ageMax } = s.fitness ?? {};
  if (ageMin !== undefined && ageMax !== undefined && ageMin > ageMax) ctx.addIssue({ code: "custom", message: "ageMin is above ageMax", path: ["fitness"] });
  const keys = new Set<string>();
  for (const arm of s.arms ?? []) {
    if (keys.has(arm.key)) ctx.addIssue({ code: "custom", message: `Arm key ${arm.key} is repeated.`, path: ["arms"] });
    keys.add(arm.key);
  }
});
export type ProtocolSpec = z.infer<typeof ProtocolSpecSchema>;
export type ProtocolSpecInput = z.input<typeof ProtocolSpecSchema>;

/**
 * A spec that names its authority kind: what every hand-encoded study must do. Adapted envelopes cannot (the legacy
 * row does not say whether the trial randomised), so `ProtocolSpecSchema` leaves it optional.
 */
export const AuthoredProtocolSpecSchema = ProtocolSpecSchema.safeExtend({ origin: z.literal("authored"), authorityKind: z.enum(AUTHORITY_KINDS) });

// ---------------------------------------------------------------------------------------------------------------------
// Legacy shapes and the field map
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Where each legacy field lives in the spec. `ProtocolSource.supports`, `notes` and `unverified` keep the legacy names,
 * so this is how a quotation is traced to the spec field it supports.
 */
export const LEGACY_FIELD_TO_SPEC_PATH: Readonly<Record<string, string>> = {
  ecogMax: "fitness.ecogMax", kpsMin: "fitness.kpsMin", ageMin: "fitness.ageMin", ageMax: "fitness.ageMax", ageConditional: "fitness.ageConditional",
  cns: "cns.policy", leptomeningeal: "cns.leptomeningeal",
  renalMinCrCl: "renal.minCrCl", renalMinCrClExclusive: "renal.exclusive", renalMinCrClFemale: "renal.female",
  renalSerumCreatinineAlternative: "renal.serumCrAlt",
  lvefMin: "cardiac.lvefMin", lvefMinExclusive: "cardiac.lvefExclusive", qtcFMaxMs: "cardiac.qtcFMaxMs",
  organNotes: "organNotes", enrolled: "enrolled", renal: "renal", hepatic: "hepatic",
};

/** The spec path of a legacy `supports` entry: `enrolled.cnsPercent` stays itself; `notes.cns` and `unverified.cns` too. */
export function specPathOfLegacyField(field: string): string | undefined {
  const [head, ...rest] = field.split(".");
  if (head === "notes" || head === "unverified") return field;
  const mapped = LEGACY_FIELD_TO_SPEC_PATH[head];
  return mapped === undefined ? undefined : [mapped, ...rest].join(".");
}

type EnvelopeSource = Wave16Envelope["sources"][number];
type EnvelopeSourceLike = Pick<EnvelopeSource, "label" | "url" | "text" | "checkedOn"> & Partial<Pick<EnvelopeSource, "supports" | "section" | "derivation">>;

/** Every field any legacy envelope shape carries, so one adapter reads all three. */
export type LegacyEnvelopeFields = Partial<Pick<Wave16Envelope,
  "ecogMax" | "kpsMin" | "ageMin" | "ageMax" | "ageConditional" | "cns" | "renalMinCrCl" | "renalMinCrClExclusive" | "renalMinCrClFemale" |
  "renalSerumCreatinineAlternative" | "lvefMin" | "lvefMinExclusive" | "qtcFMaxMs" | "enrolled" | "notes" | "unverified"
>> & Partial<Pick<CohortEnvelope, "leptomeningeal" | "organNotes">> & { sources: readonly EnvelopeSourceLike[] };

/** A `Protocol` row of `enrolment-envelopes-flagship-2026-12.ts` and `enrolment-envelopes-pool-closure-2026-12.ts`. */
export type CohortProtocolRow = { trial: string; cohorts: readonly string[]; envelope: CohortEnvelope };

// ---------------------------------------------------------------------------------------------------------------------
// Adapters (pure)
// ---------------------------------------------------------------------------------------------------------------------

function compact<T extends Record<string, unknown>>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
}
/** An object of its defined fields, or undefined when it has none, so an absent block stays absent. */
function block<T extends Record<string, unknown>>(o: T): Partial<T> | undefined {
  const c = compact(o);
  return Object.keys(c).length ? c : undefined;
}
const sourceOf = (s: EnvelopeSourceLike): ProtocolSource => compact({
  label: s.label, url: s.url, text: s.text, checkedOn: s.checkedOn, supports: s.supports ? [...s.supports] : undefined, section: s.section,
  derivation: s.derivation,
}) as ProtocolSource;

/** The fields of a legacy envelope, placed in the spec's blocks. Absent legacy fields stay absent. */
function fieldsOf(e: LegacyEnvelopeFields) {
  return compact({
    fitness: block({
      ecogMax: e.ecogMax, kpsMin: e.kpsMin, ageMin: e.ageMin, ageMax: e.ageMax,
      ageConditional: e.ageConditional ? { ...e.ageConditional } : undefined,
    }),
    cns: block({ policy: e.cns, leptomeningeal: e.leptomeningeal }),
    renal: block({ minCrCl: e.renalMinCrCl, exclusive: e.renalMinCrClExclusive, female: e.renalMinCrClFemale, serumCrAlt: e.renalSerumCreatinineAlternative }),
    cardiac: block({ lvefMin: e.lvefMin, lvefExclusive: e.lvefMinExclusive, qtcFMaxMs: e.qtcFMaxMs }),
    organNotes: e.organNotes,
    enrolled: e.enrolled ? { ...e.enrolled } : undefined,
    notes: e.notes ? { ...e.notes } : undefined,
    unverified: e.unverified ? { ...e.unverified } : undefined,
    sources: e.sources.map(sourceOf),
  });
}

/** A Wave 15 or Wave 16 envelope row, as the spec for its cohort. An entry bar is trial eligibility by definition. */
export function waveEnvelopeToSpec(row: Wave16Envelope, origin: "wave15-envelope" | "wave16-envelope"): ProtocolSpec {
  return ProtocolSpecSchema.parse({
    specId: `${origin === "wave15-envelope" ? "wave15" : "wave16"}:${row.cohortId}`,
    origin, cohortIds: [row.cohortId], nctId: row.nctId, gateStrength: "trial-eligibility", ...fieldsOf(row),
  });
}

/** A cohort-protocol row (`{ trial, cohorts, envelope }`): one envelope that covers every cohort listed. */
export function cohortProtocolToSpec(row: CohortProtocolRow): ProtocolSpec {
  return ProtocolSpecSchema.parse({
    specId: `cohort-protocol:${row.trial}:${row.cohorts.join("+")}`,
    origin: "cohort-protocol", cohortIds: [...row.cohorts], trialId: row.trial, gateStrength: "trial-eligibility", ...fieldsOf(row.envelope),
  });
}

/** A reasoning cohort that declares its own envelope inline (`Cohort.envelope` in a slice). */
export type CohortEnvelopeRow = { id: string; trial?: string; envelope?: CohortEnvelope };

/** An envelope a slice declares inline on one cohort, as the spec for that cohort. */
export function cohortEnvelopeToSpec(row: CohortEnvelopeRow & { envelope: CohortEnvelope }): ProtocolSpec {
  return ProtocolSpecSchema.parse({
    specId: `cohort-envelope:${row.id}`, origin: "cohort-envelope", cohortIds: [row.id], trialId: row.trial,
    gateStrength: "trial-eligibility", ...fieldsOf(row.envelope),
  });
}

/**
 * A prior-therapy bar as a therapy rule. `agentOrClass` is the bar's own words without the leading "no": the legacy row
 * has no separate agent field, and a name made up here would be a claim the source does not make.
 */
export function priorTherapyExclusionToRule(x: PriorTherapyExclusion, sourceIndex?: number): TherapyRule {
  return TherapyRuleSchema.parse({
    agentOrClass: x.bound.replace(/^no\s+/i, ""), phase: "prior", rule: "excluded",
    historyAtom: { atom: x.atom, outside: [...x.outside], bound: x.bound, sourceIndex },
    sources: x.sources.map(sourceOf),
  });
}

export type ProtocolSpecInputs = {
  wave15: readonly Wave16Envelope[];
  wave16: readonly Wave16Envelope[];
  cohortProtocols: readonly CohortProtocolRow[];
  priorTherapyExclusions: readonly PriorTherapyExclusion[];
  /**
   * The reasoning graph's cohorts. Each that carries an envelope not supplied by a `cohortProtocols` row (which
   * `protocolCohorts` in src/data/reasoning copies onto the cohort) becomes a `cohort-envelope` spec.
   */
  cohorts?: Iterable<CohortEnvelopeRow>;
};

export type ProtocolSpecBuild = {
  specs: ProtocolSpec[];
  counts: {
    wave15: number; wave16: number; cohortProtocolRows: number; cohortProtocolCohorts: number; cohortEnvelopes: number;
    /** Wave 15 specs marked `supersededBySpecId` because their cohort has a Wave 16 capture. */
    wave15Superseded: number;
    priorTherapyExclusions: number; priorTherapyAttached: number; priorTherapyStandalone: number; specs: number;
  };
  /** Where each prior-therapy exclusion went: the spec it was attached to, or `standalone`. */
  exclusionPlacement: { cohortId: string; atom: string; specId: string; standalone: boolean }[];
};

/**
 * Every legacy row as a validated spec, one spec per envelope row (a cohort with both a Wave 15 and a Wave 16 row keeps
 * both: each is a distinct captured record and the adapter does not choose between them). A prior-therapy exclusion is
 * attached only on an exact cohort and registry match, preferring Wave 16. A cohort protocol lacks a registry
 * id and may cover other cohorts. Keep the rule standalone in that case so it cannot apply to a sibling cohort.
 *
 * Precedence follows the tumour board: a Wave 15 spec whose cohort also has a Wave 16 row names that spec in
 * `supersededBySpecId`.
 */
export function buildProtocolSpecs(input: ProtocolSpecInputs): ProtocolSpecBuild {
  const wave16ByCohort = new Map(input.wave16.map(r => [r.cohortId, `wave16:${r.cohortId}`]));
  const fromRows = new Set(input.cohortProtocols.flatMap(r => r.cohorts));
  const inline = [...input.cohorts ?? []].filter((c): c is CohortEnvelopeRow & { envelope: CohortEnvelope } =>
    !!c.envelope && !fromRows.has(c.id));
  const specs: ProtocolSpec[] = [
    ...input.wave15.map(r => {
      const spec = waveEnvelopeToSpec(r, "wave15-envelope");
      const later = wave16ByCohort.get(r.cohortId);
      return later ? { ...spec, supersededBySpecId: later } : spec;
    }),
    ...input.wave16.map(r => waveEnvelopeToSpec(r, "wave16-envelope")),
    ...input.cohortProtocols.map(cohortProtocolToSpec),
    ...inline.map(cohortEnvelopeToSpec),
  ];
  const exclusionPlacement: ProtocolSpecBuild["exclusionPlacement"] = [];
  // Wave 16 follows Wave 15 in specs, so a repeated pair uses the later capture.
  const hosts = new Map<string, ProtocolSpec>();
  for (const spec of specs) {
    if (spec.nctId && spec.cohortIds?.length === 1) hosts.set(`${spec.nctId}:${spec.cohortIds[0]}`, spec);
  }
  for (const [index, x] of input.priorTherapyExclusions.entries()) {
    const rule = priorTherapyExclusionToRule(x, index);
    const host = hosts.get(`${x.nctId}:${x.cohortId}`);
    if (host) {
      host.therapyRules = [...(host.therapyRules ?? []), rule];
      exclusionPlacement.push({ cohortId: x.cohortId, atom: x.atom, specId: host.specId, standalone: false });
    } else {
      const spec = ProtocolSpecSchema.parse({
        specId: `prior-therapy:${x.cohortId}:${x.nctId}:${x.atom}:${index}`, origin: "prior-therapy-exclusion", cohortIds: [x.cohortId], nctId: x.nctId,
        gateStrength: "trial-eligibility", therapyRules: [rule], sources: rule.sources,
      });
      specs.push(spec);
      exclusionPlacement.push({ cohortId: x.cohortId, atom: x.atom, specId: spec.specId, standalone: true });
    }
  }
  const validated = specs.map(s => ProtocolSpecSchema.parse(s));
  const ids = new Set(validated.map(s => s.specId));
  if (ids.size !== validated.length) throw new Error("Spec ids are not unique.");
  const standalone = exclusionPlacement.filter(p => p.standalone).length;
  return {
    specs: validated,
    exclusionPlacement,
    counts: {
      wave15: input.wave15.length, wave16: input.wave16.length, cohortProtocolRows: input.cohortProtocols.length,
      cohortProtocolCohorts: input.cohortProtocols.reduce((n, r) => n + r.cohorts.length, 0), cohortEnvelopes: inline.length,
      wave15Superseded: validated.filter(s => s.supersededBySpecId).length,
      priorTherapyExclusions: input.priorTherapyExclusions.length,
      priorTherapyAttached: exclusionPlacement.length - standalone, priorTherapyStandalone: standalone, specs: validated.length,
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// Inverse adapters: prove the conversion lost nothing
// ---------------------------------------------------------------------------------------------------------------------

function legacySource(s: ProtocolSource): EnvelopeSource {
  return compact({ ...s, supports: s.supports ? [...s.supports] : undefined }) as EnvelopeSource;
}

/** The legacy envelope fields a spec holds. */
function legacyFieldsOf(s: ProtocolSpec) {
  return compact({
    ecogMax: s.fitness?.ecogMax, kpsMin: s.fitness?.kpsMin, ageMin: s.fitness?.ageMin, ageMax: s.fitness?.ageMax,
    ageConditional: s.fitness?.ageConditional ? { ...s.fitness.ageConditional } : undefined,
    cns: s.cns?.policy, leptomeningeal: s.cns?.leptomeningeal,
    renalMinCrCl: s.renal?.minCrCl, renalMinCrClExclusive: s.renal?.exclusive, renalMinCrClFemale: s.renal?.female,
    renalSerumCreatinineAlternative: s.renal?.serumCrAlt,
    lvefMin: s.cardiac?.lvefMin, lvefMinExclusive: s.cardiac?.lvefExclusive, qtcFMaxMs: s.cardiac?.qtcFMaxMs,
    organNotes: s.organNotes,
    enrolled: s.enrolled ? { ...s.enrolled } : undefined,
    notes: s.notes ? { ...s.notes } : undefined,
    unverified: s.unverified ? { ...s.unverified } : undefined,
  });
}

/** The Wave 15 or Wave 16 envelope row a spec was made from. */
export function toWaveEnvelope(s: ProtocolSpec): Wave16Envelope {
  if (s.origin !== "wave15-envelope" && s.origin !== "wave16-envelope") throw new Error(`${s.specId} is not a wave envelope.`);
  if (s.cohortIds?.length !== 1 || !s.nctId) throw new Error(`${s.specId} lacks its cohort or registry id.`);
  return { cohortId: s.cohortIds[0], nctId: s.nctId, ...legacyFieldsOf(s), sources: s.sources.map(legacySource) } as Wave16Envelope;
}

/** The cohort-protocol row a spec was made from. */
export function toCohortProtocol(s: ProtocolSpec): CohortProtocolRow {
  if (s.origin !== "cohort-protocol" || !s.trialId || !s.cohortIds) throw new Error(`${s.specId} is not a cohort protocol.`);
  return { trial: s.trialId, cohorts: [...s.cohortIds], envelope: { ...legacyFieldsOf(s), sources: s.sources.map(legacySource) } as CohortEnvelope };
}

/** The inline cohort envelope a `cohort-envelope` spec was made from. */
export function toCohortEnvelope(s: ProtocolSpec): CohortEnvelopeRow & { envelope: CohortEnvelope } {
  if (s.origin !== "cohort-envelope" || s.cohortIds?.length !== 1) throw new Error(`${s.specId} is not an inline cohort envelope.`);
  return {
    id: s.cohortIds[0], ...(s.trialId && { trial: s.trialId }),
    envelope: { ...legacyFieldsOf(s), sources: s.sources.map(legacySource) } as CohortEnvelope,
  };
}

/** Rebuild in input order, even when the rules were attached to specs in a different order. */
export function priorTherapyExclusionsFromSpecs(specs: readonly ProtocolSpec[]): PriorTherapyExclusion[] {
  const rows: { index: number; row: PriorTherapyExclusion }[] = [];
  for (const s of specs) {
    for (const r of s.therapyRules ?? []) {
      if (!r.historyAtom) continue;
      if (s.cohortIds?.length !== 1 || !s.nctId || !r.sources || r.phase !== "prior" || r.rule !== "excluded") {
        throw new Error(`${s.specId} cannot identify a prior-therapy exclusion.`);
      }
      const { atom, outside, bound, sourceIndex } = r.historyAtom;
      rows.push({ index: sourceIndex ?? rows.length, row: {
        cohortId: s.cohortIds[0], nctId: s.nctId, atom, outside: [...outside], bound, sources: r.sources.map(legacySource),
      } });
    }
  }
  return rows.sort((a, b) => a.index - b.index).map(x => x.row);
}

// ---------------------------------------------------------------------------------------------------------------------
// Number grounding, paths and the judgment snapshot's study notes
// ---------------------------------------------------------------------------------------------------------------------

const NUMBER_WORDS: Readonly<Record<string, number>> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
};

/**
 * The figures written in a quotation: everything `quoteNumbers` in enrolment-envelope.ts reads (NFKC, a middle dot or
 * decimal comma as a point, grouped thousands joined), a mixed fraction as one figure, and number words up to twelve. A
 * mixed fraction contributes only its value, not its component digits.
 */
export function quoteFigures(text: string): number[] {
  const t = text.normalize("NFKC").replace(/·/g, ".").replace(/(\d),(\d{3})(?!\d)/g, "$1$2").replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2");
  // A mixed fraction ("1-1/2 weeks") is one figure, 1.5, not 1, 1 and 2.
  const mixed = [...t.matchAll(/(\d+)-(\d+)\/(\d+)/g)].map(m => Number(m[1]) + Number(m[2]) / Number(m[3]));
  const plain = t.replace(/\d+-\d+\/\d+/g, " ");
  const digits = [...mixed, ...[...plain.matchAll(/\d+(?:\.\d+)?/g)].map(m => Number(m[0]))];
  const words = [...plain.toLowerCase().matchAll(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/g)].map(m => NUMBER_WORDS[m[1]]);
  return [...digits, ...words];
}

export type SpecNumber = { field: string; value: number };

/** Every figure a spec states. Legacy envelope fields keep their legacy names, so they compare with `envelopeNumbers`. */
export function protocolSpecNumbers(s: ProtocolSpec): SpecNumber[] {
  const out: SpecNumber[] = [];
  const add = (field: string, value: number | undefined) => { if (value !== undefined) out.push({ field, value }); };
  add("ecogMax", s.fitness?.ecogMax); add("ageMin", s.fitness?.ageMin); add("ageMax", s.fitness?.ageMax);
  add("ageConditional.min", s.fitness?.ageConditional?.min); add("ageConditional.max", s.fitness?.ageConditional?.max);
  add("renalMinCrCl", s.renal?.minCrCl); add("renalMinCrClFemale", s.renal?.female); add("lvefMin", s.cardiac?.lvefMin);
  for (const [k, v] of Object.entries(s.enrolled ?? {})) if (typeof v === "number") add(`enrolled.${k}`, v);
  add("kpsMin", s.fitness?.kpsMin);
  add("qtcFMaxMs.male", s.cardiac?.qtcFMaxMs?.male); add("qtcFMaxMs.female", s.cardiac?.qtcFMaxMs?.female);
  const r = s.diseaseGates?.residualDiseaseRule;
  add("diseaseGates.residualDiseaseRule.minInvasiveSizeCm", r?.minInvasiveSizeCm);
  add("diseaseGates.residualDiseaseRule.minCellularityPercent", r?.minCellularityPercent);
  add("diseaseGates.residualDiseaseRule.minNodalDepositMm", r?.minNodalDepositMm);
  add("diseaseGates.marginRule.minWidthMm", s.diseaseGates?.marginRule?.minWidthMm);
  s.therapyRules?.forEach((t, i) => {
    add(`therapyRules[${i}].timeWindow.min`, t.timeWindow?.min); add(`therapyRules[${i}].timeWindow.max`, t.timeWindow?.max);
  });
  s.biomarkerGates?.forEach((b, i) => add(`biomarkerGates[${i}].positivityRule.thresholdPercent`, b.positivityRule?.thresholdPercent));
  add("crossover.actualControlRatePercent", s.crossover?.actualControlRatePercent);
  s.arms?.forEach((a, i) => a.schedules?.forEach((sc, j) => {
    add(`arms[${i}].schedules[${j}].cycles`, sc.cycles); add(`arms[${i}].schedules[${j}].fractions`, sc.fractions);
    add(`arms[${i}].schedules[${j}].calendarDuration`, sc.calendarDuration?.value);
  }));
  return out;
}

/**
 * The figures of a spec that none of its quotations contains (a rule's own quotations count for that rule's figures
 * and the spec's for the rest). Empty when every figure is written in a source. A default is not a quotation.
 */
export function protocolSpecNumberGrounding(s: ProtocolSpec): SpecNumber[] {
  const quotes = s.sources.map(source => ({ paths: source.supports, values: quoteFigures(source.text) }));
  return protocolSpecNumbers(s).filter(({ field, value }) => {
    const path = specPathOfLegacyField(field) ?? field;
    const matches = (q: number) => Math.abs(q - value) < 1e-9;
    const rule = /^therapyRules\[(\d+)\]/.exec(path);
    if (rule && s.therapyRules?.[Number(rule[1])]?.sources?.some(src => quoteFigures(src.text).some(matches))) return false;
    // Legacy parity uses the whole envelope, as envelopeNumberGrounding does. In a hand-authored spec a
    // quotation assigned to one field (e.g. age) cannot substantiate an unrelated number (e.g. duration).
    return !quotes.some(({ paths, values }) => (s.origin !== "authored" || !paths ||
      paths.some(p => p === path || path.startsWith(p + ".") || path.startsWith(p + "["))) && values.some(matches));
  });
}

/** A value at a spec path such as `biomarkerGates[0].marker` or `diseaseGates.residualDiseaseRule.minNodalDepositMm`. */
export function specPathValue(spec: unknown, path: string): unknown {
  let cur: unknown = spec;
  for (const part of path.match(/[^.[\]]+/g) ?? []) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

/** The key under which the judgment snapshot looked a study up: its PubMed id, else its registry id. */
export const protocolKey = (s: Pick<ProtocolSpec, "pmid" | "nctId" | "specId">): string => {
  const key = s.pmid ?? s.nctId;
  if (!key) throw new Error(`${s.specId} has neither a PubMed id nor a registry id.`);
  return key;
};

/**
 * Study key to summary: the judgment snapshot's study notes, which the retired scripts/eval-agent-ablation/protocols.ts
 * once held as a literal map (protocol-spec.test.ts pins their hash). A spec without a summary is not served, since the
 * judgment snapshot reads prose.
 */
export function methodsFromSpecs(specs: readonly ProtocolSpec[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const s of specs) {
    if (!s.summary) continue;
    const key = protocolKey(s);
    if (out.has(key)) throw new Error(`Two specs share the key ${key}.`);
    out.set(key, s.summary);
  }
  return out;
}
