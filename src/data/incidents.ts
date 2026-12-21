import { siteContentData } from "@/lib/convex-site";

/**
 * Incident log for the automated feeds and the corpus' currency: what went stale or broke, when it was noticed,
 * and what fixed it. Newest first. Every entry needs a date and a pointer (file, commit or snapshot) that a
 * reader can check. Shown on /status/.
 */
export type Incident = { date: string; feed: string; title: string; detail: string; status: "open" | "resolved"; resolved?: string; ref?: { label: string; url: string } };

const _data = siteContentData<{
  incidents: Incident[];
}>("catalog/incidents");

export const incidents: Incident[] = _data.incidents;
