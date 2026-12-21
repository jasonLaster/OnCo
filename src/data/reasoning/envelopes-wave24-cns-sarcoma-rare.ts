/**
 * Thin Convex-backed facade for Wave 24 CNS, sarcoma and rare enrolment envelopes.
 * Restores the raw pre-supplement `gbm-noa` registry capture; `enrolmentEnvelopesWave16` holds the supplemented version.
 */
import { siteEnrolmentEnvelopes } from "@/lib/convex-site";
import type { Wave16Envelope } from "./enrolment-envelopes-schema";

const SOURCE_FILE = "src/data/reasoning/envelopes-wave24-cns-sarcoma-rare.ts";

function unsupplementNoa08(row: Wave16Envelope): Wave16Envelope {
  if (row.cohortId !== "gbm-noa" || row.nctId !== "NCT01502241" || row.kpsMin === undefined) return row;
  const { kpsMin: _kpsMin, notes: _notes, ...rest } = row;
  return {
    ...rest,
    unverified: {
      ...row.unverified,
      kpsMin: "The threshold is strictly above 60. An inclusive floor would admit a score of 60.",
    },
    sources: row.sources
      .filter((s) => s.url === "https://clinicaltrials.gov/study/NCT01502241" && !s.supports.some((k) => k === "notes.renal" || k === "notes.hepatic"))
      .map((s) => (s.supports.includes("notes.kpsMin") ? { ...s, supports: ["unverified.kpsMin"] } : s)),
  };
}

export const envelopesWave24CnsSarcomaRare: Wave16Envelope[] = siteEnrolmentEnvelopes()
  .filter((row) => (row.payload as { sourceFile?: string }).sourceFile === SOURCE_FILE)
  .map((row) => {
    const { kind: _kind, sourceFile: _sourceFile, ...envelope } = row.payload as Record<string, unknown>;
    return unsupplementNoa08(envelope as Wave16Envelope);
  });
