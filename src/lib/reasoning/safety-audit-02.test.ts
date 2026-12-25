import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { agents } from "@/data/interactions";
import { graph } from "@/lib/graph";
import { checkPairs } from "@/lib/interactions";
import { optionSituations } from "./decision";
import { interventionKey } from "./intervention";
import { CHECKPOINT_INHIBITORS, contraindicationAlertsFor, optionDrugs, safetyRegimens, unreadFactsFor } from "./patient-safety";
import { DOXORUBICIN_LIMIT, LABEL_PLATELET_FLOORS, measuredHepaticBand, MODERATE_CYP3A4 } from "./safety-rules-compiled";
import type { AtomicValues, Situation } from "./situation";
import { DDI_LITE } from "./workbench-safety-ddi";
import { DRUG_LISTS_LITE, safetyAlertsLite } from "./workbench-safety";
import { LABEL_ANC_FLOORS } from "./workbench-safety-organ";

/**
 * Regressions for the twelve Serious findings of the safety-rule audit of 24 December 2026. Each scenario raised nothing
 * before. Every case runs a real option through the engine and the browser mirror and requires the same alerts.
 */
const g = argumentGraph();

function screen(id: string, facts: Record<string, string[]> = {}, atoms: AtomicValues = {}) {
  const m = decisionModels.find(x => x.options.some(o => o.id === id));
  if (!m) throw new Error(`no option ${id}`);
  const o = m.options.find(x => x.id === id)!;
  const patient = { ...optionSituations(o)[0], ...facts } as Situation;
  const project = (xs: readonly { option: string; gate: string; severity: string; drugs: readonly string[] }[]) =>
    xs.filter(a => a.option === id).map(a => `${a.gate}:${a.severity}:${[...a.drugs].sort().join("+")}`).sort();
  const board = project(contraindicationAlertsFor(g, m, patient, m.options.map(x => ({ id: x.id, eligibility: "applies" as const })), { atoms }));
  const lite = [{
    id, intervention: o.intervention.map(interventionKey), branches: optionSituations(o) as unknown as Record<string, unknown>[],
    ...(o.coAdministered ? { coAdministered: o.coAdministered } : {}),
  }];
  const mirror = project(safetyAlertsLite(lite, m.situation as never, patient as never, g.cancerParents, atoms));
  // The mirror gets one option here, so only a gate the model defers elsewhere could differ. None of these is one.
  expect(mirror, `${id} browser mirror`).toEqual(board);
  return board;
}
/** An option every regimen of which gives the drug, on a branch that leaves the drug's own screen open. */
const optionWith = (drug: string) => {
  const o = decisionModels.flatMap(m => m.options).find(x => safetyRegimens(x).every(r => r.includes(drug)) && !x.id.startsWith("thy-cabozantinib"));
  if (!o) throw new Error(`no option gives ${drug}`);
  return o.id;
};
const gates = (rows: readonly string[], gate: string) => rows.filter(r => r.startsWith(`${gate}:`));

