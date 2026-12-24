/**
 * What building OnCo costs, as curves that should go down: one row per UTC day and one per wave, appended to the
 * tracked series in docs/ops/trends/series.json and drawn in docs/ops/trends/curves.svg.
 *
 *   bun run scripts/ops-trends.ts                          print the days, the waves and the top five opportunities
 *   bun run scripts/ops-trends.ts --write                  also update the series and redraw the chart
 *   bun run scripts/ops-trends.ts --hours 24 --check       last full PT hour vs active hours in prior 24 (default for --check)
 *   Require four baseline samples. Higher totals also need higher $/job or failed-dollar share to regress.
 *   bun run scripts/ops-trends.ts --daily --check          trailing 3 days vs 7-day median
 *   options: --since 2026-12-11  --window 3  --margin 25  --billing FILE | --no-billing  --json  --markdown
 *
 * Bun, because the privacy filter, token rows and billing rows come from packages/convex-mirror/src/ops.ts, which
 * the dashboard sync uses too, so both count the same way. Everything below main() is plain TypeScript, so
 * scripts/ops-trends.test.ts runs it under Vitest with fixtures.
 *
 * Sources, all read-only: ~/.onco-modal/traces (per-job requests, wall time, rusage and the runner's estimate),
 * ~/.onco-modal/test-timings.json, `modal billing report` for the onco-gates app, and docs/ingestion/ledger.jsonl.
 * Days are UTC. A job belongs to the UTC day its command started. Trace directory names are in the laptop's local
 * time, so grouping by directory name moves eight hours of work onto the wrong day: that, not missing traces, is why
 * 14 December once looked untraced and 16 December looked half-priced.
 */
import { accumulate, checkHours, figures, HOUR, hourlyMetrics, hourOf, totals } from "../packages/convex-mirror/convex/opsMetrics.js";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { execFileSync } from "node:child_process";

type Dict = Record<string, unknown>;
const DAY_MS = 86_400_000;
// The runner's list prices (onco_modal.py CPU_USD_S and MEM_USD_S), overridable the same way.
export const CPU_USD_S = Number(process.env.ONCO_MODAL_CPU_USD_S ?? "0.00003942");
export const MEM_USD_S = Number(process.env.ONCO_MODAL_MEM_USD_S ?? "0.00000672");
const BASE_CPU = 4, BASE_MEM_GIB = 8; // build_base() requests 4 cores and 8 GiB.

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const round = (n: number, d = 2) => Number(n.toFixed(d));
const dayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const ratio = (a: number, b: number, d = 2) => (b > 0 ? round(a / b, d) : null);
const pct = (a: number, b: number) => (b > 0 ? round((100 * a) / b, 1) : null);
export function percentile(values: number[], p: number) {
  const a = values.filter(Number.isFinite).sort((x, y) => x - y);
  if (!a.length) return null;
  return a[Math.min(a.length - 1, Math.max(0, Math.ceil((p / 100) * a.length) - 1))];
}
export function median(values: number[]) {
  const a = values.filter(Number.isFinite).sort((x, y) => x - y);
  return a.length ? (a[Math.floor(a.length / 2)] + a[Math.floor((a.length - 1) / 2)]) / 2 : null;
}

/** Pool and wave numbers from a branch name such as ingest-pool-432-w74 or ingest-wave77-pool440-tacito. */
export function branchIds(branch: string) {
  const pool = /(?:^|[-/])pool-?(\d{2,4})(?=\D|$)/i.exec(branch)?.[1];
  const wave = /(?:^|[-/])w(?:ave)?-?(\d{1,3})(?=\D|$)/i.exec(branch)?.[1];
  return { pool: pool ? String(Number(pool)) : undefined, wave: wave ? Number(wave) : undefined };
}
const waveNumber = (id: string) => Number(/-w(\d+)/.exec(id)?.[1] ?? NaN);

// ---------------------------------------------------------------- Modal traces

export type ModalJob = {
  day: string; startMs: number; endMs: number; kind: string; cpu: number; memoryMb: number; wallS: number;
  usedCoreS: number; maxRssMb: number; estUsd: number; failed: boolean; repeatKey: string | null;
  // A failed job the runner marked as repeating a failure already recorded on the same base (from 18 Dec 2026);
  // null when the runner did not yet check.
  knownFailure: boolean | null;
  run: string; pool?: string; wave?: number;
};
export type ModalRun = { run: string; day: string; startMs: number; totalS: number; pool?: string; wave?: number };
export type Unfinished = {
  day: string; startMs: number; jobs: number; floorUsd: number; ceilingUsd: number; pool?: string; wave?: number;
  // The run's sandboxes ended themselves once the runner stopped sending heartbeats (runner from 18 Dec 2026).
  heartbeat: boolean;
};
type Options = { kindOf: (text: string) => string; alive?: (pid: number) => boolean };

function events(dir: string) {
  const path = join(dir, "events.jsonl");
  if (!existsSync(path)) return [];
  return readFileSync(path, "utf8").split("\n").filter(Boolean).flatMap(line => {
    try { return [JSON.parse(line) as Dict]; } catch { return []; }
  });
}
const requestRate = (cpu: number, memoryMb: number) => cpu * CPU_USD_S + (memoryMb / 1024) * MEM_USD_S;
/** The runner's own formula (onco_modal.py job_cost) for a job whose summary lacks est_usd. */
export function jobCost(r: { wall_s?: number; cpu?: number; memory_mb?: number; max_rss_mb?: number; user_s?: number; sys_s?: number }) {
  const wall = r.wall_s || 0;
  const cores = Math.max(r.cpu || 0, wall ? ((r.user_s || 0) + (r.sys_s || 0)) / wall : 0);
  return wall * (cores * CPU_USD_S + (Math.max(r.memory_mb || 0, r.max_rss_mb || 0) / 1024) * MEM_USD_S);
}

