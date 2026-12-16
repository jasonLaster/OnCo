import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, statSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import fixture from "../../../public/ops-dashboard.json";
import { atomicJson, config, encode, pending, type Client } from "./mirror";
import { billingRows, clean, deliver, feedbackList, ingest, localDashboard, modalRows, resolution, snapshot, statuses, submit, tokenRows } from "./ops";

const { effortBreakdown, sinkTrends, evalScoreboard, ...base } = fixture;
const extra = { effortBreakdown, sinkTrends, evalScoreboard };
const dashboard = () => {
  const { fixture: flag, ...data } = base;
  expect(flag).toBeFalse();
  return structuredClone(data);
};
const since = "2026-12-11", site = "http://127.0.0.1:3511";
type Dict = Record<string, unknown>;
class Fake implements Client {
  site = site;
  offline = false;
  records = new Map<string, Dict>();
  call: Client["call"] = async (op, args = {}) => {
    if (this.offline) throw Error("offline");
    if (op === "opsDashboard") return dashboard();
    if (op === "ingest") {
      const { type, rows } = args.batch as { type: string; rows: Dict[] };
      const keys: Record<string, string[]> = { job: ["runId", "job"], run: ["runId"], billing: ["day", "app", "resource"], usage: ["revision"] };
      let changed = 0;
      for (const row of rows) {
        const key = encode([type, ...keys[type].map(k => row[k])]);
        if (encode(this.records.get(key) ?? null) !== encode(row)) changed++;
        this.records.set(key, row);
      }
      return changed;
    }
    const id = args.id as string;
    if (op === "submit") {
      if (!this.records.has(id)) this.records.set(id, args);
    } else if (op === "setStatus") {
      if (!this.records.has(id)) return null;
      Object.assign(this.records.get(id)!, args);
    } else throw Error(op);
    return id;
  };
}
let root: string, remote: Fake;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "ops-"));
  remote = new Fake();
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const finding = { area: "modal", severity: "high", title: "Repeat checks", observation: "/tmp/private", metric: "Failed spend" };
test("redacts all free text before persistence, retains destination and event order on retry", async () => {
  for (const value of [
    "/Users/example/path", "~/.config", "file:///tmp/private", "C:\\Users\\example", "a@b.org",
    "npm run validate", "git status", "tool --private", "test.local", "test-macbook", "session 123",
    "thread abc", "account name", "10.0.0.1", "Bearer " + "x".repeat(12), "sk-" + "x".repeat(16),
    "API_KEY=" + "x".repeat(10), "a".repeat(40), "safe\nuname -a",
  ]) {
    const data = submit({ ...finding, title: value, observation: value, proposal: value, metric: value, role: value,
      provider: value, model: value, expectedSaving: value, evidenceRef: value });
    expect(encode(data)).not.toContain(value);
    expect(data.title).toBe("Redacted");
  }
  const item = submit(finding);
  expect(item.title).toBe("Repeat checks");
  expect(item.id).toBe(submit({ ...finding, severity: "low" }).id);
  expect(item.id).not.toBe(submit({ ...finding, observation: "/tmp/other" }).id);
  remote.offline = true;
  await deliver(remote, [["submit", item]], root);
  const update = resolution(item.id, "triaged", "a@b.org", "123abcd", "/tmp/private");
  expect(update.eventId).toMatch(/^[a-f0-9]{32}$/);
  expect(update.owner).toBe("Redacted");
  expect(update.measuredEffect).toBe("Redacted");
  expect((await deliver(remote, [["setStatus", update]], root)).pending).toBe(2);
  const jobs = [...new Bun.Glob("**/*.pending").scanSync({ cwd: root, absolute: true })];
  expect(jobs).toHaveLength(2);
  for (const path of jobs) {
    expect(readFileSync(path, "utf8")).not.toContain("private");
    expect(statSync(path).mode & 0o777).toBe(0o600);
  }
  remote.offline = false;
  remote.site = "https://example.convex.site";
  expect((await deliver(remote, [], root)).sent).toBe(0);
  remote.site = site;
  expect((await deliver(remote, [], root)).sent).toBe(2);
  await deliver(remote, [["submit", item]], root);
  expect(remote.records.get(item.id)?.status).toBe("triaged");
});

test("unconfigured submissions drain only to loopback", async () => {
  const item = submit({ area: "gate", severity: "medium", title: "Slow validation", observation: "Repeated runs" });
  expect((await deliver(null, [["submit", item]], root)).pending).toBe(1);
  expect(pending(join(root, "local"))).toHaveLength(1);
  remote.site = "https://example.convex.site";
  expect((await deliver(remote, [], root)).sent).toBe(0);
  remote.site = site;
  expect((await deliver(remote, [], root)).sent).toBe(1);
});

