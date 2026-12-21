import { describe, expect, it } from "vitest";
import { z } from "zod";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { composedInputs as her2Composed } from "@/data/reasoning/her2-residual/compositions";
import { composedInputs as hrposComposed } from "@/data/reasoning/hr-positive-cdk46/compositions";
import { RESIDUAL_GBRCA } from "@/data/reasoning/hr-positive-cdk46/situations";
import { composedInputs as tnbcComposed, COMPOSITION_HOLDER } from "@/data/reasoning/tnbc-residual/compositions";
import { RESIDUAL_AFTER_IO_NO_BRCA } from "@/data/reasoning/tnbc-residual/situations";
import { graph } from "@/lib/graph";
import { TIME_ORIGINS } from "@/lib/paper-result";
import {
  AssumptionRefSchema, cancerParentsFrom, COMPOSITION_ISSUE_CODES, compositionParts, CompositionSchema, doubtName, ENDPOINTS, OPERATOR_OBLIGATIONS,
  ProportionalHazardsCompositionSchema,
  type ArgumentData, type ArgumentGraph, type AssumptionRef, type Claim, type CompositionInput, type ModelInput,
} from "./argument";
import { logStandardError, Z95 } from "./interval-math";
import { traceLineage } from "./lineage";
import { SituationSchema } from "./situation";

/**
 * PHASE 1 OF THE COMPOSITION ALGEBRA (docs/proposals/10x-composition-algebra.md, section 8.1): the one operator that
 * exists, hardened. No operator is added here. Each test names the rule it holds and uses results the graph cites.
 */
const g = argumentGraph().setCancerParents(cancerParentsFrom(graph().kind("cancer")));
const inputOf = (id: string) => g.inputs.find(i => i.id === id)!;
const TNBC = inputOf("capecitabine-rcb2-efs-36m-composed");
const TDM1 = inputOf("her2-tdm1-effect-constant-by-rcb");
const TDXD = inputOf("her2-tdxd-effect-in-ypn0-operable");
const CDK = inputOf("hrpos-input-cdk46-after-olaparib-gbrca");
const EFFECTS_ADD: AssumptionRef = { claim: "hrpos-cdk46-after-olaparib-gbrca", assumption: "olaparib-and-cdk46-effects-add" };

function edit(base: ArgumentGraph, change: (d: ArgumentData) => void): ArgumentGraph {
  const d: ArgumentData = { claims: [...base.claims.values()], defeaters: [...base.defeaters], bindings: [...base.bindings.values()], cohorts: [...base.cohorts.values()], consumers: [...base.consumers], inputs: [...base.inputs] };
  change(d);
  return base.derive(d);
}
const variant = (of: ModelInput, change: (c: CompositionInput) => void): CompositionInput => {
  const c = structuredClone(of.composition!) as CompositionInput;
  change(c);
  return c;
};
const codes = (x: ArgumentGraph, c: CompositionInput) => x.composeEstimate(c).errors.map(e => e.code);
const one = (n: number) => n.toFixed(1);

