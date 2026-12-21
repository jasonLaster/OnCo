/**
 * Writing published alongside the Explorer. Each entry links to a page that lives elsewhere, either another route
 * of this site (a standalone report under public/reports) or another site. Add new pieces at the top.
 */
export interface BlogPost {
  slug: string;
  title: string;
  summary: string;
  /** Who published it: "OnCo" for pieces on this site, otherwise the other site's name. */
  source: string;
  /** ISO date the piece went public. */
  date: string;
  href: string;
  /** True when the piece is on another site and opens in a new tab. */
  external?: boolean;
  /** What kind of piece it is, as one short label. */
  kind: string;
}

export const BLOG_POSTS: readonly BlogPost[] = [
  {
    slug: "adc-target-design",
    title: "Does better ADC target design lead to better clinical outcomes?",
    summary:
      "A visual guide to antibody-drug conjugates, from head-to-head trials to what patients report. Open a result to see the study, its limits and the original publication.",
    source: "OnCo",
    date: "2026-12-18",
    href: "/reports/targets",
    kind: "Evidence review",
  },
];

export function formatBlogDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d)).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
