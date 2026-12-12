import { z } from "zod";
import { EnrolmentEnvelopeSchema } from "./enrolment-envelopes-wave15";

/**
 * Standalone cohort data for the graph integrator. Keep strict cutoffs, alternative routes and
 * the original performance scale intact. The graph's inclusive bounds alone cannot encode them.
 * Age fields below use registry ages unless a protocol line or paper gives the range.
 * Registry criteria retain their list direction. Leading list markers and Markdown escapes are removed.
 */
export const Wave16EnvelopeSchema = EnrolmentEnvelopeSchema.extend({
  // Some registries omit a lower age bound or contradict their own minimum age field.
  ageMin: EnrolmentEnvelopeSchema.shape.ageMin.optional(),
  // An absent or unrepresentable CNS rule must stay unknown on the board.
  cns: EnrolmentEnvelopeSchema.shape.cns.optional(),
  kpsMin: z.number().int().min(0).max(100).optional(),
  renalMinCrClExclusive: z.boolean().optional(),
  // Protocol data only. The board has no sex-specific QTcF comparator.
  qtcFMaxMs: z.strictObject({
    male: z.number().positive(), female: z.number().positive(), exclusive: z.boolean(),
  }).optional(),
}).refine(row => (row.ageMin !== undefined) !== Boolean(row.unverified?.ageMin), "Record a minimum age or explain the gap.")
  .refine(row => Boolean(row.cns) !== Boolean(row.unverified?.cns), "Record a CNS policy or explain the gap.");

export type Wave16Envelope = z.infer<typeof Wave16EnvelopeSchema>;
export type Wave16EnvelopeSource = Wave16Envelope["sources"][number];

const DEFAULT_CHECKED_ON = "2026-12-12";

export const registry = (
  nctId: string,
  section: NonNullable<Wave16EnvelopeSource["section"]>,
  supports: string[],
  text: string,
  field = "eligibility criteria",
  checkedOn = DEFAULT_CHECKED_ON,
): Wave16EnvelopeSource => ({
  section, supports, text, checkedOn,
  label: `ClinicalTrials.gov ${nctId}, ${field}`,
  url: `https://clinicaltrials.gov/study/${nctId}`,
});
