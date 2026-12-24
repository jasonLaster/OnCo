import { describe, expect, it } from "vitest";
import { downloadedBytes, ptDay, summarize, verdict } from "./convex-spend";

const block = (bytes: number, cached?: boolean) => JSON.stringify({ dir: "/repo/x", lock: { bytes }, ...(cached !== undefined && { cached }) }, null, 2);

describe("convex spend", () => {
  it("counts only downloaded datasets from a job log", () => {
    const log = ["> npm run convex:materialize", block(333), block(117, false), block(333, true), "done"].join("\n");
    expect(downloadedBytes(log)).toEqual([333, 117]);
  });

  it("groups downloads by Pacific day", () => {
    expect(ptDay("2026-12-22T07:30:00Z")).toBe("2026-12-21");
    const [day] = summarize([{ at: "2026-12-22T07:30:00Z", source: "ci", bytes: 2e9 }], ["2026-12-21"]);
    expect(day).toMatchObject({ gb: 2, bySource: { ci: { downloads: 1, gb: 2 } } });
  });

  it("alerts when the limit is in sight or nothing is known", () => {
    const ok = { usedGb: 100, usedUsd: 10, gbPerHour: 0.05, safeGbPerHour: 0.4, hoursLeft: 6000, limitUsd: 100, overPace: false, stale: false };
    expect(verdict(ok)).toBeNull();
    expect(verdict({ ...ok, overPace: true, gbPerHour: 0.5 })).toContain("0.50 GB/h");
    expect(verdict({ ...ok, usedGb: null })).toContain("No figure");
    expect(verdict({ ...ok, stale: true })).toContain("stale");
  });
});
