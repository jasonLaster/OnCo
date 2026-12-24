import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const mockUseQuery = vi.fn();
vi.mock("convex/react", () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
}));

import { RefutationPreviewSection } from "./RefutationPreviewSection";
import { PaperBackfillSection } from "./PaperBackfillSection";
import {
  buildPrototypeFeedbackDraft,
  formatBackfillValue,
  PAPER_BACKFILL_AUDITED_TIER,
  PAPER_BACKFILL_INFERRED_TIER,
  PAPER_BACKFILL_QUOTED_TIER,
  pmidBucket,
  REFUTATION_PREVIEW_TIER,
  type PaperBackfillRecord,
  type RefutationClaimPreview,
} from "./prototypeFeedback";

describe("Phase 2 research-prototype UI (zero extra Convex reads)", () => {
  beforeEach(() => {
    mockUseQuery.mockReset();
  });

  it("renders RefutationPreviewSection with exact 33.0% P1 tier badge, PubMed source link, Feedback link, and 0 Convex calls", () => {
    const preview: RefutationClaimPreview = {
      negation: "Abemaciclib + fulvestrant does not improve PFS vs fulvestrant.",
      rows: [
        {
          pmid: "38513188",
          tier: "scoped",
          gap: "Different drug of the class (palbociclib). Reported: Median PFS 4.8 vs 4.6 months (HR 1.11).",
        },
      ],
    };

    const html = renderToStaticMarkup(
      <RefutationPreviewSection
        claimId="mhrpos-switch-pfs"
        claimStatement="Abemaciclib plus fulvestrant prolonged PFS."
        initialPreview={preview}
      />,
    );

    expect(mockUseQuery).not.toHaveBeenCalled();
    expect(html).toContain(REFUTATION_PREVIEW_TIER);
    expect(html).toContain("33.0% serious errors, 33/100, in the 24 Dec");
    expect(html).toContain("PMID 38513188");
    expect(html).toContain("https://pubmed.ncbi.nlm.nih.gov/38513188/");
    expect(html).toContain("never alter claim standing, grades, or filter counts");
    expect(html).not.toContain("github.com/jasonLaster/OnCo/issues/new");
    expect(html).toContain('data-feedback-trigger="refutation-preview"');
    expect(html).toContain("Feedback");
  });

  it("renders PaperBackfillSection with Audited/Quoted badges, Table 1 baseline, collapsible Inferred section, and 0 Convex calls", () => {
    const rec: PaperBackfillRecord = {
      pmid: "12966422",
      pmcid: "PMC2376965",
      model: "mistral/mistral-5-flash",
      quotes: [
        "Median follow-up was 36 months and there were 15 deaths.",
        "Male sex | 23 (54.8%) | 27 (60.0%)",
        "66 patients had sufficient tissue for analysis.",
      ],
      quoted: [
        {
          t: "a",
          f: "maturity",
          id: "analysis-1",
          v: { eventsObserved: 15 },
          q: 0,
          a: 1,
        },
        {
          t: "b",
          f: "baseline",
          v: "23/42 (54.8%)",
          q: 1,
          a: 1,
          arm: "Carboplatin and paclitaxel",
          var: "Male sex",
          tbl: "Table 1",
        },
      ],
      inferred: [
        {
          t: "a",
          f: "analysisSet",
          id: "analysis-2",
          v: "evaluable",
          q: 2,
        },
      ],
    };

    const html = renderToStaticMarkup(
      <PaperBackfillSection
        pmid="12966422"
        paperTitle="Sample Phase III Trial"
        entityId="paper-12966422"
        initialRecord={rec}
      />,
    );

    expect(mockUseQuery).not.toHaveBeenCalled();
    expect(html).toContain(PAPER_BACKFILL_AUDITED_TIER);
    expect(html).toContain(PAPER_BACKFILL_QUOTED_TIER);
    expect(html).toContain(PAPER_BACKFILL_INFERRED_TIER);
    expect(html).toContain("15 events observed");
    expect(html).toContain("23/42 (54.8%)");
    expect(html).toContain("never feeds reasoning or Lean");
    expect(html).toContain("https://europepmc.org/article/PMC/PMC2376965");
    expect(html).not.toContain("github.com/jasonLaster/OnCo/issues/new");
    expect(html).toContain('data-feedback-trigger="paper-backfill-quoted"');
    expect(html).toContain('data-feedback-trigger="paper-backfill-baseline"');
    expect(html).toContain('data-feedback-trigger="paper-backfill-inferred"');
  });

  it("truncates long feedback values and quotes to 300 chars and includes zero auth secrets", () => {
    const longText = "x".repeat(500);
    const draft = buildPrototypeFeedbackDraft({
      category: "Paper backfill",
      subjectLabel: "PMID 12966422",
      subjectId: "paper-12966422",
      path: "maturity",
      tier: PAPER_BACKFILL_INFERRED_TIER,
      pmid: "12966422",
      value: longText,
      quote: longText,
    });
    expect(draft.surface).toBe("paper-backfill");
    expect(draft.recordId).toBe("paper-12966422");
    expect(draft.pmid).toBe("12966422");
    expect(draft.displayedValue).toBe("x".repeat(300));
    expect(draft.quote).toBe("x".repeat(300));
    expect(JSON.stringify(draft)).not.toMatch(/token|secret|key=/i);
  });

  it("formats structured backfill values and computes deterministic PMID buckets", () => {
    expect(formatBackfillValue("followUp", { statistic: "median", time: { value: 43, scale: "months" } })).toBe(
      "median 43 months",
    );
    expect(formatBackfillValue("maturity", { eventsObserved: 15, final: true })).toBe(
      "15 events observed · final analysis",
    );
    expect(pmidBucket("12966422")).toBe("22");
    expect(pmidBucket("99990005")).toBe("05");
  });

  it("renders a single Quoted from paper badge when baseline rows are not all audited", () => {
    const rec: PaperBackfillRecord = {
      pmid: "12966422",
      quotes: ["Male sex | 23 (54.8%)"],
      quoted: [
        {
          t: "b",
          f: "baseline",
          v: "23/42 (54.8%)",
          q: 0,
          arm: "Arm A",
          var: "Male sex",
        },
      ],
      inferred: [],
    };
    const html = renderToStaticMarkup(
      <PaperBackfillSection pmid="12966422" initialRecord={rec} />,
    );
    const quotedMatches = html.match(new RegExp(PAPER_BACKFILL_QUOTED_TIER, "g")) ?? [];
    expect(quotedMatches).toHaveLength(1);
    expect(html).not.toContain(`>${PAPER_BACKFILL_AUDITED_TIER}<`);
  });

  it("mounts PaperBackfillSection only in PaperOverview and once in TrialOverview (never in Drug/Target/Institution)", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const src = fs.readFileSync(path.resolve(__dirname, "EntityDossier.tsx"), "utf8");
    const mounts = src.match(/<PaperBackfillSection\b/g) ?? [];
    expect(mounts).toHaveLength(2);
  });
});
