/** Local, append-only care history. No persistence, transport, or wall clock. */
import { z } from "zod";
import { regimens } from "@/data/regimens";
import type { ArgumentGraph } from "./argument";
import { argumentGraphAsOf, asOfYear, type AsOf } from "./as-of";
import { HER2_DIMENSIONS, resolveHer2Reflex, type DecisionModel } from "./decision";
import {
  drugClassesOf, EITHER_OR_STRATEGIES, payloadClassOf, STRATEGY_COMPONENTS, type PriorLine,
} from "./intervention";
import { ANTHRACYCLINES, ASSAY_NEGATIVE_VALUES, REGIMEN_COMPONENTS, type SafetyAlert } from "./patient-safety";
import { gradeClaim } from "./reasoner";
import { DIMENSIONS, SituationSchema, type Dimension, type Situation } from "./situation";
import { tumorBoard, type BoardOptions, type TumorBoardAssessment } from "./tumor-board";

const text = z.string().trim().min(1);
const date = z.iso.date();
const count = z.number().int().nonnegative();
const drugId = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const drugs = z.array(drugId).min(1);
const dose = z.number().nonnegative();
// A scalar is unambiguous only for one drug. Combinations record amounts by component.
const amount = z.union([dose, z.record(drugId, dose)]);
const facts = z.record(text, text).refine(entries => Object.entries(entries).every(([key, value]) =>
  Object.hasOwn(DIMENSIONS, key) && (DIMENSIONS[key as Dimension] as readonly string[]).includes(value)),
  "Use a named Situation dimension and one of its values");
const base = { id: text, effectiveAt: date, knownAt: date, supersedesEventId: text.optional() };
const specimen = z.enum(["tissue", "plasma-ctdna"]);
const assay = { assay: text.optional(), clone: text.optional(), method: text.optional() };
const stopReason = z.enum(["progression", "intolerance", "planned-completion", "patient-preference", "other"]);

export const CareEventSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    ...base, kind: z.literal("observation"), metric: text, value: z.number().nonnegative(), unit: text,
    categorical: text.optional(), specimen: specimen.optional(), ...assay,
  }),
  z.strictObject({
    ...base, kind: z.literal("diagnosis"), cancerId: drugId, stage: z.enum(DIMENSIONS.clinicalStage).optional(),
    histology: text.optional(), facts: facts.optional(), biomarkers: facts.optional(),
  }),
  z.strictObject({
    ...base, kind: z.literal("specimen"), specimen, site: text, ...assay, findings: facts,
    equivocal: z.boolean().optional(), reflexStatus: z.enum(["pending", "complete"]).optional(),
  }),
  z.strictObject({
    ...base, kind: z.literal("treatment-start"), regimenId: drugId.optional(), drugs: drugs.optional(),
    line: count.positive().optional(), intent: text.optional(), plannedCycles: count.positive().optional(),
    dosePerCycleMgPerM2: amount.optional(), dosePerCycleUnits: amount.optional(),
  }).refine(e => e.regimenId || e.drugs, "A course needs a regimen or drugs"),
  z.strictObject({
    ...base, kind: z.literal("treatment-stop"), startEventId: text.optional(), drugs: drugs.optional(),
    reason: stopReason, cyclesCompleted: count.optional(), cumulativeDoseMgPerM2: amount.optional(),
    cumulativeDoseUnits: amount.optional(), lastDoseDate: date.optional(),
  }).refine(e => e.startEventId || e.drugs, "A stop needs a startEventId or drugs")
    .refine(e => !e.lastDoseDate || e.lastDoseDate <= e.effectiveAt, "Last dose follows stop"),
  z.strictObject({
    ...base, kind: z.literal("response"), response: z.enum(["pcr", "residual", "cr", "pr", "sd"]), facts: facts.optional(),
  }),
  z.strictObject({
    ...base, kind: z.literal("progression"), sites: z.array(text).min(1), resistanceMutation: text.optional(), facts: facts.optional(),
  }),
  z.strictObject({
    ...base, kind: z.literal("toxicity"), toxicity: text, grade: count.max(5), resolved: z.boolean().optional(),
  }),
  z.strictObject({
    ...base, kind: z.literal("procedure"), procedure: text, margins: text.optional(), nodes: count.optional(), facts: facts.optional(),
  }),
  z.strictObject({
    ...base, kind: z.literal("radiotherapy-field"), site: text, totalGy: dose, fractions: count.positive(), endDate: date.optional(),
  }).refine(e => !e.endDate || e.endDate >= e.effectiveAt, "Radiotherapy ends before it starts"),
  z.strictObject({
    ...base, kind: z.literal("comorbidity-or-context"),
    context: z.enum(["pregnancy", "anticoagulation", "hbv", "autoimmune", "varices", "comedication"]),
    value: text, drugId: drugId.optional(), drugClass: text.optional(),
  }),
  z.strictObject({ ...base, kind: z.literal("retraction"), supersedesEventId: text, reason: text }),
]);
export type CareEvent = z.infer<typeof CareEventSchema>;
type EventOf<K extends CareEvent["kind"]> = Extract<CareEvent, { kind: K }>;
const querySchema = z.strictObject({
  asOfClinical: date, asOfKnown: date.optional(), staleObservationDays: count.default(30),
});
export type CareQuery = z.input<typeof querySchema>;
type Query = z.output<typeof querySchema>;

