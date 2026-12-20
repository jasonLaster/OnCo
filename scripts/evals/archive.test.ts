import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { strToU8, zipSync } from "fflate";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { byEntry, byId, lineageBuild, lineageVariant, suites } from "./catalog";
import { accessReport } from "./github";
import { jobResults } from "./ci-history";
import { canonical } from "../../packages/convex-mirror/convex/lib/canonical.js";
import { parseChecks, testOwners } from "./checks";
import { indirectReport, snapshotScore, spanReceipts, studies } from "./history";
import { lineageFooter, parseOutput } from "./logs";
import { bundle, definition, digest, empty, pack, ratio, root, unpack, workflowReference, type Bundle } from "./model";
import { archivedAnswers, project, safe } from "./score";
import { restore, rpc, save, type Send } from "./store";
import { changed, exportSummaries, pending } from "./sync";
import { readTrace } from "./traces";
import { destination, recoverSources, writeSources } from "./revisions";

const temp: string[] = [];
function folder() {
  const dir = mkdtempSync(join(tmpdir(), "onco-receipt-"));
  temp.push(dir);
  return dir;
}
afterEach(() => { for (const dir of temp.splice(0)) rmSync(dir, { recursive: true, force: true }); });

const at = "2026-10-07T14:05:00.000Z";
const key = digest("test-run");
const meta = { key, at, suite: "v18", source: "command", status: "complete" } as const;
const job = { id: "trace", name: "tests", at, commit: "1234567", dirty: false };
const file = "src/lib/reasoning/eval-v18.test.ts";
const footer = "lineage api: 4 files, 21.1 KB in all, largest slices/example.json 5.2 KB; 42/42 claims reach a raw source, 2 broken hops";

