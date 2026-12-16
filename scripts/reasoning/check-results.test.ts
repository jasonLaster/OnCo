import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

function check(rows: unknown[]) {
  const dir = mkdtempSync(join(tmpdir(), "onco-results-"));
  try {
    const file = join(dir, "batch.json");
    writeFileSync(file, JSON.stringify({ "123": rows }));
    return spawnSync(process.execPath, ["--import", "tsx", "scripts/reasoning/check-results.ts", file], { encoding: "utf8" });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const one = {
  id: "case", cohort: "series", kind: "observed-proportion", groupBasis: "single-group",
  population: "Case report", endpoint: "Response", assessment: "At follow-up",
  groups: [{ group: "Case", numerator: 1, denominator: 1 }],
  source: { section: "full-text", text: "1 of 1" },
};

it("accepts one of one as counts and accepts a percentage only when sourced", () => {
  const result = check([one, { ...one, id: "printed", kind: "reported-percentage",
    groups: [{ ...one.groups[0], percent: 100 }], source: { ...one.source, text: "1 of 1 (100%)" },
    followUp: { statistic: "median", value: 8, unit: "months" }, context: { text: "Median follow-up 8 months." } }]);
  expect(result.stdout).toContain("ok: 2 results");
  expect(result.status).toBe(0);
});

it("explains counts, perUnit and followUp while refusing unsourced numbers including unchecked headers", () => {
  const result = check([
    { ...one, kind: "reported-percentage" },
    { ...one, id: "unprinted", kind: "reported-percentage", groups: [{ ...one.groups[0], percent: 100 }] },
    { ...one, id: "follow", followUp: { statistic: "median", value: 8, unit: "months" }, source: { ...one.source, tableHeader: "8 months" } },
    { id: "ratio", cohort: "series", kind: "relative-effect", endpoint: "Response", population: "Study",
      groupBasis: "measured-characteristic", measure: "odds-ratio", estimate: 2, group: "A", referenceGroup: "B",
      perUnit: "one point", confidenceInterval: { lower: 1, upper: 3 }, source: { section: "full-text", text: "2 (1-3)" } },
  ]);
  expect(result.status).toBe(1);
  expect(result.stdout).toContain("use observed-proportion");
  expect(result.stdout).toContain("numbers not in source text: 100. Quote the printed 100%");
  expect(result.stdout).toContain("8. Quote followUp figures in source.text or context.text");
  expect(result.stdout).toContain("perUnit and omit both group fields");
  expect(result.stdout).toContain("4 problem(s)");
});

it("keeps the Methods context and grounds both comparison denominators in a separate heading", () => {
  const comparison = {
    id: "by-arm", cohort: "trial", kind: "comparison-test", groupBasis: "assigned-treatment",
    population: "Participants", endpoint: "Response", groups: ["A", "B"],
    groupSizes: [{ group: "A", n: 12 }, { group: "B", n: 15 }],
    hypothesisTest: { pValue: 0.04 }, followUp: { statistic: "median", value: 8, unit: "months" },
    source: { section: "full-text", text: "Response differed (P = .04)." },
    context: { text: "Median follow-up 8 months." },
  };
  const contextHeader = { location: "Table 1", text: "A (n=12) | B (n=15)" };
  expect(check([{ ...comparison, contextHeader }]).status).toBe(0);
  const failed = check([comparison, { ...comparison, id: "wrong", contextHeader: { ...contextHeader, text: "A (n=120) | B (n=15)" } }]);
  expect(failed.status).toBe(1);
  expect(failed.stdout).toContain("numbers not in source text: 12, 15.");
  expect(failed.stdout).toContain("numbers not in source text: 12.");
});
