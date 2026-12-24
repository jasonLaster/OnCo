import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { composedInputs, COMPOSITION_HOLDER } from "@/data/reasoning/tnbc-residual/compositions";
import { RESIDUAL_AFTER_IO_NO_BRCA, RESIDUAL_WITHOUT_IO } from "@/data/reasoning/tnbc-residual/situations";
import { graph } from "@/lib/graph";
import {
  allowedNumbers, ArgumentGraph, cancerParentsFrom, ClaimSchema, DefeaterSchema, ModelInputSchema, statementNumbers,
  type ArgumentData, type AssumptionRef, type Claim, type CompositionInput, type Defeater, type ModelInput,
} from "./argument";
import { traceLineage, walkLineage } from "./lineage";
import { directCitationGrade, GRADE_TIERS, type GradeTier } from "./reasoner";
import { legacyTranslationClaims, withoutAssumption } from "./transferability";
import { compareOptionsForBoard } from "./tumor-board";

/**
 * Typed transferability assumptions, worked on the triple-negative residual-disease slice (docs/TRANSFERABILITY-ASSUMPTIONS.md).
 *
 * Worked example 1: the translation that carries capecitabine's effect past neoadjuvant pembrolizumab names its
 * assumption, typed, and the open defeater that no trial has tested it is aimed at that assumption.
 * Worked example 2: KEYNOTE-522's 36-month RCB-II rate composed with CREATE-X's hazard ratio, with every scenario.
 */
const g = argumentGraph().setCancerParents(cancerParentsFrom(graph().kind("cancer")));
const CARRIES = "capecitabine-effect-carries-over-after-io";
const RATIO_AFTER_IO: AssumptionRef = { claim: CARRIES, assumption: "ratio-holds-after-io" };
const tierIndex = (t: GradeTier) => (t === "untested" ? GRADE_TIERS.length : GRADE_TIERS.indexOf(t));
const model = decisionModels.find(m => m.id === "tnbc-residual-adjuvant-decision")!;

function dataOf(x: ArgumentGraph): ArgumentData {
  return { claims: [...x.claims.values()], defeaters: [...x.defeaters], bindings: [...x.bindings.values()], cohorts: [...x.cohorts.values()], consumers: [...x.consumers], inputs: [...x.inputs] };
}
function edit(base: ArgumentGraph, change: (d: ArgumentData) => void): ArgumentGraph {
  const d = dataOf(base);
  change(d);
  return base.derive(d);
}
/** The live graph already includes the worked composition's holder claim and composed input. */
const G = g;
const input = g.inputs.find(i => i.id === composedInputs[0]!.id)!;
const comp = input.composition!;

/** A composition that differs from the worked one by `change`. */
const variant = (change: (c: CompositionInput) => void): CompositionInput => {
  const c = structuredClone(comp) as CompositionInput;
  change(c);
  return c;
};
const resolved = (d: Defeater): Defeater => ({ ...d, status: "resolved", resolution: { statement: "Test only: answered.", basis: d.basis } });