describe("1. the four live compositions are what they were", () => {
  /** The schema as it stood before it became a member of a union, kept here so that "unchanged" is something a test can fail. */
  const Before = z.strictObject({
    estimand: z.strictObject({
      situation: SituationSchema, endpoint: z.enum(ENDPOINTS), timeOrigin: z.enum(TIME_ORIGINS),
      landmark: z.strictObject({ value: z.number().positive(), unit: z.enum(["months", "years"]) }),
    }),
    baseline: z.strictObject({ claim: z.string().min(1), result: z.string().min(1), group: z.string().min(1), via: z.array(AssumptionRefSchema).default([]) }),
    modifiers: z.array(z.strictObject({ claim: z.string().min(1), result: z.string().min(1), role: z.enum(["treatment-effect", "prognostic-factor"]), via: z.array(AssumptionRefSchema).default([]) })).default([]),
    operator: z.literal("proportional-hazards"),
  });
  const stored = [...tnbcComposed, ...her2Composed, ...hrposComposed];

  it("parses each stored composition to the same object, key for key", () => {
    expect(stored.map(i => i.id).sort()).toEqual([TNBC.id, TDM1.id, TDXD.id, CDK.id].sort());
    for (const i of stored) {
      const now = CompositionSchema.parse(i.composition), then = Before.parse(i.composition);
      expect(JSON.stringify(now), i.id).toBe(JSON.stringify(then));
      expect(JSON.stringify(ProportionalHazardsCompositionSchema.parse(i.composition)), i.id).toBe(JSON.stringify(then));
      expect(JSON.stringify(inputOf(i.id).composition), i.id).toBe(JSON.stringify(then));
    }
    // Still closed: an operator the union does not hold is refused, not read as proportional hazards.
    expect(CompositionSchema.safeParse({ ...stored[0]!.composition, operator: "bucher-indirect" }).success).toBe(false);
  });

  it("gives each the central figure, the range and the standing it had", () => {
    const was: [ModelInput, string, [string, string], string][] = [
      [TNBC, "85.1", ["75.7", "89.7"], "contested"],
      [TDM1, "66.5", ["47.0", "71.7"], "conditional"],
      [TDXD, "94.3", ["88.3", "95.9"], "contested"],
      [CDK, "87.3", ["80.0", "90.1"], "contested"],
    ];
    for (const [input, central, range, standing] of was) {
      const est = g.composeEstimate(input);
      expect(est.errors, input.id).toEqual([]);
      expect(one(est.central!), input.id).toBe(central);
      expect([one(est.range!.min), one(est.range!.max)], input.id).toEqual(range);
      expect(est.scenarios.every(s => ["fails-to", "ci-lower", "ci-upper"].includes(s.kind)), input.id).toBe(true);
      const s = g.inputStanding(input);
      expect(s.verdict, input.id).toBe(standing);
      expect(s.warnings, input.id).toEqual([]);
      expect(est.evaluation.status, input.id).toBe("estimated");
      if (est.evaluation.status === "estimated") expect(one(est.evaluation.estimate.percent), input.id).toBe(central);
    }
  });

  it("names every code the engine can return, once", () => {
    expect(new Set(COMPOSITION_ISSUE_CODES).size).toBe(COMPOSITION_ISSUE_CODES.length);
    for (const c of ["unbridged-gap", "treatment-already-given", "non-proportional-hazards", "surrogate-to-survival", "hazard-shape-unstated"] as const) expect(COMPOSITION_ISSUE_CODES).toContain(c);
  });
});

