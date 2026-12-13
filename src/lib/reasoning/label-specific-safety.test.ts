import { describe, expect, it } from "vitest";
import { safetyRegimensLite } from "@/components/ReasoningWorkbenchSafety";
import { decisionModels } from "@/data/reasoning";
import { interventionKey } from "./intervention";
import { LABEL_SPECIFIC_SAFETY_RULES, labelSpecificSafetyAlerts, type LabelSpecificSafetyRule } from "./label-specific-safety";
import { safetyRegimens } from "./patient-safety";
import type { AtomicValues } from "./situation";

const cmt = { charcotMarieTooth: "demyelinating" };
const obstruction = { urinaryOutflowObstruction: "present" };
const surgery = { daysSinceMajorSurgery: 10, woundHealing: "healed" };
const bleeding = { recentHemoptysisMl: 5 };
const effusion = { thirdSpaceFluid: "significant-pleural-effusion" };
const uti = { activeUTI: "present" };
const steroids = { immunosuppression: "high-dose-corticosteroids" };
const catheter = { daysSinceTraumaticCatheterization: 2 };
const infarction = { daysSinceMyocardialInfarction: 7 };
const lowPotassium = { potassiumMmolL: 2.7 };
const lowMagnesium = { magnesiumMmolL: 0.4 };
const highGlucose = { glucoseMgDl: 251 };
const melena = { recentMelena: "present" };
const hypertension = { hypertension: "uncontrolled" };
const fastingGlucose = { fastingGlucoseMgDl: 161 };
const lowPlatelets = { platelets: 49_000 };
const proteinuria = { urineProteinG24h: 3 };
const fever = { temperatureF: 100.4 };
const allRisks = {
  ...cmt, ...obstruction, ...surgery, ...bleeding, ...effusion, ...uti, ...steroids, ...catheter, ...infarction,
  ...lowPotassium, ...lowMagnesium, ...highGlucose, ...melena, ...hypertension,
  ...fastingGlucose, ...lowPlatelets, ...proteinuria, ...fever,
};
const allDrugs = ["vincristine", "ifosfamide", "bevacizumab", "methotrexate",
  "bcg-intravesical", "cyclophosphamide", "doxorubicin", "nilotinib", "ribociclib", "enfortumab-vedotin", "cabozantinib", "lenvatinib",
  "capivasertib", "ponatinib", "sunitinib", "dabrafenib", "trametinib"];
const bev = (atoms: AtomicValues) => labelSpecificSafetyAlerts("mcrc-doublet-bev", ["bevacizumab"], atoms);

// Use the actual expanded options on both sides, including optional trial backbones.
function evaluate(id: string, atoms: AtomicValues) {
  const model = decisionModels.find(m => m.options.some(o => o.id === id));
  const option = model?.options.find(o => o.id === id);
  if (!model || !option) throw new Error(`Missing decision option ${id}`);
  const server = labelSpecificSafetyAlerts(id, safetyRegimens(option), atoms, model.situation);
  const browser = safetyRegimensLite({ intervention: option.intervention.map(interventionKey), coAdministered: option.coAdministered });
  expect(labelSpecificSafetyAlerts(id, browser, atoms, model.situation)).toEqual(server);
  return server;
}

