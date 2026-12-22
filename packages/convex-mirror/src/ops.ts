/** File feedback and sync aggregate operational measurements to the OnCo mirror. */
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
  appendFileSync, chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync,
  statSync, unlinkSync, writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { gunzipSync } from "node:zlib";
import type { OpsDashboard } from "../../../src/lib/ops-dashboard";
import { createHash } from "node:crypto";
import { hourOf, ptDay } from "../convex/opsMetrics.js";
import { collectConvex, due } from "./convex-usage";
import policy from "../convex/opsPrivacy.json";
import { DEFAULT_LOCAL_CONFIG, MIRROR_DIR, REPO_ROOT, sha256Hex as sha } from "./client";
import { atomicJson, batches, client, config, encode, HttpError, LEDGER, pending, post, withLock, type Call, type Client } from "./mirror";

const privateText = new RegExp(policy.private.join("|"), "i");
export const statuses = ["open", "triaged", "in_progress", "done", "rejected"];
const areas = ["modal", "tokens", "brief", "tooling", "data", "gate", "other"];
const severities = ["low", "medium", "high"];
const feedbackId = /^fb-[0-9a-f]{24}$/;
const commitSha = /^[a-f0-9]{7,40}$/;
const timestamp = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/;
type Dict = Record<string, unknown>;
// Historical ledger rows can lack counters now required by the ingestion writer.
type Trace = {
  complete: boolean;
  settings?: string[];
  total: { uncached: number; read: number; output: number; requests: number };
};
type Run = {
  event: "run"; pool: string; branch: string; commit: string; kind?: string; at: string; resultsAdded: number;
  trajectory?: Trace;
  usage?: { input: number; cached?: number; output: number; requests?: number; providers?: string[]; models?: string[] };
  verification?: { byPmid: Record<string, number> };
};
type LedgerEvent = Run | { event: "trajectory"; pool: string; commit: string; trajectory: Trace }
  | { event: "merge"; pool: string; dropped: string[] };
type Job = ["submit" | "setStatus" | "ingest" | "restore", Dict];
const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));

export function clean(value: string) {
  const text = value.trim();
  return privateText.test(text) ? "Redacted" : text.slice(0, 512);
}

export function submit(fields: Record<string, string | undefined>) {
  const { area, severity, title, observation, provider, model, role } = fields;
  if (!area || !areas.includes(area) || !severity || !severities.includes(severity) || !title?.trim() || !observation?.trim()) {
    throw new UsageError("Expected an area, severity, title and observation");
  }
  // Hash before redaction so unrelated findings with private details do not collide.
  const id = "fb-" + sha(encode([area, title.trim(), observation.trim()])).slice(0, 24);
  const source = { provider: clean(provider || "unknown"), model: clean(model || "unknown"), role: clean(role || "unknown") };
  const optional: Dict = {};
  for (const key of ["proposal", "metric", "evidenceRef", "expectedSaving"]) {
    if (fields[key]) optional[key] = clean(fields[key]);
  }
  return { id, area, severity, title: clean(title), observation: clean(observation), source, ...optional };
}

export function resolution(id: string, status: string, owner?: string, resolvedBy?: string, effect?: string) {
  if (!feedbackId.test(id)) throw new UsageError("Expected a feedback id");
  if (!statuses.includes(status)) throw new UsageError("Expected a feedback status");
  if (resolvedBy && !commitSha.test(resolvedBy)) throw new UsageError("Expected a commit SHA");
  return { id, eventId: randomBytes(16).toString("hex"), status, ...(resolvedBy && { resolvedBy }),
    ...(owner && { owner: clean(owner) }), ...(effect && { measuredEffect: clean(effect) }) };
}

// One machine-wide queue outside every checkout, so removing a worktree never removes a write.
// The hosted deployment is the store of record (owner decision, 18 December 2026).
//   queue/record   jobs for the store of record, delivered in name (time) order
//   queue/restore  history recovered from an earlier store; drained after record, so a
//                  deployment without the restore operation holds only these back
//   queue/<hash>   jobs addressed to another site named in the environment, such as a
//                  loopback test mirror; only that site drains them
//   queue/rejected status changes for an id the store does not hold, kept for inspection
// delivered.jsonl and recovered.jsonl are receipts: an original is pruned only after its
// copy was delivered with the same digest.
export const OPS_HOME = process.env.ONCO_OPS_HOME || join(homedir(), ".onco-modal/ops");
export function opsPaths(home = OPS_HOME) {
  return { home, queue: join(home, "queue"), store: join(home, "store.json"), cache: join(home, "feedback-cache.json") };
}
const LEGACY_QUEUE = join(MIRROR_DIR, ".convex/ops");
const RECORD = "record", RESTORE = "restore", REJECTED = "rejected";
const loopbackSite = /^http:\/\/127\.0\.0\.1:\d+$/;
const hostedSite = /^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.convex\.site$/;
const jobOps = new Set(["submit", "setStatus", "ingest", "restore"]);
const jobName = /^\d+-[0-9a-f]{8}\.pending$/;
const siteQueue = (site: string) => sha(site).slice(0, 24);
const nowIso = () => new Date().toISOString();
const nanos = (ms: number) => BigInt(ms) * BigInt(1_000_000);
const stampTime = (name: string) => new Date(Number(BigInt(name.split("-")[0]) / BigInt(1_000_000))).toISOString();

