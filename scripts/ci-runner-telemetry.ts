/**
 * Zero-dependency CI runner speed & hardware telemetry (Phase 0 / T1).
 *
 * Records CPU model, logical core count, RAM, Linux /proc/stat steal/idle ticks
 * (best-effort on non-Linux), Node/OS versions, and a deterministic single-threaded
 * CPU calibration loop. Never throws or fails a CI job when invoked as CLI.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import { dirname, join, resolve } from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";

export type ProcStatSnapshot = {
  available: true;
  user: number;
  nice: number;
  system: number;
  idle: number;
  iowait: number;
  irq: number;
  softirq: number;
  steal: number;
  total: number;
  idlePct: number;
  stealPct: number;
} | {
  available: false;
};

export type CalibrationResult = {
  targetMs: number;
  elapsedMs: number;
  ops: number;
  opsPerSec: number;
  checksum: number;
};

export type RunnerTelemetry = {
  version: 1;
  job: string;
  at: string;
  cpuModel: string;
  cpuCores: number;
  totalRamMb: number;
  freeRamMb: number;
  nodeVersion: string;
  platform: NodeJS.Platform;
  arch: string;
  osRelease: string;
  procStat: ProcStatSnapshot;
  calibration: CalibrationResult;
};

/** Parse the aggregate `cpu ` line from Linux `/proc/stat`. */
export function parseProcStat(raw: string): ProcStatSnapshot {
  const cpuLine = raw.split(/\r?\n/).find((line) => /^cpu\s+/.test(line));
  if (!cpuLine) return { available: false };
  const parts = cpuLine.trim().split(/\s+/).slice(1).map((v) => Number(v));
  if (parts.length < 4 || parts.slice(0, 4).some((n) => !Number.isFinite(n))) {
    return { available: false };
  }
  const [user = 0, nice = 0, system = 0, idle = 0, iowait = 0, irq = 0, softirq = 0, steal = 0] = parts;
  const total = user + nice + system + idle + iowait + irq + softirq + steal;
  if (total <= 0) return { available: false };
  const round2 = (n: number) => Math.round(n * 100) / 100;
  return {
    available: true,
    user,
    nice,
    system,
    idle,
    iowait,
    irq,
    softirq,
    steal,
    total,
    idlePct: round2(((idle + iowait) / total) * 100),
    stealPct: round2((steal / total) * 100),
  };
}

/** Read Linux `/proc/stat` best-effort; returns `{ available: false }` on non-Linux or read errors. */
export function readProcStat(path = "/proc/stat"): ProcStatSnapshot {
  try {
    return parseProcStat(readFileSync(path, "utf8"));
  } catch {
    return { available: false };
  }
}

/**
 * Deterministic single-threaded CPU calibration loop using xorshift32 + FNV mixing.
 * Runs in fixed batches until `targetMs` has elapsed so V8 cannot dead-code-eliminate it.
 */
export function runCalibration(targetMs = 5000): CalibrationResult {
  const clampedTarget = Math.max(10, Math.round(targetMs));
  const batchSize = 50_000;
  let state = 0x811c9dc5;
  let acc = 0;
  let ops = 0;
  const start = performance.now();
  let elapsed = 0;

  while (elapsed < clampedTarget) {
    for (let i = 0; i < batchSize; i++) {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      acc = Math.imul(acc ^ state, 0x01000193) >>> 0;
    }
    ops += batchSize;
    elapsed = performance.now() - start;
  }

  const elapsedMs = Math.max(1, Math.round(elapsed));
  const opsPerSec = Math.round((ops / elapsed) * 1000);
  return {
    targetMs: clampedTarget,
    elapsedMs,
    ops,
    opsPerSec,
    checksum: acc >>> 0,
  };
}

export function collectRunnerTelemetry(options?: {
  job?: string;
  calibrationMs?: number;
  procStatPath?: string;
}): RunnerTelemetry {
  const cpus = os.cpus();
  const cpuModel = (cpus[0]?.model ?? "unknown").trim() || "unknown";
  const toMb = (bytes: number) => Math.round(bytes / (1024 * 1024));
  const job = options?.job ?? process.env.GITHUB_JOB ?? "local";
  const calibrationMs = options?.calibrationMs ?? 5000;

  return {
    version: 1,
    job,
    at: new Date().toISOString(),
    cpuModel,
    cpuCores: cpus.length,
    totalRamMb: toMb(os.totalmem()),
    freeRamMb: toMb(os.freemem()),
    nodeVersion: process.version,
    platform: process.platform,
    arch: process.arch,
    osRelease: os.release(),
    procStat: readProcStat(options?.procStatPath),
    calibration: runCalibration(calibrationMs),
  };
}

export function formatRunnerSummary(t: RunnerTelemetry): string {
  const mops = (t.calibration.opsPerSec / 1_000_000).toFixed(1);
  const stealPart = t.procStat.available
    ? `steal=${t.procStat.stealPct}% idle=${t.procStat.idlePct}%`
    : "procstat=n/a";
  return `[ci-telemetry] job=${t.job} cpu="${t.cpuModel}" cores=${t.cpuCores} ram=${t.totalRamMb}MB(free=${t.freeRamMb}MB) cal=${mops}Mops/s(${t.calibration.elapsedMs}ms) ${stealPart} node=${t.nodeVersion} ${t.platform}/${t.arch}`;
}

export function writeRunnerTelemetry(outPath: string, telemetry: RunnerTelemetry): void {
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, `${JSON.stringify(telemetry, null, 2)}\n`, "utf8");
}

export function parseArgs(argv: string[]): { job: string; calibrationMs: number; outPath?: string } {
  let job = process.env.GITHUB_JOB ?? "local";
  let calibrationMs = 5000;
  let outPath: string | undefined;

  for (const arg of argv) {
    if (arg.startsWith("--job=")) {
      job = arg.slice("--job=".length) || job;
    } else if (arg.startsWith("--calibration-ms=")) {
      const parsed = Number(arg.slice("--calibration-ms=".length));
      if (Number.isFinite(parsed) && parsed > 0) calibrationMs = parsed;
    } else if (arg.startsWith("--out=")) {
      outPath = arg.slice("--out=".length) || undefined;
    }
  }

  if (!outPath && process.env.RUNNER_TEMP) {
    const safeJob = job.replace(/[^a-zA-Z0-9._-]/g, "_");
    outPath = join(process.env.RUNNER_TEMP, "ci-telemetry", `runner-${safeJob}.json`);
  }

  return { job, calibrationMs, outPath };
}

function main(): void {
  try {
    const { job, calibrationMs, outPath } = parseArgs(process.argv.slice(2));
    const telemetry = collectRunnerTelemetry({ job, calibrationMs });
    if (outPath) {
      writeRunnerTelemetry(outPath, telemetry);
    }
    console.log(formatRunnerSummary(telemetry));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[ci-telemetry] warning: failed to collect runner telemetry: ${message}`);
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main();
}