const days = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86_400_000;
function months(from: string, to: string) {
  const a = new Date(from), b = new Date(to);
  const delta = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth();
  const end = new Date(Date.UTC(b.getUTCFullYear(), b.getUTCMonth() + 1, 0)).getUTCDate();
  return delta - Number(b.getUTCDate() < Math.min(a.getUTCDate(), end));
}

// Validate the whole log, including hidden records. A correction replaces a version, never a sibling.
function history(events: readonly CareEvent[]) {
  const log = events.map(e => CareEventSchema.parse(e));
  const index = new Map(log.map(e => [e.id, e]));
  if (index.size !== log.length) throw new Error("Duplicate care event id");
  const roots = new Map<string, string>();
  const children = new Set<string>();
  for (const event of log) {
    const path = new Set<string>();
    let cursor = event;
    while (cursor.supersedesEventId && !roots.has(cursor.id)) {
      if (path.has(cursor.id)) throw new Error(`Correction cycle at ${cursor.id}`);
      path.add(cursor.id);
      const prior = index.get(cursor.supersedesEventId);
      if (!prior) throw new Error(`Dangling supersedesEventId at ${cursor.id}`);
      cursor = prior;
    }
    const root = roots.get(cursor.id) ?? cursor.id;
    for (const id of path) roots.set(id, root);
    roots.set(event.id, root);
    if (event.supersedesEventId) {
      if (children.has(event.supersedesEventId)) throw new Error(`Forked correction at ${event.supersedesEventId}`);
      children.add(event.supersedesEventId);
    }
    if (event.kind === "treatment-stop" && event.startEventId && index.get(event.startEventId)?.kind !== "treatment-start")
      throw new Error(`Invalid startEventId at ${event.id}`);
  }
  return { log, index, roots };
}
type History = ReturnType<typeof history>;

const eventOrder = (a: CareEvent, b: CareEvent) =>
  a.effectiveAt.localeCompare(b.effectiveAt) || a.knownAt.localeCompare(b.knownAt) || a.id.localeCompare(b.id);

// A visible grandchild also supersedes its grandparent when an intervening correction moved the clinical date.
function visibleHeads(h: History, q: Query) {
  const visible = h.log.filter(e => e.effectiveAt <= q.asOfClinical && e.knownAt <= (q.asOfKnown ?? q.asOfClinical));
  const hidden = new Set<string>();
  for (const e of visible) {
    let prev = e.supersedesEventId;
    while (prev && !hidden.has(prev)) {
      hidden.add(prev);
      prev = h.index.get(prev)?.supersedesEventId;
    }
  }
  return visible.filter(e => !hidden.has(e.id)).sort(eventOrder);
}

