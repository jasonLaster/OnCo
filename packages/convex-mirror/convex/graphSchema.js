// The argument graph's kinds. Their schemas are the ones in src/lib/reasoning, imported as kinds.js imports
// paper-result.ts: schemas.ts holds the validators apart from the analysis, so nothing of the corpus comes with it.
import { z } from "zod";
import { COLLECTIONS } from "./lib/collections.js";
import {
  ClaimSchema, CohortSchema, ConsumerSchema, DecisionModelSchema, DefeaterSchema, EnrolmentEnvelopeSchema,
  ModelInputSchema, ResultBindingSchema,
} from "../../../src/lib/reasoning/schemas";

const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "ids are kebab-case");

// A member of a slice's collection is stored under the kind lib/collections.js gives it. Its `group` is its slice
// and its `ordinal` its place in that collection, because order decides what the assembled graph holds.
export { COLLECTIONS };

// A slice itself: its place in the registry is its ordinal, and the body names its collections in the order the
// slice lists them, which the insertion-order fingerprint of the raw slices depends on.
const SliceSchema = z.strictObject({
  collections: z.array(z.enum(Object.keys(COLLECTIONS))).refine(c => new Set(c).size === c.length, "A collection is named once"),
});
// A row of `cohortProtocols`: the enrolment envelope the assembler attaches to cohorts after it has parsed them.
const CohortProtocolSchema = z.strictObject({trial: id, cohorts: z.array(id).min(1), envelope: EnrolmentEnvelopeSchema});

export const GRAPH_SCHEMAS = {
  claim: ClaimSchema, defeater: DefeaterSchema, binding: ResultBindingSchema, cohort: CohortSchema,
  consumer: ConsumerSchema, "model-input": ModelInputSchema, "decision-model": DecisionModelSchema,
  slice: SliceSchema, "cohort-protocol": CohortProtocolSchema,
};
