import { z } from "zod";
import { DIMENSIONS, DIMENSION_NAMES, type Dimension } from "./dimensions";

/**
 * A SITUATION is the set of people a statement is about, written in a controlled vocabulary instead of a free-text
 * `setting` string, so that two situations can be compared by a program.
 *
 * A situation restricts some dimensions to a set of values and leaves the others open. "Triple-negative, stage II-III,
 * residual disease after neoadjuvant chemotherapy with pembrolizumab" restricts four dimensions; a trial population
 * that "did not require any particular neoadjuvant regimen" leaves the immunotherapy dimension open.
 *
 * Comparing the situation a claim is about with the population a result was measured in gives the applicability gaps
 * of `situationGaps`: the dimensions where the people measured are not the people the claim speaks for. That is
 * GRADE's indirectness, computed per dimension rather than judged once for the whole body of evidence.
 */
const DIMENSION_INDEX = new Map<string, number>(DIMENSION_NAMES.map((d, i) => [d, i]));
const byDimensionOrder = (a: Dimension, b: Dimension) => DIMENSION_INDEX.get(a)! - DIMENSION_INDEX.get(b)!;

/**
 * The dimensions any of the given situations holds a key for, each once, in `DIMENSION_NAMES` order: what a loop over
 * every dimension that skips an absent one would visit, read from the few keys a situation has rather than all of the
 * dimensions. A key whose value is undefined is included; callers test the value as they would have. Read afresh on
 * each call, so a situation changed in place is read as it now is.
 */
export function situationDimensions(...situations: readonly Situation[]): Dimension[] {
  const out: Dimension[] = [];
  for (const s of situations) {
    for (const k of Object.keys(s)) if (DIMENSION_INDEX.has(k) && !out.includes(k as Dimension)) out.push(k as Dimension);
  }
  return out.length > 1 ? out.sort(byDimensionOrder) : out;
}

/** The dimensions among `names`, each once, in `DIMENSION_NAMES` order: `DIMENSION_NAMES.filter(d => names has d)`. */
export function inDimensionOrder(names: Iterable<string>): Dimension[] {
  const out = [...new Set(names)].filter(d => DIMENSION_INDEX.has(d)) as Dimension[];
  return out.length > 1 ? out.sort(byDimensionOrder) : out;
}

// Presets may use const tuples. Keep the same nonempty enum checks on every dimension.
const dimensionShape = Object.fromEntries(
  DIMENSION_NAMES.map(d => [d, z.array(z.enum(DIMENSIONS[d] as unknown as [string, ...string[]])).min(1).readonly().optional()]),
) as { [D in Dimension]: z.ZodOptional<z.ZodReadonly<z.ZodArray<z.ZodEnum<{ [V in (typeof DIMENSIONS)[D][number]]: V }>>>> };

/**
 * Each listed dimension holds the values the people can have; an absent dimension is unrestricted. `cancer` is a
 * corpus id, checked to resolve separately. Older records also reference terms and sections.
 */
export const SituationSchema = z.strictObject({
  cancer: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  ...dimensionShape,
});
export type Situation = z.infer<typeof SituationSchema>;

/**
 * A population that is a union of situations: disjunctive trial eligibility that one conjunctive situation cannot
 * hold. DESTINY-Breast05 enrolled people node-positive at surgery OR inoperable at diagnosis; SCOT enrolled high-risk
 * stage II OR stage III. Each branch is a situation; a person in any branch is in the population.
 */
export const SituationOrUnionSchema = z.union([SituationSchema, z.array(SituationSchema).min(1)]);
export type SituationOrUnion = Situation | Situation[];

/** The branches of a situation or a union of situations: a plain situation is a union of one. */
export const situationBranches = (s: SituationOrUnion): Situation[] => (Array.isArray(s) ? s : [s]);

/** The cancer of every branch, deduplicated. A union usually stays inside one cancer. */
export const situationCancers = (s: SituationOrUnion): string[] => [...new Set(situationBranches(s).map(b => b.cancer))];
