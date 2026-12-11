import { describe, expect, it } from "vitest";
import { prostateLocalisedTool as tool } from "@/data/decision-tools/prostate-localised";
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

  it("links every card and inventories its numeric values independently of the claim text", () => {
    for (const card of tool.cards) {
      const consumer = graph.consumers.find(c => c.tool === tool.id && c.card === card.id)!;
      const inputs = graph.inputs.filter(i => i.use === `${tool.id}#${card.id}`);
      expect(consumer, card.id).toBeDefined();
      for (const input of inputs) if (input.claim) expect(consumer.claims).toContain(input.claim);
      // Skip citation locators, including recommendation 1.3.14, but retain stages, grades and question times.
      const text = [card.title, card.meaning, ...(card.questions ?? []), ...card.quotes.flatMap(q => [q.text, q.grade])]
        .join(" ").replace(/\b(?:NG131|(?:box|table) \d+|recommendation \d+\.\d+\.\d+)\b/gi, "")
        .replace(/(\d),(?=\d{3}\b)/g, "$1");
      const values = new Set(inputs.flatMap(i => i.values));
      const missing = (text.match(/\d+(?:\.\d+)?/g) ?? []).map(Number).filter(n => !values.has(n));
      expect(missing, card.id).toEqual([]);
    }
  });
});