describe("schema: typed assumptions are additive", () => {
  it("parses a claim without assumptions exactly as before: no key is added", () => {
    const parsed = ClaimSchema.parse({ id: "x", statement: "S.", kind: "effect", situation: { cancer: "breast-cancer" } });
    expect("assumptions" in parsed).toBe(false);
    const input = ModelInputSchema.parse({ id: "i", use: "u", label: "l", basis: "judgment", note: "n" });
    expect("composition" in input).toBe(false);
    const typedClaims = [...g.claims.values()].filter(c => c.assumptions !== undefined);
    expect(typedClaims.length).toBeGreaterThanOrEqual(80);
    expect(typedClaims.map(c => c.id)).toContain(CARRIES);
    for (const c of g.claims.values()) {
      if (c.assumptions === undefined) expect("assumptions" in c).toBe(false);
    }
    const liveComposed = g.inputs.filter(i => i.composition !== undefined);
    expect(liveComposed.map(i => i.id).sort()).toEqual([
      "capecitabine-rcb2-efs-36m-composed",
      "her2-tdm1-effect-constant-by-rcb",
      "her2-tdxd-effect-in-ypn0-operable",
      "hrpos-input-cdk46-after-olaparib-gbrca",
    ]);
    for (const ci of liveComposed) {
      const est = g.composeEstimate(ci);
      expect(est.valid, ci.id).toBe(true);
      expect(est.errors, ci.id).toEqual([]);
      expect(g.inputStanding(ci).verdict, ci.id).not.toBe("composition-invalid");
      expect(g.inputStanding(ci).verdict, ci.id).not.toBe("unsourced-value");
    }
  });

  it("refuses a claim that states its assumption both as a sentence and typed", () => {
    const typed = g.claims.get(CARRIES)!;
    expect(ClaimSchema.safeParse({ ...typed, assumption: "Both." }).success).toBe(false);
    expect(ClaimSchema.safeParse(typed).success).toBe(true);
  });

  it("lets a defeater aim at one typed assumption, and indexes it under the claim", () => {
    const d = g.defeaters.find(x => x.id === "capecitabine-after-io-extrapolation-untested")!;
    expect(d.target).toEqual(RATIO_AFTER_IO);
    expect(DefeaterSchema.safeParse(d).success).toBe(true);
    expect(g.defeatersOn(CARRIES).map(x => x.id)).toContain(d.id);
  });
});

describe("advisory transferability on both sides of the decision", () => {
  const option = "opt-tnbc-adjuvant-capecitabine";
  const source = "capecitabine-dfs-residual-tnbc-without-io";
  it("keeps the comparison and board verdicts while distinguishing the translation from its source", () => {
    const comparison = g.compareOptions(model, RESIDUAL_AFTER_IO_NO_BRCA);
    const cap = comparison.options.find(o => o.id === option)!;
    for (const side of ["for", "against"] as const) {
      expect(cap.transferability[side].map(a => a.claim)).toEqual(cap[side].map(a => a.claim));
    }
    expect(cap.transferability.for).toContainEqual({ claim: source, kind: "unbridged", gaps: ["neoadjuvantImmunotherapy"] });
    expect(cap.transferability.for).toContainEqual({ claim: CARRIES, kind: "bridged", assumptions: [
      { ...RATIO_AFTER_IO, status: "contested", failsTo: "no-effect" },
      { claim: CARRIES, assumption: "dfs-benefit-points-to-survival", status: "unchallenged", failsTo: "source-does-not-apply" },
    ] });
    expect(cap.transferability.against).toContainEqual({ claim: "capecitabine-plus-pembrolizumab-toxicity", kind: "direct" });
    // Owner 23 Dec 2026 side-effect verdict rule + Edition 70 burden-limiting safetyProfile on
    // capecitabine-plus-pembrolizumab-toxicity: discomfort/burden-limiting toxicity stays advisory rather than
    // contesting benefit, so the option's verdict is "uncertain" (from the open extrapolation defeater).
    expect(cap).toMatchObject({ verdict: "uncertain", dominatedBy: [] });
    expect(comparison.ranking.slice(0, 2)).toEqual(["opt-tnbc-adjuvant-pembrolizumab", option]);
    const board = compareOptionsForBoard(g, model, RESIDUAL_AFTER_IO_NO_BRCA);
    expect(board.options.find(o => o.id === option)).toMatchObject({ transferability: cap.transferability, verdict: "uncertain", dominatedBy: [] });
    expect(board.strata[0]).toContain(option);
  });

  it("does not use a bridge in reverse when the patient matches the source", () => {
    const cap = g.compareOptions(model, RESIDUAL_WITHOUT_IO).options.find(o => o.id === option)!;
    expect(cap.transferability.for).toContainEqual({ claim: source, kind: "direct" });
    expect(cap.transferability.for).toContainEqual({ claim: CARRIES, kind: "unbridged", gaps: ["neoadjuvantImmunotherapy"] });
  });
});

