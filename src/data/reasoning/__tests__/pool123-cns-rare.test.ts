import { describe, expect, it } from "vitest";
import { REASONING_SOURCES } from "../../../../scripts/spike-sources";
import { argumentGraph } from "@/data/reasoning";
import { reviewResultNumbers } from "@/lib/paper-result";
import { corpusYieldReport } from "@/lib/reasoning/ingestion-corpus";

const batch = REASONING_SOURCES["ingestion-backfill-pool123-cns-rare-2026-12"];
const papers = [
  ["30419129", "PMC6439562", "thyroid-treatment", 6],
  ["32767735", "PMC7754490", "thyroid-treatment", 6],
  ["34009369", "PMC8277199", "thyroid-treatment", 7],
  ["33479225", "PMC7819999", "soft-tissue-sarcoma", 7],
] as const;

describe("Pool 123 full-text diagnostic studies", () => {
  const graph = argumentGraph();
  const report = corpusYieldReport();

  it("registers exactly the four reviewed papers", () => {
    expect(Object.keys(batch).sort()).toEqual(papers.map(([pmid]) => pmid).sort());
  });

  for (const [pmid, pmcid, slice, count] of papers) {
    it(`cites every result with its assay and open clinical limitation for PMID ${pmid}`, () => {
      const audit = report.papers.find(p => p.pmid === pmid)!;
      expect(audit.slices).toContain(slice);
      expect(audit.score).toBeGreaterThanOrEqual(85);
      expect([audit.resultsCount, audit.boundCount, audit.citedInClaimsCount]).toEqual([count, count, count]);
      expect(batch[pmid]).toHaveLength(count);
      for (const row of batch[pmid]) {
        if (row.kind !== "observed-proportion" && row.kind !== "reported-percentage") throw new Error(row.kind);
        const result = row.id!;
        expect(graph.results.get(result)).toEqual({ pmid, result: row });
        expect(row.source.section).toBe("full-text");
        expect(row.source.url).toBe(`https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`);
        expect(row.source.location).toBeTruthy();
        expect(row.context?.text).toBeTruthy();
        expect(row.context?.location).toBeTruthy();
        expect(reviewResultNumbers(row)).toEqual({ missing: [], incompleteContext: [], conflicts: [] });
        expect(row.endpointType).toBe("biomarker");
        expect(graph.cohorts.get(row.cohort!)?.n).toBeGreaterThan(0);
        expect(graph.bindings.get(result)?.assay).toContain(row.endpoint);
        const claim = graph.claims.get(result + "-claim")!;
        expect(claim.evidence).toMatchObject([{ result, direction: "supports", inference: "rate-description" }]);
        expect(graph.lineGaps(claim, claim.evidence[0])).toEqual([]);
        expect(graph.defeatersOn(claim.id)).toContainEqual(expect.objectContaining({
          status: "open", kind: "undercutting", basis: { result },
          statement: expect.stringContaining("no concurrent treatment control"),
        }));
      }
    });
  }

  const row = (id: string) => graph.results.get("p123-" + id)!.result;

  it("keeps the all-negative denominator separate from the primary ThyroSeq subset", () => {
    expect(row("thyro-missed")).toMatchObject({ cohort: "p123-thyro", groups: [{ numerator: 5, denominator: 152 }] });
    expect(row("thyro-primary-npv")).toMatchObject({ cohort: "p123-thyro-primary", groups: [{ percent: 97 }] });
  });

  it("keeps the MPTX observed column and preserves the prose disagreement", () => {
    expect(row("mptx-sensitivity")).toMatchObject({
      groups: [{ percent: 93, confidenceInterval: { levelPercent: 95, lower: 82, upper: 98 } }],
      sourceConflict: { text: expect.stringContaining("High sensitivity (95%)") },
    });
    expect(row("mptx-moderate")).toMatchObject({ groups: [{ percent: 30, confidenceInterval: { lower: 17, upper: 44 } }] });
  });

  it("counts carcinoma separately from NIFTP in excised RET fusion nodules", () => {
    expect(row("fusion-ret")).toMatchObject({ groups: [{ numerator: 6, denominator: 7 }], analysisUnit: "lesions" });
  });

  it("partitions the validation series and the discordant cases at their own denominators", () => {
    const counts = (keys: string[], denominator: number) => keys.map(key => {
      const result = row(key);
      if (result.kind !== "observed-proportion") throw new Error(result.kind);
      expect(result.groups[0].denominator).toBe(denominator);
      return result.groups[0].numerator;
    });
    expect(counts(["sarcoma-matched", "sarcoma-discordant", "sarcoma-unclassified"], 428)).toEqual([263, 59, 106]);
    expect(counts(["discordant-revised", "discordant-unresolved", "discordant-retained"], 59)).toEqual([29, 26, 4]);
    expect(graph.cohorts.get("p123-discordant")?.containedIn).toBe("p123-sarcoma");
  });
});
