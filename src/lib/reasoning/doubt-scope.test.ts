import { describe, expect, it } from "vitest";
import { ArgumentGraph, DefeaterSchema, type ArgumentData, type Claim, type Defeater } from "./argument";
import { RuleSchema, type Rule } from "./criterion";
import type { DecisionModel } from "./decision";
import { compareOptions } from "./reasoner";
import { argumentGraph, decisionModels } from "@/data/reasoning";

const SAMPLE_SHA = "bc7bd41ead54aae1d70353da2d57c2ffbf304a56e814db881b25f1a47a7bc03f";

const MESO_CONFIRM_PRIOR_RULE: Rule = RuleSchema.parse({
  id: "doubt-meso-confirm-prior",
  subject: { kind: "doubt", id: "meso-confirm-prior" },
  statedAs: "required",
  criterion: { atom: "dimension", dimension: "mesoCheckpointHistory", values: ["previously-treated"] },
  reach: { kind: "all" },
  source: {
    kind: "paper",
    ref: "PMID:40691143",
    path: "defeater:meso-confirm-prior",
    quote: "CONFIRM excluded prior checkpoint therapy. It leaves nivolumab after first-line checkpoint inhibitors unanswered.",
    quoteSha256: SAMPLE_SHA,
  },
  trust: "checked",
  lost: [],
});

const CLL_ALPINE_RULE: Rule = RuleSchema.parse({
  id: "doubt-cll-alpine-venetoclax-exposed",
  subject: { kind: "doubt", id: "cll-alpine-venetoclax-exposed" },
  statedAs: "required",
  criterion: { not: { atom: "dimension", dimension: "cllPriorTargeted", values: ["targeted-therapy-naive"] } },
  reach: { kind: "all" },
  source: {
    kind: "paper",
    ref: "PMID:39316666",
    path: "defeater:cll-alpine-venetoclax-exposed",
    quote: "ALPINE excluded patients previously given a BTK inhibitor, and the share of venetoclax-exposed patients is not known.",
    quoteSha256: "1d5057c15f370972738d903d03d94235d528553b5fb6fc4e03cf327fadadf2ca",
  },
  trust: "checked",
  lost: [],
});

function syntheticGraph(appliesWhen?: Rule): { graph: ArgumentGraph; model: DecisionModel } {
  const claim: Claim = {
    id: "syn-claim-effect",
    statement: "Treatment A improves survival against control in randomized evidence.",
    kind: "effect",
    situation: { cancer: "pleural-mesothelioma" },
    outcome: { endpoint: "overall-survival" },
    intervention: ["nivolumab"],
    comparator: [],
    evidence: [{ result: "syn-res-1", direction: "supports", inference: "randomized-comparison", applicability: {} }],
    premises: [],
    searches: [],
  };
  const defeater: Defeater = DefeaterSchema.parse({
    id: "syn-doubt-prior",
    target: { claim: "syn-claim-effect" },
    kind: "undercutting",
    statement: "Trial excluded patients previously treated with checkpoint therapy.",
    basis: { result: "syn-res-1" },
    status: "open",
    ...(appliesWhen ? { appliesWhen } : {}),
  });
  const data: ArgumentData = {
    claims: [claim],
    defeaters: [defeater],
    bindings: [
      {
        result: "syn-res-1",
        population: { cancer: "pleural-mesothelioma" },
        endpoint: "overall-survival",
        intervention: ["nivolumab"],
        comparator: [],
        comparatorKind: "placebo",
      },
    ],
    cohorts: [{ id: "syn-cohort-1", description: "Synthetic randomized cohort" }],
    consumers: [],
  };
  const results = new Map([
    [
      "syn-res-1",
      {
        pmid: "40691143",
        result: {
          id: "syn-res-1",
          kind: "hazard-ratio",
          cohort: "syn-cohort-1",
          endpoint: "overall-survival",
          estimate: 0.72,
          ci: [0.58, 0.89],
          events: 180,
          source: { quote: "HR 0.72 (95% CI 0.58 to 0.89)" },
        } as never,
      },
    ],
  ]);
  const graph = new ArgumentGraph(data, results);
  const model: DecisionModel = {
    id: "syn-decision",
    title: "Synthetic mesothelioma decision",
    situation: { cancer: "pleural-mesothelioma" },
    options: [
      {
        id: "syn-opt-a",
        label: "Nivolumab",
        appliesTo: { cancer: "pleural-mesothelioma" },
        intervention: ["nivolumab"],
        requiresPrior: [],
        conflictsWith: [],
        argumentsFor: [{ claim: "syn-claim-effect", summary: "Improved overall survival against placebo." }],
        argumentsAgainst: [],
        uncertainties: [],
      },
    ],
  };
  return { graph, model };
}

