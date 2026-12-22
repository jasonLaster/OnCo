import { describe, expect, it } from "vitest";
import type { ProtocolSpec } from "../../src/lib/reasoning/protocol-spec";
import { order, without } from "./wave";

const source = (text: string, path: string) => ({ label: "ClinicalTrials.gov NCT00000001", url: "https://clinicaltrials.gov/study/NCT00000001", text, checkedOn: "2026-12-22", supports: [path] });
const spec = { specId: "trial:t", origin: "authored", trialId: "t", studyLabel: "T", authorityKind: "single-arm-protocol", gateStrength: "trial-eligibility",
  fitness: { ecogMax: 1 }, diseaseGates: { otherCriteria: ["a criterion", "b criterion", "c criterion"].map(criterion => ({ criterion, requirement: "required" })) },
  sources: [source("ECOG 0-1", "fitness.ecogMax"), ...["a", "b", "c"].map((c, i) => source(`${c} criterion`, `diseaseGates.otherCriteria[${i}]`))] } as unknown as ProtocolSpec;

describe("wave", () => {
  it("orders decision-aid trials, then trials with a paper, then the rest", () => {
    expect(order([{ id: "rest", pmids: [] }, { id: "paper", pmids: ["1"] }, { id: "aid", pmids: [] }], new Set(["aid"]))).toEqual(["aid", "paper", "rest"]);
  });
  it("cuts the failed values and keeps each source with its value", () => {
    const kept = without(spec, undefined, ["fitness.ecogMax", "diseaseGates.otherCriteria[0]"])!.spec;
    expect(kept.fitness).toBeUndefined();
    expect(kept.sources.map(s => [s.text, s.supports])).toEqual([["b criterion", ["diseaseGates.otherCriteria[0]"]], ["c criterion", ["diseaseGates.otherCriteria[1]"]]]);
  });
  it("drops the spec whose design failed", () => {
    expect(without(spec, undefined, ["authorityKind"])).toBeUndefined();
  });
});