type Start = EventOf<"treatment-start">;
type Stop = EventOf<"treatment-stop">;
type Course = { drug: string; start?: Start; stop?: Stop };
function components(start: Start) {
  // Explicit components are the actual medicines given. Never assign every alternative to the patient.
  if (start.drugs) return [...new Set(start.drugs)];
  const id = start.regimenId!;
  // These corpus regimens have fixed components. Never import a protocol dose as a delivered dose.
  const fixed = ["r-chop", "pola-r-chp", "r-ice", "abvd", "bep"].includes(id)
    ? regimens.find(r => r.id === id)?.components.map(c => c.drugId) : undefined;
  const expanded = REGIMEN_COMPONENTS[id] ?? STRATEGY_COMPONENTS[id] ?? fixed;
  if (!Array.isArray(expanded) || expanded.some(d => !d) || EITHER_OR_STRATEGIES.includes(id) || id === "cytarabine-7-3")
    throw new Error(`Specify administered drugs for regimen ${id}`);
  return expanded.map(d => d!);
}

function courses(events: CareEvent[], roots: Map<string, string>) {
  const rows: Course[] = events.flatMap(e => e.kind === "treatment-start" ? components(e).map(drug => ({ drug, start: e })) : []);
  for (const stop of events) {
    if (stop.kind !== "treatment-stop") continue;
    const startRoot = stop.startEventId && roots.get(stop.startEventId);
    const available = rows.filter(c => c.start && !c.stop && c.start.effectiveAt <= stop.effectiveAt &&
      (!startRoot || roots.get(c.start.id) === startRoot));
    // A delayed or retracted start cannot supply hidden drug names.
    if (startRoot && !available.length) {
      if (rows.some(c => c.start && roots.get(c.start.id) === startRoot))
        throw new Error(`Stop outside active course at ${stop.id}`);
      if (!stop.drugs) continue;
    }
    for (const drug of new Set(stop.drugs ?? available.map(c => c.drug))) {
      const matches = available.filter(c => c.drug === drug);
      if (matches.length > 1) throw new Error(`Ambiguous stop at ${stop.id}, specify startEventId`);
      if (stop.startEventId && available.length && !matches.length) throw new Error(`Drug outside course at ${stop.id}`);
      const row = matches[0];
      if (!row) rows.push({ drug, stop });
      else {
        if (stop.lastDoseDate && stop.lastDoseDate < row.start!.effectiveAt) throw new Error(`Dose before start at ${stop.id}`);
        row.stop = stop;
      }
    }
  }
  return rows;
}

type DoseTotal = {
  unit: "mg/m²" | "units";
  total: number | "unknown";
  knownSubtotal: number;
  unknownCourseIds: string[];
};

function exposures(rows: Course[], at: string) {
  const totals = new Map<string, DoseTotal>();
  const priorExposures = rows.flatMap(({ drug, start, stop }) => {
    if (!stop) return [];
    const read = (value: z.infer<typeof amount> | undefined, course: Start | Stop) => {
      if (typeof value !== "number") return value?.[drug];
      if (rows.filter(r => r.start === course || r.stop === course).length > 1)
        throw new Error(`Specify doses by drug at ${course.id}`);
      return value;
    };
    const mg = read(stop.cumulativeDoseMgPerM2, stop);
    const units = read(stop.cumulativeDoseUnits, stop);
    const perMg = start && read(start.dosePerCycleMgPerM2, start);
    const perUnits = start && read(start.dosePerCycleUnits, start);
    const usesUnits = units !== undefined || perUnits !== undefined || drug === "bleomycin";
    const unit: DoseTotal["unit"] = usesUnits ? "units" : "mg/m²";
    const previous = totals.get(drug);
    if ((usesUnits && (mg !== undefined || perMg !== undefined || drug === "cisplatin" || ANTHRACYCLINES.includes(drug))) ||
        (previous && previous.unit !== unit)) throw new Error(`Inconsistent dose units for ${drug}`);
    const perCycle = perMg ?? perUnits;
    const value = mg ?? units ?? (perCycle !== undefined && stop.cyclesCompleted !== undefined
      ? perCycle * stop.cyclesCompleted : undefined);
    const total: DoseTotal = previous ?? { unit, total: "unknown", knownSubtotal: 0, unknownCourseIds: [] };
    if (value === undefined) total.unknownCourseIds.push(stop.id);
    else total.knownSubtotal += value;
    total.total = total.unknownCourseIds.length ? "unknown" : total.knownSubtotal;
    totals.set(drug, total);
    // A stop is dated to the last administration unless an earlier last dose is explicitly supplied.
    const lastDoseDate = stop.lastDoseDate ?? stop.effectiveAt;
    const classes = drugClassesOf(drug);
    if (ANTHRACYCLINES.includes(drug)) classes.push("anthracycline");
    return [{
      drug, classes, payload: payloadClassOf(drug), startEventId: start?.id, stopEventId: stop.id,
      line: start?.line, stopReason: stop.reason, classExhausted: stop.reason === "progression",
      lastDoseDate, treatmentFreeIntervalDays: days(lastDoseDate, at), treatmentFreeIntervalMonths: months(lastDoseDate, at),
      dose: value ?? "unknown" as const, unit,
    }];
  });
  return { priorExposures, cumulativeDoses: Object.fromEntries(totals) };
}