export function readModal(root: string, options: Options) {
  const alive = options.alive ?? (() => false);
  const jobs: ModalJob[] = [], runs: ModalRun[] = [], unfinished: Unfinished[] = [];
  // Runs the runner refused because the same files had already failed on the same tree: reruns not paid for.
  const refusedReruns: { day: string }[] = [];
  const baseBuilds: { day: string; usd: number }[] = [], emptyDirs: string[] = [];
  for (const name of existsSync(root) ? readdirSync(root).sort() : []) {
    const dir = join(root, name);
    if (!statSync(dir).isDirectory()) continue;
    if (!existsSync(join(dir, "meta.json"))) {
      // A run that died before writing its meta has no start time; its directory's mtime is the best UTC day.
      emptyDirs.push(dayOf(statSync(dir).mtimeMs));
      continue;
    }
    let meta: Dict;
    try { meta = readJson(join(dir, "meta.json")); } catch { continue; }
    if (meta.where !== "modal") continue;
    const ev = events(dir);
    const at = (phase: string, event: string, job?: string) => {
      const e = ev.find(x => x.phase === phase && x.event === event && (job === undefined || x.job === job));
      return e ? Date.parse(String(e.at)) : undefined;
    };
    const baseStart = at("base", "start"), baseEnd = at("base", "end");
    if (baseStart && baseEnd) baseBuilds.push({ day: dayOf(baseStart), usd: ((baseEnd - baseStart) / 1000) * requestRate(BASE_CPU, BASE_MEM_GIB * 1024) });
    const started = Date.parse(String(meta.started));
    // Engineering branches are numbered in waves too (wave-11c, wave23-gi), a different series from ingestion waves,
    // so a branch's wave counts only when the branch also names a pool.
    const ids = branchIds(String(meta.branch ?? "")), pool = ids.pool, wave = ids.pool ? ids.wave : undefined;
    const requested = new Map<string, { cmd: string; cpu: number; mem: number; timeoutS: number }>();
    for (const j of (meta.jobs as Dict[] | undefined) ?? []) {
      requested.set(String(j.name), { cmd: String(j.cmd ?? ""), cpu: Number(j.cpu) || 0, mem: Number(j.mem) || 0, timeoutS: Number(j.timeout_s) || 0 });
    }
    const summaryPath = join(dir, "summary.json");
    if (!existsSync(summaryPath)) {
      if (alive(Number(meta.pid))) continue; // still running
      // Interrupted: price each sandbox at its request. The floor runs to its own command end, or to the last thing
      // the trace saw. The ceiling runs to the reap or the sandbox's own timeout, whichever came first: on 17 Dec a
      // run reaped 5.5 hours late had been billed nothing after its first 15 minutes, so the reap is no floor.
      let reapedAt = Infinity;
      try { reapedAt = Date.parse(readJson(join(dir, "reaped.json")).at) || Infinity; } catch { /* not reaped */ }
      const argv = (meta.argv as string[] | undefined) ?? [];
      // Each job's own sized timeout (runner from 18 Dec 2026), else --timeout, else the old flat default.
      const runTimeoutS = (argv.includes("--timeout") && Number(argv[argv.indexOf("--timeout") + 1])) || 2400;
      const last = ev.length ? Math.max(...ev.map(e => Date.parse(String(e.at)))) : started;
      let floorUsd = 0, ceilingUsd = 0, n = 0;
      for (const [job, req] of requested) {
        const s0 = at("sandbox", "start", job);
        if (!s0) continue;
        const done = at("command", "end", job);
        const rate = requestRate(req.cpu, req.mem);
        floorUsd += Math.max(0, ((done ?? last) - s0) / 1000) * rate;
        ceilingUsd += Math.max(0, ((done ?? Math.min(reapedAt, s0 + (req.timeoutS || runTimeoutS) * 1000)) - s0) / 1000) * rate;
        n++;
      }
      const startMs = at("sandbox", "start") ?? started;
      if (n) unfinished.push({ day: dayOf(startMs), startMs, jobs: n, floorUsd, ceilingUsd, pool, wave, heartbeat: Number(meta.heartbeat_s) > 0 });
      continue;
    }
    let summary: Dict;
    try { summary = readJson(summaryPath); } catch { continue; }
    if (summary.refused) {
      if (String(summary.refused).startsWith("known failure")) refusedReruns.push({ day: dayOf(started) });
      continue;
    }
    const marked = Array.isArray(summary.known_failures);
    runs.push({ run: name, day: dayOf(started), startMs: started, totalS: Number(summary.total_s) || 0, pool, wave });
    for (const r of (summary.jobs as Dict[] | undefined) ?? []) {
      const wallS = Number(r.wall_s);
      if (r.where !== "modal" || !wallS) continue;
      const job = String(r.job), req = requested.get(job);
      const startMs = at("command", "start", job) ?? started;
      const cmd = req?.cmd ?? "";
      jobs.push({
        day: dayOf(startMs), startMs, endMs: startMs + wallS * 1000, kind: options.kindOf(job + " " + cmd),
        cpu: Number(r.cpu) || 0, memoryMb: Number(r.memory_mb) || 0, wallS,
        usedCoreS: (Number(r.user_s) || 0) + (Number(r.sys_s) || 0), maxRssMb: Number(r.max_rss_mb) || 0,
        estUsd: typeof r.est_usd === "number" ? r.est_usd : jobCost(r as never), failed: r.exit !== 0,
        // A rerun of the same command on the same commit with a clean tree learns nothing new unless a test is flaky.
        repeatKey: meta.head && Number(meta.dirty_files) === 0 ? `${meta.head} ${cmd || job}` : null,
        knownFailure: marked ? r.exit !== 0 && Boolean(r.known_failure) : null,
        run: name, pool, wave,
      });
    }
  }
  return { jobs, runs, unfinished, baseBuilds, emptyDirs, refusedReruns };
}

/** Per-file test durations from the vitest JSON reports the runner keeps in each trace. */
export function readTestReports(root: string) {
  const files: { day: string; file: string; seconds: number }[] = [];
  for (const name of existsSync(root) ? readdirSync(root).sort() : []) {
    const dir = join(root, name, "vitest");
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir)) {
      let report: Dict;
      try { report = readJson(join(dir, f)); } catch { continue; }
      for (const t of (report.testResults as Dict[] | undefined) ?? []) {
        const file = String(t.name ?? "").replace(/^\/repo\//, "");
        const s = (Number(t.endTime) - Number(t.startTime)) / 1000;
        if (TEST_PATH.test(file) && Number.isFinite(s) && s >= 0) files.push({ day: dayOf(Number(t.startTime)), file, seconds: s });
      }
    }
  }
  return files;
}
// Repository-relative test paths are public (they are in the repository). Anything else is dropped.
export const TEST_PATH = /^(?:src|scripts|tests|packages\/[a-z0-9-]+\/src)\/[A-Za-z0-9._/[\]-]+\.test\.tsx?$/;

export type SlowestTiming = { file: string; seconds: number; updatedDay?: string; ageDays?: number };

/** Top N slowest test timings from ~/.onco-modal/test-timings.json, preserving backward compatibility with flat numbers
 * while surfacing per-file timing age when `_updated_at` (or per-entry `updated_at`/`updatedAt`) is present. */
export function readSlowestTimings(timings: Dict, n = 10, nowMs = Date.now()): SlowestTiming[] {
  const updatedMap = timings._updated_at && typeof timings._updated_at === "object" && !Array.isArray(timings._updated_at)
    ? (timings._updated_at as Record<string, unknown>) : {};
  const entries: SlowestTiming[] = [];
  for (const [file, raw] of Object.entries(timings)) {
    if (!TEST_PATH.test(file)) continue;
    let secs: number | null = null;
    let ts: unknown = updatedMap[file];
    if (typeof raw === "number" && Number.isFinite(raw)) {
      secs = raw;
    } else if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      const obj = raw as Dict;
      if (typeof obj.seconds === "number" && Number.isFinite(obj.seconds)) secs = obj.seconds;
      if (ts === undefined) ts = obj.updated_at ?? obj.updatedAt;
    }
    if (secs === null) continue;
    const ms = typeof ts === "string" ? Date.parse(ts) : Number.NaN;
    const updatedDay = Number.isFinite(ms) ? dayOf(ms) : undefined;
    const ageDays = Number.isFinite(ms) ? Math.max(0, round((nowMs - ms) / DAY_MS, 1)) : undefined;
    entries.push({ file, seconds: round(secs, 1), ...(updatedDay ? { updatedDay, ageDays } : {}) });
  }
  return entries.sort((a, b) => b.seconds - a.seconds).slice(0, n);
}

// ---------------------------------------------------------------- billing and ledger

export type BillingRow = { day: string; resource: string; usd: number };
export type TokenRow = {
  revision: string; day: string; provider: string; model: string; uncached: number; cacheRead: number; output: number;
  verifiedResults: number; pool?: string;
};
// verifiedKnown: the run recorded verification. Runs rebuilt after the fact (reconstructed) carry usage but claim no
// verified results, so they count towards token totals and never towards a per-verified-result ratio.
export type LedgerExtra = { minutes: number; commands: number; failedCommands: number; verifiedKnown: boolean; reconstructed: boolean };
const NO_EXTRA: LedgerExtra = { minutes: 0, commands: 0, failedCommands: 0, verifiedKnown: false, reconstructed: false };

/** Ledger facts tokenRows does not carry, keyed by the same revision hash (pool, kind, branch, commit). */
export function readLedger(path: string) {
  const extras = new Map<string, LedgerExtra>();
  const waveOfPool = new Map<string, string>();
  const assigned = new Map<string, number>(), merged = new Map<string, number>();
  for (const line of existsSync(path) ? readFileSync(path, "utf8").split("\n") : []) {
    if (!line.trim()) continue;
    const e = JSON.parse(line);
    if (e.event === "assign" && e.wave) {
      waveOfPool.set(String(e.pool), String(e.wave));
      assigned.set(String(e.pool), Date.parse(e.at));
    }
    if (e.event === "merge" && e.at) merged.set(String(e.pool), Date.parse(e.at));
    if (e.event === "run" && e.usage) {
      // JSON of an array of strings is what mirror.ts encode() produces for it.
      const revision = createHash("sha256").update(JSON.stringify([e.pool, e.kind ?? "pool", e.branch, e.commit])).digest("hex");
      extras.set(revision, { minutes: Number(e.usage.minutes) || 0, commands: Number(e.usage.commands) || 0,
        failedCommands: Number(e.usage.failedCommands) || 0, verifiedKnown: Boolean(e.verification), reconstructed: Boolean(e.reconstructed) });
    }
  }
  return { extras, waveOfPool, assigned, merged };
}