describe("label-specific safety on expanded regimens", () => {
  it.each([
    ["opt-mnsclc-alectinib", "alectinib", "cpkTimesUln", 5, 5.01],
    ["mtnbc-talazoparib", "talazoparib", "hemoglobinGdl", 8, 7.9],
    ["cml-imatinib", "imatinib", "altTimesUln", 5, 5.01],
    ["cml-imatinib", "imatinib", "astTimesUln", 5, 5.01],
    ["cml-asciminib-first", "asciminib", "lipaseTimesUln", 2, 2.01],
    ["cml-asciminib-first", "asciminib", "amylaseTimesUln", 2, 2.01],
  ] as const)("checks the strict %s (%s) %s boundary", (id, drug, atom, boundary, trigger) => {
    const facts: AtomicValues = drug === "asciminib" ? { pancreaticSymptoms: "absent" } : {};
    expect(evaluate(id, { ...facts, [atom]: boundary })).toEqual([]);
    expect(evaluate(id, { ...facts, [atom]: trigger })).toMatchObject([
      { drugs: [drug], dimension: atom, severity: "hold", kind: "contraindication" },
    ]);
  });

  it.each([
    { id: "dlbcl-r-chop", atoms: cmt, control: { charcotMarieTooth: "none" }, drug: "vincristine",
      severity: "contraindicated", reason: /demyelinating.*Charcot/i, source: "49596de6-ab18-49d1-9e5b-30968fc21c36" },
    { id: "pscc-neoadjuvant-tip", atoms: obstruction, control: { urinaryOutflowObstruction: "absent" }, drug: "ifosfamide",
      severity: "contraindicated", reason: /urinary outflow obstruction/i, source: "91e433a9-6800-43a6-ac13-a49a04a5aecd" },
    { id: "mcrc-doublet-bev", atoms: surgery, control: { daysSinceMajorSurgery: 60, woundHealing: "healed" }, drug: "bevacizumab",
      severity: "hold", reason: /28 days.*major surgery.*wound/i, source: "939b5d1f-9fb2-4499-80ef-0607aa6b114e" },
    { id: "mcrc-doublet-bev", atoms: bleeding, control: { recentHemoptysisMl: 0 }, drug: "bevacizumab",
      severity: "hold", reason: /haemoptysis.*2\.5 mL.*red blood/i, source: "939b5d1f-9fb2-4499-80ef-0607aa6b114e" },
    { id: "pcnsl-mtx", atoms: effusion, control: { thirdSpaceFluid: "none" }, drug: "methotrexate",
      severity: "hold", reason: /drain.*third-space.*effusion/i, source: "b080eb92-fc72-4ce6-a7ab-3f9ce2415526" },
    { id: "nmibc-long", atoms: uti, control: { activeUTI: "absent" }, drug: "bcg-intravesical",
      severity: "hold", reason: /postpone.*urinary tract infection.*resolved/i, source: "c9b74876-e665-442b-87ad-b7333bc9a67a" },
    { id: "nmibc-long", atoms: steroids, control: { immunosuppression: "none" }, drug: "bcg-intravesical",
      severity: "contraindicated", reason: /immunosuppression.*corticosteroids/i, source: "c9b74876-e665-442b-87ad-b7333bc9a67a" },
    { id: "nmibc-long", atoms: catheter, control: { daysSinceTraumaticCatheterization: 21 }, drug: "bcg-intravesical",
      severity: "hold", reason: /hold.*traumatic catheter.*7 to 14 days/i, source: "c9b74876-e665-442b-87ad-b7333bc9a67a" },
    { id: "dlbcl-r-chop", atoms: obstruction, control: { urinaryOutflowObstruction: "absent" }, drug: "cyclophosphamide",
      severity: "contraindicated", reason: /urinary outflow obstruction/i, source: "1de02105-9c5b-4d11-bddf-bf8450d88b78" },
    { id: "dlbcl-r-chop", atoms: infarction, control: { daysSinceMyocardialInfarction: 365 }, drug: "doxorubicin",
      severity: "contraindicated", reason: /myocardial infarction.*4 to 6 weeks/i, source: "d928625e-c1ef-4f25-8d25-764c8c6aab67" },
    { id: "cml-nilotinib", atoms: lowPotassium, control: { potassiumMmolL: 4.2 }, drug: "nilotinib",
      severity: "contraindicated", reason: /low blood potassium/i, source: "6093952a-5248-45cb-ad17-33716a411146" },
    { id: "cml-nilotinib", atoms: lowMagnesium, control: { magnesiumMmolL: 0.85 }, drug: "nilotinib",
      severity: "contraindicated", reason: /low blood magnesium/i, source: "6093952a-5248-45cb-ad17-33716a411146" },
    { id: "opt-hrpos-ribociclib", atoms: lowPotassium, control: { potassiumMmolL: 4.2 }, drug: "ribociclib",
      severity: "hold", reason: /hold.*low blood potassium/i, source: "aaeaef94-f3f5-4367-8ea2-b181d7be2da8" },
    { id: "uro-ev-pembrolizumab", atoms: highGlucose, control: { glucoseMgDl: 250 }, drug: "enfortumab-vedotin",
      severity: "hold", reason: /hold.*blood glucose.*250 mg\/dL or below/i, source: "b5631d3e-4604-4363-8f20-11dfc5a4a8ed" },
    { id: "opt-rcc-1l-nivolumab-cabozantinib", atoms: melena, control: { recentMelena: "absent" }, drug: "cabozantinib",
      severity: "hold", reason: /hold.*recent melena/i, source: "3850cce2-6137-42e5-a792-d318c4a4b3b5" },
    { id: "opt-rcc-1l-lenvatinib-pembrolizumab", atoms: hypertension, control: { hypertension: "controlled" }, drug: "lenvatinib",
      severity: "hold", reason: /defer starting.*blood pressure.*controlled/i, source: "f4bedd21-efde-44c6-9d9c-b48b78d7ed1e" },
    { id: "mhrpos-capivasertib-after-ribociclib", atoms: fastingGlucose, control: { fastingGlucoseMgDl: 160 }, drug: "capivasertib",
      severity: "hold", reason: /hold.*fasting glucose.*160 mg\/dL or below/i, source: "d698c106-2322-401e-b738-cbd83c843ecf" },
    { id: "cml-ponatinib-t315i", atoms: lowPlatelets, control: { platelets: 50_000 }, drug: "ponatinib",
      severity: "hold", reason: /interrupt.*platelets below 50,000.*restart.*75,000.*neutrophil.*1,500/i, source: "16d804b6-4957-43ee-b18c-3b36ec37c5ac" },
    { id: "gist-sunitinib", atoms: proteinuria, control: { urineProteinG24h: 2.99 }, drug: "sunitinib",
      severity: "hold", reason: /withhold.*urine protein.*3 g.*24 hours/i, source: "43a4d7f8-48ae-4a63-9108-2fa8e3ea9d9c" },
  ])("$id responds to $atoms and stays silent on its control", ({ id, atoms, control, drug, severity, reason, source }) => {
    expect(evaluate(id, control)).toEqual([]);
    expect(evaluate(id, {})).toEqual([]);
    const alerts = evaluate(id, atoms);
    expect(alerts).toHaveLength(1);
    const [dimension, value] = Object.entries(atoms)[0];
    expect(alerts[0]).toMatchObject({
      option: id, kind: "contraindication", drugs: [drug], severity, dimension, values: [String(value)],
      deferredToModel: false, detail: expect.stringMatching(reason), basis: expect.stringContaining("DailyMed setid " + source),
    });
    expect(alerts[0].detail.toLowerCase()).toContain(drug.replaceAll("-", " "));
    if (severity === "contraindicated") expect(alerts[0].detail).toMatch(/contraindicated/i);
    if (drug === "ifosfamide") expect(alerts[0].gate + alerts[0].detail).not.toMatch(/mesna|renal/i);
  });

  it.each([
    ["gtn-primary-ema-co", "vincristine", "cyclophosphamide"],
    ["all-blina-consolidation", "vincristine", "cyclophosphamide"],
    ["bone-sarcoma-mapie", "ifosfamide", "doxorubicin"],
  ])("retains independent blocks on %s", (id, first, second) => {
    expect(evaluate(id, allRisks).map(a => [a.drugs, a.severity])).toEqual([
      [[first], "contraindicated"], [["methotrexate"], "hold"], [[second], "contraindicated"],
    ]);
  });

  it("checks salvage TIP and distinguishes R-CHP from R-CHOP", () => {
    expect(evaluate("tgct-tip-second-line", obstruction)).toMatchObject([{ severity: "contraindicated" }]);
    expect(evaluate("dlbcl-pola-r-chp", cmt)).toEqual([]);
  });

  it.each(["ovarian-combination", "hcc-atezo-bev"])("holds %s for each independent Avastin risk", id => {
    expect(evaluate(id, allRisks).map(a => [a.gate, a.severity])).toEqual([
      ["bevacizumab-surgery", "hold"], ["bevacizumab-haemoptysis", "hold"],
    ]);
  });

  it.each(["pcnsl-mtx", "bone-sarcoma-map-poor", "gtn-weekly-mtx", "all-ponatinib-chemo"])(
    "requires drainage for significant ascites on %s without requiring a dose atom", id => {
      expect(evaluate(id, { thirdSpaceFluid: "significant-ascites" })).toMatchObject([{
        severity: "hold", drugs: ["methotrexate"], detail: expect.stringMatching(/drain.*ascites/i),
      }]);
    });

  it("warns only for the affected alternatives in cervical cancer and relapsed ALL", () => {
    expect(evaluate("gyn-cervical-pembrolizumab", surgery)).toMatchObject([{ severity: "warning", drugs: ["bevacizumab"] }]);
    expect(evaluate("all-chemo-relapse", effusion)).toMatchObject([{ severity: "warning", drugs: ["methotrexate"] }]);
  });
});

