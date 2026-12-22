/**
 * Collect hosted Convex read spend for /ops: daily bytes per source from this machine's logs and GitHub,
 * and function names and measured bytes from `convex insights` and `convex logs`. Reads no Convex data.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { ci, local, modal, ptDay, type Download } from "../../../scripts/convex-spend";
import { MIRROR_DIR } from "./client";

const DEPLOYMENT = process.env.ONCO_CONVEX_PRODUCTION ?? "expert-gazelle-103";
const INTERVAL_MS = 3600_000;
/** When the download fixes reached fork/main (54d571ebe): the pace before it includes the incident. */
export const FIXED_AT = "2026-12-22T17:57:36.000Z";

/** Bytes read over the last day, or since the fix if that is later. */
export function recentPace(downloads: Download[], now: number) {
  const from = Math.max(Date.parse(FIXED_AT), now - 86_400_000);
  const bytes = downloads.reduce((n, d) => (Date.parse(d.at) > from && Date.parse(d.at) <= now ? n + d.bytes : n), 0);
  return { from: new Date(from).toISOString(), bytes };
}
const name = (id: string) => id.replace(/\.js:/, ":");
const functionName = /^[A-Za-z0-9_/]{1,64}:[A-Za-z0-9_]{1,64}$/;
const time = (seconds: number) => new Date(seconds * 1000).toISOString();

export function dailyRows(downloads: Download[], days: string[]) {
  const rows = new Map<string, { day: string; source: Download["source"]; downloads: number; bytes: number }>();
  for (const d of downloads) {
    const day = ptDay(d.at);
    if (!days.includes(day)) continue;
    const row = rows.get(day + d.source) ?? { day, source: d.source, downloads: 0, bytes: 0 };
    row.downloads += 1;
    row.bytes += d.bytes;
    rows.set(day + d.source, row);
  }
  return [...rows.values()];
}

type Completion = { kind?: string; identifier?: string; timestamp?: number; cachedResult?: boolean; returnBytes?: number | string; usageStats?: { databaseIoReadBytes?: number } };

/** Measured database I/O by function over the recent executions `convex logs` still holds. */
export function sampleLogs(jsonl: string) {
  const functions = new Map<string, { name: string; calls: number; cached: number; ioBytes: number; returnBytes: number }>();
  const times: number[] = [];
  for (const line of jsonl.split("\n")) {
    if (!line.startsWith("{")) continue;
    let e: Completion;
    try { e = JSON.parse(line) as Completion; } catch { continue; }
    if (e.kind !== "Completion" || !e.identifier || !functionName.test(name(e.identifier)) || !e.timestamp) continue;
    times.push(e.timestamp);
    const row = functions.get(name(e.identifier)) ?? { name: name(e.identifier), calls: 0, cached: 0, ioBytes: 0, returnBytes: 0 };
    row.calls += 1;
    row.cached += e.cachedResult ? 1 : 0;
    row.ioBytes += e.usageStats?.databaseIoReadBytes ?? 0;
    row.returnBytes += Number(e.returnBytes ?? 0);
    functions.set(row.name, row);
  }
  return {
    window: times.length ? { from: time(Math.min(...times)), to: time(Math.max(...times)), executions: times.length } : null,
    functions: [...functions.values()].filter((f) => f.ioBytes > 0).sort((a, b) => b.ioBytes - a.ioBytes).slice(0, 10),
  };
}

export function parseInsights(json: string) {
  const start = json.indexOf("{");
  if (start < 0) return [];
  const { insights = [] } = JSON.parse(json.slice(start)) as { insights?: { kind: string; functionId: string; count?: number; occCalls?: number }[] };
  return insights
    .map((i) => ({ name: name(i.functionId), kind: i.kind, count: i.count ?? i.occCalls ?? 0 }))
    .filter((i) => functionName.test(i.name))
    .sort((a, b) => b.count - a.count)
    .slice(0, 24);
}

function convexCli(args: string[], timeout: number) {
  const run = spawnSync(join(MIRROR_DIR, "node_modules/.bin/convex"), [...args, "--deployment", DEPLOYMENT],
    { cwd: MIRROR_DIR, encoding: "utf8", timeout, maxBuffer: 32 << 20 });
  return run.stdout ?? "";
}

/** launchd starts us with a bare PATH; `gh` and `node` live outside it. */
function ensurePath() {
  const extra = ["/opt/homebrew/bin", "/usr/local/bin", dirname(process.execPath)];
  process.env.PATH = [...(process.env.PATH ?? "").split(delimiter), ...extra].join(delimiter);
}

export async function collectConvex(count = 2, now = Date.now()) {
  ensurePath();
  const days = Array.from({ length: count }, (_, i) => ptDay(now - (count - 1 - i) * 86_400_000));
  let fromCi: Download[] = [];
  let ciRead = true;
  try { fromCi = await ci(days); } catch { ciRead = false; }
  const downloads = [...local(), ...modal(now - (count + 1) * 86_400_000), ...fromCi];
  // `logs` follows the deployment after printing its history, so the timeout is how it ends.
  const sample = sampleLogs(convexCli(["logs", "--history", "1000", "--jsonl", "--success"], 20_000));
  let insights: ReturnType<typeof parseInsights> = [];
  try { insights = parseInsights(convexCli(["insights", "--json"], 30_000)); } catch { /* Not logged in as a user. */ }
  return { days: dailyRows(downloads, days), snapshot: { collectedAt: new Date(now).toISOString(), ci: ciRead, recent: recentPace(downloads, now), ...sample, insights } };
}

/** At most one automatic collection an hour: `sync-modal --auto` runs after every gate run. */
export function due(marker = join(process.env.ONCO_OPS_HOME || join(homedir(), ".onco-modal/ops"), "convex-usage.stamp"), now = Date.now()) {
  if (existsSync(marker) && now - statSync(marker).mtimeMs < INTERVAL_MS) return false;
  mkdirSync(dirname(marker), { recursive: true });
  writeFileSync(marker, "");
  return true;
}
