/**
 * npx tsx scripts/reasoning/wave-review.ts [--last 4 | --wave 2026-12-w56] [--json]
 * Local, read-only. Spend is estimated, counted once per branch, including retries.
 * Only feedback candidates are emitted. Review differences on matched work before changing settings.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { readLedger, report, revisions, type LedgerEvent } from "./ingestion-ledger";

type Job = { job: string; exit: number; est_usd?: number; wall_s?: number };
type Trace = { branch: string; est_usd: number; jobs?: Job[] };
const valid = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x) && x >= 0;

export function readTraces(root = join(homedir(), ".onco-modal", "traces")) {
  const traces: Trace[] = [];
  for (const dir of existsSync(root) ? readdirSync(root).sort() : []) {
    try {
      const t = JSON.parse(readFileSync(join(root, dir, "summary.json"), "utf8"));
      if (t.where === "modal" && !t.refused && typeof t.branch === "string" && valid(t.est_usd))
        traces.push({ branch: t.branch, est_usd: t.est_usd, jobs: Array.isArray(t.jobs) ? t.jobs : [] });
    } catch { /* Unfinished, missing or unreadable summaries leave the branch unpriced. */ }
  }
  return traces;
}

type Pool = ReturnType<typeof report>["rows"][number] & {
  traces: Trace[]; usd: number | null; sinks?: Record<string, number>;
};
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const round = (n: number, digits = 1) => Number(n.toFixed(digits));
function median(values: (number | null)[]) {
  const a = values.filter(valid).sort((a, b) => a - b);
  return a.length ? (a[Math.floor(a.length / 2)] + a[Math.floor((a.length - 1) / 2)]) / 2 : null;
}
function groups<T>(items: T[], key: (item: T) => string) {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(item);
  }
  return map;
}

function metrics(rows: Pool[]) {
  const assessed = rows.filter(r => r.firstBatchPassed !== null).length;
  const passed = rows.filter(r => r.firstBatchPassed).length;
  const verified = rows.filter(r => r.verifiedResults !== null);
  const verifiedResults = sum(verified.map(r => r.verifiedResults!));
  const priced = rows.filter(r => r.usd !== null);
  // Ratios of totals charge even a zero-yield pool. Do not mix a partial cost with full yield.
  const perVerified = (field: "uncachedInput" | "inputTokens" | "outputTokens" | "usd", digits = 0) =>
    verifiedResults && verified.length === rows.length && rows.every(r => r[field] !== null)
      ? round(sum(rows.map(r => r[field]!)) / verifiedResults, digits) : null;
  const cached = rows.map(r => (r.inputTokens ?? 0) - (r.uncachedInput ?? 0));
  return {
    pools: rows.length, results: sum(rows.map(r => r.resultsAdded + r.resultsChanged)),
    verifiedResults: verified.length ? verifiedResults : null, verifiedPools: verified.length,
    verifiedPerPool: verified.length && verified.length === rows.length ? round(verifiedResults / rows.length, 2) : null,
    passed, assessed, firstBatchPct: assessed ? round(100 * passed / assessed) : null,
    medianRequests: median(rows.map(r => r.requests)), medianWallMinutes: median(rows.map(r => r.minutes)),
    wallMinutes: rows.every(r => valid(r.minutes)) ? round(sum(rows.map(r => r.minutes!)), 2) : null,
    uncachedPerVerified: perVerified("uncachedInput"), outputPerVerified: perVerified("outputTokens"),
    cachedPerVerified: perVerified("inputTokens") === null ? null : round(sum(cached) / verifiedResults, 0),
    modalBatches: sum(rows.map(r => r.modalRuns)), pricedPools: priced.length, estimatedUsd: priced.length ? round(sum(priced.map(r => r.usd!)), 6) : null,
    modalUsdPerVerified: perVerified("usd", 7),
  };
}

function sinkMeans(rows: Pool[]) {
  // The ledger omits categories below 1%. Treat omissions as zero only within recorded profiles.
  const observed = rows.filter(r => r.sinks && Object.keys(r.sinks).length);
  const names = new Set(observed.flatMap(r => Object.keys(r.sinks!)));
  const means = Object.fromEntries([...names].map(k => [k, round(sum(observed.map(r => r.sinks![k] ?? 0)) / observed.length)]));
  return { observed: observed.length, means };
}