// ---------------------------------------------------------------- figures

function tokenFigures(rows: (TokenRow & LedgerExtra)[]) {
  if (!rows.length) return null;
  const known = rows.filter(r => r.verifiedKnown);
  const verified = sum(known.map(r => r.verifiedResults));
  const per = (k: "uncached" | "cacheRead" | "output") => (verified ? Math.round(sum(known.map(r => r[k])) / verified) : null);
  const pools = new Set(rows.map(r => r.pool).filter(Boolean)).size;
  const commands = sum(rows.map(r => r.commands)), failed = sum(rows.map(r => r.failedCommands));
  const minutes = sum(rows.map(r => r.minutes));
  return {
    runs: rows.length, reconstructedRuns: rows.filter(r => r.reconstructed).length, pools, verified: known.length ? verified : null, uncached: sum(rows.map(r => r.uncached)), cacheRead: sum(rows.map(r => r.cacheRead)),
    output: sum(rows.map(r => r.output)), uncachedPerVerified: per("uncached"), cacheReadPerVerified: per("cacheRead"),
    outputPerVerified: per("output"), commands, failedCommandPct: pct(failed, commands), minutes: round(minutes, 1),
    minutesPerPool: pools ? round(minutes / pools, 1) : null,
  };
}
function byModel(rows: (TokenRow & LedgerExtra)[]) {
  const groups = new Map<string, (TokenRow & LedgerExtra)[]>();
  for (const r of rows) {
    const k = r.provider + " " + r.model;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(r);
  }
  return [...groups.values()].map(g => {
    const f = tokenFigures(g)!;
    return { provider: g[0].provider, model: g[0].model, runs: f.runs, reconstructedRuns: f.reconstructedRuns, verified: f.verified ?? 0, uncachedPerVerified: f.uncachedPerVerified,
      cacheReadPerVerified: f.cacheReadPerVerified, outputPerVerified: f.outputPerVerified, failedCommandPct: f.failedCommandPct,
      minutesPerPool: f.minutesPerPool };
  }).sort((a, b) => b.runs - a.runs);
}

function modalFigures(jobs: ModalJob[], billing: BillingRow[] | null, unfinished: Unfinished[], base: { usd: number }[], refusedReruns = 0) {
  const estUsd = sum(jobs.map(j => j.estUsd)), failed = jobs.filter(j => j.failed);
  // Only jobs the runner checked count: before 18 Dec 2026 nothing was marked, which is unknown, not zero.
  const checked = jobs.filter(j => j.knownFailure !== null), known = checked.filter(j => j.knownFailure);
  const reqCore = sum(jobs.map(j => j.cpu * j.wallS)), usedCore = sum(jobs.map(j => j.usedCoreS));
  const reqGib = sum(jobs.map(j => (j.memoryMb / 1024) * j.wallS)), rssGib = sum(jobs.map(j => (j.maxRssMb / 1024) * j.wallS));
  const sized = jobs.filter(j => j.memoryMb > 0);
  const floor = sum(unfinished.map(u => u.floorUsd)), baseUsd = sum(base.map(b => b.usd));
  const accounted = estUsd + floor + baseUsd;
  const resource = (match: (r: string) => boolean) => (billing ? round(sum(billing.filter(b => match(b.resource)).map(b => b.usd)), 2) : null);
  const billedUsd = resource(() => true);
  const gpu = billing?.filter(b => /gpu|^[ahlt]\d+|^b200|^h200/i.test(b.resource)) ?? [];
  return {
    jobs: jobs.length, estUsd: round(estUsd), billedUsd, billedCpuUsd: resource(r => r === "CPU"),
    billedMemoryUsd: resource(r => r === "Memory"), gpuUsd: billing ? (gpu.length ? round(sum(gpu.map(b => b.usd))) : 0) : null,
    // Traces record no GPU time; GPU dollars come only from billing.
    gpuSeconds: null as number | null,
    unfinishedJobs: sum(unfinished.map(u => u.jobs)), unfinishedFloorUsd: round(floor),
    unfinishedCeilingUsd: round(sum(unfinished.map(u => u.ceilingUsd))), baseBuildUsd: round(baseUsd, 3),
    accountedUsd: round(accounted), billedOverAccounted: billedUsd === null ? null : ratio(billedUsd, accounted),
    failedJobs: failed.length, failedUsd: round(sum(failed.map(j => j.estUsd))), failedSharePct: pct(sum(failed.map(j => j.estUsd)), estUsd),
    knownFailureJobs: checked.length ? known.length : null, knownFailureUsd: checked.length ? round(sum(known.map(j => j.estUsd)), 3) : null,
    knownFailureSharePct: checked.length ? pct(sum(known.map(j => j.estUsd)), sum(checked.map(j => j.estUsd))) : null,
    refusedReruns,
    requestedCoreS: Math.round(reqCore), usedCoreS: Math.round(usedCore), cpuUtilPct: pct(usedCore, reqCore),
    requestedGibS: Math.round(reqGib), rssGibS: Math.round(rssGib), memUtilPct: pct(rssGib, reqGib),
    memOver90Pct: pct(sized.filter(j => j.maxRssMb > 0.9 * j.memoryMb).length, sized.length),
  };
}
function wallFigures(jobs: ModalJob[]) {
  const kinds = [...new Set(jobs.map(j => j.kind))].sort();
  return Object.fromEntries(kinds.map(k => {
    const w = jobs.filter(j => j.kind === k).map(j => j.wallS);
    return [k, { jobs: w.length, p50S: round(percentile(w, 50)!, 1), p90S: round(percentile(w, 90)!, 1), hours: round(sum(w) / 3600, 2) }];
  }));
}
function slowestTests(files: { file: string; seconds: number }[], n: number) {
  const by = new Map<string, number[]>();
  for (const f of files) by.set(f.file, [...(by.get(f.file) ?? []), f.seconds]);
  return [...by].map(([file, s]) => ({ file, runs: s.length, medianS: round(median(s)!, 1), totalS: round(sum(s), 1) }))
    .sort((a, b) => b.medianS - a.medianS).slice(0, n);
}

export type Inputs = {
  modal: ReturnType<typeof readModal>; billing: BillingRow[] | null; tokens: TokenRow[];
  ledger: ReturnType<typeof readLedger>; tests: ReturnType<typeof readTestReports>;
};

export function computeDays(input: Inputs, since: string, through: string) {
  const days = [];
  const joined = input.tokens.map(t => ({ ...t, ...(input.ledger.extras.get(t.revision) ?? NO_EXTRA) }));
  for (let ms = Date.parse(since); dayOf(ms) <= through; ms += DAY_MS) {
    const day = dayOf(ms);
    const jobs = input.modal.jobs.filter(j => j.day === day);
    const billing = input.billing ? input.billing.filter(b => b.day === day) : null;
    const tokens = joined.filter(t => t.day === day);
    const tests = input.tests.filter(t => t.day === day);
    days.push({
      day,
      modal: modalFigures(jobs, billing, input.modal.unfinished.filter(u => u.day === day), input.modal.baseBuilds.filter(b => b.day === day),
        (input.modal.refusedReruns ?? []).filter(r => r.day === day).length),
      runs: input.modal.runs.filter(r => r.day === day).length,
      emptyTraceDirs: input.modal.emptyDirs.filter(d => d === day).length,
      wall: wallFigures(jobs),
      tests: tests.length ? { files: tests.length, slowest: slowestTests(tests, 5) } : null,
      tokens: tokenFigures(tokens),
      tokensByModel: tokens.length ? byModel(tokens) : [],
    });
  }
  return days;
}
export type Day = ReturnType<typeof computeDays>[number];

