import { execFileSync } from "node:child_process";
import { expect, it } from "vitest";

// A shared module cache would let a later import silently complete the first table.
function snapshot(reasoningFirst: boolean) {
  const output = execFileSync(process.execPath, ["--require", "tsx/cjs", "-e", `
    const { createHash } = require("node:crypto");
    if (${reasoningFirst}) require("./src/data/reasoning/index.ts");
    const { paperResults } = require("./src/data/paper-results.ts");
    const papers = Object.values(paperResults);
    console.log(JSON.stringify({
      papers: papers.length,
      rows: papers.reduce((sum, rows) => sum + rows.length, 0),
      hash: createHash("sha256").update(JSON.stringify(paperResults)).digest("hex"),
    }));
  `], { encoding: "utf8" });
  return JSON.parse(output);
}

it("returns the complete ordered paper results even when reasoning is never imported", () => {
  expect(snapshot(false)).toEqual(snapshot(true));
}, Number(process.env.SLOW_TEST_MS ?? 120_000));
