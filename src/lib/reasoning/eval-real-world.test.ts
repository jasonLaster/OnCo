import { testMeasurement } from "../../../scripts/evals/test-report";
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { axes, matchesClaim, realWorldCases, runRealWorldEval, tracedPaper } from "./eval-real-world";
import { traceLineage, walkLineage } from "./lineage";
import { corpusLineageContext } from "./lineage-export";
import { SituationSchema, validateSituationScope } from "./situation";

// Measured after Wave 13C (99.34% overall, 13 of 15 strict). Wave 13C also changed the measure: superseded and
// already-reported probes were refreshed or removed, each with its reason beside it in eval-real-world.ts.
// Keep the individual checks too, so a win cannot pay for a regression.
// In declaration order, 1 means required, 0 means still open at baseline.
const baseline = [
  // decision    claims            lineage           Ask
  ["11111111", "1111111111111", "11111111111111", "111"], // Q1
  ["11111", "11111111", "111111111", "111"], // Q2
  ["11111", "1111111", "1111", "111"], // Q3
  ["111", "11", "11", "111"], // Q4 (100% strict pass!)
  ["11", "11111111111", "11111111111", "111"], // Q5
  ["11", "1111111", "1111111111", "111"], // Q6
  ["111", "11111111011111", "1111111011111", "111"], // Q7 (34110325 is a letter with no abstract)
  ["1111", "111111111111", "1111111111", "111"], // Q8
  ["1111", "11111111111", "1111111111111", "111"], // Q9
  ["111", "01111111", "01111111", "111"], // Q10 (B-51 grades low, the probe asks for moderate)
  ["11111", "1111111111111", "111111111111", "111"], // Q11
  ["111", "1111", "11111", "111"], // Q12
  ["111", "11111111", "111111111", "111"], // Q13
  ["11", "1111111", "1111111", "111"], // Q14
  ["11", "11111111", "1111111", "111"], // Q15
];

const recordResult = testMeasurement("real-world");
const report = runRealWorldEval();
recordResult(report);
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
    expect(report.score).toBeGreaterThanOrEqual(0.983);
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

  it("keeps history only beside the current readout, and a wider stratum only within the listed values", () => {
    const g = argumentGraph();
    const p = realWorldCases[0].claims[0];
    const c = [...g.claims.values()].find(c => matchesClaim(g, c, p))!;
    const line = (result: string, note: Partial<(typeof c.evidence)[number]> = {}) =>
      ({ ...c.evidence[0], overlapNote: undefined, applicability: {}, ...note, result });
    const head = line("brt-fast-10y");
    const stale = line("brt-fast-5y");
    expect(g.supersededBy("brt-fast-5y")).toBe("brt-fast-10y");
    const holds = (...extra: (typeof c.evidence)) => matchesClaim(g, { ...c, evidence: [...c.evidence, ...extra] }, p);
    expect(holds(stale)).toBe(false);
    expect(holds(stale, head)).toBe(false);
    expect(holds(line("brt-fast-5y", { overlapNote: "Earlier report of the same trial." }))).toBe(false);
    expect(holds(line("brt-fast-5y", { overlapNote: "Earlier report of the same trial." }), head)).toBe(true);
    expect(holds(line("brt-fast-5y", { applicability: { superseded: "Replaced by the ten-year report." } }), head)).toBe(true);
    // CALGB-9343 is pinned to the hormone receptor: a claim that stops naming it no longer answers.
    const calgb = realWorldCases.flatMap(q => q.claims).find(x => x.label.endsWith("comparison 23690420"))!;
    const found = [...g.claims.values()].find(c => matchesClaim(g, c, calgb))!;
    expect(found.id).toBe("brt-calgb");
    expect(calgb.stratum).toBe("hormoneReceptor");
    expect(matchesClaim(g, { ...found, situation: { ...found.situation, hormoneReceptor: undefined } }, calgb)).toBe(false);
    const wide = { ...calgb, stratum: "receptorStatus" as const };
    expect(matchesClaim(g, found, { ...wide, stratumWithin: ["hr-positive-her2-negative", "her2-positive"] })).toBe(true);
    expect(matchesClaim(g, found, { ...wide, stratumWithin: ["hr-positive-her2-negative"] })).toBe(false);
    expect(matchesClaim(g, found, wide)).toBe(false);
  });

  it("returns parseable JSON and a failing strict exit while any gap remains", () => {
    const cli = spawnSync(process.execPath, ["--import", "tsx", "scripts/reasoning/eval-real-world.ts", "--json", "--strict"],
      { encoding: "utf8", maxBuffer: 2 ** 20 });
    expect(cli.error).toBeUndefined();
    expect(cli.status, cli.stderr).toBe(report.passed === report.total ? 0 : 1);
    expect(JSON.parse(cli.stdout)).toEqual(report);
  }, 120_000);
});