describe("worked example 1: capecitabine carried past neoadjuvant pembrolizumab", () => {
  it("types the assumption, bridges every difference from both premises, and leaves no bridge over nothing", () => {
    const c = g.claims.get(CARRIES)!;
    expect(c.assumption).toBeUndefined();
    const a = c.assumptions!.find(x => x.id === "ratio-holds-after-io")!;
    expect(a).toMatchObject({ kind: "effect-homogeneity", carries: "relative-effect", failsTo: "no-effect", bridges: ["neoadjuvantImmunotherapy"],
      untestedPer: "no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab" });
    expect(g.premiseTransferGaps(c, "capecitabine-os-residual-tnbc-without-io").map(x => [x.key, x.serious])).toEqual([["neoadjuvantImmunotherapy", true]]);
    expect(g.premiseTransferGaps(c, "capecitabine-dfs-residual-tnbc-without-io").map(x => x.key).sort()).toEqual(["endpoint", "neoadjuvantImmunotherapy"]);
    expect(g.assumptionAudit(CARRIES)).toEqual([]);
  });

  it("is contested by the open defeater that no trial has tested it", () => {
    expect(g.assumptionStatus(RATIO_AFTER_IO)).toBe("contested");
    expect(g.assumptionStatus({ claim: CARRIES, assumption: "dfs-benefit-points-to-survival" })).toBe("unchallenged");
    const s = g.standing(CARRIES);
    expect(s.assumption).toBe(true);
    expect(s.assumptions?.map(x => [x.id, x.status])).toEqual([["ratio-holds-after-io", "contested"], ["dfs-benefit-points-to-survival", "unchallenged"]]);
    // A claim with none keeps its standing's shape.
    expect("assumptions" in g.standing("capecitabine-dfs-residual-tnbc-without-io")).toBe(false);
  });

  it("grades the typed route two steps for the serious, contested assumption, and keeps the claim's tier", () => {
    const gr = g.gradeClaim(CARRIES);
    expect(gr.tier).toBe("very-low");
    // The evidence route wins; the route through premises is recorded beside it.
    const route = g.gradeClaim(CARRIES).ledger.find(e => e.reason.startsWith("the route through premises"));
    expect(route).toBeDefined();
    // Every typed entry is keyed by its assumption, and the defeater aimed at it is not counted again.
    for (const e of gr.ledger.filter(x => x.steps > 0)) expect(e.keys).not.toContain("capecitabine-after-io-extrapolation-untested");
  });

  it("reports what would move if the assumption failed", () => {
    const impact = g.impactOfAssumption(RATIO_AFTER_IO, decisionModels);
    expect(impact.claims[0]).toBe(CARRIES);
    expect(impact.cards).toContain("tnbc-after-chemotherapy#capecitabine");
    expect(impact.options).toContain("tnbc-residual-adjuvant-decision/opt-tnbc-adjuvant-capecitabine");
    expect(impact.defeaters).toEqual(["capecitabine-after-io-extrapolation-untested"]);
    expect(G.impactOfAssumption(RATIO_AFTER_IO).composedInputs).toEqual([input.id]);
    expect(G.assumptionsUnder(COMPOSITION_HOLDER).map(a => `${a.ref.claim}/${a.ref.assumption}`)).toContain(`${CARRIES}/ratio-holds-after-io`);
  });

  it("whatIfFails: removing ratio-holds-after-io drops the route through the trials without immunotherapy", () => {
    const report = G.whatIfFails(model, RESIDUAL_AFTER_IO_NO_BRCA, RATIO_AFTER_IO);
    expect(report.failsTo).toBe("no-effect");
    const after = withoutAssumption(G, RATIO_AFTER_IO);
    const edited = after.claims.get(CARRIES)!;
    // Both premises the assumption carried from go; the endpoint assumption, which carried only from one of them, goes too.
    expect(edited.premises).toEqual(["no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab"]);
    expect(edited.assumptions).toBeUndefined();
    expect(after.defeaters.some(d => d.id === "capecitabine-after-io-extrapolation-untested")).toBe(false);
    // The translation still stands on its own retrospective lines: very low before and after.
    expect(report.claims.find(c => c.claim === CARRIES)).toEqual({ claim: CARRIES, before: "very-low", after: "very-low", changed: false });
    // The composed figure falls back to KEYNOTE-522's rate: capecitabine adds nothing.
    const row = report.inputs.find(i => i.input === input.id)!;
    expect(row.before).toBe("contested");
    expect(row.after).toBe("assumption-failed");
    expect(row.composed!.before!.toFixed(1)).toBe("85.1");
    expect(row.composed!.after!.toFixed(1)).toBe("75.7");
    // The holder can no longer inherit the bridge across neoadjuvant immunotherapy.
    expect(after.assumptionAudit(COMPOSITION_HOLDER).filter(x => x.code === "unbridged-gap").map(x => `${x.premise}:${x.key}`))
      .toEqual(["capecitabine-dfs-residual-tnbc-without-io:neoadjuvantImmunotherapy"]);
    // Every option is reported with its standing before and after.
    expect(report.options.map(o => o.option).sort()).toEqual(model.options.map(o => o.id).sort());
    for (const o of report.options) expect(o.changed).toBe(JSON.stringify(o.before) !== JSON.stringify(o.after));
  });

  it("whatIfResolved names the contested assumption only when asked", () => {
    const key = `${CARRIES}/assumption/ratio-holds-after-io`;
    expect(g.whatIfResolved(model, RESIDUAL_AFTER_IO_NO_BRCA).some(t => t.kind === "assumption")).toBe(false);
    const withAssumptions = g.whatIfResolved(model, RESIDUAL_AFTER_IO_NO_BRCA, { assumptions: true });
    const target = withAssumptions.find(t => t.kind === "assumption" && t.id === key)!;
    expect(target).toBeDefined();
    expect(target.claims).toContain(CARRIES);
    expect(target.options).toContain("opt-tnbc-adjuvant-capecitabine");
    // The defeater entries are unchanged by asking.
    expect(withAssumptions.filter(t => t.kind !== "assumption")).toEqual(g.whatIfResolved(model, RESIDUAL_AFTER_IO_NO_BRCA));
  });

  it("traces each typed assumption as a node of the claim's lineage, with nothing broken", () => {
    const tr = traceLineage(g, { kind: "claim", claimId: CARRIES });
    const nodes = walkLineage(tr.root).filter(n => n.data.kind === "assumption").map(n => n.data as { assumptionId: string; status: string });
    expect(nodes.map(n => [n.assumptionId, n.status])).toEqual([["ratio-holds-after-io", "contested"], ["dfs-benefit-points-to-survival", "unchallenged"]]);
    expect(tr.summary.broken).toEqual([]);
    const root = tr.root.data as { assumption?: string };
    expect(root.assumption).toContain("No randomized result tests this");
  });
});

