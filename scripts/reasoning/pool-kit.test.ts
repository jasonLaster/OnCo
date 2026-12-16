import { execFileSync } from "node:child_process";
import { expect, it } from "vitest";
import { PaperResultSchema } from "../../src/lib/paper-result";
import { EvidenceLineSchema } from "../../src/lib/reasoning/argument";
import { resultProblems } from "./result-problems";
import { describeKind, kit } from "./pool-kit";

it("distinguishes required schema fields and stricter batch checks", () => {
  const ratio = describeKind("relative-effect");
  expect(ratio).toContain("measure hazard-ratio|odds-ratio|risk-ratio|rate-ratio");
  expect(ratio).toContain("effectTime?");
  expect(ratio).toContain("Supply id and cohort");
  expect(describeKind("correlation")).not.toContain("Supply id");
});

it("returns only the requested input shape and refuses invented fields", () => {
  expect(describeKind("relative-effect", "effectTime")).toContain('"until"');
  expect(() => describeKind("correlation", "id")).toThrow("no field");
  expect(() => describeKind("correlation", "constructor")).toThrow("no field");
  expect(() => describeKind("continuous-summary", ["unknown", "groups"])).toThrow("no field unknown");
  expect(() => describeKind("survival")).toThrow("Choose a kind");
});

it("prints each repeated --field in order with the same JSON as a single request", () => {
  const kind = "continuous-summary";
  const run = (...args: string[]) => execFileSync(process.execPath,
    ["--import", "tsx", "scripts/reasoning/pool-kit.ts", "--kind", kind, ...args], { encoding: "utf8" });
  const fields = ["groups", "difference", "hypothesisTest"];
  expect(run("--field", "groups")).toBe(describeKind(kind, "groups") + "\n");
  expect(run("--field", "groups", "--field=difference", "--field", "hypothesisTest"))
    .toBe(fields.map(field => describeKind(kind, field) + "\n").join(""));
});

it("prints kinds in request order and applies every requested field to each kind", () => {
  const run = (...args: string[]) => execFileSync(process.execPath,
    ["--import", "tsx", "scripts/reasoning/pool-kit.ts", ...args], { encoding: "utf8" });
  const kinds = ["relative-effect", "observed-proportion"];
  const args = ["--kind", kinds[0], "--kind=" + kinds[1]];
  expect(run("--kind", kinds[0])).toBe(describeKind(kinds[0]) + "\n");
  expect(run(...args)).toBe(kinds.map(k => describeKind(k) + "\n").join(""));
  expect(run(...args, "--field", "kind", "--field", "source"))
    .toBe(kinds.map(k => describeKind(k, ["kind", "source"]) + "\n").join(""));
});

it("prints live enums, the lineage rule and both table shapes within eight examples", () => {
  const output = kit();
  expect(output).toContain("analysis (if stated): " + JSON.parse(describeKind("relative-effect", "analysis")).enum.join("|"));
  expect(output).toContain("inference: " + EvidenceLineSchema.shape.inference.options.join("|"));
  expect(output).toContain("crosses no effect");
  expect(output).toContain('contextHeader: { location: "Table 1", text:');
  expect(output).toContain("No matching oncology slice? Keep results unbound with additions: {}, readings: [].");
  const rows = output.split("\n").filter(line => line.startsWith("- {")).map(line => PaperResultSchema.parse(JSON.parse(line.slice(2))));
  expect(rows).toHaveLength(8);
  for (const row of rows) expect(resultProblems(row)).toEqual([]);
  expect(rows.slice(0, 2).map(r => r.kind)).toEqual(["reported-percentage", "observed-proportion"]);
  for (const row of rows.slice(0, 2)) {
    expect(row.source.location).toMatch(/^table\s*\d/i);
    expect(row.source.text).toContain("|");
  }
});
