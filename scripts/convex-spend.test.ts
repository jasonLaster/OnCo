import { describe, expect, it } from "vitest";
import { downloadedBytes, ptDay, summarize } from "./convex-spend";

const block = (bytes: number, cached?: boolean) => JSON.stringify({ dir: "/repo/x", lock: { bytes }, ...(cached !== undefined && { cached }) }, null, 2);

describe("convex spend", () => {
  it("counts only downloaded datasets from a job log", () => {
    const log = ["> npm run convex:materialize", block(333), block(117, false), block(333, true), "done"].join("\n");
    expect(downloadedBytes(log)).toEqual([333, 117]);
  });

  it("groups by Pacific day and flags a day over budget", () => {
    expect(ptDay("2026-12-22T07:30:00Z")).toBe("2026-12-21");
    const [day] = summarize([{ at: "2026-12-22T07:30:00Z", source: "ci", bytes: 2e9 }], ["2026-12-21"], 1);
    expect(day).toMatchObject({ gb: 2, over: true, bySource: { ci: { downloads: 1, gb: 2 } } });
  });
});
