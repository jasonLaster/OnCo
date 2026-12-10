import { z } from "zod";

const label = z.string().min(1);
const probability = z.number().min(0).max(1);
const percent = z.number().min(0).max(100);
const count = z.number().int().nonnegative();
const notReached = z.literal("not-reached");

/** The sentence(s) a result was read from, verbatim. Every number in the result must appear here. */
const source = z.strictObject({
  section: z.enum(["abstract", "full-text"]),
  text: label.max(700),
});

/**
 * How the compared groups were formed. This decides what a result can show:
 * - assigned-treatment: randomized or allocated therapy. Tests whether a treatment works.
 * - assigned-strategy: allocation to acting on a test, such as ctDNA-triggered therapy or subtype-matched therapy. Tests whether using the test helps.
 * - received-treatment: therapy chosen in routine care, as in registries and real-world cohorts. Confounded by why each patient got it.
 * - measured-characteristic: a biomarker, subtype or immune response measured in the patients. Shows association, not benefit from treatment.
 * - observed-outcome: groups defined by an outcome seen later, such as pCR at surgery. Describes patients after the fact.
 */
export const GROUP_BASES = ["assigned-treatment", "assigned-strategy", "received-treatment", "measured-characteristic", "observed-outcome"] as const;
const groupBasis = z.enum(GROUP_BASES);

/** The role the authors gave the analysis. Only set when the publication states it. */
const analysis = z.enum(["primary", "co-primary", "secondary", "exploratory", "post-hoc", "interim"]);

const interval = <T extends z.ZodType>(bound: T) => z.strictObject({
  /** Omitted when the publication does not state the level. */
  levelPercent: z.number().positive().lt(100).optional(),
  lower: z.number(),
  upper: bound,
});
const numericInterval = interval(z.number()).refine(ci => ci.lower <= ci.upper, "Reversed confidence interval");
const percentInterval = interval(percent).refine(ci => ci.lower >= 0 && ci.lower <= ci.upper, "Invalid percent interval");

const hypothesisTest = z.strictObject({
  pValue: probability,
  /** "less-than" for a reported bound such as P < 0.001. */
  relation: z.enum(["equal", "less-than"]).optional(),
  /** The prespecified significance boundary, when the publication states one. */
  prespecifiedAlpha: probability.optional(),
  sidedness: z.enum(["one-sided", "two-sided"]).optional(),
});

/** CTCAE grade range for adverse-event endpoints, e.g. grade 3 or higher is { minimum: 3 }. */
const adverseEventGrade = z.strictObject({
  minimum: z.number().int().min(1).max(5),
  maximum: z.number().int().min(1).max(5).optional(),
}).refine(g => g.maximum === undefined || g.minimum <= g.maximum, "Reversed grade range");

/** Groups are the arms or categories compared within one population; a second population is a second result. */
const groups = <T extends z.ZodType<{ group: string }>>(group: T) => z.array(group).min(1)
  .refine(gs => new Set(gs.map(g => g.group)).size === gs.length, "Each group label must be distinct");

const difference = z.strictObject({ percentagePoints: z.number(), confidenceInterval: numericInterval.optional() });

const clinical = {
  endpoint: label,
  population: label,
  groupBasis,
  analysis: analysis.optional(),
  hypothesisTest: hypothesisTest.optional(),
  source,
};
const proportion = {
  ...clinical,
  /** When the endpoint is measured: at surgery, before cycle two, by 12 months. */
  assessment: label,
  adverseEventGrade: adverseEventGrade.optional(),
};
const timeUnit = z.enum(["months", "years"]);

/** Results belong to a publication. Distinguish what was counted, estimated, stated or measured. */
export const PaperResultSchema = z.discriminatedUnion("kind", [
  /** Both numerator and denominator are stated. */
  z.strictObject({
    kind: z.literal("observed-proportion"),
    ...proportion,
    groups: groups(z.strictObject({
      group: label,
      numerator: count,
      denominator: z.number().int().positive(),
      confidenceInterval: percentInterval.optional(),
    }).refine(g => g.numerator <= g.denominator, "Numerator exceeds denominator")),
    difference: difference.optional(),
  }),
  /** A percentage stated without its counts. Never derived from counts, and counts are never derived from it. */
  z.strictObject({
    kind: z.literal("reported-percentage"),
    ...proportion,
    groups: groups(z.strictObject({
      group: label,
      percent,
      denominator: z.number().int().positive().optional(),
      confidenceInterval: percentInterval.optional(),
    })),
    difference: difference.optional(),
  }),
  /** A proportion estimated by a model rather than counted, such as Bayesian pCR estimates in an adaptive trial. */
  z.strictObject({
    kind: z.literal("model-estimated-proportion"),
    ...proportion,
    method: label,
    groups: groups(z.strictObject({ group: label, estimatedPercent: percent })),
  }),
  /** Survival or event-free probability at a fixed time, usually a Kaplan-Meier estimate. */
  z.strictObject({
    kind: z.literal("landmark-rate"),
    ...clinical,
    landmark: z.strictObject({ value: z.number().positive(), unit: timeUnit }),
    groups: groups(z.strictObject({ group: label, percent, confidenceInterval: percentInterval.optional() })),
    difference: difference.optional(),
  }),
  /** Median time to an event per group. "not-reached" when fewer than half the group had the event. */
  z.strictObject({
    kind: z.literal("median-time-to-event"),
    ...clinical,
    unit: timeUnit,
    groups: groups(z.strictObject({
      group: label,
      median: z.union([z.number().nonnegative(), notReached]),
      confidenceInterval: interval(z.union([z.number(), notReached])).optional(),
    })),
  }),
  /** A hazard or odds ratio for group versus referenceGroup. Needs an interval or a test to be interpretable. */
  z.strictObject({
    kind: z.literal("relative-effect"),
    measure: z.enum(["hazard-ratio", "odds-ratio"]),
    ...clinical,
    group: label,
    /** "not-stated" when the publication gives a ratio without naming its comparator. */
    referenceGroup: label,
    /** "adjusted" when the publication names a multivariable or stratified model. */
    adjustment: z.enum(["adjusted", "unadjusted"]).optional(),
    estimate: z.number().positive(),
    confidenceInterval: numericInterval.optional(),
  }).refine(r => r.confidenceInterval || r.hypothesisTest, "A ratio needs a confidence interval or a hypothesis test"),
  z.strictObject({
    kind: z.literal("model-discrimination"),
    model: label,
    predictionTask: label,
    evaluationPopulation: label,
    evaluationUnit: label,
    auroc: probability,
    source,
  }),
  z.strictObject({
    kind: z.literal("analytical-detection"),
    assay: label,
    sampleContext: label,
    measurand: label,
    /** limit-of-detection: a stated LOD whose detection probability is not given. */
    metric: z.enum(["lowest-observed", "mean-detection-threshold", "lod95", "limit-of-detection", "analytical-specificity"]),
    value: z.number().nonnegative(),
    unit: z.enum(["ppm", "percent"]),
    source,
  }),
]);

export type PaperResult = z.infer<typeof PaperResultSchema>;

/** Every number a result asserts, for checking against its source text. */
export function resultNumbers(value: unknown, out: number[] = []): number[] {
  if (typeof value === "number") out.push(value);
  else if (Array.isArray(value)) value.forEach(v => resultNumbers(v, out));
  else if (value && typeof value === "object") {
    for (const [key, v] of Object.entries(value)) if (key !== "source" && key !== "levelPercent") resultNumbers(v, out);
  }
  return out;
}