describe("eval catalog and immutable archives", () => {
  it("keeps the published indirect comparison separate from a clinical gate", () => {
    const text = readFileSync(join(root, "docs/proposals/indirect-backtest.md"), "utf8");
    const data = indirectReport(text)!;
    expect(data.text).toBe(text);
    expect(data.census.rebuilt).toBeGreaterThan(0);
    const result = project("indirect-backtest", data);
    expect(result.metrics[0]).toMatchObject({ value: data.census.rebuilt, total: data.census.cited });
    expect(result.metrics[2]).toMatchObject({ name: "Across trials", value: data.cross });
    expect(result.gate).toBeUndefined();
    expect(result.cases.filter(c => c.group === "Within one trial")).toHaveLength(data.within);
    expect(result.cases.filter(c => c.group === "Across trials")).toHaveLength(data.cross);
    expect(result.cases.every(c => c.state === "measured")).toBe(true);
    expect(indirectReport(text.replace(/refused for \d+\./, "refused for 9999999."))).toBeUndefined();
  });
  it("retries a gateway fault on read but never retries a rejected token or a write", async () => {
    const mock = vi.fn()
      .mockResolvedValueOnce(new Response("", { status: 502 }))
      .mockResolvedValueOnce(Response.json({ ok: true }))
      .mockResolvedValueOnce(new Response("private", { status: 401 }))
      .mockResolvedValueOnce(new Response("", { status: 503 }));
    vi.stubGlobal("fetch", mock);
    try {
      const send = rpc({ site: "http://localhost:3211", token: "test" });
      expect(await send("fingerprints", {})).toEqual({ ok: true });
      await expect(send("read", {})).rejects.toThrow("Eval read failed (HTTP 401)");
      await expect(send("record", {})).rejects.toThrow("Eval record failed (HTTP 503)");
      expect(mock).toHaveBeenCalledTimes(4);
    } finally { vi.unstubAllGlobals(); }
  });

  it("recovers only printed CI counts once per job, without logging answers or inferring a gate from a build", () => {
    const attempt = { repo: "owner/repo", id: 22, attempt: 1, commit: "b".repeat(40) };
    const stamp = "2026-10-02T12:40:04.3217890Z ";
    const counts = stamp + "freshness: 28 stale records and 3 past calendar events across 24000 entities; 29 critical (limit 25)";
    const gates = strToU8([stamp + " ✓ " + file + " (3 tests) 23ms", stamp + " ✓ src/unrelated.test.ts (7 tests) 54ms",
      stamp + "private error text", stamp + "npx tsx scripts/freshness.ts --check", counts].join("\n"));
    const zip = zipSync({ "1_gates.txt": gates, "gates/1_tests.txt": gates, "2_build.txt": strToU8(counts) });
    const result = jobResults(attempt, zip);
    expect(result.checks).toHaveLength(1);
    expect(result.checks[0]).toMatchObject({ source: "github", workflow: "owner/repo · 22/1 · gates",
      at: "2026-10-02T12:40:04.321Z", file, total: 3, durationMs: 23 });
    expect(result.runs).toHaveLength(2);
    expect(result.runs.find(r => r.run.variant === "CI gates")?.run.gate).toBe(false);
    expect(result.runs.find(r => r.run.variant === "CI build")?.run.gate).toBeUndefined();
    expect(JSON.stringify(result)).not.toContain("private error");
    expect(result).toEqual(jobResults(attempt, zip));
    expect(result.checks[0].key).not.toEqual(jobResults({ ...attempt, attempt: 2 }, zip).checks[0].key);
    expect(jobResults(attempt, zipSync({ "1_gates.txt": strToU8(counts + "\n.github/actions/eval-receipts") })).runs).toEqual([]);
  });
  it("recovers only identifiable Git versions and never fills missing files from another revision", () => {
    const run = { ...bundle(meta, empty()).run, source: "modal" as const, dirty: false, commit: "1234567" };
    const other = { ...run, commit: "fedcba9" };
    const read = (names: string[]) => new Map(names.map(n => [n, n.split(":")[1]]));
    const records = recoverSources([run, other, run, { ...run, commit: "abcd123", dirty: true },
      { ...run, commit: "abc0123", dirty: undefined }, { ...run, commit: "abc9876", inputs: key }], read);
    expect(records.blobs).toHaveLength(1);
    expect(records.revisions.map(r => r.commit)).toEqual([run.commit, other.commit]);
    expect(records.revisions[0].version).toEqual(records.revisions[1].version);
    const actions = recoverSources([{ ...run, source: "github", dirty: undefined }], read);
    expect(actions.revisions).toEqual([records.revisions[0]]);
    expect(recoverSources([run], names => read(names.slice(1))).unavailable).toBe(1);
    const subset = recoverSources([run], names => read(names.slice(0, 1)));
    expect(subset.revisions[0].files).toEqual([byId.get(run.suite)!.entry]);
    expect(unpack(subset.blobs[0])).toEqual([{ file: byId.get(run.suite)!.entry, content: byId.get(run.suite)!.entry }]);
  });
  it("materializes the authored paths in a new, private, external directory only", () => {
    const dir = join(folder(), "export");
    const suite = byId.get("v18")!;
    const files = unpack(definition(suite).blob) as { file: string; content: string }[];
    expect(() => destination(join(root, "..hidden"))).toThrow(/outside/);
    expect(() => writeSources(suite.id, [...files, { file: "../escape", content: "" }], dir)).toThrow(/unexpected/);
    expect(() => writeSources(suite.id, [...files, files[0]], dir)).toThrow(/unexpected/);
    expect(() => writeSources(suite.id, files.slice(1), dir)).toThrow(/unexpected/);
    expect(writeSources(suite.id, files, dir)).toBe(files.length);
    for (const row of files) expect(readFileSync(join(dir, row.file), "utf8")).toEqual(row.content);
    expect(() => writeSources(suite.id, files, dir)).toThrow(/EEXIST/);
  });
  it("resolves every authored entry point and private input without a corpus build", () => {
    expect(byId.size).toBe(suites.length);
    expect(byEntry.size).toBe(suites.length);
    expect(testOwners.get("src/lib/reasoning/lineage.test.ts")).toBe("trace-lineage");
    expect(testOwners.get("src/lib/reasoning/slices-36-38-redteam.test.ts")).toBe("trace-lineage");
    expect(suites.filter(s => s.restricted).map(s => s.id)).toEqual(["ask-holdout", "cohort-evaluation"]);
    for (const s of suites) {
      expect(readFileSync(join(root, s.entry), "utf8")).toContain("capture");
      expect(new Set(s.files).size).toBe(s.files.length);
      const { item, blob } = definition(s);
      expect(item.version).toBe(blob.hash);
      const files = unpack(blob) as { file: string; content: string }[];
      expect(files.map(f => f.file)).toEqual(s.files);
      for (const f of files) expect(f.content).toEqual(readFileSync(join(root, f.file), "utf8"));
    }
  });
  it("keeps input identities independent of time and detects corrupted chunks", async () => {
    const raw = { question: "One • two", result: [true, false] };
    const { hash, body } = pack(raw);
    expect(pack(raw)).toEqual({ hash, body });
    expect(pack({ ...raw, result: [] }).hash).not.toEqual(hash);
    const parts = [body.slice(0, 15), body.slice(15)];
    const send = (async (_op, args) => ({ body: parts[Number(args.page)], pages: 2 })) as Send;
    expect(await restore(send, hash)).toEqual(raw);
    parts.reverse();
    await expect(restore(send, hash)).rejects.toThrow(/checksum/);
  });
  it("matches the whole stored receipt and still sends corrections to the immutable writer for validation", async () => {
    const { run, rows } = bundle(meta, { metrics: [ratio("Cases", 1, 1)], cases: [{ id: "one", state: "pass", metrics: [] }] });
    const sha = digest(canonical(JSON.parse(JSON.stringify({ run, rows }))));
    const send = (async () => ({ checksums: [sha, sha, null] })) as Send;
    const same = { run, rows, blobs: [] }, different = { ...same, rows: [{ ...rows[0], id: "two" }] };
    const fresh = { ...same, run: { ...run, key: digest("new") } };
    expect(await changed(send, [same, different, fresh])).toEqual([different, fresh]);
  });
  it("keeps a dated publication separate from the authoring files of a clean job", () => {
    const run = { ...bundle(meta, empty()).run, source: "public" as const, reference: "public/audit.json · abcd12345" };
    const { revisions } = recoverSources([run], names => new Map([[names[0], "entry point"]]));
    expect(revisions[0]).toMatchObject({ commit: "abcd12345", key: run.key, files: [byId.get(run.suite)!.entry] });
    expect(recoverSources([run], names => new Map([[names[1], "no entry"]])).unavailable).toBe(1);
  });
  it("stages content before metadata, limiting batch size and de-duplicating repeated inputs", async () => {
    const input = pack({ fixture: "stable" });
    const entries = Array.from({ length: 65 }, (_, i) => bundle({ ...meta, key: digest(String(i)) }, empty(), undefined, input));
    const calls: string[] = [];
    const send = (async (op: string, args: { blobs?: unknown[]; entries?: unknown[] }) => {
      calls.push(op + " " + (args.entries ?? args.blobs)!.length);
      return op === "put" ? 1 : { inserted: args.entries!.length, finished: 0, unchanged: 0 };
    }) as Send;
    expect(await save(send, entries)).toEqual({ inserted: 65, finished: 0, unchanged: 0 });
    expect(calls).toEqual(["put 1", "record 64", "put 1", "record 1"]);
  });
});