describe("2 and 3. a hazard ratio that does not hold across follow-up is not an exponent", () => {
  it("refuses KEYNOTE-177's progression-free ratio, which its publication reports as non-proportional", () => {
    const np = variant(TNBC, c => { c.modifiers = [{ claim: "mcrc-kn-pfs", result: "mcrc-kn-pfs", role: "treatment-effect", via: [] }]; });
    const est = g.composeEstimate(np);
    expect(est.valid).toBe(false);
    expect(est.central).toBeUndefined();
    expect(est.errors.filter(e => e.code === "non-proportional-hazards").map(e => [e.component, e.observed])).toEqual([["mcrc-kn-pfs", "non-proportional"]]);
    expect(est.evaluation.status).toBe("refused");
  });

  it("still refuses though the claim cites a restricted-mean companion that answers its own non-proportional doubt", () => {
    const claim = g.claims.get("mcrc-kn-pfs")!;
    const kinds = claim.evidence.map(l => (g.results.get(l.result!)?.result as { kind?: string } | undefined)?.kind);
    expect(kinds).toContain("restricted-mean-time");
    expect(g.doubts(claim).filter(d => doubtName(d).startsWith("non-proportional") && d.status === "open")).toEqual([]);
    // The companion makes the claim honest. It does not make one ratio valid across the whole of follow-up.
    expect(codes(g, variant(TNBC, c => { c.modifiers = [{ claim: "mcrc-kn-pfs", result: "mcrc-kn-pfs", role: "treatment-effect", via: [] }]; }))).toContain("non-proportional-hazards");
    // No assumption lifts it either.
    const holder = g.claims.get(COMPOSITION_HOLDER)!;
    const shaped = edit(g, d => {
      d.claims = d.claims.map(x => (x.id === holder.id ? { ...x, premises: [...x.premises, "mcrc-kn-pfs"], assumptions: [...x.assumptions!, { id: "test-shape", kind: "hazard-shape" as const, statement: "Test only.", from: ["mcrc-kn-pfs"], bridges: ["hazardShape"], carries: "hazard-shape" as const, failsTo: "unknown-direction" as const }] } : x));
    });
    const withShape = variant(TNBC, c => { c.modifiers = [{ claim: "mcrc-kn-pfs", result: "mcrc-kn-pfs", role: "treatment-effect", via: [{ claim: holder.id, assumption: "test-shape" }] }]; });
    expect(codes(shaped, withShape)).toContain("non-proportional-hazards");
  });

  it("refuses a ratio printed for one period of follow-up", () => {
    const late = variant(TNBC, c => { c.modifiers = [{ claim: "vaccine-late-effect-is-melanoma-evidence", result: "interpath-001-rfs-hr-after-6m-itt", role: "treatment-effect", via: [] }]; });
    const hit = g.composeEstimate(late).errors.filter(e => e.code === "time-specific-ratio");
    expect(hit.map(e => e.component)).toEqual(["interpath-001-rfs-hr-after-6m-itt"]);
    expect(hit[0]!.detail).toContain("6");
    expect(codes(g, late)).not.toContain("non-proportional-hazards");
  });

  /** The stored composition as it stood before Phase 1B named a hazard-shape assumption for its ratio. */
  const SHAPE = "create-x-ratio-constant-over-follow-up";
  const unshaped = variant(TNBC, c => { c.modifiers![0]!.via = c.modifiers![0]!.via!.filter(v => v.assumption !== SHAPE); });

  it("counts a ratio with no stated hazard shape and no assumption about it as a gap, without refusing", () => {
    const est = g.composeEstimate(unshaped);
    expect(est.errors).toEqual([]);
    expect(one(est.central!)).toBe("85.1");
    expect(est.evaluation.caps.map(x => [x.code, x.severity, x.component, x.key])).toEqual([["hazard-shape-unstated", "cap", "create-x-dfs-hr-tnbc", "hazardShape"]]);
  });

  it("names a hazard-shape assumption for each of the five ratios the live compositions use, carried from that ratio's own claim", () => {
    const named: string[] = [];
    for (const i of [TNBC, TDM1, TDXD, CDK]) {
      expect(g.composeEstimate(i).evaluation.caps, i.id).toEqual([]);
      for (const part of compositionParts(i.composition!).filter(x => x.role !== "baseline")) {
        const shapes = part.via.map(ref => ({ ref, a: g.claims.get(ref.claim)?.assumptions?.find(x => x.id === ref.assumption) })).filter(x => x.a?.kind === "hazard-shape");
        expect(shapes.map(x => [x.a!.from, x.a!.bridges, x.a!.carries, x.ref.claim]), part.result).toEqual([[[part.claim], ["hazardShape"], "hazard-shape", i.claim]]);
        named.push(part.result);
      }
    }
    expect(named).toEqual(["create-x-dfs-hr-tnbc", "katherine-idfs-hr-itt-2025", "db05-idfs-hr-itt", "olympia-idfs-hr-neoadjuvant-2026", "monarche-idfs-hr-nac-2022"]);
  });

  it("lets a hazard-shape assumption meet the obligation, and calls it stale when no composition names it", () => {
    expect(OPERATOR_OBLIGATIONS).toContain("hazardShape");
    const holder = g.claims.get(COMPOSITION_HOLDER)!;
    expect(holder.assumptions!.find(x => x.id === SHAPE)).toMatchObject({ kind: "hazard-shape", failsTo: "unknown-direction" });
    expect(g.assumptionAudit(holder.id)).toEqual([]);
    const est = g.composeEstimate(TNBC);
    expect(est.errors).toEqual([]);
    expect(est.evaluation.caps).toEqual([]);
    expect(one(est.central!)).toBe("85.1");
    const unnamed = edit(g, d => { d.inputs = d.inputs!.map(i => (i.id === TNBC.id ? { ...i, composition: unshaped as ModelInput["composition"] } : i)); });
    expect(unnamed.assumptionAudit(holder.id).map(x => [x.code, x.key])).toEqual([["stale-bridge", "hazardShape"]]);
  });
});

