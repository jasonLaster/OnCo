import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  createEvalTimingRecorder,
  formatSlowestChecksMarkdown,
  formatSlowestChecksText,
  topSlowestChecks,
  type EvalTimingRow,
} from "./build-reasoning-eval";

describe("build-reasoning-eval progress timings (T3)", () => {
  it("writes one JSONL row per completed check and ignores start callbacks", () => {
    const tmp = mkdtempSync(join(os.tmpdir(), "build-eval-timings-"));
    try {
      const outPath = join(tmp, "reasoning-eval-timings.jsonl");
      const recorder = createEvalTimingRecorder(outPath);

      // Start event (no result) should not write a row
      recorder.onProgress("check-fast");
      recorder.onProgress("check-fast", { passed: true, elapsedMs: 120 });
      recorder.onProgress("check-slow");
      recorder.onProgress("check-slow", { passed: false, elapsedMs: 4520 });

      const lines = readFileSync(outPath, "utf8").trim().split("\n");
      expect(lines).toHaveLength(2);
      const rows = lines.map((line) => JSON.parse(line) as EvalTimingRow);
      expect(rows[0]).toMatchObject({ id: "check-fast", passed: true, elapsedMs: 120 });
      expect(rows[1]).toMatchObject({ id: "check-slow", passed: false, elapsedMs: 4520 });
      expect(rows[0].heapUsedMb).toBeGreaterThan(0);
      expect(typeof rows[0].at).toBe("string");

      const top = topSlowestChecks(recorder.rows, 1);
      expect(top.map((r) => r.id)).toEqual(["check-slow"]);

      const text = formatSlowestChecksText(recorder.rows, 10);
      expect(text).toContain("check-slow");
      expect(text).toContain("4.52s");

      const md = formatSlowestChecksMarkdown(recorder.rows, 10);
      expect(md).toContain("| `check-slow` | fail | 4.52s |");
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("swallows I/O errors cleanly when the timings path is unwritable", () => {
    const tmp = mkdtempSync(join(os.tmpdir(), "build-eval-timings-err-"));
    try {
      const recorder = createEvalTimingRecorder(tmp);
      expect(() => recorder.onProgress("check-1", { passed: true, elapsedMs: 50 })).not.toThrow();
      expect(recorder.rows).toHaveLength(1);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
