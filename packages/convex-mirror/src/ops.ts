/** File feedback and sync aggregate operational measurements to the OnCo mirror. */
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, unlinkSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import { parseArgs } from "node:util";
import type { OpsDashboard } from "../../../src/lib/ops-dashboard";
import policy from "../convex/opsPrivacy.json";
import { MIRROR_DIR, REPO_ROOT, sha256Hex as sha } from "./client";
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
type Job = ["submit" | "setStatus" | "ingest", Dict];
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

export async function deliver(remote: Client | null, calls: Iterable<Job>, root = join(MIRROR_DIR, ".convex/ops")) {
  const queue = join(root, remote ? sha(remote.site).slice(0, 24) : "local");
  return withLock(root, async () => {
    mkdirSync(queue, { recursive: true, mode: 0o700 });
    if (remote && /^http:\/\/127\.0\.0\.1:\d+$/.test(remote.site)) {
      const local = join(root, "local");
      for (const name of pending(local)) renameSync(join(local, name), join(queue, name));
    }
    // Retain the old nanosecond filename format and order even within one millisecond.
    let stamp = BigInt(pending(queue).at(-1)?.split("-")[0] ?? 0);
    for (const call of calls) {
      const now = BigInt(Date.now()) * BigInt(1_000_000);
      stamp = now > stamp ? now : stamp + BigInt(1);
      atomicJson(join(queue, stamp + "-" + randomBytes(4).toString("hex") + ".pending"), call);
    }
    const jobs = pending(queue);
    let sent = 0, changed = 0;
    for (const name of jobs) {
      if (!remote) break;
      const path = join(queue, name);
      const [op, args]: Job = read(path);
      let result;
      try { result = await remote.call(op, args); }
      catch (error) {
        console.error("Mirror request pending", error instanceof HttpError ? error.status : "");
        break;
      }
      if (op === "setStatus" && result === null) {
        unlinkSync(path);
        throw new UsageError("Unknown feedback id", 1);
      }
      if (op === "ingest") changed += Number(result);
      unlinkSync(path);
      sent++;
    }
    return { sent, pending: jobs.length - sent, changed };
  });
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
function running(pid?: number) {
  if (!pid) return false;
  try { process.kill(Number(pid), 0); return true; }
  catch (error) { return (error as NodeJS.ErrnoException).code === "EPERM"; }
}
const dayOf = (time: number) => new Date(time).toISOString().slice(0, 10);
export function modalRows(since: string, root = join(homedir(), ".onco-modal/traces")) {
  const run = [], job = [];
  const earliest = dayOf(Date.parse(since) - 86400000).replaceAll("-", "");
  for (const name of existsSync(root) ? readdirSync(root).sort() : []) {
    const metaPath = join(root, name, "meta.json"), summary = join(root, name, "summary.json");
    if (name.slice(0, 8) < earliest || !existsSync(metaPath)) continue;
    const meta = read(metaPath);
    if (meta.where !== "modal") continue;
    const day = dayOf(Date.parse(meta.started)), interrupted = !existsSync(summary);
    if (day < since || (interrupted && running(meta.pid))) continue;
    const runId = sha(name);
    run.push({ runId, day, interrupted });
    if (interrupted) continue;
    const worktree = meta.worktree || "", branch = basename(worktree);
    const branchClass = branch === "t3-123bd678-6dcf81135ee31a1f" ? "coordinator"
      : worktree.split("/").includes("worktrees") || branch.startsWith("t3-") ? "worker" : "other";
    const commands = new Map<string, string>(), counts = new Map<string, number>();
    for (const item of meta.jobs ?? []) commands.set(item.name, item.cmd || "");
    for (const row of read(summary).jobs ?? []) {
      const wallS = row.wall_s;
      if (row.where !== "modal" || !wallS) continue;
      const n = (counts.get(row.job) ?? 0) + 1;
      counts.set(row.job, n);
      const text = row.job + " " + (commands.get(row.job) ?? "");
      const kind = kinds.find(([, pattern]) => pattern.test(text))?.[0] ?? "other";
      const cpu = row.cpu || 0, memoryMb = row.memory_mb || 0, maxRssMb = row.max_rss_mb || 0;
      const usedCoreS = (row.user_s || 0) + (row.sys_s || 0);
      const estimate = Math.max(cpu * wallS, usedCoreS) * 0.00003942 + Math.max(memoryMb, maxRssMb) / 1024 * wallS * 0.00000672;
      job.push({ runId, job: sha(encode([row.job, n])), day, kind, branchClass, cpu, memoryMb, wallS, usedCoreS, maxRssMb,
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
    const { pool, commit, resultsAdded } = run, day = run.at.slice(0, 10);
    const u = run.usage;
    if (!u || day < since) continue;
    const cacheRead = u.cached ?? 0, uncached = u.input - cacheRead, output = u.output;
    const trace = run.trajectory ?? replay.get(encode([pool, commit])), total = trace?.total;
    const matched = trace?.complete && total?.uncached === uncached && total.read === cacheRead && total.output === output;
    const models = matched ? (trace.settings ?? []).map(s => s.split("/")[0]) : [];
    const verifiedResults = Object.entries(run.verification?.byPmid ?? {}).reduce((sum, [pmid, n]) =>
      sum + (dropped.get(pool)?.has(pmid) ? 0 : n), 0);
    usage.push({ revision: sha(key), day, taskKind: label("taskKind", [run.kind ?? "pool"]),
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
const sources = { "sync-modal": modalRows, "sync-tokens": tokenRows, "sync-billing": billingRows };
function connect() {
  const { site, token } = config();
  return site ? client(site, token, false, 10_000, 1) : null;
}
function requireRemote(remote: Client | null) {
  if (!remote) throw new UsageError("Configure the mirror before reading or draining");
  return remote;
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
ops sync|sync-modal|sync-tokens|sync-billing [--since YYYY-MM-DD]`);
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
  if (command === "feedback") {
    const action = args.shift();
    if (action === "list") {
      const { values: { status } } = parseArgs({ args, options: { status: str } });
      if (status !== undefined && !statuses.includes(status)) throw new UsageError("Expected a feedback status");
      print(await feedbackList(requireRemote(remote).call, status));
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
  if (command === "drain") {
    parseArgs({ args });
    const result = await deliver(requireRemote(remote), []);
    print(result);
    return Number(result.pending > 0);
  }
  if (command !== "sync" && !Object.hasOwn(sources, command)) throw new UsageError("Expected feedback, snapshot, drain or sync");
  const { values } = parseArgs({ args, options: { since: str } });
  const since = values.since ?? dayOf(Date.now() - 13 * 86400000);
  if (!/^\d{4}-\d\d-\d\d$/.test(since) || !Number.isFinite(Date.parse(since)) || dayOf(Date.parse(since)) !== since) {
    throw new UsageError("Expected --since YYYY-MM-DD");
  }
  const result: Dict = {};
  let failed = false;
  for (const [name, collect] of Object.entries(sources)) {
    if (command !== "sync" && name !== command) continue;
    try { result[name] = await deliver(remote, ingest(collect(since))); }
    catch (error) {
      failed = true;
      result[name] = { error: error instanceof SyntaxError ? "JSONDecodeError" : error instanceof Error && "status" in error ? "CalledProcessError" : "OSError" };
    }
  }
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
