import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { LEDGER_PATH, checkLedger } from "../../../scripts/reasoning/verify-spans";
import { JURISDICTION_SCENARIOS, PREFERENCE_SCENARIOS, runEvalV7, type V7Report } from "./eval-v7";

/**
 * Eval v7 as a gate: the tracks hold the scenarios the brief asked for, nothing fails without a declared gap, and a
 * declared gap still fails (a gap closed elsewhere is removed from the eval, not left to pass silently).
 */
const g = argumentGraph();
let report: V7Report;
beforeAll(() => {
  report = runEvalV7(g, { ledger: () => checkLedger(g, JSON.parse(readFileSync(LEDGER_PATH, "utf8"))) });
}, 300_000);

const scenarios = (track: string) => new Set(report.checks.filter(c => c.track === track).map(c => c.scenario));

describe("Eval v7", () => {
  it("covers six or more preference scenarios, eight or more jurisdiction scenarios with withdrawal controls, and eight or more proof checks", () => {
    expect(PREFERENCE_SCENARIOS.length).toBeGreaterThanOrEqual(6);
    expect(scenarios("preference").size).toBeGreaterThanOrEqual(6);
    expect(JURISDICTION_SCENARIOS.filter(s => s.reads.some(r => r.kind === "record")).length).toBeGreaterThanOrEqual(8);
    expect(JURISDICTION_SCENARIOS.some(s => s.reads.some(r => r.kind === "region" && r.expect === "unavailable"))).toBe(true);
    expect(report.checks.filter(c => c.track === "proof").length).toBeGreaterThanOrEqual(8);
    for (const t of report.tracks) expect(t.total, t.track).toBeGreaterThan(0);
  });

  it("every preference scenario turns more than once", () => {
    for (const s of PREFERENCE_SCENARIOS) expect(s.turns.length, s.id).toBeGreaterThanOrEqual(2);
  });

  it("has no failure without a declared gap", () => {
    const unexpected = report.checks.filter(c => !c.pass && !c.knownGap).map(c => `[${c.track}] ${c.scenario} — ${c.name}: ${c.detail}`);
    expect(unexpected).toEqual([]);
    expect(report.unexpectedFailures).toBe(0);
  });

  it("a declared gap is a failure, counted as headroom", () => {
    for (const c of report.checks.filter(x => x.knownGap)) expect(c.pass, `${c.scenario} — ${c.name} passes: remove its knownGap`).toBe(false);
    for (const t of report.tracks) {
      const sub = report.checks.filter(c => c.track === t.track);
      expect(t.passed).toBe(sub.filter(c => c.pass).length);
      expect(t.knownGaps).toBe(sub.filter(c => !c.pass && c.knownGap).length);
    }
  });

  it("proof track: every surface verified and tampered, the ledger whole", () => {
    const proof = report.checks.filter(c => c.track === "proof");
    for (const s of ["proof-claim", "proof-decision-option", "proof-model-input", "proof-tool-card", "span-ledger", "wrong-regimen-atlantis", "negative-controls"]) {
      expect(proof.some(c => c.scenario === s && c.pass), s).toBe(true);
    }
  });
});