function log(path: string) {
  if (!existsSync(path)) return [];
  return readFileSync(path, "utf8").split("\n").filter(Boolean).map(line => JSON.parse(line) as Dict);
}
function append(path: string, entry: Dict) {
  appendFileSync(path, encode(entry) + "\n", { mode: 0o600 });
}
function writeRaw(path: string, data: Buffer) {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const tmp = path + "." + randomBytes(8).toString("hex");
  try {
    writeFileSync(tmp, data, { flag: "wx", mode: 0o600 });
    renameSync(tmp, path);
  } finally {
    rmSync(tmp, { force: true });
  }
}
type Queued = { dest: string; name: string; path: string };
const byName = (a: Queued, b: Queued) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
function jobsIn(root: string, dests: string[]): Queued[] {
  return dests.flatMap(dest => pending(join(root, dest)).map(name => ({ dest, name, path: join(root, dest, name) }))).sort(byName);
}
function queues(root: string) {
  return existsSync(root) ? readdirSync(root).filter(name =>
    name !== REJECTED && statSync(join(root, name)).isDirectory()).sort() : [];
}
function isJob(value: unknown): value is Job {
  return Array.isArray(value) && value.length === 2 && jobOps.has(value[0]) &&
    !!value[1] && typeof value[1] === "object" && !Array.isArray(value[1]);
}
const jobId = (job: Job) => String((job[0] === "restore" ? (job[1].item as Dict)?.id : job[1].id) ?? "");

/** Read a hosted credentials file without returning anything but the validated pair. */
function hostedCredentials(path: string) {
  const saved = read(path);
  const { site, token } = saved.config ? read(saved.config) : saved;
  if (typeof site !== "string" || !hostedSite.test(site) || typeof token !== "string" || token.length < 32) {
    throw new UsageError("Expected a hosted Convex site and token");
  }
  return { site, token };
}

/**
 * Resolve the one ops store for this machine: the environment pair first, then the
 * registered credentials file. A checkout's own loopback config is never used, because a
 * worker's throwaway backend must not swallow everyone's queue.
 */
export function opsConfig(paths = opsPaths(), env: Record<string, string | undefined> = process.env) {
  if (env.ONCO_MIRROR_SITE) {
    const { site, token } = config(DEFAULT_LOCAL_CONFIG, env);
    return { site, token, via: "environment" };
  }
  if (existsSync(paths.store)) return { ...hostedCredentials(paths.store), via: "registered hosted store" };
  return { site: "", token: "", via: "none" };
}
/** The site that drains the record queue: the registered store, else a hosted site in the environment. */
function recordSite(root: string, remote: Client | null) {
  const store = join(dirname(root), "store.json");
  if (existsSync(store)) return hostedCredentials(store).site;
  return remote && hostedSite.test(remote.site) ? remote.site : null;
}

// Legacy per-checkout queues were named "local" or by the SHA of a loopback site. Both were
// meant for the one ops store, which is now the hosted deployment of record.
let loopbackHashes: Set<string> | undefined;
function legacyDestination(dir: string) {
  if (dir === "local") return RECORD;
  if (!/^[0-9a-f]{24}$/.test(dir)) return null;
  loopbackHashes ??= new Set(Array.from({ length: 65535 }, (_, i) => siteQueue("http://127.0.0.1:" + (i + 1))));
  return loopbackHashes.has(dir) ? RECORD : dir;
}
function known(root: string) {
  return new Set([...log(join(root, "delivered.jsonl")).map(e => e.name as string),
    ...queues(root).flatMap(dest => pending(join(root, dest))), ...pending(join(root, REJECTED))]);
}

/**
 * Copy queued jobs from legacy per-checkout queue roots (packages/convex-mirror/.convex/ops)
 * into the shared queue. An original is deleted only with `prune`, and only when the
 * delivered receipt names that file with the same digest.
 */
export function importQueues(sources: string[], root: string, prune = false) {
  const delivered = new Map(log(join(root, "delivered.jsonl")).map(e => [e.name as string, e.digest as string]));
  const seen = known(root);
  const result = { copied: 0, skipped: 0, pruned: 0, invalid: 0 };
  for (const source of sources) {
    for (const dir of existsSync(source) ? readdirSync(source).sort() : []) {
      const dest = legacyDestination(dir);
      if (!dest) continue;
      for (const name of pending(join(source, dir))) {
        const from = join(source, dir, name), data = readFileSync(from), digest = sha(data);
        if (prune && delivered.get(name) === digest) {
          unlinkSync(from);
          result.pruned++;
          continue;
        }
        if (seen.has(name)) { result.skipped++; continue; }
        let job: unknown;
        try { job = JSON.parse(data.toString("utf8")); } catch { job = null; }
        if (!jobName.test(name) || !isJob(job)) { result.invalid++; continue; }
        writeRaw(join(root, dest, name), data);
        append(join(root, "recovered.jsonl"), { name, dest, origin: from, digest, at: nowIso() });
        seen.add(name);
        result.copied++;
      }
    }
  }
  return result;
}

/** Queue jobs under deterministic names, so queuing the same export twice adds nothing. */
export function enqueueStamped(root: string, dest: string, jobs: Iterable<[bigint, Job]>) {
  return withLock(root, async () => {
    const seen = known(root);
    let queued = 0, skipped = 0;
    for (const [stamp, job] of jobs) {
      const data = Buffer.from(encode(job) + "\n");
      const name = stamp + "-" + sha(data).slice(0, 8) + ".pending";
      if (seen.has(name)) { skipped++; continue; }
      writeRaw(join(root, dest, name), data);
      seen.add(name);
      queued++;
    }
    return { queued, skipped };
  });
}

