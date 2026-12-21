/**
 * Thin Convex-backed facade for open rare-disease studies and their ClinicalTrials.gov registry records.
 * Reads `siteContent` row `"rare/studies"` via `siteContentData()`.
 */
import { siteContentData } from "@/lib/convex-site";

export type StudyLine = {
  disease: "tuberous-sclerosis-complex" | "cloves-syndrome";
  kind: "Medicine" | "Support" | "Registry or research";
  line: string;
};

export type StudyRecord = {
  title?: string;
  status: string;
  updated?: string;
  phase?: string;
  enrolled?: number;
  min: string | null;
  max: string | null;
  countries: string[];
  sites: Array<{ name: string; city: string; country: string }>;
};

type RareStudiesPayload = {
  count: number;
  lineCount: number;
  studies: Record<string, StudyRecord>;
  lines: Record<string, StudyLine>;
};

const rareStudies = siteContentData<RareStudiesPayload>("rare/studies");

export const STUDY_LINES: Record<string, StudyLine> = rareStudies.lines;
export const STUDIES: Record<string, StudyRecord> = rareStudies.studies;
