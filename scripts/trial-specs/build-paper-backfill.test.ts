import { describe, expect, it } from "vitest";
import {
  buildPaperBackfillShards,
  pmidBucket,
  type ProvenanceLine,
  type RawBackfillSidecar,
} from "./build-paper-backfill";

describe("buildPaperBackfillShards", () => {
  it("shards by PMID bucket, deduplicates quotes, marks audited quoted entries, and separates inferred entries", () => {
    const sidecars: RawBackfillSidecar[] = [
      {
        pmid: "12966422",
        pmcid: "PMC2376965",
        model: "mistral/mistral-5-flash",
        entries: [
          {
            target: "analysis",
            id: "analysis-1",
            field: "maturity",
            value: { eventsObserved: 15 },
            basis: "quoted",
            quote: "Median follow-up was 36 months and there were 15 deaths.",
          },
          {
            target: "baseline",
            variable: "Male sex",
            level: "Male sex",
            arm: "Arm A",
            n: 23,
            percent: 54.8,
            decimals: 1,
            armN: 42,
            table: "Table 1",
            basis: "quoted",
            quote: "Male sex | 23 (54.8%)",
          },
          {
            target: "analysis",
            id: "analysis-2",
            field: "analysisSet",
            value: "evaluable",
            basis: "inferred",
            quote: "Shared inferred quote across two entries.",
          },
          {
            target: "analysis",
            id: "analysis-3",
            field: "analysisSet",
            value: "evaluable",
            basis: "inferred",
            quote: "Shared inferred quote across two entries.",
          },
        ],
      },
      {
        pmid: "99990005",
        entries: [], // Empty sidecar should not appear in index
      },
    ];

    const provenance: ProvenanceLine[] = [
      {
        pmid: "12966422",
        target: "analysis",
        id: "analysis-1",
        fields: ["maturity"],
        audit: "full",
        auditModel: "claude-sonnet-5-6",
      },
      {
        pmid: "12966422",
        target: "baseline",
        fields: ["baseline"],
        audit: "full",
        auditModel: "claude-sonnet-5-6",
      },
    ];

    const { index, shards } = buildPaperBackfillShards(sidecars, provenance, {
      generatedAt: "2026-12-23T00:00:00.000Z",
    });

    expect(index.paperCount).toBe(1);
    expect(index.totalQuoted).toBe(2);
    expect(index.totalInferred).toBe(2);
    expect(index.totalEntries).toBe(4);
    expect(index.auditedQuotedCount).toBe(2);
    expect(index.papers["12966422"]).toEqual([2, 2]);
    expect(index.papers["99990005"]).toBeUndefined();

    const bucket = pmidBucket("12966422");
    expect(bucket).toBe("22");
    const rec = shards[bucket]?.["12966422"];
    expect(rec).toBeDefined();
    // 4 entries share 3 unique quotes (2 inferred entries deduplicated to 1 quote)
    expect(rec?.quotes).toHaveLength(3);
    expect(rec?.quoted).toHaveLength(2);
    expect(rec?.inferred).toHaveLength(2);
    expect(rec?.quoted.every(e => e.a === 1)).toBe(true);
    expect(rec?.inferred.every(e => e.a === undefined)).toBe(true);
    expect(rec?.inferred[0]?.q).toBe(rec?.inferred[1]?.q);
    expect(rec?.quoted[1]).toMatchObject({
      t: "b",
      f: "baseline",
      v: "23/42 (54.8%)",
      arm: "Arm A",
      var: "Male sex",
      tbl: "Table 1",
      a: 1,
    });
  });
});
