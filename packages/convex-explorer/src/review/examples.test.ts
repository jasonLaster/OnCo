import { describe, expect, it } from "vitest";
import { pickExampleRun } from "./model";

const row = (key: string, mode: string, extra = {}) => ({ key, mode, status: "complete", report: "h", cases: 4, ...extra });

describe("pickExampleRun", () => {
  it("takes the newest finished, unexcluded patient-chart run with a report", () => {
    const rows = [
      row("a", "One question · blind selection"),
      row("b", "Patient charts · sample"),
      row("c", "Complex patient charts · 14 cases", { exclusion: { reason: "y" } }),
      row("d", "Complex patient charts · 14 cases", { status: "interrupted" }),
      row("e", "Patient charts", { report: undefined }),
      row("f", "Complex patient charts · 14 cases"),
      row("g", "Patient charts"),
    ];
    expect(pickExampleRun(rows)?.key).toBe("f");
    expect(pickExampleRun([])).toBeUndefined();
  });
});
