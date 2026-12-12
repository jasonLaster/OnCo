import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { gistTreatment } from "@/data/reasoning/gist-treatment";
import * as s from "@/data/reasoning/gist-treatment/situations";
import spike from "@/data/spikes/gist-treatment-papers";
import { graph } from "@/lib/graph";
import { evaluateDecision } from "./decision";
import { compileDecisionModelToTool, distinguishingDimensions } from "./decision-compiler";
import { interventionDrugs } from "./intervention";
import { compareOptions } from "./reasoner";
import { DIMENSIONS, type Situation } from "./situation";

const g = argumentGraph();
const model = decisionModels.find(m => m.id === "gist-treatment-decision")!;
const evaluate = (patient: Situation) => evaluateDecision(g, model, patient);
const eligible = (patient: Situation) => evaluate(patient).filter(o => o.eligibility === "applies").map(o => o.id);

describe("GIST treatment by mutation and setting", () => {
  it("distinguishes a negative test from a missing one and keeps resistant disease off adjuvant imatinib", () => {
    expect(eligible(s.eleven(s.first))).toEqual(["gist-imatinib-standard"]);
    expect(eligible(s.nine)).toEqual(["gist-imatinib-high"]);
    expect(eligible(s.d842v)).toEqual(["gist-avapritinib"]);
    expect(eligible({ ...s.first, gistGenotype: ["kit-pdgfra-wild-type"] })).toEqual([]);
    for (const setting of [s.resected, s.extension]) {
      expect(eligible({ ...setting, gistGenotype: ["pdgfra-d842v"] })).toEqual([]);
      expect(eligible({ ...setting, gistGenotype: ["kit-pdgfra-wild-type"] })).toEqual([]);
    }
    const missing = evaluate(s.first).filter(o => o.eligibility === "undetermined");
    expect(missing).toHaveLength(3);
    for (const o of missing) expect(o.missingDimensions).toEqual(["gistGenotype"]);
  });

  it("matches each comparison to the point of treatment and its actual prior therapy", () => {
    expect(eligible(s.eleven(s.resected))).toEqual(["gist-adjuvant-three", "gist-adjuvant-one"]);
    expect(eligible(s.eleven(s.extension))).toEqual(["gist-adjuvant-six"]);
    expect(eligible(s.eleven(s.third))).toEqual(["gist-regorafenib"]);
    expect(eligible(s.eleven(s.fourth))).toEqual(["gist-ripretinib-fourth"]);
    const patient = s.eleven(s.second);
    expect(eligible(patient)).toEqual(["gist-sunitinib", "gist-ripretinib-second"]);
    expect(compareOptions(g, model, patient).pairs.some(pair => pair.claims.includes("gist-intrigue-pfs"))).toBe(true);
    expect(g.results.get("gist-intrigue-pfs")?.result).toMatchObject({ estimate: 1.05, cohort: "gist-intrigue" });
    expect(g.results.get("gist-intrigue-eleven")?.result).toMatchObject({ estimate: 0.88, cohort: "gist-intrigue-eleven" });
    expect(g.claims.get("gist-intrigue-loop")?.situation).toEqual(s.loop);
    expect(g.claims.get("gist-intrigue-pocket")?.situation).toEqual(s.pocket);
    expect(g.claims.get("gist-insight-pending")?.searches[0].ongoingTrials).toEqual(["NCT05734105"]);
    expect(g.claims.get("gist-peak-registry")?.searches[0].ongoingTrials).toEqual(["NCT05208047"]);
  });

  it("keeps the single-arm limitation and the D842V safety denominator visible", () => {
    const option = evaluate(s.d842v).find(o => o.id === "gist-avapritinib")!;
    expect(option.openDefeaters).toContain("gist-navigator-no-control");
    for (const event of ["cognitive", "bleeding"]) {
      const key = "gist-navigator-" + event;
      expect(option.argumentsAgainst.map(a => a.claim)).toContain(key);
      expect(g.results.get(key)?.result).toMatchObject({ cohort: "gist-navigator", groupBasis: "single-group" });
    }
    expect(g.cohorts.get("gist-navigator")?.n).toBe(56);
    expect(g.supersededBy("gist-navigator-early")).toBe("gist-navigator-response");
    expect(g.supersededBy("gist-ssg-os-early")).toBe("gist-ssg-os");
    expect(g.supersededBy("gist-sunitinib-early")).toBe("gist-sunitinib-ttp");
  });

  it("gives every new record an inbound link and anchors all results and current claims", () => {
    for (const entity of spike.entities) {
      expect(graph().incoming(entity.id).size, entity.id).toBeGreaterThan(0);
      if (entity.kind !== "paper") continue;
      expect(entity.trials?.length, entity.id).toBeGreaterThan(0);
      for (const trial of entity.trials ?? []) {
        expect(graph().get(trial)).toHaveProperty("keyPapers", expect.arrayContaining([entity.id]));
      }
    }
    for (const b of gistTreatment.bindings) {
      const result = g.results.get(b.result)!.result;
      expect("cohort" in result && g.cohorts.get(result.cohort!)?.n, b.result).toBeGreaterThan(0);
    }
    for (const c of gistTreatment.claims) {
      const claim = g.claims.get(c.id)!;
      expect(g.doubts(claim).filter(d => d.status === "open" && d.key.includes("overlap")), c.id).toEqual([]);
      for (const line of claim.evidence) if (line.result) expect(g.supersededBy(line.result)).toBeFalsy();
    }
  });

  it("compiles every option with verbatim evidence, drug identity and distinct arguments on each side", () => {
    const tool = compileDecisionModelToTool(g, model, {
      cancerId: "gist", entityIds: [], title: model.title, short: "GIST", lede: model.title, icon: "question",
      guideline: { label: "GEIS", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10467260/" },
      questions: distinguishingDimensions(model).map(d => ({
        id: d, label: d, icon: "question",
        options: [...DIMENSIONS[d].map(value => ({ value, label: value, set: { [d]: [value] } })), { value: "unknown", label: "Unknown" }],
      })),
      unasked: [], toolQuestions: [], notes: [], links: [], asOf: "2026-12-12",
    });
    for (const o of model.options) {
      const drugs = interventionDrugs(o.intervention);
      expect(drugs, o.id).toHaveLength(1);
      expect(graph().get(drugs[0])?.kind).toBe("drug");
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
