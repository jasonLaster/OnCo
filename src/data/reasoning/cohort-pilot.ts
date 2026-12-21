/**
 * Thin Convex-backed facade for cohort-pilot publications (`enrolmentEnvelopes` table, `wave === "cohort-pilot"`).
 */
import { siteEnrolmentEnvelopes } from "@/lib/convex-site";
import type { Publication } from "../../lib/reasoning/cohort-depth";

type CohortPilotPayload = Publication & {
  kind: "cohort-pilot-publication";
  sourceFile: string;
  source?: { parser: string; sha256: string };
};

const pilotRows = siteEnrolmentEnvelopes()
  .filter((row) => row.wave === "cohort-pilot")
  .map((row) => row.payload as CohortPilotPayload);

const rxRow = pilotRows.find((row) => row.pmid === "34914339");
if (!rxRow?.source) {
  throw new Error("Missing cohort-pilot rxSource for PMID 34914339 in Convex site cache");
}

export const rxSource: { parser: string; sha256: string } = rxRow.source;

export const pilotPublications: Publication[] = pilotRows.map((row) => {
  const { kind: _kind, sourceFile: _sourceFile, source: _source, ...publication } = row;
  return publication as Publication;
});