export function computeWaves(input: Inputs) {
  const { waveOfPool, assigned, merged, extras } = input.ledger;
  const month = (ms: number) => new Date(ms).toISOString().slice(0, 7);
  // A pool's wave comes from its ledger assignment; a branch name is the fallback for pools the ledger never saw.
  const waveId = (pool: string | undefined, wave: number | undefined, ms: number) =>
    (pool && waveOfPool.get(pool)) || (wave !== undefined ? `${month(ms)}-w${wave}` : null);
  const byWave = new Map<string, { jobs: ModalJob[]; runs: ModalRun[]; tokens: (TokenRow & LedgerExtra)[]; pools: Set<string> }>();
  const slot = (id: string) => {
    if (!byWave.has(id)) byWave.set(id, { jobs: [], runs: [], tokens: [], pools: new Set() });
    return byWave.get(id)!;
  };
  for (const j of input.modal.jobs) { const id = waveId(j.pool, j.wave, j.startMs); if (id) { slot(id).jobs.push(j); if (j.pool) slot(id).pools.add(j.pool); } }
  for (const r of input.modal.runs) { const id = waveId(r.pool, r.wave, r.startMs); if (id) slot(id).runs.push(r); }
  const interrupted = new Set<string>();
  for (const u of input.modal.unfinished) {
    const id = waveId(u.pool, u.wave, u.startMs);
    if (id && u.pool) { slot(id).pools.add(u.pool); interrupted.add(u.pool); }
  }
  for (const t of input.tokens) {
    const id = t.pool && waveOfPool.get(t.pool);
    if (id) { const s = slot(id); s.tokens.push({ ...t, ...(extras.get(t.revision) ?? NO_EXTRA) }); s.pools.add(t.pool!); }
  }
  return [...byWave].map(([wave, g]) => {
    const poolPath = new Map<string, number>();
    for (const r of g.runs) if (r.pool) poolPath.set(r.pool, (poolPath.get(r.pool) ?? 0) + r.totalS);
    const pools = [...g.pools].sort((a, b) => Number(a) - Number(b));
    const ledgerPools = pools.filter(p => assigned.has(p) && merged.has(p));
    const t = tokenFigures(g.tokens);
    const estUsd = sum(g.jobs.map(j => j.estUsd));
    return {
      wave, firstDay: g.jobs.length ? dayOf(Math.min(...g.jobs.map(j => j.startMs))) : g.tokens.length ? g.tokens.map(x => x.day).sort()[0] : null,
      pools: pools.length, poolIds: pools, modalJobs: g.jobs.length, modalUsd: round(estUsd, 3),
      failedUsd: round(sum(g.jobs.filter(j => j.failed).map(j => j.estUsd)), 3),
      modalUsdPerVerified: t?.verified ? round(estUsd / t.verified, 5) : null,
      // Runs within a pool are sequential and jobs within a run parallel, so a pool's Modal critical path is the sum
      // of its runs' end-to-end times, and the wave's is its slowest pool's.
      criticalPathMin: poolPath.size ? round(Math.max(...poolPath.values()) / 60, 1) : null,
      modalSpanMin: g.jobs.length ? round((Math.max(...g.jobs.map(j => j.endMs)) - Math.min(...g.jobs.map(j => j.startMs))) / 60000, 1) : null,
      assignToMergeMin: ledgerPools.length
        ? round((Math.max(...ledgerPools.map(p => merged.get(p)!)) - Math.min(...ledgerPools.map(p => assigned.get(p)!))) / 60000, 1) : null,
      ledgerRuns: t?.runs ?? 0, reconstructedRuns: t?.reconstructedRuns ?? 0, verified: t?.verified ?? null, uncachedPerVerified: t?.uncachedPerVerified ?? null,
      cacheReadPerVerified: t?.cacheReadPerVerified ?? null, outputPerVerified: t?.outputPerVerified ?? null,
      failedCommandPct: t?.failedCommandPct ?? null, minutesPerPool: t?.minutesPerPool ?? null,
      poolPaths: pools.map(p => ({ pool: p, modalMin: poolPath.has(p) ? round(poolPath.get(p)! / 60, 1) : null, interrupted: interrupted.has(p),
        agentMin: g.tokens.some(x => x.pool === p) ? round(sum(g.tokens.filter(x => x.pool === p).map(x => x.minutes)), 1) : null,
        reconstructed: g.tokens.some(x => x.pool === p && x.reconstructed) })),
    };
  }).sort((a, b) => waveNumber(a.wave) - waveNumber(b.wave) || a.wave.localeCompare(b.wave));
}
export type Wave = ReturnType<typeof computeWaves>[number];

// ---------------------------------------------------------------- gaps

/** What the sources cannot see, stated rather than filled in. */
export function gaps(days: Day[], waves: Wave[]) {
  const notes: string[] = [];
  for (const d of days) {
    const m = d.modal;
    if (m.billedUsd && !m.jobs) notes.push(`${d.day}, billed ${m.billedUsd} dollars with no traced jobs`);
    if (m.billedUsd === null && m.jobs) notes.push(`${d.day}, traced jobs but no billing figure`);
    if (m.unfinishedJobs) notes.push(`${d.day}, ${m.unfinishedJobs} jobs in interrupted runs, priced at request from creation to the last traced event, at least ${m.unfinishedFloorUsd} and at most ${m.unfinishedCeilingUsd} dollars`);
    if (d.emptyTraceDirs) notes.push(`${d.day}, ${d.emptyTraceDirs} trace directories with no meta, so runs that died before starting a sandbox`);
    if (m.billedOverAccounted !== null && m.billedOverAccounted > 1.25 && m.billedUsd! > 1)
      notes.push(`${d.day}, billed ${m.billedUsd} dollars, ${Math.round((m.billedOverAccounted - 1) * 100)}% above the ${m.accountedUsd} the traces explain`);
  }
  const unledgered = waves.flatMap(w => w.poolPaths.filter(p => (p.modalMin !== null || p.interrupted) && p.agentMin === null).map(p => Number(p.pool)))
    .sort((a, b) => a - b);
  const rebuilt = waves.flatMap(w => w.poolPaths.filter(p => p.reconstructed).map(p => Number(p.pool))).sort((a, b) => a - b);
  if (rebuilt.length) notes.push(`Pools ${ranges(rebuilt)} have ledger runs rebuilt after the fact, so their tokens count but they claim no verified results`);
  if (unledgered.length) notes.push(`Pools ${ranges(unledgered)} have Modal traces but no ledger run event, so no tokens or verified results`);
  return notes;
}
function ranges(ns: number[]) {
  const out: string[] = [];
  for (let i = 0; i < ns.length; i++) {
    let j = i;
    while (j + 1 < ns.length && ns[j + 1] === ns[j] + 1) j++;
    out.push(i === j ? String(ns[i]) : `${ns[i]} to ${ns[j]}`);
    i = j;
  }
  return out.join(", ");
}

// ---------------------------------------------------------------- opportunities

export type Opportunity = { title: string; basis: "dollars" | "hours" | "tokens"; perWeek: number; sharePct: number; evidence: string; files?: { file: string; medianS: number }[] };

/**
 * Candidate savings over the trailing window, scaled to a week and ranked by their share of what they save
 * (Modal dollars, job hours or tokens), so dollars and hours rank on one scale without a conversion rate.
 * Each saving is the upper bound the evidence supports; the evidence says what it assumes.
 */
