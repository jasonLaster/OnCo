import { describe, expect, it } from "vitest";
import { paperResults } from "@/data/paper-results";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { graph as corpus } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import type { Situation } from "./situation";

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === "myeloma-treatment-decision")!;
const evaluate = (patient: Situation) => evaluateDecision(graph, model, patient);
const options = (patient: Situation) => evaluate(patient).filter(o => o.applies).map(o => o.id);
const newly: Situation = {
  cancer: "multiple-myeloma", myelomaSetting: ["newly-diagnosed"], myelomaTransplant: ["ineligible"],
  myelomaAge: ["18-70"], myelomaFrailty: ["fit-or-intermediate"], performanceStatus: ["0-1"],
};
const relapse: Situation = {
  cancer: "multiple-myeloma", myelomaSetting: ["relapsed-refractory"], priorMyelomaLines: ["three"],
  performanceStatus: ["0-1"], priorBcma: ["none"], myelomaExposure: ["triple-class-refractory"],
  lenalidomideRefractory: ["yes"], lastRegimenRefractory: ["yes"],
};

describe("myeloma treatment evidence", () => {
  it("keeps the transplant strategies separate and preserves the IMROZ age boundary", () => {
    expect(options({ ...newly, myelomaTransplant: ["eligible"] })).toEqual(["mm-d-vrd-transplant"]);
    expect(options(newly)).toEqual(["mm-isa-vrd", "mm-d-vrd-no-transplant", "mm-d-rd"]);
    expect(options({ ...newly, myelomaAge: ["80"] })).toEqual(["mm-isa-vrd", "mm-d-rd"]);
    expect(options({ ...newly, myelomaAge: ["over-80"] })).toEqual(["mm-d-rd"]);
    expect(options({ ...newly, myelomaFrailty: ["frail"] })).not.toContain("mm-d-vrd-no-transplant");
    expect(options({ ...newly, myelomaTransplant: ["deferred"] })).toEqual([]);
    expect(graph.bindings.get("mm-cepheus-pfs-hr")?.population).toMatchObject({ myelomaTransplant: ["ineligible", "deferred"] });
    expect(graph.results.get("mm-imroz-pfs-hr")?.result).toMatchObject({ confidenceInterval: { levelPercent: 98.5 } });
  });

  it("allows overlapping relapse windows without turning exposure into resistance", () => {
    const early: Situation = { ...relapse, priorMyelomaLines: ["one"], myelomaExposure: ["pi-imid-only"] };
    expect(options(early)).toEqual(["mm-cilta-cel", "mm-belantamab-pd", "mm-teclistamab-daratumumab"]);
    // DREAMM-8 asked for earlier lenalidomide, not refractoriness to it; MajesTEC-3 excludes anti-CD38 refractoriness.
    expect(options({ ...early, lenalidomideRefractory: ["no"] })).toEqual(["mm-belantamab-pd", "mm-teclistamab-daratumumab"]);
    expect(options({ ...relapse, priorMyelomaLines: ["two"] })).toEqual([
      "mm-cilta-cel", "mm-ide-cel", "mm-belantamab-pd", "mm-teclistamab-early", "mm-elranatamab-early",
    ]);
    expect(options(relapse)).toEqual([
      "mm-cilta-cel", "mm-ide-cel", "mm-belantamab-pd", "mm-teclistamab-early", "mm-elranatamab-early",
      "mm-teclistamab", "mm-elranatamab",
    ]);
    expect(options({ ...relapse, priorMyelomaLines: ["four"], myelomaExposure: ["triple-class"] })).toEqual([
      "mm-ide-cel", "mm-belantamab-pd", "mm-elranatamab-early", "mm-teclistamab",
    ]);
    expect(options({ ...relapse, priorMyelomaLines: ["five-or-more"] })).toEqual(["mm-belantamab-pd", "mm-teclistamab", "mm-elranatamab"]);
    expect(options({ ...relapse, lastRegimenRefractory: ["no"] })).not.toContain("mm-ide-cel");
    expect(options({ ...relapse, myelomaExposure: ["triple-class"] })).toContain("mm-teclistamab-daratumumab");
    expect(options({ ...relapse, myelomaExposure: ["triple-class-refractory"] })).not.toContain("mm-teclistamab-daratumumab");
    expect(graph.validatePlan(model, early, ["mm-cilta-cel"]).valid).toBe(false);
    expect(graph.validatePlan(model, early, ["mm-cilta-cel"], ["lenalidomide"]).valid).toBe(true);
    expect(graph.validatePlan(model, relapse, ["mm-cilta-cel", "mm-ide-cel"], ["lenalidomide", "daratumumab"]).valid).toBe(false);
  });

  it("keeps unknown BCMA history undetermined and limits cohort C to the studied exposures", () => {
    const unknown = evaluate({ ...relapse, priorBcma: undefined }).find(o => o.id === "mm-teclistamab");
    expect(unknown).toMatchObject({ eligibility: "undetermined", missingDimensions: ["priorBcma"] });
    expect(options({ ...relapse, priorBcma: ["car-t"] })).toEqual(["mm-teclistamab-after-bcma"]);
    expect(options({ ...relapse, priorBcma: ["adc"] })).toEqual(["mm-teclistamab-after-bcma"]);
    expect(options({ ...relapse, priorBcma: ["bispecific-or-other"] })).toEqual([]);
    const after = evaluate({ ...relapse, priorBcma: ["car-t"] }).find(o => o.applies)!;
    expect(after.uncertainties[0].ongoingTrials).toEqual(["NCT07009899"]);
    expect(after.uncertainties[0].claim).toBe("mm-no-bcma-sequence");
  });

  it("keeps initial cuts, final PFS, interim OS and post-infusion safety distinct", () => {
    expect(graph.supersededBy("mm-maia-pfs-first")).toBe("mm-maia-pfs-updated");
    expect(graph.supersededBy("mm-maia-os-hr")).toBe("mm-maia-os-final");
    expect(graph.results.get("mm-maia-os-final")?.result).toMatchObject({ maturity: { final: true }, estimate: 0.67 });
    expect(graph.supersededBy("mm-cartitude-pfs-first")).toBe("mm-cartitude-pfs-updated");
    expect(graph.supersededBy("mm-cartitude-os-first")).toBe("mm-cartitude-os-updated");
    expect(graph.supersededBy("mm-karmma-pfs-first")).toBe("mm-karmma-pfs-final");
    expect(graph.results.get("mm-karmma-pfs-final")?.result).toMatchObject({ maturity: { final: true } });
    expect(graph.results.get("mm-karmma-os-interim")?.result).toMatchObject({
      analysis: "interim", estimate: 1.01, comparisonContext: { coInterventions: [{ percent: 56 }] },
    });
    expect(graph.cohorts.get("mm-cartitude-infused")).toMatchObject({ n: 176, containedIn: "mm-cartitude" });
    expect(graph.cohorts.get("mm-cartitude")?.n).toBe(419);
    expect(graph.standing("mm-cartitude-neurology").independentCohorts).toBe(1);
  });

  it("preserves single-arm inference and time from first dose for later-line bispecific monotherapy and randomized inference for phase 3 trials", () => {
    const single = [...graph.claims.values()].filter(c =>
      /^mm-(majestec-(response|duration|harms|c-)|magnetismm-(response|duration|survival|harms))/.test(c.id)
      // The two enrolment-envelope translation claims cite no result of their own.
      && c.kind !== "translation");
    expect(single).toHaveLength(10);
    for (const claim of single) {
      expect(claim.kind).not.toBe("effect");
      for (const line of claim.evidence) {
        expect(line.inference).toBe("single-arm");
        expect(graph.results.get(line.result!)?.result).toMatchObject({ groupBasis: "single-group" });
        expect(graph.bindings.get(line.result!)?.comparatorKind).toBe("none");
      }
    }
    expect(graph.claims.get("mm-majestec-duration")?.outcome?.timeOrigin).toBe("start-of-treatment");
    expect(graph.claims.get("mm-cartitude-pfs")?.outcome?.timeOrigin).toBe("randomization");
    for (const id of ["mm-majestec-3-pfs", "mm-majestec-3-os", "mm-majestec-9-pfs", "mm-majestec-9-os", "mm-magnetismm-32-pfs"]) {
      const claim = graph.claims.get(id)!;
      expect(claim.kind, id).toBe("effect");
      expect(claim.outcome?.timeOrigin, id).toBe("randomization");
      expect(claim.evidence.every(l => l.inference === "randomized-comparison"), id).toBe(true);
    }
    const choice = graph.claims.get("mm-bcma-choice")!;
    expect(choice.premises).toEqual(expect.arrayContaining([
      "mm-cartitude-pfs", "mm-cartitude-os", "mm-karmma-pfs", "mm-karmma-os",
      "mm-majestec-3-pfs", "mm-majestec-3-os", "mm-majestec-9-pfs", "mm-majestec-9-os", "mm-magnetismm-32-pfs",
      "mm-dreamm-8-pfs", "mm-majestec-response", "mm-majestec-duration", "mm-magnetismm-response", "mm-magnetismm-duration",
      "mm-no-bcma-head-to-head",
    ]));
    expect(graph.assumptionAudit("mm-bcma-choice")).toEqual([]);
  });

  it("keeps the update on the same cohort and covers every extracted result", () => {
    expect(graph.supersededBy("mm-magnetismm-infection")).toBe("mm-magnetismm-infection-updated");
    expect(graph.claims.get("mm-magnetismm-harms")?.evidence.map(l => l.result))
      .toEqual(["mm-magnetismm-infection-updated", "mm-magnetismm-crs-updated"]);
    // Later ingestion pools add extra mm-* bindings and batch includes p174-maia-* results,
    // so check that every extracted result in this batch exists in Convex paperResults and has a binding in the graph.
    const MYELOMA_BATCH_RESULTS: Record<string, readonly string[]> = {
      "31141632": ["mm-maia-pfs-first"],
      "31171419": ["mm-cassiopeia-scr"],
      "35661166": ["mm-majestec-orr", "mm-majestec-pfs", "mm-majestec-infection", "mm-majestec-crs"],
      "36762851": ["mm-karmma-pfs-first", "mm-karmma-crs"],
      "37272512": ["mm-cartitude-pfs-first", "mm-cartitude-os-first", "mm-cartitude-crs", "mm-cartitude-icans", "mm-cartitude-palsy", "mm-cartitude-movement"],
      "37582952": ["mm-magnetismm-orr", "mm-magnetismm-infection", "mm-magnetismm-crs"],
      "38084760": ["mm-perseus-pfs-hr", "mm-perseus-pfs-48m", "mm-perseus-cr", "mm-perseus-mrd", "mm-perseus-sae"],
      "38832972": ["mm-imroz-pfs-hr", "mm-imroz-pfs-60m", "mm-imroz-mrd-cr", "mm-imroz-sae"],
      "39055646": ["mm-magnetismm-orr-updated", "mm-magnetismm-infection-updated", "mm-magnetismm-crs-updated", "mm-magnetismm-pfs", "mm-magnetismm-os"],
      "39172760": ["mm-majestec-c-orr", "mm-majestec-c-pfs", "mm-majestec-c-infection"],
      "39197072": ["mm-karmma-pfs-final", "mm-karmma-pfs-median", "mm-karmma-os-interim"],
      "39910273": ["mm-cepheus-pfs-hr", "mm-cepheus-mrd-cr", "mm-cepheus-neutropenia"],
      "40016302": ["mm-maia-pfs-updated", "mm-maia-pfs-median", "mm-maia-os-hr", "mm-maia-os-60m", "mm-maia-infection", "p174-maia-pfs-60m", "p174-maia-age"],
      "41363801": ["mm-majestec-3-pfs-hr", "mm-majestec-3-pfs-36m", "mm-majestec-3-os-36m", "mm-majestec-3-sae", "mm-majestec-3-fatal-ae"],
      "41519141": ["mm-cartitude-pfs-updated", "mm-cartitude-os-updated"],
      "42212933": ["mm-majestec-9-pfs-hr", "mm-majestec-9-pfs-18m", "mm-majestec-9-os-hr", "mm-majestec-9-infection", "mm-majestec-9-crs"],
      "42637879": ["mm-maia-os-final", "mm-maia-os-median", "mm-maia-os-7y"],
      "43190629": ["mm-magnetismm-32-pfs-12m", "mm-magnetismm-32-infection", "mm-magnetismm-32-crs"],
    };
    const ids: string[] = [];
    for (const [pmid, resultIds] of Object.entries(MYELOMA_BATCH_RESULTS)) {
      for (const id of resultIds) {
        expect((paperResults[pmid] ?? []).some(r => "id" in r && r.id === id), `${pmid}:${id}`).toBe(true);
        ids.push(id);
      }
    }
    expect(ids.filter(id => !graph.bindings.has(id))).toEqual([]);
  });

  it("keeps dated searches from both sources for every absence", () => {
    const absences = [...graph.claims.values()].filter(c => c.id.startsWith("mm-") && c.kind === "absence");
    expect(absences).toHaveLength(4);
    for (const claim of absences) {
      expect(new Set(claim.searches.map(s => s.registry))).toEqual(new Set(["clinicaltrials.gov", "pubmed"]));
      expect(claim.searches.every(s => /^\d{4}-\d{2}-\d{2}$/.test(s.on))).toBe(true);
    }
    const headToHead = graph.claims.get("mm-no-bcma-head-to-head")!;
    expect(headToHead.searches).toHaveLength(8);
    expect(headToHead.searches.every(s => s.on === "2026-12-19")).toBe(true);
  });

  it("traces every planning value and links every added paper from a trial", () => {
    const inputs = graph.inputs.filter(i => i.use === "myeloma-treatment-plan");
    expect(inputs).toHaveLength(41);
    // Figures from single-arm studies (including pool 84's open no-control defeaters on MagnetisMM-3
    // survival and harms) or surrogate-only endpoints with open OS caveats still trace to their papers,
    // and are marked contested because the open doubt sits on their claim.
    const contested = new Set([
      "mm-majestec-response", "mm-majestec-duration", "mm-magnetismm-duration", "mm-magnetismm-32-pfs",
      "mm-magnetismm-survival", "mm-magnetismm-harms",
      "mm-perseus-pfs", "mm-perseus-response", "mm-perseus-mrd-negative",
      "mm-dreamm-8-pfs", "mm-dreamm-8-response", "mm-magnetismm-response", "mm-majestec-c-response",
    ]);
    for (const input of inputs) {
      expect(graph.inputStanding(input).verdict, input.id).toBe(contested.has(input.claim!) ? "contested" : "traceable");
    }
    const MYELOMA_PAPER_IDS = [
      "paper-imroz-nejm-2024", "paper-maia-long-term-leukemia-2025", "paper-maia-final-leukemia-2026",
      "paper-cartitude-4-os-lancet-oncol-2026", "paper-karmma-3-update-blood-2024",
      "paper-majestec-1-cohort-c-blood-2024", "paper-magnetismm-3-update-hemasphere-2024",
      "paper-majestec-3-nejm-2026", "paper-majestec-9-nejm-2026", "paper-magnetismm-32-nejm-2026",
    ] as const;
    for (const id of MYELOMA_PAPER_IDS) expect(corpus().incoming(id).get("trial")?.length, id).toBeGreaterThan(0);
  });
});
