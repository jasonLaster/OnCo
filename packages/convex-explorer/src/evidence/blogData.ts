import { CLAUDE_CONJECTURE_LEAN_BODY } from "./blogPosts/claudeConjectureLean";
import { NOVOGAIA_GAIA_ID_BODY } from "./blogPosts/novogaiaGaiaId";
import { SCHEMA_V3_LEAN_FOLLOWUP_BODY } from "./blogPosts/schemaV3LeanFollowup";

/**
 * Writing published alongside the Explorer. Entries with a `body` render natively at `/blog/<slug>`
 * with full Markdown and LaTeX math (KaTeX) support; entries without `body` link to another route
 * (such as a standalone report under public/reports) or another site. Add new pieces at the top.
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
  /** Optional Markdown + LaTeX article body for native `/blog/<slug>` posts. */
  body?: string;
}

export const BLOG_POSTS: readonly BlogPost[] = [
  {
    slug: "schema-v3-backfill-and-lean-certificates",
    title: "From Refutation Audit to Advisory Lean 4 Certificates: Schema v3, Backfill, and What Did Not Work",
    summary:
      "A follow-up to our Claude Conjecture 01 post: unifying Schema v3 across evals, Ask and Explorer (and the paired eval that missed its floor), backfilling 1,718 papers, staging scripted trial specs, checking all 77 decision models with advisory Lean 4 certificates (R1 to R11), a scratch eligibility proof, first results on the 437-claim search queue, and how we track parallel workstreams in the portfolio app.",
    source: "OnCo",
    date: "2026-12-22",
    href: "/blog/schema-v3-backfill-and-lean-certificates",
    kind: "Engineering & reasoning",
    body: SCHEMA_V3_LEAN_FOLLOWUP_BODY,
  },
  {
    slug: "novogaia-gaia-id-benchmarking-calibration-lessons",
    title: "What Novogaia's Gaia-ID & CASMI 2026 Process Taught Us About Benchmarking, Retrieval, and Calibration in OnCo",
    summary:
      "A deep dive into Novogaia's Gaia-02 / Gaia-ID architecture and leakage-audited CASMI 2026 and MassSpecGym v1.5 evaluation methodology, what holding that mirror up to OnCo's 25 eval suites and Ask pipeline exposed, and five concrete upgrades we can adopt.",
    source: "OnCo",
    date: "2026-12-22",
    href: "/blog/novogaia-gaia-id-benchmarking-calibration-lessons",
    kind: "Engineering & evaluation",
    body: NOVOGAIA_GAIA_ID_BODY,
  },
  {
    slug: "claude-conjecture-lean-refutation-audit",
    title: "What a Lean 4 Proof of Claude Conjecture 01 Taught Us About OnCo's Argument Graph",
    summary:
      "A deep dive into Tuomo Kiiskinen's zero-axiom Lean 4 refutation audit, what applying it to OnCo exposed (83% of assertable effect claims unchallenged), the deterministic refutation audit we shipped, how it connects to Schema V3, and what a next-gen Lean-backed OnCo could verify.",
    source: "OnCo",
    date: "2026-12-21",
    href: "/blog/claude-conjecture-lean-refutation-audit",
    kind: "Engineering & reasoning",
    body: CLAUDE_CONJECTURE_LEAN_BODY,
  },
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

export function findBlogPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find(post => post.slug === slug);
}

export function formatBlogDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d)).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
