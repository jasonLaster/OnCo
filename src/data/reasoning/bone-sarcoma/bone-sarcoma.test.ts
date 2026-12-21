import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { evaluateDecision, undeclaredBackbones } from "@/lib/reasoning/decision";
import { optionDrugs } from "@/lib/reasoning/patient-safety";
import { compareOptions } from "@/lib/reasoning/reasoner";
import { compareOptionsForBoard } from "@/lib/reasoning/tumor-board";
import * as s from "./situations";
const id = (key: string) => "bone-sarcoma-" + key;

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === "bone-sarcoma-decision")!;

describe("Bone sarcoma", () => {
  it("shows the age at diagnosis limit even when the mifamurtide group is unknown", () => {
    const option = model.options.find(o => o.id === id("mtp"))!;
    expect(option.label).toContain("ages 2 to 30 at diagnosis");
    expect(graph.defeatersOn(id("mtp-os"))).toContainEqual(expect.objectContaining({ id: id("mtp-os-age"), status: "open" }));
    const outside = evaluateDecision(graph, model, { ...s.postoperative, osteosarcomaMtpGroup: ["outside-group"] });
    expect(outside.find(o => o.id === option.id)?.applies).toBe(false);
  });

  it("favours continuing MAP after poor response and interval-compressed VDC/IE for localised Ewing sarcoma", () => {
    for (const [patient, a, b] of [[s.poor, "map-poor", "mapie"], [s.local, "vdc-ie", "vide"], [s.local, "vdc-ie", "three-week"]] as const) {
      const pair = compareOptions(graph, model, patient).pairs.find(p => [p.a, p.b].includes(id(a)) && [p.a, p.b].includes(id(b)));
      expect(pair?.favours).toEqual([id(a)]);
    }
  });

  it("cannot promote either CABONE cohort to a supported verdict", () => {
    for (const [patient, key] of [[s.regorafenib, "cabo-osteo"], [s.caboEwing, "cabo-ewing"]] as const) {
      const row = compareOptionsForBoard(graph, model, patient).options.find(o => o.id === id(key))!;
      expect(row.openDefeaters).toContain(id(key + "-orr-no-control"));
      expect(["uncertain", "contested"]).toContain(row.verdict);
    }
    expect(graph.surrogateClosure([model])).toEqual([]);
  });

  it("keeps the two consolidation randomisations separate", () => {
    for (const [patient, key] of [[s.highRisk, "bumel"], [s.pulmonary, "vai-lung"]] as const) {
      expect(evaluateDecision(graph, model, patient).filter(o => o.applies).map(o => o.id)).toEqual([id(key)]);
    }
  });

  it("exposes the cytotoxic drugs to safety checks", () => {
    const drugs = (key: string) => optionDrugs(model.options.find(o => o.id === id(key))!).sort();
    expect(drugs("map-poor")).toEqual(["cisplatin", "doxorubicin", "methotrexate"]);
    expect(drugs("mapie")).toEqual(["cisplatin", "doxorubicin", "etoposide", "ifosfamide", "methotrexate"]);
    expect(drugs("vdc-ie")).toEqual(["cyclophosphamide", "doxorubicin", "etoposide", "ifosfamide", "vincristine"]);
    expect(undeclaredBackbones([model])).toEqual([]);
  });
});
