import { describe, expect, it } from "vitest";
import { safetyAlertsLite } from "@/lib/reasoning/workbench-safety";
import { LABEL_ANC_FLOORS, organRulesLite } from "@/lib/reasoning/workbench-safety-organ";
import { argumentGraph } from "@/data/reasoning";
import type { DecisionModel } from "./decision";
import { contraindicationAlertsFor } from "./patient-safety";
import { organRules } from "./patient-safety-organ";
import type { AtomicValues, Situation } from "./situation";

const g = argumentGraph();
const situation = { cancer: "nsclc" };
function screenRows(id: string, facts: Partial<Situation> = {}, atoms: AtomicValues = {}, coAdministered?: string[][]) {
  const patient = { ...situation, ...facts };
  const intervention = [id];
  const model: DecisionModel = { id, title: id, situation, options: [{
    id, label: id, intervention, coAdministered, appliesTo: situation, argumentsFor: [], argumentsAgainst: [],
    uncertainties: [], requiresPrior: [], conflictsWith: [],
  }] };
  const full = contraindicationAlertsFor(g, model, patient, [{ id, eligibility: "applies" }], { atoms });
  const lite = safetyAlertsLite([{ id, intervention, coAdministered, branches: [situation] }], situation, patient, g.cancerParents, atoms);
  // Generic trial fitness is separate from the label-specific checks.
  const signature = (rows: typeof lite | typeof full) => rows.filter(a => a.gate !== "hepatic-function")
    .map(({ gate, dimension, severity, drugs }) => ({ gate, dimension, severity, drugs })).sort((a, b) => a.gate.localeCompare(b.gate));
  expect(signature(lite), JSON.stringify({ id, facts, atoms })).toEqual(signature(full));
  return { full, lite, summary: signature(full) };
}

const screen = (...args: Parameters<typeof screenRows>) => screenRows(...args).summary;

it("matches the full server projection from sourced label and dosing rows", () => {
  expect(organRulesLite).toEqual(organRules);
});

describe("renal limits", () => {
  const crcl = (id: string, n: number, withBand = true) => screen(id,
    withBand ? { renalFunction: [n < 30 ? "crcl-under-30" : n < 60 ? "crcl-30-to-59" : "crcl-60-or-higher"] } : {},
    { creatinineClearanceMlMin: n });

  for (const [id, rule] of Object.entries(organRules.renal)) {
    if (rule.kind === "severe") continue;
    it(`checks the exact ${rule.kind} boundary and lower values for ${id}`, () => {
      const high = "below" in rule ? rule.below - 1 : rule.through;
      const read = (n: number) => rule.kind === "egfr" ? screen(id, {}, { egfr: n }) : crcl(id, n);
      expect(read(high + 1)).toEqual([]);
      expect(read(high + 0.5)).toHaveLength("below" in rule ? 1 : 0);
      let rank = 0;
      for (const n of new Set([high, high - 1, 30, 29, 15].filter(v => v <= high).sort((a, b) => b - a))) {
        const rows = read(n);
        expect(rows).toHaveLength(1);
        expect(rows[0].dimension).toBe(rule.kind === "egfr" ? "egfr" : "renalFunction");
        const next = ["warning", "hold", "contraindicated"].indexOf(rows[0].severity);
        expect(next).toBeGreaterThanOrEqual(rank);
        rank = next;
        if (rule.kind === "crcl") expect(crcl(id, n, false)).toEqual(rows);
      }
    });
  }

  it("keeps clearances, shared entries and formula-only rows separate", () => {
    expect(crcl("afatinib", 15)).toEqual([]);
    expect(screen("olaparib", {}, { egfr: 15 })).toEqual([]);
    expect(crcl("fluorouracil", 15)).toEqual([]);
    expect(crcl("capecitabine", 15)[0].severity).toBe("hold");
    expect(crcl("carboplatin", 15)).toEqual([]);
    expect(crcl("osimertinib", 15)).toEqual([]);
    expect(screen("lenvatinib", { renalFunction: ["crcl-under-30"] })).toHaveLength(1);
    expect(screen("lenvatinib", { renalFunction: ["crcl-30-to-59"] })).toEqual([]);
    expect(crcl("pemetrexed", 44)[0].severity).toBe("hold");
    expect(crcl("pemetrexed", 45)).toEqual([]);
  });

  it("warns on a stated 30 to 59 band when a drug's renal cut straddles that band, and keeps <30-only drugs silent (Audit 01 S3)", () => {
    for (const id of ["olaparib", "etoposide", "eribulin", "vorasidenib", "pluvicto"]) {
      const { full, lite } = screenRows(id, { renalFunction: ["crcl-30-to-59"] });
      expect(full, id).toMatchObject([{ gate: `${id}-renal`, dimension: "renalFunction", severity: "warning", drugs: [id] }]);
      expect(lite, id).toMatchObject([{ gate: `${id}-renal`, dimension: "renalFunction", severity: "warning", drugs: [id] }]);
      expect(full[0].detail, id).toMatch(/may apply within 30 to 59 mL\/min: measure the clearance before starting/);
      // A measured clearance resolves the straddling band: above the cut clears, at/below warns without "may apply".
      const belowCut = screenRows(id, { renalFunction: ["crcl-30-to-59"] }, { creatinineClearanceMlMin: 35 });
      expect(belowCut.full, id).toMatchObject([{ gate: `${id}-renal`, severity: "warning", drugs: [id] }]);
      expect(belowCut.full[0].detail, id).not.toMatch(/may apply/);
      expect(screen(id, { renalFunction: ["crcl-30-to-59"] }, { creatinineClearanceMlMin: 55 }), id).toEqual([]);
    }
    for (const id of ["oxaliplatin", "brentuximab-vedotin", "mitotane", "pralatrexate", "lenvatinib"]) {
      expect(screen(id, { renalFunction: ["crcl-30-to-59"] }), id).toEqual([]);
      expect(screen(id, { renalFunction: ["crcl-under-30"] }), id).toHaveLength(1);
    }
  });
});