describe("4. no survival estimate from a recurrence ratio", () => {
  const os = variant(TDXD, c => { c.estimand.endpoint = "overall-survival"; });

  it("refuses an overall-survival estimand built on KATHERINE's and DESTINY-Breast05's invasive disease-free figures", () => {
    const hit = g.composeEstimate(os).errors.filter(e => e.code === "surrogate-to-survival");
    expect(hit.map(e => [e.component, e.observed, e.expected])).toEqual([
      ["baseline", "invasive-disease-free-survival", "overall-survival"],
      ["db05-idfs-hr-itt", "invasive-disease-free-survival", "overall-survival"],
    ]);
  });

  it("refuses whatever endpoint-equivalence assumption is supplied", () => {
    const holderId = TDXD.claim!;
    const bridged = edit(g, d => {
      d.claims = d.claims.map(x => (x.id === holderId ? { ...x, assumptions: [...x.assumptions!,
        { id: "test-idfs-reads-as-os", kind: "endpoint-equivalence" as const, statement: "Test only.", from: ["her2-tdxd-idfs-vs-tdm1"], bridges: ["endpoint"], carries: "relative-effect" as const, failsTo: "smaller-effect" as const },
        { id: "test-idfs-rate-reads-as-os", kind: "endpoint-equivalence" as const, statement: "Test only.", from: ["her2-tdm1-idfs-residual"], bridges: ["endpoint"], carries: "absolute-risk" as const, failsTo: "source-does-not-apply" as const },
      ] } : x));
    });
    const withBridge = variant(TDXD, c => {
      c.estimand.endpoint = "overall-survival";
      c.baseline.via!.push({ claim: holderId, assumption: "test-idfs-rate-reads-as-os" });
      c.modifiers![0]!.via!.push({ claim: holderId, assumption: "test-idfs-reads-as-os" });
    });
    const errors = bridged.composeEstimate(withBridge).errors;
    // The assumptions do bridge the endpoint gap; the crossing is refused all the same.
    expect(errors.filter(e => e.code === "unbridged-gap" && e.key === "endpoint")).toEqual([]);
    expect(errors.map(e => e.code)).toEqual(["surrogate-to-survival", "surrogate-to-survival"]);
  });

  it("leaves an estimand of the same family alone", () => {
    expect(codes(g, TDXD.composition!)).toEqual([]);
  });
});

