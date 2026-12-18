import { expect, test } from "bun:test";
import { checkHours, computeHours } from "../../../scripts/ops-trends";
import { dashboard } from "../convex/ops.js";
import { accumulate, HOUR, hourOf, totals } from "../convex/opsMetrics.js";

test("Explorer's partial hour and the CLI after that hour closes agree on all nine verdicts", async () => {
  const now = Date.now();
  const hour = (ago: number) => hourOf(now - ago * HOUR);
  const job = (ago: number, estUsd: number, failed: boolean) => ({
    hour: hour(ago), estUsd, failed, cpu: 2, usedCoreS: 6, wallS: 10, memoryMb: 100, maxRssMb: 50,
  });
  const prior = [1, 4, 12, 24];
  const rows = {
    job: [...prior.flatMap(i => [job(i, 1, true), job(i, 3, false)]),
      job(0, 2, true), job(0, 2, true), job(0, 2, false), job(0, 2, false)],
    run: [2, 3, 4, 5, 0].map(i => ({hour: hour(i), fullSuite: i === 0})),
  };
  const buckets = new Map<string, ReturnType<typeof totals>>();
  for (const [type, entries] of Object.entries(rows)) for (const row of entries) {
    const bucket = buckets.get(row.hour) ?? totals();
    accumulate(bucket, type, row);
    buckets.set(row.hour, bucket);
  }
  const hourly = [...buckets].map(([start, bucket]) => ({start, ...bucket}));
  const db = { query: (table: string) => ({ withIndex: () => ({
    take: async () => table === "opsHourly" ? hourly : [],
    order: () => ({take: async () => [], first: async () => ({finishedAt: new Date(now).toISOString()})}), unique: async () => null,
  }) }) };
  const handler = (dashboard as unknown as { _handler: (ctx: unknown, args: unknown) => Promise<{check: unknown[]; latestJobAt: string}> })._handler;
  const page = await handler({db}, {curves: true});
  expect(page.latestJobAt).toBe(new Date(now).toISOString());
  const cli = checkHours(computeHours(rows, 25, now + HOUR));
  expect(page.check).toEqual(cli.map(({key, median24, samples, status}) => ({key, median24, samples, status})));
  expect(page.check).toHaveLength(9);
  expect(page.check).toContainEqual({key: "estUsd", median24: 4, samples: 4, status: "ok"});
  expect(page.check).toContainEqual({key: "failedUsd", median24: 1, samples: 4, status: "regressed"});
  expect(page.check).toContainEqual({key: "fullSuiteRuns", median24: 0, samples: 4, status: "regressed"});
});
