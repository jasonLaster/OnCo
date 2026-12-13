import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { evaluateDecision, optionSituations, type DecisionModel } from "@/lib/reasoning/decision";
import { EITHER_OR_STRATEGIES, interventionKey, strategyAlternatives } from "@/lib/reasoning/intervention";
import {
  CYP3A4_INDUCER_TARGETS, CYP3A4_INHIBITOR_TARGETS,
  ANTHRACYCLINES, BLEEDING_HIGH_RISK_LABELLED, CARDIAC_LVEF_LABELLED_DRUGS, CHECKPOINT_INHIBITORS, HER2_DIRECTED, ILD_HIGH_RISK_ADCS, ILD_LABELLED, NEUROTOXIC,
  REGIMEN_COMPONENTS, SAFETY_GATES, BTK_INHIBITORS, HEPATIC_DELIVERY_PROCEDURES, contraindicationAlertsFor, optionDrugs, optionProcedures, safetyRegimens, unreadFactsFor,
  ANTI_VEGF, FLUOROPYRIMIDINES, INDETERMINATE_ASSAY_VALUES, PLATINUMS, QT_PROLONGING, QT_START_LIMIT_MS, QT_START_THRESHOLD, SN38_DRUGS, qtcBarsStart,
  ANTI_CD20, ASSAY_NEGATIVE_VALUES, HBV_LABELLED, HORMONAL, PDL1_DIMENSIONS, SAFETY_DIMENSIONS,
} from "@/lib/reasoning/patient-safety";
import { evaluateEligibilityLite, INDETERMINATE_ASSAY_VALUES_LITE, unreadDimensionsLite, withoutIndeterminateLite } from "@/lib/reasoning/eligibility";
import {
  COMBINATION_IDS, FETAL_HARM_TEXT, LABEL_NO_FETAL_HARM_STATEMENT, NON_DRUG_IDS, PELVIC_RADIOTHERAPY_CANCERS, PELVIC_RADIOTHERAPY_IDS, PREGNANCY_CONTRAINDICATED,
  RADIOTHERAPY_WORDS, pregnancyLabelStatus, radiotherapyItems, radiotherapyPregnancyAlerts, ROUTE_LABELS,
} from "@/lib/reasoning/reproductive-safety";
import { DIMENSIONS, type Situation } from "@/lib/reasoning/situation";
import {
  DRUG_LISTS_LITE, RADIOTHERAPY_LITE, REGIMEN_COMPONENTS_LITE, SAFETY_GATES_LITE, SAFETY_TOGGLES, optionDrugsLite, proceduresLite, radiotherapyItemsLite, safetyAlertsLite,
  safetyRegimensLite, safetyTogglesFor, STANDARD_SAFETY_TOGGLES, type SafetyOptionLite,
  SCREEN_GATES_LITE, SCREEN_LISTS_LITE, qtcBarsStartLite, strategyAlternativesLite, ASSAY_LITE,
} from "./ReasoningWorkbenchSafety";

/**
 * The profile filter's safety toggles are a browser copy of the engine's drug gates (patient-safety.ts). A copy drifts,
 * so every piece is held to the original here, and the alerts are compared with `contraindicationAlertsFor` on every
 * decision model for every value of every standard toggle. The expanded gates below use all backbones together.
 */

const g = argumentGraph();
const parents = g.cancerParents;
const sorted = (xs: readonly string[]) => [...xs].sort();
const liteOptions = (m: (typeof decisionModels)[number]): SafetyOptionLite[] =>
  m.options.map((o) => ({
    id: o.id, intervention: o.intervention.map(interventionKey), branches: optionSituations(o) as unknown as Record<string, unknown>[],
    ...(o.coAdministered ? { coAdministered: o.coAdministered } : {}),
  }));
const GATES = new Set(SAFETY_GATES_LITE.map((x) => x.id));

describe("reasoning workbench: the safety toggles mirror the engine", () => {
  it("offers the schema's values for the standard and reproductive toggles", () => {
    for (const t of SAFETY_TOGGLES.filter(t => t.dimension !== "anticoagulation" && t.dimension !== "bleedingRisk")) {
      expect(t.values.map((v) => v.value), t.dimension).toEqual([...(DIMENSIONS as Record<string, readonly string[]>)[t.dimension]]);
    }
  });

  it("copies the drug lists, regimens and gates word for word", () => {
    expect(sorted(DRUG_LISTS_LITE.checkpoint)).toEqual(sorted(CHECKPOINT_INHIBITORS));
    expect(sorted(DRUG_LISTS_LITE.anthracyclines)).toEqual(sorted(ANTHRACYCLINES));
    expect(sorted(DRUG_LISTS_LITE.her2Directed)).toEqual(sorted(HER2_DIRECTED));
    expect(sorted(DRUG_LISTS_LITE.lvefLabelled)).toEqual(sorted(CARDIAC_LVEF_LABELLED_DRUGS));
    expect(sorted(DRUG_LISTS_LITE.neurotoxic)).toEqual(sorted(NEUROTOXIC));
    expect(sorted(DRUG_LISTS_LITE.ildAdcs)).toEqual(sorted(ILD_HIGH_RISK_ADCS));
    expect(sorted(DRUG_LISTS_LITE.ildLabelled)).toEqual(sorted(ILD_LABELLED));
    expect(REGIMEN_COMPONENTS_LITE).toEqual(REGIMEN_COMPONENTS);
    for (const lite of SAFETY_GATES_LITE) {
      const gate = SAFETY_GATES.find((x) => x.id === lite.id)!;
      expect(gate, lite.id).toBeTruthy();
      expect({ dimension: lite.dimension, when: lite.when, basis: lite.basis }).toEqual({ dimension: gate.dimension, when: gate.when, basis: gate.basis });
    }
    // Every drug gate the engine has on a toggle's dimension is mirrored.
    const toggled = new Set(STANDARD_SAFETY_TOGGLES.map((t) => t.dimension));
    expect(sorted(SAFETY_GATES.filter((x) => toggled.has(x.dimension)).map((x) => x.id))).toEqual(sorted([...GATES]));
  });

  it("reads an option's drugs as the engine does", () => {
    for (const m of decisionModels) for (const o of m.options) expect(sorted(optionDrugsLite(o.intervention.map(interventionKey))), o.id).toEqual(sorted(optionDrugs(o)));
    // The backbones the gates read with them (`coAdministered`), one regimen per backbone.
    for (const m of decisionModels) {
      for (const o of m.options) {
        expect(safetyRegimensLite({ intervention: o.intervention.map(interventionKey), coAdministered: o.coAdministered }).map(sorted), o.id).toEqual(safetyRegimens(o).map(sorted));
      }
    }
  });

  it("raises the alerts contraindicationAlertsFor raises, on every model, for every value of every standard toggle", () => {
    // In-plan interactions can fire alongside any standard toggle, even without a stated co-medication.
    const expectedGates = new Set([...GATES, "in-plan-cyp3a4-inducer", "in-plan-cyp3a4-inhibitor"]);
    let fired = 0;
    for (const m of decisionModels) {
      const options = liteOptions(m);
      for (const t of STANDARD_SAFETY_TOGGLES) for (const { value } of t.values) {
        const patient = { ...m.situation, [t.dimension]: [value] } as Situation;
        const server = contraindicationAlertsFor(g, m, patient).filter((a) => expectedGates.has(a.gate))
          .map((a) => ({ option: a.option, gate: a.gate, severity: a.severity, drugs: a.drugs, deferredToModel: a.deferredToModel }));
        const lite = safetyAlertsLite(options, m.situation as never, patient as never, parents)
          .map((a) => ({ option: a.option, gate: a.gate, severity: a.severity, drugs: a.drugs, deferredToModel: a.deferredToModel }));
        expect(lite, `${m.id} ${t.dimension}=${value}`).toEqual(server);
        fired += lite.length;
      }
    }
    expect(fired).toBeGreaterThan(20);
  });

  it("offers a toggle only where an option gives a drug its gates act on, and the notice names exactly the engine's unread facts", () => {
    let shown = 0;
    for (const m of decisionModels) {
      const options = liteOptions(m);
      const toggles = safetyTogglesFor(options, m.situation as never, parents);
      shown += toggles.length;
      for (const t of STANDARD_SAFETY_TOGGLES) {
        const acting = SAFETY_GATES.filter((x) => x.dimension === t.dimension);
        // The HEPZATO KIT gate reads the option's procedure beside its drugs (Wave 22D).
        const gives = m.options.some((o) => safetyRegimens(o).some((drugs) => acting.some((x) => x.match(drugs, { cancer: m.situation.cancer, procedures: optionProcedures(o) }))));
        const patient = { ...m.situation, [t.dimension]: [t.values[t.values.length - 1].value] } as Situation;
        const unread = unreadFactsFor(m, patient, parents).map((f) => f.dimension as string);
        expect(unreadDimensionsLite(options.map((o) => o.branches as never), m.situation as never, patient as never, parents), `${m.id} ${t.dimension}`).toEqual(unread);
        expect(toggles.some((x) => x.dimension === t.dimension), `${m.id} ${t.dimension}`).toBe(gives && unread.includes(t.dimension));
      }
    }
    expect(shown).toBeGreaterThan(10);
  });

  it("offers the ejection fraction where trametinib, ripretinib or ponatinib is given, and warns on a reduced one as the engine does (Wave 17B1/19B)", () => {
    const withDrug = decisionModels.filter((m) => m.options.some((o) => optionDrugs(o).some((d) => CARDIAC_LVEF_LABELLED_DRUGS.includes(d))));
    expect(withDrug.length).toBeGreaterThan(1);
    for (const m of withDrug) {
      expect(safetyTogglesFor(liteOptions(m), m.situation as never, parents).map((t) => t.dimension), m.id).toContain("cardiacFunction");
      const patient = { ...m.situation, cardiacFunction: ["lvef-reduced"] } as Situation;
      const lite = safetyAlertsLite(liteOptions(m), m.situation as never, patient as never, parents).filter((a) => a.gate === "cardiac-lvef-labelled");
      expect(lite.length, m.id).toBeGreaterThan(0);
      for (const a of lite) expect(a.severity, `${m.id} ${a.option}`).toBe("warning");
    }
  });
});

