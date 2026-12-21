import { z } from "zod";
import { DIMENSIONS, type Dimension } from "./dimensions";

// ---------------------------------------------------------------------------------------------------------------------
// Thresholded dimensions: the quantity behind a band, and where its cuts fall
// ---------------------------------------------------------------------------------------------------------------------

/** "[a,b)": the cut value opens the band above it ("50% or more"). "(a,b]": it closes the band below ("PSA 10 to 20"). */
export type Closure = "[a,b)" | "(a,b]";

/**
 * The quantity a banded dimension is read from: its unit, the smallest value, the cuts between bands, and on which side
 * of each cut the cut value itself falls (one closure for every cut, or one per cut). `dimension` names the dimension
 * whose values are the bands, in order; a quantity with no dimension of its own (PSA) is a helper for composite rules.
 */
export type NumericDimension = { unit: string; min: number; cuts: readonly number[]; closure: Closure | readonly Closure[]; bands: readonly string[]; dimension?: Dimension; basis: string };

export const NUMERIC_DIMENSIONS = {
  polypSizeBand: {
    dimension: "polypSizeBand", unit: "mm", min: 0, cuts: [6, 10], closure: "[a,b)", bands: DIMENSIONS.polypSizeBand,
    basis: "The joint European guideline's whole-millimetre bands (5 mm or less, 6 to 9 mm, 10 mm or more): a measurement below 6 mm is in the first band and one of 10 mm in the last.",
  },
  pdl1TumourCells: {
    dimension: "pdl1TumourCells", unit: "%", min: 0, cuts: [1, 50], closure: "[a,b)", bands: DIMENSIONS.pdl1TumourCells,
    basis: "The lung trials' bands: below 1%, 1 to 49%, 50% or more of tumour cells. Assays differ; a binding names its own in `assay`.",
  },
  hnsccCps: {
    dimension: "hnsccCps", unit: "score", min: 0, cuts: [1, 10, 20], closure: "[a,b)", bands: DIMENSIONS.hnsccCps,
    basis: "The combined positive score bands of KEYNOTE-048 (below 1, 1 or more, 20 or more) and KEYNOTE-689 (1 or more, 10 or more): below 1, 1 to 9, 10 to 19, 20 or more.",
  },
  ageBand: { dimension: "ageBand", unit: "years", min: 0, cuts: [70], closure: "[a,b)", bands: DIMENSIONS.ageBand, basis: "Under 70, and 70 or older, as the adjuvant oxaliplatin literature splits age." },
  ki67: { dimension: "ki67", unit: "%", min: 0, cuts: [20], closure: "[a,b)", bands: DIMENSIONS.ki67, basis: "monarchE's cut: Ki-67 below 20%, and 20% or more." },
  psa: {
    unit: "microgram/litre", min: 0, cuts: [10, 20, 40], closure: ["[a,b)", "(a,b]", "(a,b]"], bands: ["below-10", "10-to-20", "above-20-to-40", "above-40"],
    basis: "NICE NG131 table 1 (PSA less than 10; 10 to 20; more than 20) and its docetaxel recommendation (PSA greater than 40), quoted in claims prostate-risk and prostate-docetaxel.",
  },
} as const satisfies Record<string, NumericDimension>;

export type NumericBand = { value: string; min: number; max?: number; minInclusive: boolean; maxInclusive: boolean };

const numericDefinition = (name: string): NumericDimension | undefined => (NUMERIC_DIMENSIONS as Record<string, NumericDimension>)[name];
const closureAt = (def: NumericDimension, i: number): Closure => (typeof def.closure === "string" ? def.closure : def.closure[i]);

/** The bands of a thresholded quantity with their bounds, in order. Empty for an unknown name. */
export function numericBands(name: string): NumericBand[] {
  const def = numericDefinition(name);
  if (!def) return [];
  return def.bands.map((value, i) => ({
    value,
    min: i === 0 ? def.min : def.cuts[i - 1],
    minInclusive: i === 0 ? true : closureAt(def, i - 1) === "[a,b)",
    ...(i < def.cuts.length ? { max: def.cuts[i] } : {}),
    maxInclusive: i < def.cuts.length ? closureAt(def, i) === "(a,b]" : false,
  }));
}

