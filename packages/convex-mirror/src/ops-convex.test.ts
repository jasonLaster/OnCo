import { expect, test } from "bun:test";
import { ingest, spend } from "../convex/opsConvex.js";
import { summarize } from "../../../scripts/convex-spend";
import { dailyRows, FIXED_AT, parseInsights, recentPace, sampleLogs } from "./convex-usage";

const NOW = Date.parse("2026-12-22T20:00:00.000Z");
const row = (day: string, gb: number) => ({ day, source: "ci", downloads: 1, bytes: gb * 1e9 });

test("month to date plus the recent rate over the days left", () => {
  const s = spend([row("2026-11-30", 1000), row("2026-12-20", 10), row("2026-12-22", 20)], NOW);
  expect(s.today).toBe("2026-12-22");
  expect(s.todayUsd).toBeCloseTo(6.4);
  expect(s.monthUsd).toBeCloseTo(9.6);
  // 20, 0 and 10 GB over three days, then nine days left in December.
  expect(s.projectedUsd).toBeCloseTo(9.6 + 3.2 * 9);
  expect(s.overPace).toBe(false);
  expect(spend([row("2026-12-22", 100)], NOW).overPace).toBe(true);
  expect(spend([], NOW).projectedUsd).toBe(0);
});

test("publish read-backs and the Explorer sync are their own sources", () => {
  const at = new Date(NOW).toISOString();
  const rows = dailyRows([
    { at, source: "publish", bytes: 5 }, { at, source: "publish", bytes: 7 }, { at, source: "explorer-sync", bytes: 3 },
    { at: "2026-11-01T00:00:00.000Z", source: "ci", bytes: 9 },
  ], ["2026-12-22"]);
  expect(rows).toEqual([
    { day: "2026-12-22", source: "publish", downloads: 2, bytes: 12 },
    { day: "2026-12-22", source: "explorer-sync", downloads: 1, bytes: 3 },
  ]);
  expect(summarize([{ at, source: "publish", bytes: 1e9 }], ["2026-12-22"])[0].bySource.publish.downloads).toBe(1);
});

test("log sample totals measured database reads and keeps only function names", () => {
  const line = (identifier: string, io: number, t: number, cached = false) => JSON.stringify({
    kind: "Completion", identifier, timestamp: t, cachedResult: cached, returnBytes: "10",
    usageStats: { databaseIoReadBytes: io }, logLines: ["secret"],
  });
  const sample = sampleLogs(["Watching logs...", line("publicExport:page", 300, 100), line("publicExport:page", 100, 160),
    line("explorer:overview", 0, 130, true), line("POST /mirror", 50, 120)].join("\n"));
  expect(sample.functions).toEqual([{ name: "publicExport:page", calls: 2, cached: 0, ioBytes: 400, returnBytes: 20 }]);
  expect(sample.window?.executions).toBe(3);
  expect(JSON.stringify(sample)).not.toContain("secret");
  expect(parseInsights('notice\n{"insights":[{"kind":"bytesReadLimit","functionId":"explorer.js:entityHashes","count":51}]}'))
    .toEqual([{ name: "explorer:entityHashes", kind: "bytesReadLimit", count: 51 }]);
});

test("ingest keeps the larger daily figure and refuses anything but a function name", async () => {
  const stored: Record<string, unknown>[] = [];
  const ctx = { db: {
    query: () => ({ withIndex: (_: string, pick: (q: unknown) => unknown) => {
      const want: Record<string, unknown> = {};
      const q = { eq: (k: string, v: unknown) => ((want[k] = v), q) };
      pick(q);
      return { unique: async () => stored.find((r) => Object.entries(want).every(([k, v]) => r[k] === v)) ?? null };
    } }),
    insert: async (_: string, value: Record<string, unknown>) => void stored.push({ ...value, _id: stored.length }),
    replace: async (id: number, value: Record<string, unknown>) => void (stored[id] = { ...value, _id: id }),
  } };
  const run = (args: unknown) => (ingest as unknown as { _handler: (c: unknown, a: unknown) => Promise<number> })._handler(ctx, args);
  expect(await run({ days: [row("2026-12-22", 2)] })).toBe(1);
  expect(await run({ days: [row("2026-12-22", 1)] })).toBe(0);
  expect(stored[0].bytes).toBe(2e9);
  await expect(run({ snapshot: { collectedAt: new Date(NOW).toISOString(), ci: true, window: null,
    functions: [{ name: "/Users/someone/file", calls: 1, cached: 0, ioBytes: 1, returnBytes: 1 }], insights: [] } }))
    .rejects.toThrow("Invalid function name");
});

test("recent pace starts at the fix, then covers the last day", () => {
  const at = (iso: string) => ({ at: iso, source: "ci" as const, bytes: 1 });
  const downloads = [at("2026-12-22T17:00:00.000Z"), at("2026-12-22T19:00:00.000Z"), at("2026-12-23T19:00:00.000Z")];
  expect(recentPace(downloads, NOW)).toEqual({ from: FIXED_AT, bytes: 1 });
  expect(recentPace(downloads, Date.parse("2026-12-23T20:00:00.000Z"))).toEqual({ from: "2026-12-22T20:00:00.000Z", bytes: 1 });
});
