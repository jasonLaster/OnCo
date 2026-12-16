import type { EntityInput } from "@/lib/schema";
import abstractDisclosures from "./fulltext-reviews-abstract-disclosures.json";
import cohortReviews from "./fulltext-reviews-cohort-pilot.json";
import reviews from "./fulltext-reviews-lung.json";
import pool207Reviews from "./fulltext-reviews-pool207-2026-12.json";
import pool244Reviews from "./fulltext-reviews-pool244-2026-12.json";
import pool268Reviews from "./fulltext-reviews-pool268-2026-12.json";
import pool278Reviews from "./fulltext-reviews-pool278-2026-12.json";
import pool285Reviews from "./fulltext-reviews-pool285-2026-12.json";
import pool293Reviews from "./fulltext-reviews-pool293-2026-12.json";
import pool295Reviews from "./fulltext-reviews-pool295-2026-12.json";
import pool334Reviews from "./fulltext-reviews-pool334-2026-12.json";
import pool324Reviews from "./fulltext-reviews-pool324-2026-12.json";

/**
 * Twenty-five lung cancer publications read in full (December 2026), all already held as records, and the trials
 * they report. Their reported results are in ./paper-results-lung.json.
 *
 * A paper's `replace` overwrites fields with what the article says, correcting earlier text where it went further
 * than the paper. `add` extends relation arrays. A trial's `facts` (allocation, arms, sample size) fill empty fields
 * only, and a collision stops the build; its `replace` corrects text the article does not support. `sourceTexts`
 * are the verbatim spans the facts were read from.
 */
export type FulltextReview = {
  sourcePmids?: string[];
  pmid?: string;
  sourceTexts?: string[];
  replace?: Record<string, unknown>;
  add?: Record<string, string[]>;
  facts?: Record<string, unknown>;
};

export const lungReviews = reviews as unknown as { papers: Record<string, FulltextReview>; trials: Record<string, FulltextReview> };
const REVIEWED_ON = "2026-12-10";

const byId = new Map<string, FulltextReview>([...Object.entries(lungReviews.papers), ...Object.entries(lungReviews.trials), ...Object.entries(pool207Reviews), ...Object.entries(pool244Reviews), ...Object.entries(pool268Reviews), ...Object.entries(pool278Reviews), ...Object.entries(pool285Reviews), ...Object.entries(pool293Reviews), ...Object.entries(cohortReviews), ...Object.entries(pool295Reviews), ...Object.entries(pool324Reviews), ...Object.entries(pool334Reviews), ...Object.entries(abstractDisclosures)]);
const applied = new Set<string>();

export function applyFulltextReview(e: EntityInput): EntityInput {
  const review = byId.get(e.id);
  if (!review) return e;
  applied.add(e.id);
  const out: Record<string, unknown> = { ...e };
  for (const [key, value] of Object.entries(review.facts ?? {})) {
    if (out[key] !== undefined) throw new Error(`Full-text review of ${e.id}: ${key} is already recorded`);
    out[key] = value;
  }
  for (const [key, ids] of Object.entries(review.add ?? {})) out[key] = [...new Set([...((out[key] as string[] | undefined) ?? []), ...ids])];
  Object.assign(out, review.replace);
  // REVIEWED_ON is the date of the original lung batch. Later reviews carry their own dates.
  const reviewedOn = typeof review.replace?.asOf === "string" ? review.replace.asOf : REVIEWED_ON;
  out.asOf = e.asOf > reviewedOn ? e.asOf : reviewedOn;
  return out as EntityInput;
}

/** Reviewed ids that matched no input record; the build fails on them (src/data/index.ts). */
export function unappliedFulltextReviews(): string[] {
  return [...byId.keys()].filter((id) => !applied.has(id));
}
