import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { paperResults } from "@/data/paper-results";
import { evaluateDecision } from "./decision";
import { within, type Situation } from "./situation";

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === "metastatic-prostate-decision")!;
const eligible = (patient: Omit<Situation, "cancer">) =>
  evaluateDecision(graph, model, { cancer: "prostate", ...patient }).filter(o => o.applies).map(o => o.id.replace("mprost-", "")).sort();
const hormoneSensitive = ["adt-abiraterone", "adt-alone", "adt-apalutamide", "adt-enzalutamide", "triplet-darolutamide"];

describe("metastatic prostate intensification and sequencing", () => {
  it("keeps the mixed advanced prostate plasma cohort off disease-state specific treatment claims", () => {
    const id = "p214-ctdna";
    expect(paperResults["33558422"].find(r => "id" in r && r.id === id)).toMatchObject({
      cohort: "p214-plasma", endpointType: "biomarker", groupBasis: "single-group",
    });
    expect(graph.bindings.has(id)).toBe(false);
    expect([...graph.claims.values()].some(c => c.evidence.some(line => line.result === id))).toBe(false);
  });

  it("limits the abiraterone food study to castration resistance without requiring metastasis", () => {
    const patient: Situation = { cancer: "prostate", priorArpi: ["not-given"] };
    const claims = [...graph.claims.values()].filter(c => c.id.startsWith("p206-abi-"));
    expect(claims.length).toBeGreaterThan(0);
    for (const claim of claims) {
      expect(within(patient, claim.situation)).toBe(false);
      expect(within({ ...patient, prostateDiseaseState: ["mhspc"] }, claim.situation)).toBe(false);
      for (const state of ["mcrpc", "nmcrpc"] as const) {
        expect(within({ ...patient, prostateDiseaseState: [state] }, claim.situation)).toBe(true);
        expect(within({ ...patient, prostateDiseaseState: [state], priorArpi: ["given"] }, claim.situation)).toBe(false);
      }
    }
    expect(eligible({ prostateDiseaseState: ["nmcrpc"], priorArpi: ["not-given"] })).toEqual([]);
  });

  it("scopes each triplet and the docetaxel doublet to the population its trial enrolled", () => {
    const deNovoHigh = eligible({ prostateDiseaseState: ["mhspc"], mhspcPresentation: ["de-novo"], metastaticVolume: ["high"] });
    expect(deNovoHigh).toEqual([...hormoneSensitive, "adt-docetaxel", "triplet-abiraterone"].sort());
    // PEACE-1 enrolled only de novo disease; CHAARTED showed no docetaxel benefit at low volume.
    expect(eligible({ prostateDiseaseState: ["mhspc"], mhspcPresentation: ["metachronous"], metastaticVolume: ["low"] })).toEqual(hormoneSensitive);
    // Volume unknown: the docetaxel doublet waits for it; ARASENS enrolled across volumes.
    expect(eligible({ prostateDiseaseState: ["mhspc"], mhspcPresentation: ["de-novo"] })).toEqual([...hormoneSensitive, "triplet-abiraterone"].sort());
  });

  it("offers cabazitaxel only after docetaxel and early progression on a hormone-pathway drug", () => {
    const card: Omit<Situation, "cancer"> = { prostateDiseaseState: ["mcrpc"], priorArpi: ["given"], priorTaxane: ["given"], arpiProgression: ["within-12-months"] };
    expect(eligible(card)).toEqual(["arpi-switch", "cabazitaxel"]);
    expect(eligible({ ...card, arpiProgression: ["after-12-months"] })).toEqual(["arpi-switch"]);
    expect(eligible({ ...card, psmaPet: ["positive"] })).toEqual(["arpi-switch", "cabazitaxel", "lu-psma-after-taxane"]);
    expect(eligible({ prostateDiseaseState: ["mcrpc"], priorArpi: ["given"], priorTaxane: ["not-given"], psmaPet: ["positive"] }))
      .toEqual(["arpi-switch", "lu-psma-before-taxane"]);
    const patient: Situation = { cancer: "prostate", ...card };
    expect(graph.validatePlan(model, patient, ["mprost-cabazitaxel"]).issues.some(i => i.kind === "requires-prior")).toBe(true);
    expect(graph.validatePlan(model, patient, ["mprost-cabazitaxel"], ["docetaxel"]).valid).toBe(true);
    expect(graph.validatePlan(model, patient, ["mprost-cabazitaxel", "mprost-arpi-switch"], ["docetaxel"]).valid).toBe(false);
  });

  it("argues against an ARPI switch from the three trials that used it as the control", () => {
    const premises = graph.premisesOf("mprost-cross-resistance");
    for (const c of ["mprost-card-rpfs", "mprost-profound-rpfs", "mprost-psmafore-rpfs"]) expect(premises).toContain(c);
    const option = evaluateDecision(graph, model, { cancer: "prostate", prostateDiseaseState: ["mcrpc"], priorArpi: ["given"] })
      .find(o => o.id === "mprost-arpi-switch")!;
    expect(option.applies).toBe(true);
    expect(option.argumentsAgainst.map(a => a.claim)).toContain("mprost-cross-resistance");
    expect(option.openDefeaters).toContain("mprost-card-early-progression");
  });

  it("names the trials that could answer the triplet question, and keeps every superseded cut linked", () => {
    const triplet = evaluateDecision(graph, model, { cancer: "prostate", prostateDiseaseState: ["mhspc"], metastaticVolume: ["high"], mhspcPresentation: ["de-novo"] })
      .find(o => o.id === "mprost-triplet-darolutamide")!;
    expect(triplet.uncertainties[0].ongoingTrials).toEqual(["NCT06931340", "NCT06592924", "NCT07333066"]);
    expect(graph.supersededBy("chaarted-os-2018")).toBe("chaarted-os-10y");
    expect(graph.supersededBy("enzamet-os-2023")).toBe("enzamet-os-2026");
    expect(graph.supersededBy("psmafore-rpfs-primary")).toBe("psmafore-rpfs-updated");
    expect(graph.standing("mprost-chaarted-os").independentCohorts).toBe(1);
  });
});
