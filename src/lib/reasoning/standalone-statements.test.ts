import { describe, expect, it } from "vitest";
import { namedSlices } from "@/data/reasoning/index";

/**
 * Ensures audited breast / TNBC decision-cited claims and hardened backfill claims
 * stand alone without dangling anaphora or grammar glitches when rendered in a flat
 * Claims viewer feed (see .claude/skills/ingest-oncology-article/SKILL.md).
 */
const DANGLING_PATTERNS: ReadonlyArray<[string, RegExp]> = [
  ["starts with 'The authors'", /^The authors\b/i],
  ["starts with 'In cycle N'", /^In cycle \d/i],
  ["starts with 'In the same'", /^In the same\b/i],
  ["starts with 'Across this cohort'", /^Across this cohort\b/i],
  ["grammar glitch '1 were'", /\b1 were\b/],
  ["informal 'went with'", /\bwent with\b/i],
];

const AUDITED_SLICES = new Set(["tnbc-residual", "breast-radiotherapy"]);
const HARDENED_CLAIM_IDS = new Set([
  "p66-cbc-withdrawal",
  "p66-cbc-cycle-1",
  "p66-cbc-cycle-2",
  "p66-cbc-cycle-3",
  "p66-cbc-cycle-4",
  "p66-cbc-cycle-5",
  "p66-cbc-cycle-6",
  "brt-capecitabine-timing",
  "brt-pembrolizumab-timing",
  "brt-olaparib-timing",
  "capecitabine-association-by-lvi-rcb3-risk",
  "capecitabine-os-residual-tnbc-without-io",
  "capecitabine-benefit-non-basal",
  "capecitabine-with-radiotherapy",
  "capecitabine-effect-carries-over-after-io",
  "capecitabine-dfs-early-tnbc",
  "capecitabine-os-early-tnbc",
  "ctdna-prognosis-bre12-158",
  "irae-rates-real-world",
  "olaparib-with-radiotherapy-skin",
  "pembrolizumab-asia-os",
  "pembrolizumab-asia-safety",
  "axrt-b51-tnbc",
  "her2-tdxd-toxicity",
  "her2-tdm1-os-residual",
  "report-strahan-2025-rfs-hr-capecitabine",
  "report-graciano-colombia-dfs-hr-capecitabine-psm",
  "report-tavares-2026-os-hr-capecitabine",
  "report-ma-henan-dfs-hr-capecitabine-adjusted",
  "report-a-brave-dfs-hr-itt",
  "breastimmune-03-dfs-hr-itt",
  "breastimmune-03-os-hr-itt",
  "breastimmune-03-locoregional-hr-itt",
  "breastimmune-03-metastasis-free-hr-itt",
  "p179-ox-low",
  "wave10h-sysucc-maintenance-dfs",
  "wave10h-pattern-os-claim",
  "p88-pat-brca-dfs",
  "p88-pat-by-grade",
]);

describe("standalone claim statements", () => {
  it("keeps audited TNBC/breast decision-cited and hardened claims self-contained", () => {
    const decisionClaimIds = new Set<string>();
    const collect = (obj: unknown) => {
      if (!obj || typeof obj !== "object") return;
      if (Array.isArray(obj)) {
        obj.forEach(collect);
        return;
      }
      const rec = obj as Record<string, unknown>;
      if (typeof rec.claim === "string") decisionClaimIds.add(rec.claim);
      for (const [k, v] of Object.entries(rec)) {
        if ((k === "claims" || k === "uncertainties") && Array.isArray(v)) {
          for (const id of v) if (typeof id === "string") decisionClaimIds.add(id);
        } else {
          collect(v);
        }
      }
    };

    const issues: string[] = [];
    for (const [sid, cols] of namedSlices) {
      if (AUDITED_SLICES.has(sid)) {
        for (const d of cols.decisions ?? []) collect(d);
      }
    }

    for (const [sid, cols] of namedSlices) {
      for (const c of cols.claims ?? []) {
        const inScope = (AUDITED_SLICES.has(sid) && decisionClaimIds.has(c.id)) || HARDENED_CLAIM_IDS.has(c.id);
        if (!inScope) continue;
        for (const [label, re] of DANGLING_PATTERNS) {
          if (re.test(c.statement)) {
            issues.push(`${sid}/${c.id}: ${label} -> "${c.statement}"`);
          }
        }
      }
    }

    expect(issues).toEqual([]);
  });
});
