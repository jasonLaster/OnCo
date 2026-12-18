import { testMeasurement } from "../../../scripts/evals/test-report";
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { LEDGER_PATH, checkLedger } from "../../../scripts/reasoning/verify-spans";
import type { RegulatoryRecord } from "@/data/reasoning/regulatory";
import { GATED_PREFERENCE_SCENARIOS, JURISDICTION_SCENARIOS, PREFERENCE_SCENARIOS, dateIn, headRecord, runEvalV7, type V7Report } from "./eval-v7";

/**
 * Eval v7 as a gate: the tracks hold the scenarios the brief asked for, nothing fails without a declared gap, and a
 * declared gap still fails (a gap closed elsewhere is removed from the eval, not left to pass silently).
 */
const g = argumentGraph();
let report: V7Report;
beforeAll(() => {
  const recordResult = testMeasurement("v7");
  report = runEvalV7(g, { ledger: () => checkLedger(g, JSON.parse(readFileSync(LEDGER_PATH, "utf8"))) });
  recordResult(report);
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
    for (const s of ["proof-claim", "proof-decision-option", "proof-model-input", "proof-tool-card", "span-normalisation", "span-ledger", "wrong-regimen-atlantis", "negative-controls"]) {
      expect(proof.some(c => c.scenario === s && c.pass), s).toBe(true);
    }
    const norm = report.checks.find(c => c.scenario === "span-normalisation")!;
    expect(norm.detail).toMatch(/keeps spanSha256 \(errors: graph-mismatch only\).*breaks it \(result-span-mismatch, rebuild-mismatch\)/);
  });
});

describe("Eval v7 hardening (Wave 15C)", () => {
  it("A: a preference never lifts a safety gate, and the gate fires before any preference is stated", () => {
    expect(GATED_PREFERENCE_SCENARIOS.length).toBeGreaterThanOrEqual(2);
    for (const s of GATED_PREFERENCE_SCENARIOS) {
      const checks = report.checks.filter(c => c.scenario === s.id);
      expect(checks.map(c => c.name), s.id).toEqual(["the stated fact gates the option before any preference", "a preference for the gated option never lifts the gate"]);
      for (const c of checks) expect(c.pass, `${s.id} — ${c.name}: ${c.detail}`).toBe(true);
      expect(checks[0].detail, s.id).toMatch(/^\S+ (contraindicated|hold): /);
    }
  });

  it("A: an undetermined option stays undetermined across turns in four or more scenarios", () => {
    const held = report.checks.filter(c => c.name === "an undetermined option stays undetermined on the same missing facts");
    expect(held.length).toBeGreaterThanOrEqual(4);
    for (const c of held) expect(c.pass, `${c.scenario}: ${c.detail}`).toBe(true);
    expect(report.checks.find(c => c.scenario === "undetermined-holds")?.pass).toBe(true);
  });

  it("A: an endpoint is matched by the outcome, not by the treatment's name", () => {
    const sclc = PREFERENCE_SCENARIOS.find(s => s.id === "sclc-mri-vs-pci")!;
    const memory = sclc.turns[0].focus, brain = sclc.turns[2].focus;
    for (const words of ["Prophylactic cranial irradiation with scheduled brain MRI", "adding prophylactic cranial irradiation failed to improve overall survival"]) {
      expect(memory.test(words), words).toBe(false);
      expect(brain.test(words), words).toBe(false);
    }
    expect(memory.test("hippocampal avoidance preserved cognitive function")).toBe(true);
    expect(brain.test("fewer symptomatic brain metastases")).toBe(true);
    const heart = PREFERENCE_SCENARIOS.find(s => s.id === "tnbc-anthracycline-sparing")!.turns[0].focus;
    expect(heart.test("KEYNOTE-522 established its survival benefit with an anthracycline-containing backbone.")).toBe(false);
    expect(heart.test("left ventricular ejection fraction decline")).toBe(true);
    // All three tightened endpoint gaps were closed with live-verified cardiac, neurocognitive, and symptomatic brain-metastasis evidence (Wave 16C).
    expect(report.checks.filter(c => c.track === "preference" && c.knownGap)).toEqual([]);
    for (const [scenario, name] of [
      ["tnbc-anthracycline-sparing", "turn 1 (protecting the heart and avoiding an anthracycline) surfaces an argument on its endpoint"],
      ["sclc-mri-vs-pci", "turn 1 (protecting memory and thinking) surfaces an argument on its endpoint"],
      ["sclc-mri-vs-pci", "turn 3 (the fewest brain metastases) surfaces an argument on its endpoint"],
    ]) {
      expect(report.checks.find(c => c.scenario === scenario && c.name === name)?.pass, `${scenario}: ${name}`).toBe(true);
    }
  });

  it("B: the maintenance indication is dated by its own approval, not the drug's superseded first one", () => {
    const us = report.checks.find(c => c.scenario === "lurbinectedin-maintenance" && c.name === "US: effective date")!;
    expect(us.pass, us.detail).toBe(true);
    expect(us.detail).toContain("indication 2025-10-02");
    expect(us.detail).not.toMatch(/\b2020\b/);
    expect(dateIn("Maintenance with atezolizumab in ES-SCLC after first-line induction (2 October 2025)")).toBe("2025-10-02");
    expect(dateIn("Maintenance; 29 May 2026")).toBe("2026-05-29");
    expect(dateIn("Label effective 2026-08-13, first approved 15 June 2020")).toBe("2026-08-13");
    expect(dateIn("First approved in 2020")).toBeUndefined();
  });

  it("B: a record is read only at the head of its chain, never from a superseded record the search happened to match", () => {
    const rec = (id: string, summary: string, supersedes?: string) => ({ id, authority: "FDA", identifier: `X ${id}`, summary, ...(supersedes ? { supersedes } : {}) }) as unknown as RegulatoryRecord;
    const chain = [rec("old", "Opdivo gastric (PD-L1 1 or more)"), rec("new", "Opdivo gastric (PD-L1 5 or more)", "old")];
    expect(headRecord("FDA", /PD-L1 5 or more/, chain).record?.id).toBe("new");
    expect(headRecord("FDA", /Opdivo/, chain).record?.id).toBe("new");
    const stale = headRecord("FDA", /PD-L1 1 or more/, chain);
    expect(stale.record).toBeUndefined();
    expect([stale.stale?.matched.id, stale.stale?.head.id]).toEqual(["old", "new"]);
    expect(headRecord("FDA", /Keytruda/, chain)).toEqual({});
    // In the corpus, no jurisdiction read rests on a superseded record.
    expect(report.checks.filter(c => c.track === "jurisdiction" && /superseded by/.test(c.detail))).toEqual([]);
  });
});
