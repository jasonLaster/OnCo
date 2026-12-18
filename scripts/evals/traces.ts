import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, basename } from "node:path";
import { homedir } from "node:os";
import { parseChecks, queuedChecks, type FileCheck } from "./checks";
import { byEntry, byId, fixtureCommands, lineageVariant } from "./catalog";
import { lineageFooter, parseOutput, type Reading } from "./logs";
import { bundle, digest, empty, type Bundle, type Run } from "./model";
import { obj, probeMetrics } from "./score";

export const traceRoot = join(process.env.ONCO_MODAL_HOME ?? join(homedir(), ".onco-modal"), "traces");
const files = (dir: string) => existsSync(dir) ? readdirSync(dir).sort() : [];
export function alive(pid?: number) {
  if (!pid || pid < 1) return false;
  try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === "EPERM"; }
}

type Meta = {
  run_id: string; where: string; head: string; dirty_files?: number; started: string; worktree: string;
  pid?: number; argv?: string[]; jobs: { name: string; cmd?: string }[];
};
type Job = { job: string; exit: number; wall_s?: number };
const iso = (s: string) => new Date(s).toISOString();
function command(meta: Meta, name: string, cmd?: string) {
  if (cmd) return cmd;
  const argv = meta.argv ?? [];
  const value = argv.find((arg, i) => argv[i - 1] === "--cmd" && arg.startsWith(name + "="));
  return value?.slice(name.length + 1) ?? "";
}

function candidates(command: string) {
  const ids: string[] = [];
  if (/\bcd scripts\b/.test(command)) command = command.replace(/(?<![/\w])ask-retrieval-diag\.ts\b/g, "scripts/ask-retrieval-diag.ts");
  for (const m of command.matchAll(/\bscripts\/(?:reasoning\/|convex\/|eval-agent-ablation\/|evals\/)?[\w-]+\.ts\b/g)) {
    const suite = byEntry.get(m[0]);
    if (suite && (suite.id !== "trace-lineage" || command.includes("--audit"))) ids.push(suite.id);
  }
  if (/\bnpm run (?:-s )?bench(?:\s|$)/.test(command)) ids.push("benchmark-run");
  if (/\bnpm run (?:-s )?ask:recall\b/.test(command)) ids.push("ask-recall");
  if (/\bnpm run (?:-s )?bench:ask\b/.test(command)) ids.push("benchmark-ask");
  if (/\bnpm run (?:-s )?freshness:check\b/.test(command)) ids.push("freshness");
  if (/\bnpm run (?:-s )?audit:weight\b/.test(command)) ids.push("page-weight");
  if (/\bnpm run (?:-s )?audit:mobile\b/.test(command)) ids.push("mobile-audit");
  return ids;
}

// Direct commands have their own wall time/exit. The exit of "A && B" describes the chain;
// if A fails, the mention of B in metadata does not constitute an evaluation.
function direct(cmd: string, ids: string[]) {
  if (ids.length !== 1 || /[&;|\n<>]/.test(cmd)) return false;
  const entry = byId.get(ids[0])!.entry;
  return /^(?:npx (?:-y )?tsx |(?:node --import tsx|bun run|tsx) )/.test(cmd.trim()) && cmd.includes(entry) ||
    /^npm run (?:-s )?(?:ask:recall|bench:ask|freshness:check)\b/.test(cmd.trim());
}

function parseJob(dir: string, cmd: string, ids: string[], log: string) {
  const allowed = new Set(ids);
  const results = parseOutput(log, allowed);
  // Redirected JSON is sometimes followed by a printed summary or a tail of the same run.
  // Prefer the complete pulled file. Never count both representations of a single invocation.
  const pulled: Reading[] = [];
  for (const file of files(dir)) {
    if (!/^[\w.-]+\.(?:json|txt)$/.test(file) || !cmd.includes(file)) continue;
    const path = join(dir, file);
    if (!statSync(path).isFile() || statSync(path).size > 12000000) continue;
    pulled.push(...parseOutput(readFileSync(path, "utf8"), allowed));
  }
  if (allowed.has("phase3-parity-surfaces")) {
    const reports = join(dir, "phase3-out");
    for (const file of files(reports)) {
      if (!/^[\w-]+\.json$/.test(file) || !cmd.includes("phase3-out/" + file)) continue;
      pulled.push(...parseOutput(readFileSync(join(reports, file), "utf8"), allowed));
    }
  }
  const readings: Reading[] = [];
  for (const id of allowed) {
    const full = pulled.filter(r => r.id === id);
    const matching = full.length ? full : results.filter(r => r.id === id);
    // A loop may invoke the paper audit repeatedly while naming its script only once.
    // Each terminal paper section includes both its own PMID and measured score.
    const loop = id === "ingestion-audit" && /--paper\b/.test(cmd);
    readings.push(...(loop ? matching : matching.slice(0, ids.filter(k => k === id).length)));
  }
  return readings;
}

