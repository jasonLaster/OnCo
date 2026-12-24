import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import { join } from "node:path";
import type { TestModule } from "vitest/node";
import { describe, expect, it } from "vitest";
import { ciVitestTelemetryReporter, type VitestFileTelemetryRow } from "./ci-vitest-telemetry";

function fakeModule(overrides: {
  file: string;
  state: "passed" | "failed" | "skipped" | "pending";
  tests: Array<{ state: "passed" | "failed" | "skipped"; duration?: number }>;
  collectDuration?: number;
  setupDuration?: number;
  environmentSetupDuration?: number;
  prepareDuration?: number;
  duration?: number;
  workerId?: number;
  heap?: number;
}): TestModule {
  return {
    relativeModuleId: overrides.file,
    state: () => overrides.state,
    children: {
      allTests: () =>
        overrides.tests.map((t) => ({
          result: () => ({ state: t.state }),
          diagnostic: () => ({ duration: t.duration ?? 0 }),
        })),
    },
    diagnostic: () => ({
      environmentSetupDuration: overrides.environmentSetupDuration ?? 12.4,
      prepareDuration: overrides.prepareDuration ?? 5.2,
      collectDuration: overrides.collectDuration ?? 145.6,
      setupDuration: overrides.setupDuration ?? 10.1,
      duration: overrides.duration ?? 88.3,
      heap: overrides.heap,
      importDurations: {},
      concurrencyId: 1,
      workerId: overrides.workerId ?? 2,
    }),
  } as unknown as TestModule;
}

describe("ci-vitest-telemetry reporter (T2)", () => {
  it("writes valid JSONL rows with non-negative importMs, testMs, and durationMs for all files", () => {
    const tmp = mkdtempSync(join(os.tmpdir(), "ci-vitest-telemetry-"));
    try {
      const outFile = join(tmp, "sub", "vitest-shard-1.jsonl");
      const prevShard = process.env.ONCO_CI_SHARD;
      process.env.ONCO_CI_SHARD = "1/16";
      try {
        const reporter = ciVitestTelemetryReporter(outFile);
        reporter.onTestModuleEnd?.(
          fakeModule({
            file: "src/lib/example.test.ts",
            state: "passed",
            tests: [{ state: "passed", duration: 40 }, { state: "skipped", duration: 0 }],
            collectDuration: 200,
            setupDuration: 25,
            environmentSetupDuration: 15,
            prepareDuration: 5,
            duration: 42,
            workerId: 1,
          }),
        );
        reporter.onTestModuleEnd?.(
          fakeModule({
            file: "scripts/unowned-example.test.ts",
            state: "failed",
            tests: [{ state: "failed", duration: 15 }],
            collectDuration: 50,
            setupDuration: 0,
            duration: 15,
            workerId: 2,
          }),
        );
        // Pending modules are ignored
        reporter.onTestModuleEnd?.(
          fakeModule({
            file: "src/pending.test.ts",
            state: "pending",
            tests: [],
          }),
        );
      } finally {
        if (prevShard === undefined) delete process.env.ONCO_CI_SHARD;
        else process.env.ONCO_CI_SHARD = prevShard;
      }

      const lines = readFileSync(outFile, "utf8").trim().split("\n");
      expect(lines).toHaveLength(2);
      const rows = lines.map((l) => JSON.parse(l) as VitestFileTelemetryRow);

      expect(rows[0]).toMatchObject({
        file: "src/lib/example.test.ts",
        status: "passed",
        tests: 2,
        failed: 0,
        skipped: 1,
        importMs: 225,
        testMs: 42,
        environmentLoadMs: 15,
        workerId: 1,
        shard: "1/16",
      });
      expect(rows[0].durationMs).toBeGreaterThanOrEqual(rows[0].importMs + rows[0].testMs);
      expect(rows[0].heapUsedMb).toBeGreaterThan(0);

      expect(rows[1]).toMatchObject({
        file: "scripts/unowned-example.test.ts",
        status: "failed",
        tests: 1,
        failed: 1,
        skipped: 0,
        importMs: 50,
        testMs: 15,
        workerId: 2,
      });
      for (const row of rows) {
        expect(row.importMs).toBeGreaterThanOrEqual(0);
        expect(row.testMs).toBeGreaterThanOrEqual(0);
        expect(row.durationMs).toBeGreaterThanOrEqual(0);
      }
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("swallows I/O errors cleanly without throwing", () => {
    const tmp = mkdtempSync(join(os.tmpdir(), "ci-vitest-telemetry-err-"));
    try {
      // Passing a directory path as the output file forces appendFileSync to fail (EISDIR)
      const reporter = ciVitestTelemetryReporter(tmp);
      expect(() =>
        reporter.onTestModuleEnd?.(
          fakeModule({
            file: "src/lib/failing-io.test.ts",
            state: "passed",
            tests: [{ state: "passed", duration: 10 }],
          }),
        ),
      ).not.toThrow();
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
