import type { PaperInput, TrialInput } from "@/lib/schema";
import records from "./papers-fulltext-colorectal.json";
import curated from "./papers-fulltext-colorectal-supplements.json";
import registry from "./fulltext-colorectal-trials.json";
import facts from "./fulltext-colorectal-trial-facts.json";

/**
 * Colorectal cancer papers read in full (December 2026): organ preservation and treatment sequencing in rectal
 * cancer, the duration of adjuvant chemotherapy and follow-up in colon cancer, ctDNA after surgery and for choosing
 * anti-EGFR rechallenge, and later-line treatment of metastatic disease. Reported results are keyed by PubMed id in
 * paper-results-colorectal.json; every figure was read from the article and is checked against the sentence it came
 * from (src/lib/paper-result.test.ts).
 */
export const papersFulltextColorectal = records as unknown as PaperInput[];

/** What the full texts add to paper records another file owns. */
export const colorectalPaperSupplements = curated as unknown as ({ id: string } & Record<string, unknown>)[];

/**
 * Allocation, arms and planned sample size as the papers state them, each read from the article. Merged onto the
 * registry records below and, for trials the corpus already held, applied as supplements
 * (./spikes/colorectal-fulltext-papers.ts).
 */
type Facts = Record<string, { allocation?: unknown; arms?: unknown; sampleSize?: unknown; sourcePmids: string[] }>;
export const colorectalTrialFacts = facts as unknown as Facts;

/**
 * Registry-only records for trials these papers report and the corpus did not hold, generated from the
 * ClinicalTrials.gov API v2 on 2026-12-10: no outcomes, which live on the papers.
 */
export const colorectalParentTrials = (registry as unknown as TrialInput[]).map(t => {
  const stated = colorectalTrialFacts[t.id];
  if (!stated) return t;
  const { sourcePmids: _, ...f } = stated;
  return { ...t, ...f } as TrialInput;
});