export function opportunities(input: Inputs, window: Day[], n = 5): Opportunity[] {
  if (!window.length) return [];
  const inWindow = new Set(window.map(d => d.day));
  const jobs = input.modal.jobs.filter(j => inWindow.has(j.day));
  const week = 7 / window.length;
  const billed = sum(window.map(d => d.modal.billedUsd ?? d.modal.accountedUsd));
  const dollars = billed || sum(jobs.map(j => j.estUsd));
  const hours = sum(jobs.map(j => j.wallS)) / 3600;
  const out: Opportunity[] = [];
  const add = (title: string, basis: Opportunity["basis"], saving: number, total: number, evidence: string, files?: Opportunity["files"]) => {
    if (saving > 0 && total > 0) out.push({ title, basis, perWeek: round(saving * week, basis === "tokens" ? 0 : 2), sharePct: round((100 * saving) / total, 1), evidence, ...(files && { files }) });
  };
  const usd = (x: number) => "$" + x.toFixed(2);
  const span = `${window[0].day} to ${window.at(-1)!.day}`;

  const failed = jobs.filter(j => j.failed);
  if (failed.length) {
    const byKind = new Map<string, number>();
    for (const j of failed) byKind.set(j.kind, (byKind.get(j.kind) ?? 0) + j.estUsd);
    const [kind, kindUsd] = [...byKind].sort((a, b) => b[1] - a[1])[0];
    const known = failed.filter(j => j.knownFailure);
    const marked = failed.some(j => j.knownFailure !== null)
      ? `, ${known.length} of them, ${usd(sum(known.map(j => j.estUsd)))}, repeating a failure already recorded on the same base`
      : "";
    add("Stop paying for failed jobs", "dollars", sum(failed.map(j => j.estUsd)), dollars,
      `${failed.length} of ${jobs.length} jobs exited non-zero, ${span}, costing ${usd(sum(failed.map(j => j.estUsd)))} estimated, ${kind} ${usd(kindUsd)} of it${marked}. An upper bound, as it assumes each failure reproduced a known baseline`);
  }
  const groups = new Map<string, ModalJob[]>();
  for (const j of jobs) if (j.repeatKey) groups.set(j.repeatKey, [...(groups.get(j.repeatKey) ?? []), j]);
  const repeats = [...groups.values()].filter(g => g.length > 1);
  if (repeats.length) {
    const extra = sum(repeats.map(g => (sum(g.map(j => j.estUsd)) * (g.length - 1)) / g.length));
    add("Reuse results of a command already run on the same commit", "dollars", extra, dollars,
      `${sum(repeats.map(g => g.length - 1))} reruns in ${repeats.length} groups of the same command on the same commit with a clean tree, ${span}`);
  }
  const floor = sum(window.map(d => d.modal.unfinishedFloorUsd));
  const dead = input.modal.unfinished.filter(u => inWindow.has(u.day)), beating = dead.filter(u => u.heartbeat);
  if (floor) add("Close sandboxes when a run is interrupted", "dollars", floor, dollars,
    `${sum(window.map(d => d.modal.unfinishedJobs))} sandboxes in interrupted runs billed at least ${usd(floor)}, ${span}. ` +
    (beating.length
      ? `${beating.length} of ${dead.length} interrupted runs had a heartbeat, so their sandboxes ended within minutes of the runner stopping`
      : "A dead run is reaped only when another run starts"));
  // Lowering a request saves only where usage sits under it. Vitest shards fork workers whose memory and per-second
  // bursts the trace does not see (rusage reports the largest single process), so they are left out.
  for (const kind of [...new Set(jobs.map(j => j.kind))].filter(k => k !== "vitest")) {
    const k = jobs.filter(j => j.kind === kind && j.memoryMb > 0);
    if (k.length < 5) continue;
    const p95 = percentile(k.map(j => j.maxRssMb), 95)!;
    const proposed = Math.ceil((p95 * 1.2) / 1024) * 1024;
    const cur = median(k.map(j => j.memoryMb))!;
    if (proposed < cur) {
      add(`Lower the ${kind} memory request`, "dollars", sum(k.map(j => (Math.max(0, j.memoryMb - Math.max(proposed, j.maxRssMb)) / 1024) * j.wallS * MEM_USD_S)), dollars,
        `${k.length} ${kind} jobs request ${Math.round(cur / 1024)} GiB, and their 95th percentile peak is ${(p95 / 1024).toFixed(1)} GiB, so ${proposed / 1024} GiB keeps a fifth in reserve`);
    }
    const used = sum(k.map(j => j.usedCoreS)), req = sum(k.map(j => j.cpu * j.wallS));
    if (req && used / req < 0.75) add(`Lower the ${kind} CPU request`, "dollars", sum(k.map(j => Math.max(0, j.cpu * j.wallS - j.usedCoreS) * CPU_USD_S)), dollars,
      `${kind} jobs used ${Math.round((100 * used) / req)}% of the core-seconds they requested`);
  }
  const tests = slowestTests(input.tests.filter(t => inWindow.has(t.day)), 5);
  if (tests.length) add("Speed up the five slowest test files", "hours", sum(tests.map(t => t.totalS)) / 3600, hours,
    `Job hours spent in the five slowest files measured, ${span}, at medians of ${tests.map(t => t.medianS).join(", ")} seconds`,
    tests.map(t => ({ file: t.file, medianS: t.medianS })));
  const tokenDays = window.filter(d => d.tokensByModel.length);
  const models = tokenDays.flatMap(d => d.tokensByModel);
  if (models.length > 1) {
    const merged = new Map<string, { verified: number; uncached: number; runs: number }>();
    for (const m of models) {
      const k = `${m.provider} ${m.model}`, cur = merged.get(k) ?? { verified: 0, uncached: 0, runs: 0 };
      merged.set(k, { verified: cur.verified + m.verified, uncached: cur.uncached + (m.uncachedPerVerified ?? 0) * m.verified, runs: cur.runs + m.runs - m.reconstructedRuns });
    }
    const rated = [...merged].filter(([, m]) => m.verified > 0 && m.runs >= 5);
    if (rated.length > 1) {
      const best = Math.min(...rated.map(([, m]) => m.uncached / m.verified));
      const saving = sum(rated.map(([, m]) => m.uncached - best * m.verified));
      // The saving is in uncached input, so its share is of uncached input, not of cache reads that dwarf it.
      const total = sum(window.map(d => d.tokens?.uncached ?? 0));
      add("Route pools to the setting with the fewest uncached tokens per verified result", "tokens", saving, total,
        `${rated.map(([k, m]) => `${k} ${Math.round(m.uncached / m.verified)} per result over ${m.runs} runs`).join(", against ")}. Pools differ, so measure on matched pools first`);
    }
  }
  return out.sort((a, b) => b.sharePct - a.sharePct).slice(0, n);
}

// ---------------------------------------------------------------- check

export type Metric = { path: string; label: string; better: "lower" | "higher"; minDelta: number };
export const METRICS: Metric[] = [
  { path: "modal.billedUsd", label: "Billed Modal dollars a day", better: "lower", minDelta: 1 },
  { path: "modal.estUsd", label: "Traced Modal dollars a day", better: "lower", minDelta: 1 },
  { path: "modal.billedOverAccounted", label: "Billed over traced", better: "lower", minDelta: 0.1 },
  { path: "modal.failedSharePct", label: "Failed-job share of dollars", better: "lower", minDelta: 5 },
  { path: "modal.unfinishedFloorUsd", label: "Interrupted-run dollars", better: "lower", minDelta: 0.5 },
  { path: "modal.knownFailureSharePct", label: "Known-failure share of checked dollars", better: "lower", minDelta: 5 },
  { path: "modal.cpuUtilPct", label: "CPU used of requested", better: "higher", minDelta: 5 },
  { path: "modal.memUtilPct", label: "Memory used of requested", better: "higher", minDelta: 5 },
  { path: "modal.memOver90Pct", label: "Jobs above 90% of their memory", better: "lower", minDelta: 5 },
  { path: "wall.typecheck.p90S", label: "Typecheck p90 seconds", better: "lower", minDelta: 15 },
  { path: "wall.lint.p90S", label: "Lint p90 seconds", better: "lower", minDelta: 15 },
  { path: "wall.validate.p90S", label: "Validate p90 seconds", better: "lower", minDelta: 15 },
  { path: "tokens.uncachedPerVerified", label: "Uncached tokens per verified result", better: "lower", minDelta: 200 },
  { path: "tokens.outputPerVerified", label: "Output tokens per verified result", better: "lower", minDelta: 100 },
  { path: "tokens.failedCommandPct", label: "Failed agent commands", better: "lower", minDelta: 1 },
  { path: "tokens.minutesPerPool", label: "Agent minutes per pool", better: "lower", minDelta: 2 },
];
const pick = (day: Dict, path: string) => path.split(".").reduce<unknown>((v, k) => (v && typeof v === "object" ? (v as Dict)[k] : undefined), day);

