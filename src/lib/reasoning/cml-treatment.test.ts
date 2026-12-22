import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { describe, expect, it, vi } from "vitest";
import { ReasoningStandingSection } from "@/components/ReasoningStandingSection";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { cmlTreatment } from "@/data/reasoning/cml-treatment";
import { graph } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import { compileDecisionModelToTool, distinguishingDimensions } from "./decision-compiler";
import { interventionDrugs } from "./intervention";
import { compareOptions } from "./reasoner";
import { DIMENSIONS, type Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "cml-treatment-decision")!;
const evaluate = (s: Situation) => evaluateDecision(g, model, s);
const eligible = (s: Situation) => evaluate(s).filter(o => o.applies).map(o => o.id);
const first: Situation = { cancer: "cml-chronic-phase", cmlSetting: ["newly-diagnosed"] };
const later: Situation = { cancer: "cml-chronic-phase", cmlSetting: ["resistant-or-intolerant-after-multiple"] };

const CML_SPIKE_ENTITY_IDS = [
  "paper-cml-iris-2017", "paper-cml-dasision-2016", "paper-cml-enestnd-2016", "paper-cml-enestnd-2021",
  "paper-cml-bfore-2022", "paper-cml-asc4first-2024", "paper-cml-ascembl-2021", "paper-cml-ascembl-2023",
  "paper-cml-pace-2018", "paper-cml-optic-2021", "paper-cml-asciminib-t315i-2024", "paper-cml-stim1-2017",
  "paper-cml-euro-ski-2018", "paper-cml-euro-ski-2024",
  "cml-iris", "cml-enestnd", "cml-bfore", "cml-ascembl", "cml-pace", "cml-optic",
  "cml-asciminib-phase-1", "cml-stim1", "cml-euro-ski",
] as const;