test("saved credentials only work for loopback and environment config wins", () => {
  const path = join(root, "onco-local.json");
  atomicJson(path, { site: "https://example.convex.site", token: "x".repeat(32) });
  expect(() => config(path, {})).toThrow("loopback");
  expect(config(path, { ONCO_MIRROR_SITE: site }).token).toBe("");
  atomicJson(path, { site, token: "x".repeat(32), local: true });
  expect(config(path, {}).local).toBeTrue();
});

test("status validation and unknown IDs cannot poison the queue", async () => {
  const { id } = submit(finding);
  expect(() => resolution("bad", "open")).toThrow();
  expect(() => resolution(id, "other")).toThrow();
  expect(() => resolution(id, "open", "", "/bad")).toThrow();
  await expect(deliver(remote, [["setStatus", resolution(id, "done")]], root)).rejects.toThrow("Unknown feedback id");
  expect((await deliver(remote, [], root)).pending).toBe(0);
});

test("feedback list paginates with the filter and strips internal keys", async () => {
  const items = await feedbackList(async (op, args) => {
    expect(op).toBe("opsList");
    const { cursor } = args?.paginationOpts as Dict;
    expect(args).toEqual({ status: "open", paginationOpts: { cursor, numItems: 50 } });
    return { page: [{ _id: "hidden", _creationTime: 1, id: cursor ?? "first" }], isDone: cursor === "next", continueCursor: "next" };
  }, "open");
  expect(items).toEqual([{ id: "first" }, { id: "next" }]);
});

test("modal prices, UTC dates, interrupted runs, unique repeated jobs and idempotent ingestion", async () => {
  function trace(name: string, worktree: string, where = "modal", pid = 0) {
    const path = join(root, "20261211-" + name);
    atomicJson(join(path, "meta.json"), { where, worktree, pid, started: "2026-12-11T19:00:00-08:00", jobs: [{ name: "private", cmd: "npm run lint" }] });
    return path;
  }
  const path = trace("first", "/worktrees/t3-123bd678-6dcf81135ee31a1f");
  trace("interrupted", "/worktrees/t3-other");
  trace("skip", "/tmp/local", "local");
  trace("running", "/tmp/active", "modal", process.pid);
  const row = { job: "private", cpu: 1, memory_mb: 1024, user_s: 18, sys_s: 2, max_rss_mb: 2048, where: "modal", exit: 1, wall_s: 10 };
  atomicJson(join(path, "summary.json"), { jobs: [row, { ...row, est_usd: 0.5 }] });
  const data = modalRows(since, root);
  expect(data.run.filter(r => r.interrupted)).toHaveLength(1);
  expect(data.run).toHaveLength(2);
  const [a, b] = data.job;
  expect(a.estUsd).toBeCloseTo(20 * (0.00003942 + 0.00000672), 12);
  expect(a).toMatchObject({ kind: "lint", branchClass: "coordinator", day: "2026-12-12", failed: true });
  expect(b.estUsd).toBe(0.5);
  expect(a.job).not.toBe(b.job);
  expect(encode(data)).not.toContain("private");
  for (const n of [4, 0]) expect((await deliver(remote, ingest(data), join(root, "jobs"))).changed).toBe(n);
});

test("billing by app and resource uses decimal sums and runs outside the repository", () => {
  const row = { interval_start: "2026-12-13T00:00:00", description: "onco-gates", resource: "CPU", cost: "0.01" };
  const data = billingRows(since, (args, cwd) => {
    expect(cwd).toBe("/tmp");
    expect(args).toEqual(["billing", "report", "--start", since, "--show-resources", "--json"]);
    return JSON.stringify([row, row, { ...row, description: "different" }, { ...row, resource: "Memory" },
      { ...row, resource: "Other", cost: "0.1" }, { ...row, resource: "Other", cost: "2e-1" }]);
  });
  expect(data.billing.map(r => r.usd)).toEqual([0.02, 0.01, 0.3]);
});

test("ledger revision, trajectory replay, dropped results and mixed models", () => {
  const run = { event: "run", pool: "5", commit: "test", branch: "private", at: "2026-12-12T00:00:00Z",
    usage: { input: 100, cached: 40, output: 20, providers: ["codex"] }, resultsAdded: 4, verification: { byPmid: { 1: 2, 2: 3 } } };
  const trace = { event: "trajectory", pool: "5", commit: "test", trajectory: { complete: true,
    settings: ["gpt-6.3-astra/high", "claude-sonnet-5-5/medium"], total: { requests: 2, uncached: 60, read: 40, output: 20 } } };
  const rows = [run, { ...run, resultsAdded: 6 }, trace, { event: "merge", pool: "5", dropped: ["2"] },
    { ...run, commit: "rescue", kind: "fix", usage: { input: 7, cached: 2, output: 3, providers: ["private"], models: ["private"] } }];
  const path = join(root, "ledger");
  writeFileSync(path, rows.map(encode).join("\n"));
  const [pool, fix] = tokenRows(since, path).usage;
  expect(pool).toMatchObject({ model: "mixed", requests: 2, resultsAdded: 6, uncached: 60, cacheRead: 40, verifiedResults: 2 });
  expect(fix).toMatchObject({ taskKind: "fix", provider: "unknown", model: "unknown" });
  expect(encode([pool, fix])).not.toContain("private");
  expect(tokenRows("2026-12-13", path).usage).toEqual([]);
});

