/**
 * Thin Convex-backed facade for Wave 23 breast/gynae enrolment envelopes and prior-therapy exclusions.
 */
import { siteEnrolmentEnvelopes } from "@/lib/convex-site";
import type { PriorTherapyExclusion } from "@/lib/reasoning/enrolment-envelope";
import type { Wave16Envelope } from "./enrolment-envelopes-schema";

const SOURCE_FILE = "src/data/reasoning/envelopes-wave23-breast-gynae.ts";

export const envelopesWave23BreastGynae: Wave16Envelope[] = siteEnrolmentEnvelopes()
  .filter((row) => {
    const p = row.payload as { kind?: string; sourceFile?: string };
    return p.kind === "wave16-envelope" && p.sourceFile === SOURCE_FILE;
  })
  .map((row) => {
    const { kind: _kind, sourceFile: _sourceFile, ...envelope } = row.payload as Record<string, unknown>;
    return envelope as Wave16Envelope;
  });

export const priorTherapyExclusionsWave23: PriorTherapyExclusion[] = siteEnrolmentEnvelopes()
  .filter((row) => (row.payload as { kind?: string }).kind === "prior-therapy-exclusion")
  .map((row) => {
    const { kind: _kind, sourceFile: _sourceFile, ...exclusion } = row.payload as Record<string, unknown>;
    return exclusion as PriorTherapyExclusion;
  });