/** Turn an export of an earlier store into restore and ingest jobs for the store of record. */
export function* exportJobs(feedback: Dict[], events: Dict[], telemetry: Record<string, Dict[]>) {
  const strip = (row: Dict) => Object.fromEntries(Object.entries(row).filter(([key]) => !key.startsWith("_")));
  const history = new Map<string, Dict[]>();
  for (const event of [...events].sort((a, b) => String(a.at).localeCompare(String(b.at)))) {
    const { id, ...rest } = strip(event);
    if (!history.has(id as string)) history.set(id as string, []);
    history.get(id as string)!.push(rest);
  }
  const restores: [bigint, Job, string][] = [];
  for (const row of feedback) {
    const item = strip(row);
    if (!feedbackId.test(String(item.id)) || !timestamp.test(String(item.createdAt))) throw new UsageError("Expected feedback rows");
    restores.push([nanos(Date.parse(String(item.createdAt))), ["restore", { item, events: history.get(item.id as string) ?? [] }], RESTORE]);
  }
  for (const [stamp, job, dest] of restores.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)) {
    yield { dest, stamp, job };
  }
  // Recovered telemetry is older than anything synced from now on: stamp it by its day so
  // it reaches the store first and a later sync of the same identity wins.
  for (const [type, rows] of Object.entries(telemetry)) {
    const sorted = rows.map(strip).sort((a, b) => encode([a.day, a]).localeCompare(encode([b.day, b])));
    let index = 0;
    for (const group of batches(sorted, 128, row => Buffer.byteLength(encode(row)))) {
      yield { dest: RECORD, stamp: nanos(Date.parse(String(group[0].day))) + BigInt(index++), job: ["ingest", { batch: { type, rows: group } }] as Job };
    }
  }
}

export async function deliver(remote: Client | null, calls: Iterable<Job>, root = opsPaths().queue,
  legacy = root === opsPaths().queue ? [LEGACY_QUEUE] : []) {
  const record = recordSite(root, remote);
  const isRecord = !remote || remote.site === record;
  const dest = isRecord ? RECORD : siteQueue(remote.site);
  return withLock(root, async () => {
    mkdirSync(join(root, dest), { recursive: true, mode: 0o700 });
    if (legacy.length) importQueues(legacy, root, true);
    // Retain the old nanosecond filename format and order even within one millisecond.
    const own = new Set<string>();
    let stamp = BigInt(jobsIn(root, [dest]).at(-1)?.name.split("-")[0] ?? 0);
    for (const call of calls) {
      const now = nanos(Date.now());
      stamp = now > stamp ? now : stamp + BigInt(1);
      const name = stamp + "-" + randomBytes(4).toString("hex") + ".pending";
      atomicJson(join(root, dest, name), call);
      own.add(name);
    }
    const lanes = isRecord ? [[RECORD, ...(remote ? [siteQueue(remote.site)] : [])], [RESTORE]] : [[dest]];
    let sent = 0, changed = 0, rejected = 0, waiting = 0, unknown = false;
    for (const lane of lanes) {
      const jobs = jobsIn(root, lane);
      let done = 0;
      for (const { name, path } of jobs) {
        if (!remote) break;
        const data = readFileSync(path);
        const [op, args]: Job = JSON.parse(data.toString("utf8"));
        let result;
        try { result = await remote.call(op, args); }
        catch (error) {
          console.error("Mirror request pending", error instanceof HttpError ? error.status : "");
          break;
        }
        done++;
        if (op === "setStatus" && result === null) {
          // An item still waiting to be restored takes its later changes after it. Anything else
          // is kept aside for inspection, out of the way of the jobs behind it.
          const later = lane[0] !== RESTORE && jobsIn(root, [RESTORE]).some(job => jobId(read(job.path)) === args.id);
          mkdirSync(join(root, later ? RESTORE : REJECTED), { recursive: true, mode: 0o700 });
          renameSync(path, join(root, later ? RESTORE : REJECTED, name));
          if (!later) {
            rejected++;
            unknown ||= own.has(name);
          }
          continue;
        }
        if (op === "ingest") changed += Number(result);
        // Receipt first: a crash before the unlink only causes an idempotent resend.
        append(join(root, "delivered.jsonl"), { name, op, id: jobId([op, args]) || null, digest: sha(data), at: nowIso() });
        unlinkSync(path);
        sent++;
      }
      waiting += jobs.length - done;
    }
    if (unknown) throw new UsageError("Unknown feedback id", 1);
    return { sent, pending: waiting, changed, ...(rejected && { rejected }) };
  });
}