/** Trailing 3-day mean against the 7-day median, both over days with a figure. Regression needs both margins. */
export function check(days: Day[], marginPct = 25) {
  const last = days.at(-1)?.day;
  if (!last) return [];
  const within = (n: number) => days.filter(d => Date.parse(last) - Date.parse(d.day) < n * DAY_MS);
  return METRICS.map(m => {
    const values = (ds: Day[]) => ds.map(d => pick(d as never, m.path)).filter((v): v is number => typeof v === "number");
    const recent = values(within(3)), base = values(within(7));
    if (!recent.length || base.length < 3) return { ...m, recent: null, median7: null, changePct: null, status: "insufficient" as const };
    const r = sum(recent) / recent.length, b = median(base)!;
    const worse = m.better === "lower" ? r - b : b - r;
    const changePct = b ? round((100 * (r - b)) / b, 1) : null;
    const regressed = worse > m.minDelta && (b === 0 || (100 * worse) / Math.abs(b) > marginPct);
    return { ...m, recent: round(r, 2), median7: round(b, 2), changePct, status: regressed ? "regressed" as const : "ok" as const };
  });
}

// ---------------------------------------------------------------- privacy

/** Validate commit hashes and test paths by format. All other strings and keys must pass clean() unchanged. */
export function assertPublic(value: unknown, clean: (s: string) => string, key = "") {
  if (key === "commit") {
    if (typeof value !== "string" || !/^[0-9a-f]{7,40}$/.test(value)) throw Error("Invalid commit hash in series");
    return;
  }
  if (Array.isArray(value)) value.forEach(v => assertPublic(v, clean, key));
  else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      if (clean(k) !== k) throw Error("Private key in series");
      assertPublic(v, clean, k);
    }
  } else if (typeof value === "string") {
    if (key === "file" ? !TEST_PATH.test(value) : clean(value) !== value) throw Error(`Private text in series under ${key}: ${JSON.stringify(value).slice(0, 120)}`);
  }
}

// ---------------------------------------------------------------- chart

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
type Series = { name: string; points: [number, number | null][]; slot: 1 | 2 | 3 };
type Panel = { title: string; unit: string; series: Series[]; xLabels: string[]; log?: boolean; reference?: number };

function panelSvg(p: Panel, x0: number, y0: number, w: number, h: number) {
  const left = 46, right = 70, top = 26, bottom = 22;
  const pw = w - left - right, ph = h - top - bottom;
  const all = p.series.flatMap(s => s.points.map(([, v]) => v)).filter((v): v is number => v !== null && (!p.log || v > 0));
  if (!all.length) return `<text x="${x0 + left}" y="${y0 + 14}" class="t">${esc(p.title)}</text><text x="${x0 + left}" y="${y0 + top + ph / 2}" class="a">No data yet</text>`;
  if (p.reference !== undefined) all.push(p.reference);
  const f = (v: number) => (p.log ? Math.log10(v) : v);
  // Linear axes start at zero and end on a round number (1, 2 or 5 times a power of ten); log axes on whole decades.
  const nice = (v: number) => { const e = 10 ** Math.floor(Math.log10(v)); return [1, 2, 5, 10].map(m => m * e).find(x => x >= v)!; };
  const lo = p.log ? Math.floor(f(Math.min(...all))) : 0;
  let hi = p.log ? Math.ceil(f(Math.max(...all))) : nice(Math.max(...all) * 1.05 || 1);
  if (hi === lo) hi = lo + 1;
  const n = p.xLabels.length;
  const X = (i: number) => x0 + left + (n > 1 ? (i * pw) / (n - 1) : pw / 2);
  const Y = (v: number) => Math.round((y0 + top + ph - ((f(v) - lo) / (hi - lo)) * ph) * 10) / 10;
  const ticks = p.log ? Array.from({ length: hi - lo + 1 }, (_, i) => 10 ** (lo + i)) : [0, hi / 2, hi];
  const fmt = (v: number) => (v >= 1000 ? `${Number((v / 1000).toFixed(1))}k` : v >= 1 || v === 0 ? String(Number(v.toFixed(1))) : String(v));
  const parts = [`<text x="${x0 + left}" y="${y0 + 14}" class="t">${esc(p.title)}</text>`];
  for (const t of ticks) {
    parts.push(`<line x1="${x0 + left}" x2="${x0 + left + pw}" y1="${Y(t)}" y2="${Y(t)}" class="g"/>`,
      `<text x="${x0 + left - 6}" y="${Y(t) + 3}" class="a" text-anchor="end">${fmt(t)}${p.unit}</text>`);
  }
  if (p.reference !== undefined) parts.push(`<line x1="${x0 + left}" x2="${x0 + left + pw}" y1="${Y(p.reference)}" y2="${Y(p.reference)}" class="r"/>`);
  const every = Math.max(1, Math.ceil(n / 5));
  p.xLabels.forEach((l, i) => { if ((i % every === 0 && n - 1 - i >= every / 2) || i === n - 1) parts.push(`<text x="${X(i)}" y="${y0 + h - 6}" class="a" text-anchor="middle">${esc(l)}</text>`); });
  const ends: { y: number; name: string; slot: number }[] = [];
  for (const s of p.series) {
    const ok = (v: number | null): v is number => v !== null && (!p.log || v > 0);
    const pts = s.points.filter((q): q is [number, number] => ok(q[1]));
    if (!pts.length) continue;
    // A day with no figure breaks the line rather than being bridged.
    const d = s.points.map(([i, v], k) => (ok(v) ? `${k && ok(s.points[k - 1][1]) ? "L" : "M"}${X(i).toFixed(1)},${Y(v).toFixed(1)}` : "")).join("");
    parts.push(`<path d="${d}" class="s${s.slot}"/>`);
    for (const [i, v] of pts) parts.push(`<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="3" class="d${s.slot}"><title>${esc(`${s.name} ${p.xLabels[i]}: ${v}${p.unit}`)}</title></circle>`);
    ends.push({ y: Y(pts.at(-1)![1]), name: s.name, slot: s.slot });
  }
  ends.sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 12) ends[i].y = ends[i - 1].y + 12;
  for (const e of ends) parts.push(`<text x="${x0 + left + pw + 6}" y="${(e.y + 3).toFixed(1)}" class="l">${esc(e.name)}</text>`);
  return parts.join("");
}

export function chart(days: Day[], waves: Wave[]) {
  // Every calendar day from the first with activity, so a quiet day keeps its place on the axis.
  const first = days.findIndex(d => d.modal.jobs || d.modal.billedUsd);
  const active = first < 0 ? [] : days.slice(first);
  const labels = active.map(d => datePT.format(Date.parse(d.day)).split(", ").at(-1)!);
  const pts = (f: (d: Day) => number | null) => active.map((d, i) => [i, f(d)] as [number, number | null]);
  const tw = waves.filter(w => w.uncachedPerVerified !== null).slice(-20);
  const panels: Panel[] = [
    { title: "Modal dollars a day (log scale)", unit: "", log: true, xLabels: labels,
      series: [{ name: "billed", slot: 1, points: pts(d => d.modal.billedUsd) }, { name: "traced", slot: 2, points: pts(d => d.modal.estUsd || null) }] },
    { title: "Billed over traced, interrupted runs included (1 is exact)", unit: "", xLabels: labels, reference: 1,
      series: [{ name: "ratio", slot: 1, points: pts(d => d.modal.billedOverAccounted) }] },
    { title: "Resources used of requested", unit: "%", xLabels: labels,
      series: [{ name: "CPU", slot: 1, points: pts(d => d.modal.cpuUtilPct) }, { name: "memory", slot: 2, points: pts(d => d.modal.memUtilPct) }] },
    { title: "Failed jobs, share of traced dollars", unit: "%", xLabels: labels,
      series: [{ name: "failed", slot: 1, points: pts(d => d.modal.failedSharePct) },
        { name: "known failure", slot: 2, points: pts(d => (d.modal.knownFailureSharePct === null ? null : pct(d.modal.knownFailureUsd ?? 0, d.modal.estUsd))) }] },
    { title: "Gate wall time, 90th percentile", unit: "s", xLabels: labels,
      series: [{ name: "typecheck", slot: 1, points: pts(d => d.wall.typecheck?.p90S ?? null) },
        { name: "lint", slot: 2, points: pts(d => d.wall.lint?.p90S ?? null) },
        { name: "validate", slot: 3, points: pts(d => d.wall.validate?.p90S ?? null) }] },
    { title: "Uncached tokens per verified result, by wave", unit: "", xLabels: tw.map(w => w.wave.replace(/^\d{4}-\d{2}-/, "")),
      series: [{ name: "uncached", slot: 1, points: tw.map((w, i) => [i, w.uncachedPerVerified] as [number, number | null]) }] },
  ];
  const W = 960, cols = 2, pw = W / cols, ph = 190;
  const H = Math.ceil(panels.length / cols) * ph + 30;
  const body = panels.map((p, i) => panelSvg(p, (i % cols) * pw, 24 + Math.floor(i / cols) * ph, pw, ph)).join("\n");
  const through = days.length ? ptLabel(days.at(-1)!.day) : "—";
  return svgFrame(body, H, "OnCo costs · Billing periods by PT start, through " + through);
}

