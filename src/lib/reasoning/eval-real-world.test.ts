import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { axes, matchesClaim, realWorldCases, runRealWorldEval, tracedPaper } from "./eval-real-world";
import { traceLineage, walkLineage } from "./lineage";
import { corpusLineageContext } from "./lineage-export";
import { SituationSchema, validateSituationScope } from "./situation";

// Measured after Wave 7F (28 slices, 29 models, Perioperative TNBC). Raise affected floors with each improvement.
// Keep the individual checks too, so a win cannot pay for a regression.
// In declaration order, 1 means required, 0 means still open at baseline.
const baseline = [
  // decision    claims            lineage           Ask
  ["11111111", "1111111101101",  "11111110110111", "101"], // Q1
  ["10000",    "11110000",       "111110000",      "111"], // Q2
  ["11110",    "1111111",        "11110",          "111"], // Q3
  ["111",      "11",             "11",             "111"], // Q4 (100% strict pass!)
  ["00",       "11101000011",    "11101000011",    "101"], // Q5
  ["00",       "1000000",        "1100001000",     "011"], // Q6
  ["111",      "10000111001001", "0000111001001",  "001"], // Q7
  ["1101",     "111111011001",   "1111011001",     "001"], // Q8
  ["1100",     "01000011111",    "0100001111111",  "101"], // Q9
  ["100",      "00111111",       "001111110",      "101"], // Q10
  ["11111",    "11111100010010", "1111000100100",  "001"], // Q11
  ["000",      "1111",           "11111",          "111"], // Q12
  ["111",      "110101000",      "1101010000",     "101"], // Q13
  ["10",       "1001001",        "1001001",        "001"], // Q14
  ["10",       "01110001",       "0111001",        "011"], // Q15
];

const report = runRealWorldEval();
describe("Real-world clinical questions", () => {
  it("uses only in-scope, schema-checked breast cancer archetypes and explicit positive and negative controls", () => {
    expect(realWorldCases.map(c => c.id)).toEqual(Array.from({ length: 15 }, (_, i) => "Q" + (i + 1)));
    for (const c of realWorldCases) {
      for (const { patient } of [...c.decision, ...c.claims]) {
        expect(SituationSchema.parse(patient)).toEqual(patient);
        expect(patient.cancer).toBe("breast-cancer");
        expect(validateSituationScope(patient)).toEqual([]);
      }
      expect(c.ask.filter(a => a.expect === "card")).toHaveLength(2);
      expect(c.ask.filter(a => a.expect === "silent")).toHaveLength(1);
      for (const a of c.ask.filter(a => a.expect === "card")) {
        expect([...(a.cites ?? []), ...(a.ongoing ?? [])].length).toBeGreaterThan(0);
        for (const id of a.cites ?? []) expect(c.lineage.pmids).toContain(id);
        for (const id of a.ongoing ?? []) expect(c.lineage.ncts).toContain(id);
      }
      for (const id of c.lineage.pmids) expect(id).toMatch(/^\d{7,8}$/);
      for (const id of c.lineage.ncts) expect(id).toMatch(/^NCT\d{8}$/);
    }
  });

  it("scores all four axes independently and preserves every baseline success", () => {
    expect(report.results).toHaveLength(baseline.length);
    for (const [i, r] of report.results.entries()) {
      for (const [j, axis] of axes.entries()) {
        const floor = baseline[i][j];
        const checks = r.checks[axis];
        expect(checks, r.id + " " + axis).toHaveLength(floor.length);
        for (const [k, c] of checks.entries()) {
          if (floor[k] === "1") expect(c.passed, r.id + " " + c.label).toBe(true);
          if (!c.passed) expect(Boolean(c.gap) !== Boolean(c.defect)).toBe(true);
        }
        expect(r.scores[axis]).toBe(checks.filter(c => c.passed).length / checks.length);
      }
      expect(r.score).toBe(axes.reduce((sum, a) => sum + r.scores[a], 0) / 4);
      expect(r.passed).toBe(r.score === 1);
    }
    expect(report.score).toBe(report.results.reduce((sum, r) => sum + r.score, 0) / 15);
    expect(report.score).toBeGreaterThanOrEqual(0.62);
    expect(report.strictPassRate).toBe(report.results.filter(r => r.passed).length / 15);
    expect(report.newDefects).toEqual([]);
  });

  it("does not credit an unrelated stratum, unsupported grade, contrary line or absent source", () => {
    const g = argumentGraph();
    const p = realWorldCases[0].claims[0];
    const c = [...g.claims.values()].find(c => matchesClaim(g, c, p))!;
    expect(c).toBeDefined();
    expect(matchesClaim(g, c, { ...p, patient: realWorldCases[3].decision[0].patient })).toBe(false);
    expect(matchesClaim(g, c, { ...p, tierAtLeast: "high" })).toBe(false);
    expect(matchesClaim(g, { ...c, evidence: c.evidence.map(l => ({ ...l, direction: "disputes" })) }, p)).toBe(false);
    const trace = traceLineage(g, { kind: "claim", claimId: c.id }, { context: corpusLineageContext(g) });
    const pmid = p.cites![0];
    expect(tracedPaper(g, trace, pmid)).toBe(true);
    for (const { data } of walkLineage(trace.root)) {
      if (data.kind === "paper-result") data.sourceSpan.text = "";
    }
    expect(tracedPaper(g, trace, pmid)).toBe(false);
  });

  it("returns parseable JSON and a failing strict exit while any gap remains", () => {
    const cli = spawnSync(process.execPath, ["--import", "tsx", "scripts/reasoning/eval-real-world.ts", "--json", "--strict"],
      { encoding: "utf8", maxBuffer: 2 ** 20 });
    expect(cli.error).toBeUndefined();
    expect(cli.status, cli.stderr).toBe(report.passed === report.total ? 0 : 1);
    expect(JSON.parse(cli.stdout)).toEqual(report);
  }, 120_000);
});
