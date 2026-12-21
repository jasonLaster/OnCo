import { siteContentData } from "@/lib/convex-site";

/**
 * Mechanics of cancer: a curated, ordered atlas from the body's defences to why treatments fail.
 * Each stage names the pathway diagrams that draw it and the terms, technologies, drugs, targets and
 * bottlenecks that act there. Only ids that exist in the corpus are listed; the page resolves them
 * through graph() and skips anything missing, so this file never breaks the build.
 */
export type MechanicsStage = {
  id: string;
  title: string;
  /** Plain-English explanation for a reader with no background. */
  plain: string;
  pathways: string[];
  terms: string[];
  technologies: string[];
  drugs: string[];
  targets: string[];
  bottlenecks?: string[];
  openQuestions: string[];
};

export type MechanicsChapter = { id: string; title: string; plain: string; stages: MechanicsStage[] };

const _data = siteContentData<{
  MECHANICS: MechanicsChapter[];
  MECHANICS_STAGE_COUNT: number;
}>("catalog/mechanics");

export const MECHANICS: MechanicsChapter[] = _data.MECHANICS;
export const MECHANICS_STAGE_COUNT: number = _data.MECHANICS_STAGE_COUNT;