describe("5 and 6. two treatments' ratios", () => {
  it("multiplies them only under an assumption on each that they may be", () => {
    const bare = variant(CDK, c => { for (const m of c.modifiers!) m.via = m.via!.filter(r => r.assumption !== EFFECTS_ADD.assumption); });
    const hit = g.composeEstimate(bare).errors.filter(e => e.code === "interaction-unidentified");
    expect(hit.map(e => e.component)).toEqual(["olympia-idfs-hr-neoadjuvant-2026", "monarche-idfs-hr-nac-2022"]);
    const half = variant(CDK, c => { c.modifiers![0]!.via = c.modifiers![0]!.via!.filter(r => r.assumption !== EFFECTS_ADD.assumption); });
    expect(g.composeEstimate(half).errors.filter(e => e.code === "interaction-unidentified").map(e => e.component)).toEqual(["olympia-idfs-hr-neoadjuvant-2026"]);
    // One treatment and a prognostic factor are not two treatments.
    expect(codes(g, TNBC.composition!)).toEqual([]);
  });

  it("reads the failure of 'the two effects multiply' once, as three named cases and no bound", () => {
    const failed = g.composeEstimate(CDK, { failed: [EFFECTS_ADD] });
    expect(failed.central).toBeUndefined();
    expect(failed.centralRange).toBeUndefined();
    expect(failed.evaluation.status).toBe("scenarios-only");
    if (failed.evaluation.status !== "scenarios-only") throw new Error("unreachable");
    expect(failed.evaluation.scenarios.map(s => [s.kind, s.components, one(s.value!), s.range])).toEqual([
      ["independence-fails", ["olympia-idfs-hr-neoadjuvant-2026"], "80.0", undefined],
      ["independence-fails", ["monarche-idfs-hr-nac-2022"], "81.1", undefined],
      ["independence-fails", ["olympia-idfs-hr-neoadjuvant-2026", "monarche-idfs-hr-nac-2022"], "87.3", undefined],
    ]);
    // Never the endocrine-alone rate: that reading took "the effects do not multiply" to mean "neither drug works".
    expect(failed.evaluation.scenarios.some(s => one(s.value!) === "70.9")).toBe(false);
  });

  it("whatIfFails reports those three cases for the planning input, with no range", () => {
    const model = decisionModels.find(m => m.id === "hr-positive-cdk46-adjuvant-decision")!;
    const report = g.whatIfFails(model, RESIDUAL_GBRCA, EFFECTS_ADD);
    const row = report.inputs.find(i => i.input === CDK.id)!;
    expect(row.after).toBe("assumption-failed");
    expect(one(row.composed!.before!)).toBe("87.3");
    expect(row.composed!.after).toBeUndefined();
    expect(row.composed!.range).toBeUndefined();
    expect(row.composed!.scenarios!.map(s => one(s.value!))).toEqual(["80.0", "81.1", "87.3"]);
    expect(row.changed).toBe(true);
  });

  it("still bounds a shared assumption that is about both ratios: neither holding in full across nodal burden", () => {
    const nodes: AssumptionRef = { claim: CDK.claim!, assumption: "olympia-and-monarche-ratios-hold-across-nodes" };
    const failed = g.composeEstimate(CDK, { failed: [nodes] });
    expect(failed.centralRange!.map(one)).toEqual(["70.9", "87.3"]);
    // And an assumption that fails to no effect still fixes a figure, as it did.
    const io: AssumptionRef = { claim: "capecitabine-effect-carries-over-after-io", assumption: "ratio-holds-after-io" };
    const tnbc = g.composeEstimate(TNBC, { failed: [io] });
    expect(one(tnbc.central!)).toBe("75.7");
    expect(tnbc.evaluation.status).toBe("estimated");
  });
});

describe("7. two ratios for one drug or one class are not two effects", () => {
  it("counts background as already given on either arm, never as the added treatment", () => {
    // Perturb copies only. These are double-counting probes, not edits to the trials.
    const c = TNBC.composition!;
    const withBackground = (result: string) => edit(g, data => {
      data.bindings = data.bindings.map(b => b.result === result ? { ...b, background: ["capecitabine"] } : b);
    });
    expect(codes(withBackground(c.baseline.result), c)).toContain("treatment-already-given");
    const both = edit(withBackground(c.baseline.result), data => {
      data.bindings = data.bindings.map(b => b.result === c.modifiers[0].result ? { ...b, background: ["capecitabine"] } : b);
    });
    expect(codes(both, c)).not.toContain("treatment-already-given");
  });

  it("refuses trastuzumab deruxtecan beside sacituzumab govitecan: one payload class", () => {
    const two = variant(TDXD, c => { c.modifiers!.push({ claim: "sacituzumab-metastatic-effect", result: "ascent-pfs-hr-brain-metastasis-negative", role: "treatment-effect", via: [] }); });
    const hit = g.composeEstimate(two).errors.filter(e => e.code === "mechanism-overlap");
    expect(hit.map(e => [e.component, e.observed])).toEqual([["ascent-pfs-hr-brain-metastasis-negative", "top1i-adc"]]);
  });

  it("refuses one drug's ratio counted twice, and leaves olaparib with abemaciclib alone", () => {
    const twice = variant(TDXD, c => { c.modifiers!.push({ ...c.modifiers![0]! }); });
    expect(g.composeEstimate(twice).errors.filter(e => e.code === "mechanism-overlap").map(e => e.observed)).toEqual(["trastuzumab-deruxtecan"]);
    expect(codes(g, CDK.composition!)).toEqual([]);
  });
});