const inBand = (b: { min?: number; max?: number; minInclusive?: boolean; maxInclusive?: boolean }, v: number) =>
  (b.min === undefined || (b.minInclusive === false ? v > b.min : v >= b.min)) && (b.max === undefined || (b.maxInclusive === false ? v < b.max : v <= b.max));

/** The one band a value of a thresholded quantity falls in; undefined for a value below the scale or not a number. */
export function classifyNumeric(name: string, value: number): string | undefined {
  const def = numericDefinition(name);
  if (!def || !Number.isFinite(value) || value < def.min) return undefined;
  return numericBands(name).find(b => inBand(b, value))?.value;
}

// ---------------------------------------------------------------------------------------------------------------------
// Composite groups and the atomic criteria they are made of
// ---------------------------------------------------------------------------------------------------------------------

/** Measured atoms of a patient: a number (PSA), an ordinal grade (grade group), or a category (T stage). */
export type AtomicValues = { readonly [quantity: string]: number | string | undefined };

/** The atoms a composite can be decomposed into, with their scales. */
export const ATOMIC_QUANTITIES = {
  psa: { unit: "microgram/litre" },
  gleasonGradeGroup: { values: [1, 2, 3, 4, 5] },
  tStage: { values: ["T1", "T2", "T3", "T4"] },
  // Measured organ function and fitness, read by the safety gates and by trial enrolment envelopes
  // (enrolment-envelope.ts). Each is more specific than the band of the dimension it refines.
  /** Age in completed years; refines `ageBand`. */
  ageYears: { unit: "years" },
  /** ECOG/WHO performance status; refines `performanceStatus`. */
  ecogScore: { values: [0, 1, 2, 3, 4] },
  /** Creatinine clearance; refines `renalFunction`. */
  creatinineClearanceMlMin: { unit: "mL/min" },
  /** Left ventricular ejection fraction; refines `cardiacFunction`. */
  lvefPercent: { unit: "%" },
} as const;

/** One atom's condition: one of `values`, or within `min`/`max` (inclusive unless said otherwise). */
export type AtomicCriterion = { quantity: string; values?: readonly (string | number)[]; min?: number; max?: number; minInclusive?: boolean; maxInclusive?: boolean };
export type Requirement = { criterion: AtomicCriterion } | { allOf: Requirement[] } | { anyOf: Requirement[] } | { atLeast: number; of: Requirement[] };

export const AtomicCriterionSchema = z.strictObject({
  quantity: z.string().min(1),
  values: z.array(z.union([z.string(), z.number()])).min(1).optional(),
  min: z.number().optional(), max: z.number().optional(), minInclusive: z.boolean().optional(), maxInclusive: z.boolean().optional(),
});
export const RequirementSchema: z.ZodType<Requirement> = z.lazy(() => z.union([
  z.strictObject({ criterion: AtomicCriterionSchema }),
  z.strictObject({ allOf: z.array(RequirementSchema).min(1) }),
  z.strictObject({ anyOf: z.array(RequirementSchema).min(1) }),
  z.strictObject({ atLeast: z.number().int().positive(), of: z.array(RequirementSchema).min(1) }),
]));

type Truth = boolean | undefined;

/** Three-valued (Kleene) truth of a requirement: undefined when an atom it needs is not measured and would decide it. */
function truthOf(req: Requirement, atoms: AtomicValues, missing: Set<string>): Truth {
  if ("criterion" in req) {
    const c = req.criterion, v = atoms[c.quantity];
    if (v === undefined) { missing.add(c.quantity); return undefined; }
    if (c.values && !c.values.includes(v)) return false;
    if (c.min !== undefined || c.max !== undefined) return typeof v === "number" && inBand(c, v);
    return true;
  }
  const parts = ("allOf" in req ? req.allOf : "anyOf" in req ? req.anyOf : req.of).map(r => truthOf(r, atoms, missing));
  const yes = parts.filter(x => x === true).length, unknown = parts.filter(x => x === undefined).length;
  const need = "allOf" in req ? parts.length : "anyOf" in req ? 1 : req.atLeast;
  if (yes >= need) return true;
  return yes + unknown >= need ? undefined : false;
}