type Observation = EventOf<"observation">;
type Conflict = { metric: string; effectiveAt: string; eventIds: string[] };
type Atoms = Record<string, string | number>;
type PatientFacts = Record<string, string[] | undefined>;
type Reading = { event: CareEvent; value: string; pending?: boolean };

// Never let a tie-break on id or report time choose a side in an unresolved disagreement.
function measurements(events: CareEvent[], q: Query) {
  const byMetric = new Map<string, Reading[]>();
  const conflictingObservations: Conflict[] = [];
  const latest = new Map<string, Observation & { stale: boolean }>();
  const currentFacts = new Map<string, string | undefined>();
  function add(metric: string, event: CareEvent, value: string, pending = false) {
    const group = byMetric.get(metric) ?? [];
    if (group.length && group[0].event.effectiveAt !== event.effectiveAt) group.length = 0;
    group.push({ event, value, pending });
    byMetric.set(metric, group);
  }
  for (const e of events) {
    if (e.kind === "observation") {
      add(e.metric, e, JSON.stringify([e.value, e.unit, e.categorical]));
      continue;
    }
    if (e.kind === "diagnosis") {
      if (e.stage) add("clinicalStage", e, e.stage);
      // Histology is cancer-specific. Keep free text in the event, project only exact corpus values.
      const histology = e.cancerId + "Histology";
      if (e.histology && Object.hasOwn(DIMENSIONS, histology) &&
          (DIMENSIONS[histology as Dimension] as readonly string[]).includes(e.histology))
        add(histology, e, e.histology);
      for (const [key, value] of Object.entries(e.biomarkers ?? {})) add(key, e, value);
    }
    if (e.kind === "specimen") {
      const pending = e.equivocal || e.reflexStatus === "pending";
      for (const [key, value] of Object.entries(e.findings)) {
        const negativePlasma = e.specimen === "plasma-ctdna" && ASSAY_NEGATIVE_VALUES[key as Dimension] === value;
        add(key, e, value, pending || negativePlasma);
      }
      if (e.clone && DIMENSIONS.pdl1Assay.some(c => c === e.clone!.toLowerCase())) add("pdl1Assay", e, e.clone.toLowerCase());
    }
    if ("facts" in e) for (const [key, value] of Object.entries(e.facts ?? {})) add(key, e, value);
    if (e.kind === "response" && !e.facts?.pathologicResponse) {
      if (e.response === "pcr" || e.response === "residual")
        add("pathologicResponse", e, e.response === "pcr" ? "pcr" : "residual-class-not-stated");
    }
  }
  for (const [metric, group] of byMetric) {
    const { event, value } = group[group.length - 1];
    if (new Set(group.map(r => r.value)).size > 1) {
      conflictingObservations.push({ metric, effectiveAt: event.effectiveAt, eventIds: group.map(r => r.event.id) });
      currentFacts.set(metric, undefined);
    } else if (event.kind === "observation") {
      latest.set(metric, { ...event, stale: days(event.effectiveAt, q.asOfClinical) > q.staleObservationDays });
    } else currentFacts.set(metric, group.every(r => r.pending) ? undefined : value);
  }
  return { latestObservations: Object.fromEntries(latest), conflictingObservations, currentFacts };
}