describe("8. an assumption bridges only for the operand it carries from, on that operand's scale", () => {
  it("refuses a rate carried by a ratio's assumptions and a ratio by a rate's", () => {
    const swapped = variant(TNBC, c => { const b = c.baseline.via!; c.baseline.via = c.modifiers![0]!.via!; c.modifiers![0]!.via = b; });
    const errors = g.composeEstimate(swapped).errors;
    expect(errors.filter(e => e.code === "assumption-scale-mismatch").map(e => [e.component, e.observed, e.expected])).toContainEqual(["create-x-dfs-hr-tnbc", "absolute-risk", "relative-effect"]);
    expect(errors.filter(e => e.code === "assumption-source-mismatch").map(e => e.component)).toContain("baseline");
    // A refused assumption bridges nothing, so the gaps it was put there for are open again.
    expect(errors.some(e => e.code === "unbridged-gap" && e.component === "baseline")).toBe(true);
  });

  it("refuses an assumption borrowed from a claim that does not carry from this operand", () => {
    const borrowed: AssumptionRef = { claim: TDM1.claim!, assumption: "katherine-idfs-reads-as-rfs" };
    const v = variant(TNBC, c => { c.modifiers![0]!.via = [...c.modifiers![0]!.via!.filter(r => r.assumption !== "ratio-reads-as-efs"), borrowed]; });
    const errors = g.composeEstimate(v).errors;
    expect(errors.map(e => [e.code, e.component, e.key])).toEqual([
      ["assumption-source-mismatch", "create-x-dfs-hr-tnbc", undefined],
      ["unbridged-gap", "create-x-dfs-hr-tnbc", "endpoint"],
    ]);
    expect(errors[0]!.expected).toBe("capecitabine-dfs-residual-tnbc-without-io");
  });
});