/**
 * Whether measured atoms meet a requirement: applies, ineligible, or undetermined, naming the atoms that would decide
 * it. An any-of requirement already met by one atom applies whatever the others are.
 */
export function evaluateCompositeRequirement(req: Requirement, atoms: AtomicValues): { eligibility: "applies" | "ineligible" | "undetermined"; missing: string[] } {
  const missing = new Set<string>();
  const t = truthOf(req, atoms, missing);
  return t === true ? { eligibility: "applies", missing: [] } : t === false ? { eligibility: "ineligible", missing: [] } : { eligibility: "undetermined", missing: [...missing].sort() };
}

/**
 * A composite dimension as the rule that assigns it from atoms: its values tried highest first, each with the
 * requirement that puts someone in it. `basis` is the claim that quotes the rule.
 */
export type CompositeRule = { dimension: Dimension; atoms: readonly string[]; basis: { claim: string; source: string }; order: readonly { value: string; requirement: Requirement }[] };

const gg = (...values: number[]): Requirement => ({ criterion: { quantity: "gleasonGradeGroup", values } });
const t = (...values: string[]): Requirement => ({ criterion: { quantity: "tStage", values } });
const psaAbove20: Requirement = { criterion: { quantity: "psa", min: 20, minInclusive: false } };

export const COMPOSITE_RULES: { readonly [name: string]: CompositeRule } = {
  /**
   * NICE NG131 table 1, as quoted in claim `prostate-risk`: CPG 1 is grade group 1, PSA below 10 and T1-T2; CPG 2 is
   * grade group 2 or PSA 10 to 20, with T1-T2; CPG 3 is grade group 2 with PSA 10 to 20, or grade group 3, with T1-T2;
   * CPG 4 is one of grade group 4, PSA above 20, T3; CPG 5 is two or more of those, or grade group 5, or T4. A person
   * is in the highest group whose criteria they meet.
   */
  prostateCpg: {
    dimension: "prostateCpg", atoms: ["psa", "gleasonGradeGroup", "tStage"],
    basis: { claim: "prostate-risk", source: "NICE NG131 table 1" },
    order: [
      { value: "5", requirement: { anyOf: [{ atLeast: 2, of: [gg(4), psaAbove20, t("T3")] }, gg(5), t("T4")] } },
      { value: "4", requirement: { anyOf: [gg(4), psaAbove20, t("T3")] } },
      { value: "3", requirement: { allOf: [t("T1", "T2"), { anyOf: [{ allOf: [gg(2), { criterion: { quantity: "psa", min: 10, max: 20 } }] }, gg(3)] }] } },
      { value: "2", requirement: { allOf: [t("T1", "T2"), { anyOf: [gg(2), { criterion: { quantity: "psa", min: 10, max: 20 } }] }] } },
      { value: "1", requirement: { allOf: [gg(1), { criterion: { quantity: "psa", min: 0, max: 10, maxInclusive: false } }, t("T1", "T2")] } },
    ],
  },
};

/**
 * The value of a composite dimension the atoms assign: the highest group whose requirement they meet. Undefined when a
 * higher group is still undecided for want of an atom, or when no group's requirement is met.
 */
export function classifyComposite(name: string, atoms: AtomicValues): string | undefined {
  const rule = COMPOSITE_RULES[name];
  if (!rule) return undefined;
  for (const { value, requirement } of rule.order) {
    const r = evaluateCompositeRequirement(requirement, atoms).eligibility;
    if (r === "applies") return value;
    if (r === "undetermined") return undefined;
  }
  return undefined;
}
