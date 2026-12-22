import { describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { reviewResultNumbers, type PaperResult } from "@/lib/paper-result";
import { corpusYieldReport } from "@/lib/reasoning/ingestion-corpus";
import { REASONING_BACKFILL_SOURCES } from "../../../../scripts/spike-sources";
import { paperResults } from "@/data/paper-results";

const sources = REASONING_BACKFILL_SOURCES["ingestion-backfill-pool119-floor-lifter-2026-12"];
const graph = argumentGraph();
const report = corpusYieldReport();
// Since the Convex cutover the pool module is no longer replayed (nothing calls its append), so its rows are read
// from the edition: every named full-text row of the paper read from the pool's PMC source.
type Clinical = Extract<PaperResult, { kind: "relative-effect" | "median-time-to-event" |
  "observed-proportion" | "landmark-rate" | "effect-modification-claim" }>;
const poolRows = (pmid: keyof typeof sources) => (paperResults[pmid] as Clinical[]).filter(r =>
  r.id && r.source.section === "full-text" && r.source.url === `https://pmc.ncbi.nlm.nih.gov/articles/${sources[pmid]}/`);
const expected = [
  ["36657089", "colon-adjuvant", 10],
  ["38755585", "ovarian-recurrent", 13],
  ["39972124", "pancreatic-first", 3],
  ["41037308", "prostate-localised", 10],
] as const;

describe("Pool 119 full-text results", () => {
  for (const [pmid, slice, count] of expected) it(`keeps PMID ${pmid} cited in ${slice} and above the yield floor`, () => {
    const rows = poolRows(pmid);
    expect(rows).toHaveLength(count);
    expect(new Set(rows.map(r => r.id)).size).toBe(count);
    const audited = report.papers.find(p => p.pmid === pmid)!;
    expect(audited.slices).toContain(slice);
    expect(audited.score, audited.gaps.join(", ")).toBeGreaterThanOrEqual(88);
    for (const row of rows) {
      const id = row.id!;
      expect(graph.results.get(id)).toMatchObject({ pmid, result: row });
      expect(row.source).toMatchObject({ section: "full-text", url: `https://pmc.ncbi.nlm.nih.gov/articles/${sources[pmid]}/` });
      expect(row.source.text.length).toBeGreaterThan(0);
      expect(row.context?.text.length).toBeGreaterThan(0);
      expect(reviewResultNumbers(row), id).toMatchObject({ missing: [], conflicts: [] });
      expect(graph.cohorts.has(row.cohort!), id).toBe(true);
      expect(graph.bindings.has(id), id).toBe(true);
      const claims = [...graph.claims.values()].filter(c => c.evidence.some(e => e.result === id));
      expect(claims.length, id).toBeGreaterThan(0);
      const claimIds = new Set(claims.map(c => c.id));
      const limits = graph.defeaters.filter(d => "claim" in d.target && claimIds.has(d.target.claim));
      expect(limits.length, id).toBeGreaterThan(0);
      if (row.groupBasis === "measured-characteristic") {
        expect(limits.some(d => d.status === "open" && d.id.endsWith("-no-control")), id).toBe(true);
      }
    }
  });

  it("separates efficacy and toxicity clocks and keeps deaths as observed counts", () => {
    const result = (id: string) => graph.results.get(id)?.result;
    expect(result("pet-salvage-fail")).toMatchObject({ timeOrigin: "post-treatment", estimate: 0.46 });
    expect(result("p119-pet-harm")).toMatchObject({ timeOrigin: "start-of-treatment", estimate: 2.18 });
    expect(result("p119-pet-deaths")).toMatchObject({
      kind: "observed-proportion", followUp: { value: 37, unit: "months" },
      groups: [{ numerator: 1, denominator: 64 }, { numerator: 1, denominator: 64 }],
    });
    expect(result("p119-fox-reoperation")).toMatchObject({
      groups: [{ numerator: 29, denominator: 682 }, { numerator: 25, denominator: 350 }],
    });
    for (const id of ["p119-fox-mmr", "p119-pet-psa"]) {
      expect(result(id)).toMatchObject({ kind: "effect-modification-claim", support: "separate-stratum-tests" });
    }
  });

  it("retains marker order, landmark times and the non-landmark vaccine comparison", () => {
    expect(graph.results.get("p119-lmoca-pdl-hrd")?.result).toMatchObject({
      groups: [{ group: "PD-L1 immune cells below 1%", median: 16.6 }, { group: "PD-L1 immune cells 1% or more", median: 16.5 }],
    });
    for (const row of poolRows("38755585")) {
      expect(row.timeOrigin).toBe("start-of-treatment");
      if (row.kind !== "landmark-rate" || row.landmark === "time-not-stated") continue;
      expect(graph.claims.get(row.id + "-claim")?.statement).toContain("At " + row.landmark.value + " months");
    }
    expect(graph.results.get("p119-vaccine-rfs")?.result).toMatchObject({
      estimate: 0.14, timeOrigin: "surgery", groupBasis: "measured-characteristic", followUp: { value: 3.2, unit: "years" },
    });
  });
});
