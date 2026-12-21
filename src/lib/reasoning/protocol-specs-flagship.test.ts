import { describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { flagshipDecisionGates, protocolSpecsFlagship } from "@/data/reasoning/protocol-specs-flagship";
import { protocolSpecsPilot } from "@/data/reasoning/protocol-specs-pilot";
import { armsOf, ClaimSchema } from "./argument";
import { DecisionGateSchema, decisionGateFor } from "./decision-gate";
import { AuthoredProtocolSpecSchema, protocolSpecNumberGrounding, quoteFigures, specPathValue } from "./protocol-spec";

const specs = new Map(protocolSpecsFlagship.map(s => [s.specId, s]));
const graph = argumentGraph();
const checked = decisionGateFor({ specs, claims: graph.claims, results: graph.results });
const spec = (id: string) => specs.get(id)!;
const gate = (id: string) => flagshipDecisionGates.find(g => g.id === id)!;
const quotes = (id: string, path: string) => spec(id).sources.filter(s => s.supports?.includes(path)).map(s => s.text);

describe("flagship protocol specs", () => {
  it("keeps the ten-study pilot apart and holds six distinct authored records", () => {
    expect(protocolSpecsPilot).toHaveLength(10);
    expect(protocolSpecsFlagship.map(s => s.specId)).toEqual([
      "flagship:xtandi-label-seizure", "flagship:arches", "flagship:keytruda-label-hepatitis",
      "flagship:keynote-522", "flagship:gepardouze", "flagship:geparnuevo",
    ]);
    expect(new Set([...protocolSpecsPilot, ...protocolSpecsFlagship].map(s => s.specId)).size).toBe(16);
    for (const s of protocolSpecsFlagship) expect(AuthoredProtocolSpecSchema.safeParse(s).success, s.specId).toBe(true);
  });

  it("grounds every figure in a quotation and points every quotation at a path that holds a value", () => {
    for (const s of protocolSpecsFlagship) {
      expect(protocolSpecNumberGrounding(s), s.specId).toEqual([]);
      for (const src of s.sources) {
        expect(src.supports?.length, `${s.specId}: ${src.label}`).toBeGreaterThan(0);
        for (const path of src.supports ?? []) expect(specPathValue(s, path), `${s.specId}: ${path}`).toBeDefined();
        expect(src.checkedOn).toBe("2026-12-21");
        expect(src.text.trim()).not.toBe("");
      }
    }
  });

  it("quotes every authored regimen: each arm names a quotation, and each noted rule or note has one", () => {
    for (const s of protocolSpecsFlagship) {
      s.arms?.forEach((_, i) => expect(quotes(s.specId, `arms[${i}]`).length, `${s.specId} arms[${i}]`).toBeGreaterThan(0));
      Object.keys(s.notes ?? {}).forEach(k => expect(quotes(s.specId, `notes.${k}`).length, `${s.specId} notes.${k}`).toBeGreaterThan(0));
      s.therapyRules?.forEach((_, i) => expect(quotes(s.specId, `therapyRules[${i}]`).length, `${s.specId} therapyRules[${i}]`).toBeGreaterThan(0));
    }
  });

  it("types the label authority and the trial authority separately", () => {
    expect(spec("flagship:xtandi-label-seizure")).toMatchObject({ authorityKind: "regulatory-label", gateStrength: "safety-contraindication" });
    expect(spec("flagship:keytruda-label-hepatitis")).toMatchObject({ authorityKind: "regulatory-label", gateStrength: "safety-contraindication" });
    for (const id of ["flagship:arches", "flagship:keynote-522", "flagship:gepardouze", "flagship:geparnuevo"]) {
      expect(spec(id)).toMatchObject({ authorityKind: "randomized-protocol", gateStrength: "trial-eligibility" });
    }
  });

  it("reads the enzalutamide seizure rule from the label and the ARCHES exclusion from the registry", () => {
    const label = spec("flagship:xtandi-label-seizure");
    expect(label.therapyRules![0]).toMatchObject({ phase: "subsequent", rule: "excluded" });
    expect(label.sources[0].text).toBe("Permanently discontinue XTANDI in patients who develop a seizure during treatment.");
    const arches = spec("flagship:arches");
    expect(arches.diseaseGates!.otherCriteria![0]).toMatchObject({ requirement: "excluded", criterion: expect.stringMatching(/seizure/) });
    expect(arches.fitness).toEqual({ ecogMax: 1 });
  });

  it("keeps ARCHES's leptomeningeal exclusion to ACTIVE disease and records maintained androgen deprivation", () => {
    const arches = spec("flagship:arches");
    expect(arches.cns).toEqual({ policy: "excluded" });
    expect(arches.cns).not.toHaveProperty("leptomeningeal");
    expect(arches.notes!.cns).toMatch(/active leptomeningeal disease/);
    expect(quotes("flagship:arches", "cns.policy")).toEqual(["Subject has known or suspected brain metastasis or active leptomeningeal disease."]);
    expect(arches.therapyRules![0]).toMatchObject({ phase: "concurrent", rule: "required", agentOrClass: expect.stringMatching(/Androgen deprivation therapy/) });
    expect(quotes("flagship:arches", "therapyRules[0]")[0]).toMatch(/must maintain ADT with an LHRH agonist or antagonist/);
    for (const i of [0, 1]) expect(quotes("flagship:arches", `arms[${i}]`).some(q => /^ADT \(either bilateral orchiectomy or /.test(q) && /was maintained during study treatment/.test(q))).toBe(true);
  });
});

describe("KEYTRUDA hepatitis: the whole of Table 2, walked through the authored rules and gates", () => {
  const id = "flagship:keytruda-label-hepatitis";
  const rules = spec(id).therapyRules!;
  const paths = (g: ReturnType<typeof gate>) => g.reversalTriggers.map(t => t.condition.kind === "protocol" ? t.condition.path : t.condition.dimension);
  const n = (s: string | undefined) => Number(s);
  const exceptionText = /with tumor involvement of the liver when AST and ALT are less than or equal to ULN at baseline/;

  // Every threshold below is read from the authored rule text, so a rule edited away from the label changes the walk.
  const noInvolvementWithhold = rules[0].agentOrClass.match(/AST or ALT more than ([\d.]+) and up to ([\d.]+) times ULN or total bilirubin more than ([\d.]+) and up to ([\d.]+) times ULN$/)!;
  const noInvolvementStop = rules[1].agentOrClass.match(/AST or ALT more than ([\d.]+) times ULN or total bilirubin more than ([\d.]+) times ULN$/)!;
  const tumourWithhold = rules[3].agentOrClass.match(/baseline AST or ALT more than ([\d.]+) and up to ([\d.]+) times ULN rising to more than ([\d.]+) and up to ([\d.]+) times ULN, or baseline more than ([\d.]+) and up to ([\d.]+) times ULN rising to more than ([\d.]+) and up to ([\d.]+) times ULN$/)!;
  const tumourStop = rules[4].agentOrClass.match(/ALT or AST more than ([\d.]+) times ULN or total bilirubin more than ([\d.]+) times ULN$/)!;
  const T = {
    altWithholdFloor: n(noInvolvementWithhold?.[1]), altWithholdTop: n(noInvolvementWithhold?.[2]),
    biliWithholdFloor: n(noInvolvementWithhold?.[3]), biliWithholdTop: n(noInvolvementWithhold?.[4]),
    altStop: n(noInvolvementStop?.[1]), biliStop: n(noInvolvementStop?.[2]),
    bands: [
      { baseFloor: n(tumourWithhold?.[1]), baseTop: n(tumourWithhold?.[2]), peakFloor: n(tumourWithhold?.[3]), peakTop: n(tumourWithhold?.[4]) },
      { baseFloor: n(tumourWithhold?.[5]), baseTop: n(tumourWithhold?.[6]), peakFloor: n(tumourWithhold?.[7]), peakTop: n(tumourWithhold?.[8]) },
    ],
    tumourAltStop: n(tumourStop?.[1]), tumourBiliStop: n(tumourStop?.[2]),
  };
  type Action = "no-matching-row" | "withhold" | "permanently-discontinue" | "cross-enzyme-not-covered" | "table-3" | "table-3-no-row";
  /** Concordant shorthand: AST and ALT share one baseline and one peak, as multiples of ULN. */
  type Simple = { tumour: boolean; baseline: number; peak: number; bili: number; axitinib?: boolean };
  /** Discordant form: AST and ALT carry their own baseline and peak. */
  type Full = { tumour: boolean; baseAst: number; baseAlt: number; peakAst: number; peakAlt: number; bili: number; axitinib?: boolean };
  type Event = Simple | Full;
  const full = (e: Event): Full => "baseAst" in e ? e : { tumour: e.tumour, baseAst: e.baseline, baseAlt: e.baseline, peakAst: e.peak, peakAlt: e.peak, bili: e.bili, axitinib: e.axitinib };
  const ULN = 1; // baseline "more than 1 times ULN" is the label's wording for a baseline above ULN

  const inBands = (base: number, peak: number) => T.bands.some(b => base > b.baseFloor && base <= b.baseTop && peak > b.peakFloor && peak <= b.peakTop);
  /** The four hepatitis gates as scope + criterion predicates built from the authored thresholds. Only the gate whose met branch holds applies. */
  const scopes = {
    // No tumour involvement, or tumour involvement with AST and ALT BOTH at or below ULN at baseline.
    noInvolvement: (f: Full) => !f.axitinib && (!f.tumour || (f.baseAst <= ULN && f.baseAlt <= ULN)),
    // Tumour involvement with baseline AST OR ALT above ULN.
    raised: (f: Full) => !f.axitinib && f.tumour && (f.baseAst > ULN || f.baseAlt > ULN),
  };
  const peakMax = (f: Full) => Math.max(f.peakAst, f.peakAlt);
  const crit = {
    stop: (f: Full) => peakMax(f) > T.altStop || f.bili > T.biliStop,
    hold: (f: Full) => (peakMax(f) > T.altWithholdFloor && peakMax(f) <= T.altWithholdTop) || (f.bili > T.biliWithholdFloor && f.bili <= T.biliWithholdTop),
    tStop: (f: Full) => peakMax(f) > T.tumourAltStop || f.bili > T.tumourBiliStop,
    // The authored gate reads each enzyme against its own baseline.
    tHoldOwnBaseline: (f: Full) => inBands(f.baseAst, f.peakAst) || inBands(f.baseAlt, f.peakAlt),
    // Cross-enzyme combinations, which no row covers: either enzyme's baseline matched with either enzyme's rise.
    tHoldEitherEnzyme: (f: Full) => T.bands.some(b => [f.baseAst, f.baseAlt].some(x => x > b.baseFloor && x <= b.baseTop) && [f.peakAst, f.peakAlt].some(x => x > b.peakFloor && x <= b.peakTop)),
  };
  /** Cells where one enzyme's rise matches only the other enzyme's baseline band: the label's rows read on the same enzyme, so no row covers them and the gate's text makes no recommendation. */
  const crossEnzyme = (f: Full) => scopes.raised(f) && !crit.tStop(f) && !crit.tHoldOwnBaseline(f) && crit.tHoldEitherEnzyme(f);
  const gateApplies: Record<string, (f: Full) => boolean> = {
    "pembrolizumab-hepatitis-permanent-stop": f => scopes.noInvolvement(f) && crit.stop(f),
    "pembrolizumab-hepatitis-withhold-band": f => scopes.noInvolvement(f) && crit.hold(f) && !crit.stop(f),
    "pembrolizumab-hepatitis-liver-tumour-permanent-stop": f => scopes.raised(f) && crit.tStop(f),
    "pembrolizumab-hepatitis-liver-tumour-withhold-band": f => scopes.raised(f) && crit.tHoldOwnBaseline(f) && !crit.tStop(f),
  };
  const outcomeOfGate: Record<string, Action> = {
    "pembrolizumab-hepatitis-permanent-stop": "permanently-discontinue", "pembrolizumab-hepatitis-withhold-band": "withhold",
    "pembrolizumab-hepatitis-liver-tumour-permanent-stop": "permanently-discontinue", "pembrolizumab-hepatitis-liver-tumour-withhold-band": "withhold",
  };
  /** Gates that apply to an event; the authored text must make exactly one apply, or none for a labelled gap. */
  const applicable = (e: Event) => Object.keys(gateApplies).filter(g => gateApplies[g](full(e)));
  const classify = (e: Event): Action => {
    const f = full(e);
    if (f.axitinib) { expect(applicable(e), JSON.stringify(e)).toEqual([]); return "table-3"; }
    const g = applicable(e);
    expect(g.length, JSON.stringify(e)).toBeLessThanOrEqual(1);
    if (g.length) return outcomeOfGate[g[0]];
    return crossEnzyme(f) ? "cross-enzyme-not-covered" : "no-matching-row";
  };
  /** Independent oracle, written straight from the label's Tables 2 and 3 without the authored thresholds. */
  const oracle = (e: Event): Action => {
    const f = full(e);
    const pmax = Math.max(f.peakAst, f.peakAlt);
    if (f.axitinib) {
      // Table 3 rows: AST/ALT at least 3 but under 10 times ULN without concurrent bilirubin at least 2 times ULN; or AST/ALT over 3 with
      // concurrent bilirubin at least 2 times ULN, or at least 10 times ULN. Nothing else (an isolated bilirubin rise, or exactly 3 with bilirubin 2 or more).
      const row = (pmax >= 3 && pmax < 10 && f.bili < 2) || (pmax > 3 && f.bili >= 2) || pmax >= 10;
      return row ? "table-3" : "table-3-no-row";
    }
    if (!f.tumour || (f.baseAst <= 1 && f.baseAlt <= 1)) {
      if (pmax > 8 || f.bili > 3) return "permanently-discontinue";
      if (pmax > 3 || f.bili > 1.5) return "withhold";
      return "no-matching-row";
    }
    if (pmax > 10 || f.bili > 3) return "permanently-discontinue";
    const same = [[f.baseAst, f.peakAst], [f.baseAlt, f.peakAlt]].some(([b, p]) => (b > 1 && b <= 3 && p > 5 && p <= 10) || (b > 3 && b <= 5 && p > 8 && p <= 10));
    if (same) return "withhold";
    const anyBase = (lo: number, hi: number) => [f.baseAst, f.baseAlt].some(b => b > lo && b <= hi);
    const anyPeak = (lo: number, hi: number) => [f.peakAst, f.peakAlt].some(p => p > lo && p <= hi);
    return (anyBase(1, 3) && anyPeak(5, 10)) || (anyBase(3, 5) && anyPeak(8, 10)) ? "cross-enzyme-not-covered" : "no-matching-row";
  };

  it("reads every Table 2 threshold from the authored rules, matching the label rows and their quotations", () => {
    expect(T).toEqual({
      altWithholdFloor: 3, altWithholdTop: 8, biliWithholdFloor: 1.5, biliWithholdTop: 3, altStop: 8, biliStop: 3,
      bands: [{ baseFloor: 1, baseTop: 3, peakFloor: 5, peakTop: 10 }, { baseFloor: 3, baseTop: 5, peakFloor: 8, peakTop: 10 }],
      tumourAltStop: 10, tumourBiliStop: 3,
    });
    expect(quoteFigures(quotes(id, "therapyRules[0]").find(q => /^Hepatitis with no tumor involvement/.test(q))!)).toEqual([3, 8, 1.5, 3]);
    expect(quoteFigures(quotes(id, "therapyRules[1]").find(q => /^AST or ALT increases/.test(q))!)).toEqual([8, 3]);
    expect(quoteFigures(quotes(id, "therapyRules[3]").find(q => /^Hepatitis with tumor involvement/.test(q))!)).toEqual(expect.arrayContaining([1, 3, 5, 10, 8]));
    expect(quoteFigures(quotes(id, "therapyRules[4]")[0])).toEqual([10, 3]);
  });

  it("walks the no-involvement rows through each boundary: just below, at and just above", () => {
    const row = (peak: number, bili = 1): Action => classify({ tumour: false, baseline: 1, peak, bili });
    expect([row(2.99), row(3), row(3.01), row(7.99), row(8), row(8.01), row(9), row(20)]).toEqual([
      "no-matching-row", "no-matching-row", "withhold", "withhold", "withhold", "permanently-discontinue", "permanently-discontinue", "permanently-discontinue",
    ]);
    const bili = (b: number, peak = 1): Action => classify({ tumour: false, baseline: 1, peak, bili: b });
    expect([bili(1.49), bili(1.5), bili(1.51), bili(2.99), bili(3), bili(3.01), bili(5)]).toEqual([
      "no-matching-row", "no-matching-row", "withhold", "withhold", "withhold", "permanently-discontinue", "permanently-discontinue",
    ]);
    // Either measure alone decides, and the stop row beats the withhold row when both fire.
    expect(classify({ tumour: false, baseline: 1, peak: 2, bili: 2 })).toBe("withhold");
    expect(classify({ tumour: false, baseline: 1, peak: 9, bili: 1 })).toBe("permanently-discontinue");
    expect(classify({ tumour: false, baseline: 1, peak: 4, bili: 3.5 })).toBe("permanently-discontinue");
    expect(classify({ tumour: false, baseline: 1, peak: 3.5, bili: 3 })).toBe("withhold");
  });

  it("applies the baseline exception inside rules 0 and 1: tumour involvement with a normal baseline follows the complete no-involvement rows, bilirubin included", () => {
    for (const r of [rules[0], rules[1]]) expect(r.agentOrClass).toMatch(/or with tumor involvement of the liver when AST and ALT are less than or equal to ULN at baseline/);
    const normalBaseline = (peak: number, bili = 1): Action => classify({ tumour: true, baseline: 1, peak, bili });
    expect(normalBaseline(9)).toBe("permanently-discontinue"); // above 8 times ULN although below the tumour rows' 10 times
    expect(normalBaseline(8)).toBe("withhold");
    expect(normalBaseline(3.01)).toBe("withhold");
    expect(normalBaseline(3)).toBe("no-matching-row");
    expect(normalBaseline(1, 1.51)).toBe("withhold"); // the bilirubin withhold band is part of the no-involvement criteria
    expect(normalBaseline(1, 3.01)).toBe("permanently-discontinue");
    // Discordant baselines: the exception needs AST AND ALT both at or below ULN.
    expect(classify({ tumour: true, baseAst: 0.5, baseAlt: 1, peakAst: 9, peakAlt: 2, bili: 1 })).toBe("permanently-discontinue"); // both normal: no-involvement rows
    expect(classify({ tumour: true, baseAst: 0.5, baseAlt: 2, peakAst: 9, peakAlt: 4, bili: 1 })).toBe("cross-enzyme-not-covered"); // ALT baseline raised: the rise is in AST, whose own baseline is normal
    expect(classify({ tumour: true, baseAst: 0.5, baseAlt: 2, peakAst: 1, peakAlt: 6, bili: 1 })).toBe("withhold"); // ALT rises within its own band
    expect(classify({ tumour: true, baseAst: 0.5, baseAlt: 2, peakAst: 11, peakAlt: 2, bili: 1 })).toBe("permanently-discontinue"); // either enzyme above 10 times ULN
    expect(classify({ tumour: true, baseAst: 2, baseAlt: 4, peakAst: 3, peakAlt: 6, bili: 1 })).toBe("cross-enzyme-not-covered"); // each enzyme misses its own band, the rise matches only the other enzyme's baseline
    const footnote = "If AST and ALT are less than or equal to ULN at baseline, withhold or permanently discontinue KEYTRUDA based on recommendations for hepatitis with no liver involvement.";
    for (const i of [0, 1, 3, 4]) expect(quotes(id, `therapyRules[${i}]`)).toContain(footnote);
    // No independent permission survives: every concurrent rule is a withhold or a stop.
    expect(rules.filter(r => r.phase === "concurrent").every(r => r.rule === "excluded")).toBe(true);
    expect(rules.some(r => r.rule === "permitted" && /baseline/i.test(r.agentOrClass))).toBe(false);
    expect(rules).toHaveLength(8);
  });

  it("walks the tumour-involvement rows through each baseline and peak boundary", () => {
    const tumour = (baseline: number, peak: number, bili = 1): Action => classify({ tumour: true, baseline, peak, bili });
    // Baseline more than 1 and up to 3 times ULN: withhold when the peak is more than 5 and up to 10.
    expect([tumour(2, 5), tumour(2, 5.01), tumour(2, 10), tumour(2, 10.01)]).toEqual(["no-matching-row", "withhold", "withhold", "permanently-discontinue"]);
    // Baseline more than 3 and up to 5 times ULN: withhold when the peak is more than 8 and up to 10.
    expect([tumour(4, 8), tumour(4, 8.01), tumour(4, 10), tumour(4, 10.01)]).toEqual(["no-matching-row", "withhold", "withhold", "permanently-discontinue"]);
    // The baseline boundaries: 1 times ULN falls to the no-involvement rows, 3 stays in the first band, 5 stays in the second.
    expect([tumour(1, 8.01), tumour(1.01, 5.01), tumour(3, 8), tumour(3.01, 8), tumour(3.01, 8.01), tumour(5, 8.01), tumour(5.01, 8.01), tumour(5.01, 9.99)]).toEqual([
      "permanently-discontinue", "withhold", "withhold", "no-matching-row", "withhold", "withhold", "no-matching-row", "no-matching-row",
    ]);
    // Bilirubin above 3 times ULN is a permanent stop whatever the baseline; at 3 the tumour rows list no bilirubin withhold.
    expect([tumour(2, 1, 3), tumour(2, 1, 3.01), tumour(6, 1, 3.01), tumour(2, 1, 2)]).toEqual(["no-matching-row", "permanently-discontinue", "permanently-discontinue", "no-matching-row"]);
    // Rule 4 takes precedence over a withhold band whenever bilirubin exceeds 3 times ULN: baseline ALT 2 times ULN, peak 6 times ULN, bilirubin 3.01 times ULN.
    const bilirubinOverBand: Event = { tumour: true, baseAst: 0.5, baseAlt: 2, peakAst: 1, peakAlt: 6, bili: 3.01 };
    expect(applicable(bilirubinOverBand)).toEqual(["pembrolizumab-hepatitis-liver-tumour-permanent-stop"]);
    expect(classify(bilirubinOverBand)).toBe("permanently-discontinue");
    expect(oracle(bilirubinOverBand)).toBe("permanently-discontinue");
    expect(classify({ ...(bilirubinOverBand as Full), bili: 3 })).toBe("withhold"); // bilirubin at 3 does not take precedence
    expect(classify({ tumour: true, baseline: 4, peak: 9, bili: 3.01 })).toBe("permanently-discontinue");
    expect(rules[3].note).toMatch(/Rule 4 takes precedence whenever either enzyme exceeds 10 times ULN or total bilirubin exceeds 3 times ULN, so a case inside a withhold band with bilirubin above 3 times ULN is a permanent discontinuation, not a withhold/);
    expect(spec(id).summary).toMatch(/with permanent discontinuation taking precedence whenever either enzyme is more than 10 times ULN or total bilirubin is more than 3 times ULN/);
    // The exact conflicting case: baseline 2 times ULN, peak 9 times ULN, normal bilirubin. Only the tumour withhold row applies; the
    // ordinary 8 times ULN stop threshold must not reach it.
    const conflict: Event = { tumour: true, baseline: 2, peak: 9, bili: 1 };
    expect(applicable(conflict)).toEqual(["pembrolizumab-hepatitis-liver-tumour-withhold-band"]);
    expect(classify(conflict)).toBe("withhold");
    expect(oracle(conflict)).toBe("withhold");
    // The reverse case: NO liver tumour, baseline ALT 2 times ULN, peak 9 times ULN. Table 2 requires permanent discontinuation; the tumour gates must not reach it.
    for (const reverse of [{ tumour: false, baseline: 2, peak: 9, bili: 1 }, { tumour: false, baseAst: 0.5, baseAlt: 2, peakAst: 1, peakAlt: 9, bili: 1 }] as Event[]) {
      expect(applicable(reverse)).toEqual(["pembrolizumab-hepatitis-permanent-stop"]);
      expect(classify(reverse)).toBe("permanently-discontinue");
      expect(oracle(reverse)).toBe("permanently-discontinue");
    }
    expect(rules[3].note).toMatch(/Applies only when baseline AST or ALT is above ULN; at or below ULN at baseline, rules 0 and 1 apply instead/);
    expect(rules[4].note).toMatch(/With baseline AST and ALT at or below ULN, rules 0 and 1 apply instead, with their lower 8 times ULN threshold/);
  });

  it("excludes axitinib-combination liver enzyme elevations from the Table 2 rules and gates, pointing them to Table 3 without modelling it", () => {
    for (const i of [0, 1, 3, 4]) {
      expect(rules[i].agentOrClass, `rule ${i}`).toMatch(/^Pembrolizumab \(KEYTRUDA\), not given in combination with axitinib, during hepatitis/);
      expect(rules[i].note, `rule ${i}`).toMatch(/Table 3/);
    }
    expect(quotes(id, "therapyRules[0]")).toContain("For liver enzyme elevations in patients treated with combination therapy with axitinib, see Table 3 .");
    expect(quotes(id, "therapyRules[3]")).toContain("KEYTRUDA in combination with axitinib Liver enzyme elevations");
    expect(rules[2].note).toMatch(/does not govern liver enzyme elevations in patients treated with axitinib, which follow the label's Table 3 \(not modelled here\)/);
    for (const gid of Object.keys(gateApplies)) {
      const g = gate(gid);
      expect(g.branches.met, gid).toMatch(/not in combination with axitinib/);
      expect(g.branches.unmet, gid).toMatch(/^In combination with axitinib: Table 3 governs, which this record does not model, and where Table 3 has no row \(for example an isolated bilirubin rise\) this record makes no recommendation\./);
    }
    // Table 3's own rule is not modelled: ALT 4 times ULN with concurrent bilirubin 2 times ULN on axitinib is NOT classified as a Table 2 withhold.
    const axitinibCase: Event = { tumour: false, baseline: 1, peak: 4, bili: 2, axitinib: true };
    expect(applicable(axitinibCase)).toEqual([]);
    expect(classify(axitinibCase)).toBe("table-3");
    expect(classify({ ...axitinibCase, tumour: true, baseline: 2, peak: 12 })).toBe("table-3");
    // Where Table 3 itself supplies no row the record abstains: an isolated bilirubin rise, and exactly 3 times ULN with bilirubin 2 or more.
    for (const e of [{ tumour: false, baseline: 1, peak: 1, bili: 2.5, axitinib: true }, { tumour: false, baseline: 1, peak: 3, bili: 2, axitinib: true }, { tumour: true, baseline: 2, peak: 2, bili: 3.5, axitinib: true }] as Event[]) {
      expect(oracle(e), JSON.stringify(e)).toBe("table-3-no-row");
      expect(applicable(e)).toEqual([]);
    }
    expect(oracle({ tumour: false, baseline: 1, peak: 3, bili: 1, axitinib: true })).toBe("table-3");
    expect(oracle({ tumour: false, baseline: 1, peak: 3.01, bili: 2, axitinib: true })).toBe("table-3");
    // The 12-week and resumption rules and gates are Table 2 only, and the summary carries the same scope.
    for (const i of [2, 6, 7]) expect(rules[i].agentOrClass, `rule ${i}`).toMatch(/^Pembrolizumab \(KEYTRUDA\), not given in combination with axitinib, .*Table 2 withhold/);
    expect(spec(id).summary).toMatch(/for KEYTRUDA not given in combination with axitinib; liver enzyme elevations in patients treated with axitinib follow the label's Table 3, which this record does not model, and where Table 3 has no row this record makes no recommendation/);
    for (const gid of ["pembrolizumab-resumption-after-withhold", "pembrolizumab-withhold-12-week-deadline"]) {
      expect(gate(gid).branches.met, gid).toMatch(/Table 2 withhold.*not in combination with axitinib/);
      expect(gate(gid).branches.unmet, gid).toMatch(/^In combination with axitinib: the Table 3 rechallenge instructions govern \(KEYTRUDA in combination with axitinib, after the applicable liver-enzyme withholding row\), which this record does not model\. Any other withhold that is not a Table 2 withhold: this record makes no recommendation; see the label\. Otherwise /);
    }
    expect(spec(id).therapyRules!.some(r => /both KEYTRUDA and axitinib/i.test(`${r.agentOrClass} ${r.note ?? ""}`))).toBe(false);
  });

  /** Table 3's two liver-enzyme rows, verbatim from the DailyMed label (checked against the SPL text); the figures are parsed from them, not copied from the oracle. */
  const TABLE3_WITHHOLD_ROW = "ALT or AST increases to at least 3 times but less than 10 times ULN without concurrent total bilirubin at least 2 times ULN";
  const TABLE3_STOP_ROW = "ALT or AST increases to more than 3 times ULN with concurrent total bilirubin at least 2 times ULN or ALT or AST ≥10 times ULN";
  const table3FromLabelText = (e: Event): Action => {
    const f = full(e);
    const w = TABLE3_WITHHOLD_ROW.match(/at least ([\d.]+) times but less than ([\d.]+) times ULN without concurrent total bilirubin at least ([\d.]+) times ULN/)!;
    const s = TABLE3_STOP_ROW.match(/more than ([\d.]+) times ULN with concurrent total bilirubin at least ([\d.]+) times ULN or ALT or AST ≥([\d.]+) times ULN/)!;
    const m = Math.max(f.peakAst, f.peakAlt);
    const withholdRow = m >= n(w[1]) && m < n(w[2]) && f.bili < n(w[3]);
    const stopRow = (m > n(s[1]) && f.bili >= n(s[2])) || m >= n(s[3]);
    return withholdRow || stopRow ? "table-3" : "table-3-no-row";
  };

  it("gives every cell of {tumour} x {AST/ALT baselines} x {AST/ALT peaks} x {bilirubin} x {axitinib} exactly one gate, or a labelled gap", () => {
    const peaks = [1, 3, 3.01, 5, 5.01, 8, 8.01, 10, 10.01];
    const bilis = [0.5, 1.5, 1.51, 2, 3, 3.01];
    const tumourBaselines = [0.5, 1, 1.01, 2, 3, 3.01, 4, 5, 5.01];
    const plainBaselines = [0.5, 2, 4];
    const cells: Full[] = [];
    for (const axitinib of [false, true]) for (const peakAst of peaks) for (const peakAlt of peaks) for (const bili of bilis) {
      for (const baseAst of plainBaselines) for (const baseAlt of plainBaselines) cells.push({ tumour: false, baseAst, baseAlt, peakAst, peakAlt, bili, axitinib });
      for (const baseAst of tumourBaselines) for (const baseAlt of tumourBaselines) cells.push({ tumour: true, baseAst, baseAlt, peakAst, peakAlt, bili, axitinib });
    }
    expect(cells.length).toBe(2 * peaks.length ** 2 * bilis.length * (plainBaselines.length ** 2 + tumourBaselines.length ** 2));
    const tally: Record<string, number> = {};
    const problems: string[] = [];
    for (const cell of cells) {
      const gates = applicable(cell);
      // No overlap: never more than one gate. A gap is labelled: axitinib is Table 3 (or Table 3 has no row), a reading disagreement is cross-enzyme-not-covered, otherwise no-matching-row.
      if (gates.length > 1) problems.push(`overlap ${JSON.stringify(cell)}: ${gates.join(", ")}`);
      const expected = oracle(cell);
      // On axitinib no Table 2 gate may apply; Table 3's rows are parsed from the label text above and must agree with the oracle.
      const action: Action = cell.axitinib ? (gates.length ? "no-matching-row" : table3FromLabelText(cell))
        : gates.length === 1 ? outcomeOfGate[gates[0]] : crossEnzyme(cell) ? "cross-enzyme-not-covered" : "no-matching-row";
      if (action !== expected) problems.push(`mismatch ${JSON.stringify(cell)}: authored ${action}, oracle ${expected}`);
      tally[expected] = (tally[expected] ?? 0) + 1;
    }
    expect(problems.slice(0, 5), `${problems.length} problems`).toEqual([]);
    // Every outcome occurs, so the table is not vacuous; the axitinib half splits into Table 3 rows and Table 3 gaps.
    expect(Object.keys(tally).sort()).toEqual(["cross-enzyme-not-covered", "no-matching-row", "permanently-discontinue", "table-3", "table-3-no-row", "withhold"]);
    expect(tally["table-3"] + tally["table-3-no-row"]).toBe(cells.length / 2);
  });

  it("routes by exclusive scope in the gate text: raised-baseline tumour cases reach the tumour gates before any ordinary stop threshold is mentioned", () => {
    const stop = gate("pembrolizumab-hepatitis-permanent-stop");
    const hold = gate("pembrolizumab-hepatitis-withhold-band");
    const tHold = gate("pembrolizumab-hepatitis-liver-tumour-withhold-band");
    const tStop = gate("pembrolizumab-hepatitis-liver-tumour-permanent-stop");
    expect(paths(stop)).toEqual(["therapyRules[1]"]);
    expect(paths(hold)).toEqual(["therapyRules[0]", "therapyRules[1]"]);
    expect(paths(tHold)).toEqual(["therapyRules[3]", "therapyRules[4]"]);
    expect(paths(tStop)).toEqual(["therapyRules[4]"]);
    expect(paths(stop)).not.toContain("therapyRules[2]");
    const normalBaselineWording = /with liver tumour involvement and AST and ALT at or below ULN at baseline/;
    expect(stop.branches.met).toMatch(normalBaselineWording);
    expect(stop.branches.met).toMatch(/above 8 times ULN, or total bilirubin above 3 times ULN \(either one alone\): permanently discontinue \(no resumption\)/);
    expect(hold.branches.met).toMatch(normalBaselineWording);
    expect(hold.branches.met).toMatch(/AST or ALT above 3 and up to 8 times ULN or total bilirubin above 1\.5 and up to 3 times ULN, with neither AST or ALT above 8 times ULN nor total bilirubin above 3 times ULN: withhold/);
    // In both ordinary gates the raised-baseline routing precedes the first mention of the 8 times ULN stop threshold.
    for (const g of [stop, hold]) {
      const unmet = g.branches.unmet;
      const route = unmet.indexOf("the tumour-involvement gates govern exclusively");
      expect(route, g.id).toBeGreaterThan(-1);
      expect(unmet.indexOf("baseline AST or ALT above ULN"), g.id).toBeLessThan(route);
      expect(unmet.indexOf("8 times ULN"), g.id).toBeGreaterThan(route);
    }
    expect(stop.branches.unmet).toMatch(/the 8 times ULN threshold does not apply to it/);
    expect(hold.branches.unmet).toMatch(/^In combination with axitinib: .*Liver tumour involvement with baseline AST or ALT above ULN: the tumour-involvement gates govern exclusively\. Otherwise AST or ALT above 8 times ULN/);
    // Both tumour gates send a normal baseline to the complete no-involvement rows, bilirubin withhold band included.
    for (const g of [tHold, tStop]) {
      expect(g.branches.unmet).toMatch(/^In combination with axitinib: [^.]*\. No liver tumour involvement, or liver tumour involvement with baseline AST and ALT both at or below ULN: the complete no-involvement rows govern exclusively \(/);
      expect(g.branches.unmet).toMatch(/AST or ALT more than 3 and up to 8 times ULN or (total )?bilirubin more than 1\.5 and up to 3 times ULN/);
      expect(g.branches.unmet).toMatch(/above 8 times ULN or bilirubin above 3 times ULN/);
    }
    expect(tHold.branches.met).toMatch(/baseline more than 1 and up to 3 times ULN rising to more than 5 and up to 10 times ULN, or baseline more than 3 and up to 5 times ULN rising to more than 8 and up to 10 times ULN/);
    expect(tStop.branches.met).toMatch(/baseline AST or ALT above ULN, and ALT or AST above 10 times ULN, or total bilirubin above 3 times ULN \(either one alone\)/);
    // An unmatched rise gives no authorization to continue: the label has no intermediate withholding row.
    for (const g of [hold, tHold, tStop, stop]) expect(g.branches.unmet, g.id).toMatch(/the label has no row for it \(no intermediate withholding row\), so it gives no authorization to continue/);
    expect(tHold.branches.met).toMatch(/reading each enzyme against its own baseline \(the enzyme that rises is the enzyme whose baseline is in the band\): withhold/);
    expect(tHold.branches.unmet).toMatch(/the label's rows read only on the same enzyme and no row covers that cross-enzyme combination, so this record makes no recommendation and nothing here authorizes continuing/);
    expect(tHold.branches.unmet).toMatch(/including a baseline above 5 times ULN, and total bilirubin above 1\.5 and up to 3 times ULN with a raised baseline/);
    expect(rules[3].note).toMatch(/has no intermediate withholding row, so the label gives no authorization to continue for it/);
    expect(spec(id).summary).toMatch(/by the label's footnote, hepatitis with tumor involvement of the liver when AST and ALT are at or below ULN at baseline/);
    // Every authored rule from the table is a trigger of some gate.
    const triggered = new Set(flagshipDecisionGates.filter(g => g.specIds?.includes(id)).flatMap(paths));
    for (const i of [0, 1, 2, 3, 4, 5, 6, 7]) expect(triggered.has(`therapyRules[${i}]`), `therapyRules[${i}]`).toBe(true);
    expect(exceptionText.test(rules[0].agentOrClass) && exceptionText.test(rules[1].agentOrClass)).toBe(true);
  });

  it("limits resumption to a withhold, and keeps ongoing withholding apart from permanent discontinuation at the 12-week deadline", () => {
    expect(rules[2]).toMatchObject({ phase: "subsequent", rule: "permitted" });
    expect(rules[2].agentOrClass).toMatch(/after a Table 2 withhold \(not after permanent discontinuation\)/);
    expect(rules[2].note).toMatch(/attaches this footnote to its Withhold cells only/);
    const quote = quotes(id, "therapyRules[2]")[0];
    expect(quote).toMatch(/^Resume in patients with complete or partial resolution \(Grades 0 to 1\) after corticosteroid taper\./);
    expect(quoteFigures(quote)).toEqual(expect.arrayContaining([0, 1, 12, 10]));
    expect(rules[6]).toMatchObject({ phase: "subsequent", rule: "excluded" });
    expect(rules[7]).toMatchObject({ phase: "subsequent", rule: "excluded" });
    expect(quotes(id, "therapyRules[6]")).toEqual(["Permanently discontinue if no complete or partial resolution within 12 weeks of initiating steroids"]);
    expect(quotes(id, "therapyRules[7]")).toEqual(["or inability to reduce prednisone to 10 mg per day or less (or equivalent) within 12 weeks of initiating steroids."]);
    const weeks = quoteFigures(quotes(id, "therapyRules[6]")[0])[0];
    const mg = quoteFigures(quotes(id, "therapyRules[7]")[0])[0];
    expect([weeks, mg]).toEqual([12, 10]);
    /**
     * After a withhold, with the week (from initiating steroids) at which each thing was first achieved, or null if not yet.
     * Permanent discontinuation needs either condition to be missing or achieved after the 12 weeks; resumption needs both achieved
     * within the 12 weeks and the taper complete; otherwise the drug stays withheld.
     */
    type Course = { now: number; resolvedAt: number | null; prednisoneAtOrBelowLimitAt: number | null; taperCompleteAt: number | null };
    const afterWithhold = (c: Course): "resume" | "permanently-discontinue" | "remain-withheld" => {
      const within = (w: number | null) => w !== null && w <= weeks;
      const achieved = (w: number | null) => w !== null && w <= c.now;
      if (c.now > weeks && !(within(c.resolvedAt) && within(c.prednisoneAtOrBelowLimitAt))) return "permanently-discontinue";
      if (within(c.resolvedAt) && within(c.prednisoneAtOrBelowLimitAt) && achieved(c.resolvedAt) && achieved(c.prednisoneAtOrBelowLimitAt) && achieved(c.taperCompleteAt)) return "resume";
      return "remain-withheld";
    };
    const course = (now: number, resolvedAt: number | null, prednisoneAtOrBelowLimitAt: number | null, taperCompleteAt: number | null = prednisoneAtOrBelowLimitAt): Course => ({ now, resolvedAt, prednisoneAtOrBelowLimitAt, taperCompleteAt });
    expect([
      afterWithhold(course(6, null, null)),                  // inside the 12 weeks, nothing achieved yet
      afterWithhold(course(12, null, null)),                 // at 12 weeks the deadline has not yet passed
      afterWithhold(course(12, 12, 10)),                     // both achieved by week 12 exactly
      afterWithhold(course(12, 12, 12, 14)),                 // both within the 12 weeks, taper not complete: stays withheld
      afterWithhold(course(15, 12, 12, 14)),                 // taper complete after the 12 weeks does not undo the deadline
      afterWithhold(course(12.1, 11, null)),                 // resolved, dose never reduced, deadline passed
      afterWithhold(course(12.1, null, 5)),                  // dose reduced, never resolved, deadline passed
      afterWithhold(course(13, 13, 11)),                     // first resolution and first dose reduction after week 12
      afterWithhold(course(20, 13, 8)),                      // dose reduction within the 12 weeks, first resolution only after
      afterWithhold(course(20, 8, 13)),                      // resolution within the 12 weeks, first dose reduction only after
      afterWithhold(course(6, 5, 5, 6)),                     // recovery and taper complete at week 6: resume then, with no wait for week 12
      afterWithhold(course(6, 5, 5, 8)),                     // recovered but taper not yet complete at week 6: remain withheld until it is
    ]).toEqual([
      "remain-withheld", "remain-withheld", "resume", "remain-withheld", "resume",
      "permanently-discontinue", "permanently-discontinue", "permanently-discontinue", "permanently-discontinue", "permanently-discontinue",
      "resume", "remain-withheld",
    ]);
    const resume = gate("pembrolizumab-resumption-after-withhold");
    const deadline = gate("pembrolizumab-withhold-12-week-deadline");
    expect(paths(resume)).toEqual(["therapyRules[2]", "therapyRules[6]", "therapyRules[7]"]);
    expect(resume.branches.met).toMatch(/^After a Table 2 withhold only, not in combination with axitinib: .*Grades 0 to 1.*prednisone at 10 mg per day or less, both achieved within 12 weeks of initiating steroids: resumption permitted as soon as these are met, with no mandatory wait for the 12 weeks/);
    expect(resume.branches.unmet).toMatch(/remain withheld until the resumption criteria are met; if the 12 weeks of initiating steroids pass with either condition unmet, the deadline gate requires permanent discontinuation/);
    expect(paths(deadline)).toEqual(["therapyRules[6]", "therapyRules[7]"]);
    expect(deadline.branches.met).toMatch(/^After a Table 2 withhold, not in combination with axitinib, both conditions achieved within 12 weeks of initiating steroids/);
    expect(deadline.branches.unmet).toMatch(/Otherwise the 12 weeks of initiating steroids have passed and either complete or partial resolution, or the reduction to prednisone 10 mg per day or less \(or equivalent\), is not achieved: permanently discontinue/);
    expect(spec(id).summary).toMatch(/the drug remains withheld until those resumption criteria are met, and there is no mandatory 12-week wait/);
    // No wording makes the 12 weeks a mandatory wait.
    const all = [spec(id).summary, ...rules.map(r => `${r.agentOrClass} ${r.note ?? ""}`), ...flagshipDecisionGates.filter(g => g.specIds?.includes(id)).flatMap(g => [g.branches.met, g.branches.unmet])].join("\n");
    expect(all).not.toMatch(/stays withheld|Before then the drug|before that deadline/i);
    expect(rules[6].note).toMatch(/a qualifying recovery sooner permits resumption sooner/);
    expect(rules[7].note).toMatch(/a qualifying recovery sooner permits resumption sooner/);
  });

  it("types the label's general permanent-stop criteria separately", () => {
    expect(rules[5]).toMatchObject({ phase: "subsequent", rule: "excluded", note: "Permanently discontinue." });
    expect(quotes(id, "therapyRules[5]")[0]).toMatch(/recurrent severe \(Grade 3\) immune-mediated reactions that require systemic immunosuppressive treatment/);
    expect(gate("pembrolizumab-recurrent-severe-irae-permanent-stop").reversalTriggers[0].factKind).toBe("prior-exposure");
  });
});

describe("trial phases and dosing", () => {
  it("keeps KEYNOTE-522's neoadjuvant dose and cycles beside the nine adjuvant cycles, all in the quoted arm text", () => {
    const kn = spec("flagship:keynote-522");
    expect(kn.arms![0].schedules!.map(s => s.cycles)).toEqual([4, 4, 9]);
    expect(kn.arms![1].schedules!.map(s => s.cycles)).toEqual([4, 4, 9]);
    expect(kn.arms![0].schedules![2].calendarDuration).toBeUndefined();
    const carbo = "carboplatin (AUC1.5 weekly or AUC5 every 3 weeks)";
    for (const arm of kn.arms!) {
      expect(arm.regimen, "regimen").toContain(`paclitaxel 80 mg/m² weekly and ${carbo} for 4 cycles`);
      expect(arm.schedules![0].description, "neoadjuvant schedule").toContain(`paclitaxel 80 mg/m² weekly and ${carbo}`);
    }
    expect(kn.arms![0].regimen).toMatch(/^Pembrolizumab 200 mg every 3 weeks with paclitaxel/);
    for (const i of [0, 1]) expect(quotes("flagship:keynote-522", `arms[${i}]`).some(q => /carboplatin \(Area Under the Curve \[AUC\]1\.5 weekly or AUC5 Q3W\)|carboplatin \(AUC1\.5 weekly or AUC5 Q3W\)/.test(q)), `arms[${i}] quote`).toBe(true);
    const q = quotes("flagship:keynote-522", "arms[0]").find(t => /^Participants receive 200 mg pembrolizumab every 3 weeks \(Q3W\)/.test(t))!;
    expect(q).toMatch(/80 mg\/m\^2 paclitaxel weekly/);
    expect(q).toMatch(/x 4 cycles, followed by 200 mg pembrolizumab Q3W \+ \(60 mg\/m\^2 doxorubicin OR 90 mg\/m\^2 epirubicin\) \+ 600 mg\/m\^2 cyclophosphamide Q3W x 4 cycles as neoadjuvant therapy prior to surgery; followed by 9 cycles of 200 mg pembrolizumab Q3W/);
    expect(quotes("flagship:keynote-522", "arms[1]")[0]).toMatch(/^Participants receive placebo \(normal saline solution\) Q3W/);
    expect(kn.notes!.phases).toMatch(/single arm group/);
  });

  it("gives GeparDouze a one-year calendar duration anchored at the first dose", () => {
    const gd = spec("flagship:gepardouze");
    expect(gd.arms!.map(a => a.schedules![0].calendarDuration)).toEqual([{ value: 1, unit: "years" }, { value: 1, unit: "years" }]);
    expect(quotes("flagship:gepardouze", "arms[0]")[0]).toMatch(/for 1 year after first dose$/);
  });

  it("gives GeparNuevo durvalumab 1.5 g every 4 weeks across three parts, not a cumulative 20-week total", () => {
    const gn = spec("flagship:geparnuevo");
    const [dur, placebo] = gn.arms!;
    expect(dur.regimen).toMatch(/^MEDI4736 1\.5 g total intravenously every 4 weeks;/);
    expect(placebo.regimen).toMatch(/^Placebo intravenously every 4 weeks;/);
    expect(dur.regimen).not.toMatch(/20 weeks/);
    for (const arm of gn.arms!) {
      expect(arm.schedules!.map(s => [s.calendarDuration ?? null, s.cycles ?? null])).toEqual([
        [{ value: 2, unit: "weeks" }, null], [{ value: 12, unit: "weeks" }, null], [null, 4],
      ]);
    }
    const q = quotes("flagship:geparnuevo", "arms[0]")[0];
    expect(q).toMatch(/^MEDI4736 1\.5g total i\.v\. every 4 weeks As monotherapy for the first two weeks \(0\.75g absolute\) \(part 1\)/);
    expect(q).toMatch(/nab-paclitaxel 125 mg\/m² every week for 12 weeks \(part 2\)/);
    expect(q).toMatch(/every 2 weeks for 4 cycles \(part 3\)\.$/);
  });

  it("qualifies the GeparNuevo window phase as taken by 117 of 174, not all randomised patients", () => {
    const gn = spec("flagship:geparnuevo");
    expect(gn.notes!.windowPhase).toMatch(/117 of the 174 randomised patients, not all of them/);
    expect(gn.arms![0].schedules![0].description).toMatch(/Only a subset of the randomised patients took part/);
    expect(quotes("flagship:geparnuevo", "notes.windowPhase")).toEqual([
      "In the window-phase durvalumab/placebo alone was given 2 weeks before start of nab-paclitaxel.",
      "A total of 174 patients were randomised, 117 participated in the window-phase.",
    ]);
    expect(quoteFigures(quotes("flagship:geparnuevo", "notes.windowPhase")[1])).toEqual([174, 117]);
    expect(gn.summary).toMatch(/117 of the 174 randomised patients/);
  });
});

describe("flagship decision gates", () => {
  it("admits every gate against the edition, claims included", () => {
    expect(flagshipDecisionGates.map(g => g.id)).toEqual([
      "enzalutamide-seizure-permanent-stop", "pembrolizumab-hepatitis-permanent-stop", "pembrolizumab-hepatitis-withhold-band",
      "pembrolizumab-hepatitis-liver-tumour-withhold-band", "pembrolizumab-hepatitis-liver-tumour-permanent-stop",
      "pembrolizumab-resumption-after-withhold", "pembrolizumab-withhold-12-week-deadline", "pembrolizumab-recurrent-severe-irae-permanent-stop",
    ]);
    for (const g of flagshipDecisionGates) expect(checked.safeParse(g).success, g.id).toBe(true);
    for (const g of flagshipDecisionGates) expect(g.claimIds.every(id => graph.claims.has(id)), g.id).toBe(true);
  });

  it("rejects a gate whose authority, spec, index or claim does not match", () => {
    const seizure = gate("enzalutamide-seizure-permanent-stop");
    const hepatitis = gate("pembrolizumab-hepatitis-permanent-stop");
    const trigger = seizure.reversalTriggers[0];
    for (const patch of [
      { authorityKind: "randomized-protocol", gateStrength: "trial-eligibility" },
      { specIds: ["flagship:arches"] },
      { specIds: ["absent"] },
      { reversalTriggers: [{ ...trigger, condition: { ...trigger.condition, path: "therapyRules[9]" } }] },
      { reversalTriggers: [{ ...trigger, condition: { ...trigger.condition, path: "notes.recurrence" } }] },
    ]) expect(checked.safeParse({ ...seizure, ...patch }).success).toBe(false);
    expect(checked.safeParse({ ...hepatitis, claimIds: ["absent"] }).success).toBe(false);
    expect(DecisionGateSchema.safeParse({ ...seizure, branches: { met: "same", unmet: "same" } }).success).toBe(false);
  });

  it("derives a graph carrying a claim with the gates, which resolves the flagship specs", () => {
    const claim = ClaimSchema.parse({
      id: "flagship-gate-fixture", kind: "safety", situation: { cancer: "prostate" }, statement: "Synthetic admission fixture",
      decisionGates: [gate("enzalutamide-seizure-permanent-stop")],
    });
    const data = { claims: [claim], bindings: [], cohorts: [], consumers: [], defeaters: [] };
    expect(graph.derive(data).claims.has("flagship-gate-fixture")).toBe(true);
    const wrong = { ...claim, decisionGates: [{ ...gate("enzalutamide-seizure-permanent-stop"), specIds: ["flagship:absent"] }] };
    expect(() => graph.derive({ ...data, claims: [wrong] })).toThrow(/Unresolved evidence: flagship:absent/);
  });

  it("expands the real KEYNOTE-522 binding to the same arms when no shared background is declared", () => {
    const binding = graph.bindings.get("keynote-522-os-60m-itt")!;
    expect(binding.background).toBeUndefined();
    expect(armsOf(binding)).toEqual({ intervention: binding.intervention, comparator: binding.comparator });
    expect(armsOf(binding).intervention).toEqual(["pembrolizumab"]);
  });
});