test("snapshot enforces the public contract and preserves the last good copy on any failure", async () => {
  const path = join(root, "snapshot");
  await snapshot(remote.call, path, () => extra);
  const result = JSON.parse(readFileSync(path, "utf8"));
  expect(result).toEqual(fixture);
  expect(result.fixture).toBeFalse();
  expect(statSync(path).mode & 0o777).toBe(0o644);
  const keys = (value: object, names: string) => expect(Object.keys(value).sort()).toEqual(names.split(" ").sort());
  keys(result, "generatedAt budget modal tokens yield feedback fixture effortBreakdown sinkTrends evalScoreboard");
  keys(result.budget, "modalDailyUsd");
  keys(result.yield, "costPerVerifiedResultUsd tokensPerVerifiedResult");
  keys(result.feedback, "open byStatus items");
  keys(result.feedback.byStatus, statuses.join(" "));
  keys(result.modal, "days byKind byBranchClass");
  keys(result.tokens, "days byTaskKind");
  for (const [section, name, fields] of [
    ["modal", "days", "day estUsd billedUsd jobs failedJobs failedUsd cpuUtilPct memUtilPct interruptedRuns"],
    ["modal", "byKind", "kind jobs estUsd failedUsd cpuUtilPct memUtilPct"],
    ["modal", "byBranchClass", "class jobs estUsd"],
    ["tokens", "days", "day provider model requests uncached cacheRead output"],
    ["tokens", "byTaskKind", "kind tasks uncached cacheRead output resultsAdded verifiedResults"],
    ["feedback", "items", "id createdAt area severity title status expectedSaving evidenceRef resolvedBy measuredEffect"],
  ]) for (const row of result[section][name]) keys(row, fields);
  for (const item of result.feedback.items) {
    for (const key of ["title", "expectedSaving", "evidenceRef", "measuredEffect"]) {
      if (item[key]) expect(clean(item[key])).toBe(item[key]);
    }
  }
  for (const value of ["/tmp/test", "a@b.org", "tool --flag", "npm run validate", "sk-testsecret"]) {
    await expect(snapshot(remote.call, path, () => ({ ...extra, effortBreakdown: [{ model: value }] }))).rejects.toThrow("private telemetry");
    await expect(snapshot(remote.call, path, () => ({ ...extra, evalScoreboard: { [value]: 1 } }))).rejects.toThrow("private telemetry");
  }
  await expect(snapshot(remote.call, path, () => ({ ...extra, feedback: {} }))).rejects.toThrow("Unexpected telemetry");
  const unsafe = dashboard();
  unsafe.feedback.items[0].title = "/tmp/test";
  await expect(snapshot(async () => unsafe, path, () => extra)).rejects.toThrow("Unexpected public feedback");
  Object.assign(unsafe.feedback.items[0], { title: "safe", observation: "private" });
  await expect(snapshot(async () => unsafe, path, () => extra)).rejects.toThrow("Unexpected public feedback");
  await expect(snapshot(async () => ({ ...dashboard(), private: 1 }), path, () => extra)).rejects.toThrow("Bad dashboard");
  remote.offline = true;
  await expect(snapshot(remote.call, path, () => extra)).rejects.toThrow("offline");
  expect(JSON.parse(readFileSync(path, "utf8"))).toEqual(result);
});

test("missing supplement still keeps live data", async () => {
  const path = join(root, "snapshot");
  await snapshot(remote.call, path, () => ({}));
  expect(JSON.parse(readFileSync(path, "utf8"))).toEqual({ ...dashboard(), fixture: false });
});

test("local snapshot queries only the public dashboard without credentials", async () => {
  await expect(localDashboard("ingest")).rejects.toThrow("Only the dashboard");
  const data = await localDashboard("opsDashboard", async (url, body, timeout, token) => {
    expect(url).toBe("http://127.0.0.1:3210/api/query");
    expect(JSON.parse(body.toString())).toEqual({ path: "ops:dashboard", args: {}, format: "json" });
    expect(token).toBeUndefined();
    expect(timeout).toBe(10000);
    return { status: "success", value: dashboard() };
  });
  expect(data).toEqual(dashboard());
});