describe("hepatic limits", () => {
  it("uses the worse Child-Pugh class in either direction and names the discrepancy", () => {
    for (const [band, childPugh] of [["a", "C"], ["c", "A"], ["b7", "C"], ["c", "B"]] as const) {
      const { full, lite } = screenRows("doxorubicin", { childPugh: [band] }, { childPugh });
      for (const rows of [full, lite]) expect(rows).toMatchObject([{
        severity: "contraindicated", basis: expect.stringMatching(/Child-Pugh assessments conflict.*class C/),
      }]);
    }
    expect(screen("doxorubicin", { childPugh: ["a"] }, { childPugh: "A" })).toEqual([]);
    const b = screenRows("brentuximab-vedotin", { childPugh: ["b8-9"] }, { childPugh: "A" });
    expect(b.full).toMatchObject([{ severity: "hold", basis: expect.stringMatching(/conflict.*class B/) }]);
  });

  it("matches each named tier alone or by Child-Pugh class and excludes no-adjustment clauses", () => {
    const tiers = ["mildly-impaired", "moderately-impaired", "severely-impaired"] as const;
    for (const [id, rule] of Object.entries(organRules.liver)) {
      expect(screen(id, { hepaticFunction: ["adequate"] })).toEqual([]);
      if (rule.kind !== "grades") continue;
      for (const [i, tier] of tiers.entries()) {
        const childPugh = "ABC"[i];
        const band = screen(id, { hepaticFunction: [tier] });
        expect(band, id).toHaveLength(rule.grades.includes(childPugh) ? 1 : 0);
        expect(screen(id, {}, { childPugh })).toEqual(band);
        expect(screen(id, { hepaticFunction: [tier] }, { childPugh })).toEqual(band);
      }
    }
    expect(screen("sotorasib", {}, { childPugh: "B" })).toEqual([]);
    expect(screen("ibrutinib", {}, { childPugh: "C" })[0].severity).toBe("hold");
    expect(screen("ibrutinib", {}, { childPugh: "A" })[0].severity).toBe("warning");
  });

  it("distinguishes ULN, baseline and absolute bilirubin measurements", () => {
    expect(screen("docetaxel", {}, { bilirubinTimesUln: 1 })).toEqual([]);
    expect(screen("docetaxel", {}, { bilirubinTimesUln: 1.01 })[0].severity).toBe("hold");
    expect(screen("erlotinib", {}, { bilirubinTimesBaseline: 1.99 })).toEqual([]);
    expect(screen("erlotinib", {}, { bilirubinTimesBaseline: 2 })).toHaveLength(1);
    expect(screen("doxorubicin", {}, { bilirubinTimesBaseline: 2 })).toEqual([]);
    expect(screen("doxorubicin", {}, { bilirubinUmolL: 19 })).toEqual([]);
    for (const bilirubinUmolL of [20, 50, 85]) expect(screen("doxorubicin", {}, { bilirubinUmolL })).toHaveLength(1);
    const { full, lite } = screenRows("docetaxel", { hepaticFunction: ["adequate"] }, { bilirubinTimesUln: 2 });
    for (const rows of [full, lite]) expect(rows).toMatchObject([{
      gate: "docetaxel-hepatic", severity: "hold", dimension: "bilirubin", basis: expect.stringMatching(/conflicts.*adequate liver function/i),
    }]);
  });
});

