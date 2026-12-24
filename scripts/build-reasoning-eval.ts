import { appendFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export type EvalTimingRow = {
  id: string;
  passed: boolean;
  elapsedMs: number;
  heapUsedMb: number;
  at: string;
};

/**
 * Create an `onProgress` callback for `runReasoningEval` that writes one JSONL row per completed check.
 * Telemetry I/O errors are caught so they never abort the reasoning evaluation.
 */
export function createEvalTimingRecorder(timingsPath = "reasoning-eval-timings.jsonl"): {
  rows: EvalTimingRow[];
  onProgress: (id: string, result?: { passed: boolean; elapsedMs: number }) => void;
} {
  const rows: EvalTimingRow[] = [];
  try {
    writeFileSync(timingsPath, "", "utf8");
  } catch {
    // Telemetry must never break build-eval.
  }

  const onProgress = (id: string, result?: { passed: boolean; elapsedMs: number }) => {
    if (!result) return;
    const row: EvalTimingRow = {
      id,
      passed: result.passed,
      elapsedMs: Math.max(0, Math.round(result.elapsedMs)),
      heapUsedMb: Math.round((process.memoryUsage().heapUsed / (1024 * 1024)) * 10) / 10,
      at: new Date().toISOString(),
    };
    rows.push(row);
    try {
      appendFileSync(timingsPath, `${JSON.stringify(row)}\n`, "utf8");
    } catch {
      // Telemetry must never break build-eval.
    }
  };

  return { rows, onProgress };
}

export function topSlowestChecks(rows: readonly EvalTimingRow[], limit = 10): EvalTimingRow[] {
  return [...rows].sort((a, b) => b.elapsedMs - a.elapsedMs).slice(0, limit);
}

export function formatSlowestChecksText(rows: readonly EvalTimingRow[], limit = 10): string {
  const top = topSlowestChecks(rows, limit);
  if (top.length === 0) return "No reasoning evaluation check timings recorded.";
  const lines = [`Top ${top.length} slowest reasoning evaluation checks:`];
  for (const row of top) {
    lines.push(
      `  ${(row.elapsedMs / 1000).toFixed(2)}s  ${row.passed ? "PASS" : "FAIL"}  ${row.id} (heap ${row.heapUsedMb} MB)`,
    );
  }
  return lines.join("\n");
}

export function formatSlowestChecksMarkdown(rows: readonly EvalTimingRow[], limit = 10): string {
  const top = topSlowestChecks(rows, limit);
  if (top.length === 0) return "";
  const lines = [
    `### Top ${top.length} slowest reasoning evaluation checks`,
    "",
    "| Check | Result | Elapsed | Heap (MB) |",
    "| --- | --- | ---: | ---: |",
  ];
  for (const row of top) {
    lines.push(
      `| \`${row.id}\` | ${row.passed ? "pass" : "fail"} | ${(row.elapsedMs / 1000).toFixed(2)}s | ${row.heapUsedMb} |`,
    );
  }
  lines.push("");
  return lines.join("\n");
}

async function main(): Promise<void> {
  const sha = process.env.GITHUB_SHA;
  if (!sha) throw new Error("The CI evaluation needs GITHUB_SHA");

  const [{ runReasoningEval }, { buildEvalSummary, exportEval }] = await Promise.all([
    import("../src/lib/reasoning/eval"),
    import("../src/lib/reasoning/api-export"),
  ]);

  const recorder = createEvalTimingRecorder("reasoning-eval-timings.jsonl");
  const report = runReasoningEval({ onProgress: recorder.onProgress });
  const summary = exportEval(report);
  const serialized = JSON.stringify({ sha, summary });
  if (JSON.stringify(buildEvalSummary(serialized)) !== JSON.stringify(summary))
    throw new Error("The CI round trip changed the reasoning evaluation");
  writeFileSync("reasoning-eval.json", serialized);
  writeFileSync("reasoning-eval-report.json", JSON.stringify({ sha, report }));
  console.log(`Reasoning evaluation: ${summary.passed}/${summary.checks} passed`);
  console.log(formatSlowestChecksText(recorder.rows, 10));

  const stepSummary = process.env.GITHUB_STEP_SUMMARY;
  if (stepSummary) {
    try {
      const md = formatSlowestChecksMarkdown(recorder.rows, 10);
      if (md) appendFileSync(stepSummary, `\n${md}`, "utf8");
    } catch {
      // Telemetry summary must never fail build-eval.
    }
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  void main();
}