describe("9. whose interval a scenario is", () => {
  it("gives the baseline's own interval as two cases where its publication prints one, and widens the evaluation's range to hold them", () => {
    // EMBRACA's 12-month overall survival on talazoparib, 71% (95% CI 66 to 76), as a baseline with nothing applied to it.
    const claim = g.claims.get("p142-em-os-12-claim")!;
    const alone: CompositionInput = {
      estimand: { situation: claim.situation, endpoint: "overall-survival", timeOrigin: "randomization", landmark: { value: 12, unit: "months" } },
      baseline: { claim: claim.id, result: "p142-em-os-12", group: "Talazoparib", via: [] }, modifiers: [], operator: "proportional-hazards",
    };
    const est = g.composeEstimate(alone);
    expect(est.errors).toEqual([]);
    expect(est.central).toBe(71);
    expect(est.range).toEqual({ min: 71, max: 71 });
    if (est.evaluation.status !== "estimated") throw new Error("unreachable");
    expect(est.evaluation.scenarios.map(s => [s.kind, s.end, s.components, s.levelPercent, s.value])).toEqual([
      ["baseline-interval", "lower", ["baseline"], 95, 66],
      ["baseline-interval", "upper", ["baseline"], 95, 76],
    ]);
    expect(est.evaluation.range).toEqual({ min: 66, max: 76 });
  });

  it("names a ratio's interval as that one ratio's, at the level its publication states", () => {
    const est = g.composeEstimate(TNBC);
    if (est.evaluation.status !== "estimated") throw new Error("unreachable");
    const own = est.evaluation.scenarios.filter(s => s.kind === "ratio-interval");
    expect(own.map(s => [s.end, s.levelPercent, one(s.value!)])).toEqual([["lower", 95, "89.7"], ["upper", 95, "78.5"]]);
    for (const s of own) expect(s.note).toContain("this one ratio");
    expect(est.evaluation.ratio).toBeUndefined();
  });

  it("gives two ratios one joint interval on the log scale, wider than either ratio moved alone", () => {
    // The worked composition with Lee's lymphovascular-invasion ratio beside CREATE-X's: two reports, two samples.
    const lvi: Claim = {
      ...g.claims.get(COMPOSITION_HOLDER)!, id: "test-lvi-ratio-carried", premises: ["residual-lvi-prognosis"], evidence: [], statement: "Test only.",
      assumptions: (["neoadjuvantImmunotherapy", "pathologicResponse", "endpoint", "timeOrigin"] as const).map((b, n) => ({ id: `lvi-bridge-${n}`, kind: "effect-homogeneity" as const, statement: "Test only.", from: ["residual-lvi-prognosis"], bridges: [b], carries: "relative-effect" as const, failsTo: "unknown-direction" as const })),
    };
    const G2 = edit(g, d => { d.claims.push(lvi); });
    const both = variant(TNBC, c => { c.modifiers!.push({ claim: "residual-lvi-prognosis", result: "lee-dfs-hr-lvi-residual-tnbc-adjusted", role: "prognostic-factor", via: lvi.assumptions!.map(a => ({ claim: lvi.id, assumption: a.id })) }); });
    const est = G2.composeEstimate(both);
    expect(est.errors).toEqual([]);
    if (est.evaluation.status !== "estimated") throw new Error("unreachable");
    const a = logStandardError({ estimate: 0.58, lower: 0.39, upper: 0.87, levelPercent: 95 }), b = logStandardError({ estimate: 3.379, lower: 2.217, upper: 5.151, levelPercent: 95 });
    if (!a.ok || !b.ok) throw new Error("unreachable");
    const se = Math.hypot(a.widened, b.widened);
    const ratio = est.evaluation.ratio!;
    expect(ratio.components).toEqual(["create-x-dfs-hr-tnbc", "lee-dfs-hr-lvi-residual-tnbc-adjusted"]);
    expect(ratio.product).toBeCloseTo(0.58 * 3.379, 12);
    expect(ratio.logSE).toBeCloseTo(se, 12);
    expect(ratio.lower).toBeCloseTo(0.58 * 3.379 * Math.exp(-Z95 * se), 12);
    const joint = est.evaluation.scenarios.filter(s => s.kind === "joint-ratio-interval").map(s => s.value!);
    const alone = est.evaluation.scenarios.filter(s => s.kind === "ratio-interval").map(s => s.value!);
    expect(joint).toHaveLength(2);
    expect(Math.max(...joint)).toBeGreaterThan(Math.max(...alone));
    expect(Math.min(...joint)).toBeLessThan(Math.min(...alone));
    expect(est.evaluation.range.min).toBeLessThanOrEqual(Math.min(...joint));
  });

  it("gives no joint interval where one cannot be rebuilt, and says why", () => {
    const est = g.composeEstimate(CDK);
    if (est.evaluation.status !== "estimated") throw new Error("unreachable");
    expect(est.evaluation.ratio).toBeUndefined();
    expect(est.evaluation.scenarios.some(s => s.kind === "joint-ratio-interval")).toBe(false);
    // OlympiA prints 0.648 (0.508 to 0.823): not the geometric centre of its own bounds at three decimal places.
    expect(est.evaluation.notes.map(x => [x.code, x.severity, x.component])).toEqual([
      ["shared-participants", "note", "monarche-idfs-hr-nac-2022"],
      ["ci-log-asymmetry", "note", "olympia-idfs-hr-neoadjuvant-2026"],
    ]);
    // The assumption both ratios share is read once, across both.
    const shared = est.evaluation.scenarios.find(s => s.assumption?.assumption === "olympia-and-monarche-ratios-hold-across-nodes")!;
    expect(shared.components).toEqual(["olympia-idfs-hr-neoadjuvant-2026", "monarche-idfs-hr-nac-2022"]);
    expect(shared.range!.map(one)).toEqual(["70.9", "87.3"]);
  });
});