describe("Chronic-phase CML treatment", () => {
  it("requires chronic phase and distinguishes pooled, stratum and single-agent comparisons", () => {
    expect(eligible({ ...first, cancer: "cml" })).toEqual([]);
    expect(eligible({ ...first, cancer: "cml-advanced-phase" })).toEqual([]);
    expect(eligible(first)).toEqual(["cml-imatinib", "cml-dasatinib", "cml-nilotinib", "cml-bosutinib", "cml-asciminib-first"]);
    const pairs = compareOptions(g, model, first).pairs;
    for (const key of ["dasision-os", "enestnd-os", "bfore-os", "asc4first-imatinib"]) {
      expect(pairs.some(p => p.claims.includes("cml-" + key)), key).toBe(true);
    }
    expect(pairs.flatMap(p => p.claims)).not.toContain("cml-asc4first-mmr");
    expect(g.cohorts.get("cml-asc4first-imatinib")?.containedIn).toBe("cml-asc4first");
  });

  it("keeps missing mutation status open, excludes V299L from ASCEMBL and uses separate T315I evidence", () => {
    expect(evaluate(later).find(o => o.id === "cml-asciminib-later")?.missingDimensions).toEqual(["cmlMutation"]);
    expect(eligible({ ...later, cmlMutation: ["v299l"] })).toEqual(["cml-ponatinib-later"]);
    expect(eligible({ ...later, cmlMutation: ["t315i"] })).toEqual(["cml-ponatinib-t315i", "cml-asciminib-t315i-option"]);
    expect(eligible({ ...later, cmlSetting: ["resistant-or-intolerant-after-one"], cmlMutation: ["neither"] })).toEqual([]);
    expect(g.results.get("cml-asciminib-t315i")?.pmid).toBe("38755421");
    expect(g.results.get("cml-optic-response")?.result).toMatchObject({ assessment: "At 12 months",
      groups: [{ percent: 44.1 }, { percent: 29 }, { percent: 23.1 }] });
    expect(g.results.get("cml-optic-t315i")?.result).toMatchObject({ assessment: "Cumulative by 12 months", cohort: "cml-optic-t315i" });
  });

  it("flags T315I at diagnosis and separates prior ponatinib exposure from a treatment comparison", () => {
    const rows = evaluate({ ...first, cmlMutation: ["t315i"] }).filter(o => o.applies);
    expect(rows).toHaveLength(5);
    for (const row of rows) {
      expect(row.label).toContain("T315I");
      expect(row.uncertainties.map(u => u.claim)).toContain("cml-no-first-line-t315i");
    }
    const key = "cml-asciminib-t315i-prior-ponatinib";
    expect(g.claims.get(key)?.kind).toBe("rate");
    expect(g.results.get(key)?.result).toMatchObject({ groupBasis: "received-treatment", cohort: "cml-asciminib-evaluable",
      groups: [{ percent: 34.6 }, { percent: 68.4 }] });
    expect(g.claims.get("cml-no-second-line-after-one-tki")?.situation).toMatchObject({
      cmlSetting: ["resistant-or-intolerant-after-one"], cmlMutation: ["neither", "v299l"],
    });
  });

  it("distinguishes safety, response and stopping populations and preserves study overlap", () => {
    expect(g.cohorts.get("cml-pace-evaluable")).toMatchObject({ n: 267, containedIn: "cml-pace" });
    expect(g.cohorts.get("cml-pace")?.n).toBe(270);
    expect(g.results.get("cml-pace-aoe")?.result).toMatchObject({ cohort: "cml-pace", groups: [{ percent: 31 }] });
    expect(g.results.get("cml-euro-ski-36m")?.result).toMatchObject({ groups: [{ numerator: 309, denominator: 678 }] });
    expect(g.cohorts.get("cml-euro-ski-final")?.overlapsWith).toContain("cml-euro-ski-interim");
    const stop: Situation = { cancer: "cml-chronic-phase", cmlSetting: ["considering-discontinuation"], cmlMonitoring: ["available"] };
    expect(eligible({ ...stop, cmlTfrHistory: ["insufficient"] })).toEqual([]);
    expect(eligible({ ...stop, cmlTfrHistory: ["euro-ski"] })).toEqual(["cml-tfr"]);
    expect(eligible({ ...stop, cmlTfrHistory: ["euro-ski-and-stim1"] })).toEqual(["cml-tfr-imatinib"]);
  });

  it("keeps every uncontrolled estimate and asciminib response limitation open and the searches reproducible", () => {
    const searchCounts: Record<string, number[]> = {
      "cml-no-t315i-head-to-head": [0, 4],
      "cml-no-second-generation-os": [37, 14],
      "cml-no-first-line-t315i": [1, 3],
      "cml-no-second-line-after-one-tki": [2, 7],
    };
    for (const c of cmlTreatment.claims) {
      const current = g.claims.get(c.id)!;
      const open = g.defeatersOn(c.id).filter(d => d.status === "open").map(d => d.id);
      if (current.evidence.some(l => l.inference === "single-arm")) expect(open, c.id).toContain(c.id + "-no-control");
      if (current.kind === "absence") {
        expect(current.searches.map(x => x.registry)).toEqual(["clinicaltrials.gov", "pubmed"]);
        expect(current.searches.map(x => x.found)).toEqual(searchCounts[c.id]);
      }
      if (current.kind === "effect" && current.intervention.includes("asciminib") && current.outcome?.endpoint === "objective-response") {
        expect(open.some(k => k.endsWith("os-maturity")), c.id).toBe(true);
      }
    }
  });

  it("links every publication, cohort and trial in both directions without creating orphans", () => {
    const pmids = new Set<string>();
    for (const id of CML_SPIKE_ENTITY_IDS) {
      const e = graph().must(id);
      expect(graph().incoming(e.id).size, e.id).toBeGreaterThan(0);
      if (e.kind !== "paper") continue;
      pmids.add(e.pmid!);
      expect(e.trials).toHaveLength(1);
      expect(graph().get(e.trials![0])).toHaveProperty("keyPapers", expect.arrayContaining([e.id]));
    }
    expect(pmids.size).toBe(14);
    const updatedResults = new Map([
      ["cml-ascembl-stop", "40334072-ae-stop"],
      ["cml-ascembl-severe", "40334072-severe"],
    ]);
    for (const [older, newer] of updatedResults) expect(g.supersededBy(older)).toBe(newer);
    const latestResults = new Set(updatedResults.values());
    const bound = new Set<string>();
    for (const b of cmlTreatment.bindings) {
      const { pmid, result } = g.results.get(b.result)!;
      bound.add(pmid);
      expect("cohort" in result && g.cohorts.get(result.cohort!)?.n, b.result).toBeGreaterThan(0);
      if (latestResults.has(b.result)) continue;
      expect(g.claims.get(b.result)?.evidence[0].result).toBe(updatedResults.get(b.result) ?? b.result);
    }
    expect(bound).toEqual(new Set([...pmids, "40334072"]));
  });

  it("compiles sourced cards with explicit interventions and no active drug during observation", () => {
    const tool = compileDecisionModelToTool(g, model, {
      cancerId: first.cancer, entityIds: [], title: model.title, short: "CML", lede: model.title, icon: "question",
      guideline: { label: "IRIS follow-up", url: "https://pubmed.ncbi.nlm.nih.gov/28273028/" },
      questions: distinguishingDimensions(model).map(d => ({
        id: d, label: d, icon: "question",
        options: [...DIMENSIONS[d].map(value => ({ value, label: value, set: { [d]: [value] } })), { value: "unknown", label: "Unknown" }],
      })),
      unasked: [], toolQuestions: [], notes: [], links: [], asOf: "2026-12-12",
    });
    for (const o of model.options) {
      expect(o.intervention.length, o.id).toBeGreaterThan(0);
      const drugs = interventionDrugs(o.intervention);
      expect(drugs, o.id).toHaveLength(o.id.startsWith("cml-tfr") ? 0 : 1);
      for (const drug of drugs) expect(graph().get(drug)?.kind).toBe("drug");
      expect(tool.cards.find(c => c.id === o.id)!.quotes.length, o.id).toBeGreaterThan(0);
    }
  });

  it("renders the PACE arterial risk and the absence of a control on the trial record", { timeout: 120_000 }, () => {
    const router: AppRouterInstance = { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn(), bfcacheId: "static" };
    const html = renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: router },
      createElement(ReasoningStandingSection, { e: graph().must("cml-pace") })));
    expect(html).toContain("arterial blockages");
    expect(html).toContain("31%");
    expect(html).toContain("PACE had no control arm. Its response rate cannot establish benefit over another inhibitor.");
    expect(html).toContain("slice=cml-treatment");
  });
});