describe("the rules a typed assumption is held to", () => {
  const carries = g.claims.get(CARRIES)!;
  const withClaim = (c: Claim) => edit(g, d => { d.claims = d.claims.map(x => (x.id === c.id ? c : x)); });

  it("fails closure when a difference is left unbridged", () => {
    const bare = withClaim({ ...carries, assumptions: carries.assumptions!.filter(a => a.id !== "dfs-benefit-points-to-survival") });
    expect(bare.assumptionAudit(CARRIES).map(x => [x.code, x.premise, x.key])).toEqual([["unbridged-gap", "capecitabine-dfs-residual-tnbc-without-io", "endpoint"]]);
  });

  it("flags a bridge over a dimension on which nothing differs", () => {
    const stale = withClaim({ ...carries, assumptions: carries.assumptions!.map(a => (a.id === "ratio-holds-after-io" ? { ...a, bridges: [...a.bridges, "germlineBrca"] } : a)) });
    expect(stale.assumptionAudit(CARRIES).map(x => [x.code, x.key])).toEqual([["stale-bridge", "germlineBrca"]]);
  });

  it("resolves premises, warrants, the untested record and defeater targets", () => {
    const bad = withClaim({ ...carries, assumptions: carries.assumptions!.map(a => (a.id === "ratio-holds-after-io"
      ? { ...a, from: [...a.from, "pembrolizumab-efs-rcb2"], warrant: [CARRIES, "no-such-claim"], untestedPer: "capecitabine-dfs-residual-tnbc-without-io" } : a)) });
    const codes = bad.assumptionAudit(CARRIES).map(x => x.code).sort();
    expect(codes).toEqual(["not-a-premise", "self-warrant", "unknown-warrant", "untested-not-absence"]);
    const dangling = edit(g, d => { d.defeaters = d.defeaters.map(x => (x.id === "capecitabine-after-io-extrapolation-untested" ? { ...x, target: { claim: CARRIES, assumption: "no-such-assumption" } } : x)); });
    expect(dangling.assumptionAudit(CARRIES).map(x => x.code)).toEqual(["unknown-target"]);
  });

  it("raises an open absolute-transported doubt when a ratio's assumption carries a landmark rate", () => {
    // Give the disease-free survival premise CREATE-X's rates, and have the translation restate one of them.
    const G2 = edit(g, d => {
      d.claims = d.claims.map(x => x.id === "capecitabine-dfs-residual-tnbc-without-io"
        ? { ...x, evidence: [...x.evidence, { result: "create-x-dfs-rate-tnbc", direction: "supports", inference: "randomized-subgroup", applicability: {} }] }
        : x.id === CARRIES ? { ...x, statement: `${x.statement} Test only: 69.8% disease-free.` } : x);
    });
    // Both assumptions carry from that premise on a relative scale, and each is named.
    const doubts = G2.doubts(G2.claims.get(CARRIES)!).filter(x => x.key.endsWith("/absolute-transported"));
    expect(doubts.map(x => [x.key, x.status])).toEqual([
      [`${CARRIES}/assumption/ratio-holds-after-io/absolute-transported`, "open"],
      [`${CARRIES}/assumption/dfs-benefit-points-to-survival/absolute-transported`, "open"],
    ]);
    expect(G2.assumptionAudit(CARRIES).map(x => x.code)).toContain("absolute-transported");
    expect(g.doubts(carries).some(x => x.key.endsWith("/absolute-transported"))).toBe(false);
  });
});

