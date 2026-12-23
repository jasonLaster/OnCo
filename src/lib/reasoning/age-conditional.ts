import { z } from "zod";

/**
 * AN AGE RULE THAT DEPENDS ON SOMETHING ELSE: "65 or older, or younger with a comorbidity". The plain bounds
 * (`ageMin`, `ageMax`) stay the hard limits. Inside this range admission also turned on a condition no age can settle,
 * so the evaluator answers "unknown" there and every page that prints the bounds prints the condition with them.
 *
 * Ages are completed years. `min` and `max` are inclusive unless the matching flag excludes the figure itself, so that
 * the figure recorded is the one the source writes ("under 75", "18-49 years").
 */

/** The range alone. Written out, not inferred: the schema's own check reads it, which would make its type circular. */
type AgeRange = { min?: number; minExclusive?: boolean; max?: number; maxExclusive?: boolean };

export const AgeConditionalSchema = z.strictObject({
  min: z.number().int().nonnegative().optional(),
  minExclusive: z.boolean().optional(),
  max: z.number().int().positive().optional(),
  maxExclusive: z.boolean().optional(),
  /** Completes "admitted only …", in plain words, from the quoted criteria. */
  condition: z.string().min(1).max(260),
}).refine(c => c.min !== undefined || c.max !== undefined, "A conditional age rule states at least one end of its range.")
  .refine(c => (c.minExclusive === undefined || c.min !== undefined) && (c.maxExclusive === undefined || c.max !== undefined), "An exclusive flag needs its figure.")
  .refine(c => ageConditionalSpan(c).lo <= ageConditionalSpan(c).hi, "A conditional age range is empty.");
export type AgeConditional = z.infer<typeof AgeConditionalSchema>;

/** The completed years the condition governs, inclusive; `hi` Infinity for no upper end. */
export function ageConditionalSpan(c: AgeRange): { lo: number; hi: number } {
  return {
    lo: c.min === undefined ? 0 : c.min + (c.minExclusive ? 1 : 0),
    hi: c.max === undefined ? Infinity : c.max - (c.maxExclusive ? 1 : 0),
  };
}

/** The range in words: "under 75", "65 to 70", "50 or older". */
export function ageConditionalRange(c: AgeConditional): string {
  const from = c.min === undefined ? undefined : c.minExclusive ? `over ${c.min}` : `${c.min}`;
  const to = c.max === undefined ? undefined : c.maxExclusive ? `under ${c.max}` : `${c.max}`;
  if (from !== undefined && to !== undefined) return `${from} to ${to}`;
  if (from !== undefined) return c.minExclusive ? from : `${from} or older`;
  return c.maxExclusive ? to! : `${to} or younger`;
}

/** The whole rule as a reader reads it. */
export const ageConditionalWords = (c: AgeConditional): string => `Ages ${ageConditionalRange(c)}: admitted only ${c.condition}`;