// The board reads some quantities as measurements and some as bands. Keep its units and its distinct scales.
const observationDimensions: Record<string, Dimension> = {
  crcl: "renalFunction", lvef: "cardiacFunction", ecog: "performanceStatus", qtc: "baselineQtc",
  childPugh: "childPugh", anc: "anc", platelets: "platelets",
};
function applyObservation(e: Observation, patient: PatientFacts, atoms: Atoms) {
  const { metric, value: n, unit } = e;
  const requireUnit = (...allowed: string[]) => {
    if (!allowed.includes(unit)) throw new Error(`Unsupported unit for ${metric}: ${unit}`);
  };
  switch (metric) {
    case "crcl":
      requireUnit("mL/min");
      atoms.creatinineClearanceMlMin = n;
      patient.renalFunction = [n < 30 ? "crcl-under-30" : n < 60 ? "crcl-30-to-59" : "crcl-60-or-higher"];
      break;
    case "egfr":
      requireUnit("mL/min/1.73m²", "mL/min/1.73 m²", "mL/min/1.73m2");
      atoms.egfr = n;
      break;
    case "lvef":
      requireUnit("%");
      atoms.lvefPercent = n;
      patient.cardiacFunction = [n < 50 ? "lvef-reduced" : "lvef-preserved"];
      break;
    case "qtc":
      requireUnit("ms");
      atoms.qtcMs = n;
      break;
    case "anc": case "platelets":
      requireUnit("/µL", "/uL", "cells/µL", "cells/uL", "10^9/L", "×10^9/L");
      atoms[metric] = unit.endsWith("10^9/L") ? n * 1000 : n;
      break;
    case "bilirubin":
      requireUnit("µmol/L", "umol/L", "×ULN", "xULN", "×baseline", "mg/dL");
      atoms[unit.endsWith("ULN") ? "bilirubinTimesUln" : unit === "×baseline" ? "bilirubinTimesBaseline"
        : unit === "mg/dL" ? "bilirubinMgDl" : "bilirubinUmolL"] = n;
      break;
    case "ecog":
      if (!Number.isInteger(n) || n < 0 || n > 4) throw new Error("Invalid ECOG");
      atoms.ecogScore = n;
      patient.performanceStatus = [n <= 1 ? "0-1" : n === 2 ? "2" : "3-4"];
      break;
    case "childPugh": {
      const category = e.categorical?.toLowerCase();
      if (category && ["a", "b", "b7", "b8-9", "c"].includes(category)) {
        atoms.childPugh = category[0].toUpperCase();
        patient.childPugh = category === "b" ? ["b7", "b8-9"] : [category];
      }
      atoms.childPughScore = n;
      break;
    }
    case "weight":
      requireUnit("kg");
      atoms.weightKg = n;
      break;
    default:
      // Only explicitly mapped quantities can become decision atoms.
      if (e.categorical && Object.hasOwn(DIMENSIONS, metric)) patient[metric] = [e.categorical];
  }
}

