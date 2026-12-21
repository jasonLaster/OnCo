/** Thin Convex-backed facade for Wave 24 GU, melanoma and HNSCC enrolment envelopes. */
import { siteEnrolmentEnvelopes } from "@/lib/convex-site";
import type { Wave16Envelope } from "./enrolment-envelopes-schema";

const SOURCE_FILE = "src/data/reasoning/envelopes-wave24-gu-mel-hnscc.ts";

export const envelopesWave24GuMelHnscc: Wave16Envelope[] = siteEnrolmentEnvelopes()
  .filter((row) => (row.payload as { sourceFile?: string }).sourceFile === SOURCE_FILE)
  .map((row) => {
    const { kind: _kind, sourceFile: _sourceFile, ...envelope } = row.payload as Record<string, unknown>;
    return envelope as Wave16Envelope;
  });
