import { describe, expect, it } from "vitest";
import { paperResults } from "@/data/paper-results";
import { argumentGraph, decisionModels, reasoningSlices } from "@/data/reasoning";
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
    const CLL_BATCH_RESULTS: Record<string, readonly string[]> = {
      "29562156": ["cll-murano-pfs-hr-2018", "cll-murano-pfs-24m-2018", "cll-murano-pfs-hr-17p-2018", "cll-murano-pfs-24m-17p-2018", "cll-murano-pfs-24m-no17p-2018", "cll-murano-tls-2018"],
      "31166681": ["cll-cll14-pfs-hr-2019", "cll-cll14-pfs-24m-2019", "cll-cll14-pfs-tp53-2019", "cll-cll14-pfs-uighv-2019", "cll-cll14-neutropenia-2019", "cll-cll14-infection-2019", "cll-cll14-mortality-2019"],
      "32305093": ["cll-elevate-tn-pfs-hr-ao-2020", "cll-elevate-tn-pfs-hr-a-2020", "cll-elevate-tn-pfs-24m-ao-2020", "cll-elevate-tn-pfs-24m-a-2020", "cll-elevate-tn-neutropenia-2020", "cll-elevate-tn-deaths-2020"],
      "32888452": ["cll-cll14-pfs-hr-2020", "cll-cll14-pfs-median-2020"],
      "34310172": ["cll-elevate-rr-pfs-hr-2021", "cll-elevate-rr-pfs-median-2021", "cll-elevate-rr-af-2021", "cll-elevate-rr-os-hr-2021", "cll-elevate-rr-discontinuation-2021"],
      "35605176": ["cll-murano-pfs-median-2022", "cll-murano-os-5y-2022"],
      "35810754": ["cll-sequoia-pfs-hr-2022", "cll-sequoia-neutropenia-2022", "cll-sequoia-c-neutropenia-2022", "cll-sequoia-ae-death-2022", "cll-sequoia-c-ae-death-2022"],
      "36511784": ["cll-alpine-pfs-hr-2023", "cll-alpine-pfs-24m-2023", "cll-alpine-pfs-hr-tp53-2023"],
      "37163621": ["cll-cll13-pfs-3y-giv-2023", "cll-cll13-pfs-3y-gv-2023", "cll-cll13-pfs-3y-rv-2023", "cll-cll13-pfs-hr-giv-2023", "cll-cll13-pfs-hr-gv-2023", "cll-cll13-pfs-hr-rv-2023", "cll-cll13-umrd-m15-gv-2023", "cll-cll13-umrd-m15-giv-2023", "cll-cll13-umrd-m15-rv-2023", "cll-cll13-infection-2023"],
      "37944541": ["cll-glow-pfs-hr-2023", "cll-glow-pfs-42m-2023", "cll-glow-treatment-related-deaths-2023", "cll-glow-deaths-2023"],
      "38078508": ["cll-flair-pfs-hr-2024", "cll-flair-os-hr-2024", "cll-flair-stopped-umrd-3y-2024", "cll-flair-umrd-marrow-5y-2024", "cll-flair-umrd-blood-5y-2024", "cll-flair-cardiac-sae-2024"],
      "38319255": ["cll-glow-pfs-hr-2022", "cll-glow-umrd-marrow-2022", "cll-glow-ae-grade3-2022", "cll-glow-neutropenia-2022", "cll-glow-deaths-2022", "cll-glow-subsequent-therapy-hr-2022"],
      "39082668": ["cll-cll14-pfs-hr-2024", "cll-cll14-pfs-median-2024", "cll-cll14-os-6y-2024", "cll-cll14-os-hr-2024", "cll-cll14-ttnt-6y-2024", "cll-cll14-prognostic-venobi-2024"],
      "39316666": ["cll-alpine-pfs-hr-2024", "cll-alpine-pfs-hr-tp53-2024", "cll-alpine-orr-2024", "cll-alpine-os-hr-2024", "cll-alpine-cardiac-2024", "cll-alpine-af-2024", "cll-alpine-cardiac-deaths-2024"],
      "39647999": ["cll-sequoia-pfs-hr-2025", "cll-sequoia-pfs-median-2025", "cll-sequoia-pfs-hr-mutated-2025", "cll-sequoia-pfs-hr-unmutated-2025", "cll-sequoia-os-60m-2025", "cll-sequoia-af-2025"],
      "40009494": ["cll-murano-pfs-median-2025", "cll-murano-pfs-7y-2025", "cll-murano-os-7y-2025"],
      "40198878": ["cll-elevate-tn-pfs-median-2025", "cll-elevate-tn-pfs-72m-ao-2025", "cll-elevate-tn-pfs-72m-a-2025", "cll-elevate-tn-pfs-hr-ao-vs-a-2025", "cll-elevate-tn-pfs-uighv-2025", "cll-elevate-tn-pfs-tp53-2025", "cll-elevate-tn-os-hr-ao-2025", "cll-elevate-tn-os-72m-ao-2025"],
      "40829104": ["cll-sequoia-tp53-pfs-60m-2026", "cll-sequoia-tp53-os-60m-2026", "cll-sequoia-tp53-response-2026", "cll-alpine-tp53-pfs-36m-2026", "cll-alpine-tp53-os-36m-2026"],
      "41358601": ["cll-cll17-pfs-3y-vo-2026", "cll-cll17-pfs-3y-vi-2026", "cll-cll17-pfs-hr-vo-2026", "cll-cll17-pfs-hr-vi-2026", "cll-cll17-umrd-vo-2026", "cll-cll17-umrd-vi-2026", "cll-cll17-os-3y-vo-2026", "cll-cll17-os-3y-vi-2026"],
      "41911073": ["cll-cll13-pfs-5y-giv-2026", "cll-cll13-pfs-5y-gv-2026", "cll-cll13-pfs-5y-rv-2026", "cll-cll13-pfs-5y-giv-vs-gv-2026", "cll-cll13-pfs-gv-giv-vs-cit-2026", "cll-cll13-pfs-giv-vs-gv-2026", "cll-cll13-os-5y-gv-vs-cit-2026", "cll-cll13-os-5y-giv-vs-cit-2026", "cll-cll13-os-5y-giv-vs-gv-2026"],
      "42425121": ["cll-bruin-322-pfs-hr-2026", "cll-bruin-322-pfs-24m-2026", "cll-bruin-322-pfs-median-2026", "cll-bruin-322-pfs-prior-btk-2026", "cll-bruin-322-tls-2026", "cll-bruin-322-af-2026", "cll-bruin-322-ae-grade3-2026"],
      "42827117": ["cll-glow-os-66m-2026", "cll-glow-pfs-66m-2026", "cll-glow-teae-free-pfs-2026"],
    };
    const CLL_SPIKE_ENTITY_IDS = [
      "flair", "cll17",
      "paper-cll14-venetoclax-obinutuzumab-lancet-oncol-2020", "paper-cll14-venetoclax-obinutuzumab-blood-2024",
      "paper-elevate-tn-acalabrutinib-obinutuzumab-blood-2025", "paper-sequoia-zanubrutinib-bendamustine-rituximab-jco-2025",
      "paper-zanubrutinib-del17p-tp53-cll-blood-adv-2026", "paper-glow-ibrutinib-venetoclax-nejm-evidence-2022",
      "paper-glow-ibrutinib-venetoclax-lancet-oncol-2023", "paper-glow-ibrutinib-venetoclax-leukemia-2026",
      "paper-flair-ibrutinib-venetoclax-nejm-2024", "paper-cll13-venetoclax-combinations-nejm-2023",
      "paper-cll13-venetoclax-combinations-blood-2026", "paper-cll17-fixed-duration-versus-continuous-nejm-2026",
      "paper-alpine-zanubrutinib-ibrutinib-blood-2024", "paper-murano-venetoclax-rituximab-blood-2022",
      "paper-murano-venetoclax-rituximab-blood-2025", "paper-bruin-cll-322-pirtobrutinib-venetoclax-rituximab-lancet-2026",
    ] as const;
    expect(reasoningSlices.find(s => s.slice === "cll-treatment")?.decisionIds).toEqual([model.id]);
    const ids: string[] = [];
    for (const [pmid, resultIds] of Object.entries(CLL_BATCH_RESULTS)) {
      for (const id of resultIds) {
        expect((paperResults[pmid] ?? []).some(r => "id" in r && r.id === id), `${pmid}:${id}`).toBe(true);
        ids.push(id);
      }
    }
    expect(new Set(ids).size).toBe(ids.length);
    const cited = new Set([...graph.claims.values()].filter(c => c.id.startsWith("cll-")).flatMap(c => c.evidence.map(l => l.result).filter(Boolean)));
    for (const id of cited) expect(graph.bindings.has(id as string), id as string).toBe(true);
    for (const id of ids) expect(graph.results.has(id), id).toBe(true);
    for (const input of graph.inputs.filter(i => i.use === model.id)) expect(["traceable", "contested"], input.id).toContain(graph.inputStanding(input).verdict);
    for (const id of CLL_SPIKE_ENTITY_IDS) expect(corpus().incoming(id).size, id).toBeGreaterThan(0);
  });
});