describe("10. one accessor for a composition's shape", () => {
  it("lists the operands in order, with the assumptions on each", () => {
    expect(compositionParts(CDK.composition!).map(p => [p.component, p.role, p.claim, p.via.length])).toEqual([
      ["baseline", "baseline", "hrpos-abemaciclib-idfs-node-positive", 1],
      ["olympia-idfs-hr-neoadjuvant-2026", "treatment-effect", "olaparib-idfs-gbrca-residual-without-io", 3],
      ["monarche-idfs-hr-nac-2022", "treatment-effect", "hrpos-abemaciclib-idfs-residual-after-nac", 4],
    ]);
    // The stored form, where `via` and `modifiers` may be left out.
    expect(compositionParts({ estimand: TNBC.composition!.estimand, baseline: { claim: "a", result: "b", group: "g" }, operator: "proportional-hazards" }))
      .toEqual([{ component: "baseline", role: "baseline", claim: "a", result: "b", via: [], group: "g" }]);
  });

  it("is what lineage draws under a composed input", () => {
    for (const input of [TNBC, TDM1, TDXD, CDK]) {
      const tr = traceLineage(g, { kind: "model-input", inputId: input.id });
      const children = tr.root.children.map(n => (n.data as { claimId?: string }).claimId);
      expect(children, input.id).toEqual([input.claim, ...compositionParts(input.composition!).map(p => p.claim).filter(c => c !== input.claim)]);
    }
  });

  it("is what whatIfResolved and impactOfAssumption read", () => {
    const model = decisionModels.find(m => m.id === "tnbc-residual-adjuvant-decision")!;
    const key = "capecitabine-effect-carries-over-after-io/assumption/ratio-holds-after-io";
    const target = g.whatIfResolved(model, RESIDUAL_AFTER_IO_NO_BRCA, { assumptions: true }).find(t => t.kind === "assumption" && t.id === key)!;
    expect(target.inputs).toContain(TNBC.id);
    expect(g.impactOfAssumption(EFFECTS_ADD).composedInputs).toEqual([CDK.id]);
  });
});

describe("11. findings come back in one fixed order", () => {
  it("structure, identity, estimand, independence, hazard shape, whatever order the operands are in", () => {
    const broken = (reverse: boolean) => variant(TNBC, c => {
      c.estimand.landmark = { value: 5, unit: "years" };
      c.baseline.via = [{ claim: TDM1.claim!, assumption: "katherine-idfs-reads-as-rfs" }];
      c.modifiers!.push({ claim: "mcrc-kn-pfs", result: "mcrc-kn-pfs", role: "treatment-effect", via: [] });
      c.modifiers!.push({ claim: "no-such-claim", result: "no-such-result", role: "prognostic-factor", via: [] });
      if (reverse) c.modifiers!.reverse();
    });
    const order = ["missing-claim", "assumption-source-mismatch", "landmark-mismatch", "interaction-unidentified", "non-proportional-hazards"] as const;
    for (const reverse of [false, true]) {
      const got = codes(g, broken(reverse));
      for (const c of order) expect(got, c).toContain(c);
      const first = order.map(c => got.indexOf(c));
      expect(first, String(reverse)).toEqual([...first].sort((a, b) => a - b));
      expect(got.lastIndexOf("unbridged-gap")).toBeLessThan(got.indexOf("interaction-unidentified"));
    }
    for (const e of g.composeEstimate(broken(false)).errors) expect(e.severity).toBe("refuse");
  });
});
