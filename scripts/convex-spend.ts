/**
 * Who downloads hosted Convex data, per source and Pacific day, and whether database I/O is on course to
 * cross the spending limit (the figure on /ops, scripts read it from there).
 *
 *   npx tsx scripts/convex-spend.ts                 the last 3 days of downloads
 *   npx tsx scripts/convex-spend.ts --check         exit 1 when on course to cross the limit, or unknown
 *   options: --days N  --no-ci  --json
 *
 * Sources, all read without touching Convex:
 *   - CI: GitHub job steps of jasonLaster/OnCo. A cached step counts only if it printed the "Convex download" notice.
 *   - Modal: materialize output in ~/.onco-modal/traces job logs.
 *   - This machine: ~/.onco-modal/convex-downloads.jsonl (materialize downloads and publish readbacks).
 * GB is the payload named by the lock. It is NOT what Convex bills: database I/O counts reads that miss the query
 * cache, and writes, so payload shows who to look at and carries no dollar figure.
 */
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { parseArgs, promisify } from "node:util";

/** Edition 59 plus its site dataset, for CI steps, which log no size. */
export const FULL_BYTES = 450_000_000;
const REPO = "jasonLaster/OnCo";

export type Source = "ci" | "modal" | "local" | "publish" | "explorer-sync";
export type Download = { at: string; source: Source; bytes: number };
export type Day = { day: string; bySource: Record<string, { downloads: number; gb: number }>; gb: number };

export const ptDay = (at: string | number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(at));

/** The `{ "dir", "lock" }` blocks materialize prints. One without `"cached": true` was downloaded. */
export function downloadedBytes(log: string): number[] {
  const found: number[] = [];
  for (const block of log.split(/^(?=\{\n  "dir": )/m).slice(1)) {
    const end = block.indexOf("\n}");
    if (end < 0) continue;
    try {
      const value = JSON.parse(block.slice(0, end + 2)) as { cached?: boolean; lock?: { bytes?: number } };
      if (value.cached !== true && value.lock?.bytes) found.push(value.lock.bytes);
    } catch {
      // Interleaved output; not a result block.
    }
  }
  return found;
}

export function summarize(downloads: Download[], days: string[]): Day[] {
  return days.map((day) => {
    const bySource: Day["bySource"] = {};
    let bytes = 0;
    for (const d of downloads) {
      if (ptDay(d.at) !== day) continue;
      const row = (bySource[d.source] ??= { downloads: 0, gb: 0 });
      row.downloads += 1;
      row.gb += d.bytes / 1e9;
      bytes += d.bytes;
    }
    return { day, bySource, gb: bytes / 1e9 };
  });
}

/** The /ops figure. One small cached query. */
async function spend() {
  const url = process.env.ONCO_CONVEX_URL ?? "https://expert-gazelle-103.convex.cloud";
  const res = await fetch(`${url}/api/query`, {
    method: "POST", headers: { "content-type": "application/json", "user-agent": "OnCo-Internal-Check/1.0 (convex-spend)" },
    body: JSON.stringify({ path: "opsConvex:dashboard", args: {}, format: "json" }), signal: AbortSignal.timeout(20_000),
  });
  const reply = (await res.json()) as { status: string; value?: Spend };
  if (reply.status !== "success" || !reply.value) throw new Error("opsConvex:dashboard failed");
  return reply.value;
}

type Spend = {
  usedGb: number | null; usedUsd: number | null; gbPerHour: number | null; safeGbPerHour: number | null;
  hoursLeft: number | null; limitUsd: number; overPace: boolean; stale: boolean;
};

export function verdict(s: Spend) {
  if (s.usedGb === null || s.gbPerHour === null) return "No figure: record a dashboard reading (ops convex-reading GB) and let the collector sample the log.";
  if (s.stale) return "The figures are stale: run ops sync-convex.";
  if (s.overPace) return `On course to cross the $${s.limitUsd} limit: ${s.gbPerHour.toFixed(2)} GB/h against ${s.safeGbPerHour?.toFixed(2)} GB/h that lasts the period.`;
  return null;
}

export function modal(since: number): Download[] {
  const root = join(homedir(), ".onco-modal", "traces");
  if (!existsSync(root)) return [];
  const out: Download[] = [];
  for (const run of readdirSync(root)) {
    const jobs = join(root, run, "jobs");
    if (!existsSync(jobs) || statSync(jobs).mtimeMs < since) continue;
    let meta: { where?: string; started?: string };
    try { meta = JSON.parse(readFileSync(join(root, run, "meta.json"), "utf8")); } catch { continue; }
    if (meta.where !== "modal" || !meta.started) continue;
    for (const file of readdirSync(jobs))
      for (const bytes of downloadedBytes(readFileSync(join(jobs, file), "utf8"))) out.push({ at: meta.started, source: "modal", bytes });
  }
  return out;
}

export function local(): Download[] {
  const file = process.env.ONCO_DOWNLOAD_LOG ?? join(homedir(), ".onco-modal", "convex-downloads.jsonl");
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8").split("\n").flatMap((line) => {
    try {
      const e = JSON.parse(line) as { at: string; bytes: number; dataset?: string };
      const source: Source = e.dataset === "readback" ? "publish" : e.dataset === "explorer-sync" ? "explorer-sync" : "local";
      return [{ at: e.at, source, bytes: e.bytes }];
    } catch { return []; }
  });
}