function jobs(rows: Pool[]) {
  const all = rows.flatMap(r => r.traces.flatMap(t => t.jobs ?? [])).filter(j => valid(j.est_usd));
  const categories = groups(all, j => {
    if (/^(tests?|vitest.*)$/.test(j.job)) return "vitest";
    if (/^(val|vt|validate|typecheck)$/.test(j.job)) return "validation";
    if (/^audit\d*$/.test(j.job)) return "audit";
    return /^(spans|lineage|lint|fresh)$/.test(j.job) ? j.job : "other";
  });
  const total = sum(all.map(j => j.est_usd!));
  return [...categories].map(([job, group]) => {
    const usd = sum(group.map(j => j.est_usd!));
    return { job, jobs: group.length, failed: group.filter(j => j.exit !== 0).length,
      estimatedUsd: round(usd, 6), sharePct: total ? round(100 * usd / total) : null,
      usdPerPricedPool: round(usd / rows.filter(r => r.usd !== null).length, 6),
      wallSeconds: group.every(j => valid(j.wall_s)) ? round(sum(group.map(j => j.wall_s!))) : null };
  }).sort((a, b) => b.estimatedUsd - a.estimatedUsd);
}

function reviewWave(wave: string, rows: Pool[], previous: Pool[]) {
  const stats = metrics(rows), before = metrics(previous);
  const now = sinkMeans(rows), prior = sinkMeans(previous);
  const sinks = [...new Set([...Object.keys(now.means), ...Object.keys(prior.means)])].map(sink => {
    const pct = now.observed ? now.means[sink] ?? 0 : null;
    const deltaPp = pct === null || !prior.observed ? null : round(pct - (prior.means[sink] ?? 0));
    return { sink, pct, deltaPp, poolsAbove25: rows.filter(r => (r.sinks?.[sink] ?? 0) > 25).map(r => r.pool) };
  }).sort((a, b) => (b.pct ?? 0) - (a.pct ?? 0));
  const feedback = [];
  for (const s of sinks) if (s.poolsAbove25.length) {
    const suggestion = s.sink.startsWith("digest") ? "Use --grid for table reads and select individual sections." :
      s.sink === "pool kit" ? "Check repeated kit loads and reuse the first output." :
      "Inspect repeated outputs and narrow the largest reads.";
    feedback.push({ kind: "sink", wave, ...s, suggestion });
  }
  if (stats.firstBatchPct !== null && before.firstBatchPct !== null && stats.firstBatchPct < before.firstBatchPct)
    feedback.push({ kind: "pass-drop", wave, deltaPp: round(stats.firstBatchPct - before.firstBatchPct),
      pools: rows.filter(r => r.firstBatchPassed === false).map(r => r.pool),
      suggestion: "Compare failed jobs with the shared baseline before retrying." });
  for (const r of rows) if (r.modalRuns > 1)
    feedback.push({ kind: "repeat-batch", wave, pool: r.pool, batches: r.modalRuns,
      suggestion: "Check whether passing jobs were repeated without input changes." });
  return { wave, ...stats, previousWave: previous[0]?.wave ?? null, sinkPools: now.observed, sinks, feedback,
    bySetting: settings(rows), jobs: jobs(rows) };
}

function settings(rows: Pool[]) {
  return [...groups(rows, r => r.setting)].map(([setting, group]) => ({ setting, ...metrics(group) }));
}

function effortDeltas(all: ReturnType<typeof settings>) {
  const feedback = [];
  for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) {
    if (![a, b].every(x => /^[^+/]+\/[^+/]+$/.test(x.setting)) || a.setting.split("/")[0] !== b.setting.split("/")[0]) continue;
    const difference = (x: number | null, y: number | null) => x === null || y === null ? null : round(y - x, 7);
    const deltas = { verifiedPerPool: difference(a.verifiedPerPool, b.verifiedPerPool),
      modalUsdPerVerified: difference(a.modalUsdPerVerified, b.modalUsdPerVerified),
      uncachedPerVerified: difference(a.uncachedPerVerified, b.uncachedPerVerified),
      cachedPerVerified: difference(a.cachedPerVerified, b.cachedPerVerified),
      outputPerVerified: difference(a.outputPerVerified, b.outputPerVerified) };
    if (Object.values(deltas).some(Boolean)) feedback.push({ kind: "effort-delta", from: a.setting, to: b.setting, deltas,
      suggestion: "Compare matched papers and briefs before attributing this difference to effort." });
  }
  return feedback;
}

