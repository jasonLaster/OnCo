import { describe, expect, it } from "vitest";
import { paperResults } from "@/data/paper-results";
import { argumentGraph, decisionModels, reasoningSlices } from "@/data/reasoning";
import { graph as corpus } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import { gradeClaim } from "./reasoner";
import type { Situation } from "./situation";

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === "hnscc-treatment-decision")!;
const evaluate = (s: Situation) => evaluateDecision(graph, model, s);
const options = (s: Situation) => evaluate(s).filter(o => o.applies).map(o => o.id);
const firstLine: Situation = { cancer: "recurrent-metastatic-hnscc", phase: ["metastatic-first-line"], hnsccPlatinumStatus: ["not-refractory"] };
const afterPlatinum: Situation = { cancer: "recurrent-metastatic-hnscc", phase: ["metastatic-later-line"], hnsccPlatinumStatus: ["refractory"] };
const hpv: Situation = { cancer: "hpv-positive-oropharyngeal-cancer", hnsccPathway: ["definitive-radiotherapy"], hnsccCisplatinFitness: ["eligible"] };
const surgery: Situation = { cancer: "head-and-neck", phase: ["neoadjuvant"], hnsccPathway: ["surgery-based"] };

describe("head and neck squamous cell carcinoma", () => {
  it("splits first-line immunotherapy by combined positive score", () => {
    const all = ["hn-pembrolizumab-alone", "hn-pembrolizumab-chemotherapy", "hn-cetuximab-chemotherapy"];
    expect(options({ ...firstLine, hnsccCps: ["20-or-more"] })).toEqual(all);
    expect(options({ ...firstLine, hnsccCps: ["1-to-9"] })).toEqual(all);
    // Pembrolizumab alone was not tested below a score of 1, and KEYNOTE-048 found no benefit there.
    expect(options({ ...firstLine, hnsccCps: ["below-1"] })).toEqual(["hn-pembrolizumab-chemotherapy", "hn-cetuximab-chemotherapy"]);
    expect(evaluate(firstLine).find(o => o.id === "hn-pembrolizumab-alone")).toMatchObject({ eligibility: "undetermined", missingDimensions: ["hnsccCps"] });
    // Platinum-refractory disease moves the patient to the second-line options even if the phase says first line.
    expect(options({ ...firstLine, hnsccPlatinumStatus: ["refractory"], hnsccCps: ["20-or-more"] })).toEqual(["hn-nivolumab-after-platinum", "hn-pembrolizumab-after-platinum"]);
  });

  it("keeps first-line, post-platinum, definitive-radiotherapy and perioperative populations apart", () => {
    expect(options(afterPlatinum)).toEqual(["hn-nivolumab-after-platinum", "hn-pembrolizumab-after-platinum"]);
    expect(options(hpv)).toEqual(["hn-radiotherapy-cisplatin", "hn-radiotherapy-cetuximab"]);
    expect(options({ ...hpv, hnsccCisplatinFitness: ["ineligible"] })).toEqual(["hn-radiotherapy-cetuximab-cisplatin-ineligible"]);
    expect(options({ ...hpv, hnsccPathway: ["surgery-based"] })).toEqual([]);
    // The US and EU approvals cover only tumours with a combined positive score of 1 or more, so the option needs the score.
    expect(options({ ...surgery, hnsccCps: ["1-to-9"] })).toEqual(["hn-perioperative-pembrolizumab"]);
    expect(options({ ...surgery, hnsccCps: ["below-1"] })).toEqual([]);
    expect(options(surgery)).toEqual([]);
    expect(evaluate(surgery).find(o => o.id === "hn-perioperative-pembrolizumab")).toMatchObject({ eligibility: "undetermined", missingDimensions: ["hnsccCps"] });
    expect(options({ ...surgery, phase: ["adjuvant-after-primary-surgery"] })).toEqual([]);
    expect(options({ cancer: "head-and-neck", phase: ["metastatic-first-line"] })).toEqual([]);
  });

  it("chains KEYNOTE-048 data cuts and keeps the earlier cuts as superseded", () => {
    for (const head of ["mono-os-cps20", "mono-os-cps1", "mono-os-total", "combo-os-cps20", "combo-os-cps1", "combo-os-total"]) {
      expect(graph.supersededBy(`hn-k048-${head}-2019`), head).toBe(`hn-k048-${head}-2023`);
      expect(graph.supersededBy(`hn-k048-${head}-2023`), head).toBe(`hn-k048-${head}-2025`);
      expect(graph.supersededBy(`hn-k048-${head}-2025`), head).toBeUndefined();
    }
    expect(graph.supersededBy("hn-cm141-os-2016")).toBe("hn-cm141-os-2018");
    expect(graph.results.get("hn-k048-mono-os-cps20-2025")?.pmid).toBe("40262400");
    expect(graph.results.get("hn-k048-mono-os-cps20-2023")?.pmid).toBe("36219809");
    expect(graph.results.get("hn-k048-mono-os-cps20-2019")?.pmid).toBe("31679945");
    expect(graph.cohortChain("hn-k048-cps20")).toEqual(expect.arrayContaining(["hn-k048-cps20", "hn-k048-cps1", "hn-k048"]));
    expect(graph.shareCohort("hn-k048-mono-os-cps20-2025", "hn-k048-combo-os-cps20-2025")).toBe(true);
    expect(graph.shareCohort("hn-k048-mono-os-cps20-2025", "hn-cm141-os-2018")).toBe(false);
  });

  it("states the crossing curves against pembrolizumab alone and not against the combination", () => {
    for (const claim of ["hn-k048-mono-cps20", "hn-k048-mono-cps1", "hn-k048-mono-total"]) {
      expect(graph.defeatersOn(claim).map(d => d.id), claim).toContain(claim + "-crossing");
    }
    expect(graph.defeatersOn("hn-k048-combo-total").map(d => d.id)).toContain("hn-k048-no-chemotherapy-alone");
    expect(graph.defeatersOn("hn-k048-combo-cps20").map(d => d.id)).not.toContain("hn-k048-combo-cps20-crossing");
    expect(graph.claims.get("hn-k048-mono-cps20")!.evidence.map(l => l.result)).toContain("hn-k048-mono-os-cps20-2025");
  });

  it("records no randomised comparison of pembrolizumab alone against pembrolizumab with chemotherapy", () => {
    const absence = graph.claims.get("hn-no-mono-vs-combo")!;
    expect(absence.kind).toBe("absence");
    expect(absence.searches.map(s => s.registry)).toEqual(["pubmed", "clinicaltrials.gov"]);
    expect(absence.searches.every(s => s.on === "2026-12-11")).toBe(true);
    expect(absence.searches.flatMap(s => s.ongoingTrials ?? [])).toEqual([]);
    expect(model.options.find(o => o.id === "hn-pembrolizumab-alone")?.uncertainties).toContain("hn-no-mono-vs-combo");
    expect(model.options.find(o => o.id === "hn-pembrolizumab-chemotherapy")?.uncertainties).toContain("hn-no-mono-vs-combo");
    const rebuilt = graph.claims.get("hn-k048-cross-cps119")!;
    expect(rebuilt.evidence[0].inference).toBe("observational-comparison");
    expect(gradeClaim(graph, "hn-k048-cross-cps119")).toMatchObject({ start: "low", basis: "observational" });
  });

  it("treats the cetuximab de-escalation comparisons as failures against cisplatin", () => {
    expect(graph.results.get("hn-rtog-os")?.result).toMatchObject({ estimate: 1.45, confidenceBound: { direction: "upper", value: 1.94 } });
    expect(graph.results.get("hn-escalate-os")?.result).toMatchObject({ estimate: 5, group: "Radiotherapy with cetuximab", referenceGroup: "Radiotherapy with cisplatin" });
    const cetuximab = model.options.find(o => o.id === "hn-radiotherapy-cetuximab")!;
    expect(cetuximab.argumentsAgainst.map(a => a.claim)).toEqual(expect.arrayContaining(["hn-rtog-os", "hn-rtog-pfs", "hn-rtog-lrf", "hn-escalate-os"]));
    expect(graph.defeatersOn("hn-rtog-os").map(d => d.id)).toContain("hn-rtog-fitness");
    // De-ESCALaTE enrolled low-risk patients only, so its claim is narrower than the RTOG 1016 claim.
    expect(graph.claims.get("hn-escalate-os")!.situation).toMatchObject({ hnsccSmokingRisk: ["under-10-pack-years"] });
    expect(graph.claims.get("hn-rtog-os")!.situation).not.toHaveProperty("hnsccSmokingRisk");
  });

  it("reports KEYNOTE-689 as a published trial with interim event-free survival", () => {
    expect(graph.results.get("hn-k689-efs-cps10")?.pmid).toBe("40532178");
    expect(graph.results.get("hn-k689-efs-cps10")?.result).toMatchObject({ estimate: 0.66, maturity: { final: false } });
    expect(graph.cohorts.get("hn-k689-cps10")).toMatchObject({ n: 465, containedIn: "hn-k689-cps1" });
    expect(graph.defeatersOn("hn-k689-cps10").map(d => d.id)).toContain("hn-k689-interim");
    expect(graph.claims.get("hn-no-mono-vs-combo")!.searches.some(s => s.ongoingTrials?.includes("NCT03765918"))).toBe(false);
  });

  it("registers the model, binds every result and gives each new paper an incoming link", () => {
    const HNSCC_BATCH_PMIDS = [
      "18784101", "27718784", "29884413", "30449623", "30449625", "30509740",
      "31679945", "35333599", "36219809", "40262400", "40532178", "42433120",
    ] as const;
    const HNSCC_PAPER_IDS = [
      "paper-keynote-048-jco-2022-cps", "paper-keynote-048-jco-2023", "paper-keynote-048-ejc-2025",
      "paper-keynote-048-ijc-2026-reconstructed", "paper-checkmate-141-oral-oncol-2018",
    ] as const;
    expect(reasoningSlices.find(s => s.slice === "hnscc-treatment")?.decisionIds).toEqual([model.id]);
    const batchIds = HNSCC_BATCH_PMIDS
      .flatMap(pmid => (paperResults[pmid] ?? []).flatMap(r => ("id" in r && r.id?.startsWith("hn-") ? [r.id] : [])))
      .sort();
    expect(batchIds).toHaveLength(66);
    expect([...graph.bindings.keys()].filter(id => id.startsWith("hn-")).sort()).toEqual(batchIds);
    const openSurrogate = new Set(["hn-k689-cps10", "hn-k689-cps1", "hn-k689-total"]);
    for (const input of graph.inputs.filter(i => i.use === model.id)) expect(graph.inputStanding(input).verdict, input.id).toBe(openSurrogate.has(input.claim!) ? "contested" : "traceable");
    for (const id of HNSCC_PAPER_IDS) expect(corpus().incoming(id).size, id).toBeGreaterThan(0);
  });
});
