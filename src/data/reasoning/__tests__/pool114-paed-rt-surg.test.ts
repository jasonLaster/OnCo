import { describe, expect, it } from "vitest";
import { REASONING_SOURCES } from "../../../../scripts/spike-sources";
import { paperResults } from "@/data/paper-results";
import { argumentGraph } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import { reviewResultNumbers } from "@/lib/paper-result";
import { corpusYieldReport } from "@/lib/reasoning/ingestion-corpus";

const sources = REASONING_SOURCES["ingestion-backfill-pool114-paed-rt-surg-2026-12"];
const g = argumentGraph();
const report = corpusYieldReport();

describe("Pool 114 paediatric and diagnostic full texts", () => {
  for (const [pmid, count] of [
    ["25047029", 3], ["38771986", 6],
  ] as const) it(`keeps every result for PMID ${pmid} grounded and cited`, () => {
    const { pmcid, doi } = sources[pmid];
    const paper = graph().kind("paper").find(p => (p.pmid ?? p.pubmedIndex?.pmid) === pmid);
    expect(paper?.doi?.toLowerCase()).toBe(doi);
    expect(paper?.reportedResults).toEqual(paperResults[pmid]);
    const audit = report.papers.find(p => p.pmid === pmid);
    expect(audit).toMatchObject({ resultsCount: count, boundCount: count, citedInClaimsCount: count });
    expect(audit?.score).toBeGreaterThanOrEqual(85);
    for (const row of paperResults[pmid]) {
      if (!("endpoint" in row) || !row.id || !row.cohort || !row.context) throw new Error("Incomplete result " + pmid);
      expect(row.source).toMatchObject({ section: "full-text", url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/` });
      expect(row.context.text).not.toEqual(row.source.text);
      expect(reviewResultNumbers(row), row.id).toEqual({ missing: [], incompleteContext: [], conflicts: [] });
      expect(g.results.get(row.id)?.pmid).toBe(pmid);
      expect(g.cohorts.has(row.cohort)).toBe(true);
      const claim = g.claims.get(row.id + "-claim")!;
      expect(claim.evidence).toMatchObject([{ result: row.id, direction: "supports" }]);
      expect(g.bindings.get(row.id)).toMatchObject({ endpoint: claim.outcome!.endpoint, population: claim.situation });
      expect(g.defeatersOn(claim.id)).toContainEqual(expect.objectContaining({
        basis: { result: row.id }, status: "open",
        ...("groupBasis" in row && row.groupBasis === "single-group" && { id: row.id + "-no-control" }),
      }));
    }
  });

  it("separates all treated children from the subset given the added receptor", () => {
    // The zero comes from the explicit absence of DLTs across the trial.
    // Dose level 0 and the absence of CRS in that smaller group are distinct.
    expect(g.results.get("p114-gail-dlt")?.result).toMatchObject({
      groups: [{ numerator: 0, denominator: 11 }],
      source: { text: expect.stringMatching(/^The 11 patients received .* No DLTs were observed /) },
    });
    expect(g.results.get("p114-gail-crs-severe")?.result).toMatchObject({
      adverseEventGrade: { minimum: 4, maximum: 4 }, groups: [{ numerator: 1, denominator: 8 }],
    });
    expect(g.results.get("p114-gail-mri-pr")?.result).toMatchObject({
      assessment: "At six weeks", groups: [{ numerator: 1, denominator: 8 }],
    });
  });

  it("keeps histone status prognostic and the unspecified survival clock explicit", () => {
    expect(g.results.get("p114-dipg-k27m-os")?.result).toMatchObject({
      timeOrigin: "not-stated", groupBasis: "measured-characteristic", adjustment: "adjusted",
      estimate: 2.8, confidenceInterval: { lower: 1.35, upper: 5.78 }, hypothesisTest: { pValue: 0.006 },
    });
    expect(g.claims.get("p114-dipg-k27m-os-claim")?.evidence[0].inference).toBe("prognostic-association");
  });
});
