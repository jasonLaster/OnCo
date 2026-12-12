import { describe, expect, it } from "vitest";
import batch from "@/data/paper-results-cll-2026-12.json";
import { argumentGraph, decisionModels, reasoningSlices } from "@/data/reasoning";
import papers from "@/data/spikes/cll-papers";
import { graph as corpus } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import { gradeClaim } from "./reasoner";
import type { Situation } from "./situation";

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === "cll-treatment-decision")!;
const evaluate = (s: Situation) => evaluateDecision(graph, model, s);
const options = (s: Situation) => evaluate(s).filter(o => o.applies).map(o => o.id);
const olderFirst: Situation = { cancer: "cll", cllLine: ["first-line"], cllFitness: ["older-or-comorbid"] };
const fitFirst: Situation = { cancer: "cll", cllLine: ["first-line"], cllFitness: ["fit-for-chemoimmunotherapy"] };
const relapsed: Situation = { cancer: "cll", cllLine: ["relapsed-refractory"] };

describe("chronic lymphocytic leukaemia", () => {
  it("separates older and fit first-line patients, and drops regimens that excluded a TP53 aberration", () => {
    const intact = options({ ...olderFirst, cllTp53Status: ["intact"] });
    expect(intact).toEqual(expect.arrayContaining(["cll-venetoclax-obinutuzumab", "cll-acalabrutinib-obinutuzumab", "cll-acalabrutinib-alone", "cll-zanubrutinib-first-line", "cll-ibrutinib-venetoclax"]));
    expect(intact).not.toContain("cll-chemoimmunotherapy");
    expect(intact).not.toContain("cll-ibrutinib-venetoclax-mrd-guided");
    const altered = options({ ...olderFirst, cllTp53Status: ["del17p-or-tp53-mutated"] });
    expect(altered).toContain("cll-zanubrutinib-first-line");
    expect(altered).not.toContain("cll-venetoclax-obinutuzumab-ibrutinib");
    // CLL13 enrolled fit patients without a TP53 aberration. A fit patient with one has no randomised first-line evidence for it here.
    expect(options({ ...fitFirst, cllTp53Status: ["intact"] })).toEqual(expect.arrayContaining(["cll-chemoimmunotherapy", "cll-venetoclax-obinutuzumab", "cll-venetoclax-obinutuzumab-ibrutinib"]));
    expect(options({ ...fitFirst, cllTp53Status: ["del17p-or-tp53-mutated"] })).not.toContain("cll-venetoclax-obinutuzumab");
    expect(evaluate(olderFirst).find(o => o.id === "cll-zanubrutinib-first-line")).toMatchObject({ eligibility: "undetermined", missingDimensions: ["cllTp53Status"] });
  });

  it("splits relapsed disease by which targeted drug came before", () => {
    const naive = options({ ...relapsed, cllPriorTargeted: ["targeted-therapy-naive"] });
    expect(naive).toEqual(expect.arrayContaining(["cll-zanubrutinib-relapsed", "cll-acalabrutinib-relapsed", "cll-ibrutinib-relapsed", "cll-venetoclax-rituximab"]));
    // ALPINE and ELEVATE-RR excluded a prior BTK inhibitor, MURANO and BRUIN CLL-322 a prior venetoclax.
    expect(options({ ...relapsed, cllPriorTargeted: ["btk-inhibitor-exposed"] })).toEqual(["cll-venetoclax-rituximab", "cll-pirtobrutinib-venetoclax-rituximab"]);
    expect(options({ ...relapsed, cllPriorTargeted: ["venetoclax-exposed"] })).toEqual(["cll-zanubrutinib-relapsed", "cll-acalabrutinib-relapsed", "cll-ibrutinib-relapsed"]);
    expect(options({ ...relapsed, cllPriorTargeted: ["btk-inhibitor-and-venetoclax-exposed"] })).toEqual([]);
  });

  it("chains the data cuts of each trial and keeps the earlier cuts as superseded", () => {
    const chains: [string, string, string?][] = [
      ["cll-cll14-pfs-hr-2019", "cll-cll14-pfs-hr-2020", "cll-cll14-pfs-hr-2024"],
      ["cll-elevate-tn-pfs-24m-ao-2020", "cll-elevate-tn-pfs-72m-ao-2025"],
      ["cll-sequoia-pfs-hr-2022", "cll-sequoia-pfs-hr-2025"],
      ["cll-glow-pfs-hr-2022", "cll-glow-pfs-hr-2023"],
      ["cll-glow-pfs-42m-2023", "cll-glow-pfs-66m-2026"],
      ["cll-cll13-pfs-3y-giv-2023", "cll-cll13-pfs-5y-giv-2026"],
      ["cll-alpine-pfs-hr-2023", "cll-alpine-pfs-hr-2024"],
      ["cll-murano-pfs-median-2022", "cll-murano-pfs-median-2025"],
      ["cll-murano-os-5y-2022", "cll-murano-os-7y-2025"],
    ];
    for (const [a, b, c] of chains) {
      expect(graph.supersededBy(a), a).toBe(b);
      if (c) expect(graph.supersededBy(b), b).toBe(c);
      expect(graph.supersededBy(c ?? b), c ?? b).toBeUndefined();
    }
    expect(graph.results.get("cll-cll14-pfs-hr-2019")?.pmid).toBe("31166681");
    expect(graph.results.get("cll-cll14-pfs-hr-2020")?.pmid).toBe("32888452");
    expect(graph.results.get("cll-cll14-pfs-hr-2024")?.pmid).toBe("39082668");
    expect(graph.cohortChain("cll-cll14-venob-arm")).toEqual(expect.arrayContaining(["cll-cll14-venob-arm", "cll-cll14"]));
    expect(graph.shareCohort("cll-cll14-pfs-hr-2024", "cll-cll14-os-hr-2024")).toBe(true);
    expect(graph.shareCohort("cll-cll14-pfs-hr-2024", "cll-glow-pfs-hr-2023")).toBe(false);
  });

  it("records three searches for what no randomised trial compared, each dated", () => {
    for (const id of ["cll-no-zanubrutinib-vs-acalabrutinib", "cll-no-zanubrutinib-vs-venetoclax-obinutuzumab", "cll-no-acalabrutinib-vs-venetoclax-obinutuzumab", "cll-no-venetoclax-rituximab-vs-btk-inhibitor"]) {
      const absence = graph.claims.get(id)!;
      expect(absence.kind, id).toBe("absence");
      expect(absence.searches.length, id).toBeGreaterThanOrEqual(2);
      expect(absence.searches.every(s => s.on === "2026-12-11"), id).toBe(true);
    }
    // CLL17 is published and randomised continuous against fixed-duration treatment, but with ibrutinib, so the absence stays.
    const continuous = graph.claims.get("cll-no-zanubrutinib-vs-venetoclax-obinutuzumab")!;
    expect(continuous.statement).toContain("CLL17");
    expect(continuous.searches.some(s => s.reading.includes("CLL17"))).toBe(true);
    expect(model.options.find(o => o.id === "cll-zanubrutinib-first-line")?.uncertainties).toEqual(expect.arrayContaining(["cll-no-zanubrutinib-vs-acalabrutinib", "cll-no-zanubrutinib-vs-venetoclax-obinutuzumab"]));
    expect(model.options.find(o => o.id === "cll-zanubrutinib-relapsed")?.uncertainties).toContain("cll-no-zanubrutinib-vs-acalabrutinib");
    expect(model.options.find(o => o.id === "cll-acalabrutinib-relapsed")?.uncertainties).toContain("cll-no-zanubrutinib-vs-acalabrutinib");
    expect(model.options.find(o => o.id === "cll-venetoclax-rituximab")?.uncertainties).toContain("cll-no-venetoclax-rituximab-vs-btk-inhibitor");
  });

  it("reads CLL17 as a non-inferiority comparison of ibrutinib with fixed-duration regimens, at an interim analysis", () => {
    expect(graph.results.get("cll-cll17-pfs-hr-vo-2026")?.result).toMatchObject({
      estimate: 0.87, confidenceInterval: { levelPercent: 98.3, lower: 0.54, upper: 1.41 }, hypothesisTest: { testType: "non-inferiority", margin: 1.608, marginScale: "hazard-ratio" },
    });
    expect(graph.results.get("cll-cll17-pfs-hr-vi-2026")?.result).toMatchObject({ estimate: 0.84, confidenceInterval: { levelPercent: 98 } });
    expect(graph.defeatersOn("cll-cll17-vo").map(d => d.id)).toContain("cll-cll17-interim");
    expect(graph.defeatersOn("cll-cll17-vo-os").map(d => d.id)).toContain("cll-cll17-survival-immature");
  });

  it("keeps the cardiac trade-offs of ibrutinib regimens beside their efficacy", () => {
    expect(graph.defeatersOn("cll-glow-safety").map(d => d.id)).toContain("cll-glow-cardiac-deaths");
    expect(graph.defeatersOn("cll-glow-safety").find(d => d.id === "cll-glow-cardiac-deaths")?.status).toBe("open");
    expect(graph.defeatersOn("cll-flair-pfs").map(d => d.id)).toContain("cll-flair-tp53-gap");
    expect(graph.defeatersOn("cll-flair-os").map(d => d.id)).toContain("cll-flair-cardiac-vs-survival");
    expect(model.options.find(o => o.id === "cll-ibrutinib-venetoclax")?.argumentsAgainst.map(a => a.claim)).toContain("cll-glow-safety");
    expect(model.options.find(o => o.id === "cll-ibrutinib-venetoclax-mrd-guided")?.argumentsAgainst.map(a => a.claim)).toContain("cll-flair-cardiac");
    expect(model.options.find(o => o.id === "cll-zanubrutinib-relapsed")?.argumentsFor.map(a => a.claim)).toContain("cll-alpine-cardiac");
    expect(graph.results.get("cll-alpine-af-2024")?.result).toMatchObject({ groups: [{ percent: 7.1 }, { percent: 17 }] });
  });

  it("states what is not randomised: the del(17p) group, the TP53 pooled analysis and the comparator-free regimens", () => {
    expect(graph.claims.get("cll-sequoia-tp53")!.kind).toBe("rate");
    expect(graph.claims.get("cll-sequoia-tp53")!.evidence.every(l => l.inference === "single-arm")).toBe(true);
    expect(gradeClaim(graph, "cll-sequoia-tp53")).toMatchObject({ basis: "prognostic-cohort" });
    expect(graph.defeatersOn("cll-sequoia-tp53").map(d => d.id)).toContain("cll-sequoia-tp53-no-comparator");
    expect(graph.cohorts.get("cll-sequoia-c")).toMatchObject({ n: 111, containedIn: "cll-sequoia-all" });
    expect(graph.claims.get("cll-cll14-tp53")!.situation).toMatchObject({ cllTp53Status: ["del17p-or-tp53-mutated"] });
    expect(graph.claims.get("cll-cll14-uighv")!.situation).toMatchObject({ cllIghvStatus: ["unmutated"] });
  });

  it("registers the model, binds every cited result and gives each new paper and trial an incoming link", () => {
    expect(reasoningSlices.find(s => s.slice === "cll-treatment")?.decisionIds).toEqual([model.id]);
    const ids = Object.values(batch).flat().map(r => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    const cited = new Set([...graph.claims.values()].filter(c => c.id.startsWith("cll-")).flatMap(c => c.evidence.map(l => l.result).filter(Boolean)));
    for (const id of cited) expect(graph.bindings.has(id as string), id as string).toBe(true);
    for (const id of ids) expect(graph.results.has(id), id).toBe(true);
    for (const input of graph.inputs.filter(i => i.use === model.id)) expect(["traceable", "contested"], input.id).toContain(graph.inputStanding(input).verdict);
    for (const { id } of papers.entities) expect(corpus().incoming(id).size, id).toBeGreaterThan(0);
  });
});
