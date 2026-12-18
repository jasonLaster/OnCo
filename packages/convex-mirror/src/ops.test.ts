import { afterEach, beforeEach, expect, test } from "bun:test";
import { getFunctionName } from "convex/server";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import fixture from "../../../public/ops-dashboard.json";
import * as convexOps from "../convex/ops.js";
import router from "../convex/http.js";
import { atomicJson, config, encode, HttpError, pending, type Client } from "./mirror";
import {
  autoSync, billingRows, clean, deliver, enqueueStamped, exportJobs, feedbackList, importQueues, ingest, listFeedback, localDashboard,
  modalRows, opsConfig, opsPaths, queueStatus, register, resolution, snapshot, statuses, submit, tokenRows,
} from "./ops";

const { effortBreakdown, sinkTrends, evalScoreboard, ...base } = fixture;
const extra = { effortBreakdown, sinkTrends, evalScoreboard };
const dashboard = () => {
  const { fixture: flag, ...data } = base;
  expect(flag).toBeFalse();
  return structuredClone(data);
};
const since = "2026-12-11", site = "http://127.0.0.1:3511", hosted = "https://example.convex.site";
type Dict = Record<string, unknown>;
class Fake implements Client {
  site = site;
  offline = false;
  noRestore = false;
  calls: string[] = [];
  records = new Map<string, Dict>();
  call: Client["call"] = async (op, args = {}) => {
    if (this.offline) throw Error("offline");
    if (op === "restore") {
      if (this.noRestore) throw new HttpError(400, false);
      const item = args.item as Dict;
      this.calls.push("restore " + item.id);
      if (this.records.has(item.id as string)) return null;
      this.records.set(item.id as string, { ...item });
      return item.id;
    }
    if (op === "opsList") return { page: [...this.records.values()].filter(r => r.id), isDone: true, continueCursor: "" };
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
    this.calls.push(op + " " + id);
    if (op === "submit") {
      if (!this.records.has(id)) this.records.set(id, args);
    } else if (op === "setStatus") {
      if (!this.records.has(id)) return null;
      Object.assign(this.records.get(id)!, args);
    } else throw Error(op);
    return id;
  };
}
let home: string, root: string, remote: Fake;
beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), "ops-"));
  root = join(home, "queue");
  mkdirSync(root);
  remote = new Fake();
});
afterEach(() => rmSync(home, { recursive: true, force: true }));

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