describe("safety audit 02, serious findings", () => {
  it("S1: screens sasanlimab as a checkpoint inhibitor, and lists every PD-1 or PD-L1 drug an option gives", () => {
    expect(screen("nmibc-crest", { checkpointEligibility: ["ineligible"] })).toContain("checkpoint-ineligible:contraindicated:sasanlimab");
    expect(screen("nmibc-crest", { immuneHistory: ["solid-organ-transplant"] })).toContain("transplant-autoimmune:hold:sasanlimab");
    expect(gates(screen("nmibc-crest", {}, { interstitialLungDisease: "active" }), "ild-checkpoint")).toEqual(["ild-checkpoint:hold:sasanlimab"]);
    const given = new Set(decisionModels.flatMap(m => m.options.flatMap(o => [...optionDrugs(o), ...safetyRegimens(o).flat()])));
    const drugs = graph().kind("drug") as readonly { id: string; targets?: readonly string[] }[];
    const antibodies = drugs.filter(d => given.has(d.id) && d.targets?.some(t => t === "pd1" || t === "pdl1")
      && !(d.id in { "relatlimab-nivolumab": 1 })).map(d => d.id);
    expect(antibodies).toContain("sasanlimab");
    for (const id of antibodies) {
      expect(CHECKPOINT_INHIBITORS, id).toContain(id);
      expect(DRUG_LISTS_LITE.checkpoint, id).toContain(id);
    }
  });

  it("S2: bars cisplatin after any platinum allergy and carboplatin after a severe one", () => {
    const cis = optionWith("cisplatin"), carbo = optionWith("carboplatin");
    for (const grade of [1, 4]) expect(gates(screen(cis, {}, { priorPlatinumHypersensitivityGrade: grade }), "cisplatin-hypersensitivity"), `${grade}`).toHaveLength(1);
    expect(screen(cis, {}, { priorPlatinumHypersensitivityGrade: 1 })).toContain("cisplatin-hypersensitivity:contraindicated:cisplatin");
    expect(screen(carbo, {}, { priorPlatinumHypersensitivityGrade: 3 })).toContain("carboplatin-hypersensitivity:contraindicated:carboplatin");
    for (const grade of [0, 2]) expect(gates(screen(carbo, {}, { priorPlatinumHypersensitivityGrade: grade }), "carboplatin-hypersensitivity"), `${grade}`).toEqual([]);
  });

  it.each(["topotecan", "capecitabine", "temozolomide", "pemetrexed"])("S3: holds %s below 100,000 platelets, measured or stated", drug => {
    const id = optionWith(drug), hold = `${drug}-platelets:hold:${drug}`;
    expect(screen(id, {}, { platelets: 40000 })).toContain(hold);
    expect(screen(id, {}, { platelets: 99999 })).toContain(hold);
    expect(screen(id, { platelets: ["below-50000"] })).toContain(hold);
    expect(gates(screen(id, {}, { platelets: 100000 }), `${drug}-platelets`)).toEqual([]);
  });

  it("S3: reads gemcitabine's own platelet table, and leaves no quoted platelet floor without a rule", () => {
    const id = optionWith("gemcitabine");
    expect(screen(id, {}, { platelets: 49999 })).toContain("gemcitabine-platelets:hold:gemcitabine");
    expect(screen(id, {}, { platelets: 50000 })).toContain("gemcitabine-platelets:warning:gemcitabine");
    expect(gates(screen(id, {}, { platelets: 100000 }), "gemcitabine-platelets")).toEqual([]);
    const quoted = LABEL_ANC_FLOORS.filter(f => /platelet/i.test(f.basis)).map(f => f.drug);
    expect(quoted).toHaveLength(4);
    for (const drug of quoted) expect(LABEL_PLATELET_FLOORS.map(f => f.drug), drug).toContain(drug);
  });

  it("S4: holds revumenib above a QTcF of 450 ms", () => {
    const id = optionWith("revumenib");
    for (const qtcMs of [451, 455, 470]) expect(screen(id, {}, { qtcMs }), `${qtcMs}`).toContain("qt-prolongation:hold:revumenib");
    expect(gates(screen(id, {}, { qtcMs: 450 }), "qt-prolongation")).toEqual([]);
    expect(gates(screen(id, { baselineQtc: ["qtc-over-480"] }), "qt-prolongation")[0]).toMatch(/:hold:.*revumenib/);
  });

  it("S5: screens low potassium, magnesium and calcium for the QT drugs whose labels ask", () => {
    const quiz = optionWith("quizartinib"), revu = optionWith("revumenib"), pacri = optionWith("pacritinib"), ribo = optionWith("ribociclib");
    for (const atoms of [{ potassiumMmolL: 2.9 }, { magnesiumMmolL: 0.39 }]) expect(screen(quiz, {}, atoms)).toContain("quizartinib-severe-electrolytes:contraindicated:quizartinib");
    for (const atoms of [{ potassiumMmolL: 3 }, { magnesiumMmolL: 0.4 }]) {
      expect(screen(quiz, {}, atoms)).toContain("quizartinib-electrolytes:hold:quizartinib");
      expect(gates(screen(quiz, {}, atoms), "quizartinib-severe-electrolytes")).toEqual([]);
    }
    for (const atoms of [{ potassiumMmolL: 3.4 }, { magnesiumMmolL: 0.69 }]) expect(screen(revu, {}, atoms)).toContain("revumenib-electrolytes:hold:revumenib");
    expect(screen(pacri, {}, { potassiumMmolL: 2.8 })).toContain("pacritinib-hypokalaemia:hold:pacritinib");
    expect(screen(ribo, {}, { potassiumMmolL: 2.8, magnesiumMmolL: 0.5 })).toEqual(expect.arrayContaining([
      "ribociclib-hypokalaemia:hold:ribociclib", "ribociclib-hypomagnesaemia:hold:ribociclib",
    ]));
    for (const id of [quiz, revu, pacri, ribo]) {
      expect(screen(id, {}, { potassiumMmolL: 3.5, magnesiumMmolL: 0.7, calciumMmolL: 2.2 }).filter(r => /electrolytes|hypokalaemia|hypomagnesaemia/.test(r)), id).toEqual([]);
    }
    // The only option with vandetanib lets the physician give cabozantinib in its place, so it warns.
    for (const atoms of [{ potassiumMmolL: 3.4 }, { magnesiumMmolL: 0.6 }, { calciumMmolL: 2.19 }, { ionizedCalciumMmolL: 1.16 }]) {
      expect(screen("thy-cabozantinib-or-vandetanib", {}, atoms)).toContain("vandetanib-electrolytes:warning:vandetanib");
    }
  });

  it.each(MODERATE_CYP3A4.map(r => r.drug))("S6: gives %s its own label action with a moderate CYP3A4 inhibitor", drug => {
    expect(screen(optionWith(drug), { cyp3a4Comedication: ["moderate-inhibitor"] })).toContain(`drug-interaction-cyp3a4:warning:${drug}`);
  });

  it("S6: names the drugs it did not check at that strength", () => {
    const note = (id: string) => {
      const m = decisionModels.find(x => x.options.some(o => o.id === id))!;
      return unreadFactsFor(m, { ...m.situation, cyp3a4Comedication: ["moderate-inhibitor"] } as Situation, g.cancerParents).find(f => f.dimension === "cyp3a4Comedication")!.note;
    };
    expect(MODERATE_CYP3A4).toHaveLength(16);
    expect(note(optionWith("ribociclib"))).toMatch(/They did not check [^.]*ribociclib[^.]* at this strength/);
  });

  it("S7: applies the liver limits the labels state", () => {
    const moderate = { bilirubinTimesUln: 1.6 }, severe = { bilirubinTimesUln: 3.1 };
    const caba = optionWith("cabazitaxel"), epi = optionWith("epirubicin"), lurbi = optionWith("lurbinectedin");
    expect(screen(caba, {}, severe)).toContain("cabazitaxel-hepatic:contraindicated:cabazitaxel");
    expect(screen(caba, { hepaticFunction: ["severely-impaired"] })).toContain("cabazitaxel-hepatic:contraindicated:cabazitaxel");
    expect(screen(caba, {}, moderate)).toContain("cabazitaxel-hepatic:warning:cabazitaxel");
    expect(screen(epi, {}, { childPugh: "C" })).toContain("epirubicin-hepatic:contraindicated:epirubicin");
    expect(screen(epi, {}, { bilirubinMgDl: 5.1 })).toContain("epirubicin-hepatic:contraindicated:epirubicin");
    expect(gates(screen(epi, {}, { bilirubinUmolL: DOXORUBICIN_LIMIT }), "epirubicin-hepatic")).toEqual([]);
    expect(screen(lurbi, {}, severe)).toContain("lurbinectedin-hepatic:hold:lurbinectedin");
    expect(screen(lurbi, {}, moderate)).toContain("lurbinectedin-hepatic:warning:lurbinectedin");
    for (const drug of ["enfortumab-vedotin", "mirvetuximab-soravtansine", "polatuzumab-vedotin"]) {
      const id = optionWith(drug), hold = `${drug}-hepatic:hold:${drug}`;
      expect(screen(id, {}, moderate), drug).toContain(hold);
      expect(screen(id, { hepaticFunction: ["moderately-impaired"] }), drug).toContain(hold);
      expect(gates(screen(id, {}, { bilirubinTimesUln: 1.5 }), `${drug}-hepatic`), drug).toEqual([]);
    }
    const thyroid = "thy-cabozantinib-or-vandetanib";
    expect(screen(thyroid, { hepaticFunction: ["moderately-impaired"] })).toContain("vandetanib-hepatic:warning:vandetanib");
    // Cabozantinib is held in severe impairment as well, so it is no way out.
    expect(screen(thyroid, { hepaticFunction: ["severely-impaired"] })).toEqual(expect.arrayContaining([
      "cabozantinib-hepatic:hold:cabozantinib", "vandetanib-hepatic:hold:vandetanib",
    ]));
  });

  it("S8: reads severe liver impairment from measurements as from the stated band", () => {
    const measured = { childPugh: "C", bilirubinTimesUln: 5 };
    for (const drug of ["enfortumab-vedotin", "cabazitaxel", "mirvetuximab-soravtansine", "lurbinectedin", "epirubicin", "idarubicin", "irinotecan", "paclitaxel", "nilotinib", "ponatinib", "pacritinib"]) {
      const o = decisionModels.flatMap(m => m.options).find(x => optionDrugs(x).includes(drug))!;
      expect(screen(o.id, {}, measured).filter(r => r.includes("hepatic")), `${drug} ${o.id}`).not.toEqual([]);
    }
    // The drug's own alert replaces the general caution, which then repeats it.
    expect(gates(screen(optionWith("cabazitaxel"), {}, measured), "cabazitaxel-hepatic")).toHaveLength(1);
    expect(measuredHepaticBand({}, { bilirubinTimesUln: 1.5 })).toBeUndefined();
    expect(measuredHepaticBand({}, { bilirubinTimesUln: 1.6 })).toEqual(["moderately-impaired"]);
    expect(measuredHepaticBand({}, { bilirubinTimesUln: 3.1 })).toEqual(["severely-impaired"]);
    expect(measuredHepaticBand({}, { childPugh: "B8-9" })).toEqual(["moderately-impaired"]);
    // Normal results never derive a band, whatever is stated, and never clear a worse one.
    for (const hepaticFunction of [undefined, ["adequate"], ["severely-impaired"]]) expect(measuredHepaticBand({ hepaticFunction }, { childPugh: "A", bilirubinTimesUln: 0.8 })).toBeUndefined();
    expect(measuredHepaticBand({ hepaticFunction: ["severely-impaired"] }, { bilirubinTimesUln: 2 })).toBeUndefined();
    expect(measuredHepaticBand({ hepaticFunction: ["adequate"] }, { bilirubinTimesUln: 2 })).toEqual(["moderately-impaired"]);
  });

  it("S9: holds bendamustine, vandetanib and pacritinib at their labelled kidney limits", () => {
    const benda = optionWith("bendamustine"), pacri = optionWith("pacritinib"), thyroid = "thy-cabozantinib-or-vandetanib";
    expect(screen(benda, {}, { creatinineClearanceMlMin: 29 })).toContain("bendamustine-renal:hold:bendamustine");
    expect(screen(benda, { renalFunction: ["crcl-under-30"] })).toContain("bendamustine-renal:hold:bendamustine");
    expect(gates(screen(benda, {}, { creatinineClearanceMlMin: 30 }), "bendamustine-renal")).toEqual([]);
    for (const n of [20, 49]) expect(screen(thyroid, {}, { creatinineClearanceMlMin: n })).toContain("vandetanib-renal:warning:vandetanib");
    expect(gates(screen(thyroid, {}, { creatinineClearanceMlMin: 50 }), "vandetanib-renal")).toEqual([]);
    expect(screen(pacri, {}, { egfr: 29 })).toContain("pacritinib-renal:hold:pacritinib");
    expect(gates(screen(pacri, {}, { egfr: 30 }), "pacritinib-renal")).toEqual([]);
    // Vonjo's limit is an eGFR. A creatinine clearance is never converted into one.
    expect(gates(screen(pacri, {}, { creatinineClearanceMlMin: 20 }), "pacritinib-renal")).toEqual([]);
  });

  it("S10: treats encorafenib as a strong CYP3A4 inducer", () => {
    for (const partner of ["hormonal-contraceptive", "simvastatin", "apixaban", "venetoclax"]) expect(checkPairs(["encorafenib", partner]).length, partner).toBeGreaterThan(0);
    expect(checkPairs(["pacritinib", "encorafenib"])[0]).toMatchObject({ severity: "contraindicated" });
    expect(agents.find(a => a.id === "encorafenib")!.props).toMatchObject({ cyp3a4Inducer: "strong", cyp3a4Substrate: "sensitive" });
    expect(DDI_LITE.inducer.encorafenib).toBe("strong");
    // Cetuximab and the fluoropyrimidines are not CYP3A4 substrates. Irinotecan is.
    for (const id of ["mcrc-breakwater", "mcrc-beacon"]) {
      for (const row of gates(screen(id), "in-plan-cyp3a4-inducer")) expect(row, id).not.toMatch(/cetuximab|fluorouracil|capecitabine/);
    }
  });

  it.each(["trastuzumab", "trastuzumab-emtansine", "alectinib", "lorlatinib", "olaparib", "sotorasib", "trametinib", "selpercatinib",
    "enfortumab-vedotin", "mirvetuximab-soravtansine", "amivantamab", "pazopanib", "nab-paclitaxel"])("S11: holds %s for active ILD and warns on a history", drug => {
    const o = decisionModels.flatMap(m => m.options).find(x => optionDrugs(x).includes(drug))!;
    expect(gates(screen(o.id, {}, { interstitialLungDisease: "active" }), "ild-labelled")[0], o.id).toMatch(new RegExp(`:hold:.*${drug}`));
    expect(gates(screen(o.id, { priorIld: ["history-of-ild"] }), "ild-labelled")[0], o.id).toMatch(new RegExp(`:warning:.*${drug}`));
  });

  it("S12: bars epirubicin within six weeks of a myocardial infarction", () => {
    const row = "epirubicin-recent-mi:contraindicated:epirubicin";
    expect(screen("sts-standard", {}, { daysSinceMyocardialInfarction: 14 }).some(r => r.startsWith("epirubicin-recent-mi:"))).toBe(true);
    const id = optionWith("epirubicin");
    expect(screen(id, {}, { daysSinceMyocardialInfarction: 41 })).toContain(row);
    expect(gates(screen(id, {}, { daysSinceMyocardialInfarction: 42 }), "epirubicin-recent-mi")).toEqual([]);
  });
});