/** Apply queued, undelivered submissions, restores and status changes to a list of store rows. */
export function overlay(rows: Dict[], root: string) {
  const items = rows.map(row => ({ ...row }));
  const byId = new Map(items.map(item => [item.id as string, item]));
  let queued = 0;
  for (const { name, path } of jobsIn(root, queues(root))) {
    let job: unknown;
    try { job = read(path); } catch { continue; }
    if (!isJob(job) || job[0] === "ingest") continue;
    queued++;
    const id = jobId(job), at = stampTime(name);
    if (job[0] === "restore" && !byId.has(id)) {
      const item = { ...(job[1].item as Dict), queued: "restore" };
      items.push(item);
      byId.set(id, item);
    } else if (job[0] === "submit" && !byId.has(id)) {
      const item = { ...job[1], status: "open", createdAt: at, updatedAt: at, queued: "submit" };
      items.push(item);
      byId.set(id, item);
    } else if (job[0] === "setStatus" && byId.has(id)) {
      const { eventId: _event, id: _id, ...fields } = job[1];
      Object.assign(byId.get(id)!, fields, { updatedAt: at, queued: "status" });
    }
  }
  items.sort((a, b) => String(b.updatedAt ?? "").localeCompare(String(a.updatedAt ?? "")));
  return { items, queued };
}

type Cache = { asOf: string; items: Dict[] };
const readCache = (path: string): Cache | null => existsSync(path) ? read(path) : null;

/** List feedback from the store when it answers, otherwise from the last known store state plus the queue. */
export async function listFeedback(remote: Client | null, paths = opsPaths(), status?: string) {
  let base: Cache | null = null, live = false;
  if (remote) {
    try {
      await deliver(remote, [], paths.queue);
      base = { asOf: nowIso(), items: await feedbackList(remote.call) };
      atomicJson(paths.cache, base);
      live = true;
    } catch (error) {
      if (error instanceof UsageError) throw error;
      console.error("Store unreachable. Showing the last known store state.");
    }
  }
  base ??= readCache(paths.cache);
  const { items, queued } = overlay(base?.items ?? [], paths.queue);
  const showing = (live ? "store" : base ? "last known store state" : "no store state yet") +
    (queued ? " plus queued changes" : "");
  return { showing, asOf: base?.asOf ?? null, queued, items: status ? items.filter(item => item.status === status) : items };
}

export function queueStatus(paths = opsPaths()) {
  const pendingBy: Record<string, number> = {};
  for (const dest of queues(paths.queue)) {
    const n = pending(join(paths.queue, dest)).length;
    if (n) pendingBy[dest] = n;
  }
  const cache = readCache(paths.cache);
  return {
    store: opsConfig(paths).via, queue: paths.queue, pending: pendingBy,
    rejected: pending(join(paths.queue, REJECTED)).length,
    delivered: log(join(paths.queue, "delivered.jsonl")).length,
    recovered: log(join(paths.queue, "recovered.jsonl")).length,
    lastStoreList: cache?.asOf ?? null,
  };
}

/**
 * Point every checkout at the hosted store of record. FILE is an ignored credentials file
 * holding { site, token }; only its path is saved. Nothing is written until the site answers.
 */
export async function register(file: string, paths = opsPaths(), connect = client) {
  const target = realpathSync(resolve(file));
  const { site, token } = hostedCredentials(target);
  await connect(site, token, false, 10_000, 1).call("opsList", { paginationOpts: { numItems: 1, cursor: null } });
  atomicJson(paths.store, { config: target, registeredAt: nowIso() });
  return { registered: true };
}

export async function feedbackList(call: Call, status?: string) {
  const items = [];
  let cursor: string | null = null;
  for (;;) {
    const result = await call("opsList", { paginationOpts: { numItems: 50, cursor }, ...(status && { status }) }) as {
      page: Dict[]; isDone: boolean; continueCursor: string;
    };
    for (const row of result.page) items.push(Object.fromEntries(Object.entries(row).filter(([key]) => !key.startsWith("_"))));
    if (result.isDone) return items;
    cursor = result.continueCursor;
  }
}