const contextKeys = {
  pregnancy: "pregnancyStatus", anticoagulation: "anticoagulation", hbv: "hbvStatus",
  autoimmune: "immuneHistory", varices: "varicesBleedingRisk",
} as const;
const outcomes = { progression: "progressed", intolerance: "intolerant", "planned-completion": "completed" } as const;
function treatmentInput(events: CareEvent[], rows: Course[], { priorExposures, cumulativeDoses }: ReturnType<typeof exposures>, atoms: Atoms): BoardOptions {
  if (!rows.length) return { atoms }; // An empty log does not establish treatment-naive status.
  for (const [drug, key] of [["doxorubicin", "priorDoxorubicinMgM2"], ["cisplatin", "priorCisplatinMgM2"], ["bleomycin", "priorBleomycinUnits"]]) {
    const total = cumulativeDoses[drug]?.total;
    if (typeof total === "number") atoms[key] = total;
  }
  const priorDrugs = [...new Set(rows.map(c => c.drug))];
  const priorLines: PriorLine[] = [];
  for (const { drug, start, stop } of rows) {
    if (stop?.reason === "patient-preference" || stop?.reason === "other") continue;
    priorLines.push({ drug, line: start?.line, outcome: stop ? outcomes[stop.reason] : "ongoing" });
  }
  const options: BoardOptions = { atoms, priorDrugs };
  // There is no "unknown outcome" PriorLine. Do not relabel a stopped course as ongoing or completed.
  if (priorLines.length) options.priorLines = priorLines;
  // The existing board describes these intervals as time to recurrence. Never turn elapsed
  // time at a routine visit into a relapse, or attribute one course's interval to another.
  const lastDates = new Set(priorExposures.map(e => e.lastDoseDate));
  if (priorExposures.length === rows.length && lastDates.size === 1) {
    const last = priorExposures[0].lastDoseDate;
    const progression = events.find(e => e.kind === "progression" && e.effectiveAt >= last);
    if (priorExposures.every(e => e.classExhausted)) options.treatmentFreeInterval = "on-treatment";
    else if (progression) {
      const interval = months(last, progression.effectiveAt);
      atoms.monthsSinceLastDose = interval;
      if (priorExposures.some(e => e.classes.includes("platinum"))) atoms.platinumFreeMonths = interval;
      options.treatmentFreeInterval = interval < 12 ? "under-12-months" : "12-months-or-more";
    }
  }
  return options;
}

function project(h: History, q: Query, heads: CareEvent[]) {
  const events = heads.filter(e => e.kind !== "retraction");
  const rows = courses(events, h.roots);
  const exposure = exposures(rows, q.asOfClinical);
  const { latestObservations, conflictingObservations, currentFacts } = measurements(events, q);
  const medicines = new Map<string, EventOf<"comorbidity-or-context">>();
  for (const e of events) {
    if (e.kind === "comorbidity-or-context" && e.context === "comedication") {
      const key = e.drugId ?? e.drugClass;
      if (!key) throw new Error("A comedication needs a drugId or drugClass");
      if (e.value === "stopped" || e.value === "none") medicines.delete(key);
      else medicines.set(key, e);
    }
  }
  const activeMedicines = [...new Set([
    ...rows.filter(c => !c.stop).map(c => c.drug),
    ...[...medicines.values()].flatMap(e => e.drugId ? [e.drugId] : []),
  ])].sort();
  const radiotherapyFields = events.flatMap(e => {
    if (e.kind !== "radiotherapy-field") return [];
    // A dated single fraction is complete that day. A missing multi-fraction end is unresolved.
    const end = e.endDate ?? (e.fractions === 1 ? e.effectiveAt : undefined);
    const active = end ? end >= q.asOfClinical : e.effectiveAt === q.asOfClinical ? true : undefined;
    return [{ ...e, active }];
  });

  function toPatientInput(baseSituation: Situation) {
    const patient: PatientFacts = {};
    let cancer = baseSituation.cancer;
    const atoms: Atoms = {};
    for (const [key, value] of Object.entries(baseSituation)) if (Array.isArray(value)) patient[key] = value;
    for (const e of events) {
      if (e.kind === "diagnosis") cancer = e.cancerId;
      if (e.kind === "toxicity") {
        if (e.toxicity === "ild") {
          patient.priorIld = ["history-of-ild"];
          atoms.interstitialLungDisease = e.resolved ? "history" : "active";
        }
        if (e.toxicity === "neuropathy") {
          if (e.resolved) {
            delete patient.baselineNeuropathy;
            delete atoms.neuropathyGrade;
          } else {
            patient.baselineNeuropathy = [e.grade >= 2 ? "grade-2-or-higher" : "none-or-grade-1"];
            atoms.neuropathyGrade = e.grade;
          }
        }
      }
      if (e.kind === "comorbidity-or-context" && e.context !== "comedication") patient[contextKeys[e.context]] = [e.value];
      if (e.kind === "specimen") {
        if (e.specimen === "tissue") patient.specimenSource = ["tissue"];
        else delete patient.specimenSource;
        if (e.reflexStatus === "complete") delete patient.her2Reflex;
        if (e.reflexStatus === "pending" && Object.keys(e.findings).some(k => HER2_DIMENSIONS.some(d => d === k)) &&
            e.assay === "ihc-2+") patient.her2Reflex = ["ihc-2-pending-ish"];
      }
    }
    for (const e of medicines.values()) {
      if (e.drugClass && Object.hasOwn(DIMENSIONS, e.drugClass)) patient[e.drugClass] = [e.value];
    }
    for (const [key, value] of currentFacts) {
      if (value === undefined) {
        delete patient[key];
        if (Object.hasOwn(observationDimensions, key)) delete patient[observationDimensions[key]];
      } else patient[key] = [value];
    }
    for (const e of Object.values(latestObservations)) {
      if (Object.hasOwn(observationDimensions, e.metric)) delete patient[observationDimensions[e.metric]];
      if (!e.stale) applyObservation(e, patient, atoms);
    }
    const options = treatmentInput(events, rows, exposure, atoms);
    return { ...options, atoms, patient: resolveHer2Reflex(SituationSchema.parse({ cancer, ...patient }), atoms) };
  }
  return {
    events, activeMedicines, ...exposure, latestObservations, conflictingObservations, radiotherapyFields,
    progressions: events.filter(e => e.kind === "progression"), toPatientInput,
  };
}

