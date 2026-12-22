import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parseLine } from "../../packages/convex-mirror/convex/ledgerFormat.js";
import { duplicates, exclusions, filterCandidates, openAssignments, planContext, planReopen, report, unaccounted,
  unrecordedPools, type LedgerEvent, type Reopen } from "./ingestion-ledger";

const T = "2026-12-20T00:00:00Z";
const assign = (pool: string, pmids: string[]): LedgerEvent => ({ event: "assign", at: T, wave: "w1", pool, pmids });
const run = (pool: string, pmids: string[]): LedgerEvent => ({ event: "run", at: T, pool, branch: "b" + pool, commit: "c" + pool,
  base: "a", pmids, resultsAdded: pmids.length, resultsChanged: 0, filesChanged: 1, modalRuns: 1, modalSeconds: 1 });
const merge = (pool: string, extra: { dropped?: string[]; noCancerResults?: string[] } = {}): LedgerEvent =>
  ({ event: "merge", at: T, pool, commit: "m" + pool, dropped: [], ...extra });
const disposition = (pool: string, pmids: string[], reason: "blocked" | "no-original-results" = "no-original-results"): LedgerEvent =>
  ({ event: "disposition", at: "2026-12-19T00:00:00Z", pool, pmids, reason });
const reopen = (pool: string, pmid: string, exclusion: Reopen["exclusion"]): Reopen =>
  ({ event: "reopen", at: T, pool, pmid, exclusion, reason: "audit found original results", audit: "audit/B1.md" });
const viaMerge = (pool: string, pmid: string) => reopen(pool, pmid, { event: "merge", commit: "m" + pool });
const none = { fullText: new Set<string>() };
const keep = (events: LedgerEvent[], ids: string[], covered = none) => filterCandidates(ids, planContext(events, covered)).keep;

// Pool 1 reviewed 10 and found no cancer results; pool 2 was blocked on 20.
const excluded: LedgerEvent[] = [assign("1", ["10", "11"]), run("1", ["11"]), merge("1", { noCancerResults: ["10"] }),
  assign("2", ["20"]), disposition("2", ["20"], "blocked"), merge("2")];

describe("reopen: which papers a plan may assign", () => {
  it("blocks an excluded paper until a later reopen, whether the exclusion was a merge or a disposition", () => {
    expect(keep(excluded, ["10", "20", "30"])).toEqual(["30"]);
    expect(filterCandidates(["10", "20"], planContext(excluded, none)).skipped.map(s => s.reason))
      .toEqual(["reviewed without cancer results", "assigned to pool 2, not yet merged"]);
    const reopened = [...excluded, viaMerge("1", "10"), reopen("2", "20", { event: "disposition", at: "2026-12-19T00:00:00Z" })];
    expect(keep(reopened, ["10", "20", "30"])).toEqual(["10", "20", "30"]);
    expect(openAssignments(reopened).has("20")).toBe(false);
    expect([...exclusions(reopened).keys()]).toEqual([]);
  });

  it("assigns a reopened paper to a new pool, holds it there, and releases it when that pool merges", () => {
    const events = [...excluded, viaMerge("1", "10"), assign("3", ["10"])];
    expect(openAssignments(events).get("10")).toBe("3");
    expect(keep(events, ["10"])).toEqual([]);
    const done = [...events, run("3", ["10"]), merge("3")];
    expect(openAssignments(done).has("10")).toBe(false);
    // The result now exists, so the publication check keeps it away from a third pool.
    expect(keep(done, ["10"], { fullText: new Set(["10"]) })).toEqual([]);
    expect(unaccounted(done, done.at(-1) as Extract<LedgerEvent, { event: "merge" }>)).toEqual([]);
  });

  it("blocks a reopened paper again after any later exclusion", () => {
    const merged = [...excluded, viaMerge("1", "10"), assign("3", ["10"]), merge("3", { noCancerResults: ["10"] })];
    expect(keep(merged, ["10"])).toEqual([]);
    expect(exclusions(merged).get("10")).toMatchObject({ pool: "3", ref: { event: "merge", commit: "m3" } });
    // A second reopen, which names the newer exclusion, frees it once more.
    expect(keep([...merged, viaMerge("3", "10")], ["10"])).toEqual(["10"]);
    const disposed = [...excluded, reopen("2", "20", { event: "disposition", at: "2026-12-19T00:00:00Z" }),
      assign("4", ["20"]), disposition("4", ["20"], "blocked")];
    expect(keep(disposed, ["20"])).toEqual([]);
    expect(openAssignments(disposed).get("20")).toBe("4");
  });

  it("keeps the order of the file, not the clock, so a reconstructed event with an old time still counts", () => {
    const late = { ...viaMerge("1", "10"), at: "2026-01-01T00:00:00Z" };
    expect(keep([...excluded, late], ["10"])).toEqual(["10"]);
  });

  it("does not count a reopened paper's earlier pools as duplicates, and report and the pool registry ignore the event", () => {
    const events = [...excluded, viaMerge("1", "10"), assign("3", ["10"]), run("3", ["10"]), merge("3")];
    expect(duplicates(events).size).toBe(0);
    expect(duplicates([...events, assign("5", ["10"])]).get("10")).toEqual(["3", "5"]);
    expect(() => report(events)).not.toThrow();
    expect(unrecordedPools('import { pool1 } from "a";\nimport { pool3 } from "b";', events)).toEqual([]);
    expect(unrecordedPools('import { pool1 } from "a";', [viaMerge("1", "10")])).toEqual([{ pool: "1", missing: ["assign", "run", "merge"] }]);
  });
});

