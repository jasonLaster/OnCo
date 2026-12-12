import { describe, expect, it } from "vitest";
import { agents } from "@/data/interactions";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { optionSituations } from "./decision";
import { FLUOROPYRIMIDINES, optionDrugs } from "./patient-safety";
import { PRETREATMENT_SCREENS, QT_SCREENED, requiredScreensFor } from "./pretreatment-screens";
import type { Situation } from "./situation";
import { compareOptionsForBoard } from "./tumor-board";

const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 120_000);
const g = argumentGraph();
const find = (option: string) => {
  for (const model of decisionModels) {
    const o = model.options.find(x => x.id === option);
    if (o) return { model, option: o, patient: optionSituations(o)[0] };
  }
  throw new Error(`no option ${option}`);
};
const board = (option: string, extra: Partial<Situation> = {}) => {
  const f = find(option);
  const b = compareOptionsForBoard(g, f.model, { ...f.patient, ...extra } as Situation, { priorDrugs: f.option.requiresPrior });
  return { b, row: b.options.find(o => o.id === option)! };
};
const dims = (r: { requiredScreens: { dimension: string }[] }) => r.requiredScreens.map(s => s.dimension);

describe("pre-treatment screens", () => {
  it("asks each screen before the drugs that call for it, and stops once any value is stated", () => {
    const cases: [string, string, Partial<Situation>, Partial<Situation>][] = [
      ["opt-colon-fluoropyrimidine", "dpydStatus", { dpydStatus: ["normal-metaboliser"] }, { dpydStatus: ["poor-metaboliser"] }],
      ["dlbcl-r-chop", "hbvStatus", { hbvStatus: ["not-infected"] }, { hbvStatus: ["hbsag-positive"] }],
      ["dlbcl-axi-cel-second-line", "hbvStatus", { hbvStatus: ["not-infected"] }, { hbvStatus: ["resolved-anti-hbc-positive"] }],
      ["dlbcl-r-chop", "cardiacFunction", { cardiacFunction: ["lvef-preserved"] }, { cardiacFunction: ["lvef-reduced"] }],
      ["opt-her2-tdm1", "cardiacFunction", { cardiacFunction: ["lvef-preserved"] }, { cardiacFunction: ["lvef-reduced"] }],
      ["opt-mnsclc-osimertinib", "baselineQtc", { baselineQtc: ["qtc-480-or-below"] }, { baselineQtc: ["qtc-over-480"] }],
    ];
    for (const [option, dimension, cleared, abnormal] of cases) {
      const { b, row } = board(option);
      expect(dims(row), option).toContain(dimension);
      expect(b.requiredScreens.find(s => s.dimension === dimension)?.options, option).toContain(option);
      expect(dims(board(option, cleared).row), `${option} cleared`).not.toContain(dimension);
      // An abnormal value is the gate's to act on, not a screen still to do.
      const flagged = board(option, abnormal);
      expect(dims(flagged.row), `${option} abnormal`).not.toContain(dimension);
      expect(flagged.row.safety.some(a => a.dimension === dimension), `${option} gate`).toBe(true);
    }
  });

  it("changes no verdict, ranking, pending test or contraindication", () => {
    const cleared: Partial<Situation> = {
      dpydStatus: ["normal-metaboliser"], hbvStatus: ["not-infected"], cardiacFunction: ["lvef-preserved"], baselineQtc: ["qtc-480-or-below"],
    };
    for (const option of ["dlbcl-r-chop", "opt-colon-fluoropyrimidine", "opt-mnsclc-osimertinib", "chl-brecadd"]) {
      const f = find(option);
      const open = compareOptionsForBoard(g, f.model, f.patient);
      const done = compareOptionsForBoard(g, f.model, { ...f.patient, ...cleared } as Situation);
      const screened = open.options.flatMap(o => o.requiredScreens);
      expect(screened.length, option).toBeGreaterThan(0);
      expect(done.options.flatMap(o => o.requiredScreens), option).toEqual([]);
      expect(done.requiredScreens, option).toEqual([]);
      // Stating every screen cleared changes the screens, unread facts, and read-only enrolment caveats — never verdict, ranking, pending tests, or contraindications.
      const strip = (x: typeof open) => JSON.stringify({
        ...x, requiredScreens: [], unreadFacts: [],
        options: x.options.map(o => ({ ...o, requiredScreens: [], caveats: [], enrolment: undefined })),
      });
      expect(strip(done), option).toBe(strip(open));
      for (const s of screened) expect(open.nextTests.some(t => t.dimension === s.dimension), `${option} ${s.dimension}`).toBe(false);
    }
  });

  it("names only its own test, so one screen never answers for another", () => {
    const own: Record<string, RegExp> = {
      dpydStatus: /dpyd|\bdpd\b/i, hbvStatus: /hbv|hepatitis b/i, cardiacFunction: /cardiacFunction|lvef|ejection fraction/i, baselineQtc: /ecg|qtc/i,
    };
    for (const rule of PRETREATMENT_SCREENS) {
      expect(own[rule.dimension].test(rule.test + rule.basis), rule.dimension).toBe(true);
      for (const [d, re] of Object.entries(own)) if (d !== rule.dimension) expect(re.test(rule.test + rule.basis + rule.sources.join(" ")), `${rule.dimension} names ${d}`).toBe(false);
      expect(rule.sources.length, rule.dimension).toBeGreaterThan(0);
    }
  });

  it("screens QT only for drugs with a known risk, from the interaction table", () => {
    for (const a of agents.filter(x => !x.external && x.props.qt === "known")) expect(QT_SCREENED, a.id).toContain(a.id);
    for (const possible of ["oxaliplatin", "tamoxifen"]) expect(QT_SCREENED).not.toContain(possible);
    expect(QT_SCREENED).toEqual(expect.arrayContaining(["ribociclib", "vandetanib", "osimertinib"]));
  });

  it("is never asked by an option whose evidence is written on the dimension, nor for an option with no drugs", () => {
    let asked = 0;
    for (const m of decisionModels) for (const o of m.options) {
      const screens = requiredScreensFor(o, optionSituations(o)[0], g.cancerParents);
      asked += screens.length;
      if (!optionDrugs(o).length) expect(screens, o.id).toEqual([]);
      for (const s of screens) expect(optionDrugs(o), o.id).toEqual(expect.arrayContaining(s.drugs));
      if (optionDrugs(o).some(d => FLUOROPYRIMIDINES.includes(d))) expect(screens.map(s => s.dimension), o.id).toContain("dpydStatus");
    }
    expect(asked).toBeGreaterThan(40);
  }, SLOW_MS);
});
