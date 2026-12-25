/** Advisory only. Trust is assigned to the whole record by the external audit. */
import { z } from "zod";
import { canonicalFinding, canonicalTreatment, normalizeNumberKey } from "./canonical-vocab";
import { DIMENSIONS, type Dimension } from "./situation/dimensions";

const word = z.string().trim().min(1);
const exact = z.string().refine(s => s.trim().length > 0);
const words = z.array(word).min(1);
const limits = { min: z.number().optional(), max: z.number().optional() };
const bounded = (x: { min?: number; max?: number; minExclusive?: boolean; maxExclusive?: boolean }) =>
  (x.min !== undefined || x.max !== undefined) && (!x.minExclusive || x.min !== undefined)
  && (!x.maxExclusive || x.max !== undefined) && (x.min === undefined || x.max === undefined ||
    x.min < x.max || (x.min === x.max && !x.minExclusive && !x.maxExclusive));
const windowFields = { from: word, to: word, ...limits, unit: z.enum(["days","weeks","months","years"]) };
export const AtomSchema = z.discriminatedUnion("atom", [
  z.strictObject({ atom: z.literal("dimension"), dimension: word, values: words }).refine(a =>
    Object.hasOwn(DIMENSIONS, a.dimension) && a.values.every(v =>
      (DIMENSIONS[a.dimension as Dimension] as readonly string[]).includes(v))),
  z.strictObject({ atom: z.literal("number"), quantity: word, unit: word, ...limits,
    minExclusive: z.boolean().optional(), maxExclusive: z.boolean().optional() }).refine(bounded),
  z.strictObject({ atom: z.literal("treatment"), agentOrClass: word, settings: words.optional(),
    outcome: word.optional(), count: z.strictObject({ ...limits, unit: z.enum(["cycles","lines","doses"]) })
      .refine(x => bounded(x) && [x.min,x.max].every(v => v === undefined || (Number.isInteger(v) && v >= 0))).optional(),
    combinedWith: word.optional(), window: word.optional() }),
  z.strictObject({ atom: z.literal("window"), ...windowFields }).refine(bounded),
  z.strictObject({ atom: z.literal("text"), text: exact }),
  // A named observation outside the published situation vocabulary. No implicit negative.
  z.strictObject({ atom: z.literal("finding"), finding: word, values: words }),
]);
export type Atom = z.infer<typeof AtomSchema>;
export type Criterion = Atom | { all: Criterion[] } | { any: Criterion[] } | { not: Criterion }
  | { unless: { rule: Criterion; except: Criterion } };
export const CriterionSchema: z.ZodType<Criterion> = z.lazy(() => z.union([
  AtomSchema, z.strictObject({ all: z.array(CriterionSchema).min(1) }),
  z.strictObject({ any: z.array(CriterionSchema).min(1) }), z.strictObject({ not: CriterionSchema }),
  z.strictObject({ unless: z.strictObject({ rule: CriterionSchema, except: CriterionSchema }) }),
]));
export const ReachSchema = z.union([z.strictObject({ kind: z.literal("all") }),
  z.strictObject({ kind: z.enum(["arm","cohort","part","stated-group"]), text: exact })]);
export const isLocalFilesystemPath = (value: string): boolean =>
  /^(?:\/Users\/|\/home\/|\/var\/folders\/|\/private\/tmp\/|\/tmp\/|[A-Za-z]:\\)/.test(value.trim());

export const SourceSchema = z.union([
  z.strictObject({ kind: z.enum(["registry","paper","protocol","label"]), ref: word,
    path: word.refine(p => !isLocalFilesystemPath(p), "Source path must not be a local filesystem path"),
    quote: exact, quoteSha256: z.string().regex(/^[a-f0-9]{64}$/) }),
  z.strictObject({ kind: z.literal("authored-judgement"), note: exact }),
]);
export const TrustSchema = z.enum(["checked","quoted","inferred","rejected"]);
export const RuleSchema = z.strictObject({
  id: word.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  subject: z.strictObject({ kind: z.enum(["trial","option-limit","doubt"]), id: word }),
  statedAs: z.enum(["required","excluded","permitted"]), criterion: CriterionSchema,
  reach: ReachSchema, source: SourceSchema, trust: TrustSchema, lost: z.array(exact),
}).refine(r => r.trust !== "checked" || !r.lost.length);
export type Rule = z.infer<typeof RuleSchema>;
export type RuleRecord = Rule;
export type Trust = z.infer<typeof TrustSchema>;
export type Source = z.infer<typeof SourceSchema>;
export type Reach = z.infer<typeof ReachSchema>;
export const trusted = (rule: Rule) => rule.trust === "checked" && !rule.lost.length;
export const loadRules = (rules: Rule[]) => rules.filter(r => r.trust !== "rejected");

/**
 * Returns true if any `unless` node sits under an odd number of `not` wrappers.
 * Because `evaluateRule` evaluates `unless{rule, except}` as `any[rule, except]`,
 * `not{unless{X, except Y}}` evaluates as `(not X) and (not Y)`, turning the
 * permitted exception `Y` into an exclusion. Exclusions with an exception must
 * be encoded as `unless{rule: {not: X}, except: Y}`.
 */
