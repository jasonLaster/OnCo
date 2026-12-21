import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { softTissueSarcoma } from "@/data/reasoning/soft-tissue-sarcoma";
import { graph } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import { compileDecisionModelToTool, distinguishingDimensions } from "./decision-compiler";
import { evaluateEligibilityLite } from "./eligibility";
import { interventionDrugs } from "./intervention";
import { compareOptions } from "./reasoner";
import { DIMENSIONS, situationBranches, type Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "soft-tissue-sarcoma-decision")!;
const evaluate = (s: Situation) => evaluateDecision(g, model, s);
const eligible = (s: Situation) => evaluate(s).filter(o => o.applies).map(o => o.id);
const first: Situation = { cancer: "leiomyosarcoma", stsHistology: ["leiomyosarcoma"], stsSetting: ["advanced-first-line"] };

const STS_SPIKE_ENTITY_IDS = [
  "paper-isg-sts-final-2020", "paper-strass-strexit-2023", "paper-lms-04-survival-2024",
  "paper-announce-2020", "paper-palette-2012", "paper-trabectedin-final-2019",
  "paper-eribulin-lipo-2017", "paper-eribulin-lms-2019",
  "geddis", "palette", "sar-3007", "eribulin-309",
] as const;

describe("Adult soft-tissue sarcoma", () => {
  it("does not admit a bone sarcoma even with a conflicting soft-tissue histology", () => {
    for (const cancer of ["osteosarcoma", "chondrosarcoma", "ewing-sarcoma", "bone-sarcoma"]) {
      for (const option of model.options) {
        const branches = situationBranches(option.appliesTo);
        const patient = { ...branches[0], cancer };
        expect(evaluate(patient).find(o => o.id === option.id)?.eligibility).toBe("ineligible");
        expect(evaluateEligibilityLite(branches, patient, g.cancerParents).eligibility).toBe("ineligible");
      }
    }
    expect(eligible({ ...first, cancer: "liposarcoma" })).toEqual([]);
    expect(eligible({ ...first, cancer: "sarcoma" })).toEqual([]);
  });

  it("keeps regimen comparisons separate and selects the final reports", () => {
    const pairs = compareOptions(g, model, first).pairs;
    for (const key of ["sts-eortc-os", "sts-eortc-response", "sts-lms-os", "sts-geddis-landmark"]) {
      expect(pairs.some(p => p.claims.includes(key)), key).toBe(true);
    }
    expect(g.supersededBy("sts-isg-early-dfs")).toBe("sts-isg-dfs");
    expect(g.supersededBy("sts-lms-early-pfs")).toBe("sts-lms-pfs");
    expect(g.supersededBy("sts-trab-interim-os")).toBe("sts-trab-os");
    expect(g.results.get("sts-lms-os")?.pmid).toBe("39231341");
    expect(g.results.get("sts-announce-os")?.pmid).toBe("32259228");
    expect(g.results.get("sts-eortc-os")?.result).toMatchObject({ confidenceInterval: { levelPercent: 95.5 } });
    // The PALETTE abstract omits the repeated level. The global result is explicit in PMC4777611.
    expect(g.results.get("sts-palette-os")?.result).toMatchObject({ confidenceInterval: { levelPercent: 95, lower: 0.67, upper: 1.11 } });
    expect(g.claims.get("sts-cell-addition")?.searches[0].ongoingTrials).toEqual(["NCT06277154"]);
  });

  it("separates local treatment, later-line eligibility and histology", () => {
    const local: Situation = { ...first, stsSetting: ["high-risk-limb-trunk"] };
    expect(eligible(local)).toEqual(["sts-standard"]);
    expect(eligible({ ...local, cancer: "retroperitoneal-sarcoma" })).toEqual([]);
    expect(eligible({ ...local, cancer: "liposarcoma", stsHistology: ["liposarcoma"] })).toEqual([]);
    expect(eligible({ ...local, cancer: "liposarcoma", stsHistology: ["high-grade-myxoid-liposarcoma"] })).toEqual(["sts-standard"]);
    const later: Situation = { ...first, stsSetting: ["advanced-after-anthracycline-and-another"], stsAngiogenesisInhibitor: ["naive"] };
    expect(eligible(later)).toEqual(["sts-pazopanib", "sts-trabectedin", "sts-dacarbazine"]);
    expect(eligible({ ...later, stsSetting: ["advanced-after-chemotherapy"], stsAngiogenesisInhibitor: ["exposed"] })).toEqual([]);
    expect(eligible({ ...later, cancer: "liposarcoma", stsHistology: ["high-grade-myxoid-liposarcoma"] }))
      .toEqual(["sts-trabectedin", "sts-dacarbazine", "sts-eribulin"]);
  });

  it("requires both markers and prior therapy and keeps the mixed safety denominator separate", () => {
    const syn: Situation = { cancer: "synovial-sarcoma", stsHistology: ["synovial-sarcoma"], stsSetting: ["advanced-after-chemotherapy"],
      stsHla: ["eligible-a02"], stsMageA4: ["positive"], stsPriorBackbone: ["anthracycline-or-ifosfamide"] };
    const afami = (s: Situation) => evaluate(s).find(o => o.id === "sts-afami-cel")!;
    expect(afami(syn).applies).toBe(true);
    expect(afami(syn).openDefeaters).toContain("sts-spear-no-control");
    expect(afami(syn).openDefeaters).toContain("sts-spear-survival");
    for (const key of ["stsHla", "stsMageA4", "stsPriorBackbone"] as const) {
      expect(afami({ ...syn, [key]: undefined }).missingDimensions).toEqual([key]);
    }
    expect(afami({ ...syn, stsHla: ["ineligible"] }).eligibility).toBe("ineligible");
    expect(afami({ ...syn, stsMageA4: ["negative"] }).eligibility).toBe("ineligible");
    expect(afami({ ...syn, stsPriorBackbone: ["neither"] }).eligibility).toBe("ineligible");
    expect(g.results.get("sts-spear-response")?.result).toMatchObject({ groups: [{ numerator: 17, denominator: 44 }] });
    for (const key of ["sts-spear-os", "sts-spear-crs", "sts-spear-icans"]) {
      expect(afami(syn).argumentsAgainst.map(a => a.claim)).toContain(key);
      expect(g.results.get(key)?.result).toMatchObject({ cohort: "sts-spear", groupBasis: "single-group" });
    }
    expect(g.cohorts.get("sts-spear")?.n).toBe(52);
  });

  it("gives every new record an inbound link and cites current results without unresolved overlap", () => {
    for (const id of STS_SPIKE_ENTITY_IDS) {
      const entity = graph().must(id);
      expect(graph().incoming(entity.id).size, entity.id).toBeGreaterThan(0);
      if (entity.kind !== "paper") continue;
      expect(entity.trials?.length).toBeGreaterThan(0);
      for (const trial of entity.trials ?? []) expect(graph().get(trial)).toHaveProperty("keyPapers", expect.arrayContaining([entity.id]));
    }
    for (const b of softTissueSarcoma.bindings) {
      const r = g.results.get(b.result)!.result;
      expect("cohort" in r && g.cohorts.get(r.cohort!)?.n, b.result).toBeGreaterThan(0);
    }
    for (const c of softTissueSarcoma.claims) {
      const claim = g.claims.get(c.id)!;
      expect(g.doubts(claim).filter(d => d.status === "open" && d.key.includes("overlap")), c.id).toEqual([]);
      for (const line of claim.evidence) if (line.result) expect(g.supersededBy(line.result)).toBeFalsy();
    }
  });

  it("compiles every option with source text and recognised drugs, with no claim on both sides", () => {
    const tool = compileDecisionModelToTool(g, model, {
      cancerId: "sarcoma", entityIds: [], title: model.title, short: "Sarcoma", lede: model.title, icon: "question",
      guideline: { label: "GeDDiS", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5622179/" },
      questions: distinguishingDimensions(model).map(d => ({
        id: d, label: d, icon: "question",
        options: [...DIMENSIONS[d].map(value => ({ value, label: value, set: { [d]: [value] },
          ...(d === "stsHistology" ? { cancer: value === "high-grade-myxoid-liposarcoma" ? "liposarcoma" : value } : {}) })),
          { value: "unknown", label: "Unknown" }],
      })),
      unasked: [], toolQuestions: [], notes: [], links: [], asOf: "2026-12-12",
    });
    const drugs = new Set(model.options.flatMap(o => interventionDrugs(o.intervention)));
    for (const drug of ["doxorubicin", "ifosfamide", "trabectedin", "pazopanib", "eribulin", "dacarbazine", "gemcitabine", "docetaxel"]) {
      expect(drugs.has(drug), drug).toBe(true);
    }
    for (const drug of drugs) expect(graph().get(drug)?.kind, drug).toBe("drug");
    for (const o of model.options) {
      const against = new Set(o.argumentsAgainst.map(a => a.claim));
      expect(o.argumentsFor.filter(a => against.has(a.claim)), o.id).toEqual([]);
      const sources = new Set([...o.argumentsFor, ...o.argumentsAgainst].flatMap(a =>
        g.claims.get(a.claim)!.evidence.map(line => line.quote?.text ?? g.results.get(line.result!)?.result.source.text)));
      const card = tool.cards.find(c => c.id === o.id)!;
      expect(card.quotes.length, o.id).toBeGreaterThan(0);
      for (const q of card.quotes) {
        expect(sources.has(q.text), o.id).toBe(true);
        expect(q.source.url).toMatch(/^https:\/\//);
      }
    }
  });
});
