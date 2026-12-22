import { describe, expect, it } from "bun:test";
import {
  buildBackfillProvenanceRows,
  buildBackfillSidecarRows,
  syncBackfillToConvex,
} from "./backfill-sync";
import { buildSchemaCatalog } from "./schema-catalog";
import type { RpcClient } from "./client";

describe("backfill-sync", () => {
  it("builds deterministic sidecar and provenance rows and diffs against Convex", async () => {
    const sidecars = buildBackfillSidecarRows([
      {
        pmid: "28564564",
        pmcid: "PMC5500001",
        model: "mistral/mistral-5-flash",
        effort: "low",
        entries: [
          {
            target: "analysis",
            id: "a1",
            field: "timeOrigin",
            value: "randomization",
            basis: "quoted",
            quote: "measured from randomization",
          },
          {
            target: "analysis",
            id: "a2",
            field: "analysisSet",
            value: "intention-to-treat",
            basis: "inferred",
            quote: "all randomized patients",
          },
        ],
      },
    ]);
    expect(sidecars).toHaveLength(1);
    expect(sidecars[0]).toMatchObject({
      pmid: "28564564",
      entryCount: 2,
      quotedCount: 1,
    });

    const prov = buildBackfillProvenanceRows([
      {
        pmid: "28564564",
        target: "analysis",
        id: "a1",
        fields: ["timeOrigin"],
        model: "mistral/mistral-5-flash",
        effort: "low",
        audit: "full",
        auditModel: "claude-sonnet-5-6",
        date: "2026-12-22",
      },
    ]);
    expect(prov).toHaveLength(1);
    expect(prov[0]).toMatchObject({
      pmid: "28564564",
      target: "analysis",
      entryId: "a1",
      audit: "full",
      auditModel: "claude-sonnet-5-6",
    });

    const calls: Array<{ op: string; args: unknown }> = [];
    const client = Object.assign(
      async (op: string, args: unknown) => {
        calls.push({ op, args });
        if (op === "siteHashes") return { rows: [], isDone: true, continueCursor: "" };
        return { ok: true };
      },
      { endpoint: "/mirror", site: "http://127.0.0.1:3211" },
    ) as unknown as RpcClient;

    const dry = await syncBackfillToConvex({
      client,
      sidecarsDir: "/nonexistent-dir-for-test",
      provenanceFile: "/nonexistent-file-for-test",
      apply: false,
    });
    expect(dry.apply).toBe(false);
    expect(dry.backfillSidecars.total).toBe(0);
    expect(calls.every(c => c.op === "siteHashes")).toBe(true);
  });
});

describe("schema-catalog", () => {
  it("computes live corpus usage counts across entities, results, claims, defeaters and Situation dimensions", () => {
    const snap = buildSchemaCatalog({
      entities: [
        { kind: "drug", status: "approved" },
        { kind: "trial", status: "completed" },
        { kind: "drug", status: "approved" },
      ],
      paperResults: [
        { kind: "relative-effect", groupBasis: "assigned-treatment", timeOrigin: "randomization" },
        { kind: "landmark-rate", groupBasis: "single-group", timeOrigin: "surgery" },
      ],
      claims: [
        {
          kind: "effect",
          situation: { cancer: "breast-cancer", receptorStatus: ["triple-negative"] },
          outcome: { endpoint: "overall-survival" },
          evidence: [{ inference: "randomized-comparison" }],
          assumptions: [{ kind: "effect-homogeneity" }],
        },
      ],
      bindings: [
        { endpoint: "overall-survival", population: { receptorStatus: ["triple-negative"], phase: ["post-neoadjuvant"] } },
      ],
      cohorts: [{ id: "c1" }],
      defeaters: [{ kind: "undercutting", status: "open" }],
      decisionModels: [{ id: "m1" }],
      backfillSidecars: 612,
      backfillProvenance: 22194,
      generatedAt: "2026-12-22T00:00:00.000Z",
    });

    expect(snap.usage.kinds).toEqual({ drug: 2, trial: 1 });
    expect(snap.usage.statuses).toEqual({ approved: 2, completed: 1 });
    expect(snap.usage.paperResultKinds).toEqual({ "relative-effect": 1, "landmark-rate": 1 });
    expect(snap.usage.endpoints).toEqual({ "overall-survival": 2 });
    expect(snap.usage.situationDimensions).toEqual({ receptorStatus: 2, phase: 1 });
    expect(snap.usage.inferences).toEqual({ "randomized-comparison": 1 });
    expect(snap.usage.transferKinds).toEqual({ "effect-homogeneity": 1 });
    expect(snap.usage.defeaterKinds).toEqual({ undercutting: 1 });
    expect(snap.usage.defeaterStatuses).toEqual({ open: 1 });
    expect(snap.totals.backfillSidecars).toBe(612);
    expect(snap.totals.backfillProvenance).toBe(22194);
  });
});
