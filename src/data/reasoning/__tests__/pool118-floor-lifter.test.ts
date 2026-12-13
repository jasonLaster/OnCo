import { describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { reviewResultNumbers } from "@/lib/paper-result";
import { corpusYieldReport } from "@/lib/reasoning/ingestion-corpus";
import { reasoningSources } from "../../../../scripts/spike-sources";

const papers = reasoningSources["ingestion-backfill-pool118-floor-lifter-2026-12"];
const g = argumentGraph();
const report = corpusYieldReport();
const expected = [
  ["33729863", "PMC8099394", 2],
  ["33822655", "PMC8099402", 2],
  ["34862247", "PMC8898289", 3],
  ["42229584", "PMC13484932", 5],
] as const;

describe("Pool 118 full-text readings", () => {
  for (const [pmid, pmcid, count] of expected) {
    it(`binds and cites the full-text results for ${pmid}`, () => {
      const paper = report.papers.find(p => p.pmid === pmid);
      expect(paper?.id).toBe(papers[pmid]);
      expect(paper?.score).toBeGreaterThanOrEqual(85);
      const rows = [...g.results].filter(([id, r]) => id.startsWith("p118-") && r.pmid === pmid);
      expect(rows).toHaveLength(count);
      for (const [id, { result }] of rows) {
        expect(result.source.section).toBe("full-text");
        expect(result.source.url).toBe(`https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`);
        expect(result.source.text.length).toBeGreaterThan(0);
        if (!("endpoint" in result)) throw new Error(id);
        expect(result.context?.text).toBeTruthy();
        expect(reviewResultNumbers(result)).toEqual({ missing: [], incompleteContext: [], conflicts: [] });
        expect(g.cohorts.has(result.cohort!)).toBe(true);
        const binding = g.bindings.get(id)!;
        const claim = g.claims.get(id + "-claim")!;
        expect(claim.outcome?.endpoint).toBe(binding.endpoint);
        expect(claim.evidence.map(line => line.result)).toEqual([id]);
        const limits = g.defeatersOn(claim).filter(d => "result" in d.basis && d.basis.result === id);
        expect(limits.length).toBeGreaterThan(0);
        if (pmid !== "42229584") {
          expect(binding.comparatorKind).toBe("none");
          expect(limits.some(d => d.status === "open" && d.id.endsWith("-no-control"))).toBe(true);
        }
      }
    });
  }

  it("keeps progression and survival denominators separate and starts the clock at chemotherapy", () => {
    expect(g.cohorts.get("p118-sem-pfs")).toMatchObject({ n: 1176, containedIn: "p118-sem-os" });
    expect(g.cohorts.get("p118-sem-os")?.n).toBe(1197);
    expect(g.cohorts.get("p118-ns-pfs")).toMatchObject({ n: 9420, containedIn: "p118-ns-os" });
    expect(g.cohorts.get("p118-ns-os")?.n).toBe(9576);
    for (const [id, { result }] of g.results) {
      if (id.startsWith("tgct-igcccg-") || id === "ks-pom-pfs") {
        expect(result).toMatchObject({ timeOrigin: "start-of-treatment" });
      }
    }
  });

  it("keeps retreatment separate from first-course response", () => {
    expect(g.results.get("p118-pom-retreatment")?.result).toMatchObject({
      cohort: "p118-pom-retreated", groups: [{ numerator: 2, denominator: 4 }],
    });
    expect(g.cohorts.get("p118-pom-retreated")).toMatchObject({ n: 4, containedIn: "ks-pom-full" });
  });

  it("chains only the matching SOFT comparisons and preserves the late safety population", () => {
    expect(g.supersededBy("bsurv-soft-dfs")).toBe("p118-soft-dfs-15y");
    expect(g.supersededBy("bsurv-soft-os")).toBe("p118-soft-os-hr");
    expect(g.results.get("p118-soft-dfs-15y")?.result).toMatchObject({
      landmark: { value: 15, unit: "years" }, groups: [{ percent: 70.5 }, { percent: 67 }],
    });
    expect(g.results.get("p118-soft-late-fracture")?.result).toMatchObject({
      cohort: "p118-soft-late", groups: [{ percent: 6.6 }, { percent: 4.2 }],
    });
  });
});
