import { expect, test } from "bun:test";
import { addSample, ingest, period, spend } from "../convex/opsConvex.js";
import { summarize } from "../../../scripts/convex-spend";
import { dailyRows, parseInsights, sampleLogs } from "./convex-usage";

const NOW = Date.parse("2026-12-22T20:00:00.000Z");
const row = (day: string, gb: number) => ({ day, source: "ci", downloads: 1, bytes: gb * 1e9 });

const sample = (from: string, hours: number, gb: number) => ({
  from, to: new Date(Date.parse(from) + hours * 3600_000).toISOString(), bytes: gb * 1e9,
});

test("the billing period runs from the 18th, UTC", () => {
  expect(new Date(period(Date.parse("2026-12-22T00:00:00Z")).start).toISOString()).toBe("2026-12-18T00:00:00.000Z");
  expect(new Date(period(Date.parse("2027-01-17T23:00:00Z")).end).toISOString()).toBe("2027-01-18T00:00:00.000Z");
});

test("a dashboard reading plus the sampled rate, on demand over the included 50 GB", () => {
  const reading = { collectedAt: "2026-12-22T19:00:00.000Z", ioGb: 344.7 };
  const s = spend(reading, [sample("2026-12-22T19:00:00.000Z", 1, 0.2)], NOW);
  expect(s.usedGb).toBeCloseTo(344.9);
  expect(s.usedUsd).toBeCloseTo(58.98);
  expect(s.hoursLeft).toBeCloseTo((400 - 344.9) / 0.2);
  expect(s.overPace).toBe(true);
  expect(spend(reading, [sample("2026-12-22T19:00:00.000Z", 1, 0.05)], NOW).overPace).toBe(false);
  // No reading in this period, or no samples: no invented figure.
  expect(spend({ ...reading, collectedAt: "2026-12-01T00:00:00.000Z" }, [], NOW)).toMatchObject({ usedGb: null, gbPerHour: null, overPace: false });
});

test("overlapping log samples are counted once", () => {
  const first = sample("2026-12-22T18:00:00.000Z", 1, 1);
  expect(addSample([first], sample("2026-12-22T18:30:00.000Z", 1, 1), NOW)).toEqual([sample("2026-12-22T18:30:00.000Z", 1, 1)]);
  expect(addSample([first], sample("2026-12-22T19:00:00.000Z", 1, 1), NOW)).toHaveLength(2);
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
