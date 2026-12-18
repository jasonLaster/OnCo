/**
 * Token and compute efficiency of ingestion workers, per wave and per model/effort setting, from the ledger.
 *
 *   npx tsx scripts/reasoning/eval-efficiency.ts                       scorecard: recent waves, every setting, the check
 *   npx tsx scripts/reasoning/eval-efficiency.ts --json                machine-readable
 *   npx tsx scripts/reasoning/eval-efficiency.ts --check               exit 1 when the target wave regressed
 *   npx tsx scripts/reasoning/eval-efficiency.ts --wave 2026-12-w56 --window 3 --thresholds limits.json
 *
 * Every pool's cost and yield come from ingestion-ledger.ts `report()`, so the pools counted, the setting a run is
 * credited to (only a complete trajectory that matches the usage; otherwise `unknown`) and the verified-result count
 * (dropped PMIDs removed) are the ones the ledger report already uses. Coordinator-rescued pools and non-pool kinds stay
 * out, as they do in its medians.
 *
 * Per pool: total input tokens, uncached input and output per verified result; whether the first gate batch passed;
 * Modal batches; failed commands over commands; and the share of context residency spent in three sinks the brief is
 * meant to shrink: `read file` (raw files read into context), `digest (paper text)` and `pool kit`.
 *
 * --check compares the target wave (default: the latest with pool runs) with a rolling baseline: the pools of the same
 * setting in the previous `--window` waves that ran that setting. A setting with no baseline is reported, not failed.
 * Absolute limits can be added with --thresholds FILE: { "<setting>" | "*": { maxTokensPerVerifiedResult, ... } }.
 * Tolerances are deliberately loose because a wave has four to thirteen pools; they are not floors to be lowered.
 */
import { recordEval } from "../evals/capture";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { readLedger, report, revisions, type LedgerEvent, type Run } from "./ingestion-ledger";

export const SINKS = ["read file", "digest (paper text)", "pool kit"] as const;
export type Sink = typeof SINKS[number];

export type PoolMetrics = {
  pool: string; wave: string; setting: string; model: string; verifiedResults: number | null;
  tokensPerVerifiedResult: number | null; uncachedPerVerifiedResult: number | null; outputPerVerifiedResult: number | null;
  firstBatchPassed: boolean | null; modalRuns: number; commands: number | null; failedCommands: number | null;
  sinks: Partial<Record<Sink, number>> | null;
};

export function poolMetrics(events: LedgerEvent[]): PoolMetrics[] {
  const r = report(events);
  const runs = [...revisions(events).values()];
  // report() maps revisions() in order when no wave is given, so row i is run i.
  if (runs.length !== r.rows.length) throw Error("Ledger report and revisions disagree");
  const rescued = new Set(r.rescues.map(x => x.pool));
  return r.rows.flatMap((row, i) => {
    if (row.kind !== "pool" || rescued.has(row.pool)) return [];
    const run: Run = runs[i];
    const n = row.verifiedResults;
    const per = (x: number | null) => x !== null && n ? Math.round(x / n) : null;
    const sinks = run.sinks ? Object.fromEntries(SINKS.map(s => [s, run.sinks?.[s] ?? 0])) as Record<Sink, number> : null;
    return [{ pool: row.pool, wave: row.wave, setting: row.setting, model: row.model, verifiedResults: n,
      tokensPerVerifiedResult: per(row.inputTokens), uncachedPerVerifiedResult: per(row.uncachedInput), outputPerVerifiedResult: per(row.outputTokens),
      firstBatchPassed: row.firstBatchPassed, modalRuns: row.modalRuns,
      commands: run.usage?.commands ?? null, failedCommands: run.usage?.failedCommands ?? null, sinks }];
  });
}

const median = (xs: (number | null | undefined)[]) => {
  const v = xs.filter((x): x is number => typeof x === "number").sort((a, b) => a - b);
  return v.length ? (v[Math.floor((v.length - 1) / 2)] + v[Math.floor(v.length / 2)]) / 2 : null;
};

export type Summary = {
  pools: number; verifiedResults: number;
  tokensPerVerifiedResult: number | null; uncachedPerVerifiedResult: number | null; outputPerVerifiedResult: number | null;
  firstBatchAssessed: number; firstBatchPassRate: number | null; modalRunsPerPool: number | null;
  commands: number; failedCommandRate: number | null; sinkShares: Record<Sink, number | null>;
};

