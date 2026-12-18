import { testMeasurement } from "../../../scripts/evals/test-report";
import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { ArgumentGraph, ClaimSchema } from "./argument";
import { argumentGraphAsOf, asOfReportOf, asOfYear, chainOf, replayChain } from "./as-of";
import { DecisionModelSchema, eligibilityOf, evaluateDecision, optionSituations } from "./decision";
import { evaluateEligibilityLite } from "./eligibility";
import { runEvalV6, V6_AXES, v6Trajectories } from "./eval-v6-trajectories";
import { compareOptions, crossSetting, validatePlan } from "./reasoner";
import type { Situation } from "./situation";

const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 120_000);
const g = argumentGraph();
const model = (id: string) => {
  const m = decisionModels.find(x => x.id === id);
  if (!m) throw new Error(`no model ${id}`);
  return m;
};

describe("as of a date", () => {
  it("reads a year, a year string or an ISO date, and refuses anything else", () => {
    expect(asOfYear(2023)).toBe(2023);
    expect(asOfYear("2023")).toBe(2023);
    expect(asOfYear("2023-10-21")).toBe(2023);
    expect(() => asOfYear("October 2023")).toThrow();
    expect(() => asOfYear(2023.5)).toThrow();
  });

  it("as of today is the live graph: nothing hidden, every supersession head kept", () => {
    const view = argumentGraphAsOf(g, 2026);
    const report = asOfReportOf(view)!;
    expect(report.hidden).toEqual([]);
    expect(report.reopenedDefeaters).toEqual([]);
    expect(view.results.size).toBe(g.results.size);
    expect(view.claims.size).toBe(g.claims.size);
  });

  it("revises IMbrave050: recurrence-free survival excluded no difference at the 2023 interim and not at the later analysis", () => {
    expect(chainOf(g, "hcc-im050-rfs")).toEqual(["hcc-im050-rfs-interim", "hcc-im050-rfs"]);
    const [before, interim, update] = replayChain(g, "hcc-im050-rfs", [2022, "2023", "2026-12-11"]);
    expect(before.head).toBeUndefined();
    expect(interim).toMatchObject({ head: "hcc-im050-rfs-interim", pmid: "37871608", year: 2023, excludesNull: true });
    expect(update).toMatchObject({ head: "hcc-im050-rfs", pmid: "41580093", year: 2026, excludesNull: false });
    // The as-of graph drops the later cut, so a claim citing only it is not yet evidenced in 2023.
    const view2023 = argumentGraphAsOf(g, 2023);
    expect(view2023.results.has("hcc-im050-rfs")).toBe(false);
    expect(view2023.supersededBy("hcc-im050-rfs-interim")).toBeUndefined();
    expect(g.supersededBy("hcc-im050-rfs-interim")).toBe("hcc-im050-rfs");
  });

  it("replays the other chains in publication order", () => {
    const heads = (id: string, years: number[]) => replayChain(g, id, years).map(v => v.head ?? null);
    expect(heads("olympia-idfs-hr-itt-2026", [2021, 2022, 2026])).toEqual(["olympia-idfs-hr-itt-2021", "olympia-idfs-hr-itt-2022", "olympia-idfs-hr-itt-2026"]);
    expect(heads("adaura-os-hr-itt-2026", [2022, 2023, 2026])).toEqual([null, "adaura-os-hr-itt-2023", "adaura-os-hr-itt-2026"]);
    expect(heads("hn-k048-combo-os-total-2025", [2019, 2023, 2025])).toEqual(["hn-k048-combo-os-total-2019", "hn-k048-combo-os-total-2023", "hn-k048-combo-os-total-2025"]);
    expect(heads("idea-dfs-hr-mitt-2020", [2018, 2020])).toEqual(["idea-dfs-hr-mitt-2018", "idea-dfs-hr-mitt-2020"]);
  });
});