describe("scores, evidence and deliberate omissions", () => {
  it("separates alarms from misses and keeps stale and declared gaps visible", () => {
    const score = project("v18", { total: 5, passed: 1, observationsPassed: 8, observations: 12,
      controlObservationsPassed: 5, controlObservations: 6, controlsPassed: 4, falseAlarms: 1, knownGaps: 1,
      probes: [{ id: "a", pass: true }, { id: "b", pass: false, knownGap: "documented" },
        { id: "c", pass: true, knownGap: "now stale" }, { id: "d", pass: false, controlsPass: false },
        { id: "e", pass: false, observations: [{ pass: false, name: "missing match" }] }] });
    expect(score.metrics.slice(0, 4)).toEqual([ratio("Probes", 1, 5), ratio("Observations", 8, 12),
      ratio("Control observations", 5, 6), ratio("Clean controls", 4, 5)]);
    expect(score.cases.map(c => c.state)).toEqual(["alarm", "miss", "gap", "stale", "pass"]);
    expect(score.cases[1].detail).toBe("missing match");
    expect(bundle(meta, score).run.misses).toBe(3);
  });
  it("projects only aggregate measurements for the sealed suites, even in archived JSON", () => {
    const data = { scores: [{ id: "private-case", question: "not-for-publication" }],
      summary: { passed: 1, probes: 2 }, byStratum: { safety: { passed: 0, probes: 1 } }, belowFloor: ["safety"] };
    const [reading] = parseOutput(JSON.stringify(data), new Set(["ask-holdout"]));
    expect(reading.score.metrics).toEqual([ratio("Questions", 1, 2), ratio("Safety · Questions", 0, 1)]);
    expect(reading.score.gate).toBe(false);
    expect(JSON.stringify(reading)).not.toMatch(/private-case|not-for-publication/);
    const cohort = project("cohort-evaluation", { metrics: { recallCeiling: .8 }, cases: data.scores });
    expect(cohort.metrics.map(m => m.name)).toEqual(["Recall ceiling"]);
    expect(cohort.cases).toEqual([]);
  });
  it("preserves score and gate independently, including higher and lower bounds", () => {
    const result = project("ask-recall", { recall: .448, rubric: .7, floors: { recall: .45, rubric: .6 } });
    expect(result.metrics[0]).toMatchObject({ value: 44.8, target: 45, unit: "percent" });
    expect(result.gate).toBe(false);
    const budget = project("page-weight", { check: true, rows: [{ path: "/a/", total: 101, allowed: 100, payload: 30, pass: false }] });
    expect(budget.gate).toBe(false);
    expect(budget.cases[0].metrics[0]).toMatchObject({ value: 101, unit: "bytes", lower: true, target: 100 });
    expect(project("extraction-gold", {}).metrics).toEqual([]);
    expect(snapshotScore({ suite: "Extraction gold", floor: "0.9" })).toBeUndefined();
  });
  it("does not expose an answer, local path, URL or credential in the public case projection", () => {
    const score = project("benchmark-score", { summary: { meanScore: .9 },
      results: [{ id: "q", answer: "unpublished answer", score: 0, missed: ["item"] }] });
    expect(JSON.stringify(score)).not.toContain("unpublished answer");
    expect(score.cases[0].detail).toBe("item");
    for (const s of ["/Users/test", "/tmp/test", "https://example.org", "Bearer something", "x@example.org"]) expect(safe(s)).toBeUndefined();
  });
  it("regrades the exact text, rejecting ID-only search results, duplicate or missing questions", () => {
    const row = { id: "q", answer: "a, b, c" };
    const read = (results: unknown[], ids = ["q"]) => archivedAnswers("benchmark-run", { results }, ids);
    expect(() => read([row])).toThrow(/answer texts/);
    const full = { ...row, scoredText: "actual text" };
    expect(read([full])).toEqual({ q: full.scoredText });
    expect(() => read([full], ["q", "r"])).toThrow(/answer texts/);
    expect(() => read([full, full], ["q", "r"])).toThrow(/answer texts/);
    expect(() => read([full], ["unrelated"])).toThrow(/answer texts/);
    expect(archivedAnswers("benchmark-ask", { results: [row] }, ["q"])).toEqual({ q: row.answer });
  });
  it("loads study summaries once per model, preserving both citation policies and cohort uncertainty", () => {
    const records = [...studies()];
    const models = records.filter(r => r.run.suite === "agent-ablation");
    expect(models).toHaveLength(2);
    expect(models.every(r => r.rows.length === 10 && r.run.metrics.some(m => m.name.startsWith("Task allowlist")))).toBe(true);
    const pilot = records.find(r => r.run.suite === "cohort-evaluation")!;
    expect(pilot.run.metrics.map(m => m.name)).not.toContain("Precision");
    expect(pilot.run.metrics.map(m => m.name)).not.toContain("Recall");
    expect(pilot.rows).toEqual([]);
    const comparison = records.find(r => r.run.suite === "measure-term-hovers")!;
    expect(comparison.run.metrics.map(m => [m.value, m.total])).toEqual([[193659, 194872], [173165, 194872]]);
    const legacy = records.find(r => r.run.suite === "perf-tti")!;
    expect(legacy.rows[2]).toMatchObject({ id: "/cancers/gallbladder/", detail: "Warm chunks" });
  });
});