describe("grading a typed translation", () => {
  // KEYNOTE-522's whole-trial overall survival claim: high, no defeaters, one randomized line.
  const P = g.claims.get("pembrolizumab-os-5y-whole-trial")!;
  const T: Claim = {
    ...P, id: "test-typed-translation", kind: "translation", evidence: [], premises: [P.id], statement: "Test only.",
    outcome: { endpoint: "event-free-survival" },
    assumptions: [{ id: "os-reads-as-efs", kind: "endpoint-equivalence", statement: "Test only.", from: [P.id], bridges: ["endpoint"], carries: "relative-effect", failsTo: "smaller-effect" }],
  };
  const ref = { claim: T.id, assumption: "os-reads-as-efs" };
  const objection: Defeater = { id: "test-objection", target: ref, kind: "undercutting", statement: "Test only: an objection.", basis: { claim: P.id }, status: "open" };
  const withT = (defeaters: Defeater[] = []) => edit(g, d => { d.claims.push(T); d.defeaters.push(...defeaters); });

  it("lowers one step for a non-serious bridge, two while it is contested, and is restored when the defeater is resolved", () => {
    expect(g.gradeClaim(P.id).tier).toBe("high");
    const plain = withT();
    expect(plain.assumptionAudit(T.id)).toEqual([]);
    expect(plain.gradeClaim(T.id).tier).toBe("moderate");
    const contested = withT([objection]);
    expect(contested.assumptionStatus(ref)).toBe("contested");
    const gr = contested.gradeClaim(T.id);
    expect(gr.tier).toBe("low");
    expect(gr.ledger.find(e => e.keys.includes(`${T.id}/assumption/os-reads-as-efs`))).toMatchObject({ domain: "indirectness", steps: 2, status: "open" });
    // The defeater is counted with the assumption, never a second time as an indirectness defeater of the claim.
    expect(gr.ledger.filter(e => e.keys.includes("test-objection") && e.steps > 0)).toEqual([]);
    expect(withT([resolved(objection)]).gradeClaim(T.id).tier).toBe("moderate");
    expect(withT([{ ...objection, status: "residual" }]).gradeClaim(T.id).tier).toBe("moderate");
  });

  it("never grades a typed translation above citing its premises' lines directly", () => {
    // The premise does not restrict germline BRCA; its line, made to measure people without a variant, differs from a
    // translation to carriers. Through the premise the gap is a broader population (one step); cited directly it is
    // another population (two). The typed route must take the direct floor.
    const lineResult = P.evidence.find(l => l.result)!.result!;
    const carriers: Claim = { ...T, id: "test-typed-carriers", outcome: P.outcome, situation: { ...P.situation, germlineBrca: ["pathogenic-variant"] },
      assumptions: [{ id: "ratio-holds-in-carriers", kind: "effect-homogeneity", statement: "Test only.", from: [P.id], bridges: ["germlineBrca"], carries: "relative-effect", failsTo: "unknown-direction" }] };
    const G3 = edit(g, d => {
      d.claims.push(carriers);
      d.bindings = d.bindings.map(b => (b.result === lineResult ? { ...b, population: { ...(b.population as object), germlineBrca: ["no-variant"] } as unknown as typeof b.population } : b));
    });
    expect(G3.gradeClaim(P.id).tier).toBe("high");
    expect(G3.assumptionAudit(carriers.id)).toEqual([]);
    const direct = directCitationGrade(G3, G3.claims.get(carriers.id)!)!;
    expect(direct.tier).toBe("low");
    const gr = G3.gradeClaim(carriers.id);
    expect(gr.tier).toBe("low");
    expect(gr.ledger.some(e => e.reason.startsWith("no more certain than citing its premises' lines directly"))).toBe(true);
    // And across every typed claim, live and worked.
    for (const x of [G3, G]) for (const c of x.claims.values()) {
      if (!c.assumptions?.length) continue;
      const floor = directCitationGrade(x, c);
      if (floor && floor.tier !== "untested") expect(tierIndex(x.gradeClaim(c.id).tier), c.id).toBeGreaterThanOrEqual(tierIndex(floor.tier));
    }
  });

  it("whatIfFails reports the tier the claim falls to when its only route is removed", () => {
    const report = withT().whatIfFails(model, RESIDUAL_AFTER_IO_NO_BRCA, ref);
    expect(report.claims.find(c => c.claim === T.id)).toEqual({ claim: T.id, before: "moderate", after: "untested", changed: true });
  });
});

