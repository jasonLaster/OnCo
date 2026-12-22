/** Recover measured results from completed pushes on main. A successful workflow is
 * not a score. Read the consolidated job log once, never its duplicate step logs.
 * Retain only counts, timestamps and recognised public file names. */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { unzipSync } from "fflate";
import { parseChecks, testOwners, type FileCheck } from "./checks";
import { lineageBuild, lineageVariant } from "./catalog";
import { lineageFooter } from "./logs";
import { bundle, count, digest, metric, root, type Bundle } from "./model";
import { destination } from "./revisions";

type Attempt = { repo: string; id: number; attempt: number; commit: string };
type Evidence = { runs: Bundle[]; checks: FileCheck[] };
const header = /^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d+Z) (.*)$/;
const deadline = /^freshness: (\d+) stale records and (\d+) past calendar events across (\d+) entities; (\d+) critical \(limit (\d+)\)$/;
const origin = (a: Attempt) => [a.repo, a.id, a.attempt, a.commit].join("/");

// The receipt uploader landed before the static exporter was instrumented.
// Only the original exporter (the blob introduced in 8f4ee8dc7) can be
// recovered from an uploader-enabled job without duplicating a real receipt.
function legacyExporter(commit: string) {
  if (!/^[a-f0-9]{40}$/.test(commit)) return false;
  try {
    return execFileSync("git", ["rev-parse", "--verify", commit + ":" + lineageBuild],
      { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim() === "641ca327c119376bd7acd5f7bbba460ba920ce5f";
  } catch { return false; }
}

export function jobResults(a: Attempt, zip: Uint8Array, legacy = legacyExporter): Evidence {
  const checks: FileCheck[] = [], runs: Bundle[] = [];
  const entries = unzipSync(zip, { filter: file => /^\d+_(?:gates|build|check|tests \(\d+\))\.txt$/.test(file.name) && file.originalSize <= 3000000 });
  for (const [path, bytes] of Object.entries(entries)) {
    const name = path.replace(/^\d+_/, "").replace(/\.txt$/, "");
    const log = new TextDecoder().decode(bytes).replace(/\u001b\[[\d;]*m/g, "");
    // Once the workflow has native capture, its receipts supersede the printed output.
    const native = log.includes(".github/actions/eval-receipts") || log.includes("onco-eval-results");
    // The two test modules started sending receipts with the exporter. All
    // other suites already had native delivery during this transition.
    if (native && !(/lineage api: |(?:lineage|slices-36-38-redteam)\.test\.ts \(/.test(log) && legacy(a.commit))) continue;
    const job = { id: origin(a), name, commit: a.commit };
    const workflow = a.repo + " · " + a.id + "/" + a.attempt + " · " + name;
    let checked = false, ordinal = 0, builds = 0;
    for (const line of log.split(/\r?\n/)) {
      const m = header.exec(line);
      if (!m) continue;
      const [, timestamp, text] = m;
      const exportAudit = lineageFooter(text);
      if (exportAudit) {
        const key = digest(["ci", job.id, name, "build-lineage-api", builds++].join("\n"));
        runs.push(bundle({ key, suite: "trace-lineage", source: "github", at: new Date(timestamp).toISOString(),
          status: "complete", commit: a.commit, variant: lineageVariant, reference: workflow },
        exportAudit.score, { workflow, timestamp, ...exportAudit.data }));
      }
      if (/^\s*(?:##\[group\]Run )?npx tsx scripts\/freshness\.ts --check\s*$/.test(text)) checked = true;
      if (text.includes(".test.ts (")) {
        for (const row of parseChecks(text, { ...job, at: new Date(timestamp).toISOString() })) {
          if (native && row.suite !== "trace-lineage") continue;
          checks.push({ ...row, key: digest(row.key + "\n" + timestamp), source: "github",
            jobTime: undefined, trace: undefined, workflow });
        }
      }
      if (native) continue;
      const result = deadline.exec(text);
      if (!result) continue;
      const [stale, past, total, critical, limit] = result.slice(1).map(Number);
      if (stale > total || critical > stale + past || ![stale, past, total, critical, limit].every(Number.isSafeInteger)) continue;
      const at = new Date(timestamp).toISOString();
      const key = digest(["ci", job.id, name, "freshness", ordinal++].join("\n"));
      runs.push(bundle({ key, suite: "freshness", source: "github", at, status: "complete",
        commit: a.commit, mode: checked ? "check" : undefined, variant: "CI " + name, reference: workflow },
      { metrics: [count("Overdue critical", critical, limit), metric("Entities", total),
        count("Overdue records", stale), count("Past events", past)], gate: checked ? critical <= limit : undefined, cases: [] },
      { workflow, timestamp, total, stale, past, critical, limit, checked }));
      checked = false;
    }
  }
  return { runs, checks };
}

function api(endpoint: string) {
  return execFileSync("gh", ["api", endpoint], { stdio: ["ignore", "pipe", "pipe"], maxBuffer: 12000000, timeout: 60000 });
}

type Workflow = {
  id: number; status: string; event: string; head_branch: string; head_sha: string; run_attempt: number; created_at: string;
};
export function* ciHistory(repo: string, since: string, checks: FileCheck[], cache?: string): Generator<Bundle> {
  if (!/^[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+$/.test(repo)) throw Error("Supply a public GitHub owner/repository");
  const base = "repos/" + repo + "/actions";
  const dir = cache && destination(cache);
  const format = digest(JSON.stringify(["lineage-v2", [...testOwners]]));
  const totals = { attempts: 0, fetched: 0, cached: 0, expired: 0, unavailable: 0, measurements: 0, tests: 0 };
  const visited = new Set<number>();
  for (let page = 1; ; page++) {
    const response = JSON.parse(api(base + "/workflows/ci.yml/runs?event=push&branch=main&per_page=100&page=" + page).toString("utf8"));
    const rows: Workflow[] = response.workflow_runs;
    for (const row of rows) {
      if (row.status !== "completed" || row.event !== "push" || row.head_branch !== "main" || visited.has(row.id) ||
        !Number.isSafeInteger(row.id) || !Number.isSafeInteger(row.run_attempt) || !/^[a-f0-9]{40}$/.test(row.head_sha) ||
        new Date(row.created_at).toISOString() < since) continue;
      visited.add(row.id);
      for (let attempt = 1; attempt <= row.run_attempt; attempt++) {
        const a = { repo, id: row.id, attempt, commit: row.head_sha };
        // The first cache retained freshness and file checks only. Re-read the
        // source logs when adding a measurement instead of trusting partial data.
        const path = dir && join(dir, digest(format + "\n" + origin(a)) + ".json");
        let evidence: Evidence;
        if (totals.attempts && totals.attempts % 50 === 0) console.log("CI progress", JSON.stringify(totals));
        totals.attempts++;
        if (path && existsSync(path)) {
          const cached = JSON.parse(readFileSync(path, "utf8"));
          if (cached.origin !== origin(a) || cached.hash !== digest(JSON.stringify(cached.results))) throw Error("Damaged CI cache");
          evidence = cached.results;
          totals.cached++;
        } else {
          const suffix = attempt === row.run_attempt ? "" : "/attempts/" + attempt;
          let zip;
          try { zip = api(base + "/runs/" + row.id + suffix + "/logs"); }
          catch (err) {
            const message = String((err as { stderr?: Buffer }).stderr);
            if (message.includes("HTTP 410")) { totals.expired++; continue; }
            if (message.includes("HTTP 404")) { totals.unavailable++; continue; }
            throw Error("Could not read CI run " + row.id + ". Check gh access and retry with the same cache.");
          }
          evidence = jobResults(a, zip);
          if (path) writeFileSync(path, JSON.stringify({ origin: origin(a), hash: digest(JSON.stringify(evidence)), results: evidence }),
            { mode: 0o600, flag: "wx" });
          totals.fetched++;
        }
        checks.push(...evidence.checks);
        totals.tests += evidence.checks.length;
        totals.measurements += evidence.runs.length;
        yield* evidence.runs;
      }
    }
    if (rows.length < 100 || page * 100 >= response.total_count || rows.every(r => new Date(r.created_at).toISOString() < since)) break;
  }
  console.log("GitHub CI history", totals);
}
