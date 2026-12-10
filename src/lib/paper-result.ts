import { z } from "zod";

const label = z.string().min(1);
const probability = z.number().min(0).max(1);
const count = z.number().int().nonnegative();
const clinical = {
  endpoint: label,
  population: label,
  assessment: label,
  groupBasis: z.enum(["assigned-treatment", "observed-outcome"]),
};
const groupCount = z.strictObject({
  group: label,
  numerator: count,
  denominator: z.number().int().positive(),
}).refine(g => g.numerator <= g.denominator, "Numerator exceeds denominator");

/** Results belong to a publication. Distinguish what was counted, estimated or measured. */
export const PaperResultSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("observed-proportion"),
    ...clinical,
    groups: z.array(groupCount).min(1),
    hypothesisTest: z.strictObject({
      pValue: probability,
      prespecifiedAlpha: probability,
      sidedness: z.enum(["one-sided", "two-sided"]),
    }).optional(),
  }),
  z.strictObject({
    kind: z.literal("model-estimated-proportion"),
    ...clinical,
    method: label,
    groups: z.array(z.strictObject({ group: label, estimatedPercent: z.number().min(0).max(100) })).min(1),
  }),
  z.strictObject({
    kind: z.literal("hazard-ratio"),
    event: label,
    population: label,
    treatment: label,
    referenceTreatment: label,
    estimate: z.number().positive(),
    confidenceInterval: z.strictObject({
      levelPercent: z.number().positive().lt(100),
      lower: z.number().nonnegative(),
      upper: z.number().positive(),
    }).refine(ci => ci.lower <= ci.upper, "Reversed confidence interval"),
  }),
  z.strictObject({
    kind: z.literal("model-discrimination"),
    model: label,
    predictionTask: label,
    evaluationPopulation: label,
    evaluationUnit: label,
    auroc: probability,
  }),
  z.strictObject({
    kind: z.literal("analytical-detection"),
    assay: label,
    sampleContext: label,
    measurand: label,
    metric: z.enum(["lowest-observed", "mean-detection-threshold", "lod95"]),
    value: z.number().nonnegative(),
    unit: z.enum(["ppm", "percent"]),
  }),
]);

export type PaperResult = z.infer<typeof PaperResultSchema>;
