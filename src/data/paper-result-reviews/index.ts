/**
 * Thin Convex-backed facade for paper result reviews (`paperResultReviews` table, 2,931 PMIDs).
 * Reads materialized rows lazily from `.convex-edition/site/` via `sitePaperResultReviews()`.
 */
import { sitePaperResultReviews } from "@/lib/convex-site";

export type PaperResultReviewEntry = {
  pmid: string;
  decisionCount: number;
  payload: unknown;
};

let byPmidCache: Record<string, unknown> | undefined;

/** Returns all materialized paper result review rows from Convex site cache. */
export function paperResultReviews(): PaperResultReviewEntry[] {
  return sitePaperResultReviews();
}

/** Returns every materialized paper result review payload keyed by PubMed id (`pmid`). */
export function paperResultReviewsByPmid(): Record<string, unknown> {
  if (!byPmidCache) {
    const out: Record<string, unknown> = {};
    for (const row of sitePaperResultReviews()) {
      out[row.pmid] = row.payload;
    }
    byPmidCache = out;
  }
  return byPmidCache;
}

/** Returns the materialized review payload for one PubMed id, if present. */
export function paperResultReview(pmid: string): unknown | undefined {
  return paperResultReviewsByPmid()[pmid];
}
