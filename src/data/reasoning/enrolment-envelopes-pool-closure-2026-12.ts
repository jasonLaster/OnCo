/**
 * Thin Convex-backed facade for pool-closure enrolment envelopes and direct cohort protocols.
 * Reads `poolEnvelopes` from `siteEnrolmentEnvelopes()` and `cohortProtocols` from `convexEdition()`.
 */
import { convexEdition } from "@/lib/convex-edition";
import { siteEnrolmentEnvelopes } from "@/lib/convex-site";
import type { EnrolmentEnvelope, SourceQuote } from "@/lib/reasoning/argument";
import { registry, type Wave16Envelope } from "./enrolment-envelopes-schema";

const checkedOn = "2026-12-12";
const paper = (id: string, label: string, text: string): SourceQuote => ({
  label, text, checkedOn, url: id.startsWith("PMC")
    ? `https://pmc.ncbi.nlm.nih.gov/articles/${id}/`
    : `https://pubmed.ncbi.nlm.nih.gov/${id}/`,
});

// Keep the original Wave 24 registry capture. Both trial reports specify the
// inclusive Karnofsky floor used in the study, unlike the strict registry line.
export function supplementNoa08(row: Wave16Envelope): Wave16Envelope {
  if (row.cohortId !== "gbm-noa" || row.nctId !== "NCT01502241") return row;
  const unverified = { ...row.unverified };
  delete unverified.kpsMin;
  return {
    ...row, kpsMin: 60, unverified,
    notes: {
      kpsMin: "Both NOA-08 reports include 60. The registry says above 60.",
      renal: "Serum creatinine was assessed against the local laboratory limit.",
      hepatic: "The registry gives enzyme thresholds against local laboratory limits.",
    },
    sources: [
      ...row.sources.map(source => source.supports.includes("unverified.kpsMin")
        ? { ...source, supports: ["notes.kpsMin"] } : source),
      { ...paper("22578793", "NOA-08, Methods", "age older than 65 years, and a Karnofsky performance score of 60 or higher."), supports: ["kpsMin", "unverified.ageMin"] },
      { ...paper("PMC7594575", "NOA-08, long-term report, Methods", "who were >65 years of age, with Karnofsky performance score (KPS) ≥60, no prior systemic chemotherapy or RT to the brain, adequate bone marrow reserve, and liver and renal function."), supports: ["kpsMin", "unverified.ageMin"] },
      registry(row.nctId, "inclusion", ["notes.renal"], "Serum creatinine < 1.5 times the lab's upper normal limit"),
      registry(row.nctId, "inclusion", ["notes.hepatic"], "AST or ALT < 3 times the lab's upper normal limit"),
      registry(row.nctId, "inclusion", ["notes.hepatic"], "Alkaline phosphatase < 3 times the lab's upper normal limit"),
    ],
  };
}

export const poolEnvelopes: Wave16Envelope[] = siteEnrolmentEnvelopes()
  .filter((row) => row.wave === "pool-closure-2026-12")
  .map((row) => {
    const { kind: _kind, sourceFile: _sourceFile, ...envelope } = row.payload as Record<string, unknown>;
    return envelope as Wave16Envelope;
  });

type Protocol = { trial: string; cohorts: string[]; envelope: EnrolmentEnvelope };

export const cohortProtocols: Protocol[] = (convexEdition()?.graph.cohortProtocols ?? []) as Protocol[];
