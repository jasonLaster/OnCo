import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import type { DecisionModel } from "./decision";
import { compareOptions, dominates } from "./reasoner";
import type { Situation } from "./situation";
import { tumorBoard } from "./tumor-board";

/**
 * Dominance between head-to-head options (Wave 22D). ASPEN compared zanubrutinib with ibrutinib in MYD88 L265P
 * Waldenström macroglobulinaemia: its only comparative effect claim (deep response) is argued against both options,
 * and its safety claims cut both ways (less atrial fibrillation with zanubrutinib, less neutropenia with ibrutinib).
 * Ibrutinib's one argument for, the neutropenia safety claim, must not let it outrank zanubrutinib.
 */
const g = argumentGraph();
const model = (id: string): DecisionModel => {
  const m = decisionModels.find(x => x.id === id);
  if (!m) throw new Error(`no model ${id}`);
  return m;
};
const WM = model("waldenstrom-treatment-decision");
const ZANU = "wm-zanubrutinib", IBR = "wm-ibrutinib";
const patients: [string, Situation][] = [
  ["first-line", { cancer: "waldenstrom", wmSetting: ["symptomatic-first-line"], wmMyd88: ["l265p"] } as Situation],
  ["relapsed before a covalent BTK inhibitor", { cancer: "waldenstrom", wmSetting: ["relapsed-before-covalent-btk"], wmMyd88: ["l265p"] } as Situation],
];
const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 120_000);

describe("ASPEN: ibrutinib never dominates zanubrutinib in MYD88 L265P Waldenström", () => {
  it.each(patients)("%s: the pair is head to head on response, with conflicting safety trade-offs, and neither dominates", (_, patient) => {
    const cmp = compareOptions(g, WM, patient);
    const pair = cmp.pairs.find(p => [p.a, p.b].includes(ZANU) && [p.a, p.b].includes(IBR))!;
    expect(pair).toMatchObject({ relation: "head-to-head", claims: ["wm-aspen-primary"] });
    expect(pair.favours).toBeUndefined();
    expect(pair.safetyFavours).toEqual([IBR, ZANU]);
    const zanu = cmp.options.find(o => o.id === ZANU)!, ibr = cmp.options.find(o => o.id === IBR)!;
    expect(zanu.applies && ibr.applies).toBe(true);
    expect(zanu.dominatedBy).not.toContain(IBR);
    expect(ibr.dominatedBy).not.toContain(ZANU);
  }, SLOW_MS);

  it.each(patients)("%s: the tumour board ranks neither BTK inhibitor below the other", (_, patient) => {
    const board = tumorBoard(g, WM, patient);
    const stratum = (id: string) => board.strata.findIndex(s => s.includes(id));
    expect(stratum(ZANU)).toBeGreaterThanOrEqual(0);
    expect(stratum(ZANU)).toBe(stratum(IBR));
    expect(board.options.find(o => o.id === ZANU)!.dominatedBy).not.toContain(IBR);
    expect(board.comparable.some(c => c.winner === IBR && c.loser === ZANU)).toBe(false);
  }, SLOW_MS);
});

describe("a head-to-head safety claim is a trade-off, not a ranking", () => {
  const strong = { id: "a", strongestFor: "low" as const, strongestAgainst: "very-low" as const, openDefeaters: [], uncertainties: [] };
  const weak = { id: "b", strongestFor: "very-low" as const, strongestAgainst: "very-low" as const, openDefeaters: [], uncertainties: [] };

  it("protects the option it favours unless an effect claim favours the rival", () => {
    expect(dominates(strong, weak, {})).toBe(true);
    expect(dominates(strong, weak, { safetyFavours: ["b"] })).toBe(false);
    expect(dominates(strong, weak, { safetyFavours: ["a", "b"] })).toBe(false);
    expect(dominates(strong, weak, { safetyFavours: ["a"] })).toBe(true);
    expect(dominates(strong, weak, { favours: ["a"], safetyFavours: ["b"] })).toBe(true);
    expect(dominates(strong, weak, { favours: ["b"] })).toBe(false);
  });

  it("never makes a pair head to head, and never enters a pair's claims, in any decision model", () => {
    const bad: string[] = [];
    for (const m of decisionModels) {
      for (const p of compareOptions(g, m, m.situation).pairs) {
        if (p.safetyFavours && p.relation !== "head-to-head") bad.push(`${m.id}: ${p.a} / ${p.b} is ${p.relation}`);
        for (const id of p.claims) if (g.claims.get(id)?.kind !== "effect") bad.push(`${m.id}: ${p.a} / ${p.b} cites ${id}`);
      }
    }
    expect(bad).toEqual([]);
  }, SLOW_MS);
});
