import { describe, expect, it } from "vitest";
import { safetyAlertsLite } from "@/components/ReasoningWorkbenchSafety";
import { DDI_LITE } from "@/components/ReasoningWorkbenchSafetyDdi";
import { agents } from "@/data/interactions";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import type { DecisionModel } from "./decision";
import { contraindicationAlertsFor, CYP3A4_SUBSTRATES, safetyRegimens } from "./patient-safety";
import { ddiIndex } from "./patient-safety-ddi";
import type { Situation } from "./situation";

const g = argumentGraph();
const situation = { cancer: "nsclc" };
function screen(intervention: string[], facts: Partial<Situation> = {}, coAdministered?: string[][], id = "option") {
  const patient = { ...situation, ...facts };
  const model: DecisionModel = { id: "screen", title: "Interaction review", situation, options: [{
    id, label: id, intervention, coAdministered, appliesTo: situation, argumentsFor: [], argumentsAgainst: [],
    uncertainties: [], requiresPrior: [], conflictsWith: [],
  }] };
  const full = contraindicationAlertsFor(g, model, patient, [{ id, eligibility: "applies" }]);
  const lite = safetyAlertsLite([{ id, intervention, coAdministered, branches: [situation] }], situation, patient, g.cancerParents);
  expect(lite).toEqual(full);
  for (const alert of full) expect(alert.severity).toBe("warning");
  return full;
}

describe("patient drug interaction review", () => {
  it("projects every sourced class, strength, acid instruction and anticoagulant flag into the browser", () => {
    expect(DDI_LITE).toEqual(ddiIndex(g, CYP3A4_SUBSTRATES));
    const options = new Set(decisionModels.flatMap(m => m.options.flatMap(o => safetyRegimens(o).flat())));
    for (const id of CYP3A4_SUBSTRATES.filter(d => options.has(d))) {
      const management = agents.find(a => a.id === id)?.management;
      expect(management?.cyp3a4Inhibitor, id).toMatch(/\S/);
      expect(management?.cyp3a4Inducer, id).toMatch(/\S/);
    }
  });

  it("preserves the complete formulation and timing guidance for each acid reducer", () => {
    for (const a of agents) {
      const guidance = a.management?.acidReducer;
      if (!guidance) continue;
      for (const value of ["ppi", "h2", "antacid"] as const) {
        const alerts = screen([a.id], { acidReducer: [value] });
        expect(alerts).toHaveLength(1);
        expect(alerts[0].dimension).toBe("acidReducer");
        expect(alerts[0].basis).toContain(guidance);
      }
      expect(screen([a.id])).toEqual([]);
      expect(screen([a.id], { acidReducer: ["none", "ppi"] })).toEqual([]);
    }
    expect(screen(["cisplatin"], { acidReducer: ["ppi"] })).toEqual([]);
  });

  it("requires both a substrate and an unambiguous P-gp, CYP2C8 or CYP1A2 inhibitor exposure", () => {
    for (const [id, dimension, value] of [
      ["romidepsin", "pgpComedication", "inhibitor"],
      ["paclitaxel", "cyp2c8Comedication", "strong-inhibitor"],
      ["vorasidenib", "cyp1a2Comedication", "strong-inhibitor"],
    ] as const) {
      const fact = { [dimension]: [value] };
      expect(screen([id], fact)).toMatchObject([{ dimension, drugs: [id] }]);
      expect(screen([id])).toEqual([]);
      expect(screen([id], { [dimension]: ["none", value] })).toEqual([]);
      expect(screen(["cisplatin"], fact)).toEqual([]);
    }
  });

  it("checks sirolimus against a stated P-gp inhibitor without presuming its strength", () => {
    const alerts = screen(["sirolimus"], { pgpComedication: ["inhibitor"] });
    expect(alerts).toMatchObject([{ gate: "pgp-inhibitor", drugs: ["sirolimus"], dimension: "pgpComedication",
      basis: expect.stringContaining("[FDA label RAPAMUNE §5.20") }]);
    expect(alerts[0].basis).toContain("strong inducers of CYP3A4 and/or P-gp");
    expect(screen(["sirolimus"])).toEqual([]);
    expect(screen(["sirolimus"], { pgpComedication: ["none", "inhibitor"] })).toEqual([]);
    expect(screen(["thiotepa"], { pgpComedication: ["inhibitor"] })).toEqual([]);
  });

  it("reviews both strengths in a regimen, never pairing alternative backbones or a drug with itself", () => {
    for (const [partner, direction, strength] of [
      ["mitotane", "inducer", "strong"], ["dexamethasone", "inducer", "moderate"],
      ["tucatinib", "inhibitor", "strong"], ["imatinib", "inhibitor", "moderate"],
    ] as const) {
      const expected = [{ gate: `in-plan-cyp3a4-${direction}`, drugs: ["docetaxel", partner],
        basis: expect.stringContaining(`${strength} CYP3A4 ${direction}`) }];
      expect(screen([partner, "docetaxel"])).toMatchObject(expected);
      expect(screen(["docetaxel"], {}, [[partner], [partner, "cisplatin"]])).toMatchObject(expected);
      expect(screen(["cisplatin"], {}, [[partner], ["docetaxel"]])).toEqual([]);
      expect(screen([partner, partner])).toEqual([]);
    }
    expect(screen(["docetaxel", "cisplatin"])).toEqual([]);
    expect(screen(["abiraterone", "enzalutamide"], {}, undefined, "mprost-arpi-switch")).toEqual([]);
    expect(screen(["abiraterone", "enzalutamide"])).toMatchObject([{ gate: "in-plan-cyp3a4-inducer" }]);
    expect(screen(["docetaxel", "rucaparib"])).toEqual([]); // weak inhibitor
    expect(screen(["docetaxel", "dexamethasone", "mitotane"])).toMatchObject([
      { drugs: ["docetaxel", "dexamethasone", "mitotane"] },
    ]);
  });

  it("checks the anticoagulant before advising INR monitoring, including a named product and a backbone", () => {
    for (const drug of ["mitotane", "romidepsin", "vorinostat", "capecitabine", "venetoclax", "fluorouracil"]) {
      expect(screen([drug], { anticoagulation: ["therapeutic"] })).toMatchObject([
        { dimension: "anticoagulation", basis: expect.stringMatching(/if it is warfarin.*monitor INR/i) },
      ]);
      expect(screen([drug])).toEqual([]);
      expect(screen([drug], { anticoagulation: ["prophylactic"] })).toEqual([]);
    }
    const therapeutic = { anticoagulation: ["therapeutic"] } satisfies Partial<Situation>;
    expect(screen(["cisplatin"], therapeutic, [["capox"]])).toMatchObject([{ drugs: ["capecitabine"] }]);
    expect(screen(["cisplatin"], therapeutic)).toEqual([]);
    expect(screen(["fluorouracil"], therapeutic, undefined, "bcc-fluorouracil")).toEqual([]);
  });
});