export function projectCareState(events: readonly CareEvent[], query: CareQuery) {
  const h = history(events), q = querySchema.parse(query);
  return project(h, q, visibleHeads(h, q));
}

export type CareState = ReturnType<typeof projectCareState>;
export type PatientInput = ReturnType<CareState["toPatientInput"]>;
function assess(g: ArgumentGraph, model: DecisionModel, { patient, ...options }: PatientInput) {
  return tumorBoard(g, model, patient, options);
}

const alertKey = (a: SafetyAlert) => JSON.stringify([a.option, a.gate, a.severity, a.dimension, [...a.drugs].sort()]);
function boardChanges(before: TumorBoardAssessment, after: TumorBoardAssessment) {
  const old = new Map(before.options.map(o => [o.id, o]));
  const entering = (status: "applies" | "ineligible") => after.options
    .filter(o => old.has(o.id) && o.eligibility === status && old.get(o.id)?.eligibility !== status).map(o => o.id);
  // Also read per-option alerts: a measured exclusion can close an option before the ranking step.
  const a = before.options.flatMap(o => o.safety), b = after.options.flatMap(o => o.safety);
  const previous = new Set(a.map(alertKey)), current = new Set(b.map(alertKey));
  const added = b.filter(alert => !previous.has(alertKey(alert)));
  return {
    before, after, newlyEligible: entering("applies"), newlyIneligible: entering("ineligible"),
    newlyContraindicated: added.filter(a => a.severity === "contraindicated"),
    newlyHeld: added.filter(a => a.severity === "hold"),
    newlyWarned: added.filter(a => a.severity === "warning"),
    resolvedAlerts: a.filter(alert => !current.has(alertKey(alert))),
  };
}

// Compare board decisions, not incidental changes to input values, prose or unread history.
function decisions(board: TumorBoardAssessment) {
  return new Map(board.options.map(o => [o.id, JSON.stringify([
    o.eligibility, o.verdict, o.applies, o.safety.map(alertKey).sort(), o.missingDimensions,
    o.rechallenge.map(r => [r.prior, r.status]), o.caveats.map(c => c.kind), o.dominatedBy,
  ])]));
}

