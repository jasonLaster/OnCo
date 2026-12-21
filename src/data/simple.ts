import { siteSimpleSummaries } from "@/lib/convex-site";

// Unreviewed simplified text; see review track (CONTRIBUTING.md, "Expert review track").
// About a 12-year-old reading age, one or two short sentences, no jargon. Keyed by entity id.
// Loaded from the pinned Convex site dataset (`siteSimpleSummaries`).
export const simple: Record<string, string> = siteSimpleSummaries();
