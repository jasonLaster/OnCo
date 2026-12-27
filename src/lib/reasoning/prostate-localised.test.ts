import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { evaluateDecision } from "./decision";
import type { Situation } from "./situation";

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === "prostate-localised-decision")!;
const eligible = (prostateCpg: Situation["prostateCpg"], radicalTreatment: Situation["radicalTreatment"]) =>
  evaluateDecision(graph, model, { cancer: "prostate", prostateCpg, radicalTreatment })
    .filter(o => o.applies).map(o => o.id.replace("opt-prostate-", "")).sort();

describe("initial management of localised prostate cancer", () => {
  it("separates deferral from forgoing cure, and scopes hormone duration to the Cambridge group", () => {
    expect(eligible(["1"], ["considering"])).toEqual(["ebrt", "surgery", "surveillance"]);
    expect(eligible(["2"], ["considering"])).toEqual(["ebrt-adt", "surgery", "surveillance"]);
    expect(eligible(["3"], ["considering"])).toEqual(["ebrt-adt", "surgery"]);
    expect(eligible(["3"], ["prefer-avoid"])).toContain("surveillance");
    for (const group of ["4", "5"] as const) {
      expect(eligible([group], ["prefer-avoid"])).toEqual(["ebrt-extended", "ebrt-high", "surgery"]);
      expect(eligible([group], ["not-suitable"])).toEqual(["waiting"]);
    }
    expect(eligible(undefined, ["considering"])).toEqual([]);
    expect(eligible(undefined, ["not-suitable"])).toEqual(["waiting"]);
  });

  it("treats the two ProtecT cuts as one trial and retains the link to the survival card", () => {
    for (const event of ["pc-deaths", "metastases", "progression"]) {
      const latest = `protect-${event}-15y`;
      expect(graph.supersededBy(`protect-${event}-10y`)).toBe(latest);
      expect(graph.impactOfResult(latest).cards).toContain("prostate-localised#protect-survival");
    }
    expect(graph.standing("prostate-protect-deaths").independentCohorts).toBe(1);
  });
});