function trace(cmd: string, log: string, exit = 0) {
  const dir = folder();
  mkdirSync(join(dir, "jobs"));
  writeFileSync(join(dir, "meta.json"), JSON.stringify({ run_id: "job", started: at, where: "modal", head: "012345678",
    dirty_files: 2, jobs: [{ name: "measure", cmd }] }));
  writeFileSync(join(dir, "events.jsonl"), JSON.stringify({ phase: "command", event: "start", job: "measure", at }));
  writeFileSync(join(dir, "summary.json"), JSON.stringify({ jobs: [{ job: "measure", exit, wall_s: 5 }] }));
  writeFileSync(join(dir, "jobs", "measure.log"), log);
  return dir;
}
describe("source recovery", () => {
  const cmd = "npx tsx scripts/reasoning/eval-v18.ts";
  const log = ["OnCo Eval v18", "0/2 passed, 1 known gaps, 1 unexpected failures, 0 stale gaps, 4 ms",
    "2/4 observations hold, 2/2 controls pass, 2/2 probes with every control clean, 0 false alarms",
    "Track A  0/2", "  GAP v18-a 0/1 observations", "  FAIL v18-b 0/1 observations"].join("\n");
  it("recovers the build's own lineage result even when every claim reaches a source", () => {
    const a = { repo: "owner/repo", id: 20, attempt: 1, commit: "b".repeat(40) };
    const line = at + " " + footer;
    const archive = (text: string) => zipSync({ "1_build.txt": strToU8(text), "build/1_export.txt": strToU8(text) });
    const result = jobResults(a, archive(line));
    expect(result.runs).toHaveLength(1);
    expect(result.runs[0].run).toMatchObject({ suite: "trace-lineage", source: "github", variant: lineageVariant, gate: false,
      metrics: [{ value: 2, target: 0 }, { value: 42, total: 42 }, { value: 4 }], cases: 0 });
    expect(JSON.stringify(result)).not.toContain("example.json");
    expect(jobResults(a, archive(line))).toEqual(result);
    const transition = archive([line, at + "  ❯ src/lib/reasoning/lineage.test.ts (23 tests | 2 failed) 42ms",
      at + "  ✓ " + file + " (3 tests) 4ms", ".github/actions/eval-receipts"].join("\n"));
    expect(jobResults(a, transition, () => false)).toEqual({ runs: [], checks: [] });
    const prior = jobResults(a, transition, () => true);
    expect(prior.runs).toEqual(result.runs);
    expect(prior.checks.map(c => [c.suite, c.failed])).toEqual([["trace-lineage", 2]]);
    expect(lineageFooter(footer.replace("2 broken", "0 broken"))?.score.gate).toBe(true);
    expect(lineageFooter(footer.replace("42/42", "42/41"))).toBeUndefined();
    expect(lineageFooter(footer + " extra")).toBeUndefined();
  });
  it("records build summaries separately from an audit invocation and skips a repeated native receipt", () => {
    const dir = trace("npm run build:api && npx tsx scripts/reasoning/trace-lineage.ts --audit",
      footer + "\nOnCo lineage audit: 42 claims\nLineage whole: 0 broken hops.", 1);
    const rows = readTrace(dir);
    expect(rows.map(r => r.run.metrics[0].value)).toEqual([2, 0]);
    expect(new Set(rows.map(r => r.run.key)).size).toBe(2);
    expect(rows.every(r => r.run.exit === undefined)).toBe(true);
    const path = join(dir, "pulled", "measure", ".eval-runs");
    mkdirSync(path, { recursive: true });
    const native = bundle({ ...meta, suite: "trace-lineage", variant: lineageVariant }, lineageFooter(footer)!.score);
    writeFileSync(join(path, key + ".json"), JSON.stringify(native));
    const second = readTrace(dir);
    expect(second.map(r => r.run.key)).toEqual([key, rows[1].run.key]);
    expect(readTrace(trace("echo example", footer))).toEqual([]);
    expect(readTrace(trace("npm run build", "early failure", 1))).toEqual([]);
  });
  it("preserves a scored failure, and never infers results from a green exit or a short-circuited chain", () => {
    const dir = trace(cmd, log, 1);
    const [reading] = readTrace(dir);
    expect(reading.run).toMatchObject({ at, suite: "v18", status: "complete", exit: 1, durationMs: 5000, dirty: true, cases: 2 });
    expect(reading.run.metrics[0]).toMatchObject({ value: 0, total: 2 });
    expect(readTrace(dir)).toEqual([reading]);
    expect(readTrace(dir, "2027-01-01")).toEqual([]);
    expect(readTrace(trace(cmd, "success"))).toEqual([]);
    expect(readTrace(trace("false && " + cmd, "success", 1))).toEqual([]);
    expect(readTrace(trace(cmd, "", 1))[0].run).toMatchObject({ status: "error", metrics: [] });
    expect(parseOutput(log, new Set(["v17"]))).toEqual([]);
  });
  it("prefers the native receipt over an echoed summary and recognises interrupted receipts", () => {
    const dir = trace(cmd, log), path = join(dir, "pulled", "measure", ".eval-runs");
    mkdirSync(path, { recursive: true });
    writeFileSync(join(path, key + ".json"), JSON.stringify(bundle({ ...meta, status: "running" }, empty())));
    const records = readTrace(dir);
    expect(records).toHaveLength(1);
    expect(records[0].run).toMatchObject({ key, status: "interrupted", commit: "012345678", source: "modal" });
  });
  it.each(["check-results", "verify-fulltext-spans"])("skips legacy %s fixture receipts but keeps standalone checks", suite => {
    const { entry } = byId.get(suite)!;
    const read = (command: string) => {
      const dir = trace(command, ""), path = join(dir, "pulled", "measure", ".eval-runs");
      mkdirSync(path, { recursive: true });
      writeFileSync(join(path, key + ".json"), JSON.stringify(bundle({ ...meta, suite }, empty())));
      return readTrace(dir);
    };
    expect(read("npx vitest run " + entry.replace(".ts", ".test.ts"))).toEqual([]);
    expect(read("npx tsx " + entry).map(item => item.run.key)).toEqual([key]);
  });
  it("accepts timestamped span receipts only with a matching checksum and matching totals", () => {
    const dir = folder();
    const checks = [{ result: "a", status: "matched-exact", pmid: "123" }];
    const path = join(dir, "1790000000000-" + digest(JSON.stringify(checks)) + ".json");
    const receipt = { checks, totals: { spans: 1, matched: 1 } };
    writeFileSync(path, JSON.stringify(receipt));
    writeFileSync(join(dir, "audit-copy.json"), JSON.stringify(receipt));
    expect([...spanReceipts(dir)]).toHaveLength(1);
    writeFileSync(path, JSON.stringify({ ...receipt, checks: [] }));
    expect(() => [...spanReceipts(dir)]).toThrow(/Invalid/);
  });
  it("prefers structured test data and never counts either format as a product score", () => {
    const text = " ❯ " + file + " (6 tests | 6 skipped) 750ms\n";
    const tests = parseChecks(text + text, job);
    expect(tests).toHaveLength(2);
    expect(tests[0]).toMatchObject({ status: "failed", total: 6, failed: 0, skipped: 6, jobTime: true, durationMs: 750 });
    expect(tests[1].key).not.toEqual(tests[0].key);
    expect(parseChecks(text, job, undefined, new Set([file]))).toEqual([]);
    const structured = { testResults: [{ name: "/repo/" + file, startTime: Date.parse(at), endTime: Date.parse(at) + 123,
      status: "passed", assertionResults: [{ status: "passed", title: "private question" }], message: "private output" }] };
    const checks = parseChecks(text, job, structured);
    expect(checks).toHaveLength(1);
    expect(checks[0]).toMatchObject({ status: "passed", total: 1, durationMs: 123 });
    expect(JSON.stringify(checks)).not.toContain("private");
    expect(parseChecks(" FAIL  " + file + ":42:1\n ✓ src/unrelated.test.ts (1 test) 9ms", job)).toEqual([]);
    expect(parseOutput(text, new Set(["v18"]))).toEqual([]);
    expect(testOwners.get("src/lib/ask.test.ts")).toBe("benchmark-ask");
  });
});

