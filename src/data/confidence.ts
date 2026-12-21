import { siteContentData } from "@/lib/convex-site";

/**
 * Named probability estimates for speculative content (ideas and speculative roadmap steps).
 *
 * Keyed by entity id for ideas, and `<roadmapId>#<stepIndex>` for roadmap steps (0-based).
 * `probability` is a [low, high] range that the claim is borne out on roughly a five-year
 * horizon (for ideas: that the hypothesis is confirmed in a well-powered study; for roadmap
 * steps: that the step is reached). These are initial estimates by the OnCo editors on
 * 2026-09-07, meant to be argued with and revised. Later estimates by named contributors
 * should be appended as new entries in `history` rather than overwriting.
 */
export type Confidence = { probability: [number, number]; by: string; on: string; note?: string; history?: Array<{ probability: [number, number]; by: string; on: string; note?: string }> };

const _data = siteContentData<{
  confidence: Record<string, Confidence>;
}>("matrix/confidence");

export const confidence: Record<string, Confidence> = _data.confidence;