// This baseline used an ad hoc replay before the v18 harness existed. Its printed summary,
// commit and individual scores survive. Do not generalise an arbitrary "SUMMARY" into a run.
function replay(meta: Meta, name: string, log: string): Reading | undefined {
  if (!meta.head?.startsWith("7d6e0534c") || name !== "replay29" || !meta.run_id.includes("eval-v18-probe-spec")) return;
  const summary = log.match(/^SUMMARY (\{.*\})$/m)?.[1];
  if (!summary) return;
  const report = obj(JSON.parse(summary));
  const score = empty();
  score.metrics = probeMetrics(report);
  for (const p of log.matchAll(/^SCORE ([A-D]\d\d) (true|false) (true|false) /gm)) {
    score.cases.push({ id: p[1], group: p[1][0], metrics: [], state: p[2] === "false" ? "alarm" : p[3] === "true" ? "pass" : "miss" });
  }
  return { id: "v18", score, variant: "Pre-harness replay" };
}

export function readTrace(dir: string, since = "", checks?: FileCheck[]): Bundle[] {
  if (!existsSync(join(dir, "meta.json"))) return [];
  const meta: Meta = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8"));
  if (meta.where !== "modal" || !meta.started || iso(meta.started) < since || !meta.jobs?.length) return [];
  const end = join(dir, "summary.json");
  if (!existsSync(end) && alive(meta.pid)) return [];
  const summary: { jobs: Job[]; refused?: string } = existsSync(end) ? JSON.parse(readFileSync(end, "utf8")) : { jobs: [] };
  if (summary.refused) return [];
  const commit = /^[a-f0-9]{7,40}$/.test(meta.head) ? meta.head : undefined;
  const dirty = meta.dirty_files === undefined ? undefined : !!meta.dirty_files;
  const out: Bundle[] = [];
  const events = join(dir, "events.jsonl");
  const times = new Map<string, string>();
  if (existsSync(events)) {
    for (const line of readFileSync(events, "utf8").split("\n")) {
      if (!line.includes('"command"')) continue;
      try {
        const row = JSON.parse(line);
        if (row.phase === "command" && row.event === "start") times.set(row.job, iso(row.at));
      } catch { /* A killed runner may leave a trailing partial event. */ }
    }
  }
  for (const job of meta.jobs) {
    const name = job.name;
    if (!/^[\w.-]+$/.test(name) || name === "..") continue;
    const cmd = command(meta, name, job.cmd);
    const pulled = join(dir, "pulled", name);
    const receipts = join(pulled, ".eval-runs");
    const seen = new Set<string>();
    for (const file of files(receipts).filter(f => /^[a-f0-9]{64}\.json$/.test(f))) {
      const { run, rows, blobs }: Bundle = JSON.parse(readFileSync(join(receipts, file), "utf8"));
      if (run.key + ".json" !== file || !byId.has(run.suite)) throw Error("Invalid eval receipt");
      // The first pilot predated the subprocess guard. A checker started by its own
      // Vitest fixtures does not measure the corpus. Keep only the test-file outcome.
      if (fixtureCommands.has(run.suite) && /\bvitest\b/.test(cmd) && !cmd.includes(byId.get(run.suite)!.entry)) continue;
      out.push({ run: { ...run, source: "modal", commit, dirty, status: run.status === "running" ? "interrupted" : run.status }, rows, blobs });
      seen.add(run.suite === "trace-lineage" && run.variant === lineageVariant ? "build-lineage-api" : run.suite);
    }
    const ids = candidates(cmd).filter(id => !seen.has(id));
    const build = !seen.has("build-lineage-api") && /\b(?:build-lineage-api|npm run (?:-s )?(?:build(?::api)?|dev))\b/.test(cmd);
    if (!checks && !ids.length && !build && name !== "replay29") continue;
    const file = join(dir, "jobs", name + ".log");
    const log = existsSync(file) ? readFileSync(file, "utf8") : "";
    if (build && log.includes("lineage api: ")) {
      let ordinal = 0;
      for (const line of log.split(/\r?\n/)) {
        const audit = lineageFooter(line);
        if (!audit) continue;
        // The same job can contain both the static export and a CLI audit.
        // Give them independent identities and never inherit the chain's exit.
        const key = digest([meta.run_id || basename(dir), name, "build-lineage-api", ordinal++].join("\n"));
        out.push(bundle({ key, suite: "trace-lineage", source: "modal", status: "complete", variant: lineageVariant,
          at: times.get(name) ?? iso(meta.started), commit, dirty, reference: "Trace " + digest(meta.run_id || basename(dir)).slice(0, 12) },
        audit.score, audit.data));
      }
    }
    if (checks) {
      const native = new Set<string>();
      for (const { check } of queuedChecks(receipts)) {
        checks.push({ ...check, source: "modal", commit, dirty, trace: digest(meta.run_id || basename(dir)).slice(0, 12) });
        native.add(check.file);
      }
      let json;
      const report = join(dir, "vitest", name + ".json");
      if (existsSync(report)) {
        try { json = JSON.parse(readFileSync(report, "utf8")); }
        catch { /* A timed-out writer may leave a partial report. Fall back to terminal lines. */ }
      }
      checks.push(...parseChecks(log, { id: meta.run_id || basename(dir), name,
        at: times.get(name) ?? iso(meta.started), commit, dirty }, json, native));
    }
    if (!ids.length && name !== "replay29") continue;
    const baseline = replay(meta, name, log);
    const readings = baseline ? [baseline] : parseJob(pulled, cmd, ids, log);
    const result = summary.jobs.find(row => row.job === name);
    const single = (direct(cmd, ids) && readings.length <= 1) || !!baseline;
    const started = times.get(name);
    if (single && !readings.length && started && (result?.exit !== 0 || !result)) {
      readings.push({ id: ids[0], score: empty() });
    }
    const n = new Map<string, number>();
    for (const { id, score, variant, data } of readings) {
      const ordinal = n.get(id) ?? 0;
      n.set(id, ordinal + 1);
      const key = digest([meta.run_id || basename(dir), name, id, ordinal].join("\n"));
      const status = score.metrics.length ? "complete" : result && result.exit !== 99 ? "error" : "interrupted";
      const flags = cmd.split(byId.get(id)!.entry)[ordinal + 1]?.split(/[;&|\n]/)[0] ?? "";
      const scope = id === "phase3-parity-surfaces" ? variant ?? "Selected checks" :
        id === "diff-tools" && /--tool\b/.test(flags) ? "Selected checks" :
        id === "ask-retrieval-diag" && /\bEXCLUDE=/.test(cmd) ? "Index exclusion" : /--(?:only|case)\b/.test(flags) ? "Selected checks" : /--limit\b/.test(flags) ? "Limited sample" :
        /--pmid\b/.test(flags) ? "Selected papers" : variant;
      const mode = ["strict", "check", "strict-all-fields", "verify-gold", "no-supplement"]
        .filter(k => flags.split(/\s+/).includes("--" + k)).join(", ") || undefined;
      const info: Omit<Run, "metrics" | "cases" | "misses"> = {
        key, suite: id, at: started ?? iso(meta.started), source: "modal", status, variant: scope, mode,
        commit, dirty, exit: single ? result?.exit : undefined,
        durationMs: single && result?.wall_s !== undefined ? Math.round(result.wall_s * 1000) : undefined,
        reference: "Trace " + digest(meta.run_id || basename(dir)).slice(0, 12),
      };
      // A summary-only trace has no raw report. Its case rows and metrics are the whole recovery.
      out.push(bundle(info, score, data));
    }
  }
  return out;
}
export function* traces(dir = traceRoot, since = "", checks?: FileCheck[]) {
  for (const name of files(dir)) {
    if (!/^\d{8}-\d{6}-/.test(name)) continue;
    if (since && name.slice(0, 8) < new Date(Date.parse(since) - 86400000).toISOString().slice(0, 10).replaceAll("-", "")) continue;
    yield* readTrace(join(dir, name), since, checks);
  }
}