describe("workbench safety across all declared backbones", () => {
  const wave18 = ["dasatinib", "nilotinib", "bosutinib", "asciminib", "toripalimab", "tislelizumab"];
  const bleeding = ["ibrutinib", "acalabrutinib", "zanubrutinib", "pirtobrutinib", "pacritinib"];
  const situation = { cancer: "cll" };
  const option = (intervention: string[], coAdministered?: string[][]): SafetyOptionLite =>
    ({ id: "test", intervention, coAdministered, branches: [situation] });
  const alerts = (o: SafetyOptionLite, facts: Record<string, string[]>) =>
    safetyAlertsLite([o], situation, { ...situation, ...facts }, parents)
      .map(({ dimension, gate, severity, drugs }) => ({ dimension, gate, severity, drugs }));

  it("distinguishes the two renal warnings, the bleomycin lung warning and the shared pregnancy hold", () => {
    const drugs = ["bleomycin", "ifosfamide"];
    expect(alerts(option(drugs), { renalFunction: ["crcl-under-30"], priorIld: ["history-of-ild"], pregnancyStatus: ["pregnant"] })).toEqual([
      { dimension: "renalFunction", gate: "bleomycin-renal", severity: "warning", drugs: ["bleomycin"] },
      { dimension: "renalFunction", gate: "ifosfamide-renal", severity: "warning", drugs: ["ifosfamide"] },
      { dimension: "priorIld", gate: "ild-labelled", severity: "warning", drugs: ["bleomycin"] },
      { dimension: "pregnancyStatus", gate: "pregnancy-fetal-harm", severity: "hold", drugs },
    ]);
  });

  it("mirrors the exact label lists including the six CML and NPC additions", () => {
    expect(sorted(DRUG_LISTS_LITE.pregnancyContraindicated)).toEqual(sorted(PREGNANCY_CONTRAINDICATED));
    expect(sorted(DRUG_LISTS_LITE.fetalHarm)).toEqual(sorted([...new Set([...Object.keys(FETAL_HARM_TEXT), ...wave18])]));
    expect(sorted(DRUG_LISTS_LITE.noFetalHarmStatement)).toEqual(sorted(Object.keys(LABEL_NO_FETAL_HARM_STATEMENT)));
    expect(alerts(option(wave18), { pregnancyStatus: ["pregnant"] })).toEqual([
      { dimension: "pregnancyStatus", gate: "pregnancy-fetal-harm", severity: "hold", drugs: wave18 },
      { dimension: "cyp3a4Comedication", gate: "in-plan-cyp3a4-inhibitor", severity: "warning", drugs: ["dasatinib", "nilotinib", "bosutinib", "asciminib"] },
    ]);
  });

  it("checks each expanded drug exactly once on every drug option, including route overrides", () => {
    const severity = { contraindicated: "contraindicated", "fetal-harm": "hold", "label-no-statement": "warning", unchecked: "hold" };
    for (const m of decisionModels) {
      const options = liteOptions(m);
      for (const o of m.options) {
        const drugs = [...new Set(safetyRegimens(o).flat())].filter(d => !COMBINATION_IDS.includes(d) && !NON_DRUG_IDS.includes(d));
        if (!drugs.length) continue;
        const patient = { ...optionSituations(o)[0], pregnancyStatus: ["pregnant"], cyp2d6Comedication: ["strong-inhibitor"] };
        const expected = drugs.map(d => {
          const label = ROUTE_LABELS[o.id]?.[d] ?? d;
          const status = wave18.includes(label) ? "fetal-harm" : pregnancyLabelStatus(label);
          return [status === "unchecked" ? "pregnancy-label-unchecked" : "pregnancy-" + status, severity[status], d].join("/");
        });
        if (drugs.includes("tamoxifen")) expected.push("cyp2d6-tamoxifen/warning/tamoxifen");
        // Radiotherapy given with the drugs is read by its own gate, as the engine reads it (Wave 21C).
        for (const a of radiotherapyPregnancyAlerts(radiotherapyItems(o.intervention.map(interventionKey)), patient as Situation, m.situation.cancer)) {
          expected.push(...a.drugs.map(f => [a.gate, a.severity, f].join("/")));
        }
        const actual = safetyAlertsLite(options, m.situation as never, patient as never, parents)
          .filter(a => a.option === o.id && ["pregnancyStatus", "cyp2d6Comedication"].includes(a.dimension))
          .flatMap(a => a.drugs.map(d => [a.gate, a.severity, d].join("/")));
        expect(sorted(actual), o.id).toEqual(sorted(expected));
      }
    }
  });

  it("keeps all four pregnancy outcomes separate and preserves holds for backbone drugs", () => {
    const mixed = option(["letrozole", "pacritinib"], [["capox"], ["oxaliplatin", "unread-drug"]]);
    const dimension = "pregnancyStatus";
    expect(alerts(mixed, { pregnancyStatus: ["not-pregnant", "pregnant"] })).toEqual([
      { dimension, gate: "pregnancy-contraindicated", severity: "contraindicated", drugs: ["letrozole"] },
      { dimension, gate: "pregnancy-fetal-harm", severity: "hold", drugs: ["capecitabine", "oxaliplatin"] },
      { dimension, gate: "pregnancy-label-no-statement", severity: "warning", drugs: ["pacritinib"] },
      { dimension, gate: "pregnancy-label-unchecked", severity: "hold", drugs: ["unread-drug"] },
    ]);
    const systemic = option(["fluorouracil"]);
    expect(alerts({ ...systemic, id: "bcc-fluorouracil" }, { pregnancyStatus: ["pregnant"] })).toEqual([
      { dimension, gate: "pregnancy-contraindicated", severity: "contraindicated", drugs: ["fluorouracil"] },
    ]);
    expect(alerts(systemic, { pregnancyStatus: ["pregnant"] })).toEqual([
      { dimension, gate: "pregnancy-fetal-harm", severity: "hold", drugs: ["fluorouracil"] },
    ]);
    expect(alerts(mixed, { pregnancyStatus: ["not-pregnant"] })).toEqual([]);
  });

  it("warns for both inhibitor strengths with tamoxifen and both bleeding risks on exactly five drugs", () => {
    const o = option(["ibrutinib"], [["tamoxifen", ...bleeding], ["venetoclax"]]);
    for (const inhibitor of ["moderate-inhibitor", "strong-inhibitor"]) {
      expect(alerts(o, { cyp2d6Comedication: ["none", inhibitor] })).toEqual([
        { dimension: "cyp2d6Comedication", gate: "cyp2d6-tamoxifen", severity: "warning", drugs: ["tamoxifen"] },
      ]);
    }
    const risks = { anticoagulation: ["therapeutic"], bleedingRisk: ["high"] };
    expect(DRUG_LISTS_LITE.bleeding).toEqual(bleeding);
    expect(alerts(o, risks)).toEqual([
      { dimension: "anticoagulation", gate: "bleeding-anticoagulation", severity: "warning", drugs: bleeding },
      { dimension: "bleedingRisk", gate: "bleeding-high-risk", severity: "warning", drugs: bleeding },
      { dimension: "anticoagulation", gate: "warfarin-inr", severity: "warning", drugs: ["tamoxifen", "venetoclax"] },
    ]);
    expect(alerts(o, { cyp2d6Comedication: ["weak-inhibitor"], anticoagulation: ["none"], bleedingRisk: ["low"] })).toEqual([]);
    expect(alerts(option(["venetoclax"]), { ...risks, cyp2d6Comedication: ["strong-inhibitor"] })).toEqual([
      { dimension: "anticoagulation", gate: "warfarin-inr", severity: "warning", drugs: ["venetoclax"] },
    ]);
    expect(alerts({ ...o, branches: [{ cancer: "melanoma" }] }, risks)).toEqual([]);
    expect(safetyTogglesFor([o], situation, parents).map(t => t.dimension)).toEqual([
      "pregnancyStatus", "cyp2d6Comedication", "anticoagulation", "bleedingRisk",
    ]);
    expect(safetyTogglesFor([option(["venetoclax"])], situation, parents).map(t => t.dimension)).toEqual(["pregnancyStatus"]);
  });
});

