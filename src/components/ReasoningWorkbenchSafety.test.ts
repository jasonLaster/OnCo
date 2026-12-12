import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { optionSituations } from "@/lib/reasoning/decision";
import { interventionKey } from "@/lib/reasoning/intervention";
import {
  ANTHRACYCLINES, CHECKPOINT_INHIBITORS, HER2_DIRECTED, ILD_HIGH_RISK_ADCS, NEUROTOXIC, REGIMEN_COMPONENTS, SAFETY_GATES, contraindicationAlertsFor, optionDrugs,
  safetyRegimens, unreadFactsFor,
} from "@/lib/reasoning/patient-safety";
import { unreadDimensionsLite } from "@/lib/reasoning/eligibility";
import { DIMENSIONS, type Situation } from "@/lib/reasoning/situation";
import {
  DRUG_LISTS_LITE, REGIMEN_COMPONENTS_LITE, SAFETY_GATES_LITE, SAFETY_TOGGLES, optionDrugsLite, safetyAlertsLite, safetyRegimensLite, safetyTogglesFor,
  type SafetyOptionLite,
} from "./ReasoningWorkbenchSafety";

/**
 * The profile filter's safety toggles are a browser copy of the engine's drug gates (patient-safety.ts). A copy drifts,
 * so every piece is held to the original here, and the alerts are compared with `contraindicationAlertsFor` on every
 * decision model for every value of every toggle.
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
  it("offers each toggle's dimension with exactly the schema's values", () => {
    for (const t of SAFETY_TOGGLES) {
      expect(t.values.map((v) => v.value), t.dimension).toEqual([...(DIMENSIONS as Record<string, readonly string[]>)[t.dimension]]);
    }
  });

  it("copies the drug lists, regimens and gates word for word", () => {
    expect(sorted(DRUG_LISTS_LITE.checkpoint)).toEqual(sorted(CHECKPOINT_INHIBITORS));
    expect(sorted(DRUG_LISTS_LITE.anthracyclines)).toEqual(sorted(ANTHRACYCLINES));
    expect(sorted(DRUG_LISTS_LITE.her2Directed)).toEqual(sorted(HER2_DIRECTED));
    expect(sorted(DRUG_LISTS_LITE.neurotoxic)).toEqual(sorted(NEUROTOXIC));
    expect(sorted(DRUG_LISTS_LITE.ildAdcs)).toEqual(sorted(ILD_HIGH_RISK_ADCS));
    expect(REGIMEN_COMPONENTS_LITE).toEqual(REGIMEN_COMPONENTS);
    for (const lite of SAFETY_GATES_LITE) {
      const gate = SAFETY_GATES.find((x) => x.id === lite.id)!;
      expect(gate, lite.id).toBeTruthy();
      expect({ dimension: lite.dimension, when: lite.when, basis: lite.basis }).toEqual({ dimension: gate.dimension, when: gate.when, basis: gate.basis });
    }
    // Every drug gate the engine has on a toggle's dimension is mirrored.
    const toggled = new Set(SAFETY_TOGGLES.map((t) => t.dimension));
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

  it("raises the alerts contraindicationAlertsFor raises, on every model, for every value of every toggle", () => {
    let fired = 0;
    for (const m of decisionModels) {
      const options = liteOptions(m);
      for (const t of SAFETY_TOGGLES) for (const { value } of t.values) {
        const patient = { ...m.situation, [t.dimension]: [value] } as Situation;
        const server = contraindicationAlertsFor(g, m, patient).filter((a) => GATES.has(a.gate as never))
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
      for (const t of SAFETY_TOGGLES) {
        const acting = SAFETY_GATES.filter((x) => x.dimension === t.dimension);
        const gives = m.options.some((o) => safetyRegimens(o).some((drugs) => acting.some((x) => x.match(drugs))));
        const patient = { ...m.situation, [t.dimension]: [t.values[t.values.length - 1].value] } as Situation;
        const unread = unreadFactsFor(m, patient, parents).map((f) => f.dimension as string);
        expect(unreadDimensionsLite(options.map((o) => o.branches as never), m.situation as never, patient as never, parents), `${m.id} ${t.dimension}`).toEqual(unread);
        expect(toggles.some((x) => x.dimension === t.dimension), `${m.id} ${t.dimension}`).toBe(gives && unread.includes(t.dimension));
      }
    }
    expect(shown).toBeGreaterThan(10);
  });
});
