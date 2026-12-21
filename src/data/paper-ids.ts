import { siteAuxData, siteAuxObject } from "../lib/convex-site";

export type PaperIdEntry = {
  title: string;
  year?: number;
  journal?: string;
  doi?: string;
};

export type PaperIdSnapshot = {
  fetched: string;
  source: string;
  ids: Record<string, PaperIdEntry>;
  dois: Record<string, PaperIdEntry>;
};

let cached: PaperIdSnapshot | undefined;

/**
 * PubMed and Crossref identifier lookup snapshot for corpus papers.
 * Loaded from the pinned Convex site dataset (`siteContent`, `aux/paper-ids/*`).
 */
export function paperIdsSnapshot(): PaperIdSnapshot {
  if (!cached) {
    const meta = siteAuxData<{ fetched: string; source: string; dois: Record<string, PaperIdEntry> }>("paper-ids/meta");
    const ids = siteAuxObject<Record<string, PaperIdEntry>>("paper-ids/ids");
    cached = { fetched: meta.fetched, source: meta.source, ids, dois: meta.dois };
  }
  return cached;
}

export const PAPER_IDS: PaperIdSnapshot = paperIdsSnapshot();

export default PAPER_IDS;
