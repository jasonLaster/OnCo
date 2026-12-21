/**
 * Thin Convex-backed facade for Wave 16+ enrolment envelopes (`enrolmentEnvelopes` table, `kind === "wave16-envelope"`).
 * Includes all 675 Wave 16, Wave 23–26, and pool-closure cohort envelopes (with `supplementNoa08` already applied).
 * Reuses the exact `poolEnvelopes` object references so reference-equality checks (`poolEnvelopes.includes(row)`) hold.
 */
import { siteEnrolmentEnvelopes } from "@/lib/convex-site";
import { poolEnvelopes } from "./enrolment-envelopes-pool-closure-2026-12";
import { registry, Wave16EnvelopeSchema, type Wave16Envelope } from "./enrolment-envelopes-schema";

export { registry, Wave16EnvelopeSchema, type Wave16Envelope };

const poolByCohortId = new Map(poolEnvelopes.map((row) => [row.cohortId, row]));

export const enrolmentEnvelopesWave16: Wave16Envelope[] = siteEnrolmentEnvelopes()
  .filter((row) => (row.payload as { kind?: string }).kind === "wave16-envelope")
  .map((row) => {
    const { kind: _kind, sourceFile: _sourceFile, ...envelope } = row.payload as Record<string, unknown>;
    const typed = envelope as Wave16Envelope;
    if (row.wave === "pool-closure-2026-12") {
      return poolByCohortId.get(typed.cohortId) ?? typed;
    }
    return typed;
  });
