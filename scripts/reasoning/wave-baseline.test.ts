import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { auditYield, ingestionCandidates, type YieldInputs } from "../../src/lib/reasoning/ingestion-yield";
import { compareYield } from "./yield-baseline";
import { readWaveBaseline, writeWaveBaseline } from "./wave-baseline";

const inputs: YieldInputs = {
  papers: [{ pmid: "10", paperType: "rct" }, { pmid: "20", paperType: "observational" }],
  paperResults: { "10": [{ kind: "observed-proportion", population: "Study", groupBasis: "single-group",
    endpoint: "Response", assessment: "At follow-up", groups: [{ group: "A", numerator: 2, denominator: 10 }],
    source: { section: "abstract", text: "2 of 10" } }] },
  claims: [], bindings: [], defeaters: [], cohorts: [],
};
const base = "a".repeat(40);

it("shares one compact audit snapshot with the planner and paper comparisons, preserving unscored papers", () => {
  const dir = mkdtempSync(join(tmpdir(), "wave-"));
  try {
    const file = join(dir, "base.json"), queue = join(dir, "queue.json");
    const known = { lint: 0, lineage: ["example-id"] };
    writeWaveBaseline(inputs, base, file, queue, known);
    const report = auditYield(inputs);
    const score = report.papers[0].score;
    expect(JSON.parse(readFileSync(queue, "utf8"))).toEqual(ingestionCandidates(inputs, report));
    const saved = JSON.parse(readFileSync(file, "utf8"));
    expect(saved).toEqual({ base, scores: { "10": score }, known });
    expect(readWaveBaseline(file, base)).toEqual(saved);
    expect(compareYield("10", score + 1.2, saved)).toEqual({ baseScore: score, delta: 1.2 });
    expect(compareYield("20", 77, saved)).toEqual({ baseScore: null, delta: null });
    expect(() => readWaveBaseline(file, "b".repeat(40))).toThrow("Baseline is for");
    expect(() => writeWaveBaseline(inputs, base, file, file)).toThrow("distinct");
    expect(() => writeWaveBaseline(inputs, base, file, undefined, { lint: -1 })).toThrow();
    writeFileSync(file, JSON.stringify({ base, scores: { "10": 101 } }));
    expect(() => readWaveBaseline(file, base)).toThrow();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
