import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FEEDS, feedStatus } from "./feed-meta";
import { registryDateLabel } from "./registry-dates";

let root: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "onco-literature-dates-"));
  vi.spyOn(process, "cwd").mockReturnValue(root);
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-10-06T12:00:00Z"));
});
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); rmSync(root, { recursive: true, force: true }); });

function fixture(feed: "papers" | "preprints", dates: Array<unknown>, ids = dates.map((_, i) => `topic-${i}`)) {
  const dir = join(root, "public", feed);
  mkdirSync(dir, { recursive: true });
  const entities = Object.fromEntries(ids.map((id) => [id, { kind: "target", name: id, counts: {}, last12: 0, prior12: 0, growth: null, total: 0, count: 0, published: 0 }]));
  writeFileSync(join(dir, "index.json"), JSON.stringify({ fetched: "2026-10-06", source: "Fixture", windowDays: 90, entities, items: [], published: [] }));
  dates.forEach((fetched, i) => { if (fetched !== "missing-file") writeFileSync(join(dir, `${ids[i]}.json`), fetched === "malformed-json" ? "{" : JSON.stringify({ fetched })); });
}

/**
 * The nine cases are the contributor's, from #200. `label` is what /status/ prints through registryDateLabel:
 * the newest date leads and the oldest follows as the qualifier. An undated contributor makes the feed's age
 * unknown rather than optimistic, which is the rule the trials feed already applies (#139).
 */
const scenarios = [
  { name: "all failed, retaining old topics", dates: ["2026-09-01", "2026-09-01"], oldest: "2026-09-01", age: 35, stale: true, label: "2026-09-01" },
  { name: "mixed successful and failed topics", dates: ["2026-10-06", "2026-09-01"], oldest: "2026-09-01", age: 35, stale: true, label: "2026-10-06, with the oldest from 2026-09-01" },
  { name: "cached topics without a new retrieval", dates: ["2026-10-05", "2026-10-05"], oldest: "2026-10-05", age: 1, stale: false, label: "2026-10-05" },
  { name: "cached and failed topics", dates: ["2026-10-05", "2026-09-01"], oldest: "2026-09-01", age: 35, stale: true, label: "2026-10-05, with the oldest from 2026-09-01" },
  { name: "only one topic refreshed", dates: ["2026-09-01", "2026-10-06"], oldest: "2026-09-01", age: 35, stale: true, label: "2026-10-06, with the oldest from 2026-09-01" },
  { name: "healthy zero-result topics", dates: ["2026-10-06", "2026-10-06"], oldest: "2026-10-06", age: 0, stale: false, label: "2026-10-06" },
  { name: "empty collection", dates: [], oldest: undefined, age: undefined, stale: true, label: undefined },
  { name: "missing legacy file", dates: ["2026-10-06", "missing-file"], oldest: undefined, age: undefined, stale: true, label: undefined },
  { name: "missing legacy date", dates: [undefined], oldest: undefined, age: undefined, stale: true, label: undefined },
];

describe.each(["papers", "preprints"] as const)("%s contributing retrieval dates", (feed) => {
  it.each(scenarios)("reports freshness from the oldest contributing snapshot: $name", ({ dates, oldest, age, stale, label }) => {
    fixture(feed, dates);
    const status = feedStatus(FEEDS.find((f) => f.id === feed)!);
    expect(status).toMatchObject({ fetched: oldest, ageDays: age, stale, count: dates.length });
    if (label && status.fetched) expect(registryDateLabel(status.fetched, status.fetchedThrough ?? status.fetched)).toBe(label);
  });
});