test("unconfigured submissions wait for the hosted store of record, never a loopback mirror", async () => {
  const item = submit({ area: "gate", severity: "medium", title: "Slow validation", observation: "Repeated runs" });
  expect((await deliver(null, [["submit", item]], root)).pending).toBe(1);
  expect(pending(join(root, "record"))).toHaveLength(1);
  expect((await deliver(remote, [], root)).sent).toBe(0);
  remote.site = hosted;
  expect((await deliver(remote, [], root)).sent).toBe(1);
  expect(remote.records.has(item.id)).toBeTrue();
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
  atomicJson(join(path, "summary.json"), { finished: "2026-12-12T04:11:12Z", jobs: [row, { ...row, est_usd: 0.5 }] });
  writeFileSync(join(path, "events.jsonl"), [
    encode({phase: "command", event: "start", job: "private", at: "2026-12-12T04:10:00Z"}),
    encode({phase: "command", event: "end", job: "private", at: "2026-12-12T04:10:10Z"}),
  ].join("\n"));
  const data = modalRows(since, root);
  expect(data.run[0].hour).toBe("2026-12-12T03:00:00.000Z");
  expect(data.job[0].finishedAt).toBe("2026-12-12T04:10:10.000Z");
  expect(data.job[1].finishedAt).toBe("2026-12-12T04:11:12.000Z");
  expect(data.job[0].hour).toBe("2026-12-12T04:00:00.000Z");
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
  expect(pool).toMatchObject({ hour: "2026-12-12T00:00:00.000Z", verifiedKnown: true, model: "mixed", requests: 2, resultsAdded: 6, uncached: 60, cacheRead: 40, verifiedResults: 2 });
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

// A legacy per-checkout queue root, as old code left it in packages/convex-mirror/.convex/ops.
function legacyQueue(name: string, dir: string, jobs: [string, unknown][]) {
  const path = join(home, name);
  for (const [file, job] of jobs) atomicJson(join(path, dir, file), job);
  return path;
}
const loopbackQueue = "fe9caaa6ad03ad51f45975cc"; // the queue name old code gave http://127.0.0.1:3211
const stamped = (n: number) => `17975${String(n).padStart(14, "0")}-0000000${n}.pending`;

test("stranded checkout queues are copied into one queue, delivered in time order, and pruned only after delivery", async () => {
  const a = submit({ area: "gate", severity: "high", title: "First", observation: "Seen in one checkout" });
  const b = submit({ area: "data", severity: "low", title: "Second", observation: "Seen in another" });
  const coordinator = legacyQueue("coordinator", loopbackQueue, [[stamped(1), ["submit", a]], [stamped(4), ["setStatus", resolution(a.id, "done")]]]);
  const worker = legacyQueue("worker", "local", [[stamped(2), ["submit", b]], [stamped(3), ["setStatus", resolution(b.id, "triaged")]]]);
  legacyQueue("worker", "not-a-queue", [[stamped(5), ["submit", a]]]);
  atomicJson(join(worker, "local", "bad.pending"), ["drop", {}]);
  const sources = [coordinator, worker];

  expect(importQueues(sources, root)).toEqual({ copied: 4, skipped: 0, pruned: 0, invalid: 1 });
  expect(importQueues(sources, root)).toEqual({ copied: 0, skipped: 4, pruned: 0, invalid: 1 });
  expect(pending(join(root, "record"))).toEqual([1, 2, 3, 4].map(stamped));
  expect(pending(join(coordinator, loopbackQueue))).toHaveLength(2);
  expect(pending(join(worker, "local"))).toEqual([stamped(2), stamped(3), "bad.pending"]);
  expect(readFileSync(join(root, "record", stamped(1)))).toEqual(readFileSync(join(coordinator, loopbackQueue, stamped(1))));
  expect(statSync(join(root, "record", stamped(1))).mode & 0o777).toBe(0o600);

  // Nothing is pruned before delivery, and only a file whose bytes were delivered is pruned.
  expect(importQueues(sources, root, true).pruned).toBe(0);
  remote.site = hosted;
  expect(await deliver(remote, [], root)).toMatchObject({ sent: 4, pending: 0 });
  expect(remote.calls).toEqual([`submit ${a.id}`, `submit ${b.id}`, `setStatus ${b.id}`, `setStatus ${a.id}`]);
  expect(remote.records.get(a.id)?.status).toBe("done");
  atomicJson(join(worker, "local", stamped(3)), ["setStatus", resolution(b.id, "rejected")]);
  expect(importQueues(sources, root, true)).toMatchObject({ pruned: 3, skipped: 1 });
  expect(pending(join(coordinator, loopbackQueue))).toEqual([]);
  expect(pending(join(worker, "local"))).toEqual([stamped(3), "bad.pending"]);
  expect(queueStatus(opsPaths(home))).toMatchObject({ pending: {}, delivered: 4, recovered: 4, rejected: 0 });
});

test("a checkout's own legacy queue joins the shared queue on its next write", async () => {
  const a = submit({ area: "gate", severity: "high", title: "Old", observation: "Queued by old code" });
  const own = legacyQueue("own", "local", [[stamped(1), ["submit", a]]]);
  const b = submit({ area: "gate", severity: "high", title: "New", observation: "Queued now" });
  expect((await deliver(null, [["submit", b]], root, [own])).pending).toBe(2);
  expect(pending(join(root, "record"))).toHaveLength(2);
  remote.site = hosted;
  expect((await deliver(remote, [], root, [own])).sent).toBe(2);
  await deliver(remote, [], root, [own]);
  expect(existsSync(join(own, "local", stamped(1)))).toBeFalse();
});

test("feedback list works offline from the last known store state plus the queue, and says which", async () => {
  const a = submit({ area: "gate", severity: "high", title: "Stored", observation: "Delivered earlier" });
  const b = submit({ area: "data", severity: "low", title: "Queued", observation: "Not yet delivered" });
  const paths = opsPaths(home);
  let listed = await listFeedback(null, paths);
  expect(listed).toMatchObject({ showing: "no store state yet", asOf: null, queued: 0, items: [] });

  remote.site = hosted;
  await deliver(remote, [["submit", a]], root);
  listed = await listFeedback(remote, paths);
  expect(listed.showing).toBe("store");
  expect(listed.items.map(item => item.id)).toEqual([a.id]);
  expect(statSync(paths.cache).mode & 0o777).toBe(0o600);

  remote.offline = true;
  await deliver(remote, [["submit", b], ["setStatus", resolution(a.id, "in_progress", "coordinator")]], root);
  listed = await listFeedback(remote, paths, "in_progress");
  expect(listed.showing).toBe("last known store state plus queued changes");
  expect(listed.queued).toBe(2);
  expect(listed.items).toEqual([expect.objectContaining({ id: a.id, status: "in_progress", owner: "coordinator", queued: "status" })]);
  listed = await listFeedback(null, paths, "open");
  expect(listed.items).toEqual([expect.objectContaining({ id: b.id, title: "Queued", status: "open", queued: "submit" })]);
  expect(listed.items[0].createdAt).toMatch(/^\d{4}-\d\d-\d\dT/);
});

test("recovered store exports restore after live writes and never block them", async () => {
  const at = (day: number) => `2026-12-${day}T10:00:00.000Z`;
  const old = { _id: "x", _creationTime: 1, id: "fb-" + "a".repeat(24), area: "gate", severity: "high", title: "Old item",
    observation: "From the stopped store", source: { provider: "codex", model: "unknown", role: "worker" },
    status: "done", createdAt: at(10), updatedAt: at(12), resolvedBy: "abc1234" };
  const events = [{ _id: "y", _creationTime: 1, id: old.id, eventId: old.id, at: at(10), status: "open" },
    { _id: "z", _creationTime: 1, id: old.id, eventId: "b".repeat(32), at: at(12), status: "done", resolvedBy: "abc1234" }];
  const usage = [{ _id: "u", _creationTime: 1, revision: "r1", day: "2026-12-10", provider: "codex", model: "unknown",
    taskKind: "pool", requests: 1, uncached: 2, cacheRead: 3, output: 4, resultsAdded: 5, verifiedResults: 5 }];
  const jobs = [...exportJobs([old], events, { usage })];
  expect(jobs.map(j => [j.dest, j.job[0]])).toEqual([["restore", "restore"], ["record", "ingest"]]);
  expect(encode(jobs.map(j => j.job))).not.toContain("_creationTime");
  expect((jobs[0].job[1] as { events: unknown[] }).events).toHaveLength(2);
  for (const dest of ["restore", "record"]) {
    const mine = jobs.filter(j => j.dest === dest).map(j => [j.stamp, j.job] as [bigint, typeof j.job]);
    expect(await enqueueStamped(root, dest, mine)).toEqual({ queued: 1, skipped: 0 });
    expect(await enqueueStamped(root, dest, mine)).toEqual({ queued: 0, skipped: 1 });
  }
  // A deployment without the restore operation still takes live writes; a change to an item
  // that is waiting to be restored waits behind it rather than being rejected.
  remote.site = hosted;
  remote.noRestore = true;
  const fresh = submit({ area: "data", severity: "low", title: "New", observation: "Filed after the outage" });
  let result = await deliver(remote, [["submit", fresh], ["setStatus", resolution(old.id, "in_progress")]], root);
  expect(result).toMatchObject({ sent: 2, pending: 2 });
  expect(result.rejected).toBeUndefined();
  expect(pending(join(root, "restore"))).toHaveLength(2);
  expect(remote.records.has(fresh.id)).toBeTrue();
  remote.noRestore = false;
  remote.calls = [];
  result = await deliver(remote, [], root);
  expect(result).toMatchObject({ sent: 2, pending: 0 });
  expect(remote.calls).toEqual([`restore ${old.id}`, `setStatus ${old.id}`]);
  expect(remote.records.get(old.id)).toMatchObject({ status: "in_progress", createdAt: at(10) });
  // Restoring an id the store already holds is a no-op that still counts as delivered.
  const { _id, _creationTime, ...plain } = old;
  await enqueueStamped(root, "restore", [[BigInt(2), ["restore", { item: plain, events: [] }]]]);
  expect((await deliver(remote, [], root)).sent).toBe(1);
});

test("the registered store pins the record queue; other sites drain only their own writes", async () => {
  const paths = opsPaths(home), credentials = join(home, "cloud.json");
  atomicJson(credentials, { site: hosted, token: "x".repeat(32) });
  const loopback = join(home, "local.json");
  atomicJson(loopback, { site, token: "x".repeat(32) });
  const answer = (fail = false) => ((url: string) => ({ site: url, call: async () => {
    if (fail) throw Error("offline");
    return { page: [], isDone: true, continueCursor: "" };
  } })) as unknown as typeof import("./mirror").client;
  await expect(register(loopback, paths, answer())).rejects.toThrow("hosted");
  await expect(register(credentials, paths, answer(true))).rejects.toThrow("offline");
  expect(existsSync(paths.store)).toBeFalse();
  expect(opsConfig(paths, {}).via).toBe("none");
  await register(credentials, paths, answer());
  const saved = readFileSync(paths.store, "utf8");
  expect(saved).not.toContain("x".repeat(32));
  expect(opsConfig(paths, {})).toMatchObject({ site: hosted, via: "registered hosted store" });
  expect(opsConfig(paths, { ONCO_MIRROR_SITE: site, ONCO_MIRROR_TOKEN: "y".repeat(32) })).toMatchObject({ site, via: "environment" });

  const item = submit({ area: "gate", severity: "high", title: "Pinned", observation: "Only the store of record" });
  await deliver(null, [["submit", item]], root);
  remote.site = "https://other.convex.site";
  expect((await deliver(remote, [], root)).sent).toBe(0);
  remote.site = hosted;
  expect((await deliver(remote, [], root)).sent).toBe(1);
});

function fakeConvex() {
  const tables = new Map<string, Dict[]>();
  let n = 0;
  const rows = (table: string) => tables.get(table) ?? tables.set(table, []).get(table)!;
  const db = {
    query: (table: string) => ({
      withIndex: (_index: string, build: (q: unknown) => unknown) => {
        const want: [string, unknown][] = [];
        const q = { eq: (field: string, value: unknown) => (want.push([field, value]), q) };
        build(q);
        return { unique: async () => rows(table).find(row => want.every(([f, v]) => row[f] === v)) ?? null };
      },
    }),
    insert: async (table: string, doc: Dict) => { rows(table).push({ _id: table + ++n, ...doc }); },
    replace: async (id: string, doc: Dict) => {
      for (const list of tables.values()) {
        const index = list.findIndex(r => r._id === id);
        if (index >= 0) list[index] = { ...doc, _id: id };
      }
    },
    delete: async (id: string) => {
      for (const list of tables.values()) {
        const index = list.findIndex(r => r._id === id);
        if (index >= 0) list.splice(index, 1);
      }
    },
    patch: async (id: string, doc: Dict) => {
      for (const list of tables.values()) for (const row of list) if (row._id === id) Object.assign(row, doc);
    },
  };
  return { tables: rows, ctx: { db } };
}
const restoreHandler = (convexOps.restore as unknown as { _handler: (ctx: unknown, args: unknown) => Promise<unknown> })._handler;

test("the restore mutation keeps dates and history, scrubs text, counts once and never overwrites", async () => {
  const { tables, ctx } = fakeConvex();
  const id = "fb-" + "c".repeat(24), at = "2026-12-10T10:00:00.000Z", later = "2026-12-11T10:00:00.000Z";
  const item = { id, area: "gate", severity: "high", title: "Kept", observation: "/Users/private/path",
    source: { provider: "codex", model: "unknown", role: "worker" }, status: "done", createdAt: at, updatedAt: later,
    resolvedBy: "abc1234", owner: "coordinator" };
  const events = [{ eventId: id, at, status: "open" }, { eventId: "d".repeat(32), at: later, status: "done", resolvedBy: "abc1234" },
    { eventId: id, at, status: "open" }];
  expect(await restoreHandler(ctx, { item, events })).toBe(id);
  expect(tables("feedback")).toEqual([expect.objectContaining({ id, createdAt: at, updatedAt: later, status: "done",
    observation: "Redacted", title: "Kept", resolvedBy: "abc1234" })]);
  expect(tables("feedbackEvents").map(e => [e.eventId, e.at, e.status])).toEqual([[id, at, "open"], ["d".repeat(32), later, "done"]]);
  expect(tables("opsFeedbackCounts")).toEqual([expect.objectContaining({ status: "done", count: 1 })]);
  expect(await restoreHandler(ctx, { item: { ...item, status: "open" }, events })).toBeNull();
  expect(tables("feedback")[0].status).toBe("done");
  expect(tables("opsFeedbackCounts")[0].count).toBe(1);
  for (const bad of [{ ...item, id: "fb-x" }, { ...item, createdAt: "yesterday" }, { ...item, updatedAt: "2026-12-01T00:00:00.000Z" },
    { ...item, resolvedBy: "/tmp" }]) {
    await expect(restoreHandler(ctx, { item: bad, events: [] })).rejects.toThrow("Invalid feedback");
  }
  await expect(restoreHandler(ctx, { item, events: [{ eventId: "short", at, status: "open" }] })).rejects.toThrow("Invalid feedback");
});

test("the ops token opens the ops operations and nothing else on the mirror route", async () => {
  const saved = { mirror: process.env.ONCO_MIRROR_TOKEN, ops: process.env.ONCO_OPS_TOKEN };
  const handler = (router.lookup("/mirror", "POST")![0] as unknown as { _handler: (ctx: unknown, request: Request) => Promise<Response> })._handler;
  const run = async (ref: unknown) => getFunctionName(ref as Parameters<typeof getFunctionName>[0]);
  const request = (authorization: string, op: string) => handler({ runQuery: run, runMutation: run },
    new Request("http://localhost/mirror", { method: "POST", headers: { authorization }, body: JSON.stringify({ op, args: {} }) }));
  try {
    process.env.ONCO_MIRROR_TOKEN = "m".repeat(40);
    process.env.ONCO_OPS_TOKEN = "o".repeat(40);
    for (const [op, fn] of [["opsList", "ops:list"], ["opsDashboard", "ops:dashboard"], ["submit", "ops:submit"],
      ["setStatus", "ops:setStatus"], ["ingest", "ops:ingest"], ["restore", "ops:restore"]]) {
      expect(await (await request("Bearer " + "o".repeat(40), op)).json()).toBe(fn);
      expect(await (await request("Bearer " + "m".repeat(40), op)).json()).toBe(fn);
    }
    for (const op of ["ledgerAppend", "put", "explorerUpsertClaims", "articleUpsert"]) {
      expect((await request("Bearer " + "o".repeat(40), op)).status).toBe(403);
    }
    expect((await request("Bearer " + "x".repeat(40), "opsList")).status).toBe(401);
    expect((await request("", "opsList")).status).toBe(401);
    process.env.ONCO_OPS_TOKEN = "short";
    expect((await request("Bearer short", "opsList")).status).toBe(401);
    delete process.env.ONCO_OPS_TOKEN;
    expect((await request("Bearer " + "o".repeat(40), "opsList")).status).toBe(401);
  } finally {
    for (const [key, value] of [["ONCO_MIRROR_TOKEN", saved.mirror], ["ONCO_OPS_TOKEN", saved.ops]] as const) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test("backfill preserves daily counts and reverses hour and Pacific day corrections", async () => {
  const { tables, ctx } = fakeConvex();
  const handler = (convexOps.ingest as unknown as { _handler: (ctx: unknown, args: unknown) => Promise<number> })._handler;
  const run = { runId: "a", day: "2026-12-18", interrupted: true };
  const put = (row: Dict) => handler(ctx, { batch: { type: "run", rows: [row] } });
  expect(await put(run)).toBe(1);
  expect(tables("opsHourly")).toHaveLength(0);
  const first = { ...run, hour: "2026-12-18T07:00:00.000Z", fullSuite: true };
  expect(await put(first)).toBe(1);
  expect(await put(first)).toBe(0);
  expect(await put(run)).toBe(0);
  expect(tables("opsPacificDaily")[0]).toMatchObject({start: "2026-12-17", fullSuiteRuns: 1});
  expect(await put({ ...first, hour: "2026-12-18T08:00:00.000Z" })).toBe(1);
  expect(tables("opsHourly").map(r => r.start)).toEqual(["2026-12-18T08:00:00.000Z"]);
  expect(tables("opsPacificDaily").map(r => r.start)).toEqual(["2026-12-18"]);
  expect(tables("opsDaily")[0].interruptedRuns).toBe(1);
  await expect(put({ ...first, hour: "2026-12-18T08:01:00.000Z" })).rejects.toThrow("hour");
});

test("automatic sync queues once offline and drains unchanged rows on registration", async () => {
  const rows = {run: [{runId: "a", interrupted: true}]};
  const sync = (target: Client | null) => autoSync(target, "sync-modal", () => rows, root);
  expect(await sync(null)).toMatchObject({pending: 1});
  expect(await sync(null)).toMatchObject({pending: 1});
  remote.site = hosted;
  expect(await sync(remote)).toMatchObject({pending: 0, sent: 1, changed: 1});
  expect(await sync(remote)).toMatchObject({sent: 0});
  rows.run[0].interrupted = false;
  expect(await sync(remote)).toMatchObject({sent: 1, changed: 1});
});
