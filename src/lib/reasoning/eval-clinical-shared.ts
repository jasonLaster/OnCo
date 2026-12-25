/**
 * Helpers the clinical safety evals share: `readSurfaces` (v15, v16) and `rechallengeProbe` (v17, v18). Each suite passes
 * its own `assess`, `packs` and observation helpers, so its error labels and pack checks stay its own.
 */
import { safetyAlertsLite } from "@/lib/reasoning/workbench-safety";
import { interventionKey, type ArgumentGraph } from "./argument";
import { projectCareState, type CareEvent } from "./care-timeline";
import { optionSituations, type DecisionModel, type DecisionOption } from "./decision";
import { strategyAlternatives } from "./intervention";
import { optionDrugs, optionProcedures, optionReads, readDimensions, safetyRegimens } from "./patient-safety";
import { radiotherapyItems } from "./reproductive-safety";
import { topicalDrugs } from "./safety-fitness";
import { evaluateCompiledRules, type CompiledOption, type CompiledSafetyPack } from "./safety-rules-compiled";
import type { Situation } from "./situation";
import type { BoardOptions } from "./tumor-board";

type Observation = { name: string; kind: "control" | "fixture"; pass: boolean; detail: string };
type Target = { model: DecisionModel; option: DecisionOption; patient: Situation };
type Input = BoardOptions & { patient: Situation };
type Finding = {
  gate: string; severity: string; drugs: readonly string[];
  dimension?: string; detail?: string; trigger?: { dimension?: string; metric?: string; values?: string[]; value?: string | number };
};
const key = (a: Finding) => [a.gate, a.severity, ...a.drugs].join("/");

/** One patient's alerts for one option on the board, in the browser mirror and from both compiled packs. */
export function readSurfaces<V extends { alerts: Finding[]; summary: object }>(
  g: ArgumentGraph, t: Target, input: Input, compiledPacks: { board: CompiledSafetyPack; release: CompiledSafetyPack },
  assess: (g: ArgumentGraph, t: Target, input: Input) => V,
  clean: (name: string, view: V, extra: boolean, detail: string) => Observation,
) {
  const { option, model } = t, { patient, atoms } = input, parents = g.cancerParents;
  const mirror = model.options.map(o => ({
    id: o.id, intervention: o.intervention.map(interventionKey), branches: optionSituations(o), coAdministered: o.coAdministered,
  }));
  const view = assess(g, t, input);
  const browser = safetyAlertsLite(mirror, model.situation, patient, parents, atoms).filter(a => a.option === option.id);
  const alerts: Record<string, Finding[]> = { board: view.alerts, browser };
  const compiled: CompiledOption = {
    id: option.id, drugs: optionDrugs(option), regimens: safetyRegimens(option), topical: topicalDrugs(option), procedures: optionProcedures(option),
    radiotherapy: radiotherapyItems(option.intervention.map(interventionKey)), alternatives: strategyAlternatives(option.intervention),
    reads: [...optionReads(option, parents)], modelReads: [...readDimensions(model, parents)], modelCancer: model.situation.cancer,
  };
  const { cancer, ...facts } = patient, lineage: string[] = [];
  for (let id: string | undefined = cancer; id && !lineage.includes(id); id = parents.get(id)) lineage.push(id);
  alerts.compiled = evaluateCompiledRules(compiled, { facts, atoms, lineage }, compiledPacks.board);
  alerts.manifest = evaluateCompiledRules(compiled, { facts, atoms, lineage }, compiledPacks.release);
  const detail = JSON.stringify({ ...view.summary, surfaces: Object.fromEntries(
    Object.entries(alerts).map(([s, a]) => [s, a.map(key)])) });
  const clear = (name: string) => clean(name, view, Object.values(alerts).every(a => !a.length), detail);
  return { view, alerts, clear, detail };
}

/** An event known on the day it happened. */
export const at = (id: string, effectiveAt: string) => ({ id, effectiveAt, knownAt: effectiveAt });
/** Keep the clinical date fixed while advancing the knowledge date. */
export const replay = (events: CareEvent[], asOfKnown = "2026-06-01") => projectCareState(events, { asOfClinical: "2026-06-01", asOfKnown });

/** Rechallenge after a resolved toxicity: clear before it was known and at grade 1, blocked at the stated grade. */
export function rechallengeProbe<P, S extends { clear: (name: string) => Observation; detail: string }>(suite: {
  exposure: (t: Target, drug: string) => void;
  packs: (g: ArgumentGraph) => P;
  surfaces: (g: ArgumentGraph, t: Target, input: Input, packs: P) => S;
  across: (name: string, s: S, requirements: { drug: string; reason: RegExp; severity: "block" }[]) => Observation[];
  fixture: (name: string, pass: boolean, detail: string) => Observation;
  requireFixture: (ok: unknown, id: string) => void;
}) {
  const { exposure, packs, surfaces, across, fixture, requireFixture } = suite;
  return (g: ArgumentGraph, t: Target, drug: string, term: string, grade: number, reason: RegExp): Observation[] => {
    exposure(t, drug);
    const pk = packs(g);
    const read = (toxicity: string, level: number, asOfKnown = "2026-06-01") => {
      const input = replay([
        { ...at("start", "2025-01-01"), kind: "treatment-start", drugs: [drug], line: 1 },
        { ...at("tox", "2025-05-31"), knownAt: "2025-06-10", kind: "toxicity", toxicity, grade: level, drugId: drug, resolved: true },
        { ...at("stop", "2025-06-01"), kind: "treatment-stop", startEventId: "start", reason: "planned-completion", lastDoseDate: "2025-06-01" },
      ], asOfKnown).toPatientInput(t.patient);
      const history = input.timeline.toxicityHistory;
      requireFixture(input.priorDrugs?.includes(drug) && (asOfKnown < "2025-06-10" ? !history.length :
        history.length === 1 && history.some(e => e.effectiveAt === "2025-05-31" && e.rawTerm === toxicity &&
          e.grade === level && e.drugId === drug && e.resolved === true)), drug + " " + toxicity);
      return surfaces(g, t, input, pk);
    };
    const name = drug + " resolved grade " + grade + " " + term;
    const challenge = read(term, grade);
    const checks = across(name, challenge, [{ drug, reason, severity: "block" }]);
    // Keep the audit's two observations. A board block must also survive all three pack projections.
    const board = checks.slice(0, -1), plan = checks[checks.length - 1];
    return [
      read(term, grade, "2025-06-09").clear(drug + " before " + term + " was known"),
      read("rash", 1).clear(drug + " resolved grade 1 rash"),
      fixture(name + " on board", board.every(o => o.pass), challenge.detail),
      plan,
    ];
  };
}