function svgFrame(body: string, H: number, title: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 ${H}" width="960" height="${H}" role="img" aria-label="${title}">
<style>
svg{--bg:#ffffff;--ink:#191919;--ink2:#666666;--grid:#e6e6e6;--c1:#257de0;--c2:#f47230;--c3:#00b894}
@media (prefers-color-scheme:dark){svg{--bg:#191919;--ink:#efefef;--ink2:#9c9c9c;--grid:#333333;--c1:#338ced;--c2:#e76624;--c3:#00a888}}
.bg{fill:var(--bg)}.t{font:600 13px system-ui,sans-serif;fill:var(--ink)}.h{font:600 15px system-ui,sans-serif;fill:var(--ink)}
.a{font:11px system-ui,sans-serif;fill:var(--ink2)}.l{font:11px system-ui,sans-serif;fill:var(--ink)}
.g{stroke:var(--grid);stroke-width:1}.r{stroke:var(--ink2);stroke-width:1;stroke-dasharray:4 3}
.s1,.s2,.s3{fill:none;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}.s1{stroke:var(--c1)}.s2{stroke:var(--c2)}.s3{stroke:var(--c3)}
.d1,.d2,.d3{stroke:var(--bg);stroke-width:2}.d1{fill:var(--c1)}.d2{fill:var(--c2)}.d3{fill:var(--c3)}
</style>
<rect class="bg" width="960" height="${H}"/>
<text x="12" y="20" class="h">${title}</text>
${body}
</svg>
`;
}

// ---------------------------------------------------------------- output

export function markdown(days: Day[], opps: Opportunity[]) {
  const n = (v: number | null | undefined, d = 2) => (v === null || v === undefined ? "—" : String(Number(v.toFixed(d))));
  const rows = days.filter(d => d.modal.jobs || d.modal.billedUsd || d.tokens).map(d => {
    const m = d.modal;
    return `| ${ptLabel(d.day)} | ${n(m.billedUsd)} | ${n(m.estUsd)} | ${n(m.unfinishedFloorUsd)} | ${n(m.billedOverAccounted)} | ${m.jobs} | ${n(m.failedUsd)} | ${n(m.knownFailureUsd, 3)} | ${n(m.cpuUtilPct, 0)}% | ${n(m.memUtilPct, 0)}% | ${n(m.memOver90Pct, 0)}% | ${n(d.wall.typecheck?.p90S, 0)} | ${n(d.tokens?.uncachedPerVerified, 0)} | ${n(d.tokens?.outputPerVerified, 0)} | ${n(d.tokens?.failedCommandPct, 1)} |`;
  });
  return [
    "| Billing period starting (PT) | Billed $ | Traced $ | Interrupted $ (floor) | Billed ÷ accounted | Jobs | Failed $ | Known-failure $ | CPU used | Memory used | Jobs >90% memory | Typecheck p90 s | Uncached tokens per verified | Output tokens per verified | Failed commands % |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ...rows, "",
    "| # | Opportunity | Saving a week | Share | Evidence |", "| --- | --- | ---: | ---: | --- |",
    ...opps.map((o, i) => `| ${i + 1} | ${o.title} | ${o.basis === "dollars" ? "$" + o.perWeek.toFixed(2) : o.basis === "hours" ? o.perWeek.toFixed(1) + " job hours" : Math.round(o.perWeek).toLocaleString("en-GB") + " uncached tokens"} | ${o.sharePct}% of ${o.basis === "tokens" ? "uncached tokens" : o.basis} | ${humanDays(o.evidence)} |`),
  ].join("\n");
}

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const SERIES = join(REPO, "docs/ops/trends/series.json");
export const CHART = join(REPO, "docs/ops/trends/curves.svg");

type SeriesFile = { schema: 1; note: string; days: Day[]; waves: Wave[]; gaps: string[]; runs: Dict[] };
/** Recomputed days replace stored ones (a later run sees reaps and billing an earlier one could not); older days stay. */
export function mergeSeries(prev: SeriesFile | null, days: Day[], waves: Wave[], notes: string[], run: Dict): SeriesFile {
  const byDay = new Map((prev?.days ?? []).map(d => [d.day, d]));
  for (const d of days) byDay.set(d.day, d);
  const byWave = new Map((prev?.waves ?? []).map(w => [w.wave, w]));
  for (const w of waves) byWave.set(w.wave, w);
  return {
    schema: 1,
    note: "UTC days. Dollars are estimates from traces unless billed. Written by the ops trends script, described in the ops README",
    days: [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day)),
    waves: [...byWave.values()].sort((a, b) => waveNumber(a.wave) - waveNumber(b.wave) || a.wave.localeCompare(b.wave)),
    gaps: notes, runs: [...(prev?.runs ?? []), run],
  };
}

const zone = "America/Los_Angeles";
const datePT = new Intl.DateTimeFormat("en-GB", { timeZone: zone, weekday: "short", day: "numeric", month: "short" });
const clockPT = new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit" });
export function ptLabel(start: string) {
  const ms = Date.parse(start);
  return datePT.format(ms).replace(",", "") + " " + clockPT.format(ms) + " PT";
}
// Daily billing cannot be split between Pacific days. Show its actual start in PT.
const humanDays = (s: string) => s.replace(/\b\d{4}-\d\d-\d\d\b/g, ptLabel);

type SourceRows = Record<string, Dict[]>;
type Hour = { start: string } & ReturnType<typeof figures>;
export { checkHours };

export function computeHours(data: SourceRows, count: number, now = Date.now()): Hour[] {
  const buckets = new Map<string, ReturnType<typeof totals>>();
  for (let i = count; i > 0; i--) buckets.set(hourOf(now - i * HOUR), totals());
  for (const [type, rows] of Object.entries(data)) for (const row of rows) {
    const bucket = buckets.get(row.hour as string);
    if (!bucket) continue;
    accumulate(bucket, type, row);
  }
  return [...buckets].map(([start, t]) => ({ start, ...figures(t) }));
}

export function hourlyChart(hours: Hour[]) {
  const panels = hourlyMetrics.map(([key, title], i) => panelSvg({
    title, unit: "", xLabels: hours.map(h => clockPT.format(Date.parse(h.start)).replace(":00", "")),
    series: [{ name: "", slot: 1, points: hours.map((h, j) => [j, h[key]]) }],
  }, (i % 2) * 480, 24 + Math.floor(i / 2) * 190, 480, 190)).join("\n");
  return svgFrame(panels, 30 + Math.ceil(hourlyMetrics.length / 2) * 190, "Complete hours through " + ptLabel(hours.at(-1)!.start) + " · Billing is daily only");
}

function hourly(ops: OpsModule, root: string, count: number, margin: number, options: {json?: boolean; write?: boolean; check?: boolean}) {
  if (!Number.isInteger(count) || count < 1 || count > 168) throw Error("Expected --hours 1 to 168");
  const now = Date.now(), size = Math.max(count, 25), since = dayOf(now - size * HOUR);
  const all = computeHours({ ...ops.modalRows(since, root), ...ops.tokenRows(since) }, size, now);
  const hours = all.slice(-count), verdicts = checkHours(all, margin);
  const note = "Completed hours PT. Modal estimates from traces. Billing is daily only. Medians require 4 active hours. Dollar totals regress only when their rates also regress.";
  const result = { note, hours, check: verdicts };
  if (options.write) {
    mkdirSync(dirname(CHART), { recursive: true });
    // ISO timestamps are generated by hourOf. Validate the numeric projection and all its keys.
    assertPublic(hours.map(({start, ...metrics}) => ({start: Date.parse(start), ...metrics})), ops.clean);
    writeFileSync(join(dirname(CHART), "hours.json"), JSON.stringify({ hours }, null, 2) + "\n");
    writeFileSync(CHART, hourlyChart(hours));
  }
  if (options.json) console.log(JSON.stringify(result));
  else {
    const line = (cells: (number | string | null)[]) => "| " + cells.map(v => v ?? "—").join(" | ") + " |";
    console.log(note + "\n");
    console.log(line(["Hour starting", ...hourlyMetrics.map(([, label]) => label)]));
    console.log(line(["---", ...hourlyMetrics.map(() => "---:")]));
    for (const row of hours) console.log(line([ptLabel(row.start), ...hourlyMetrics.map(([key]) => row[key])]));
    console.log("\nLast full hour against the previous 24 hours (median, margin " + margin + "%)\n");
    for (const v of verdicts) console.log(`- ${v.status} · ${v.label} · ${v.recent ?? "—"} against ${v.median24 ?? "—"} (${v.samples} active hours)`);
  }
  if (options.check && verdicts.some(v => v.status === "regressed")) process.exitCode = 1;
}

type OpsModule = {
  modalRows(since: string, root: string): SourceRows;
  clean(text: string): string;
  jobKind(text: string): string;
  tokenRows(since: string): { usage: Dict[] };
  billingRows(since: string, report?: (args: string[], cwd: string) => string): { billing: BillingRow[] };
};

async function main() {
  const { values } = parseArgs({ options: {
    hours: { type: "string" }, daily: { type: "boolean" },
    since: { type: "string", default: "2026-12-11" }, window: { type: "string", default: "3" }, margin: { type: "string", default: "25" },
    billing: { type: "string" }, "no-billing": { type: "boolean" }, write: { type: "boolean" }, check: { type: "boolean" },
    json: { type: "boolean" }, markdown: { type: "boolean" }, traces: { type: "string" },
  } });
  const since = values.since!;
  if (!/^\d{4}-\d\d-\d\d$/.test(since)) throw Error("Expected --since YYYY-MM-DD");
  // Bun-only module (bun:ffi), kept out of the pure functions above and out of the root typecheck, which has no Bun
  // types: a computed specifier is not followed by tsc, so OpsModule states the part of ops.ts this script uses.
  const ops: OpsModule = await import(new URL("../packages/convex-mirror/src/ops.ts", import.meta.url).href);
  const root = values.traces ?? join(homedir(), ".onco-modal/traces");
  if (values.hours !== undefined && values.daily) throw Error("Choose --hours or --daily");
  if (values.hours !== undefined || (values.check && !values.daily))
    return hourly(ops, root, Number(values.hours ?? 24), Number(values.margin), values);
  const through = dayOf(Date.now() - DAY_MS); // the last complete UTC day
  const alive = (pid: number) => { if (!pid) return false; try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === "EPERM"; } };
  let billing: BillingRow[] | null = null;
  if (!values["no-billing"]) {
    try {
      const report = values.billing ? () => readFileSync(values.billing!, "utf8") : undefined;
      billing = ops.billingRows(since, report).billing.map(b => ({ day: b.day, resource: b.resource, usd: b.usd }));
    } catch {
      console.error("Billing unavailable: billed figures stay null.");
    }
  }
  const ledger = readLedger(join(REPO, "docs/ingestion/ledger.jsonl"));
  const tokens = ops.tokenRows(since).usage as TokenRow[];
  const unmatched = tokens.filter(t => !ledger.extras.has(t.revision)).length;
  if (unmatched) throw Error(`${unmatched} token rows did not match a ledger run; the revision key has drifted from ops.ts`);
  const input: Inputs = { modal: readModal(root, { kindOf: ops.jobKind, alive }), billing, tokens, ledger, tests: readTestReports(root) };
  const days = computeDays(input, since, through);
  // Waves from complete days only: a pool still running today has not had the chance to write its ledger event.
  const done = (ms: number) => dayOf(ms) <= through;
  const waves = computeWaves({ ...input, tokens: tokens.filter(t => t.day <= through),
    modal: { ...input.modal, jobs: input.modal.jobs.filter(j => done(j.startMs)), runs: input.modal.runs.filter(r => done(r.startMs)),
      unfinished: input.modal.unfinished.filter(u => done(u.startMs)) } }).filter(w => !w.firstDay || w.firstDay >= since);
  const notes = gaps(days, waves);
  const windowDays = days.slice(-Number(values.window));
  const opps = opportunities(input, windowDays);
  const verdicts = check(days, Number(values.margin));
  let timings: Dict = {};
  try { timings = readJson(join(homedir(), ".onco-modal/test-timings.json")); } catch { /* none yet */ }
  const slowestNow = readSlowestTimings(timings, 10);
  const staleSlowest = slowestNow.filter(t => t.ageDays !== undefined && t.ageDays > 7);
  if (staleSlowest.length) {
    notes.push(`${staleSlowest.length} of the ${slowestNow.length} slowest test timings are over 7 days old (oldest ${Math.max(...staleSlowest.map(t => t.ageDays!))} days)`);
  }
  let commit: string | undefined;
  try { commit = execFileSync("git", ["rev-parse", "--short=9", "HEAD"], { cwd: REPO, encoding: "utf8" }).trim(); } catch { /* not a checkout */ }
  const run = { atMs: Date.now(), ...(commit ? { commit } : {}), since, through, windowDays: windowDays.map(d => d.day), billing: billing !== null,
    opportunities: opps.map(o => ({ title: o.title, basis: o.basis, perWeek: o.perWeek, sharePct: o.sharePct })),
    regressions: verdicts.filter(v => v.status === "regressed").map(v => v.label), slowestTestsNow: slowestNow };
  const series = mergeSeries(existsSync(SERIES) ? readJson(SERIES) : null, days, waves, notes, run);
  assertPublic(series, ops.clean);
  assertPublic(opps, ops.clean);
  if (values.write) {
    mkdirSync(dirname(SERIES), { recursive: true });
    writeFileSync(SERIES, JSON.stringify(series, null, 1) + "\n");
    writeFileSync(CHART, chart(series.days.filter(d => d.day >= since), series.waves));
  }
  if (values.json) console.log(JSON.stringify({ days, waves, gaps: notes, opportunities: opps, check: verdicts, slowestTestsNow: slowestNow }));
  else if (values.markdown) console.log(markdown(days, opps));
  else {
    console.log(markdown(days, opps));
    if (slowestNow.length) {
      console.log("\nSlowest tests (test-timings.json):");
      for (const t of slowestNow) {
        const age = t.updatedDay ? ` (updated ${t.updatedDay}, ${t.ageDays}d ago)` : " (age unknown)";
        console.log(`  ${t.seconds.toFixed(1).padStart(6)}s  ${t.file}${age}`);
      }
    }
    console.log("\nGaps:\n" + notes.map(n => "- " + humanDays(n)).join("\n"));
    console.log("\nCheck (trailing 3 days against the 7-day median, margin " + values.margin + "%):");
    for (const v of verdicts) console.log(`  ${v.status.padEnd(12)} ${v.label}: ${v.recent ?? "—"} against ${v.median7 ?? "—"}`);
    if (values.write) console.log(`\nWrote ${SERIES.slice(REPO.length + 1)} and ${CHART.slice(REPO.length + 1)}`);
  }
  if (values.check && verdicts.some(v => v.status === "regressed")) process.exitCode = 1;
}

if (import.meta.main) main().catch(error => { console.error(error instanceof Error ? error.message : error); process.exitCode = 2; });