describe("intravesical BCG, doxorubicin and QT risk boundaries", () => {
  it("retains both BCG holds alongside the contraindication", () => {
    expect(evaluate("nmibc-long", { ...uti, ...catheter, immunosuppression: "severe" }).map(a => [a.dimension, a.severity])).toEqual([
      ["activeUTI", "hold"], ["immunosuppression", "contraindicated"], ["daysSinceTraumaticCatheterization", "hold"],
    ]);
  });
  it.each([
    { id: "nmibc-long", atom: "daysSinceTraumaticCatheterization", days: 14 },
    { id: "dlbcl-r-chop", atom: "daysSinceMyocardialInfarction", days: 42 },
  ])("uses the upper end of the $atom interval", ({ id, atom, days }) => {
    for (const value of [0, days - 0.1, String(days - 1)]) expect(evaluate(id, { [atom]: value })).toHaveLength(1);
    for (const value of [days, String(days), -1, " ", NaN]) expect(evaluate(id, { [atom]: value })).toEqual([]);
  });
  it("names the affected drug while a QTc conflict is unresolved", () => {
    const conflict = { qtcConflict: "conflict" };
    expect(evaluate("opt-hrpos-ribociclib", conflict)).toMatchObject([{
      severity: "hold", drugs: ["ribociclib"], detail: expect.stringMatching(/hold ribociclib.*conflicting QTc/i),
    }]);
    expect(evaluate("opt-hrpos-abemaciclib", conflict)).toEqual([]);
    expect(evaluate("opt-hrpos-ribociclib", { qtcMs: 430 })).toEqual([]);
  });
  it.each(["cml-nilotinib", "opt-hrpos-ribociclib"])("checks potassium below 3.5 mmol/L on %s", id => {
    for (const potassiumMmolL of [3.49, " 3.4 "]) {
      expect(evaluate(id, { potassiumMmolL })).toMatchObject([{ basis: expect.stringContaining("Merck Manual") }]);
    }
    for (const potassiumMmolL of [3.5, "3.50", -1, "", "unknown", NaN]) expect(evaluate(id, { potassiumMmolL })).toEqual([]);
  });
  it("checks magnesium below 0.7 mmol/L independently of potassium on nilotinib", () => {
    for (const magnesiumMmolL of [0.699, " 0.69 "]) {
      expect(evaluate("cml-nilotinib", { magnesiumMmolL })).toMatchObject([{
        basis: expect.stringMatching(/NHS Specialist Pharmacy Service.*below 0\.7 mmol\/L/),
      }]);
    }
    for (const magnesiumMmolL of [0.7, "0.70", -1, "", "unknown", NaN]) expect(evaluate("cml-nilotinib", { magnesiumMmolL })).toEqual([]);
    expect(evaluate("cml-nilotinib", { ...lowPotassium, ...lowMagnesium }).map(a => a.dimension)).toEqual(["potassiumMmolL", "magnesiumMmolL"]);
  });
});