const kinds: [string, RegExp][] = [
  ["vitest", /\bvitest\b/i], ["typecheck", /\b(?:typecheck|tsc)\b/i], ["validate", /\bvalidate\b/i],
  ["lint", /\b(?:lint|eslint)\b/i], ["lineage", /\b(?:trace-)?lineage\b/i], ["spans", /\b(?:verify-)?spans?\b/i],
  ["freshness", /\bfresh(?:ness)?\b/i], ["audit", /\baudits?\b/i], ["eval", /\bevals?\b/i],
  ["yield", /\byield\b/i], ["dedupe", /\bdedupe\b/i], ["render", /\brender\b/i], ["build", /\bbuild\b/i],
];
/** The job kind the dashboard and scripts/ops-trends.ts both use, from a job name and its command. */
export const jobKind = (text: string) => kinds.find(([, pattern]) => pattern.test(text))?.[0] ?? "other";
function running(pid?: number) {
  if (!pid) return false;
  try { process.kill(Number(pid), 0); return true; }
  catch (error) { return (error as NodeJS.ErrnoException).code === "EPERM"; }
}
const dayOf = (time: number) => new Date(time).toISOString().slice(0, 10);
export function modalRows(since: string, root = join(process.env.ONCO_MODAL_HOME || join(homedir(), ".onco-modal"), "traces")) {
  const run = [], job = [];
  for (const name of existsSync(root) ? readdirSync(root).sort() : []) {
    const metaPath = join(root, name, "meta.json"), summary = join(root, name, "summary.json");
    if (!existsSync(metaPath)) continue;
    // A killed runner can leave a truncated file. Keep collecting the other runs.
    let meta, result;
    try {
      meta = read(metaPath);
      if (meta.where === "modal" && existsSync(summary)) result = read(summary);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      if (!meta) continue;
    }
    if (meta.where !== "modal") continue;
    const day = dayOf(Date.parse(meta.started)), interrupted = !result;
    if (interrupted && running(meta.pid)) continue;
    const runId = sha(name);
    const jobs = result?.jobs ?? [];
    const events = join(root, name, "events.jsonl");
    const starts = new Map<string, number[]>(), ends = new Map<string, number[]>();
    if (existsSync(events)) for (const line of readFileSync(events, "utf8").split("\n")) {
      if (!line) continue;
      let event;
      try { event = JSON.parse(line); } catch { continue; } // partially written event
      const at = Date.parse(event.at);
      if (event.phase !== "command" || !Number.isFinite(at)) continue;
      const times = event.event === "start" ? starts : event.event === "end" ? ends : null;
      if (!times) continue;
      if (!times.has(event.job)) times.set(event.job, []);
      times.get(event.job)!.push(at);
    }
    // The runner names full-gate shards vitest-NofM. Count once per run, even across hours.
    const fullSuite = [...starts.keys()].some(job => /^vitest-\d+of\d+$/.test(job)) ||
      jobs.some((j: Dict) => /^vitest-\d+of\d+$/.test(String(j.job)));
    if (day >= since) run.push({ runId, day, hour: hourOf(Date.parse(meta.started)), interrupted, fullSuite });
    if (interrupted) continue;
    const worktree = meta.worktree || "", branch = basename(worktree);
    const branchClass = branch === "t3-123bd678-6dcf81135ee31a1f" ? "coordinator"
      : worktree.split("/").includes("worktrees") || branch.startsWith("t3-") ? "worker" : "other";
    const commands = new Map<string, string>(), counts = new Map<string, number>();
    for (const item of meta.jobs ?? []) commands.set(item.name, item.cmd || "");
    for (const row of jobs) {
      const wallS = row.wall_s;
      if (row.where !== "modal" || !wallS) continue;
      const n = (counts.get(row.job) ?? 0) + 1;
      counts.set(row.job, n);
      const hour = hourOf(starts.get(row.job)?.[n - 1] ?? Date.parse(meta.started));
      if (hour.slice(0, 10) < since) continue;
      const text = row.job + " " + (commands.get(row.job) ?? "");
      const kind = jobKind(text);
      const cpu = row.cpu || 0, memoryMb = row.memory_mb || 0, maxRssMb = row.max_rss_mb || 0;
      const usedCoreS = (row.user_s || 0) + (row.sys_s || 0);
      const estimate = Math.max(cpu * wallS, usedCoreS) * 0.00003942 + Math.max(memoryMb, maxRssMb) / 1024 * wallS * 0.00000672;
      const end = ends.get(row.job)?.[n - 1] ?? Date.parse(result.finished);
      job.push({ ...(Number.isFinite(end) && { finishedAt: new Date(end).toISOString() }),
        runId, job: sha(encode([row.job, n])), day: hour.slice(0, 10), hour, kind, branchClass, cpu, memoryMb, wallS, usedCoreS, maxRssMb,
        exit: row.exit, estUsd: row.est_usd ?? estimate, failed: row.exit !== 0 });
    }
  }
  return { run, job };
}