describe("workbench safety: the Wave 21C gates mirror the engine", () => {
  it("copies the device, bleeding and radiotherapy lists", () => {
    expect(sorted(DRUG_LISTS_LITE.nonDrug)).toEqual(sorted(NON_DRUG_IDS));
    expect(sorted(DRUG_LISTS_LITE.bleedingHighRisk)).toEqual(sorted(BLEEDING_HIGH_RISK_LABELLED));
    expect(RADIOTHERAPY_LITE).toEqual({ words: [...RADIOTHERAPY_WORDS], pelvicIds: [...PELVIC_RADIOTHERAPY_IDS], pelvicCancers: [...PELVIC_RADIOTHERAPY_CANCERS] });
    for (const m of decisionModels) for (const o of m.options) {
      const keys = o.intervention.map(interventionKey);
      expect(radiotherapyItemsLite(keys), o.id).toEqual(radiotherapyItems(keys));
    }
  });

  it("raises the engine's radiotherapy alert for a pregnant patient on every option that gives radiotherapy, drugs or none", () => {
    let seen = 0;
    for (const m of decisionModels) {
      const options = liteOptions(m);
      for (const o of m.options) {
        if (!radiotherapyItems(o.intervention.map(interventionKey)).length) continue;
        const patient = { ...optionSituations(o)[0], pregnancyStatus: ["pregnant"] } as Situation;
        const pick = (a: { option: string; gate: string; severity: string; drugs: string[]; deferredToModel: boolean }) =>
          ({ option: a.option, gate: a.gate, severity: a.severity, drugs: a.drugs, deferredToModel: a.deferredToModel });
        const server = contraindicationAlertsFor(g, m, patient).filter((a) => a.option === o.id && a.gate === "pregnancy-radiotherapy").map(pick);
        const lite = safetyAlertsLite(options, m.situation as never, patient as never, parents).filter((a) => a.option === o.id && a.gate === "pregnancy-radiotherapy").map(pick);
        expect(lite, `${m.id} ${o.id}`).toEqual(server);
        seen += server.length;
      }
      if (m.options.some((o) => radiotherapyItems(o.intervention.map(interventionKey)).length)) {
        expect(safetyTogglesFor(options, m.situation as never, parents).map((t) => t.dimension), m.id).toContain("pregnancyStatus");
      }
    }
    expect(seen).toBeGreaterThan(5);
    const anal = decisionModels.find((m) => m.options.some((o) => o.id === "anal-scc-rt-alone"))!;
    const rtAlone = anal.options.find((o) => o.id === "anal-scc-rt-alone")!;
    const lite = safetyAlertsLite(liteOptions(anal), anal.situation as never, { ...optionSituations(rtAlone)[0], pregnancyStatus: ["pregnant"] } as never, parents)
      .filter((a) => a.option === "anal-scc-rt-alone");
    expect(lite.map((a) => [a.gate, a.severity, a.drugs])).toEqual([["pregnancy-radiotherapy", "contraindicated", ["definitive-radiotherapy"]]]);
  });

  it("does not read Optune as an unread drug", () => {
    const situation = { cancer: "pancreatic-cancer" };
    const o: SafetyOptionLite = { id: "test", intervention: ["optune", "gemcitabine"], branches: [situation] };
    const found = safetyAlertsLite([o], situation, { ...situation, pregnancyStatus: ["pregnant"] }, parents).flatMap((a) => a.drugs);
    expect(found).toEqual(["gemcitabine"]);
  });
});