describe("a patient stated at a parent cancer (engine fix 1)", () => {
  const btc = model("biliary-tract-treatment-decision");
  const durva = btc.options.find(o => o.id === "btc-durvalumab-gemcis")!;
  const first = { ...optionSituations(durva)[0], cancer: "biliary-tract-cancer" } as Situation;

  it("is undetermined, on the cancer, for an option written for its subtypes; engine and browser agree", () => {
    const own = eligibilityOf(first, durva.appliesTo, g.cancerParents);
    expect(own.eligibility).toBe("undetermined");
    expect(own.missingDimensions[0]).toBe("cancer");
    const ev = new Map(evaluateDecision(g, btc, first).map(o => [o.id, o]));
    expect(ev.get("btc-durvalumab-gemcis")!.eligibility).toBe("undetermined");
    expect(ev.get("btc-durvalumab-gemcis")!.missingDimensions).toContain("cancer");
    expect(ev.get("btc-gemcis")!.eligibility).toBe("applies");
    for (const o of btc.options) {
      const e = ev.get(o.id)!;
      expect(evaluateEligibilityLite(optionSituations(o), first, g.cancerParents), o.id).toEqual({ eligibility: e.eligibility, missingDimensions: e.missingDimensions });
    }
  });

  it("stays ineligible for a cancer outside the option's, and applies once the subtype is named", () => {
    expect(eligibilityOf({ ...first, cancer: "ampullary" }, durva.appliesTo, g.cancerParents).eligibility).toBe("ineligible");
    expect(eligibilityOf({ ...first, cancer: "hcc" }, durva.appliesTo, g.cancerParents).eligibility).toBe("ineligible");
    expect(eligibilityOf({ ...first, cancer: "cholangiocarcinoma" }, durva.appliesTo, g.cancerParents).eligibility).toBe("applies");
  });

  it("is still ruled out when the subtype would not rescue it", () => {
    // Every subtype branch is contradicted by a stated fact: the parent cancer is not what keeps it open.
    const later = { ...first, phase: ["metastatic-later-line"] } as Situation;
    expect(eligibilityOf(later, durva.appliesTo, g.cancerParents).eligibility).toBe("ineligible");
  });
});

describe("options in disjoint settings (engine fix 2)", () => {
  const hcc = model("hcc-treatment-decision");
  const opt = (id: string) => hcc.options.find(o => o.id === id)!;

  it("are never paired head to head across settings: adjuvant surveillance and first-line atezolizumab with bevacizumab", () => {
    expect(crossSetting(opt("hcc-atezo-bev"), opt("hcc-surveillance"), g.cancerParents)).toBe(true);
    const pair = compareOptions(g, hcc, { cancer: "hcc" } as Situation).pairs.find(p => [p.a, p.b].includes("hcc-atezo-bev") && [p.a, p.b].includes("hcc-surveillance"))!;
    expect(pair).toMatchObject({ relation: "incomparable", claims: [], crossSetting: true });
  });

  it("still pairs options in one setting that a trial compared", () => {
    expect(crossSetting(opt("hcc-atezo-bev"), opt("hcc-lenvatinib"), g.cancerParents)).toBe(false);
    for (const m of decisionModels) {
      for (const p of compareOptions(g, m, m.situation).pairs) if (p.crossSetting) expect(p.claims, `${m.id} ${p.a}/${p.b}`).toEqual([]);
    }
  }, SLOW_MS);
});

