import { describe, expect, it } from "vitest";
import type { DecisionGate } from "../../src/lib/reasoning/argument-schema";
import type { ProtocolSpec } from "../../src/lib/reasoning/protocol-spec";
import type { Value } from "./assemble";
import { assertReleasablePayload, buildTrialSpecRow, classifyValue, valueKey, type SpecFile } from "./export";

const REG_URL = "https://clinicaltrials.gov/study/NCT01234567";
const PAPER_URL = "https://pmc.ncbi.nlm.nih.gov/articles/PMC9999999/";

function fixture(): { specFile: SpecFile; values: Value[]; grades: Map<string, string> } {
  const spec: ProtocolSpec = {
    specId: "trial:demo-trial",
    origin: "authored",
    trialId: "demo-trial",
    studyLabel: "DEMO-1",
    nctId: "NCT01234567",
    authorityKind: "randomized-protocol",
    gateStrength: "trial-eligibility",
    fitness: { ageMin: 18, ecogMax: 1 },
    renal: { minCrCl: 60 },
    enrolled: { medianAge: 62 },
    diseaseGates: {
      otherCriteria: [
        { criterion: "Histologically confirmed breast cancer", requirement: "required" },
        { criterion: "Prior platinum chemotherapy", requirement: "excluded" },
      ],
    },
    sources: [
      { label: "ClinicalTrials.gov NCT01234567", url: REG_URL, text: "Minimum age: 18 Years", checkedOn: "2026-12-22", supports: ["fitness.ageMin"] },
      { label: "ClinicalTrials.gov NCT01234567", url: REG_URL, text: "ECOG performance status 0 or 1", checkedOn: "2026-12-22", section: "inclusion", supports: ["fitness.ecogMax"] },
      { label: "ClinicalTrials.gov NCT01234567", url: REG_URL, text: "Creatinine clearance >= 60 mL/min", checkedOn: "2026-12-22", section: "inclusion", supports: ["renal.minCrCl"] },
      { label: "PMID 12345678, full text", url: PAPER_URL, text: "Median age was 62 years", checkedOn: "2026-12-22", supports: ["enrolled.medianAge"] },
      { label: "ClinicalTrials.gov NCT01234567", url: REG_URL, text: "Histologically confirmed breast cancer", checkedOn: "2026-12-22", section: "inclusion", supports: ["diseaseGates.otherCriteria[0]"] },
      { label: "ClinicalTrials.gov NCT01234567", url: REG_URL, text: "Prior platinum chemotherapy", checkedOn: "2026-12-22", section: "exclusion", supports: ["diseaseGates.otherCriteria[1]"] },
    ],
  };

  const gate: DecisionGate = {
    id: "trial-gate-demo-trial",
    authorityKind: "randomized-protocol",
    gateStrength: "trial-eligibility",
    claimIds: ["claim-demo-1"],
    resultIds: ["res-demo-1"],
    specIds: ["trial:demo-trial"],
    branches: {
      met: "The patient satisfies this entry rule of DEMO-1.",
      unmet: "The patient would not have satisfied this entry rule of DEMO-1.",
    },
    reversalTriggers: [{ factKind: "organ-fitness", condition: { kind: "protocol", specId: "trial:demo-trial", path: "fitness.ecogMax" } }],
  };

  const values: Value[] = [
    { trialId: "demo-trial", path: "fitness.ageMin", value: 18, quote: "Minimum age: 18 Years", src: "registry", code: true },
    { trialId: "demo-trial", path: "fitness.ecogMax", value: 1, quote: "ECOG performance status 0 or 1", src: "registry" },
    { trialId: "demo-trial", path: "renal.minCrCl", value: 60, quote: "Creatinine clearance >= 60 mL/min", src: "registry" },
    { trialId: "demo-trial", path: "enrolled.medianAge", value: 62, quote: "Median age was 62 years", src: "paper" },
    { trialId: "demo-trial", path: "diseaseGates.otherCriteria[0]", value: { criterion: "Histologically confirmed breast cancer", requirement: "required" }, quote: "Histologically confirmed breast cancer", src: "registry", code: true },
    { trialId: "demo-trial", path: "diseaseGates.otherCriteria[1]", value: { criterion: "Prior platinum chemotherapy", requirement: "excluded" }, quote: "Prior platinum chemotherapy", src: "registry" },
    { trialId: "demo-trial", path: "gate", value: { pivotalRule: gate.reversalTriggers[0].condition, claims: ["Claim 1"] }, quote: "", src: "edition" },
  ];

  const grades = new Map<string, string>([
    [valueKey(values[0]), "OK"],
    [valueKey(values[1]), "OK"],
    [valueKey(values[2]), "P1"], // Audit-rejected
    [valueKey(values[3]), "OK"], // Paper-quoted model value: HELD even though audited OK!
    [valueKey(values[4]), "P2"], // Code-copied P2: releasable
    // values[5] deliberately omitted from grades -> ungraded ("missing") -> excluded!
    [valueKey(values[6]), "OK"],
  ]);

  return {
    specFile: {
      spec,
      gate,
      gaps: ["cardiac: no value read from the sources."],
      dropped: [{ field: "hepatic.childPugh", why: "quote is not verbatim in its source" }],
    },
    values,
    grades,
  };
}

