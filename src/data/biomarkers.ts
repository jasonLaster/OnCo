import _raw from "../../.convex-edition/client/content/biomarkers.json";

/**
 * Biomarkers and alterations a tumour board would list, mapped to the OnCo objects they unlock.
 * `matches` are ids in the corpus: targets, terms, technologies, and free tags on entities.
 * Used by /tumor-board/ and available to /for-me/ via src/lib/biomarker-match.ts.
 */
export type BiomarkerGroup = "IHC" | "genomic" | "germline" | "immune";

export type Biomarker = {
  id: string;
  label: string;
  group: BiomarkerGroup;
  matches: { targets?: string[]; terms?: string[]; technologies?: string[]; tags?: string[] };
  note: string;
  /** Cancer ids where this biomarker is most often tested; informational. */
  typical?: string[];
};

const _data = _raw as unknown as {
  biomarkers: Biomarker[];
};

export const biomarkers: Biomarker[] = _data.biomarkers;
