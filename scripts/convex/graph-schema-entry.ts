/**
 * What `scripts/convex/build-graph-schema.mjs` bundles for Convex: the schemas of the argument graph and nothing
 * else. They are re-exported, never restated, so the one definition of a valid claim stays in `src/lib/reasoning`.
 */
export {
  ClaimSchema, CohortSchema, ConsumerSchema, DefeaterSchema, EnrolmentEnvelopeSchema, ModelInputSchema, ResultBindingSchema,
} from "@/lib/reasoning/argument";
export { DecisionModelSchema } from "@/lib/reasoning/decision";