// Sum decimal amounts before converting to the number stored by Convex.
function sumCosts(costs: string[]) {
  const terms = costs.map(cost => {
    const match = /^([+-]?\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(cost);
    if (!match) throw Error("Invalid cost");
    const fraction = match[2] ?? "";
    return { amount: BigInt(match[1] + fraction), scale: fraction.length - Number(match[3] ?? 0) };
  });
  const scale = Math.max(...terms.map(t => t.scale));
  const total = terms.reduce((sum, t) => sum + t.amount * BigInt(10) ** BigInt(scale - t.scale), BigInt(0));
  return Number(total + "e" + -scale);
}
export function billingRows(since: string, report = (args: string[], cwd: string) =>
  execFileSync("modal", args, { cwd, timeout: 60_000, encoding: "utf8", stdio: "pipe", maxBuffer: 32 << 20 })) {
  const rows = JSON.parse(report(["billing", "report", "--start", since, "--show-resources", "--json"], "/tmp"));
  const groups = new Map<string, { day: string; resource: string; costs: string[] }>();
  for (const row of rows) {
    if (row.description !== "onco-gates") continue;
    const day = row.interval_start.slice(0, 10), resource = row.resource;
    const key = day + ":" + resource;
    if (!groups.has(key)) groups.set(key, { day, resource, costs: [] });
    groups.get(key)!.costs.push(String(row.cost));
  }
  return { billing: [...groups.keys()].sort().map(key => {
    const { day, resource, costs } = groups.get(key)!;
    return { day, app: "onco-gates", resource, usd: sumCosts(costs) };
  }) };
}

function label(key: "taskKind" | "provider" | "model", values: string[] = []) {
  const known = new Set(values);
  known.delete("<synthetic>");
  const value = known.size > 1 ? "mixed" : [...known][0];
  return policy[key].includes(value) ? value : policy[key].at(-1)!;
}
export function tokenRows(since: string, ledger = join(REPO_ROOT, LEDGER)) {
  const runs = new Map<string, Run>(), replay = new Map<string, Run["trajectory"]>(), dropped = new Map<string, Set<string>>();
  for (const line of readFileSync(ledger, "utf8").split("\n")) {
    if (!line.trim()) continue;
    const e: LedgerEvent = JSON.parse(line);
    if (e.event === "run") runs.set(encode([e.pool, e.kind ?? "pool", e.branch, e.commit]), e);
    if (e.event === "trajectory") replay.set(encode([e.pool, e.commit]), e.trajectory);
    if (e.event === "merge") {
      if (!dropped.has(e.pool)) dropped.set(e.pool, new Set());
      for (const pmid of e.dropped) dropped.get(e.pool)!.add(pmid);
    }
  }
  const usage = [];
  for (const [key, run] of runs) {
    const { pool, commit, resultsAdded } = run, hour = hourOf(Date.parse(run.at)), day = hour.slice(0, 10);
    const u = run.usage;
    if (!u || day < since) continue;
    const cacheRead = u.cached ?? 0, uncached = u.input - cacheRead, output = u.output;
    const trace = run.trajectory ?? replay.get(encode([pool, commit])), total = trace?.total;
    const matched = trace?.complete && total?.uncached === uncached && total.read === cacheRead && total.output === output;
    const models = matched ? (trace.settings ?? []).map(s => s.split("/")[0]) : [];
    const verifiedResults = Object.entries(run.verification?.byPmid ?? {}).reduce((sum, [pmid, n]) =>
      sum + (dropped.get(pool)?.has(pmid) ? 0 : n), 0);
    usage.push({ revision: sha(key), day, hour, verifiedKnown: Boolean(run.verification), taskKind: label("taskKind", [run.kind ?? "pool"]),
      provider: label("provider", u.providers), model: label("model", models.length ? models : u.models),
      requests: matched ? total.requests : u.requests ?? 0, uncached, cacheRead, output, resultsAdded, verifiedResults,
      ...(/^\d{1,6}$/.test(pool) && { pool }) });
  }
  return { usage };
}
export function* ingest(data: Record<string, Dict[]>): Generator<Job> {
  for (const [type, items] of Object.entries(data)) {
    for (const rows of batches(items, 128, row => Buffer.byteLength(encode(row)))) yield ["ingest", { batch: { type, rows } }];
  }
}

export async function localDashboard(op: string, send = post) {
  if (op !== "opsDashboard") throw Error("Only the dashboard query is public");
  const reply = await send("http://127.0.0.1:3210/api/query",
    encode({ path: "ops:dashboard", args: {}, format: "json" }), 10_000) as Dict;
  if (reply.status !== "success") throw Error("Dashboard query failed");
  return reply.value;
}
function learning() {
  // The supplement starts each scorer with process.execPath --import tsx.
  if (!existsSync(join(REPO_ROOT, "node_modules/tsx"))) {
    console.error("No tsx installation. Wave and eval data unavailable.");
    return {};
  }
  return JSON.parse(execFileSync("node", ["--import", "tsx", "scripts/ops-snapshot.ts"],
    { cwd: REPO_ROOT, encoding: "utf8", stdio: "pipe", maxBuffer: 8 << 20 }));
}
function exactKeys(value: object, keys: string) {
  const expected = keys.split(" ");
  return value && typeof value === "object" && !Array.isArray(value) &&
    Object.keys(value).length === expected.length && expected.every(key => Object.hasOwn(value, key));
}
function checkPublic(value: unknown) {
  if (Array.isArray(value)) value.forEach(checkPublic);
  else if (value && typeof value === "object") {
    for (const [key, field] of Object.entries(value)) {
      checkPublic(key);
      checkPublic(field);
    }
  } else if (typeof value === "string" && clean(value) !== value) throw Error("Unexpected private telemetry");
}
export async function snapshot(call: Call, path: string, supplement: () => Dict = learning) {
  const result = await call("opsDashboard") as OpsDashboard;
  if (!exactKeys(result, "generatedAt budget modal tokens yield feedback") ||
      !exactKeys(result.yield, "costPerVerifiedResultUsd tokensPerVerifiedResult") ||
      !exactKeys(result.feedback, "open byStatus items") || !exactKeys(result.feedback.byStatus, statuses.join(" ")) ||
      !Array.isArray(result.feedback.items) || !timestamp.test(result.generatedAt)) throw Error("Bad dashboard");
  for (const item of result.feedback.items) {
    if (!exactKeys(item, "id createdAt area severity title status expectedSaving evidenceRef resolvedBy measuredEffect") ||
        !feedbackId.test(item.id) || !areas.includes(item.area) || !severities.includes(item.severity) ||
        !statuses.includes(item.status) || (item.resolvedBy !== null && !commitSha.test(item.resolvedBy)) ||
        !timestamp.test(item.createdAt) ||
        [item.title, item.expectedSaving, item.evidenceRef, item.measuredEffect].some(v =>
          v !== null && (typeof v !== "string" || clean(v) !== v))) throw Error("Unexpected public feedback");
  }
  checkPublic([result.budget, result.modal, result.tokens, Object.values(result.yield), result.feedback.open, Object.values(result.feedback.byStatus)]);
  const extra = supplement();
  if (!extra || typeof extra !== "object" || Array.isArray(extra) ||
      (Object.keys(extra).length && !exactKeys(extra, "effortBreakdown sinkTrends evalScoreboard"))) throw Error("Unexpected telemetry");
  checkPublic(extra);
  atomicJson(path, { ...result, ...extra, fixture: false });
  chmodSync(path, 0o644);
  return { generatedAt: result.generatedAt };
}

class UsageError extends Error {
  constructor(message: string, readonly exitCode = 2) { super(message); }
}
// Persist only hashes after the queue has taken custody. Even an unchanged
// scan must drain pending writes. Separate loopback sites from the shared store.
export async function autoSync(remote: Client | null, name: string, collect: () => Record<string, Dict[]>,
  root = opsPaths().queue) {
  const dest = !remote || remote.site === recordSite(root, remote) ? RECORD : siteQueue(remote.site);
  const dir = join(dirname(root), "automatic", dest, name);
  return withLock(dir, async () => {
    const file = join(dir, "rows.json");
    const previous = new Set<string>(existsSync(file) ? read(file) : []);
    const hashes: string[] = [];
    const changes: Record<string, Dict[]> = {};
    for (const [type, rows] of Object.entries(collect())) {
      changes[type] = rows.filter(row => {
        const hash = sha(encode([type, row]));
        hashes.push(hash);
        return !previous.has(hash);
      });
    }
    const result = await deliver(remote, ingest(changes), root);
    atomicJson(file, hashes);
    return result;
  });
}

/** Send the collection, and file one feedback item a week while the month is on course to pass the limit. */
export async function syncConvex(remote: Client | null, count: number, collect = collectConvex) {
  const store = requireRemote(remote);
  const data = await collect(count);
  const changed = await store.call("ingestConvex", data);
  const spend = await store.call("convexDashboard") as { overPace: boolean; today: string; projectedUsd: number | null; usedUsd: number | null; limitUsd: number; hoursLeft: number | null };
  if (spend.overPace) {
    const week = `${spend.today.slice(0, 7)}-${Math.ceil(Number(spend.today.slice(8)) / 7)}`;
    const item = submit({
      area: "tooling", severity: "high", title: "Convex spend pace is over the limit",
      observation: `Estimated on-demand $${Math.round(spend.usedUsd ?? 0)} this billing period, on course for $${Math.round(spend.projectedUsd ?? 0)} against $${spend.limitUsd}. Crossing disables the team's projects. See the Convex section of the compute page.`,
    });
    await deliver(remote, [["submit", { ...item, id: "fb-" + createHash("sha256").update("convex-pace " + week).digest("hex").slice(0, 24) }]]);
  }
  return { changed, days: data.days.length, overPace: spend.overPace, projectedUsd: spend.projectedUsd, hoursLeft: spend.hoursLeft };
}
/** Best effort, like the rest of the automatic sync: a store without the new functions must not fail the others. */
async function autoConvex(remote: Client | null) {
  if (!remote || !due()) return;
  try { await syncConvex(remote, 2); } catch { console.error("Convex usage not synced."); }
}

const sources = { "sync-modal": modalRows, "sync-tokens": tokenRows, "sync-billing": billingRows };
function connect() {
  const { site, token } = opsConfig();
  return site ? client(site, token, false, 10_000, 1) : null;
}
function requireRemote(remote: Client | null) {
  if (!remote) throw new UsageError("No ops store configured. Register the hosted store with ops register FILE, or set ONCO_MIRROR_SITE and ONCO_MIRROR_TOKEN. Writes stay queued in " + opsPaths().queue);
  return remote;
}
function readRows(path: string) {
  if (!existsSync(path)) return [];
  const text = path.endsWith(".gz") ? gunzipSync(readFileSync(path)).toString("utf8") : readFileSync(path, "utf8");
  return text.split("\n").filter(Boolean).map(line => JSON.parse(line) as Dict);
}
const print = (value: unknown) => console.log(JSON.stringify(value));
async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (process.argv.slice(2).some(arg => arg === "--help" || arg === "-h")) {
    console.log(`ops feedback submit --area AREA --severity LEVEL --title TEXT --observation TEXT
    [--proposal TEXT] [--metric TEXT] [--role TEXT] [--provider TEXT] [--model TEXT] [--evidence TEXT] [--expected-saving TEXT]
ops feedback list [--status STATUS]
ops feedback set-status ID STATUS [--owner TEXT] [--resolved-by SHA] [--effect TEXT]
ops snapshot --out FILE [--local]
ops drain
ops queue
ops register FILE
ops recover [--prune] QUEUE_DIR...
ops restore-export DIR
ops sync|sync-modal|sync-tokens|sync-billing [--since YYYY-MM-DD]
ops sync-modal|sync-tokens|sync-telemetry --auto
ops sync-convex [--days N] [--auto]
ops convex-reading GB [--at ISO]   (period-to-date Database I/O from the Convex usage page)`);
    return 0;
  }
  const str = { type: "string" } as const;
  if (command === "snapshot") {
    const { values } = parseArgs({ args, options: { out: str, local: { type: "boolean" } } });
    if (!values.out) throw new UsageError("Expected --out FILE");
    const call = values.local ? (op: string) => localDashboard(op) : requireRemote(connect()).call;
    print(await snapshot(call, values.out));
    return 0;
  }
  const remote = connect();
  if (command === "sync-convex") {
    const { values } = parseArgs({ args, options: { days: str, auto: { type: "boolean" } } });
    if (values.auto) await autoConvex(remote);
    else print(await syncConvex(remote, Math.min(31, Math.max(1, Number(values.days ?? 2)))));
    return 0;
  }
  if (command === "convex-reading") {
    const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { at: str } });
    const ioGb = Number(positionals[0]), at = values.at ? Date.parse(values.at) : Date.now();
    if (positionals.length !== 1 || !(ioGb >= 0) || !Number.isFinite(at)) throw new UsageError("Expected GB [--at ISO]");
    print(await requireRemote(remote).call("ingestConvex", { reading: { collectedAt: new Date(at).toISOString(), ioGb } }));
    return 0;
  }
  if (command === "feedback") {
    const action = args.shift();
    if (action === "list") {
      const { values: { status } } = parseArgs({ args, options: { status: str } });
      if (status !== undefined && !statuses.includes(status)) throw new UsageError("Expected a feedback status");
      print(await listFeedback(remote, opsPaths(), status));
      return 0;
    }
    let job: Job;
    if (action === "submit") {
      const { values } = parseArgs({ args, options: {
        area: str, severity: str, title: str, observation: str, evidence: str, "expected-saving": str,
        proposal: str, metric: str, role: str, model: str, provider: str,
      } });
      job = ["submit", submit({ ...values, evidenceRef: values.evidence, expectedSaving: values["expected-saving"] })];
    } else if (action === "set-status") {
      const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { owner: str, "resolved-by": str, effect: str } });
      if (positionals.length !== 2) throw new UsageError("Expected ID STATUS");
      job = ["setStatus", resolution(positionals[0], positionals[1], values.owner, values["resolved-by"], values.effect)];
    } else throw new UsageError("Expected feedback submit, list or set-status");
    print({ id: job[1].id, ...await deliver(remote, [job]) });
    return 0;
  }
  if (command === "queue") {
    parseArgs({ args });
    print(queueStatus());
    return 0;
  }
  if (command === "register") {
    const { positionals } = parseArgs({ args, allowPositionals: true });
    if (positionals.length !== 1) throw new UsageError("Expected FILE");
    print(await register(positionals[0]));
    return 0;
  }
  if (command === "recover") {
    const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { prune: { type: "boolean" } } });
    if (!positionals.length) throw new UsageError("Expected QUEUE_DIR");
    const root = opsPaths().queue;
    print(await withLock(root, async () => importQueues(positionals.map(dir => resolve(dir)), root, values.prune)));
    return 0;
  }
  if (command === "restore-export") {
    const { positionals } = parseArgs({ args, allowPositionals: true });
    if (positionals.length !== 1) throw new UsageError("Expected DIR");
    const dir = resolve(positionals[0]), root = opsPaths().queue;
    const jobs = [...exportJobs(readRows(join(dir, "recovered-feedback.jsonl")), readRows(join(dir, "recovered-feedbackEvents.jsonl")), {
      usage: readRows(join(dir, "recovered-opsTokenUsage.jsonl")), job: readRows(join(dir, "recovered-opsModalJobs.jsonl.gz")),
    })];
    const result: Dict = {};
    for (const dest of [RESTORE, RECORD]) {
      result[dest] = await enqueueStamped(root, dest, jobs.filter(j => j.dest === dest).map(j => [j.stamp, j.job] as [bigint, Job]));
    }
    print(result);
    return 0;
  }
  if (command === "drain") {
    parseArgs({ args });
    const result = await deliver(requireRemote(remote), []);
    print(result);
    return Number(result.pending > 0);
  }
  const telemetry = command === "sync-telemetry";
  if (!telemetry && command !== "sync" && !Object.hasOwn(sources, command)) throw new UsageError("Expected feedback, snapshot, drain, queue, register, recover, restore-export or sync");
  const { values } = parseArgs({ args, options: { since: str, auto: { type: "boolean" } } });
  if (values.auto && !telemetry && command !== "sync-modal" && command !== "sync-tokens") throw new UsageError("Expected sync-modal or sync-tokens");
  const since = values.since ?? dayOf(Date.now() - 13 * 86400000);
  if (!/^\d{4}-\d\d-\d\d$/.test(since) || !Number.isFinite(Date.parse(since)) || dayOf(Date.parse(since)) !== since) {
    throw new UsageError("Expected --since YYYY-MM-DD");
  }
  const result: Dict = {};
  let failed = false;
  for (const [name, collect] of Object.entries(sources)) {
    if (telemetry ? name === "sync-billing" : command !== "sync" && name !== command) continue;
    // UTC buckets overlap the preceding PT evening, including jobs crossing midnight.
    const start = values.auto && name === "sync-modal" ? values.since ?? ptDay(Date.now()) : since;
    try {
      result[name] = values.auto
        ? await autoSync(remote, name, () => collect(start))
        : await deliver(remote, ingest(collect(start)));
    } catch (error) {
      failed = true;
      result[name] = { error: error instanceof SyntaxError ? "JSONDecodeError" : error instanceof Error && "status" in error ? "CalledProcessError" : "OSError" };
    }
  }
  if (values.auto && (telemetry || command === "sync-modal") && !process.env.VITEST) await autoConvex(remote);
  print(result);
  return Number(failed);
}
if (import.meta.main) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    const usage = error instanceof UsageError || error.code?.startsWith("ERR_PARSE_ARGS");
    console.error(error instanceof UsageError ? error.message : usage ? "Invalid arguments. See --help." : "Mirror unavailable. Check configuration and retry.");
    process.exitCode = error instanceof UsageError ? error.exitCode : usage ? 2 : 1;
  });
}
