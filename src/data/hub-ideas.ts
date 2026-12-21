import { siteContentData } from "@/lib/convex-site";

/**
 * Fifty ideas for making OnCo the central hub for the war on cancer.
 * These are product and community ideas, distinct from the scientific ideas in ideas.ts.
 * Status is editorial: shipped | building | planned | proposed.
 */
export type HubIdea = {
  n: number;
  title: string;
  why: string;
  status: "shipped" | "building" | "planned" | "proposed";
  theme: string;
  /**
   * Id of a corpus-health metric (src/lib/health.ts) that measures whether the claim holds. When the metric is
   * below its target, the Roadmap shows the idea as "needs work" with the gauge linked, whatever the status says.
   */
  metric?: string;
};

const _data = siteContentData<{
  hubIdeas: HubIdea[];
  hubIdeas2: HubIdea[];
  hubIdeas3: HubIdea[];
}>("catalog/hub-ideas");

export const hubIdeas: HubIdea[] = _data.hubIdeas;
/** Second roadmap (2026-09-07): 50 ideas to make OnCo better, deeper, more user-friendly, more powerful. */
export const hubIdeas2: HubIdea[] = _data.hubIdeas2;
/** Wave three: total information dominance. Proposed on 8 September 2026. */
export const hubIdeas3: HubIdea[] = _data.hubIdeas3;