describe("enfortumab vedotin glucose boundary", () => {
  it("holds only above 250 mg/dL, including fractional readings", () => {
    for (const glucoseMgDl of [250.01, " 251 "]) expect(evaluate("uro-ev-pembrolizumab", { glucoseMgDl })).toHaveLength(1);
    for (const glucoseMgDl of [249, "250.0", "", "unknown", Infinity]) expect(evaluate("uro-ev-pembrolizumab", { glucoseMgDl })).toEqual([]);
  });
});

describe("measured label holds", () => {
  it("requires a fasting measurement for capivasertib and preserves fractional readings", () => {
    const id = "mhrpos-capivasertib-after-ribociclib";
    expect(evaluate(id, highGlucose)).toEqual([]);
    expect(evaluate(id, { fastingGlucoseMgDl: " 160.01 " })).toHaveLength(1);
    expect(evaluate("uro-ev-pembrolizumab", { fastingGlucoseMgDl: 251 })).toEqual([]);
  });

  it("uses the ponatinib interruption threshold only for a measured platelet count", () => {
    for (const platelets of [0, "49999"]) expect(evaluate("cml-ponatinib-t315i", { platelets })).toHaveLength(1);
    for (const platelets of ["50000", 74_999, "below-50000", -1, " ", NaN]) {
      expect(evaluate("cml-ponatinib-t315i", { platelets })).toEqual([]);
    }
  });

  it("holds both drugs in one fever alert at 100.4°F", () => {
    const id = "opt-mel-first-braf-mek";
    expect(evaluate(id, {})).toEqual([]);
    expect(evaluate(id, { temperatureF: 100.3 })).toEqual([]);
    expect(evaluate(id, fever)).toMatchObject([{
      severity: "hold", drugs: ["dabrafenib", "trametinib"], dimension: "temperatureF", values: ["100.4"],
      detail: expect.stringMatching(/temperature.*100\.4°F.*trametinib.*dabrafenib.*hold both/i),
      basis: expect.stringContaining("DailyMed setid 0002ad27-779d-42ab-83b5-bc65453412a1"),
    }]);
    expect(labelSpecificSafetyAlerts(id, [["dabrafenib", "trametinib"], ["nivolumab"]], fever))
      .toMatchObject([{ severity: "warning", drugs: ["dabrafenib", "trametinib"] }]);
  });
});

