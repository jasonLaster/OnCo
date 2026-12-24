/**
 * Truthful CI timeout reporting & 80% cap warning for the `check` job (Phase 0 / T4).
 *
 * Distinguishes jobs that hit their timeout-minutes cap (`timed out`) from external
 * cancellations, reports elapsed / limit (e.g. `20.5m / 30m (68%)`), and emits
 * GitHub Actions `::warning::` annotations for any job exceeding 80% of its limit.
 * Preserves `check`'s exact failure logic: red whenever any required job
 * (`materialize`, `gates`, `mirror`, `tests`, `build`) is not `success`.
 */
import { appendFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const JOB_TIMEOUT_MINUTES: Record<string, number> = {
  materialize: 15,
  gates: 30,
  mirror: 30,
  "build-eval": 30,
  tests: 30,
  build: 30,
};

export const REQUIRED_JOBS = ["materialize", "gates", "mirror", "tests", "build"] as const;
export const DISPLAY_JOBS = ["materialize", "gates", "mirror", "build-eval", "tests", "build"] as const;

export const TIMEOUT_WARN_RATIO = 0.8;
export const TIMEOUT_HIT_RATIO = 0.95;

export type GitHubApiJob = {
  name: string;
  status: string;
  conclusion: string | null;
  started_at: string | null;
  completed_at: string | null;
};

export type JobTimingSummary = {
  job: string;
  result: string;
  displayStatus: string;
  limitMin: number;
  elapsedMin: number | null;
  pct: number | null;
  timedOut: boolean;
  nearTimeout: boolean;
  note?: string;
};

export function elapsedMinutes(startedAt: string | null, completedAt: string | null): number | null {
  if (!startedAt || !completedAt) return null;
  const start = Date.parse(startedAt);
  const end = Date.parse(completedAt);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return null;
  return Math.round(((end - start) / 60_000) * 10) / 10;
}

export function classifyJobTiming(params: {
  job: string;
  result: string;
  limitMin: number;
  elapsedMin: number | null;
  note?: string;
}): JobTimingSummary {
  const { job, result, limitMin, elapsedMin, note } = params;
  const pct = elapsedMin !== null && limitMin > 0 ? Math.round((elapsedMin / limitMin) * 100) : null;
  const timedOut = result === "cancelled" && elapsedMin !== null && elapsedMin >= limitMin * TIMEOUT_HIT_RATIO;
  const nearTimeout = elapsedMin !== null && elapsedMin >= limitMin * TIMEOUT_WARN_RATIO;
  const displayStatus = timedOut ? "timed out" : result;
  return {
    job,
    result,
    displayStatus,
    limitMin,
    elapsedMin,
    pct,
    timedOut,
    nearTimeout,
    ...(note ? { note } : {}),
  };
}

/**
 * Summarize all CI jobs by combining `needs.<job>.result` with GitHub Actions Jobs API timings.
 * Matrix shards (`tests (1)` .. `tests (16)`) are aggregated to report the slowest shard.
 */
export function summarizeRunJobs(
  results: Record<string, string>,
  apiJobs: readonly GitHubApiJob[],
): JobTimingSummary[] {
  const byExactName = new Map<string, GitHubApiJob>();
  const testShards: GitHubApiJob[] = [];

  for (const j of apiJobs) {
    if (/^tests\s*\(/.test(j.name)) {
      testShards.push(j);
    } else {
      byExactName.set(j.name, j);
    }
  }

  return DISPLAY_JOBS.map((job) => {
    const result = results[job] ?? "unknown";
    const limitMin = JOB_TIMEOUT_MINUTES[job] ?? 30;

    if (job === "tests" && testShards.length > 0) {
      let slowest: { name: string; elapsedMin: number; conclusion: string | null } | null = null;
      let timedOutShard: string | null = null;
      for (const shard of testShards) {
        const mins = elapsedMinutes(shard.started_at, shard.completed_at);
        if (mins === null) continue;
        if (!slowest || mins > slowest.elapsedMin) {
          slowest = { name: shard.name, elapsedMin: mins, conclusion: shard.conclusion };
        }
        if (shard.conclusion === "cancelled" && mins >= limitMin * TIMEOUT_HIT_RATIO) {
          timedOutShard = shard.name;
        }
      }
      const summary = classifyJobTiming({
        job,
        result,
        limitMin,
        elapsedMin: slowest?.elapsedMin ?? null,
        note: slowest ? `slowest: ${slowest.name} (${testShards.length} shards)` : undefined,
      });
      if (timedOutShard && !summary.timedOut) {
        return {
          ...summary,
          timedOut: true,
          displayStatus: result === "cancelled" ? "timed out" : `${result} (${timedOutShard} timed out)`,
        };
      }
      return summary;
    }

    const match = byExactName.get(job);
    const elapsedMin = match ? elapsedMinutes(match.started_at, match.completed_at) : null;
    return classifyJobTiming({ job, result, limitMin, elapsedMin });
  });
}

export function evaluateRequiredJobs(results: Record<string, string>): {
  ok: boolean;
  failedJobs: string[];
} {
  const failedJobs = REQUIRED_JOBS.filter((job) => results[job] !== "success");
  return { ok: failedJobs.length === 0, failedJobs };
}

export function formatTimingUsage(row: JobTimingSummary): string {
  if (row.elapsedMin === null || row.pct === null) return `n/a / ${row.limitMin}m`;
  return `${row.elapsedMin.toFixed(1)}m / ${row.limitMin}m (${row.pct}%)`;
}

export function formatCheckSummaryMarkdown(rows: readonly JobTimingSummary[]): string {
  const lines = [
    "## CI Job Summary & Timeout Budget",
    "",
    "| Job | Status | Elapsed / Limit | Notes |",
    "| --- | --- | ---: | --- |",
  ];
  for (const row of rows) {
    const flag = row.timedOut ? " [TIMED OUT]" : row.nearTimeout ? " [>=80% cap]" : "";
    lines.push(
      `| \`${row.job}\` | ${row.displayStatus}${flag} | ${formatTimingUsage(row)} | ${row.note ?? ""} |`,
    );
  }
  lines.push("");
  return lines.join("\n");
}

export function collectAnnotations(rows: readonly JobTimingSummary[]): string[] {
  const annotations: string[] = [];
  for (const row of rows) {
    if (row.timedOut) {
      annotations.push(
        `::error title=CI job timed out::Job '${row.job}' hit its timeout limit: ${formatTimingUsage(row)}${row.note ? ` (${row.note})` : ""}`,
      );
    } else if (row.nearTimeout) {
      annotations.push(
        `::warning title=CI job near timeout::Job '${row.job}' used ${formatTimingUsage(row)} (>=80% of timeout-minutes cap)${row.note ? ` (${row.note})` : ""}`,
      );
    }
  }
  return annotations;
}

async function fetchRunJobs(): Promise<GitHubApiJob[]> {
  const repo = process.env.GITHUB_REPOSITORY;
  const runId = process.env.GITHUB_RUN_ID;
  const token = process.env.GITHUB_TOKEN;
  if (!repo || !runId || !token) return [];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    try {
      const res = await fetch(`https://api.github.com/repos/${repo}/actions/runs/${runId}/jobs?per_page=100`, {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${token}`,
          "User-Agent": "onco-ci-check-summary",
        },
        signal: controller.signal,
      });
      if (!res.ok) return [];
      const data = (await res.json()) as { jobs?: GitHubApiJob[] };
      return Array.isArray(data.jobs) ? data.jobs : [];
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return [];
  }
}

async function main(): Promise<void> {
  const results: Record<string, string> = {
    materialize: process.env.MATERIALIZE_RESULT ?? "unknown",
    gates: process.env.GATES_RESULT ?? "unknown",
    mirror: process.env.MIRROR_RESULT ?? "unknown",
    "build-eval": process.env.BUILD_EVAL_RESULT ?? "unknown",
    tests: process.env.TESTS_RESULT ?? "unknown",
    build: process.env.BUILD_RESULT ?? "unknown",
  };

  const apiJobs = await fetchRunJobs();
  const rows = summarizeRunJobs(results, apiJobs);

  for (const annotation of collectAnnotations(rows)) {
    console.log(annotation);
  }

  const summaryLine = rows
    .map((r) => `${r.job}: ${r.displayStatus} (${formatTimingUsage(r)})`)
    .join("; ");
  console.log(summaryLine);

  const stepSummary = process.env.GITHUB_STEP_SUMMARY;
  if (stepSummary) {
    try {
      appendFileSync(stepSummary, `${formatCheckSummaryMarkdown(rows)}\n`, "utf8");
    } catch {
      // Never block check logic on step summary I/O.
    }
  }

  const { ok } = evaluateRequiredJobs(results);
  if (!ok) {
    process.exitCode = 1;
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  void main();
}