/** Fixed edition. Re-evaluate changed event chains one at a time to distinguish drivers from coincident events. */
export function diffCareVisits(
  events: readonly CareEvent[], visitA: CareQuery, visitB: CareQuery, model: DecisionModel, g: ArgumentGraph,
) {
  const h = history(events);
  const root = (e: CareEvent) => h.roots.get(e.id)!;
  const evaluate = (q: Query, heads: CareEvent[]) => {
    // A model's overall population is not evidence that this patient has any of its attributes.
    const state = project(h, q, heads);
    const board = assess(g, model, state.toPatientInput({ cancer: model.situation.cancer }));
    return { q, heads, state, board, result: decisions(board) };
  };
  const visit = (query: CareQuery) => {
    const q = querySchema.parse(query);
    return evaluate(q, visibleHeads(h, q));
  };
  const a = visit(visitA), b = visit(visitB);
  const drivers = new Map<string, CareEvent>();
  function testChanges(from: typeof a, to: typeof b) {
    const changed = [...new Set([...from.result.keys(), ...to.result.keys()])]
      .filter(id => from.result.get(id) !== to.result.get(id));
    if (!changed.length) return;
    const old = new Map(from.heads.map(e => [root(e), e]));
    for (const e of to.heads) {
      const earlier = old.get(root(e));
      if (earlier?.id === e.id) {
        // A clock crossing the freshness boundary can change a visit even without an appended event.
        if (e.kind !== "observation" || to.state.latestObservations[e.metric]?.id !== e.id ||
            from.state.latestObservations[e.metric]?.id !== e.id || to.state.latestObservations[e.metric].stale ||
            !from.state.latestObservations[e.metric].stale) continue;
      } else if (earlier) {
        // Test only the replacing version, including an explicit retraction.
        let parent = earlier.supersedesEventId;
        while (parent && parent !== e.id) parent = h.index.get(parent)?.supersedesEventId;
        if (parent === e.id) continue;
      }
      const without = to.heads.filter(x => x !== e);
      if (earlier && earlier.id !== e.id) {
        without.push(earlier);
        without.sort(eventOrder);
      }
      const alternate = evaluate(to.q, without);
      if (changed.some(id => alternate.result.get(id) !== to.result.get(id))) drivers.set(e.id, e);
    }
  }
  testChanges(a, b);
  testChanges(b, a);
  return { ...boardChanges(a.board, b.board), drivingEvents: [...drivers.values()].sort(eventOrder) };
}

function evidence(g: ArgumentGraph, id: string) {
  const claim = g.claims.get(id)!;
  return {
    tier: gradeClaim(g, id).tier,
    results: claim.evidence.flatMap(l => l.result && g.results.has(l.result) ? [l.result] : []).sort(),
    doubts: g.doubts(claim).map(d => [d.key, d.status]),
    defeaters: g.defeatersOn(id).map(d => [d.id, d.status]),
  };
}

/** Fixed patient. The graph dates evidence to publication year, retaining today's decision questions. */
export function replayLiteratureShift(
  events: readonly CareEvent[], visit: CareQuery, model: DecisionModel, g: ArgumentGraph, dateA: AsOf, dateB: AsOf,
) {
  const input = projectCareState(events, visit).toPatientInput({ cancer: model.situation.cancer });
  const a = argumentGraphAsOf(g, dateA), b = argumentGraphAsOf(g, dateB);
  const before = assess(a, model, input), after = assess(b, model, input);
  const claimsFor = (option: DecisionModel["options"][number]) => [...new Set(
    [...option.argumentsFor, ...option.argumentsAgainst].map(arg => arg.claim).concat(option.uncertainties)
      .flatMap(id => [id, ...g.premisesOf(id)]),
  )];
  const claims = new Set(model.options.flatMap(claimsFor));
  const changedClaims = [...claims].filter(id => g.claims.has(id)).flatMap(claim => {
    const before = evidence(a, claim), after = evidence(b, claim);
    return JSON.stringify(before) === JSON.stringify(after) ? [] : [{ claim, before, after }];
  });
  const changed = new Set(changedClaims.map(c => c.claim));
  const changedOptions = model.options.flatMap(option => {
    const old = before.options.find(o => o.id === option.id), current = after.options.find(o => o.id === option.id);
    const claims = claimsFor(option).filter(id => changed.has(id));
    return claims.length || JSON.stringify(old) !== JSON.stringify(current)
      ? [{ option: option.id, claims, before: old, after: current }] : [];
  });
  return {
    input, yearA: asOfYear(dateA), yearB: asOfYear(dateB), ...boardChanges(before, after),
    changedClaims, changedOptions, changedGrades: changedClaims.filter(c => c.before.tier !== c.after.tier),
    drivingEvents: [] as CareEvent[],
  };
}