describe("reopen: validating new events", () => {
  const entry = (pmid: string) => ({ pmid, reason: "Audit found original results", audit: "audit/B1.md" });
  const plan = (events: LedgerEvent[], pmids: string[], covered: { fullText: Set<string>; abstract?: Set<string> } = none) =>
    planReopen(events, pmids.map(entry), covered, T);

  it("builds one event per paper that names the original pool and the exclusion it overturns", () => {
    const { reopen: events, refused } = plan(excluded, ["10", "20"]);
    expect(refused).toEqual([]);
    expect(events).toEqual([
      { event: "reopen", at: T, pool: "1", pmid: "10", exclusion: { event: "merge", commit: "m1" }, reason: "Audit found original results", audit: "audit/B1.md" },
      { event: "reopen", at: T, pool: "2", pmid: "20", exclusion: { event: "disposition", at: "2026-12-19T00:00:00Z" }, reason: "Audit found original results", audit: "audit/B1.md" },
    ]);
    for (const e of events) expect(() => parseLine(JSON.stringify(e))).not.toThrow();
  });

  it("refuses a paper with no current exclusion, one already reopened, and a repeat in the same request", () => {
    const events = [...excluded, viaMerge("1", "10")];
    const { reopen: ok, refused } = plan(events, ["10", "11", "99", "20", "20"]);
    expect(ok.map(e => e.pmid)).toEqual(["20"]);
    expect(refused).toEqual([
      { pmid: "10", reason: "no current exclusion event" },
      { pmid: "11", reason: "no current exclusion event" },
      { pmid: "99", reason: "no current exclusion event" },
      { pmid: "20", reason: "repeated in this request" },
    ]);
  });

  it("refuses a paper that is assigned to an unmerged pool or already has results", () => {
    const held = [...excluded, assign("7", ["10"])];
    expect(plan(held, ["10"]).refused).toEqual([{ pmid: "10", reason: "assigned to pool 7, not yet merged" }]);
    expect(plan(excluded, ["10"], { fullText: new Set(["10"]) }).refused).toEqual([{ pmid: "10", reason: "already has full-text results" }]);
    expect(plan(excluded, ["10"], { fullText: new Set(), abstract: new Set(["10"]) }).refused).toEqual([{ pmid: "10", reason: "already has abstract results" }]);
  });

  it("refuses a malformed PMID or an empty reason and audit reference", () => {
    expect(planReopen(excluded, [{ pmid: "abc", reason: "x", audit: "a" }], none, T).refused[0].reason).toMatch(/PMID/);
    expect(planReopen(excluded, [{ pmid: "10", reason: " ", audit: "a" }], none, T).refused[0].reason).toMatch(/reason/);
    expect(planReopen(excluded, [{ pmid: "10", reason: "x", audit: "" }], none, T).refused[0].reason).toMatch(/audit/);
  });
});

