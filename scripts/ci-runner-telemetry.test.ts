import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  collectRunnerTelemetry,
  formatRunnerSummary,
  parseArgs,
  parseProcStat,
  runCalibration,
  writeRunnerTelemetry,
} from "./ci-runner-telemetry";

describe("ci-runner-telemetry (T1)", () => {
  it("parses Linux /proc/stat steal and idle ticks", () => {
    const sample = [
      "cpu  1000 50 450 8000 200 10 40 250 0 0",
      "cpu0 500 25 225 4000 100 5 20 125 0 0",
    ].join("\n");
    const parsed = parseProcStat(sample);
    expect(parsed.available).toBe(true);
    if (!parsed.available) return;
    expect(parsed.total).toBe(10_000);
    expect(parsed.steal).toBe(250);
    expect(parsed.stealPct).toBe(2.5);
    expect(parsed.idlePct).toBe(82);
  });

  it("handles missing or malformed /proc/stat gracefully", () => {
    expect(parseProcStat("")).toEqual({ available: false });
    expect(parseProcStat("intr 123 456")).toEqual({ available: false });
    expect(parseProcStat("cpu  not-a-number")).toEqual({ available: false });
  });

  it("runs a fast deterministic calibration loop and collects hardware telemetry", () => {
    const cal = runCalibration(50);
    expect(cal.elapsedMs).toBeGreaterThanOrEqual(45);
    expect(cal.ops).toBeGreaterThan(0);
    expect(cal.opsPerSec).toBeGreaterThan(0);
    expect(Number.isInteger(cal.checksum)).toBe(true);

    const telemetry = collectRunnerTelemetry({
      job: "unit-test",
      calibrationMs: 50,
      procStatPath: "/nonexistent/proc/stat",
    });
    expect(telemetry.version).toBe(1);
    expect(telemetry.job).toBe("unit-test");
    expect(telemetry.cpuCores).toBeGreaterThan(0);
    expect(telemetry.totalRamMb).toBeGreaterThan(0);
    expect(telemetry.freeRamMb).toBeGreaterThanOrEqual(0);
    expect(telemetry.nodeVersion).toBe(process.version);
    expect(telemetry.procStat).toEqual({ available: false });

    const summary = formatRunnerSummary(telemetry);
    expect(summary).toContain("[ci-telemetry] job=unit-test");
    expect(summary).toContain("Mops/s");
    expect(summary).toContain("procstat=n/a");
  });

  it("writes valid JSON to a configurable output path and parses CLI args", () => {
    const tmp = mkdtempSync(join(os.tmpdir(), "ci-runner-telemetry-"));
    try {
      const outPath = join(tmp, "nested", "runner-gates.json");
      const parsed = parseArgs(["--job=gates", "--calibration-ms=200", `--out=${outPath}`]);
      expect(parsed).toEqual({ job: "gates", calibrationMs: 200, outPath });

      const telemetry = collectRunnerTelemetry({ job: parsed.job, calibrationMs: 40 });
      writeRunnerTelemetry(outPath, telemetry);
      const saved = JSON.parse(readFileSync(outPath, "utf8"));
      expect(saved.job).toBe("gates");
      expect(saved.calibration.opsPerSec).toBeGreaterThan(0);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
