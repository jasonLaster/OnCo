import { describe, expect, it } from "vitest";
import { protocolSpecsPilot } from "@/data/reasoning/protocol-specs-pilot";
import { ClaimSchema } from "./argument-schema";
import { DecisionGateSchema, decisionGateFor } from "./decision-gate";
import { classifyByPositivityRule, specPathValue, waveEnvelopeToSpec } from "./protocol-spec";

const specs = new Map(protocolSpecsPilot.map(s => [s.specId, s]));
const checked = decisionGateFor({ specs, claims: new Map(), results: new Map() });
const asp = specs.get("pilot:aspria")!;
const condition = { kind: "protocol", specId: asp.specId, path: "biomarkerGates[0]" };
const trigger = { factKind: "molecular-assay", condition, specimenOrVerification: asp.biomarkerGates![0].assay };
const gate = {
  id: "aspria-receptors", authorityKind: asp.authorityKind, gateStrength: asp.gateStrength,
  specIds: [asp.specId], reversalTriggers: [trigger],
  branches: { met: "Meets this entry criterion", unmet: "Outside this entry criterion" },
};

describe("decision gates", () => {
  it("keeps the two registry boundaries distinct at exactly 10%, with the other receptor held below the cut", () => {
    for (const specId of ["pilot:aspria", "pilot:ascent-05"]) {
      const spec = specs.get(specId)!;
      const parsed = checked.parse({
        ...gate, id: "receptors", specIds: [specId], authorityKind: spec.authorityKind,
        reversalTriggers: [{ factKind: "molecular-assay", condition: { ...condition, specId } }],
      });
      const c = parsed.reversalTriggers[0].condition;
      if (c.kind !== "protocol") throw new Error("Missing protocol criterion");
      expect(spec.sources.some(s => s.supports?.includes(c.path))).toBe(true);
      const marker = spec.biomarkerGates![0];
      expect(specPathValue(spec, c.path)).toBe(marker);
      expect(marker.requirement).toBe("required-negative");
      const classify = (v: number) => classifyByPositivityRule(marker.positivityRule!, v);
      expect([classify(9), classify(10)]).toEqual(["negative", specId === asp.specId ? "positive" : "negative"]);
    }
  });

  it("anchors residual disease, prior therapy and fitness to the cited ASPRIA criteria", () => {
    const reversalTriggers = [
      ["pathology-confirmation", "diseaseGates.residualDiseaseRule"],
      ["prior-exposure", "therapyRules[0]"],
      ["organ-fitness", "fitness.ecogMax"],
    ].map(([factKind, path]) => ({ factKind, condition: { ...condition, path } }));
    for (const t of reversalTriggers) expect(asp.sources.some(s => s.supports?.includes(t.condition.path))).toBe(true);
    expect(checked.parse({ ...gate, reversalTriggers }).reversalTriggers).toEqual(reversalTriggers);
  });

  it("preserves old claim shapes and rejects duplicate gate ids", () => {
    const claim = { id: "example", kind: "practice", situation: { cancer: "breast-cancer" }, statement: asp.summary };
    expect(ClaimSchema.parse(claim)).not.toHaveProperty("decisionGates");
    expect(ClaimSchema.parse({ ...claim, decisionGates: [gate] }).decisionGates).toEqual([checked.parse(gate)]);
    expect(ClaimSchema.safeParse({ ...claim, decisionGates: [gate, gate] }).success).toBe(false);
  });

  it.each([
    { unknown: true }, { id: " " }, { specIds: [] }, { specIds: [asp.specId, asp.specId] },
    { specIds: ["pilot:ascent-05"] }, { reversalTriggers: [] }, { reversalTriggers: [trigger, trigger] },
    { reversalTriggers: [{ ...trigger, specimenOrVerification: " " }] },
    { reversalTriggers: [{ ...trigger, condition: { ...condition, path: "summary" } }] },
    { branches: { met: "same", unmet: " same " } }, { gateStrength: "safety-contraindication" },
    { authorityKind: "regulatory-label" }, { authorityKind: "consensus-vote" },
  ])("rejects malformed, unsupported or non-reversing gates %j", patch => {
    expect(DecisionGateSchema.safeParse({ ...gate, ...patch }).success).toBe(false);
  });

  it("checks the edition, including plausible but wrong protocol authority or index", () => {
    for (const patch of [
      { claimIds: ["absent"] }, { resultIds: ["absent"] }, { specIds: [asp.specId, "absent"] },
      { authorityKind: "randomized-protocol" },
      { reversalTriggers: [{ ...trigger, condition: { ...condition, path: "biomarkerGates[99]" } }] },
    ]) {
      expect(DecisionGateSchema.safeParse({ ...gate, ...patch }).success).toBe(true);
      expect(checked.safeParse({ ...gate, ...patch }).success).toBe(false);
    }
  });

  it("requires a nonblank quote for the exact criterion or a real descendant", () => {
    const quote = asp.sources.find(s => s.supports?.includes(condition.path))!;
    const accepts = (supports?: string[], text = quote.text) => decisionGateFor({
      claims: new Map(), results: new Map(),
      specs: new Map([[asp.specId, { ...asp, sources: [{ ...quote, supports, text }] }]]),
    }).safeParse(gate).success;
    expect(accepts(["biomarkerGates[0].positivityRule"])).toBe(true);
    expect(accepts([condition.path], "  ")).toBe(false);
    expect(accepts()).toBe(false);
    for (const path of ["biomarkerGates[1]", "biomarkerGates[0].absent", "biomarkerGates[0]suffix", "fitness.ecogMax"]) {
      expect(accepts([path])).toBe(false);
    }
  });

  it("traces legacy ECOG support without assuming an adapted envelope recorded trial design", () => {
    const quote = asp.sources.find(s => s.supports?.includes("fitness.ecogMax"))!;
    const spec = waveEnvelopeToSpec({
      cohortId: "example", nctId: asp.nctId!, ecogMax: 1, enrolled: {},
      sources: [{ ...quote, supports: ["ecogMax"] }],
    }, "wave16-envelope");
    const validate = decisionGateFor({ claims: new Map(), results: new Map(), specs: new Map([[spec.specId, spec]]) });
    const legacy = { ...gate, specIds: [spec.specId], reversalTriggers: [{
      factKind: "organ-fitness", condition: { ...condition, specId: spec.specId, path: "fitness.ecogMax" },
    }] };
    expect(validate.parse(legacy).specIds).toEqual([spec.specId]);
    expect(validate.safeParse({ ...legacy, authorityKind: "regulatory-label", gateStrength: "label-indication" }).success).toBe(false);
  });

  it("admits a recommendation only with a matching source authority", () => {
    const spec = protocolSpecsPilot.find(s => s.authorityKind === "guideline")!;
    const recommendation = {
      ...gate, specIds: [spec.specId], authorityKind: spec.authorityKind, gateStrength: spec.gateStrength,
      reversalTriggers: [{ factKind: "staging-imaging", condition: {
        kind: "situation", dimension: "clinicalStage", met: ["I"], unmet: ["IV"],
      } }],
    };
    expect(checked.parse(recommendation).gateStrength).toBe("consensus-recommendation");
    expect(checked.safeParse({ ...recommendation, specIds: [], claimIds: ["example"] }).success).toBe(false);
    expect(checked.safeParse({ ...recommendation, specIds: [asp.specId] }).success).toBe(false);
  });

  it("requires disjoint known Situation values and evidence even without a protocol", () => {
    // Structural fixtures, no clinical recommendation.
    const predicate = { kind: "situation", dimension: "cnsMetastasisStatus", met: ["none"], unmet: ["active-untreated"] };
    const test = (patch: object, evidence: object = { claimIds: ["example"] }) => DecisionGateSchema.safeParse({
      ...gate, specIds: [], ...evidence, reversalTriggers: [{ factKind: "staging-imaging", condition: { ...predicate, ...patch } }],
    }).success;
    expect(test({})).toBe(true);
    expect(test({}, {})).toBe(false);
    for (const patch of [{ dimension: "unknown" }, { met: [] }, { met: ["none", "none"] }, { unmet: ["none"] }, { unmet: ["IV"] }, { path: "cns.policy" }]) {
      expect(test(patch)).toBe(false);
    }
    for (const [authorityKind, gateStrength] of [
      ["regulatory-label", "label-indication"], ["regulatory-label", "safety-contraindication"],
      ["guideline", "safety-contraindication"], ["consensus-vote", "consensus-recommendation"],
    ]) expect(test({}, { resultIds: ["example"], authorityKind, gateStrength })).toBe(false);
  });
});