describe("blood count floors", () => {
  for (const [id, rules] of Object.entries(organRulesLite.counts)) {
    for (const [dimension, { floor, hold }] of Object.entries(rules)) {
      it(`uses the strict ${dimension} floor for ${id}`, () => {
        const rows = screen(id, {}, { [dimension]: floor - 1 });
        expect(rows).toMatchObject([{ dimension, drugs: [id], severity: hold ? "hold" : "warning" }]);
        expect(screen(id, {}, { [dimension]: floor })).toEqual([]);
        expect(screen(id, {}, { [dimension]: floor + 1 })).toEqual([]);
        expect(screen(id)).toEqual([]);
      });
    }
  }
  it("requires a conclusive band and prefers a measured count", () => {
    expect(screen("talazoparib", { anc: ["below-1500"] })).toEqual([]);
    expect(screen("talazoparib", { anc: ["below-1000"], platelets: ["below-50000"] })).toHaveLength(2);
    expect(screen("talazoparib", { anc: ["below-1000"] }, { anc: 1000 })).toEqual([]);
    expect(screen("trifluridine-tipiracil", { anc: ["below-1500"] })).toHaveLength(1);
    expect(screen("trifluridine-tipiracil", { platelets: ["below-150000"] })).toEqual([]);
    expect(screen("trifluridine-tipiracil", { platelets: ["below-50000"] })).toHaveLength(1);
    expect(screen("niraparib", { platelets: ["below-150000"] })[0].severity).toBe("warning");
    expect(screen("osimertinib", {}, { anc: 0, platelets: 0 })).toEqual([]);
    expect(screen("osimertinib", {}, { anc: 0 }, [["talazoparib"], ["carboplatin"]])[0].severity).toBe("warning");
  });
});

describe("label neutrophil floors", () => {
  for (const drug of new Set(LABEL_ANC_FLOORS.filter(f => !f.when).map(f => f.drug))) {
    it(`uses the label's own baseline floor for ${drug}`, () => {
      const floors = LABEL_ANC_FLOORS.filter(f => f.drug === drug && !f.when);
      const top = floors[floors.length - 1];
      expect(screen(drug, {}, { anc: top.floor + 1 })).toEqual([]);
      expect(screen(drug, {}, { anc: top.floor })).toHaveLength(top.inclusive ? 1 : 0);
      for (const f of floors) {
        const rows = screen(drug, {}, { anc: f.floor - 1 });
        const first = floors.find(x => f.floor - 1 < x.floor || (x.inclusive && f.floor - 1 <= x.floor))!;
        expect(rows).toMatchObject([{ gate: `${drug}-anc`, dimension: "anc", drugs: [drug], severity: first.hold ? "hold" : "warning" }]);
      }
      expect(screen(drug)).toEqual([]);
      expect(screen(drug, { anc: ["below-1500"] })).toHaveLength(top.floor >= 1500 ? 1 : 0);
    });
  }

  it("holds gemcitabine below 500 and reviews it below 1,000, as the label's table does", () => {
    expect(screen("gemcitabine", {}, { anc: 400 })).toMatchObject([{ severity: "hold" }]);
    expect(screen("gemcitabine", {}, { anc: 800 })).toMatchObject([{ severity: "warning" }]);
    expect(screen("gemcitabine", {}, { anc: 1000 })).toEqual([]);
  });

  it("gives paclitaxel the lower floor only in AIDS-related Kaposi sarcoma", () => {
    expect(screen("paclitaxel", {}, { anc: 1200 })).toMatchObject([{ severity: "hold" }]);
    expect(screen("paclitaxel", { ksType: ["hiv-associated"] }, { anc: 1200 })).toEqual([]);
    expect(screen("paclitaxel", { ksType: ["hiv-associated"] }, { anc: 900 })).toMatchObject([{ severity: "hold" }]);
    expect(screen("paclitaxel", { ksType: ["hiv-associated", "classic"] }, { anc: 1200 })).toMatchObject([{ severity: "hold" }]);
  });
});

describe("methotrexate renal gate", () => {
  it("holds methotrexate under 30 mL/min and reviews it under 90", () => {
    const at = (n: number) => screen("methotrexate", {}, { creatinineClearanceMlMin: n });
    expect(at(25)).toMatchObject([{ gate: "methotrexate-renal", dimension: "renalFunction", severity: "hold" }]);
    expect(at(45)).toMatchObject([{ gate: "methotrexate-renal", severity: "warning" }]);
    expect(at(89)).toMatchObject([{ gate: "methotrexate-renal", severity: "warning" }]);
    expect(at(90)).toEqual([]);
    expect(screen("methotrexate", { renalFunction: ["crcl-under-30"] })).toMatchObject([{ severity: "hold" }]);
    expect(screen("methotrexate", { renalFunction: ["crcl-30-to-59"] })).toMatchObject([{ severity: "warning" }]);
    expect(screen("methotrexate", { renalFunction: ["crcl-60-or-higher"] })).toEqual([]);
  });
});