describe("trial-specs export release rules", () => {
  it("classifies code-copied and registry-model OK/P2 as releasable, and holds paper or rejected values", () => {
    const base = { trialId: "t1", path: "fitness.ageMin", value: 18, quote: "q" };
    expect(classifyValue({ ...base, src: "registry", code: true }, "OK")).toBe("code-copied");
    expect(classifyValue({ ...base, src: "registry", code: true }, "P2")).toBe("code-copied");
    expect(classifyValue({ ...base, src: "registry" }, "OK")).toBe("registry-model");
    expect(classifyValue({ ...base, src: "registry" }, "P2")).toBe("registry-model");

    // Held: paper-quoted values are NEVER releasable regardless of grade or code flag.
    expect(classifyValue({ ...base, src: "paper" }, "OK")).toBe("held-paper-model");
    expect(classifyValue({ ...base, src: "paper" }, "P2")).toBe("held-paper-model");
    expect(classifyValue({ ...base, src: "paper" }, "P1")).toBe("held-paper-model");
    expect(classifyValue({ ...base, src: "paper", code: true }, "OK")).toBe("held-paper-model");

    // Rejected or ungraded: NEVER releasable.
    expect(classifyValue({ ...base, src: "registry", code: true }, "P1")).toBe("rejected-or-ungraded");
    expect(classifyValue({ ...base, src: "registry" }, "P1")).toBe("rejected-or-ungraded");
    expect(classifyValue({ ...base, src: "registry" }, "missing")).toBe("rejected-or-ungraded");
    expect(classifyValue({ ...base, src: "registry" }, undefined)).toBe("rejected-or-ungraded");

    // Gate: only when audited OK/P2.
    expect(classifyValue({ ...base, path: "gate", src: "edition" }, "OK")).toBe("gate");
    expect(classifyValue({ ...base, path: "gate", src: "edition" }, "P1")).toBe("rejected-or-ungraded");
  });

  it("exports only releasable values, excludes paper-quoted and P1/ungraded values, and records gaps", () => {
    const { specFile, values, grades } = fixture();
    const res = buildTrialSpecRow("demo-trial", "wave01", specFile, values, grades);
    expect(res.status).toBe("releasable");
    if (res.status !== "releasable") return;

    const { row, payload } = res;
    expect(row.codeValueCount).toBe(2);
    expect(row.modelValueCount).toBe(1);
    expect(row.heldValueCount).toBe(1);
    expect(row.rejectedValueCount).toBe(2);
    expect(row.hasGate).toBe(true);

    // Paper-quoted value (enrolled.medianAge) and its PMC source MUST be gone.
    expect(payload.spec.enrolled).toBeUndefined();
    expect(payload.spec.sources.every(s => s.url.startsWith("https://clinicaltrials.gov/"))).toBe(true);
    expect(JSON.stringify(payload)).not.toContain(PAPER_URL);
    expect(JSON.stringify(payload)).not.toContain("Median age was 62");

    // P1-rejected renal.minCrCl and ungraded otherCriteria[1] MUST be gone.
    expect(payload.spec.renal).toBeUndefined();
    expect(payload.spec.diseaseGates?.otherCriteria).toHaveLength(1);
    expect(JSON.stringify(payload)).not.toContain("Prior platinum chemotherapy");

    // Surviving values carry fillMethod, grade, and valid sourceIndex into spec.sources.
    expect(payload.values.map(v => [v.path, v.fillMethod, v.grade])).toEqual([
      ["fitness.ageMin", "code-copied", "OK"],
      ["fitness.ecogMax", "registry-model", "OK"],
      ["diseaseGates.otherCriteria[0]", "code-copied", "P2"],
    ]);

    // Gaps explain both original missing fields and held/excluded values.
    expect(payload.gaps).toContain("cardiac: no value read from the sources.");
    expect(payload.gaps.some(g => g.includes("1 paper-quoted model value held"))).toBe(true);
    expect(payload.gaps.some(g => g.includes("2 values excluded after audit"))).toBe(true);
  });

  it("drops a decision gate whose pivotal rule was paper-quoted or audit-rejected", () => {
    const { specFile, values, grades } = fixture();
    // Reject the pivotal rule fitness.ecogMax
    grades.set(valueKey(values[1]), "P1");
    const res = buildTrialSpecRow("demo-trial", "wave01", specFile, values, grades);
    expect(res.status).toBe("releasable");
    if (res.status !== "releasable") return;
    expect(res.row.hasGate).toBe(false);
    expect(res.payload.gate).toBeUndefined();
  });

  it("skips a trial when only paper-quoted or rejected values remain", () => {
    const { specFile, values, grades } = fixture();
    grades.set(valueKey(values[0]), "P1");
    grades.set(valueKey(values[1]), "P1");
    grades.set(valueKey(values[4]), "P1");
    const res = buildTrialSpecRow("demo-trial", "wave01", specFile, values, grades);
    expect(res.status).toBe("skipped");
    if (res.status === "skipped") {
      expect(res.reason).toBe("unlandable");
      expect(res.counts.heldPaperModel).toBe(1);
    }
  });

  it("assertReleasablePayload throws if a non-registry source ever leaks", () => {
    const { specFile, values, grades } = fixture();
    const res = buildTrialSpecRow("demo-trial", "wave01", specFile, values, grades);
    expect(res.status).toBe("releasable");
    if (res.status !== "releasable") return;
    const tampered = structuredClone(res.payload);
    tampered.spec.sources[0].url = PAPER_URL;
    expect(() => assertReleasablePayload(tampered)).toThrow(/non-registry source/);
  });
});