export function waveReview(events: LedgerEvent[], options: { last?: number; wave?: string } = {}, traces: Trace[] = []) {
  const { last, wave } = options;
  if (last !== undefined && (!Number.isSafeInteger(last) || last < 1 || wave !== undefined))
    throw Error("Choose --last <positive integer> or --wave <id>");
  // Reuse the ledger's replay, usage reconciliation, dropped PMID and coordinator rescue rules.
  const ledger = report(events);
  const runs = groups([...revisions(events).values()].filter(r => !r.kind || r.kind === "pool"), r => r.pool);
  const byBranch = groups(traces, t => t.branch);
  const branches = groups([...runs.values()].flat(), r => r.branch);
  const rows: Pool[] = [];
  const excluded = new Set<string>();
  for (const row of ledger.rows) {
    if (row.kind !== "pool" || row.wave === "-") continue;
    const records = runs.get(row.pool)!;
    if (records.length !== 1 || ledger.rescues.some(r => r.pool === row.pool)) {
      excluded.add(row.pool);
      continue;
    }
    const [run] = records;
    const matches = byBranch.get(run.branch) ?? [];
    const priced = branches.get(run.branch)?.length === 1 && matches.length === run.modalRuns && matches.length > 0;
    rows.push({ ...row, sinks: run.sinks, traces: priced ? matches : [], usd: priced ? sum(matches.map(t => t.est_usd)) : null });
  }
  const history = groups(rows, r => r.wave);
  const ids = [...new Set(events.flatMap(e => e.event === "assign" && history.has(e.wave) ? [e.wave] : []))];
  const chosen = wave !== undefined ? ids.includes(wave) ? [wave] : ids.filter(id => id.endsWith("-w" + wave.replace(/^w/i, "")))
    : ids.slice(-(last ?? 4));
  if (!chosen.length || (wave !== undefined && chosen.length !== 1)) throw Error("No unique recorded wave for this selection");
  const selected = chosen.flatMap(id => history.get(id)!);
  const waves = chosen.map(id => reviewWave(id, history.get(id)!, history.get(ids[ids.indexOf(id) - 1]) ?? []));
  const bySetting = settings(selected);
  const excludedPools = [...excluded].filter(pool => ledger.rows.some(r => r.pool === pool && chosen.includes(r.wave)));
  return { waves, bySetting, ...metrics(selected), jobs: jobs(selected), excludedPools,
    feedback: [...waves.flatMap(w => w.feedback), ...effortDeltas(bySetting)] };
}

export function formatReview(review: ReturnType<typeof waveReview>) {
  const pct = (n: number | null) => n === null ? "—" : n + "%";
  const lines = [`${review.pools} pools · ${review.results} results · ${review.verifiedResults ?? "—"} verified (${review.verifiedPools} pools) · ${review.pricedPools} priced`,
    "model/effort | pools | results/verified | first pass | median requests | uncached/cached/output per verified | est $/verified | wall min (sum)"];
  for (const m of review.bySetting) lines.push([m.setting, m.pools, `${m.results}/${m.verifiedResults ?? "—"}`, pct(m.firstBatchPct),
    m.medianRequests ?? "—", [m.uncachedPerVerified, m.cachedPerVerified, m.outputPerVerified].map(n => n ?? "—").join("/"),
    m.modalUsdPerVerified ?? "—", m.wallMinutes ?? "—"].join(" | "));
  for (const w of review.waves) {
    const top = w.sinks.slice(0, 3).map(s => `${s.sink} ${pct(s.pct)}` +
      (s.deltaPp === null ? "" : ` (${s.deltaPp > 0 ? "+" : ""}${s.deltaPp}pp)`));
    const vitest = w.jobs.find(j => j.job === "vitest");
    const cost = vitest ? ` · Vitest $${vitest.usdPerPricedPool}/priced pool` : "";
    lines.push(`${w.wave} · ${w.verifiedResults ?? "—"}/${w.results} verified · pass ${w.passed}/${w.assessed}${cost} · ${top.join(", ")}`);
  }
  if (review.jobs.length) lines.push("Modal estimates · " + review.jobs.map(j => `${j.job} $${j.estimatedUsd} (${pct(j.sharePct)}, ${j.failed}/${j.jobs} failed)`).join(", "));
  if (review.excludedPools.length) lines.push("Excluded rescued or multi-revision pools " + review.excludedPools.join(", "));
  for (const f of review.feedback) {
    if (f.kind === "sink" || "batches" in f) continue;
    lines.push("! " + ("from" in f ?
      `${f.from} → ${f.to} ${JSON.stringify(f.deltas)}` : `${f.wave} pass ${f.deltaPp}pp`) + " · " + f.suggestion);
  }
  const retries = review.feedback.flatMap(f => "batches" in f ? [`${f.pool} ×${f.batches}`] : []);
  if (retries.length) lines.push("! Multiple batches · pools " + retries.join(", ") + " · check for repeated passing jobs");
  const hot = [...new Set(review.feedback.flatMap(f => "sink" in f ? [f.sink] : []))];
  if (hot.length) lines.push("! Over 25% in at least one pool · " + hot.join(", ") + " · --json for pools and suggestions");
  return lines.join("\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { last: { type: "string" }, wave: { type: "string" }, json: { type: "boolean" } } });
  const review = waveReview(readLedger(), { wave: values.wave, last: values.last === undefined ? undefined : Number(values.last) }, readTraces());
  console.log(values.json ? JSON.stringify(review) : formatReview(review));
}
