import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import batch from "@/data/paper-results-myeloma-2026-12.json";
import papers from "@/data/spikes/myeloma-treatment-papers";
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
    expect(options(early)).toEqual(["mm-cilta-cel", "mm-belantamab-pd"]);
    // DREAMM-8 asked for earlier lenalidomide, not refractoriness to it.
    expect(options({ ...early, lenalidomideRefractory: ["no"] })).toEqual(["mm-belantamab-pd"]);
    expect(options({ ...relapse, priorMyelomaLines: ["two"] })).toEqual(["mm-cilta-cel", "mm-ide-cel", "mm-belantamab-pd"]);
    expect(options(relapse)).toEqual(["mm-cilta-cel", "mm-ide-cel", "mm-belantamab-pd", "mm-teclistamab", "mm-elranatamab"]);
    expect(options({ ...relapse, priorMyelomaLines: ["four"], myelomaExposure: ["triple-class"] })).toEqual(["mm-ide-cel", "mm-belantamab-pd", "mm-teclistamab"]);
    expect(options({ ...relapse, priorMyelomaLines: ["five-or-more"] })).toEqual(["mm-belantamab-pd", "mm-teclistamab", "mm-elranatamab"]);
    expect(options({ ...relapse, lastRegimenRefractory: ["no"] })).not.toContain("mm-ide-cel");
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

  it("preserves single-arm inference and time from first dose for bispecific monotherapy", () => {
    const single = [...graph.claims.values()].filter(c => /^mm-(majestec|magnetismm)-/.test(c.id));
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
  });

  it("keeps the update on the same cohort and covers every extracted result", () => {
    expect(graph.supersededBy("mm-magnetismm-infection")).toBe("mm-magnetismm-infection-updated");
    expect(graph.claims.get("mm-magnetismm-harms")?.evidence.map(l => l.result))
      .toEqual(["mm-magnetismm-infection-updated", "mm-magnetismm-crs-updated"]);
    const ids = Object.values(batch).flat().map(row => row.id);
    expect([...graph.bindings.keys()].filter(id => id.startsWith("mm-")).sort()).toEqual(ids.sort());
  });

  it("keeps dated searches from both sources for every absence", () => {
    const absences = [...graph.claims.values()].filter(c => c.id.startsWith("mm-") && c.kind === "absence");
    expect(absences).toHaveLength(4);
    for (const claim of absences) {
      expect(new Set(claim.searches.map(s => s.registry))).toEqual(new Set(["clinicaltrials.gov", "pubmed"]));
      expect(claim.searches.every(s => s.on === "2026-12-11")).toBe(true);
    }
  });

  it("traces every planning value and links every added paper from a trial", () => {
    const inputs = graph.inputs.filter(i => i.use === "myeloma-treatment-plan");
    expect(inputs).toHaveLength(31);
    // Figures from single-arm studies or surrogate-only endpoints with open OS caveats still trace to their papers,
    // and are marked contested because the open doubt sits on their claim.
    const contested = new Set([
      "mm-majestec-response", "mm-majestec-duration", "mm-magnetismm-duration",
      "mm-perseus-pfs", "mm-perseus-response", "mm-perseus-mrd-negative",
      "mm-dreamm-8-pfs", "mm-dreamm-8-response", "mm-magnetismm-response", "mm-majestec-c-response",
    ]);
    for (const input of inputs) {
      expect(graph.inputStanding(input).verdict, input.id).toBe(contested.has(input.claim!) ? "contested" : "traceable");
    }
    for (const { id } of papers.entities) expect(corpus().incoming(id).get("trial")?.length, id).toBeGreaterThan(0);
  });
});
