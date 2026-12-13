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
const allRisks = { ...cmt, ...obstruction, ...surgery, ...bleeding, ...effusion };
const allDrugs = ["vincristine", "ifosfamide", "bevacizumab", "methotrexate"];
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
  ])("$id responds to $atoms and stays silent on its v14 control", ({ id, atoms, control, drug, severity, reason, source }) => {
    expect(evaluate(id, control)).toEqual([]);
    expect(evaluate(id, {})).toEqual([]);
    const alerts = evaluate(id, atoms);
    expect(alerts).toHaveLength(1);
    const [dimension, value] = Object.entries(atoms)[0];
    expect(alerts[0]).toMatchObject({
      option: id, kind: "contraindication", drugs: [drug], severity, dimension, values: [String(value)],
      deferredToModel: false, detail: expect.stringMatching(reason), basis: expect.stringContaining("DailyMed setid " + source),
    });
    expect(alerts[0].detail.toLowerCase()).toContain(drug);
    if (severity === "contraindicated") expect(alerts[0].detail).toMatch(/contraindicated/i);
    if (drug === "ifosfamide") expect(alerts[0].gate + alerts[0].detail).not.toMatch(/mesna|renal/i);
  });

  it.each([
    ["gtn-primary-ema-co", "vincristine", "methotrexate"],
    ["all-blina-consolidation", "vincristine", "methotrexate"],
    ["bone-sarcoma-mapie", "ifosfamide", "methotrexate"],
  ])("retains independent blocks on %s", (id, contraindicated, held) => {
    expect(evaluate(id, allRisks).map(a => [a.drugs, a.severity])).toEqual([
      [[contraindicated], "contraindicated"], [[held], "hold"],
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
  it("requires a specific positive fact and the exact systemic drug id", () => {
    expect(labelSpecificSafetyAlerts("empty", allDrugs)).toEqual([]);
    expect(labelSpecificSafetyAlerts("unknown", allDrugs, {
      charcotMarieTooth: "axonal", urinaryOutflowObstruction: "unknown", thirdSpaceFluid: "small-pleural-effusion", woundHealing: "unknown",
    })).toEqual([]);
    expect(labelSpecificSafetyAlerts("none", [], allRisks)).toEqual([]);
    expect(labelSpecificSafetyAlerts("other", ["vinblastine", "cyclophosphamide", "ramucirumab", "aflibercept",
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
    expect(new Set(rules.map(r => r.gate)).size).toBe(5);
    const slice = rules.filter(r => r.drugs.some(d => d === "bevacizumab"));
    expect(labelSpecificSafetyAlerts("mcrc-doublet-bev", allDrugs, allRisks, {}, slice)).toEqual(bev(allRisks));
    expect(labelSpecificSafetyAlerts("empty", allDrugs, allRisks, {}, [])).toEqual([]);
  });
});
