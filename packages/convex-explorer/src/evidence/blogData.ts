import { DISCOUNTING_BODY } from "./blogPosts/discounting";
import { CLAUDE_CONJECTURE_LEAN_BODY } from "./blogPosts/claudeConjectureLean";
import { DEVELOPING_GUIDELINES_FOR_CLAIMS_BODY } from "./blogPosts/developingGuidelinesForClaims";
import { NOVOGAIA_GAIA_ID_BODY } from "./blogPosts/novogaiaGaiaId";
import { REASONING_FOUNDATIONS_EDITIONS_73_BODY } from "./blogPosts/reasoningFoundationsAndEditions73";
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
    slug: "discounting-evidence",
    title: "Does OnCo discount evidence too much?",
    summary: "A small subgroup can lower confidence in a whole trial. A delay in progression can hide shorter survival. An AI review of Edition 76 asks how to fix both mistakes.",
    source: "OnCo",
    date: "2026-12-24",
    href: "/blog/discounting-evidence",
    kind: "Evidence review",
    body: DISCOUNTING_BODY,
  },
  {
    slug: "developing-guidelines-for-claims",
    title: "Developing guidelines for claims",
    summary:
      "A draft guide for expert review on what makes an OnCo claim useful in a clinical conversation: a source-fidelity gate, four graded questions across 35 Edition 76 examples, where three AI graders disagreed, and open questions for clinicians, statisticians, and patient advocates.",
    source: "OnCo",
    date: "2026-12-24",
    href: "/blog/developing-guidelines-for-claims",
    kind: "Draft guide",
    body: DEVELOPING_GUIDELINES_FOR_CLAIMS_BODY,
  },
  {
    slug: "checked-trial-rules-safety-profiles-and-edition-73",
    title: "Toward formal oncology, part 3: initial signs of life",
    summary:
      "Given a fictional patient's notes, can the reasoning engine notice the one line that changes what a real trial can tell them? Six concrete catches, the misses beside them, the 2% audit bar, over one million Lean-vs-TypeScript checks, and a 42-fault scorecard across 21 fictional charts.",
    source: "OnCo",
    date: "2026-12-24",
    href: "/blog/checked-trial-rules-safety-profiles-and-edition-73",
    kind: "Engineering & reasoning",
    body: REASONING_FOUNDATIONS_EDITIONS_73_BODY,
  },
  {
    slug: "schema-v3-backfill-and-lean-certificates",
    title: "Toward formal oncology, part 2: unifying the corpus under Schema v3",
    summary:
      "A follow-up to our Claude Conjecture 01 post: unifying Schema v3, backfilling 1,718 papers, checking all 77 decision models with advisory Lean 4 certificates, and testing a cheaper refutation search pipeline, plus the misses, limits, and how we track parallel workstreams.",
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
    title: "Toward formal oncology, part 1: learning from the formalisation of Claude Conjecture 01",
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