describe("workbench safety: the Wave 22D gates mirror the engine", () => {
  const uveal = decisionModels.find((m) => m.id === "uveal-melanoma-decision")!;
  const perfusion = uveal.options.filter((o) => optionProcedures(o).some((p) => HEPATIC_DELIVERY_PROCEDURES.includes(p))).map((o) => o.id).sort();
  const pick = (a: { option: string; gate: string; severity: string; drugs: string[]; deferredToModel: boolean }) =>
    ({ option: a.option, gate: a.gate, severity: a.severity, drugs: sorted(a.drugs), deferredToModel: a.deferredToModel });

  it("copies the BTK and hepatic delivery lists, and reads procedures as the engine does", () => {
    expect(sorted(DRUG_LISTS_LITE.btk)).toEqual(sorted(BTK_INHIBITORS));
    expect(sorted(DRUG_LISTS_LITE.hepaticDeliveryProcedures)).toEqual(sorted(HEPATIC_DELIVERY_PROCEDURES));
    for (const m of decisionModels) for (const o of m.options) expect(proceduresLite(o.intervention.map(interventionKey)), o.id).toEqual(optionProcedures(o));
    // Three percutaneous perfusion options; isolated hepatic perfusion is an operation without the kit.
    expect(perfusion).toEqual(["um-perfusion-after-treatment", "um-perfusion-alone", "um-perfusion-ipilimumab-nivolumab"]);
    expect(optionDrugs(uveal.options.find((o) => o.id === "um-isolated-perfusion")!)).toContain("melphalan");
  });

  it("holds percutaneous hepatic perfusion on a reduced ejection fraction, therapeutic anticoagulation or a high bleeding risk, as the engine does", () => {
    const cases = [["cardiacFunction", "lvef-reduced", "hepatic-perfusion-cardiac"], ["anticoagulation", "therapeutic", "hepatic-perfusion-anticoagulation"], ["bleedingRisk", "high", "hepatic-perfusion-bleeding"]] as const;
    for (const [dimension, value, gate] of cases) {
      const patient = { ...uveal.situation, [dimension]: [value] } as Situation;
      const server = contraindicationAlertsFor(g, uveal, patient).filter((a) => a.gate === gate).map(pick);
      const lite = safetyAlertsLite(liteOptions(uveal), uveal.situation as never, patient as never, parents).filter((a) => a.gate === gate).map(pick);
      expect(server.map((a) => a.option).sort(), gate).toEqual(perfusion);
      for (const a of server) expect(a, gate).toMatchObject({ severity: "hold", drugs: ["melphalan"], deferredToModel: false });
      expect(lite, gate).toEqual(server);
    }
    expect(safetyTogglesFor(liteOptions(uveal), uveal.situation as never, parents).map((t) => t.dimension))
      .toEqual(expect.arrayContaining(["cardiacFunction", "anticoagulation", "bleedingRisk"]));
  });

  it("raises the new anticoagulation and bleeding gates exactly where the engine does, on every model", () => {
    const gates = new Set(["bleeding-anticoagulation-prophylactic", "hepatic-perfusion-anticoagulation", "hepatic-perfusion-bleeding"]);
    let fired = 0;
    for (const m of decisionModels) {
      const options = liteOptions(m);
      for (const facts of [{ anticoagulation: ["prophylactic"] }, { anticoagulation: ["therapeutic"] }, { bleedingRisk: ["high"] }]) {
        const patient = { ...m.situation, ...facts } as Situation;
        const server = contraindicationAlertsFor(g, m, patient).filter((a) => gates.has(a.gate)).map(pick);
        const lite = safetyAlertsLite(options, m.situation as never, patient as never, parents).filter((a) => gates.has(a.gate)).map(pick);
        expect(lite, `${m.id} ${JSON.stringify(facts)}`).toEqual(server);
        fired += lite.length;
      }
    }
    expect(fired).toBeGreaterThan(5);
  });

  it("warns on a prophylactic dose with a BTK inhibitor, and leaves a treatment dose and pacritinib to the other gate", () => {
    const situation = { cancer: "cll" };
    const o: SafetyOptionLite = { id: "test", intervention: ["ibrutinib", "pacritinib"], branches: [situation] };
    const at = (anticoagulation: string[]) => safetyAlertsLite([o], situation, { ...situation, anticoagulation }, parents).map((a) => [a.gate, a.severity, a.drugs]);
    expect(at(["prophylactic"])).toEqual([["bleeding-anticoagulation-prophylactic", "warning", ["ibrutinib"]]]);
    expect(at(["therapeutic"])).toEqual([["bleeding-anticoagulation", "warning", ["ibrutinib", "pacritinib"]]]);
    expect(at(["prophylactic", "therapeutic"])).toEqual([["bleeding-anticoagulation", "warning", ["ibrutinib", "pacritinib"]]]);
    expect(at(["none"])).toEqual([]);
    expect(SAFETY_TOGGLES.find((t) => t.dimension === "anticoagulation")!.values.map((v) => v.value)).toEqual(["prophylactic", "therapeutic"]);
  });

  it("holds iodine-125 plaque brachytherapy for a pregnant patient, in the browser as on the server, however it is written", () => {
    const plaque = uveal.options.find((o) => o.id === "um-plaque-brachytherapy")!;
    const patient = { ...optionSituations(plaque)[0], pregnancyStatus: ["pregnant"] } as Situation;
    const server = contraindicationAlertsFor(g, uveal, patient).filter((a) => a.option === plaque.id && a.gate === "pregnancy-radiotherapy").map(pick);
    const lite = safetyAlertsLite(liteOptions(uveal), uveal.situation as never, patient as never, parents).filter((a) => a.option === plaque.id).map(pick);
    expect(server).toEqual([{ option: plaque.id, gate: "pregnancy-radiotherapy", severity: "hold", drugs: ["iodine-125-plaque-brachytherapy"], deferredToModel: false }]);
    expect(lite).toEqual(server);
    for (const keys of [["radiotherapy:iodine-125-plaque-brachytherapy"], ["procedure:plaque-brachytherapy"], ["strategy:ocular-plaque-brachytherapy"]]) {
      expect(radiotherapyItemsLite(keys), keys[0]).toEqual(radiotherapyItems(keys));
      expect(radiotherapyItems(keys).length, keys[0]).toBe(1);
    }
    expect(radiotherapyItems(["procedure:enucleation", "procedure:percutaneous-hepatic-perfusion"])).toEqual([]);
  });

  it("holds tebentafusp in pregnancy on its own label's fetal-harm sentence", () => {
    const situation = { cancer: "uveal-melanoma" };
    const o: SafetyOptionLite = { id: "test", intervention: ["tebentafusp"], branches: [situation] };
    expect(safetyAlertsLite([o], situation, { ...situation, pregnancyStatus: ["pregnant"] }, parents).map((a) => [a.gate, a.severity, a.drugs]))
      .toEqual([["pregnancy-fetal-harm", "hold", ["tebentafusp"]]]);
  });
});

