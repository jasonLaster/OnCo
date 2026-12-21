/**
 * Combination proposals: cells of the modular-drug permutation space where both components are validated
 * but no corpus drug combines them, ranked and searched for public evidence. Hypotheses for research, not
 * medical advice. Generated on 2026-09-23 by the method in docs/OPEN-PIPELINE.md; edit by pull request, keeping
 * every evidence quote verbatim from a source fetched with status 200.
 *
 * Score = burden (0-40, from GLOBOCAN world deaths over the listed cancers; GLOBOCAN 2024 since 3 November 2026, when
 * six burdens rose by one point, and the cut scores below are the 2022 ones) + validation of each
 * component (approved 15, phase-3 10, phase-2 7, phase-1/2 5) + plausibility (0-30, hand-assigned, reason in
 * plausibilityNote). The top 60 of 65 scored candidates ship; those cut: adc-cd30-top1 (58), deg-androgen-receptor-vhl (58), deg-brd4-cereblon (57), deg-btk-vhl (57), rl-sstr2-yttrium-90 (46).
 */
import { siteContentData } from "@/lib/convex-site";
import type { CombinationIdeaInput } from "@/lib/schema";

const _data = siteContentData<{
  combinationIdeas: CombinationIdeaInput[];
}>("catalog/combination-ideas");

export const combinationIdeas: CombinationIdeaInput[] = _data.combinationIdeas;
