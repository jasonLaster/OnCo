import { siteContentData } from "@/lib/convex-site";

/**
 * Cherry picked ideas: the owner's editorial list for the "Cherry picked" view at /ideas/rankings/?view=cherry-picked.
 *
 * This file is yours to edit. Order is the display order; each entry is an idea id plus one sentence on why it is
 * here. The seed below was chosen by the best combined rank across the four computed views (bang for buck, most
 * important, hardest, closest to reality; see `combinedRank` in src/lib/idea-rankings.ts) and the sentences restate
 * what each idea's own record says. Ids are checked against the corpus by src/lib/idea-rankings.test.ts, so a
 * renamed idea fails the tests rather than silently dropping out of the list.
 */
export type IdeaPick = { id: string; reason: string };

const _data = siteContentData<{
  IDEA_PICKS: readonly IdeaPick[];
}>("catalog/idea-picks");

export const IDEA_PICKS: readonly IdeaPick[] = _data.IDEA_PICKS;