describe("safety facts supplied outside the profile toggles", () => {
  it("matches every stated CYP3A4 target in each direction, including guidance-only drugs", () => {
    const situation = { cancer: "cll" };
    const ids = [...new Set([...CYP3A4_INDUCER_TARGETS, ...CYP3A4_INHIBITOR_TARGETS, "cisplatin"])];
    const model: DecisionModel = {
      id: "interactions", title: "Interaction review", situation,
      options: ids.map(id => ({
        id, label: id, intervention: [id], appliesTo: situation, argumentsFor: [], argumentsAgainst: [],
        uncertainties: [], requiresPrior: [], conflictsWith: [],
      })),
    };
    const options = liteOptions(model);
    for (const value of ["strong-inducer", "strong-inhibitor"] as const) {
      const patient: Situation = { ...situation, cyp3a4Comedication: [value] };
      const full = contraindicationAlertsFor(g, model, patient);
      const lite = safetyAlertsLite(options, situation, patient, parents);
      expect(lite).toEqual(full.map(({ option, gate, drugs, dimension, severity, deferredToModel, basis, values }) =>
        ({ option, gate, drugs, dimension, severity, deferredToModel, basis, trigger: { values } })));
      const targets = value === "strong-inducer" ? CYP3A4_INDUCER_TARGETS : CYP3A4_INHIBITOR_TARGETS;
      expect(sorted(lite.map(a => a.option))).toEqual(sorted(targets));
      expect(lite.find(a => a.option === "pacritinib")?.severity).toBe("contraindicated");
      expect(lite.find(a => a.option === "lorlatinib")?.severity).toBe(value === "strong-inducer" ? "contraindicated" : "warning");
      expect(lite.find(a => a.option === "venetoclax")?.severity).toBe(value === "strong-inhibitor" ? "hold" : "warning");
      expect(safetyAlertsLite(options, situation, { ...situation, cyp3a4Comedication: ["none", value] }, parents)).toEqual([]);
    }
  });

  it("warns for AML subtypes and optional backbones without conflating them with CLL or a fixed regimen", () => {
    const patient = { cancer: "aml-child", cyp3a4Comedication: ["strong-inhibitor"] };
    const branches = [{ cancer: "aml" }];
    const alerts = safetyAlertsLite([
      { id: "fixed", intervention: ["venetoclax"], branches },
      { id: "optional", intervention: ["cisplatin"], coAdministered: [["pacritinib"], ["gemcitabine"]], branches },
    ], branches[0], patient, new Map([["aml-child", "aml"]]));
    expect(alerts).toMatchObject([
      { option: "fixed", gate: "drug-interaction-cyp3a4", drugs: ["venetoclax"], severity: "warning" },
      { option: "optional", gate: "drug-interaction-cyp3a4", drugs: ["pacritinib"], severity: "warning" },
    ]);
  });

  it("preserves measured cisplatin exclusions and never reopens an unrelated situation", () => {
    const m = decisionModels.find(m => m.id === "urothelial-treatment-decision")!;
    const id = "uro-nivolumab-gc";
    const patient: Situation = { cancer: "urothelial", phase: ["metastatic-first-line"], platinumFitness: ["cisplatin"] };
    for (const n of [52, 59.9, 60]) {
      const atoms = { creatinineClearanceMlMin: n };
      for (const p of [patient, { ...patient, platinumFitness: ["carboplatin-only"] } as Situation]) {
        const full = contraindicationAlertsFor(g, m, p, undefined, { atoms });
        const lite = safetyAlertsLite(liteOptions(m), m.situation, p, parents, atoms);
        const expected = n < 60 && p === patient ? [{ gate: "cisplatin-renal", severity: "contraindicated", drugs: ["cisplatin"] }] : [];
        for (const rows of [full, lite]) expect(rows.filter(a => a.option === id)).toMatchObject(expected);
      }
    }
  });

  it("defers PS 2 to the glioblastoma model and screens only systemic drugs once at the highest severity", () => {
    const m = decisionModels.find(m => m.id === "glioblastoma-1l-decision")!;
    const alerts = safetyAlertsLite(liteOptions(m), m.situation, { cancer: "glioblastoma", performanceStatus: ["2"] }, parents);
    expect(alerts.filter(a => a.option === "tmz-alone")).toMatchObject([
      { gate: "performance-status-2", severity: "warning", drugs: ["temozolomide"], deferredToModel: true },
    ]);
    expect(alerts.some(a => a.option === "short")).toBe(false);
    const s = { cancer: "pancreatic" };
    const severe = safetyAlertsLite([
      { id: "ff", intervention: ["folfirinox"], branches: [s] },
      { id: "bcc-fluorouracil", intervention: ["fluorouracil"], branches: [s] },
    ], s, { ...s, hepaticFunction: ["severely-impaired"], performanceStatus: ["3-4"] }, parents);
    const drugs = ["fluorouracil", "irinotecan", "oxaliplatin"];
    expect(severe).toMatchObject([
      { option: "ff", gate: "hepatic-function", severity: "hold", drugs },
      { option: "ff", gate: "performance-status-3-4", severity: "hold", drugs },
    ]);
  });
});

describe("workbench safety: the Wave 26A screens mirror the engine", () => {
  const screenIds = new Set<string>([...SCREEN_GATES_LITE.map((x) => x.id), "platinum-free-interval"]);
  const pick = (a: { option: string; gate: string; severity: string; dimension: string; drugs: string[]; deferredToModel: boolean; basis: string }) =>
    ({ option: a.option, gate: a.gate, severity: a.severity, dimension: a.dimension, drugs: sorted(a.drugs), deferredToModel: a.deferredToModel, basis: a.basis });
  const order = (xs: ReturnType<typeof pick>[]) => [...xs].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));

  it("copies the drug lists, the QTc limits, the either-or strategies and the gates word for word", () => {
    expect(sorted(SCREEN_LISTS_LITE.fluoropyrimidines)).toEqual(sorted(FLUOROPYRIMIDINES));
    expect(sorted(SCREEN_LISTS_LITE.sn38)).toEqual(sorted(SN38_DRUGS));
    expect(sorted(SCREEN_LISTS_LITE.antiVegf)).toEqual(sorted(ANTI_VEGF));
    expect(sorted(SCREEN_LISTS_LITE.platinums)).toEqual(sorted(PLATINUMS));
    expect(sorted(SCREEN_LISTS_LITE.qtProlonging)).toEqual(sorted(QT_PROLONGING));
    expect(SCREEN_LISTS_LITE.qtStartLimitMs).toEqual(QT_START_LIMIT_MS);
    expect(sorted(Object.keys(SCREEN_LISTS_LITE.qtStartLimitMs))).toEqual(sorted(QT_START_THRESHOLD));
    for (const drug of [...QT_START_THRESHOLD, "nilotinib"]) {
      for (let ms = 440; ms <= 500; ms++) expect(qtcBarsStartLite(drug, ms), `${drug} ${ms}`).toBe(qtcBarsStart(drug, ms));
    }
    expect(sorted(SCREEN_LISTS_LITE.eitherOrStrategies)).toEqual(sorted(EITHER_OR_STRATEGIES));
    for (const m of decisionModels) for (const o of m.options) {
      expect(strategyAlternativesLite(o.intervention.map(interventionKey)), o.id).toEqual(strategyAlternatives(o.intervention));
    }
    // Every engine gate of these ids, in the engine's order, with its dimension, values and basis.
    const ids = new Set<string>(SCREEN_GATES_LITE.map((x) => x.id));
    const shape = (x: { id: string; dimension: string; when: readonly string[]; basis: string }) => ({ id: x.id, dimension: x.dimension, when: [...x.when], basis: x.basis });
    expect(SCREEN_GATES_LITE.map(shape)).toEqual(SAFETY_GATES.filter((x) => ids.has(x.id)).map(shape));
  });

  it("raises the engine's screen alerts on every model, for every fact and measurement they read", () => {
    const facts: Record<string, string[]>[] = [
      { dpydStatus: ["poor-metaboliser"] }, { dpydStatus: ["intermediate-metaboliser"] }, { dpydStatus: ["intermediate-metaboliser", "poor-metaboliser"] },
      { ugt1a1Genotype: ["homozygous-28"] }, { baselineQtc: ["qtc-over-480"] }, { hepaticFunction: ["severely-impaired"] },
      { varicesBleedingRisk: ["unscreened"] }, { varicesBleedingRisk: ["untreated-high-risk-or-recent-bleed"] },
      { cnsMetastasisStatus: ["leptomeningeal"] }, { cnsMetastasisStatus: ["active-untreated"] },
    ];
    const measured: Record<string, number | string>[] = [{ qtcMs: 455 }, { qtcMs: 485 }, { qtcMs: 47 }, { qtcMs: "485" }, { platinumFreeMonths: 5 }, { platinumFreeMonths: 6 }];
    const fired = new Map<string, number>();
    for (const m of decisionModels) {
      const options = liteOptions(m);
      const runs: [Situation, Record<string, number | string> | undefined][] = [
        ...facts.map((f) => [{ ...m.situation, ...f } as Situation, undefined] as [Situation, undefined]),
        ...measured.map((atoms) => [m.situation as Situation, atoms] as [Situation, Record<string, number | string>]),
        [{ ...m.situation, baselineQtc: ["qtc-over-480"] } as Situation, { qtcMs: 485 }],
      ];
      for (const [patient, atoms] of runs) {
        const server = contraindicationAlertsFor(g, m, patient, undefined, atoms ? { atoms } : {}).filter((a) => screenIds.has(a.gate)).map(pick);
        const lite = safetyAlertsLite(options, m.situation as never, patient as never, parents, atoms).filter((a) => screenIds.has(a.gate)).map(pick);
        expect(order(lite), `${m.id} ${JSON.stringify(patient)} ${JSON.stringify(atoms)}`).toEqual(order(server));
        for (const a of lite) fired.set(a.gate, (fired.get(a.gate) ?? 0) + 1);
      }
    }
    // The gates the corpus can trip from these facts; the HEPZATO KIT's brain gate and the anti-VEGF varices hold may meet
    // only options written on their dimension, which neither surface screens.
    for (const gate of ["dpyd-deficiency", "ugt1a1-homozygous", "qt-prolongation", "hepatic-perfusion-liver", "hepatic-perfusion-varices", "platinum-free-interval"]) {
      expect(fired.get(gate) ?? 0, gate).toBeGreaterThan(0);
    }
  });

  it("reads fluorouracil cream on its own label and the infusion on the systemic one", () => {
    const situation = { cancer: "basal-cell-carcinoma" };
    const options: SafetyOptionLite[] = [
      { id: "bcc-fluorouracil", intervention: ["fluorouracil"], branches: [situation] },
      { id: "systemic", intervention: ["fluorouracil", "irinotecan"], branches: [situation] },
    ];
    const at = (facts: Record<string, string[]>) => safetyAlertsLite(options, situation, { ...situation, ...facts }, parents)
      .map((a) => [a.option, a.gate, a.severity, a.drugs.join("+")]);
    expect(at({ dpydStatus: ["poor-metaboliser"] })).toEqual([
      ["bcc-fluorouracil", "dpyd-deficiency", "contraindicated", "fluorouracil"], ["systemic", "dpyd-deficiency", "contraindicated", "fluorouracil"],
    ]);
    expect(at({ dpydStatus: ["intermediate-metaboliser"] })).toEqual([
      ["bcc-fluorouracil", "dpyd-deficiency", "warning", "fluorouracil"], ["systemic", "dpyd-deficiency", "warning", "fluorouracil"],
    ]);
    expect(at({ ugt1a1Genotype: ["homozygous-28"] })).toEqual([["systemic", "ugt1a1-homozygous", "warning", "irinotecan"]]);
  });

  it("withdraws an indeterminate assay in the browser as the engine does, unless the option's own trial enrolled it", () => {
    expect(INDETERMINATE_ASSAY_VALUES).toBe(INDETERMINATE_ASSAY_VALUES_LITE);
    const gbm = decisionModels.find((m) => m.id === "glioblastoma-1l-decision")!;
    for (const mgmt of [["indeterminate"], ["methylated"], ["unmethylated"]]) {
      const patient = { cancer: "glioblastoma", gbmSetting: ["initial"], gbmAgeGroup: ["65-or-older"], treatmentFitness: ["less-fit"], mgmtMethylation: mgmt } as unknown as Situation;
      const server = evaluateDecision(g, gbm, patient);
      for (const o of gbm.options) {
        const branches = optionSituations(o) as never;
        const lite = evaluateEligibilityLite(branches, withoutIndeterminateLite(patient as never, branches), parents);
        const full = server.find((r) => r.id === o.id)!;
        if (full.criteria.length) continue;
        expect(lite, `${o.id} ${mgmt}`).toEqual({ eligibility: full.eligibility, missingDimensions: full.missingDimensions });
      }
    }
    const pending = safetyAlertsLite(liteOptions(gbm), gbm.situation, { cancer: "glioblastoma", mgmtMethylation: ["indeterminate"], performanceStatus: ["2"] }, parents);
    expect(pending.filter((a) => a.option === "tmz-alone")).toMatchObject([{ gate: "performance-status-2", severity: "warning", drugs: ["temozolomide"], deferredToModel: true }]);
  });
});