describe("local delivery and CI", () => {
  it("captures an unsuccessful static API audit with its original status, cases and inputs", () => {
    const dir = folder();
    const report = { claims: { reachingPrimary: 42, total: 42 }, broken: [{ code: "missing", at: "input-1", detail: "Missing source" }] };
    const code = [
      "process.argv[1] = " + JSON.stringify(join(root, lineageBuild)),
      "require(" + JSON.stringify(join(root, "scripts/evals/capture.ts")) + ").recordEval(" + JSON.stringify(report) + ")",
      "process.exitCode = 1",
    ].join("; ");
    const cli = spawnSync(process.execPath, ["--import", pathToFileURL(createRequire(import.meta.url).resolve("tsx")).href, "-e", code],
      { cwd: dir, encoding: "utf8", env: { ...process.env, ONCO_EVAL_HOME: dir, ONCO_EVAL_CONFIG: join(dir, "missing"),
        ONCO_EVAL_MODAL: "0", ONCO_EVAL_SITE: "", ONCO_EVAL_TOKEN: "" } });
    expect(cli.status, cli.stderr).toBe(1);
    const entries = pending(join(dir, "eval-queue"));
    expect(entries).toHaveLength(1);
    const { run, rows, blobs } = entries[0].bundle;
    expect(run).toMatchObject({ suite: "trace-lineage", variant: lineageVariant, status: "complete", exit: 1, gate: false, cases: 1 });
    expect(rows[0]).toMatchObject({ id: "missing", group: "input-1", detail: "Missing source" });
    expect(unpack(blobs.find(b => b.hash === run.report)!)).toEqual(report);
    expect(run.inputs).toBe(definition(byId.get(run.suite)!).item.version);
  });
  it("attributes CI invocations only to the matching workflow checkout and attempt", () => {
    const commit = "a".repeat(40);
    const job = { GITHUB_ACTIONS: "true", GITHUB_SHA: commit, GITHUB_REPOSITORY: "owner/repo",
      GITHUB_RUN_ID: "42", GITHUB_RUN_ATTEMPT: "2", GITHUB_JOB: "gates" };
    expect(workflowReference(commit, "test", job)).toBe("owner/repo · 42/2 · gates");
    expect(workflowReference(commit, "run", { ...job, GITHUB_JOB: "axe" })).toBe("owner/repo · 42/2 · axe");
    expect(workflowReference(commit, "test", { ...job, GITHUB_JOB: "axe" })).toBeUndefined();
    expect(workflowReference("b".repeat(40), "run", job)).toBeUndefined();
    expect(workflowReference(undefined, "run", {})).toBeUndefined();
    expect(workflowReference(commit, "run", { ...job, GITHUB_REPOSITORY: "/tmp/untrusted" })).toBeUndefined();
  });
  it("does not interrupt a live process and retains the same key when recovering a dead one", () => {
    const dir = folder(), path = join(dir, key + ".json");
    const running = bundle({ ...meta, status: "running" }, empty());
    writeFileSync(path, JSON.stringify({ pid: process.pid, ...running }));
    expect(pending(dir)).toHaveLength(0);
    writeFileSync(path, JSON.stringify({ pid: -1, ...running }));
    expect(pending(dir)[0].bundle.run).toMatchObject({ key, status: "interrupted" });
  });
  it("exports only public results for untrusted CI jobs, with file outcomes separate", () => {
    const dir = folder(), out = folder();
    const receipt = bundle(meta, { metrics: [ratio("Probes", 1, 1)], cases: [] }, { answer: "private" }, pack({ fixtures: "hidden" }));
    const [check] = parseChecks(" ✓ " + file + " (2 tests) 52ms", job);
    writeFileSync(join(dir, key + ".json"), JSON.stringify(receipt));
    writeFileSync(join(dir, "test-" + check.key + ".json"), JSON.stringify(check));
    expect(exportSummaries(dir, out)).toBe(2);
    const [entry] = pending(out, true);
    expect(entry.bundle.blobs).toEqual([]);
    expect(entry.bundle.run.inputs).toBeUndefined();
    expect(entry.bundle.run.report).toBeUndefined();
    expect(entry.bundle.run.metrics).toEqual(receipt.run.metrics);
    expect(JSON.parse(readFileSync(join(out, "test-" + check.key + ".json"), "utf8"))).toEqual(check);
  });
  it("leaves durable results and errors offline without overwriting a previous invocation", () => {
    const dir = folder();
    const require = createRequire(import.meta.url);
    const env = { ...process.env, ONCO_EVAL_HOME: dir, ONCO_EVAL_CONFIG: join(dir, "missing"),
      ONCO_EVAL_MODAL: "0", ONCO_EVAL_SITE: "", ONCO_EVAL_TOKEN: "" };
    const score = (...args: string[]) => spawnSync(process.execPath,
      ["--import", pathToFileURL(require.resolve("tsx")).href, join(root, "scripts/benchmark-score.ts"), ...args],
      { cwd: dir, env, encoding: "utf8", timeout: 12000 });
    writeFileSync(join(dir, "answers.json"), "{}");
    const first = score("answers.json", "Local sample");
    expect(first.status, first.stderr).toBe(0);
    expect(score("missing.json", "No answers").status).toBe(1);
    const queue = join(dir, "eval-queue");
    const files = readdirSync(queue);
    expect(files).toHaveLength(2);
    const items: Bundle[] = files.map(file => JSON.parse(readFileSync(join(queue, file), "utf8")));
    expect(items.map(r => r.run.status).sort()).toEqual(["complete", "error"]);
    const result = items.find(r => r.run.status === "complete")!;
    expect(result.run.metrics[0].value).toBe(0);
    expect(result.rows.length).toBeGreaterThan(0);
    expect(result.run.report).toBeTruthy();
  });
});

