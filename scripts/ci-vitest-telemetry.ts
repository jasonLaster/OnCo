/**
 * Lightweight CI-only Vitest telemetry reporter (Phase 0 / T2).
 *
 * Registered in vitest.config.ts ONLY when ONCO_CI_TELEMETRY_FILE is set.
 * Writes one JSONL row per completed test file (all test files, not just eval-owned ones)
 * without touching scripts/evals/reporter.ts or Convex eval receipts.
 * Never throws or alters Vitest exit codes.
 */
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import type { Reporter, TestModule } from "vitest/node";

export type VitestFileTelemetryRow = {
  file: string;
  status: "passed" | "failed" | "skipped";
  tests: number;
  failed: number;
  skipped: number;
  durationMs: number;
  importMs: number;
  testMs: number;
  environmentLoadMs: number;
  heapUsedMb: number;
  workerId: number;
  shard?: string;
  at: string;
};

function clampMs(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return 0;
  return Math.round(value);
}

/** Extract a single JSONL telemetry row from a completed Vitest 5 TestModule. */
export function buildTelemetryRow(
  mod: TestModule,
  options?: { shard?: string; at?: string; heapBytes?: number },
): VitestFileTelemetryRow | null {
  const status = mod.state();
  if (status !== "passed" && status !== "failed" && status !== "skipped") return null;

  const diag = mod.diagnostic();
  let tests = 0;
  let failed = 0;
  let skipped = 0;
  let fallbackTestMs = 0;

  for (const test of mod.children.allTests()) {
    tests += 1;
    const state = test.result().state;
    if (state === "failed") failed += 1;
    else if (state === "skipped") skipped += 1;
    const tDiag = test.diagnostic?.();
    if (tDiag && typeof tDiag.duration === "number" && Number.isFinite(tDiag.duration) && tDiag.duration > 0) {
      fallbackTestMs += tDiag.duration;
    }
  }

  const collectMs = clampMs(diag.collectDuration);
  const setupMs = clampMs(diag.setupDuration);
  const importDurationsSum = diag.importDurations
    ? Object.values(diag.importDurations).reduce(
        (sum, entry) => sum + (typeof entry?.selfTime === "number" && Number.isFinite(entry.selfTime) ? entry.selfTime : 0),
        0,
      )
    : 0;
  const importMs = collectMs + setupMs > 0 ? collectMs + setupMs : clampMs(importDurationsSum);
  const testMs = clampMs(diag.duration) || clampMs(fallbackTestMs);
  const environmentLoadMs = clampMs(diag.environmentSetupDuration);
  const prepareMs = clampMs(diag.prepareDuration);
  const durationMs = Math.max(testMs, importMs, environmentLoadMs + prepareMs + importMs + testMs);

  const heapBytes =
    typeof options?.heapBytes === "number"
      ? options.heapBytes
      : typeof diag.heap === "number" && Number.isFinite(diag.heap) && diag.heap > 0
        ? diag.heap
        : process.memoryUsage().heapUsed;
  const heapUsedMb = Math.round((heapBytes / (1024 * 1024)) * 10) / 10;
  const shard = options?.shard ?? (process.env.ONCO_CI_SHARD || undefined);

  return {
    file: mod.relativeModuleId,
    status,
    tests,
    failed,
    skipped,
    durationMs,
    importMs,
    testMs,
    environmentLoadMs,
    heapUsedMb,
    workerId: typeof diag.workerId === "number" && Number.isFinite(diag.workerId) ? diag.workerId : 0,
    ...(shard ? { shard } : {}),
    at: options?.at ?? new Date().toISOString(),
  };
}

export function ciVitestTelemetryReporter(outputPath?: string): Reporter {
  const target = outputPath ?? process.env.ONCO_CI_TELEMETRY_FILE;
  let dirReady = false;

  return {
    onTestModuleEnd(mod) {
      if (!target) return;
      try {
        const row = buildTelemetryRow(mod);
        if (!row) return;
        if (!dirReady) {
          mkdirSync(dirname(target), { recursive: true });
          dirReady = true;
        }
        appendFileSync(target, `${JSON.stringify(row)}\n`, "utf8");
      } catch {
        // Telemetry must never throw or alter Vitest exit codes.
      }
    },
  };
}