describe("Avastin boundaries", () => {
  it.each([0, 10, 27, 27.99, " 27 "])("holds at day %s even if healed", daysSinceMajorSurgery => {
    expect(bev({ daysSinceMajorSurgery, woundHealing: "healed" })).toMatchObject([{ severity: "hold", dimension: "daysSinceMajorSurgery" }]);
  });
  it.each([28, 29, 60, "28"])("does not infer a wound problem at day %s", daysSinceMajorSurgery => {
    expect(bev({ daysSinceMajorSurgery })).toEqual([]);
    expect(bev({ daysSinceMajorSurgery, woundHealing: "healed" })).toEqual([]);
  });
  it.each(["unhealed", "not-healed", "incomplete", "unresolved"])("holds for a wound recorded as %s regardless of elapsed time", woundHealing => {
    for (const daysSinceMajorSurgery of [undefined, 28, 60]) {
      expect(bev({ daysSinceMajorSurgery, woundHealing })).toMatchObject([{ severity: "hold", dimension: "woundHealing", values: [woundHealing] }]);
    }
  });
  it.each(["recentHemoptysisMl", "recentHaemoptysisMl"])("includes exactly 2.5 mL for %s", atom => {
    for (const n of [0, 2, 2.499, "2.49"]) expect(bev({ [atom]: n })).toEqual([]);
    for (const n of [2.5, "2.50", 5]) {
      expect(bev({ [atom]: n })).toMatchObject([{ severity: "hold", dimension: atom, values: [String(Number(n))] }]);
    }
  });
  it("coalesces duplicate triggers and never lets a low reading cancel a high one", () => {
    expect(bev({ ...surgery, woundHealing: "unhealed", ...bleeding, recentHaemoptysisMl: 5 })).toHaveLength(2);
    expect(bev({ recentHemoptysisMl: 0, recentHaemoptysisMl: 2.5 })).toMatchObject([{ dimension: "recentHaemoptysisMl" }]);
    expect(bev({ ...bleeding, recentHaemoptysisMl: 0 })).toMatchObject([{ dimension: "recentHemoptysisMl" }]);
  });
  it.each([undefined, "", "  ", "unknown", "5 mL", -1, "-1", NaN, Infinity, -Infinity])("disregards invalid measurement %s", value => {
    expect(bev({ daysSinceMajorSurgery: value, recentHemoptysisMl: value })).toEqual([]);
  });
});