describe("label interactions added from the red-team review", () => {
  it("warns on a proton pump inhibitor with methotrexate only when every stated value is one", () => {
    expect(screen(["methotrexate"], { acidReducer: ["ppi"] })).toMatchObject([{ gate: "methotrexate-ppi", dimension: "acidReducer", drugs: ["methotrexate"] }]);
    expect(screen(["methotrexate"], { acidReducer: ["ppi"] })[0].basis).toMatch(/proton pump inhibitors/i);
    const others: Situation["acidReducer"][] = [["h2"], ["none"], ["none", "ppi"]];
    for (const values of others) expect(screen(["methotrexate"], { acidReducer: values })).toEqual([]);
  });

  it("names a stated strong CYP3A4 inhibitor or inducer for sirolimus and thiotepa", () => {
    // A stated gate, not a table warning: the browser carries its gate, severity and drugs, as the parity sweep compares.
    const stated = (drug: string, value: "none" | "strong-inhibitor" | "strong-inducer") => {
      const patient = { ...situation, cyp3a4Comedication: [value] } as Situation;
      const model: DecisionModel = { id: "screen", title: "Interaction review", situation, options: [{
        id: drug, label: drug, intervention: [drug], appliesTo: situation, argumentsFor: [], argumentsAgainst: [],
        uncertainties: [], requiresPrior: [], conflictsWith: [],
      }] };
      const pick = (a: { gate: string; severity: string; drugs: readonly string[] }) => `${a.gate}/${a.severity}/${a.drugs.join("+")}`;
      const full = contraindicationAlertsFor(g, model, patient, [{ id: drug, eligibility: "applies" }]).map(pick);
      expect(safetyAlertsLite([{ id: drug, intervention: [drug], branches: [situation] }], situation, patient, g.cancerParents).map(pick)).toEqual(full);
      return full;
    };
    for (const drug of ["sirolimus", "thiotepa"]) {
      for (const value of ["strong-inhibitor", "strong-inducer"] as const) expect(stated(drug, value), `${drug} ${value}`).toEqual([`drug-interaction-cyp3a4/warning/${drug}`]);
      expect(stated(drug, "none")).toEqual([]);
    }
  });
});
