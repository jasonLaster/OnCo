import { describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { paperResults } from "@/data/paper-results";
import { reviewResultNumbers } from "@/lib/paper-result";
import { corpusYieldReport } from "@/lib/reasoning/ingestion-corpus";
import { FULLTEXT_SOURCES } from "../../../../scripts/spike-sources";

const sources = FULLTEXT_SOURCES["ingestion-backfill-pool117-prevention-supportive-2026-12"];
const counts: Record<string, number> = { "30415629": 10, "30221595": 13, "36477032": 7, "39085400": 10 };
const g = argumentGraph();
const result = (key: string) => g.results.get("p117-" + key)?.result;

describe("Pool 117 prevention, screening and molecular basket trials", () => {
  it("adds four previously empty papers with complete wiring and at least 85 points each", () => {
    const report = corpusYieldReport();
    expect(Object.keys(sources).sort()).toEqual(Object.keys(counts).sort());
    for (const [pmid, n] of Object.entries(counts)) {
      const paper = report.papers.find(p => p.pmid === pmid);
      expect(paper, pmid).toMatchObject({ resultsCount: n, citableCount: n, boundCount: n, citedInClaimsCount: n });
      expect(paper?.score, pmid).toBeGreaterThanOrEqual(85);
      expect(report.unextractedTrialPapers.some(p => p.pmid === pmid)).toBe(false);
    }
  });

  for (const [pmid, pmcid] of Object.entries(sources)) {
    it(`keeps every result for ${pmid} traceable to ${pmcid} and its clinical limitation`, () => {
      expect(paperResults[pmid]).toHaveLength(counts[pmid]);
      for (const row of paperResults[pmid]) {
        if (!("id" in row && row.id && "cohort" in row && row.cohort && "context" in row && row.context)) {
          throw new Error("Missing result identity, cohort or context for " + pmid);
        }
        const id = row.id;
        expect(id).toMatch(/^p117-/);
        expect(g.results.get(id)?.pmid).toBe(pmid);
        expect(g.cohorts.has(row.cohort)).toBe(true);
        expect(row.source).toMatchObject({ section: "full-text", url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/` });
        expect(row.source.text.length).toBeGreaterThan(0);
        expect(row.context.text.length).toBeGreaterThan(0);
        expect(reviewResultNumbers(row), id).toEqual({ missing: [], incompleteContext: [], conflicts: [] });
        const claim = g.claims.get(id + "-claim");
        expect(claim?.evidence[0]?.result).toBe(id);
        expect(g.bindings.get(id)?.endpoint).toBe(claim?.outcome?.endpoint);
        const limits = g.defeatersOn(id + "-claim");
        expect(limits.some(d => "result" in d.basis && d.basis.result === id)).toBe(true);
        if (pmid === "39085400") {
          expect(g.bindings.get(id)?.comparatorKind).toBe("none");
          expect(claim?.evidence[0]?.inference).toBe("single-arm");
          expect(limits.some(d => d.status === "open" && /no control arm/i.test(d.statement))).toBe(true);
        }
      }
    });
  }

  it("distinguishes the full VITAL mortality analysis from the post hoc exclusion and reuses the ASPREE cohort", () => {
    expect(result("vital-cancer-deaths")).toMatchObject({ estimate: 0.83, analysis: "secondary", hazards: "non-proportional" });
    expect(result("vital-late-deaths")).toMatchObject({ estimate: 0.75, analysis: "post-hoc" });
    expect(result("aspree-mortality")).toMatchObject({ cohort: "p49-asp", analysis: "secondary", estimate: 1.14 });
    expect(result("aspree-cancer")).toMatchObject({ cohort: "p49-asp", analysis: "post-hoc", estimate: 1.31 });
  });

  it("keeps the screening outcomes and MRI subset denominators distinct", () => {
    expect(result("gbg-low-grade")).toMatchObject({ estimate: 0.46, hypothesisTest: { relation: "less-than", pValue: 0.001 } });
    expect(result("gbg-significant")).toMatchObject({ estimate: 0.81, confidenceInterval: { lower: 0.60, upper: 1.10 } });
    expect(result("gbg-negative-mri")).toMatchObject({ groups: [
      { group: "MRI-directed pathway", numerator: 467, denominator: 488 }, { group: "Reference", numerator: 37, denominator: 240 },
    ] });
    expect(g.bindings.get("p117-gbg-deaths")?.endpoint).toBe("early-death");
  });

  it("separates posterior clinical benefit, observed responses and the two survival clocks", () => {
    expect(result("tala-benefit-somatic")).toMatchObject({ kind: "model-estimated-proportion",
      groups: [{ estimatedPercent: 32.5, credibleInterval: { levelPercent: 90, lower: 16.7, upper: 50.3 } }] });
    expect(result("tala-response")).toMatchObject({ kind: "observed-proportion", groups: [{ numerator: 8, denominator: 79 }] });
    expect(result("tala-pfs")).toMatchObject({ unit: "weeks", timeOrigin: "start-of-treatment", groups: [{ median: 9.6 }] });
    expect(result("tala-os")).toMatchObject({ unit: "months", timeOrigin: "start-of-treatment", groups: [{ median: 10.3 }] });
  });
});