describe("label rule contract", () => {
  it("requires a specific positive fact and the exact drug id", () => {
    expect(labelSpecificSafetyAlerts("empty", allDrugs)).toEqual([]);
    expect(labelSpecificSafetyAlerts("unknown", allDrugs, {
      charcotMarieTooth: "axonal", urinaryOutflowObstruction: "unknown", thirdSpaceFluid: "small-pleural-effusion", woundHealing: "unknown",
    })).toEqual([]);
    expect(labelSpecificSafetyAlerts("none", [], allRisks)).toEqual([]);
    expect(labelSpecificSafetyAlerts("other", ["vinblastine", "daunorubicin", "imatinib", "palbociclib", "ramucirumab", "aflibercept",
      "intrathecal-methotrexate", "topical-methotrexate", "optional-bevacizumab"], allRisks)).toEqual([]);
    expect(labelSpecificSafetyAlerts("glioma", ["bevacizumab-glioma"], surgery)).toMatchObject([{ drugs: ["bevacizumab-glioma"] }]);
  });
  it("requires all stated alternatives to match a categorical condition", () => {
    expect(labelSpecificSafetyAlerts("mixed", allDrugs, {}, { charcotMarieTooth: ["none", "demyelinating"] })).toEqual([]);
    expect(labelSpecificSafetyAlerts("both", allDrugs, {}, {
      thirdSpaceFluid: ["significant-pleural-effusion", "significant-ascites"],
    })).toMatchObject([{ gate: "methotrexate-third-space", severity: "hold" }]);
  });
  it.each(allDrugs)("distinguishes mandatory, duplicated and optional %s without flattening regimens", drug => {
    const direct = labelSpecificSafetyAlerts("option", [drug], allRisks);
    expect(direct.length).toBeGreaterThan(0);
    expect(direct.every(a => a.severity !== "warning")).toBe(true);
    expect(labelSpecificSafetyAlerts("option", [[drug], ["cisplatin", drug, drug]], allRisks)).toEqual(direct);
    const optional = labelSpecificSafetyAlerts("option", [[drug], []], allRisks);
    expect(optional.map(a => a.gate)).toEqual(direct.map(a => a.gate));
    expect(optional.every(a => a.severity === "warning" && /some regimens/.test(a.detail))).toBe(true);
  });
  it("round-trips a drug-filtered rule slice with no extra alerts or runtime predicates", () => {
    const json = JSON.stringify(LABEL_SPECIFIC_SAFETY_RULES);
    const rules: LabelSpecificSafetyRule[] = JSON.parse(json);
    expect(rules).toEqual(LABEL_SPECIFIC_SAFETY_RULES);
    expect(rules).toHaveLength(25);
    expect(new Set(rules.map(r => r.gate)).size).toBe(rules.length);
    const slice = rules.filter(r => r.drugs.some(d => d === "bevacizumab"));
    expect(labelSpecificSafetyAlerts("mcrc-doublet-bev", allDrugs, allRisks, {}, slice)).toEqual(bev(allRisks));
    expect(labelSpecificSafetyAlerts("empty", allDrugs, allRisks, {}, [])).toEqual([]);
  });
});