describe("worked example 2: a composed estimate for RCB-II after pembrolizumab, with capecitabine", () => {
  it("adds a holder claim whose assumptions close every gap and whose statement states only carried figures", () => {
    expect(G.assumptionAudit()).toEqual([]);
    const holder = G.claims.get(COMPOSITION_HOLDER)!;
    const ok = allowedNumbers(G, holder);
    expect(statementNumbers(holder.statement, G.trialNames()).filter(n => !ok.has(String(n)))).toEqual([]);
    expect(G.gradeClaim(COMPOSITION_HOLDER).tier).toBe("very-low");
    // The difference across neoadjuvant immunotherapy is bridged by the translation premise, not restated.
    expect(holder.assumptions!.flatMap(a => a.bridges)).not.toContain("neoadjuvantImmunotherapy");
  });

  it("composes 75.7% and hazard ratio 0.58 to about 85.1%, with the value under each failure and across the interval", () => {
    const est = G.composeEstimate(input);
    expect(est.errors).toEqual([]);
    expect(est.valid).toBe(true);
    expect(est.baseline).toBe(75.7);
    expect(est.hazardRatios).toEqual([{ claim: "capecitabine-dfs-residual-tnbc-without-io", result: "create-x-dfs-hr-tnbc", role: "treatment-effect", estimate: 0.58, lower: 0.39, upper: 0.87 }]);
    expect(est.central!.toFixed(1)).toBe("85.1");
    const by = (kind: string, assumption?: string) => est.scenarios.find(s => s.kind === kind && (!assumption || s.assumption?.assumption === assumption))!;
    expect(by("fails-to", "ratio-holds-after-io").value!.toFixed(1)).toBe("75.7");
    expect(by("ci-upper").value!.toFixed(1)).toBe("78.5");
    expect(by("ci-lower").value!.toFixed(1)).toBe("89.7");
    expect(by("fails-to", "ratio-reads-as-efs").range!.map(x => x.toFixed(1))).toEqual(["75.7", "85.1"]);
    for (const id of ["ratio-holds-in-rcb2", "ratio-holds-from-randomization", "rcb2-rate-stands-for-patient"]) {
      expect(by("fails-to", id).value, id).toBeUndefined();
      expect(by("fails-to", id).range, id).toBeUndefined();
    }
    expect([est.range!.min.toFixed(1), est.range!.max.toFixed(1)]).toEqual(["75.7", "89.7"]);
    expect(est.contested).toEqual([RATIO_AFTER_IO]);
  });

  it("stands contested while ratio-holds-after-io is, and conditional once its defeater is resolved", () => {
    const s = G.inputStanding(input);
    expect(s.verdict).toBe("contested");
    expect(s.open).toEqual([`${CARRIES}: assumption ratio-holds-after-io contested (defeater capecitabine-after-io-extrapolation-untested)`]);
    const answered = edit(G, d => { d.defeaters = d.defeaters.map(x => (x.id === "capecitabine-after-io-extrapolation-untested" ? resolved(x) : x)); });
    expect(answered.inputStanding(input).verdict).toBe("conditional");
    // A value that is neither the central figure nor a scenario's, with no derivation, is unsourced.
    const stray: ModelInput = { ...input, values: [91], derivation: undefined };
    expect(answered.inputStanding(stray).verdict).toBe("unsourced-value");
  });

  it("refuses Yau's per-unit RCB ratio on an RCB-II baseline: the stratum would be counted twice", () => {
    const yau = variant(c => { c.modifiers!.push({ claim: "rcb-separates-outcome-without-io", result: "yau-efs-hr-per-rcb-unit-tnbc-adjusted", role: "prognostic-factor", via: [] }); });
    const est = G.composeEstimate(yau);
    expect(est.valid).toBe(false);
    expect(est.central).toBeUndefined();
    expect(est.errors.filter(e => e.code === "stratum-double-count").map(e => [e.component, e.key])).toEqual([["yau-efs-hr-per-rcb-unit-tnbc-adjusted", "pathologicResponse"]]);
  });

  /** A test-only translation carrying Lee's LVI ratio to the estimand: era, endpoint, clock and stratum. */
  const lviHolder: Claim = ClaimSchema.parse({
    id: "test-lvi-ratio-carried", statement: "Test only.", kind: "translation", situation: comp.estimand.situation,
    outcome: { endpoint: "event-free-survival", timeOrigin: "randomization" }, premises: ["residual-lvi-prognosis"],
    assumptions: [
      { id: "lvi-ratio-after-io", kind: "effect-homogeneity", statement: "Test only.", from: ["residual-lvi-prognosis"], bridges: ["neoadjuvantImmunotherapy"], carries: "relative-effect", failsTo: "unknown-direction" },
      { id: "lvi-ratio-in-rcb2", kind: "effect-homogeneity", statement: "Test only.", from: ["residual-lvi-prognosis"], bridges: ["pathologicResponse"], carries: "relative-effect", failsTo: "unknown-direction" },
      { id: "lvi-dfs-reads-as-efs", kind: "endpoint-equivalence", statement: "Test only.", from: ["residual-lvi-prognosis"], bridges: ["endpoint"], carries: "relative-effect", failsTo: "smaller-effect" },
      { id: "lvi-clock", kind: "clock-shift", statement: "Test only.", from: ["residual-lvi-prognosis"], bridges: ["timeOrigin"], carries: "relative-effect", failsTo: "unknown-direction" },
    ],
  });
  const lee = (via: AssumptionRef[]) => variant(c => { c.modifiers!.push({ claim: "residual-lvi-prognosis", result: "lee-dfs-hr-lvi-residual-tnbc-adjusted", role: "prognostic-factor", via }); });

  it("accepts Lee's RCB-adjusted LVI ratio past the stratum guard, once its own era, endpoint, clock and stratum are bridged", () => {
    const bare = G.composeEstimate(lee([]));
    expect(bare.errors.some(e => e.code === "stratum-double-count" || e.code === "covariate-double-count")).toBe(false);
    expect(bare.errors.filter(e => e.component === "lee-dfs-hr-lvi-residual-tnbc-adjusted").map(e => e.key).sort())
      .toEqual(["endpoint", "neoadjuvantImmunotherapy", "pathologicResponse", "timeOrigin"]);
    const G4 = edit(G, d => { d.claims.push(lviHolder); });
    expect(G4.assumptionAudit(lviHolder.id)).toEqual([]);
    const est = G4.composeEstimate(lee(lviHolder.assumptions!.map(a => ({ claim: lviHolder.id, assumption: a.id }))));
    expect(est.errors).toEqual([]);
    expect(est.hazardRatios.map(h => h.estimate)).toEqual([0.58, 3.379]);
    expect(est.central!.toFixed(1)).toBe((100 * Math.pow(0.757, 0.58 * 3.379)).toFixed(1));
  });

  it("refuses Yau beside Lee: Lee's model already adjusts for RCB", () => {
    const both = variant(c => {
      c.modifiers!.push({ claim: "residual-lvi-prognosis", result: "lee-dfs-hr-lvi-residual-tnbc-adjusted", role: "prognostic-factor", via: [] });
      c.modifiers!.push({ claim: "rcb-separates-outcome-without-io", result: "yau-efs-hr-per-rcb-unit-tnbc-adjusted", role: "prognostic-factor", via: [] });
    });
    expect(G.composeEstimate(both).errors.map(e => e.code)).toContain("covariate-double-count");
  });

  it("refuses a treatment the baseline group was already given, a baseline that is not a landmark rate, and a ratio that is not a hazard ratio", () => {
    const pembro = variant(c => { c.modifiers!.push({ claim: "pembrolizumab-efs-rcb2", result: "keynote-522-efs-hr-rcb2", role: "treatment-effect", via: [] }); });
    expect(G.composeEstimate(pembro).errors.filter(e => e.code === "treatment-already-given").map(e => e.component)).toEqual(["keynote-522-efs-hr-rcb2"]);
    const notLandmark = variant(c => { c.baseline.result = "keynote-522-efs-hr-rcb2"; c.baseline.claim = "pembrolizumab-efs-rcb2"; });
    expect(G.composeEstimate(notLandmark).errors.map(e => e.code)).toContain("baseline-not-landmark");
    const wrongTime = variant(c => { c.estimand.landmark = { value: 5, unit: "years" }; });
    expect(G.composeEstimate(wrongTime).errors.map(e => e.code)).toEqual(["landmark-mismatch"]);
    const threeYears = variant(c => { c.estimand.landmark = { value: 3, unit: "years" }; });
    expect(G.composeEstimate(threeYears).valid).toBe(true);
    const noGap = variant(c => { c.modifiers![0]!.via = c.modifiers![0]!.via!.filter(r => r.assumption !== "ratio-holds-from-randomization"); });
    expect(G.composeEstimate(noGap).errors.map(e => [e.code, e.key])).toEqual([["unbridged-gap", "timeOrigin"]]);
  });
});

describe("ratchet: translations still stated as an untyped sentence", () => {
  it("does not grow (98 before typed assumptions; 2 left on 17 December 2026)", () => {
    expect(legacyTranslationClaims(g).length).toBeLessThanOrEqual(2);
    expect(legacyTranslationClaims(g)).not.toContain(CARRIES);
  });
});