export function summarize(rows: PoolMetrics[]): Summary {
  const assessed = rows.filter(r => r.firstBatchPassed !== null);
  const counted = rows.filter(r => r.commands !== null && r.failedCommands !== null);
  const commands = counted.reduce((n, r) => n + (r.commands ?? 0), 0);
  const failed = counted.reduce((n, r) => n + (r.failedCommands ?? 0), 0);
  return {
    pools: rows.length, verifiedResults: rows.reduce((n, r) => n + (r.verifiedResults ?? 0), 0),
    tokensPerVerifiedResult: median(rows.map(r => r.tokensPerVerifiedResult)),
    uncachedPerVerifiedResult: median(rows.map(r => r.uncachedPerVerifiedResult)),
    outputPerVerifiedResult: median(rows.map(r => r.outputPerVerifiedResult)),
    firstBatchAssessed: assessed.length,
    firstBatchPassRate: assessed.length ? Math.round(1000 * assessed.filter(r => r.firstBatchPassed).length / assessed.length) / 1000 : null,
    modalRunsPerPool: median(rows.map(r => r.modalRuns)),
    commands, failedCommandRate: commands ? Math.round(10000 * failed / commands) / 10000 : null,
    sinkShares: Object.fromEntries(SINKS.map(s => [s, median(rows.map(r => r.sinks?.[s]))])) as Record<Sink, number | null>,
  };
}

/** `2026-12-w56` sorts after `2026-12-w9`; a wave without a number sorts first. */
export const waveIndex = (wave: string) => Number(/-w(\d+)/.exec(wave)?.[1] ?? -1);

export type Tolerance = { tokens: number; passRate: number; modalRuns: number; failedCommandRate: number; readFileShare: number };
export const DEFAULT_TOLERANCE: Tolerance = { tokens: 0.25, passRate: 0.25, modalRuns: 1, failedCommandRate: 0.05, readFileShare: 15 };
export type Limits = Partial<{ maxTokensPerVerifiedResult: number; maxUncachedPerVerifiedResult: number; maxOutputPerVerifiedResult: number;
  minFirstBatchPassRate: number; maxModalRunsPerPool: number; maxFailedCommandRate: number; maxReadFileShare: number }>;
export type Thresholds = Record<string, Limits>;

export type Finding = { setting: string; metric: string; target: number; baseline: number | null; limit: number; source: "rolling" | "threshold"; regressed: boolean };

export function check(rows: PoolMetrics[], opts: { wave?: string; window?: number; tolerance?: Partial<Tolerance>; thresholds?: Thresholds } = {}) {
  const tol = { ...DEFAULT_TOLERANCE, ...opts.tolerance };
  const window = opts.window ?? 3;
  const waves = [...new Set(rows.map(r => r.wave))].filter(w => w !== "-").sort((a, b) => waveIndex(a) - waveIndex(b));
  const wave = opts.wave ?? waves.at(-1);
  if (!wave) return { wave: null, findings: [] as Finding[], baselines: {} as Record<string, string[]>, regressions: [] as Finding[] };
  const target = rows.filter(r => r.wave === wave);
  const findings: Finding[] = [];
  const baselines: Record<string, string[]> = {};
  for (const setting of [...new Set(target.map(r => r.setting))].sort()) {
    const now = summarize(target.filter(r => r.setting === setting));
    const earlier = waves.filter(w => waveIndex(w) < waveIndex(wave) && rows.some(r => r.wave === w && r.setting === setting)).slice(-window);
    baselines[setting] = earlier;
    const before = earlier.length ? summarize(rows.filter(r => r.setting === setting && earlier.includes(r.wave))) : null;
    const push = (metric: string, value: number | null, base: number | null, limit: number | null, worse: (v: number, l: number) => boolean, source: Finding["source"]) => {
      if (value === null || limit === null) return;
      findings.push({ setting, metric, target: value, baseline: base, limit, source, regressed: worse(value, limit) });
    };
    const higher = (v: number, l: number) => v > l, lower = (v: number, l: number) => v < l;
    // An unknown setting mixes models and efforts; it is summarised but not compared with itself.
    if (before && setting !== "unknown") {
      for (const m of ["tokensPerVerifiedResult", "uncachedPerVerifiedResult", "outputPerVerifiedResult"] as const) {
        const b = before[m];
        push(m, now[m], b, b === null ? null : Math.round(b * (1 + tol.tokens)), higher, "rolling");
      }
      const p = before.firstBatchPassRate;
      push("firstBatchPassRate", now.firstBatchPassRate, p, p === null ? null : Math.round(1000 * Math.max(0, p - tol.passRate)) / 1000, lower, "rolling");
      const mr = before.modalRunsPerPool;
      push("modalRunsPerPool", now.modalRunsPerPool, mr, mr === null ? null : mr + tol.modalRuns, higher, "rolling");
      const f = before.failedCommandRate;
      push("failedCommandRate", now.failedCommandRate, f, f === null ? null : Math.round(10000 * (f + tol.failedCommandRate)) / 10000, higher, "rolling");
      const rf = before.sinkShares["read file"];
      push("readFileShare", now.sinkShares["read file"], rf, rf === null ? null : rf + tol.readFileShare, higher, "rolling");
    }
    const lim = { ...opts.thresholds?.["*"], ...opts.thresholds?.[setting] };
    push("tokensPerVerifiedResult", now.tokensPerVerifiedResult, null, lim.maxTokensPerVerifiedResult ?? null, higher, "threshold");
    push("uncachedPerVerifiedResult", now.uncachedPerVerifiedResult, null, lim.maxUncachedPerVerifiedResult ?? null, higher, "threshold");
    push("outputPerVerifiedResult", now.outputPerVerifiedResult, null, lim.maxOutputPerVerifiedResult ?? null, higher, "threshold");
    push("firstBatchPassRate", now.firstBatchPassRate, null, lim.minFirstBatchPassRate ?? null, lower, "threshold");
    push("modalRunsPerPool", now.modalRunsPerPool, null, lim.maxModalRunsPerPool ?? null, higher, "threshold");
    push("failedCommandRate", now.failedCommandRate, null, lim.maxFailedCommandRate ?? null, higher, "threshold");
    push("readFileShare", now.sinkShares["read file"], null, lim.maxReadFileShare ?? null, higher, "threshold");
  }
  return { wave, findings, baselines, regressions: findings.filter(f => f.regressed) };
}

