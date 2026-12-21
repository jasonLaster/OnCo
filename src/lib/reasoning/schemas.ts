/** Validation entry point for readers that have no corpus or patient-safety engine. */
import { z } from "zod";
import { ClaimSchema, CohortSchema, ConsumerSchema, DefeaterSchema, ModelInputSchema, ResultBindingSchema } from "./argument-schema";
import { DecisionModelSchema } from "./decision-schema";

export * from "./argument-schema";
export * from "./decision-schema";
export { PaperResultSchema, type PaperResult, type PaperResultInput } from "../paper-result";
export { INFERENCES } from "./inferences";
export { InterventionItemSchema, InterventionSchema, PriorLineSchema } from "./intervention";
export { SituationSchema, SituationOrUnionSchema } from "./situation/schema";

/** Collections under a single slice name, before protocol envelopes are joined. */
export const SliceSchema = z.strictObject({
  claims: z.array(ClaimSchema),
  defeaters: z.array(DefeaterSchema),
  bindings: z.array(ResultBindingSchema),
  cohorts: z.array(CohortSchema),
  consumers: z.array(ConsumerSchema),
  inputs: z.array(ModelInputSchema).optional(),
  decisions: z.array(DecisionModelSchema).optional(),
});
export type Slice = z.infer<typeof SliceSchema>;
export type SliceInput = z.input<typeof SliceSchema>;