describe("combination safety evidence for a drug given with a typed modality", () => {
  const situation = { cancer: "breast-cancer", phase: ["adjuvant-after-primary-surgery"] };
  const rt = { kind: "radiotherapy" as const, id: "whole-breast-radiotherapy" };
  const claims = [
    { id: "syn-capecitabine-effect", statement: "Capecitabine after surgery.", kind: "effect", situation, intervention: ["capecitabine"] },
    { id: "syn-rt-effect", statement: "Radiotherapy after surgery.", kind: "effect", situation, intervention: [rt] },
    { id: "syn-capecitabine-rt-safety", statement: "Skin and bowel toxicity of capecitabine given with whole-breast radiotherapy.", kind: "safety", situation, intervention: ["capecitabine", rt] },
    { id: "syn-no-trial", statement: "No trial has tested capecitabine with radiotherapy.", kind: "absence", situation, intervention: ["capecitabine", rt],
      searches: [{ registry: "clinicaltrials.gov", query: "capecitabine radiotherapy", url: "https://clinicaltrials.gov/search?term=capecitabine%20radiotherapy", on: "2026-12-11", found: 0, reading: "A synthetic record for this test." }] },
  ];
  const m = DecisionModelSchema.parse({
    id: "syn-decision", title: "Synthetic", situation,
    options: [
      { id: "syn-capecitabine", label: "Capecitabine", appliesTo: situation, intervention: ["capecitabine"], argumentsFor: [{ claim: "syn-capecitabine-effect", summary: "x" }] },
      { id: "syn-rt", label: "Radiotherapy", appliesTo: situation, intervention: [rt], argumentsFor: [{ claim: "syn-rt-effect", summary: "x" }] },
    ],
  });

  it("warns on a drug with typed radiotherapy, and leaves the drug-only untested-combination rule alone", () => {
    const parsed = claims.map(c => ClaimSchema.parse(c));
    const syn = new ArgumentGraph({ claims: parsed, defeaters: [], bindings: [], cohorts: [], consumers: [] }, new Map(), { cancerParents: g.cancerParents });
    const r = validatePlan(syn, m, situation as Situation, ["syn-capecitabine", "syn-rt"]);
    const w = r.combinationWarnings.find(x => x.kind === "combination-safety-evidence");
    expect(w).toMatchObject({ options: ["syn-capecitabine", "syn-rt"], claims: ["syn-capecitabine-rt-safety"] });
    expect(r.issues.some(i => i.kind === "combination-safety-evidence" && i.option === "syn-rt")).toBe(true);
    // Radiotherapy is not a drug: the absence rule reads drugs, and one side has none, so the absence record that names
    // both is not read as an untested combination of these two options.
    expect(r.combinationWarnings.filter(x => x.kind === "untested-combination")).toEqual([]);
    // Two options that give the same typed modality share it and are not measured "together".
    const same = DecisionModelSchema.parse({ ...m, options: [m.options[1], { ...m.options[1], id: "syn-rt-2" }] });
    expect(validatePlan(syn, same, situation as Situation, ["syn-rt", "syn-rt-2"]).combinationWarnings).toEqual([]);
  });
});

describe("Eval v6", () => {
  it("has eighteen trajectories, every axis, and every trajectory scored on fidelity and readability", () => {
    const ts = v6Trajectories();
    expect(ts.map(t => t.id)).toEqual(Array.from({ length: 18 }, (_, i) => i + 1));
    const axes = new Set(ts.flatMap(t => t.checks.map(c => c.axis)));
    expect([...axes].sort()).toEqual([...V6_AXES].sort());
    for (const t of ts) {
      expect(t.checks.some(c => c.axis === "explanation-fidelity"), t.slug).toBe(true);
      expect(t.checks.some(c => c.axis === "readability"), t.slug).toBe(true);
    }
  });

  it("fails nothing but the gaps it declares in the corpus", () => {
    const recordResult = testMeasurement("v6");
    const report = runEvalV6(g);
    recordResult(report);
    const unexpected = report.checks.filter(c => !c.pass && !c.knownGap && !c.soft);
    expect(unexpected.map(c => `T${c.trajectory} [${c.axis}] ${c.name}: ${c.detail}`)).toEqual([]);
    // A known gap is headroom: it is counted, never scored as a pass.
    for (const c of report.checks.filter(x => x.knownGap)) expect(c.pass, `${c.name} passes: remove its knownGap`).toBe(false);
    // The tone rule is a house rule, never soft.
    expect(report.checks.filter(c => c.name === "house tone" && !c.pass)).toEqual([]);
    expect(report.unexpectedFailures).toBe(0);
  }, SLOW_MS);
});