describe("Q3 doubt-scope (appliesWhen)", () => {
  it("accepts optional appliesWhen on DefeaterSchema and stays backward-compatible without it", () => {
    const base = {
      id: "legacy-doubt",
      target: { claim: "some-claim" },
      kind: "undercutting" as const,
      statement: "Legacy doubt without appliesWhen.",
      basis: { claim: "some-claim" },
      status: "open" as const,
    };
    expect(DefeaterSchema.parse(base).appliesWhen).toBeUndefined();
    const withRule = DefeaterSchema.parse({ ...base, appliesWhen: MESO_CONFIRM_PRIOR_RULE });
    expect(withRule.appliesWhen?.id).toBe("doubt-meso-confirm-prior");
  });

  it("sets aside a checked doubt ONLY when positively not-met, and records plain explanation and witness", () => {
    const { graph, model } = syntheticGraph(MESO_CONFIRM_PRIOR_RULE);
    const cmp = compareOptions(graph, model, {
      cancer: "pleural-mesothelioma",
      mesoCheckpointHistory: ["naive"],
    });
    const opt = cmp.options[0]!;
    expect(opt.verdict).toBe("supported");
    expect(opt.openDefeaters).toEqual([]);
    expect(opt.setAsideDoubts).toHaveLength(1);
    const sa = opt.setAsideDoubts[0]!;
    expect(sa.id).toBe("syn-doubt-prior");
    expect(sa.ruleId).toBe("doubt-meso-confirm-prior");
    expect(sa.witness.ruleIds).toEqual(["doubt-meso-confirm-prior"]);
    expect(sa.source.kind).toBe("paper");
    expect(sa.reason).toContain("prior checkpoint therapy");
    expect(sa.reason).toContain("naive");
    expect(sa.reason).not.toMatch(/[—–]/);
    expect(sa.reason).not.toContain("mesoCheckpointHistory");
  });

  it("still blocks when appliesWhen evaluates to unknown or met", () => {
    const { graph, model } = syntheticGraph(MESO_CONFIRM_PRIOR_RULE);

    const unknownCmp = compareOptions(graph, model, { cancer: "pleural-mesothelioma" });
    expect(unknownCmp.options[0]!.verdict).toBe("uncertain");
    expect(unknownCmp.options[0]!.openDefeaters).toEqual(["syn-doubt-prior"]);
    expect(unknownCmp.options[0]!.setAsideDoubts).toEqual([]);

    const metCmp = compareOptions(graph, model, {
      cancer: "pleural-mesothelioma",
      mesoCheckpointHistory: ["previously-treated"],
    });
    expect(metCmp.options[0]!.verdict).toBe("uncertain");
    expect(metCmp.options[0]!.openDefeaters).toEqual(["syn-doubt-prior"]);
    expect(metCmp.options[0]!.setAsideDoubts).toEqual([]);
  });

  it("still blocks when appliesWhen trust is quoted, inferred, or rejected", () => {
    for (const trust of ["quoted", "inferred", "rejected"] as const) {
      const rule = RuleSchema.parse({ ...MESO_CONFIRM_PRIOR_RULE, trust });
      const { graph, model } = syntheticGraph(rule);
      const cmp = compareOptions(graph, model, {
        cancer: "pleural-mesothelioma",
        mesoCheckpointHistory: ["naive"],
      });
      expect(cmp.options[0]!.verdict, trust).toBe("uncertain");
      expect(cmp.options[0]!.openDefeaters, trust).toEqual(["syn-doubt-prior"]);
      expect(cmp.options[0]!.setAsideDoubts, trust).toEqual([]);
    }
  });

  it("flips pleural-mesothelioma-decision / meso-salvage from uncertain to supported when mesoCheckpointHistory is naive", () => {
    const model = decisionModels.find(m => m.id === "pleural-mesothelioma-decision");
    expect(model).toBeDefined();

    // Baseline without appliesWhen on meso-confirm-prior: uncertain, blocked by meso-confirm-prior
    const liveGraph = argumentGraph();
    const baselineData: ArgumentData = {
      claims: [...liveGraph.claims.values()],
      defeaters: liveGraph.defeaters.map(d => {
        if (d.id !== "meso-confirm-prior") return d;
        const { appliesWhen: _stripped, ...rest } = d;
        return rest;
      }),
      bindings: [...liveGraph.bindings.values()],
      cohorts: [...liveGraph.cohorts.values()],
      consumers: liveGraph.consumers,
      inputs: liveGraph.inputs,
    };
    const baselineGraph = new ArgumentGraph(baselineData, liveGraph.results, { cancerParents: liveGraph.cancerParents });
    const mesoSalvage = model!.options.find(o => o.id === "meso-salvage")!;
    const branch = Array.isArray(mesoSalvage.appliesTo) ? mesoSalvage.appliesTo[0]! : mesoSalvage.appliesTo;
    const naivePatient = { ...branch, mesoCheckpointHistory: ["naive"] as const };

    const baselineOpt = compareOptions(baselineGraph, model!, naivePatient).options.find(o => o.id === "meso-salvage")!;
    expect(baselineOpt.verdict).toBe("uncertain");
    expect(baselineOpt.openDefeaters).toEqual(["meso-confirm-prior"]);

    // Live graph (Edition 65+) already carries checked appliesWhen on meso-confirm-prior:
    const liveNaiveOpt = compareOptions(liveGraph, model!, naivePatient).options.find(o => o.id === "meso-salvage")!;
    expect(liveNaiveOpt.verdict).toBe("supported");
    expect(liveNaiveOpt.setAsideDoubts.map(d => d.id)).toContain("meso-confirm-prior");

    // With checked appliesWhen attached to meso-confirm-prior: flips uncertain -> supported
    const overlaidData: ArgumentData = {
      claims: [...baselineGraph.claims.values()],
      defeaters: baselineGraph.defeaters.map(d =>
        d.id === "meso-confirm-prior" ? { ...d, appliesWhen: MESO_CONFIRM_PRIOR_RULE } : d,
      ),
      bindings: [...baselineGraph.bindings.values()],
      cohorts: [...baselineGraph.cohorts.values()],
      consumers: baselineGraph.consumers,
      inputs: baselineGraph.inputs,
    };
    const q3Graph = new ArgumentGraph(overlaidData, baselineGraph.results, { cancerParents: baselineGraph.cancerParents });

    const naiveOpt = compareOptions(q3Graph, model!, naivePatient).options.find(o => o.id === "meso-salvage")!;
    expect(naiveOpt.verdict).toBe("supported");
    expect(naiveOpt.openDefeaters).toEqual([]);
    expect(naiveOpt.setAsideDoubts.map(d => d.id)).toEqual(["meso-confirm-prior"]);

    // When prior checkpoint therapy is unknown or previously-treated, meso-confirm-prior still blocks
    const { mesoCheckpointHistory: _omitted, ...withoutHistory } = naivePatient;
    const unknownOpt = compareOptions(q3Graph, model!, withoutHistory).options.find(o => o.id === "meso-salvage")!;
    expect(unknownOpt.openDefeaters).toContain("meso-confirm-prior");
    expect(unknownOpt.setAsideDoubts).toEqual([]);

    const priorOpt = compareOptions(q3Graph, model!, {
      ...branch,
      mesoCheckpointHistory: ["previously-treated"],
    }).options.find(o => o.id === "meso-salvage")!;
    expect(priorOpt.openDefeaters).toContain("meso-confirm-prior");
    expect(priorOpt.setAsideDoubts).toEqual([]);
  });

  it("sets aside cll-alpine-venetoclax-exposed on cll-treatment-decision for targeted-therapy-naive patients", () => {
    const model = decisionModels.find(m => m.id === "cll-treatment-decision");
    expect(model).toBeDefined();
    const baselineGraph = argumentGraph();

    const overlaidData: ArgumentData = {
      claims: [...baselineGraph.claims.values()],
      defeaters: baselineGraph.defeaters.map(d =>
        d.id === "cll-alpine-venetoclax-exposed" ? { ...d, appliesWhen: CLL_ALPINE_RULE } : d,
      ),
      bindings: [...baselineGraph.bindings.values()],
      cohorts: [...baselineGraph.cohorts.values()],
      consumers: baselineGraph.consumers,
      inputs: baselineGraph.inputs,
    };
    const q3Graph = new ArgumentGraph(overlaidData, baselineGraph.results, { cancerParents: baselineGraph.cancerParents });

    const naiveOpt = compareOptions(q3Graph, model!, {
      cancer: "cll",
      cllLine: ["relapsed-refractory"],
      cllPriorTargeted: ["targeted-therapy-naive"],
    }).options.find(o => o.id === "cll-zanubrutinib-relapsed")!;
    expect(naiveOpt.openDefeaters).not.toContain("cll-alpine-venetoclax-exposed");
    expect(naiveOpt.setAsideDoubts.map(d => d.id)).toEqual([
      "cll-alpine-venetoclax-exposed",
      "cll-alpine-cardiac-venetoclax-exposed",
    ]);
    const venDoubt = naiveOpt.setAsideDoubts.find(d => d.id === "cll-alpine-venetoclax-exposed")!;
    expect(venDoubt.reason).toContain("prior targeted therapy");
    expect(venDoubt.reason).toContain("targeted therapy naive");

    // When cllPriorTargeted is omitted (unknown), cll-alpine-venetoclax-exposed still blocks
    const unknownOpt = compareOptions(q3Graph, model!, {
      cancer: "cll",
      cllLine: ["relapsed-refractory"],
    }).options.find(o => o.id === "cll-zanubrutinib-relapsed")!;
    expect(unknownOpt.openDefeaters).toContain("cll-alpine-venetoclax-exposed");
    expect(unknownOpt.setAsideDoubts).toEqual([]);
  });
});
