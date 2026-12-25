import { describe, expect, it } from "vitest";
import {
  classifyJobTiming,
  collectAnnotations,
  evaluateRequiredJobs,
  formatCheckSummaryMarkdown,
  formatTimingUsage,
  summarizeRunJobs,
  type GitHubApiJob,
} from "./ci-check-summary";

describe("ci-check-summary (T4)", () => {
  it("distinguishes timeout from external cancellation and warns at >=80% cap", () => {
    const timedOutJob = classifyJobTiming({
      job: "gates",
      result: "cancelled",
      limitMin: 30,
      elapsedMin: 29.8,
    });
    expect(timedOutJob.timedOut).toBe(true);
    expect(timedOutJob.nearTimeout).toBe(true);
    expect(timedOutJob.displayStatus).toBe("timed out");
    expect(formatTimingUsage(timedOutJob)).toBe("29.8m / 30m (99%)");

    const externalCancel = classifyJobTiming({
      job: "gates",
      result: "cancelled",
      limitMin: 30,
      elapsedMin: 4.2,
    });
    expect(externalCancel.timedOut).toBe(false);
    expect(externalCancel.nearTimeout).toBe(false);
    expect(externalCancel.displayStatus).toBe("cancelled");

    const nearCap = classifyJobTiming({
      job: "build-eval",
      result: "success",
      limitMin: 30,
      elapsedMin: 25.2,
    });
    expect(nearCap.timedOut).toBe(false);
    expect(nearCap.nearTimeout).toBe(true);
    expect(formatTimingUsage(nearCap)).toBe("25.2m / 30m (84%)");

    const annotations = collectAnnotations([timedOutJob, externalCancel, nearCap]);
    expect(annotations).toHaveLength(2);
    expect(annotations[0]).toContain("::error title=CI job timed out::");
    expect(annotations[1]).toContain("::warning title=CI job near timeout::");
  });

  it("aggregates test matrix shards to report the slowest shard", () => {
    const apiJobs: GitHubApiJob[] = [
      {
        name: "materialize",
        status: "completed",
        conclusion: "success",
        started_at: "2026-12-24T10:00:00Z",
        completed_at: "2026-12-24T10:00:30Z",
      },
      {
        name: "tests (1)",
        status: "completed",
        conclusion: "success",
        started_at: "2026-12-24T10:01:00Z",
        completed_at: "2026-12-24T10:08:00Z",
      },
      {
        name: "tests (4)",
        status: "completed",
        conclusion: "success",
        started_at: "2026-12-24T10:01:00Z",
        completed_at: "2026-12-24T10:26:00Z",
      },
    ];
    const rows = summarizeRunJobs(
      {
        materialize: "success",
        gates: "success",
        mirror: "success",
        "build-eval": "success",
        tests: "success",
      },
      apiJobs,
    );
    const testsRow = rows.find((r) => r.job === "tests")!;
    expect(testsRow.elapsedMin).toBe(25);
    expect(testsRow.nearTimeout).toBe(true);
    expect(testsRow.note).toContain("tests (4)");

    const md = formatCheckSummaryMarkdown(rows);
    expect(md).toContain("| `tests` | success [>=80% cap] | 25.0m / 30m (83%) |");
  });

  it("preserves check's exact required-job pass/fail logic including build-eval", () => {
    expect(
      evaluateRequiredJobs({
        materialize: "success",
        gates: "success",
        mirror: "success",
        "build-eval": "success",
        tests: "success",
      }),
    ).toEqual({ ok: true, failedJobs: [] });

    expect(
      evaluateRequiredJobs({
        materialize: "success",
        gates: "success",
        mirror: "success",
        "build-eval": "failure",
        tests: "success",
      }),
    ).toEqual({ ok: false, failedJobs: ["build-eval"] });

    expect(
      evaluateRequiredJobs({
        materialize: "success",
        gates: "success",
        mirror: "success",
        "build-eval": "cancelled",
        tests: "success",
      }),
    ).toEqual({ ok: false, failedJobs: ["build-eval"] });

    expect(
      evaluateRequiredJobs({
        materialize: "success",
        gates: "failure",
        mirror: "success",
        "build-eval": "success",
        tests: "cancelled",
      }),
    ).toEqual({ ok: false, failedJobs: ["gates", "tests"] });
  });
});