export function hasNegatedUnless(c: Criterion, negated = false): boolean {
  if ("atom" in c) return false;
  if ("not" in c) return hasNegatedUnless(c.not, !negated);
  if ("unless" in c) {
    return negated || hasNegatedUnless(c.unless.rule, false) || hasNegatedUnless(c.unless.except, false);
  }
  const parts = "all" in c ? c.all : c.any;
  return parts.some(p => hasNegatedUnless(p, negated));
}
export type Fact = { values: string[] } | { min?: number; max?: number };
export type Patient = {
  facts: Record<string, Fact | undefined>;
  reach?: Partial<Record<string, string>>;
  /** Optional provenance map from raw or canonical factKey to verbatim chart quote. */
  factQuotes?: Record<string, string>;
};
export type Verdict = "met" | "not-met" | "unknown";
export type Result = { verdict: Verdict; witness: { ruleIds: string[]; atoms: Atom[] }; missing: string[] };

// Keys encode all qualifiers. Treatment facts are pre-abstracted counts (or yes/no presence).
export function factKey(a: Atom): string {
  switch (a.atom) {
    case "dimension": return a.dimension;
    case "finding": return "finding:" + a.finding;
    case "number": return JSON.stringify([a.quantity,a.unit]);
    case "window": return JSON.stringify([a.from,a.to,a.unit]);
    case "treatment": return JSON.stringify([a.agentOrClass,a.settings?.slice().sort(),a.outcome,a.combinedWith,a.window,a.count?.unit]);
    case "text": return "text:" + a.text;
  }
}

/** Canonicalized key for lookup without altering original source words on any rule atom. */
export function canonicalFactKey(a: Atom): string {
  switch (a.atom) {
    case "dimension": return a.dimension;
    case "finding": return "finding:" + canonicalFinding(a.finding);
    case "number": return JSON.stringify(normalizeNumberKey(a.quantity, a.unit));
    case "window": return JSON.stringify([a.from, a.to, a.unit]);
    case "treatment":
      return JSON.stringify([
        canonicalTreatment(a.agentOrClass),
        a.settings?.slice().sort(),
        a.outcome,
        a.combinedWith,
        a.window,
        a.count?.unit,
      ]);
    case "text": return "text:" + a.text;
  }
}

/** Resolve a patient fact by exact key first, then canonicalized key. */
export function lookupPatientFact(patient: Patient, a: Atom): Fact | undefined {
  return patient.facts[factKey(a)] ?? patient.facts[canonicalFactKey(a)];
}

/** Resolve the verbatim chart quote (if any) backing a patient fact for an atom. */
export function lookupPatientFactQuote(patient: Patient, a: Atom): string | undefined {
  return patient.factQuotes?.[factKey(a)] ?? patient.factQuotes?.[canonicalFactKey(a)];
}

function compare(a: Atom, f?: Fact): Verdict {
  if (!f || a.atom === "text") return "unknown";
  if ("values" in a || (a.atom === "treatment" && !a.count)) {
    if (!("values" in f) || !f.values.length) return "unknown";
    const allowed = "values" in a ? a.values : ["yes"];
    const matches = f.values.filter(v => allowed.includes(v));
    return !matches.length ? "not-met" : matches.length === f.values.length ? "met" : "unknown";
  }
  if ("values" in f || !bounded(f)) return "unknown";
  const b = a.atom === "treatment" ? a.count! : a;
  const below = (x: number) => b.min !== undefined && (x < b.min || (x === b.min && a.atom === "number" && a.minExclusive));
  const above = (x: number) => b.max !== undefined && (x > b.max || (x === b.max && a.atom === "number" && a.maxExclusive));
  const lo = f.min ?? -Infinity, hi = f.max ?? Infinity;
  return below(hi) || above(lo) ? "not-met" : below(lo) || above(hi) ? "unknown" : "met";
}

/** Whether the patient's stated fact meets one atom, before any enclosing `not` is applied. */
export function evaluateAtom(a: Atom, patient: Patient): Verdict {
  return compare(a, lookupPatientFact(patient, a));
}

export function evaluateRule(rule: Rule, patient: Patient): Result {
  const unknown = (...missing: string[]): Result => ({ verdict: "unknown", witness: { ruleIds: [], atoms: [] }, missing });
  if (rule.statedAs === "permitted") return unknown("permitted-not-a-constraint");
  if (!trusted(rule)) return unknown("trust:" + rule.id);
  const reach = rule.reach;
  if (reach.kind !== "all" && patient.reach?.[reach.kind] !== reach.text) return unknown("reach:" + reach.kind);
  function visit(c: Criterion): Result {
    if ("atom" in c) {
      const key = factKey(c), verdict = compare(c, lookupPatientFact(patient, c));
      return verdict === "unknown" ? unknown(key) : { verdict, witness: { ruleIds: [rule.id], atoms: [c] }, missing: [] };
    }
    if ("not" in c) {
      const r = visit(c.not);
      return { ...r, verdict: r.verdict === "unknown" ? "unknown" : r.verdict === "met" ? "not-met" : "met" };
    }
    const parts = ("all" in c ? c.all : "any" in c ? c.any : [c.unless.rule,c.unless.except]).map(visit);
    const decisive = parts.find(p => p.verdict === ("all" in c ? "not-met" : "met"));
    if (decisive) return decisive;
    if (parts.some(p => p.verdict === "unknown")) return unknown(...new Set(parts.flatMap(p => p.missing)));
    return { verdict: "all" in c ? "met" : "not-met",
      witness: { ruleIds: [rule.id], atoms: parts.flatMap(p => p.witness.atoms) }, missing: [] };
  }
  return visit(rule.criterion);
}