const run = promisify(execFile);
async function gh(path: string, jq: string, attempt = 1): Promise<string[]> {
  try {
    return (await run("gh", ["api", path, "--paginate", "--jq", jq], { maxBuffer: 64 * 1024 * 1024 })).stdout.split("\n").filter(Boolean);
  } catch (error) {
    // Thousands of calls; one dropped connection must not lose the report.
    if (attempt >= 4) throw error;
    await new Promise((done) => setTimeout(done, attempt * 3000));
    return gh(path, jq, attempt + 1);
  }
}

export async function ci(days: string[], cache = join(homedir(), ".onco-modal", "convex-ci.json")): Promise<Download[]> {
  // GitHub filters by UTC date, so ask for one day more on each side of the Pacific days.
  const from = new Date(Date.parse(days[0]) - 86_400_000).toISOString().slice(0, 10);
  const runs = await gh(`repos/${REPO}/actions/runs?created=>=${from}&per_page=100`,
    '.workflow_runs[] | select(.name != "Secret scan" and .name != "Deploy Convex") | [.id, .status] | @tsv');
  let known: Record<string, Download[]> = {};
  try { known = JSON.parse(readFileSync(cache, "utf8")); } catch { /* First run. */ }
  const found: Record<string, Download[]> = {};
  const unfinished: Download[] = [];
  for (let i = 0; i < runs.length; i += 8) {
    await Promise.all(runs.slice(i, i + 8).map(async (row) => {
      const [id, status] = row.split("\t");
      if (known[id]) return void (found[id] = known[id]);
      const out: Download[] = [];
      const steps = await gh(`repos/${REPO}/actions/runs/${id}/jobs?per_page=100`,
        '.jobs[] | .id as $job | .steps[]? | select((.name | test("Materialize Convex|convex:materialize|actions/materialize")) and .conclusion != "skipped" and .started_at != null and .completed_at != null) | [$job, .name, .started_at, .completed_at] | @tsv');
      const checked = new Set<string>();
      for (const line of steps) {
        const [job, name, start, end] = line.split("\t");
        // A refused or instantly failing call transfers nothing.
        if (Date.parse(end) - Date.parse(start) < 20_000 || checked.has(job)) continue;
        checked.add(job);
        const notices = await gh(`repos/${REPO}/check-runs/${job}/annotations`, '.[] | select(.title == "Convex download") | .message');
        if (notices.length) {
          // "<dataset> <bytes>"; the first cached version logged "<dataset> <sha>", a full download.
          for (const n of notices) {
            const [dataset, size] = n.split(" ");
            const bytes = /^\d+$/.test(size) ? Number(size) : dataset === "site" ? 117_000_000 : FULL_BYTES - 117_000_000;
            out.push({ at: start, source: "ci", bytes });
          }
        } else if (!name.includes("actions/materialize") && !(await usesCache(job))) {
          out.push({ at: start, source: "ci", bytes: FULL_BYTES });
        }
      }
      if (status === "completed") found[id] = out;
      else unfinished.push(...out);
    }));
  }
  mkdirSync(dirname(cache), { recursive: true });
  writeFileSync(cache, JSON.stringify(found));
  return [...Object.values(found).flat(), ...unfinished];
}

/** A job that restored through the shared action has its cache step's post entry; an older job does not. */
const usesCache = async (job: string) =>
  (await gh(`repos/${REPO}/actions/jobs/${job}`, '.steps[].name')).some((name) => name.includes("actions/materialize"));

async function main() {
  const { values } = parseArgs({ options: {
    days: { type: "string", default: "3" }, check: { type: "boolean" }, "no-ci": { type: "boolean" }, json: { type: "boolean" },
  } });
  const count = Math.max(1, Number(values.days));
  const days = Array.from({ length: count }, (_, i) => ptDay(Date.now() - (count - 1 - i) * 86_400_000));
  const downloads = [...local(), ...modal(Date.now() - (count + 1) * 86_400_000), ...(values["no-ci"] ? [] : await ci(days))];
  const rows = summarize(downloads, days);
  const current = await spend();
  if (values.json) console.log(JSON.stringify({ spend: current, days: rows }, null, 2));
  else {
    console.log("Payload downloaded by Pacific day (not billed I/O)");
    for (const r of rows) {
      const parts = Object.entries(r.bySource).map(([s, v]) => `${s} ${v.downloads} downloads ${v.gb.toFixed(1)} GB`).join("; ");
      console.log(`${r.day}  ${r.gb.toFixed(1)} GB  ${parts || "nothing recorded"}`);
    }
    if (current.usedGb !== null) {
      console.log(`Database I/O this billing period, estimated: ${current.usedGb.toFixed(0)} GB, $${current.usedUsd?.toFixed(0)} on demand of $${current.limitUsd}.`);
    }
  }
  const problem = verdict(current);
  if (values.check && problem) {
    console.error("ALERT: " + problem);
    process.exit(1);
  }
}

if (process.argv[1]?.endsWith("convex-spend.ts")) void main();