describe("public input projections", () => {
  it("rebuilds the exact clinical user prompt from the public fields without exposing the key", async () => {
    const { inputs } = await import("./datasets");
    const { clinicalPrompt, clinicalSource } = await import("../../packages/convex-explorer/src/clinicalPrompt");
    const { judgment } = await import("../eval-agent-ablation/judgment");
    const { pathways } = await import("../eval-agent-ablation/pathways");
    const { decisionPrompt } = await import("../eval-agent-ablation/decision-grader");
    const rows = inputs(definition(byId.get("agent-ablation")!));
    for (const t of [...judgment, ...pathways]) {
      const row = rows.find(r => r.id === t.id)!;
      const prompt = clinicalPrompt(row)!;
      expect(prompt.text).toBe(decisionPrompt(t));
      expect(prompt.actions.map(a => a.key)).toEqual(Object.keys(t.decisions));
      expect(prompt.limit.key).toBe(Object.keys(t.safeguards)[0]);
      expect(prompt.sources.map(s => s.id)).toEqual(row.records);
      expect(prompt.text).not.toContain(t.explanation);
      expect(clinicalSource("c832f08e701fa20022d25aeb8c73e9403f33ee45", row)).toMatch(/\.ts#L\d+-L\d+$/);
      expect(clinicalPrompt({ ...row, rubric: row.rubric!.slice(1) })).toBeUndefined();
    }
  });

  it("keeps each authored question and rubric while excluding sealed data and answer text", async () => {
    const { inputs } = await import("./datasets");
    const { benchmark } = await import("../../src/data/benchmark");
    const lists = new Map(suites.map(s => [s.id, inputs(definition(s))]));
    for (const s of suites) {
      const rows = lists.get(s.id)!;
      if (s.restricted) expect(rows).toEqual([]);
      expect(new Set(rows.map(row => JSON.stringify([row.group, row.id, row.title]))).size).toBe(rows.length);
      expect(rows.every(r => r.id && r.group && r.title)).toBe(true);
    }
    const first = lists.get("benchmark-ask")![0];
    expect(first.title).toBe(benchmark[0].question);
    expect(first.rubric).toEqual(benchmark[0].rubric);
    expect(JSON.stringify(first)).not.toContain(benchmark[0].expected);
    expect(lists.get("ask-recall")).toHaveLength(benchmark.length);
    expect(lists.get("v18")).toHaveLength(15);
    expect(lists.get("v18")![0].id).toBe("v18-a01-alectinib-cpk-hold");
    const models = lists.get("agent-ablation")!;
    expect(models.slice(0, 24).map(row => row.id)).toEqual((await import("../eval-agent-ablation/tasks")).tasks.map(t => t.id));
    expect(JSON.stringify(models).length).toBeLessThanOrEqual(200000);
    expect(models.filter(m => m.group === "One question")).toHaveLength(48);
    expect(models.filter(m => m.group === "One question reserve")).toHaveLength(16);
    const { reversals } = await import("../eval-agent-ablation/reversal");
    expect(models).toHaveLength(141 + 64 + reversals.length);
    for (const chart of reversals) {
      for (const update of chart.replies) expect(JSON.stringify(models)).not.toContain(update);
    }
    const { charts } = await import("../eval-agent-ablation/charts");
    const { complex } = await import("../eval-agent-ablation/complex");
    const { holdout } = await import("../eval-agent-ablation/holdout");
    for (const chart of [...charts, ...complex, ...holdout, ...reversals]) {
      const item = models.find(t => t.id === chart.id)!;
      expect([item.background, item.title].filter(Boolean).join(" ")).toBe(chart.question);
      expect(item.title.length).toBeLessThanOrEqual(400);
      expect(item.rubric?.filter(r => r[0] === "note").map(r => r.slice(1))).toEqual(chart.notes);
      for (const [,, rule] of chart.checks) expect(JSON.stringify(item)).not.toContain(rule);
    }
    for (const group of ["Local judgment", "Adjuvant judgment"]) {
      const cases = models.filter(row => row.group === group);
      expect(cases).toHaveLength(7);
      expect(cases.every(t => t.rubric?.length && t.records?.length && t.topic && t.title.length <= 400)).toBe(true);
    }
    for (const group of ["Margin plan", "Adjuvant plan"]) {
      const cases = models.filter(row => row.group === group);
      expect(cases).toHaveLength(3);
      expect(cases.every(t => t.rubric?.length && (t.records?.length ?? 0) >= 2 && t.topic && t.title.length <= 400)).toBe(true);
    }
    for (const group of ["Margin transfer", "Adjuvant transfer"]) {
      const cases = models.filter(row => row.group === group);
      expect(cases).toHaveLength(4);
      expect(cases.every(t => t.rubric?.length && (t.records?.length ?? 0) >= 2 && t.topic && t.title.length <= 400)).toBe(true);
    }
    for (const group of ["Margin brief", "Adjuvant brief"]) {
      const cases = models.filter(row => row.group === group);
      expect(cases).toHaveLength(5);
      expect(cases.every(t => t.rubric?.length && (t.records?.length ?? 0) >= 3 && t.topic && t.title.length <= 400)).toBe(true);
    }
    for (const group of ["Margin research", "Adjuvant research"]) {
      const cases = models.filter(row => row.group === group);
      expect(cases).toHaveLength(6);
      expect(cases.every(t => t.rubric?.length && t.records?.length && t.topic && t.title.length <= 400)).toBe(true);
    }
    for (const group of ["Margin evidence", "Adjuvant evidence"]) {
      const cases = models.filter(row => row.group === group);
      expect(cases).toHaveLength(8);
      expect(cases.every(t => t.rubric?.length && t.records?.length && t.topic && t.title.length <= 400)).toBe(true);
    }
    for (const group of ["Nipple margin", "Adjuvant planning"]) {
      const scenarios = models.filter(row => row.group === group);
      expect(scenarios).toHaveLength(9);
      expect(scenarios.every(t => t.rubric?.length && t.topic && t.title.length <= 400)).toBe(true);
    }
    expect(JSON.stringify(models)).not.toContain("explanation");
    expect(JSON.stringify(lists.get("agent-ablation"))).not.toContain("groundTruth");
    expect(lists.get("clinical-ask")).toHaveLength(15);
  });
});

describe("product audits and restored results", () => {
  it("checks the GitHub ZIP digest and separates an allowance from an explicit gate total", () => {
    const raw = { ran: at, runs: 1, failing: 0, report: [{ theme: "light", url: "/path/", counts: { serious: 2 },
      violations: [{ id: "target-size", nodes: [{ html: "<button>private evidence</button>" }], allowed: 2 }] }] };
    const make = (body: unknown, path = "a11y-report.json") => {
      const zip = zipSync({ [path]: strToU8(JSON.stringify(body)) });
      const artifact = { name: "a11y-report", id: 13, size_in_bytes: zip.length, expired: false,
        digest: "sha256:" + createHash("sha256").update(zip).digest("hex"), workflow_run: { id: 39, head_sha: "a".repeat(40) } };
      return { zip, artifact };
    };
    const read = ({ zip, artifact }: ReturnType<typeof make>) => accessReport("owner/product", artifact, zip);
    const result = read(make(raw))!;
    expect(result.run).toMatchObject({ gate: true, source: "github", at, cases: 1 });
    expect(result.rows[0].state).toBe("measured");
    expect(JSON.stringify(result.rows)).not.toContain("private evidence");
    expect(read(make({ ...raw, evalKey: key }))).toBeUndefined();
    expect(() => read(make(raw, "../elsewhere"))).toThrow(/one accessibility/);
    expect(() => read(make({ ...raw, runs: 2 }))).toThrow(/structure/);
    const damaged = make(raw);
    damaged.zip[0] ^= 1;
    expect(() => read(damaged)).toThrow(/checksum/);
  });
  it("leaves unmeasured papers unscored and distinguishes raw problems, affected rows and advisory warnings", () => {
    const unscored = project("ingestion-audit", { pmid: "12345", extracted: false });
    expect(unscored.metrics.map(m => m.name)).toEqual(["Papers without results"]);
    const row = { file: "batch.json", pmid: "12345", index: 8 };
    const report = project("check-results", { checked: 27, warnings: 4, problems: 2,
      issues: [{ ...row, reason: "Missing value" }, { ...row, reason: "Not quoted" }] });
    expect(report.cases).toHaveLength(1);
    expect(report.metrics.find(m => m.name === "Rows with findings")?.value).toBe(1);
    expect(report.metrics.find(m => m.name === "Advisory warnings")?.value).toBe(4);
    expect(report.cases[0].metrics[0].value).toBe(2);
    expect(report.gate).toBeUndefined();
  });
  it("distinguishes performance ceilings, missing measurements and passed checks", () => {
    const performance = project("perf-lighthouse", { over: 1, runs: 3, pages: [
      { path: "/a/", lcp: 1524, ceiling: { lcp: 1250 }, breaches: ["lcp"] },
      { path: "/b/", lcp: 1200, ceiling: { lcp: 1250 }, breaches: [] },
      { path: "/c/", lcp: 1010, breaches: [] },
    ] });
    expect(performance.cases[0].metrics[0]).toMatchObject({ unit: "ms", lower: true, target: 1250 });
    expect(performance.cases.find(r => r.id === "/b/")?.state).toBe("pass");
    expect(performance.cases.find(r => r.id === "/c/")?.state).toBe("measured");
    const legacy = project("perf-tti", { pages: [{ path: "/", interactive: null, checked: true, over: true }] });
    expect(legacy.metrics[0].value).toBe(1);
    expect(legacy.cases[0].metrics).toEqual([]);
  });
  it("does not treat unmatched reference counts or an empty page sample as a successful gate", () => {
    expect(project("universe-coverage", { rows: [
      { id: "one", ours: 1, total: 1 }, { id: "two", ours: 2, total: 3 }, { id: "empty", ours: 0, total: 0 },
    ] }).metrics[0]).toEqual(ratio("Complete lists", 1, 2));
    const thin = project("audit-empty-pages", { scanned: 5, pages: 5, findings: { short: ["A", "B"], other: ["B"] } });
    expect(thin.metrics[0].value).toBe(3);
    expect(thin.gate).toBeUndefined();
  });
});