export function efficiencyReport(events: LedgerEvent[], opts: Parameters<typeof check>[1] = {}) {
  const rows = poolMetrics(events);
  const group = (key: (r: PoolMetrics) => string) => {
    const keys = [...new Set(rows.map(key))];
    return Object.fromEntries(keys.map(k => [k, summarize(rows.filter(r => key(r) === k))]));
  };
  const waves = [...new Set(rows.map(r => r.wave))].sort((a, b) => waveIndex(a) - waveIndex(b));
  return { pools: rows.length, overall: summarize(rows), byWave: Object.fromEntries(waves.map(w => [w, summarize(rows.filter(r => r.wave === w))])),
    bySetting: group(r => r.setting), byWaveSetting: group(r => `${r.wave} ${r.setting}`), check: check(rows, opts), rows };
}

// ---------- cli ----------

const k = (x: number | null) => x === null ? "-" : x >= 10000 ? `${Math.round(x / 1000)}k` : String(Math.round(x));
const p = (x: number | null) => x === null ? "-" : `${Math.round(x * 1000) / 10}%`;
const s = (x: number | null) => x === null ? "-" : `${Math.round(x * 10) / 10}`;

function line(label: string, v: Summary) {
  return `  ${label.padEnd(34)} ${String(v.pools).padStart(4)} ${k(v.tokensPerVerifiedResult).padStart(7)} ${k(v.uncachedPerVerifiedResult).padStart(7)}`
    + ` ${k(v.outputPerVerifiedResult).padStart(6)} ${`${p(v.firstBatchPassRate)}/${v.firstBatchAssessed}`.padStart(10)} ${s(v.modalRunsPerPool).padStart(6)}`
    + ` ${p(v.failedCommandRate).padStart(7)} ${SINKS.map(x => s(v.sinkShares[x]).padStart(6)).join(" ")}`;
}

async function main() {
  const { values } = parseArgs({ options: {
    json: { type: "boolean" }, check: { type: "boolean" }, wave: { type: "string" }, window: { type: "string" },
    waves: { type: "string" }, thresholds: { type: "string" }, ledger: { type: "string" },
  } });
  const thresholds = values.thresholds ? JSON.parse(readFileSync(values.thresholds, "utf8")) as Thresholds : undefined;
  const out = efficiencyReport(readLedger(values.ledger), { wave: values.wave, window: values.window ? Number(values.window) : undefined, thresholds });
  recordEval(out);
  if (values.json) console.log(JSON.stringify(out, null, 2));
  else {
    const head = `  ${"".padEnd(34)} pool tok/res unc/res out/res first-pass  modal  failed ${SINKS.map(x => x.split(" ")[0].padStart(6)).join(" ")}`;
    console.log("OnCo ingestion efficiency — medians per pool; first-pass = first gate batch passed; sinks = % of context residency");
    console.log(head);
    console.log(line("all pools", out.overall));
    console.log("By setting");
    for (const [key, v] of Object.entries(out.bySetting).sort()) console.log(line(key, v));
    const recent = Object.keys(out.byWave).slice(-Number(values.waves ?? 8));
    console.log(`By wave (last ${recent.length})`);
    for (const w of recent) for (const [key, v] of Object.entries(out.byWaveSetting).filter(([x]) => x.startsWith(w + " ")).sort()) console.log(line(key, v));
    const c = out.check;
    console.log(`\nCheck: wave ${c.wave} against the previous ${values.window ?? 3} waves of the same setting`);
    for (const [setting, base] of Object.entries(c.baselines)) console.log(`  ${setting}: baseline ${base.length ? base.join(", ") : "none (not compared)"}`);
    for (const f of c.findings) console.log(`  ${f.regressed ? "REGRESSED" : "ok       "} ${f.setting} ${f.metric} ${f.target} vs ${f.source === "rolling" ? `baseline ${f.baseline}, limit` : "threshold"} ${f.limit}`);
    console.log(`${c.regressions.length} regression(s) in ${c.findings.length} comparison(s)`);
  }
  if (values.check && out.check.regressions.length) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; });
}
