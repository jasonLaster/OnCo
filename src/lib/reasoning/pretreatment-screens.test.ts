import { describe, expect, it } from "vitest";
import { agents } from "@/data/interactions";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { optionSituations } from "./decision";
import { CAR_T, CD20_BISPECIFICS, FLUOROPYRIMIDINES, optionDrugs, optionReads, safetyRegimens, topicalDrugs } from "./patient-safety";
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
const optionsGiving = (drugs: readonly string[]) =>
  [...new Set(decisionModels.flatMap(m => m.options.filter(o => optionDrugs(o).some(d => drugs.includes(d))).map(o => o.id)))];

describe("pre-treatment screens", () => {
  it("asks each screen before the drugs that call for it, and stops once a cleared value or a gate's value is stated", () => {
    const cases: [string, string, Partial<Situation>, Partial<Situation>][] = [
      ["opt-colon-fluoropyrimidine", "dpydStatus", { dpydStatus: ["normal-metaboliser"] }, { dpydStatus: ["poor-metaboliser"] }],
      ["dlbcl-r-chop", "hbvStatus", { hbvStatus: ["not-infected"] }, { hbvStatus: ["hbsag-positive"] }],
      ["dlbcl-axi-cel-second-line", "hbvStatus", { hbvStatus: ["not-infected"] }, { hbvStatus: ["resolved-anti-hbc-positive"] }],
      ["dlbcl-r-chop", "cardiacFunction", { cardiacFunction: ["lvef-preserved"] }, { cardiacFunction: ["lvef-reduced"] }],
      ["opt-her2-tdm1", "cardiacFunction", { cardiacFunction: ["lvef-preserved"] }, { cardiacFunction: ["lvef-reduced"] }],
      ["opt-mnsclc-osimertinib", "baselineQtc", { baselineQtc: ["qtc-480-or-below"] }, { baselineQtc: ["qtc-over-480"] }],
      // Wave 17B1: pacritinib's baseline ECG, and the ejection fraction before trametinib and ripretinib.
      ["mpn-pacritinib", "baselineQtc", { baselineQtc: ["qtc-480-or-below"] }, { baselineQtc: ["qtc-over-480"] }],
      ...optionsGiving(["trametinib", "ripretinib"]).map(o =>
        [o, "cardiacFunction", { cardiacFunction: ["lvef-preserved"] }, { cardiacFunction: ["lvef-reduced"] }] as [string, string, Partial<Situation>, Partial<Situation>]),
    ];
    expect(cases.length).toBeGreaterThan(8);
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
      // The pending FLAURA2 combination still needs supplements after the measured screens clear.
      const standing = option === "opt-mnsclc-osimertinib" ? ["opt-mnsclc-flaura2"] : [];
      expect(done.options.flatMap(o => o.requiredScreens.map(s => [s.option, s.dimension])), option)
        .toEqual(standing.map(id => [id, "pemetrexedSupplementation"]));
      expect(done.requiredScreens.map(s => [s.options, s.dimension]), option)
        .toEqual(standing.length ? [[standing, "pemetrexedSupplementation"]] : []);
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
      thiamineLevel: /thiamine/i, pemetrexedSupplementation: /folic acid|B12/i, tumourLysisRisk: /tumour lysis|\bTLS\b/i,
      crsMonitoring: /Kimmtrak/i, bispecificStepUp: /step-up/i, carTMonitoring: /CAR T-cell monitoring/i, liveVaccines: /live (virus )?vaccines?/i, renalFunction: /creatinine|renal|kidney/i,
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

  it("asks only for drugs the option or the relevant trial regimen can give", () => {
    let asked = 0;
    for (const m of decisionModels) for (const o of m.options) {
      const screens = requiredScreensFor(o, optionSituations(o)[0], g.cancerParents);
      asked += screens.length;
      const regimens = safetyRegimens(o).flat();
      if (!regimens.length) expect(screens, o.id).toEqual([]);
      for (const s of screens) {
        expect(regimens, o.id).toEqual(expect.arrayContaining(s.drugs));
        expect([...optionReads(o, g.cancerParents)], o.id).not.toContain(s.dimension);
      }
      // The DPYD test comes from the systemic labels; a cream the option applies to the skin has its own, which asks none.
      const systemicFp = regimens.some(d => FLUOROPYRIMIDINES.includes(d) && !topicalDrugs(o).includes(d));
      expect(screens.map(s => s.dimension).includes("dpydStatus"), o.id).toBe(systemicFp);
    }
    expect(asked).toBeGreaterThan(40);
  }, SLOW_MS);

  it("asks once before methotrexate, including optional combinations, until renal function is known", () => {
    let holders = 0, backboneOnly = 0;
    for (const m of decisionModels) for (const o of m.options) {
      const patient = { cancer: m.situation.cancer };
      const renal = (creatinineClearanceMlMin?: number | string) =>
        requiredScreensFor(o, patient, g.cancerParents, { creatinineClearanceMlMin }).filter(s => s.dimension === "renalFunction");
      if (!safetyRegimens(o).flat().includes("methotrexate") || optionReads(o, g.cancerParents).has("renalFunction")) {
        expect(renal(), o.id).toEqual([]);
        continue;
      }
      holders++;
      expect(renal(), o.id).toMatchObject([{ drugs: ["methotrexate"] }]);
      if (!optionDrugs(o).includes("methotrexate")) {
        backboneOnly++;
        expect(renal()[0].detail, o.id).toMatch(/if the chosen regimen includes methotrexate/i);
      }
      for (const result of [" ", -1, NaN]) expect(renal(result), o.id).toHaveLength(1);
      for (const result of [25, "95"]) expect(renal(result), o.id).toEqual([]);
      for (const band of ["crcl-under-30", "crcl-60-or-higher"] as const) {
        expect(requiredScreensFor(o, { ...patient, renalFunction: [band] }, g.cancerParents).some(s => s.dimension === "renalFunction"), o.id).toBe(false);
      }
    }
    expect(holders).toBeGreaterThanOrEqual(23);
    expect(backboneOnly).toBeGreaterThanOrEqual(11);
  }, SLOW_MS);

  it("asks once for DPYD before either colorectal doublet and distinguishes optional exposure", () => {
    const id = "mcrc-doublet-bev";
    const { row, b } = board(id);
    expect(row.requiredScreens.filter(s => s.dimension === "dpydStatus")).toMatchObject([
      { drugs: ["fluorouracil"], detail: expect.stringMatching(/every permitted/i) },
    ]);
    expect(b.requiredScreens.find(s => s.dimension === "dpydStatus")?.options).toContain(id);
    expect(dims(board(id, { dpydStatus: ["normal-metaboliser"] }).row)).not.toContain("dpydStatus");
    const { option, patient } = find(id);
    const optional = { ...option, coAdministered: [["capecitabine"], ["gemcitabine"]] };
    expect(requiredScreensFor(optional, patient).find(s => s.dimension === "dpydStatus")?.detail).toMatch(/if the chosen regimen includes capecitabine/i);
  });

  it("keeps step-up dosing, CAR T-cell readiness and vaccine timing distinct after HBV screening", () => {
    const { option, patient } = find("dlbcl-epcoritamab-third-line");
    for (const drug of [...CD20_BISPECIFICS, ...CAR_T]) {
      const screens = requiredScreensFor({ ...option, intervention: [drug] }, { ...patient, hbvStatus: ["not-infected"] });
      const cart = CAR_T.includes(drug);
      const readiness = screens.find(s => s.dimension === (cart ? "carTMonitoring" : "bispecificStepUp"))!;
      expect(readiness.drugs).toEqual([drug]);
      expect(readiness.detail).toMatch(/CRS.*ICANS/);
      expect(/step-up/.test(readiness.detail)).toBe(!cart);
      expect(readiness.detail.includes("obinutuzumab")).toBe(drug === "glofitamab");
      expect(readiness.detail.includes("outpatient")).toBe(drug === "epcoritamab");
      const vaccine = screens.find(s => s.dimension === "liveVaccines");
      if (cart) expect(vaccine?.detail).toMatch(/live virus vaccines.*6 weeks before lymphodepleting chemotherapy.*during.*until immune recovery/);
      else expect(vaccine).toBeUndefined();
      expect(screens.some(s => s.dimension === "hbvStatus")).toBe(false);
    }
    for (const id of ["dlbcl-epcoritamab-third-line", "dlbcl-glofitamab-third-line"])
      expect(dims(board(id).row)).toContain("bispecificStepUp");
    expect(dims(board("dlbcl-axi-cel-second-line").row)).toEqual(expect.arrayContaining(["liveVaccines", "carTMonitoring"]));
    expect(dims(board("dlbcl-r-chop").row)).not.toContain("carTMonitoring");
  });

  it("asks no DPYD test before fluorouracil cream, whose label asks none, and still asks it before an infusion", () => {
    expect(dims(board("bcc-fluorouracil").row)).not.toContain("dpydStatus");
    expect(dims(board("opt-colon-fluoropyrimidine").row)).toContain("dpydStatus");
    // The cream's own gate still acts on a stated deficiency.
    expect(board("bcc-fluorouracil", { dpydStatus: ["poor-metaboliser"] }).row.safety.some(a => a.gate === "dpyd-deficiency")).toBe(true);
  });

  it("keeps pemetrexed supplements and venetoclax TLS precautions distinct from missing tests", () => {
    const pem = board("opt-mnsclc-keynote-189").row.requiredScreens.find(s => s.dimension === "pemetrexedSupplementation")!;
    expect(pem.drugs).toEqual(["pemetrexed"]);
    expect(pem.detail).toMatch(/oral folic acid and intramuscular vitamin B12/);
    expect(pem.sources[0]).toContain("f5a860f3-37ec-429c-ae04-9c88d7c55c08");
    expect(dims(board("opt-mnsclc-keynote-407").row)).not.toContain("pemetrexedSupplementation");

    const cll = board("cll-venetoclax-obinutuzumab", { hbvStatus: ["not-infected"] });
    expect(dims(cll.row)).not.toContain("hbvStatus");
    const tls = cll.row.requiredScreens.find(s => s.dimension === "tumourLysisRisk")!;
    expect(tls.drugs).toEqual(["venetoclax"]);
    expect(tls.detail).toMatch(/TLS.*5-week dose ramp-up for CLL/);
    expect(tls.sources[0]).toContain("b118a40d-6b56-cee3-10f6-ded821a97018");
    const aml = board("aml-venetoclax-azacitidine-unfit").row.requiredScreens.find(s => s.dimension === "tumourLysisRisk")!;
    expect(aml.detail).toMatch(/TLS.*ramp-up/);
    expect(aml.detail + aml.basis).not.toMatch(/5-week/);
    for (const s of [pem, tls, aml]) expect(s.detail).not.toMatch(/test before the first dose/i);
  });

  it("asks a thiamine level before fedratinib every time, since no stated fact records one", () => {
    const { b, row } = board("mpn-fedratinib");
    const s = row.requiredScreens.find(x => (x.dimension as string) === "thiamineLevel")!;
    expect(s.drugs).toEqual(["fedratinib"]);
    expect(s.basis).toMatch(/Assess thiamine levels in all patients prior to starting INREBIC/);
    expect(s.sources).toEqual(["https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f0f55a2a-4e0c-4cba-8571-03e1424486d7"]);
    expect(b.requiredScreens.find(x => (x.dimension as string) === "thiamineLevel")?.options).toContain("mpn-fedratinib");
    const cleared: Partial<Situation> = { dpydStatus: ["normal-metaboliser"], hbvStatus: ["not-infected"], cardiacFunction: ["lvef-preserved"], baselineQtc: ["qtc-480-or-below"] };
    expect(dims(board("mpn-fedratinib", cleared).row)).toEqual(["thiamineLevel"]);
  });

  it("keeps a screen when the statement mixes a cleared value with one a gate acts on, up to every value the dimension has", () => {
    const every: [string, Partial<Situation>][] = [
      ["opt-colon-fluoropyrimidine", { dpydStatus: ["normal-metaboliser", "intermediate-metaboliser", "poor-metaboliser"] }],
      ["dlbcl-r-chop", { cardiacFunction: ["lvef-preserved", "lvef-reduced"] }],
      ["opt-mnsclc-osimertinib", { baselineQtc: ["qtc-480-or-below", "qtc-over-480"] }],
      ["dlbcl-r-chop", { hbvStatus: ["not-infected", "hbsag-positive"] }],
    ];
    for (const [option, extra] of every) {
      const dimension = Object.keys(extra)[0];
      const { row } = board(option, extra);
      const s = row.requiredScreens.find(x => x.dimension === dimension);
      expect(s, `${option} ${dimension}`).toBeDefined();
      expect(s!.detail).toMatch(/stated only as .* which is not a result/);
      // No gate acts on a mixed statement, so the screen is the only thing that speaks.
      expect(row.safety.filter(a => a.dimension === dimension), `${option} ${dimension}`).toEqual([]);
    }
    // Two values one gate acts on together hand the screen to that gate.
    const both = board("dlbcl-r-chop", { hbvStatus: ["hbsag-positive", "resolved-anti-hbc-positive"] }).row;
    expect(dims(both)).not.toContain("hbvStatus");
    expect(both.safety.some(a => a.dimension === "hbvStatus")).toBe(true);
    // An intermediate or poor metaboliser before an infusion: neither gate acts on both values, so the test is still asked.
    expect(dims(board("opt-colon-fluoropyrimidine", { dpydStatus: ["intermediate-metaboliser", "poor-metaboliser"] }).row)).toContain("dpydStatus");
  });

  it("screens co-administered backbones and transplant regimens for HBV, LVEF and pemetrexed supplementation", () => {
    const mcl = board("mcl-triangle-transplant-control").row;
    expect(dims(mcl)).toEqual(expect.arrayContaining(["hbvStatus", "cardiacFunction"]));
    expect(mcl.requiredScreens.find(s => s.dimension === "hbvStatus")?.drugs).toContain("rituximab");
    expect(mcl.requiredScreens.find(s => s.dimension === "cardiacFunction")?.drugs).toContain("doxorubicin");

    expect(dims(board("tcl-nlg").row)).toContain("cardiacFunction");
    expect(dims(board("hcc-tace-durva").row)).toContain("cardiacFunction");
    expect(dims(board("all-blina-consolidation").row)).toEqual(expect.arrayContaining(["hbvStatus", "cardiacFunction"]));
    for (const id of ["meso-surgery", "meso-no-surgery", "nsclc-early-radical-crt", "siii-early"]) {
      expect(dims(board(id).row), id).toContain("pemetrexedSupplementation");
    }
  });

  it("does not let QTc 480 ms or below clear the ECG screen for drugs with a 450 ms start limit", () => {
    const strict450: [string, string][] = [
      ["opt-hrpos-ribociclib", "ribociclib"],
      ["thy-cabozantinib-or-vandetanib", "vandetanib"],
      ["aml-quizartinib-chemotherapy", "quizartinib"],
      ["aml-revumenib-kmt2a", "revumenib"],
      ["aml-revumenib-npm1", "revumenib"],
    ];
    for (const [id, drug] of strict450) {
      const f = find(id);
      const band = board(id, { baselineQtc: ["qtc-480-or-below"] }).row;
      const screen = band.requiredScreens.find(s => s.dimension === "baselineQtc");
      expect(screen, `${id} keeps ECG screen`).toBeDefined();
      expect(screen!.drugs, id).toContain(drug);
      expect(screen!.detail, id).toMatch(/450 ms start limit/);
      // A measured QTc in milliseconds settles the screen; above-480 hands it to the gate.
      expect(requiredScreensFor(f.option, { ...f.patient, baselineQtc: ["qtc-480-or-below"] }, g.cancerParents, { qtcMs: 440 }).some(s => s.dimension === "baselineQtc"), `${id} measured`).toBe(false);
      expect(dims(board(id, { baselineQtc: ["qtc-over-480"] }).row), `${id} over-480`).not.toContain("baselineQtc");
    }
    // Drugs with a 480 ms limit or monitored-only QT risk still clear on the 480 ms or below band.
    for (const id of ["mpn-pacritinib", "opt-mnsclc-osimertinib"]) {
      expect(dims(board(id, { baselineQtc: ["qtc-480-or-below"] }).row), id).not.toContain("baselineQtc");
    }
  });
});