describe("reopen: the Convex ledger line format", () => {
  const line = (e: object) => JSON.stringify(e);
  it("accepts a reopen event and rejects unknown keys, a missing paper, local paths and a private audit link", () => {
    const e = viaMerge("1", "10");
    expect(parseLine(line(e))).toEqual(e);
    expect(() => parseLine(line({ ...e, extra: 1 }))).toThrow();
    expect(() => parseLine(line({ ...e, pmid: "x" }))).toThrow();
    expect(() => parseLine(line({ ...e, pmid: undefined }))).toThrow();
    expect(() => parseLine(line({ ...e, pool: "" }))).toThrow();
    expect(() => parseLine(line({ ...e, audit: "/Users/someone/audit/B1.md" }))).toThrow();
  });
});

describe("reopen: the command", () => {
  const root = resolve(__dirname, "../..");
  const dir = mkdtempSync(join(tmpdir(), "onco-reopen-"));
  const ledger = join(dir, "ledger.jsonl");
  const text = excluded.map(e => JSON.stringify(e)).join("\n") + "\n";
  const entries = join(dir, "entries.json");
  writeFileSync(entries, JSON.stringify([{ pmid: "10", reason: "Audit found a comparison table", audit: "audit/B1.md" }]));
  const cli = (...args: string[]) => {
    // No content edition and no mirror, so nothing can reach hosted Convex.
    const env: NodeJS.ProcessEnv = { ...process.env, ONCO_CONTENT_SOURCE: "git", ONCO_LEDGER_SOURCE: "file" };
    for (const k of ["ONCO_MIRROR_SITE", "ONCO_MIRROR_TOKEN"]) delete env[k];
    return spawnSync(process.execPath, ["--import", "tsx", "scripts/reasoning/ingestion-ledger.ts", "reopen", "--ledger", ledger, ...args],
      { cwd: root, env, encoding: "utf8" });
  };

  it("prints the events and writes nothing without --apply, then appends exactly them with --apply", () => {
    writeFileSync(ledger, text);
    const dry = cli("--entries", entries);
    expect(dry.status, dry.stderr).toBe(0);
    expect(dry.stdout).toContain('"event":"reopen"');
    expect(dry.stdout).toMatch(/dry run/i);
    expect(readFileSync(ledger, "utf8")).toBe(text);
    const applied = cli("--entries", entries, "--apply");
    expect(applied.status, applied.stderr).toBe(0);
    const written = readFileSync(ledger, "utf8");
    expect(written.startsWith(text)).toBe(true);
    const added = written.slice(text.length).trim().split("\n").map(l => JSON.parse(l));
    expect(added).toHaveLength(1);
    expect(added[0]).toMatchObject({ event: "reopen", pool: "1", pmid: "10", exclusion: { event: "merge", commit: "m1" }, audit: "audit/B1.md" });
    // The second run finds no current exclusion and changes nothing.
    const again = cli("--entries", entries, "--apply");
    expect(again.status).not.toBe(0);
    expect(readFileSync(ledger, "utf8")).toBe(written);
  });

  it("appends nothing when any paper is refused", () => {
    writeFileSync(ledger, text);
    const result = cli("--pmids", "10,11", "--reason", "Audit found a table", "--audit", "audit/B1.md", "--apply");
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("11: no current exclusion event");
    expect(readFileSync(ledger, "utf8")).toBe(text);
  });

  it("rejects --write, which the other commands use, so the explicit flag is the only way to append", () => {
    writeFileSync(ledger, text);
    expect(cli("--entries", entries, "--write").status).not.toBe(0);
    expect(readFileSync(ledger, "utf8")).toBe(text);
    rmSync(dir, { recursive: true, force: true });
  });
});