/**
 * The clinical-safety sweep (December 2026): every decision model, every value of every dimension a safety gate reads,
 * and the measured atoms the board reads, on the engine and in the browser. An alert is its option, gate, severity,
 * dimension, drugs and deferral. The sweep prints its counts (`PARITY-SWEEP`) and fails on any alert one surface raises
 * and the other does not.
 */
describe("clinical-safety sweep: the browser raises every alert the board raises", () => {
  const SWEEP_MS = Number(process.env.SLOW_TEST_MS ?? 600_000);
  const values = DIMENSIONS as unknown as Record<string, readonly string[]>;
  const sig = (a: { option: string; gate: string; severity: string; dimension: string; drugs: readonly string[]; deferredToModel: boolean }) =>
    [a.option, a.gate, a.severity, a.dimension, sorted(a.drugs).join("+"), a.deferredToModel ? "deferred" : "direct"].join("/");
  /** The multiset difference of two signature lists: what `a` has that `b` lacks, as often as it lacks it. */
  const minus = (a: readonly string[], b: readonly string[]) => {
    const left = [...b];
    return a.filter((x) => {
      const i = left.indexOf(x);
      if (i < 0) return true;
      left.splice(i, 1);
      return false;
    });
  };
  const atomCases: Record<string, number | string>[] = [
    { charcotMarieTooth: "demyelinating" }, { urinaryOutflowObstruction: "present" },
    { daysSinceMajorSurgery: 10 }, { woundHealing: "unhealed" }, { recentHemoptysisMl: 2.5 }, { recentHaemoptysisMl: 5 },
    { thirdSpaceFluid: "significant-ascites" }, { priorBleomycinUnits: 420 }, { activeIbuprofen: "active" }, { activeProbenecid: "active" },
    { priorCheckpointMyocarditisGrade: 2 }, { priorCheckpointPneumonitisGrade: 3 }, { checkpointRechallengeHold: "hold" },
    { priorPaclitaxelHypersensitivityGrade: 4 }, { priorPlatinumHypersensitivityGrade: 4 }, { priorBevacizumabGiPerforation: 1 },
    { anc: 800 }, { anc: 1200 }, { anc: 1500 }, { creatinineClearanceMlMin: 25 }, { creatinineClearanceMlMin: 45 }, { creatinineClearanceMlMin: 75 },
    { priorDoxorubicinMgM2: 450 }, { priorEpirubicinMgM2: 900 }, { priorLiposomalDoxorubicinMgM2: 450 }, { priorCisplatinMgM2: 300 },
    { qtcMs: 449 }, { qtcMs: 450 }, { qtcMs: 485 }, { platinumFreeMonths: 5 },
    { ugt1a1Genotype: "*6/*6" }, { ugt1a1Genotype: "*6/*28" }, { ugt1a1Genotype: "*28/*28" }, { ugt1a1Genotype: "*1/*1" },
    { tpmtStatus: "poor-metaboliser" }, { nudt15Status: "poor-metaboliser" }, { cyp3a4ComedicationConflict: "hold" },
    { bilirubinMgDl: 6 }, { bilirubinUmolL: 86 }, { bilirubinTimesUln: 2 }, { childPugh: "B" }, { childPugh: "C" },
    { astTimesUln: 2, alkalinePhosphataseTimesUln: 3 }, { neuropathyGrade: 2 }, { priorMediastinalRadiotherapyGy: 20 }, { pgpComedication: "strong-inducer" }, { pgpComedication: "strong-inhibitor" },
    { lvefPercent: 40 }, { interstitialLungDisease: "active" }, { interstitialLungDisease: "history" },
    { anticoagulation: "therapeutic" }, { bleedingRisk: "high" },
  ];

  it("copies the hepatitis B lists and the assay dimensions word for word", () => {
    expect(sorted(SCREEN_LISTS_LITE.antiCd20)).toEqual(sorted(ANTI_CD20));
    expect(sorted(SCREEN_LISTS_LITE.hbvLabelled)).toEqual(sorted(HBV_LABELLED));
    expect(sorted(SCREEN_LISTS_LITE.hormonal)).toEqual(sorted(HORMONAL));
    expect(sorted(ASSAY_LITE.pdl1Dimensions)).toEqual(sorted(PDL1_DIMENSIONS));
    expect(ASSAY_LITE.negativeValues).toEqual(ASSAY_NEGATIVE_VALUES);
    expect(ANTHRACYCLINES).toEqual(expect.arrayContaining(["pegylated-liposomal-doxorubicin", "liposomal-daunorubicin", "mitoxantrone"]));
    expect(ILD_LABELLED).toEqual(expect.arrayContaining(["everolimus", "methotrexate", "carmustine", "busulfan"]));
  });

  it("has no server-only and no browser-only alert on any model, for any value of any safety dimension or measured atom", () => {
    let runs = 0, server = 0, browser = 0;
    const serverOnly: string[] = [], browserOnly: string[] = [];
    for (const m of decisionModels) {
      const options = liteOptions(m);
      const cases: [string, Situation, Record<string, number | string> | undefined][] = [
        ...SAFETY_DIMENSIONS.flatMap((d) => (values[d] ?? []).map((v) => [`${d}=${v}`, { ...m.situation, [d]: [v] } as Situation, undefined] as [string, Situation, undefined])),
        ...atomCases.map((atoms) => [JSON.stringify(atoms), m.situation as Situation, atoms] as [string, Situation, Record<string, number | string>]),
      ];
      for (const [label, patient, atoms] of cases) {
        runs++;
        const context = atoms ? { atoms } : {};
        const rows = evaluateDecision(g, m, patient, context);
        // An option the engine closes on a measured trial criterion the browser cannot read is not a gate to compare.
        const closed = new Set(atoms ? rows.filter((r) => r.criteria.some((c) => c.kind === "atomic-criteria" && c.eligibility === "ineligible")).map((r) => r.id) : []);
        const full = contraindicationAlertsFor(g, m, patient, rows, context).filter((a) => !closed.has(a.option)).map(sig);
        const lite = safetyAlertsLite(options, m.situation as never, patient as never, parents, atoms).filter((a) => !closed.has(a.option)).map(sig);
        server += full.length;
        browser += lite.length;
        serverOnly.push(...minus(full, lite).map((x) => `${m.id} ${label} ${x}`));
        browserOnly.push(...minus(lite, full).map((x) => `${m.id} ${label} ${x}`));
      }
    }
    console.log(`PARITY-SWEEP ${JSON.stringify({ models: decisionModels.length, dimensions: SAFETY_DIMENSIONS.length, runs, server, browser, serverOnly: serverOnly.length, browserOnly: browserOnly.length })}`);
    expect(decisionModels.length).toBeGreaterThan(60);
    expect(SAFETY_DIMENSIONS.length).toBeGreaterThanOrEqual(29);
    expect(server).toBeGreaterThan(1000);
    expect(serverOnly.slice(0, 40), "server-only").toEqual([]);
    expect(browserOnly.slice(0, 40), "browser-only").toEqual([]);
  }, SWEEP_MS);

  const model = (id: string) => decisionModels.find((m) => m.options.some((o) => o.id === id))!;
  const both = (option: string, facts: Record<string, readonly string[]>, atoms?: Record<string, number | string>) => {
    const m = model(option);
    const o = m.options.find((x) => x.id === option)!;
    const patient = { ...optionSituations(o)[0], ...facts } as Situation;
    const context = atoms ? { atoms: atoms as never } : {};
    const pick = (a: { gate: string; severity: string; drugs: readonly string[] }) => [a.gate, a.severity, sorted(a.drugs).join("+")].join("/");
    return {
      server: contraindicationAlertsFor(g, m, patient, undefined, context).filter((a) => a.option === option).map(pick).sort(),
      browser: safetyAlertsLite(liteOptions(m), m.situation as never, patient as never, parents, atoms).filter((a) => a.option === option).map(pick).sort(),
    };
  };

  it("matches every new blocking alert across the workbench and board, including overlapping facts", () => {
    const adequate = { hepaticFunction: ["adequate"] };
    const cases: [string, Record<string, string[]>, Record<string, number | string>, string][] = [
      ["chl-pembro", { chlPriorCheckpoint: ["exposed"] }, { priorCheckpointMyocarditisGrade: 2 }, "checkpoint-rechallenge/hold/pembrolizumab"],
      ["dlbcl-r-chop", { childPugh: ["c"] }, { childPugh: "A" }, "doxorubicin-hepatic/contraindicated/doxorubicin"],
      ["pcnsl-mtx", { acidReducer: ["ppi", "h2"] }, { activePpi: "active" }, "methotrexate-ppi/warning/methotrexate"],
      ["mcrc-doublet-bev", { dpydStatus: ["poor-metaboliser"] }, {}, "dpyd-deficiency/contraindicated/fluorouracil"],
      ["dlbcl-pola-r-chp", adequate, { childPugh: "C" }, "doxorubicin-hepatic/contraindicated/doxorubicin"],
      ["dlbcl-r-chop", {}, { bilirubinMgDl: 6 }, "doxorubicin-hepatic/contraindicated/doxorubicin"],
      ["mprost-adt-docetaxel", adequate, { bilirubinTimesUln: 2 }, "docetaxel-hepatic/hold/docetaxel"],
      ["mprost-adt-docetaxel", adequate, { altTimesUln: 2, alpTimesUln: 3 }, "docetaxel-hepatic/hold/docetaxel"],
      ["chl-bv-relapse", adequate, { childPugh: "B" }, "brentuximab-vedotin-hepatic/hold/brentuximab-vedotin"],
      ["chl-bv-relapse", {}, { creatinineClearanceMlMin: 29 }, "brentuximab-vedotin-renal/hold/brentuximab-vedotin"],
      ["tgct-tip-second-line", { baselineNeuropathy: ["grade-2-or-higher"] }, {}, "neuropathy/warning/cisplatin+paclitaxel"],
      ["pscc-neoadjuvant-tip", { baselineNeuropathy: ["grade-2-or-higher"] }, {}, "neuropathy/hold/cisplatin+paclitaxel"],
      ["pscc-metastatic-tip", { neuropathy: ["grade-2-or-worse"] }, {}, "neuropathy/hold/cisplatin+paclitaxel"],
      ["pscc-metastatic-tip", {}, { neuropathyGrade: 2 }, "neuropathy/hold/cisplatin+paclitaxel"],
    ];
    for (const [option, facts, atoms, expected] of cases) {
      const { server, browser } = both(option, facts, atoms);
      expect(browser, option).toEqual(server);
      expect(server, option).toContain(expected);
    }
  });

  it("warns once for cabazitaxel with stated or measured grade 2 or worse neuropathy", () => {
    const option = "mprost-cabazitaxel";
    const high = { baselineNeuropathy: ["grade-2-or-higher"] };
    for (const result of [both(option, high), both(option, {}, { neuropathyGrade: 2 }), both(option, high, { neuropathyGrade: 3 })]) {
      expect(result.server.filter(x => x.startsWith("neuropathy/"))).toEqual(["neuropathy/warning/cabazitaxel"]);
      expect(result.browser).toEqual(result.server);
    }
    expect(both(option, { baselineNeuropathy: ["none-or-grade-1"] }, { neuropathyGrade: 1 }).browser).not.toContain("neuropathy/warning/cabazitaxel");
  });

  it("keeps measured holds distinct from warnings and counts a risk stated twice only once", () => {
    const cases = [
      ["tet-cap", { cardiacFunction: ["lvef-reduced"] }, { lvefPercent: "40" }, "cardiac-lvef/hold/doxorubicin"],
      ["tet-pembrolizumab", { priorIld: ["history-of-ild"] }, { interstitialLungDisease: "history" }, "ild-checkpoint/warning/pembrolizumab"],
      ["tet-pembrolizumab", { priorIld: ["history-of-ild"] }, { interstitialLungDisease: " ACTIVE " }, "ild-checkpoint/hold/pembrolizumab"],
      ["tet-everolimus-t", { priorIld: ["history-of-ild"] }, { interstitialLungDisease: "active" }, "ild-labelled/hold/everolimus"],
      ["pcnsl-ibrutinib", { anticoagulation: ["therapeutic"] }, { anticoagulation: "therapeutic" }, "bleeding-anticoagulation/warning/ibrutinib"],
      ["tet-lenvatinib", { bleedingRisk: ["high"] }, { bleedingRisk: "high" }, "bleeding-high-risk/warning/lenvatinib"],
    ] as const;
    for (const [id, facts, atoms, expected] of cases) {
      for (const result of [both(id, {}, atoms), both(id, facts, atoms)]) {
        expect(result.server.filter(s => s.startsWith(expected.split("/")[0] + "/")), id).toEqual([expected]);
        expect(result.browser, id).toEqual(result.server);
      }
    }
  });

  it("warns for mediastinal irradiation with or without an independent cumulative hold", () => {
    const gate = "anthracycline-after-mediastinal-radiotherapy/warning/";
    for (const priorDoxorubicinMgM2 of [100, 400]) {
      const { server, browser } = both("tet-cap", {}, { priorDoxorubicinMgM2, priorMediastinalRadiotherapyGy: "20" });
      expect(server).toContain(gate + "doxorubicin");
      expect(server.includes("anthracycline-cumulative/hold/doxorubicin")).toBe(priorDoxorubicinMgM2 === 400);
      expect(browser).toEqual(server);
    }
    expect(both("ks-art-pld", {}, { priorMediastinalRadiotherapyGy: 1 }).browser).toContain(gate + "pegylated-liposomal-doxorubicin");
    expect(both("tet-cap", {}, { priorMediastinalRadiotherapyGy: 0 }).browser).not.toContain(gate + "doxorubicin");
  });

  it("screens the sirolimus switch for P-gp exposure in either direction", () => {
    for (const direction of ["inhibitor", "inducer"]) {
      const { server, browser } = both("ks-sirolimus-switch", {}, { pgpComedication: "strong-" + direction });
      expect(server).toContain(`pgp-${direction}/warning/sirolimus`);
      expect(browser).toEqual(server);
    }
    const stated = both("ks-sirolimus-switch", { pgpComedication: ["inhibitor"] });
    expect(stated.server).toContain("pgp-inhibitor/warning/sirolimus");
    expect(stated.browser).toEqual(stated.server);
  });

  it("holds liposomal doxorubicin and liposomal daunorubicin for Kaposi sarcoma on a reduced ejection fraction (P0-1)", () => {
    for (const option of ["ks-art-pld", "ks-art-liposomal-daunorubicin", "ks-classic-pld"]) {
      const { server, browser } = both(option, { cardiacFunction: ["lvef-reduced"] });
      expect(server.some((x) => x.startsWith("cardiac-lvef/hold/")), option).toBe(true);
      expect(browser, option).toEqual(server);
    }
  });

  it("holds a further anthracycline once the cumulative dose is reached, on the board and in the browser (P0-2)", () => {
    for (const [atom, dose] of [["priorDoxorubicinMgM2", 400], ["priorEpirubicinMgM2", 900], ["priorLiposomalDoxorubicinMgM2", 450]] as const) {
      const { server, browser } = both("tet-cap", {}, { [atom]: dose });
      expect(server, atom).toContain("anthracycline-cumulative/hold/doxorubicin");
      expect(browser, atom).toEqual(server);
      expect(both("tet-cap", {}, { [atom]: dose - 1 }).server.filter((x) => x.startsWith("anthracycline-cumulative")), `${atom} below`).toEqual([]);
    }
    expect(both("ks-art-pld", {}, { priorDoxorubicinMgM2: 450 }).server).toContain("anthracycline-cumulative/hold/pegylated-liposomal-doxorubicin");
  });

  it("holds paclitaxel on the label's baseline neutrophil floor, 1,000 in AIDS-related Kaposi sarcoma and 1,500 otherwise (P0-3)", () => {
    for (const option of ["ks-art-paclitaxel", "ks-classic-paclitaxel", "tet-doublet-t", "tet-doublet-c"]) {
      const low = both(option, { anc: ["below-1000"] });
      expect(low.server, option).toContain("paclitaxel-anc/hold/paclitaxel");
      expect(low.browser, option).toEqual(low.server);
    }
    // AIDS-related Kaposi sarcoma: the label's floor is 1,000, so a count of 1,200 does not hold it, and 900 does.
    expect(both("ks-art-paclitaxel", {}, { anc: 1200 }).server.filter((x) => x.startsWith("paclitaxel-anc"))).toEqual([]);
    expect(both("ks-art-paclitaxel", {}, { anc: 900 }).server).toContain("paclitaxel-anc/hold/paclitaxel");
    expect(both("ks-classic-paclitaxel", {}, { anc: 1200 }).server).toContain("paclitaxel-anc/hold/paclitaxel");
    expect(both("tet-doublet-t", {}, { anc: 1500 }).server.filter((x) => x.startsWith("paclitaxel-anc"))).toEqual([]);
  });

  it("holds methotrexate for primary CNS lymphoma at a creatinine clearance of 25 mL/min (P0-4)", () => {
    for (const option of ["pcnsl-matrix", "pcnsl-mtx"]) {
      const measured = both(option, {}, { creatinineClearanceMlMin: 25 });
      expect(measured.server, option).toContain("methotrexate-renal/hold/methotrexate");
      expect(measured.browser, option).toEqual(measured.server);
      const stated = both(option, { renalFunction: ["crcl-under-30"] });
      expect(stated.server, option).toContain("methotrexate-renal/hold/methotrexate");
      expect(stated.browser, option).toEqual(stated.server);
      expect(both(option, {}, { creatinineClearanceMlMin: 75 }).server, option).toContain("methotrexate-renal/warning/methotrexate");
      expect(both(option, {}, { creatinineClearanceMlMin: 95 }).server.filter((x) => x.startsWith("methotrexate-renal")), option).toEqual([]);
    }
  });

  it("mirrors hepatitis B, transplant and autoimmune history in the browser (P0-7)", () => {
    const rchop = both("dlbcl-r-chop", { hbvStatus: ["hbsag-positive"] });
    expect(rchop.server).toContain("hbv-reactivation/hold/rituximab");
    expect(rchop.browser).toEqual(rchop.server);
    const pembro = both("tet-pembrolizumab", { immuneHistory: ["solid-organ-transplant"] });
    expect(pembro.server).toContain("transplant-autoimmune/hold/pembrolizumab");
    expect(pembro.browser).toEqual(pembro.server);
  });

  it("warns on everolimus after interstitial lung disease, and on sirolimus and thiotepa with a strong CYP3A4 inhibitor (P1)", () => {
    const ild = both("tet-everolimus-t", { priorIld: ["history-of-ild"] });
    expect(ild.server).toContain("ild-labelled/warning/everolimus");
    expect(ild.browser).toEqual(ild.server);
    const sirolimus = both("ks-sirolimus-switch", { cyp3a4Comedication: ["strong-inhibitor"] });
    expect(sirolimus.server).toContain("drug-interaction-cyp3a4/warning/sirolimus");
    expect(sirolimus.browser).toEqual(sirolimus.server);
    const matrix = both("pcnsl-matrix", { cyp3a4Comedication: ["strong-inducer"], acidReducer: ["ppi"] });
    expect(matrix.server.some((x) => x.startsWith("drug-interaction-cyp3a4/warning/") && x.includes("thiotepa"))).toBe(true);
    expect(matrix.server).toContain("methotrexate-ppi/warning/methotrexate");
    expect(matrix.browser).toEqual(matrix.server);
  });
});
