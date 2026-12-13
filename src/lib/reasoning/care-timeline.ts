/** Local, append-only care history. No persistence, transport, or wall clock. */
import { z } from "zod";
import { ANTHRACYCLINE_CUMULATIVE_ATOMS, CISPLATIN_CUMULATIVE_REVIEW_MG_M2, MEDIASTINAL_BASIS } from "@/components/ReasoningWorkbenchSafety";
import { DDI_LITE } from "@/components/ReasoningWorkbenchSafetyDdi";
import { regimens } from "@/data/regimens";
import type { ArgumentGraph } from "./argument";
import { argumentGraphAsOf, asOfYear, type AsOf } from "./as-of";
import { HER2_DIMENSIONS, resolveHer2Reflex, type DecisionModel } from "./decision";
import {
  DRUG_CLASSES, drugClassesOf, EITHER_OR_STRATEGIES, payloadClassOf, STRATEGY_COMPONENTS, type PriorLine,
} from "./intervention";
import {
  ANTHRACYCLINES, ASSAY_NEGATIVE_VALUES, CHECKPOINT_INHIBITORS, ILD_HIGH_RISK_ADCS, LU_PSMA, qtcBarsStart, REGIMEN_COMPONENTS, type SafetyAlert,
} from "./patient-safety";
import { gradeClaim } from "./reasoner";
import { RADIOTHERAPY_WORDS, radiotherapyPregnancyAlerts } from "./reproductive-safety";
import { BLEOMYCIN_REVIEW_UNITS, CHECKPOINT_BASIS, HEPATIC_BAND_GRADES, METHOTREXATE_INTERACTIONS, RECHALLENGE_RULES } from "./safety-rules-compiled";
import { DIMENSIONS, SituationSchema, type Dimension, type Situation } from "./situation";
import { normalizeToxicity } from "./toxicity-normalization";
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
const primary = { primaryId: text.optional() };
const specimen = z.enum(["tissue", "plasma-ctdna"]);
const assay = { assay: text.optional(), clone: text.optional(), method: text.optional() };
const stopReason = z.enum(["progression", "intolerance", "planned-completion", "patient-preference", "other"]);

export const CareEventSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    ...base, ...primary, kind: z.literal("observation"), metric: text, value: z.number().nonnegative(), unit: text,
    categorical: text.optional(), specimen: specimen.optional(), ...assay,
  }),
  z.strictObject({
    ...base, ...primary, kind: z.literal("diagnosis"), cancerId: drugId, stage: z.enum(DIMENSIONS.clinicalStage).optional(),
    histology: text.optional(), facts: facts.optional(), biomarkers: facts.optional(),
  }),
  z.strictObject({
    ...base, ...primary, kind: z.literal("specimen"), specimen, site: text, ...assay, findings: facts,
    equivocal: z.boolean().optional(), reflexStatus: z.enum(["pending", "complete"]).optional(),
  }),
  z.strictObject({
    ...base, ...primary, kind: z.literal("treatment-start"), regimenId: drugId.optional(), drugs: drugs.optional(),
    line: count.positive().optional(), intent: text.optional(), plannedCycles: count.positive().optional(),
    dosePerCycleMgPerM2: amount.optional(), dosePerCycleUnits: amount.optional(),
    /** The prescriber confirmed a per-cycle dose that the entry check would otherwise question. */
    doseConfirmed: z.boolean().optional(),
  }).refine(e => e.regimenId || e.drugs, "A course needs a regimen or drugs"),
  z.strictObject({
    ...base, ...primary, kind: z.literal("treatment-stop"), startEventId: text.optional(), drugs: drugs.optional(),
    reason: stopReason, cyclesCompleted: count.optional(), cumulativeDoseMgPerM2: amount.optional(),
    cumulativeDoseUnits: amount.optional(), lastDoseDate: date.optional(),
  }).refine(e => e.startEventId || e.drugs, "A stop needs a startEventId or drugs")
    .refine(e => !e.lastDoseDate || e.lastDoseDate <= e.effectiveAt, "Last dose follows stop"),
  z.strictObject({
    ...base, ...primary, kind: z.literal("response"), response: z.enum(["pcr", "residual", "cr", "pr", "sd"]), facts: facts.optional(),
  }),
  z.strictObject({
    ...base, ...primary, kind: z.literal("progression"), sites: z.array(text).min(1), resistanceMutation: text.optional(), facts: facts.optional(),
  }),
  z.strictObject({
    ...base, ...primary, kind: z.literal("toxicity"), toxicity: text, grade: count.max(5), resolved: z.boolean().optional(),
    organ: text.optional(), causality: text.optional(), drugId: drugId.optional(), immuneRelated: z.boolean().optional(),
  }),
  z.strictObject({
    ...base, ...primary, kind: z.literal("procedure"), procedure: text, margins: text.optional(), nodes: count.optional(), facts: facts.optional(),
  }),
  z.strictObject({
    ...base, ...primary, kind: z.literal("radiotherapy-field"), site: text, totalGy: dose, fractions: count.positive(), endDate: date.optional(),
  }).refine(e => !e.endDate || e.endDate >= e.effectiveAt, "Radiotherapy ends before it starts"),
  z.strictObject({
    ...base, kind: z.literal("comorbidity-or-context"),
    context: z.enum(["pregnancy", "contraception", "anticoagulation", "hbv", "autoimmune", "varices", "comedication"]),
    value: text, drugId: drugId.optional(), drugClass: text.optional(),
  }),
  z.strictObject({ ...base, kind: z.literal("retraction"), supersedesEventId: text, reason: text }),
]);
export type CareEvent = z.infer<typeof CareEventSchema>;
type EventOf<K extends CareEvent["kind"]> = Extract<CareEvent, { kind: K }>;
const querySchema = z.strictObject({
  asOfClinical: date, asOfKnown: date.optional(),
  /** Defaults to the latest visible diagnosis. Legacy diagnoses use their cancer id. */
  ...primary,
  /** One window for every reading, in place of the per-metric defaults. */
  staleObservationDays: count.optional(),
  /** Windows by metric (`crcl`, `anc`, `lvef`, `pregnancy` ...), which win over both. */
  freshnessDays: z.record(text, count).optional(),
});
export type CareQuery = z.input<typeof querySchema>;
type Query = z.output<typeof querySchema>;

/**
 * How many days a reading counts as current, by metric. These are the timeline's operating defaults, not sourced
 * clinical limits: a service sets its own with `freshnessDays`. Blood counts move fastest and an echocardiogram is
 * repeated least often. A not-pregnant status expires soonest, because it can change within days.
 */
export const DEFAULT_FRESHNESS_DAYS: Readonly<Record<string, number>> = {
  anc: 14, platelets: 14, pregnancy: 14,
  crcl: 30, egfr: 30, bilirubin: 30, qtc: 30, ecog: 30, childPugh: 30, weight: 30,
  lvef: 90,
};
const FALLBACK_FRESHNESS_DAYS = 30;
const freshnessOf = (q: Query, metric: string) =>
  q.freshnessDays?.[metric] ?? (metric === "childPughScore" ? q.freshnessDays?.childPugh : undefined) ??
  q.staleObservationDays ?? DEFAULT_FRESHNESS_DAYS[metric] ?? FALLBACK_FRESHNESS_DAYS;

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
      const prior = index.get(event.supersedesEventId)!;
      // A retraction can withdraw a record of any kind. A correction is another version of the same kind of record,
      // and nobody can correct a record before they knew of it.
      if (event.kind !== "retraction" && prior.kind !== event.kind) throw new Error(`Correction changes kind at ${event.id}`);
      if (event.knownAt < prior.knownAt) throw new Error(`Correction known before the record it corrects at ${event.id}`);
    }
    if (event.kind === "treatment-stop" && event.startEventId && index.get(event.startEventId)?.kind !== "treatment-start")
      throw new Error(`Invalid startEventId at ${event.id}`);
  }
  return { log, index, roots };
}
type History = ReturnType<typeof history>;

const eventOrder = (a: CareEvent, b: CareEvent) =>
  a.effectiveAt.localeCompare(b.effectiveAt) || a.knownAt.localeCompare(b.knownAt) || a.id.localeCompare(b.id);

/**
 * What a chain's latest version says. A retraction of a record withdraws the chain; a retraction of a retraction
 * restores what that retraction withdrew.
 */
function contentOf(h: History, e: CareEvent): CareEvent | undefined {
  if (e.kind !== "retraction") return e;
  const target = h.index.get(e.supersedesEventId)!;
  return target.kind === "retraction" ? contentOf(h, h.index.get(target.supersedesEventId)!) : undefined;
}

// The latest known version of every chain. Corrections are resolved by what was known, over the whole log, before
// anyone asks what was clinically true: a correction that moves a date later still replaces the earlier version.
function knownHeads(h: History, asOfKnown: string) {
  const known = h.log.filter(e => e.knownAt <= asOfKnown);
  const hidden = new Set<string>();
  for (const e of known) {
    let prev = e.supersedesEventId;
    while (prev && !hidden.has(prev)) {
      hidden.add(prev);
      prev = h.index.get(prev)?.supersedesEventId;
    }
  }
  return known.filter(e => !hidden.has(e.id));
}

// A withdrawn chain keeps its retraction as its head, so a visit comparison can name the retraction that changed it.
function visibleHeads(h: History, q: Query) {
  return knownHeads(h, q.asOfKnown ?? q.asOfClinical).filter(e => {
    const content = contentOf(h, e);
    return !content || content.effectiveAt <= q.asOfClinical;
  }).sort(eventOrder);
}

// A dimension shared by many cancers (stage, MMR, etc.) is not necessarily a fact about the person.
// Only these categorical facts may cross primaries, even when recorded inside a diagnosis or biopsy.
const patientDimensions = new Set<string>([
  "ageBand", "performanceStatus", "treatmentFitness", "fertilityGoal", "menopausalStatus", "pregnancyStatus",
  "renalFunction", "hepaticFunction", "childPugh", "cardiacFunction", "baselineQtc", "anc", "platelets",
  "baselineNeuropathy", "priorIld", "immuneHistory", "hbvStatus", "varicesBleedingRisk", "bleedingRisk",
  "dpydStatus", "ugt1a1Genotype", "anticoagulation", "acidReducer", "pgpComedication", "cyp3a4Comedication",
  "cyp2d6Comedication", "cyp2c8Comedication", "cyp1a2Comedication",
] satisfies Dimension[]);
const patientMetrics = new Set([
  ...patientDimensions, "childPughScore", "anc", "platelets", "crcl", "egfr", "bilirubin", "qtc", "ecog", "weight", "lvef", "pregnancy",
]);

/** Resolve ownership only after both clocks and corrections. A correction can omit an inherited primary id.
 * Legacy histories follow the diagnosis in effect on the event date (including same-day staging).
 * A named specimen or later progression never changes the default diagnosis under review. */
function primaryScope(h: History, events: CareEvent[], q: Query) {
  const owner = new Map<string, string>();
  for (const event of events) {
    let version: CareEvent | undefined = event;
    while (version) {
      if ("primaryId" in version && version.primaryId) {
        owner.set(event.id, version.primaryId);
        break;
      }
      version = version.supersedesEventId ? h.index.get(version.supersedesEventId) : undefined;
    }
  }
  const diagnoses = events.filter(e => e.kind === "diagnosis");
  const byCancer = new Map<string, string>();
  // A date with more than one primary cannot assign a biopsy by event sort order.
  const byDate = new Map<string, string | undefined>();
  for (const dx of diagnoses) {
    let id = owner.get(dx.id) ?? byCancer.get(dx.cancerId);
    if (!id) {
      // An explicit identifier for another cancer must not collide with an inferred one.
      id = dx.cancerId;
      while (diagnoses.some(other => other.cancerId !== dx.cancerId && owner.get(other.id) === id)) id = "implicit:" + id;
    }
    const conflict = byDate.has(dx.effectiveAt) && byDate.get(dx.effectiveAt) !== id;
    byDate.set(dx.effectiveAt, conflict ? undefined : id);
    byCancer.set(dx.cancerId, id);
    owner.set(dx.id, id);
  }
  const ids = [...new Set(owner.values())];
  const latest = diagnoses.at(-1);
  const primaryId = q.primaryId ?? (latest ? owner.get(latest.id) : ids.at(-1));
  const unassigned: string[] = [];
  let i = 0;
  for (const e of events) {
    if (owner.has(e.id)) continue;
    while (i < diagnoses.length && diagnoses[i].effectiveAt <= e.effectiveAt) i++;
    const current = diagnoses[i - 1] ?? diagnoses[0];
    const inferred = current ? byDate.get(current.effectiveAt) : ids.length === 1 ? ids[0] : undefined;
    if (inferred) owner.set(e.id, inferred);
    else if (ids.length > 1 && e.kind !== "comorbidity-or-context" && e.kind !== "toxicity" && e.kind !== "radiotherapy-field" &&
        !(e.kind === "observation" && patientMetrics.has(e.metric)) && !(e.kind === "treatment-stop" && e.startEventId))
      unassigned.push(e.id);
  }
  const belongs = (e: CareEvent) => owner.get(e.id) === primaryId;
  const diagnosis = diagnoses.filter(belongs).at(-1);
  // A base Situation has no episode id. Do not import one tumour's defaults into another of the same type.
  const ambiguousBase = diagnosis ? diagnoses.some(d => !belongs(d) && d.cancerId === diagnosis.cancerId) : ids.length > 0;
  return { owner, primaryId, belongs, diagnosis, ambiguousBase, unassigned };
}

type Start = EventOf<"treatment-start">;
type Stop = EventOf<"treatment-stop">;
type Course = { primaryId?: string; drug: string; start?: Start; stop?: Stop };
type Severity = "warning" | "hold" | "contraindicated";
/** Something in the record itself to check: not a verdict on any option. */
export type TimelineWarning = {
  kind: "unassigned-primary" | "suppressed-stop" | "implausible-dose" | "overlapping-same-class" | "comedication-conflict"
    | "checkpoint-history-conflict" | "child-pugh-conflict";
  severity: Severity; eventIds: string[]; drugs?: string[]; detail: string; basis?: string;
};

type ProjectionConflict = TimelineWarning & {
  kind: "checkpoint-history-conflict" | "child-pugh-conflict"; dimension: Dimension; values: string[];
};

type ComedicationConflict = TimelineWarning & {
  kind: "comedication-conflict"; severity: "hold"; dimension: string; drugs: string[]; values: string[];
};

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

function courses(
  events: CareEvent[], roots: Map<string, string>, retracted: ReadonlySet<string>, warnings: TimelineWarning[],
  owner: ReadonlyMap<string, string>,
) {
  const rows: Course[] = events.flatMap(e => e.kind === "treatment-start"
    ? components(e).map(drug => ({ drug, start: e, primaryId: owner.get(e.id) })) : []);
  for (const stop of events) {
    if (stop.kind !== "treatment-stop") continue;
    const startRoot = stop.startEventId && roots.get(stop.startEventId);
    // A course withdrawn as never given gives no exposure, however its stop names the drugs.
    if (startRoot && retracted.has(startRoot)) {
      warnings.push({
        kind: "suppressed-stop", severity: "warning", eventIds: [stop.id, stop.startEventId!], drugs: stop.drugs,
        detail: `the stop ${stop.id} belongs to the course ${stop.startEventId}, which was withdrawn: it adds no prior exposure, line or cumulative dose; check whether the stop should be withdrawn too`,
      });
      continue;
    }
    const available = rows.filter(c => c.start && !c.stop && c.start.effectiveAt <= stop.effectiveAt &&
      (startRoot ? roots.get(c.start.id) === startRoot : c.primaryId === owner.get(stop.id)));
    // A delayed start cannot supply hidden drug names.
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
      if (!row) rows.push({ drug, stop, primaryId: owner.get(stop.id) });
      else {
        if (stop.primaryId && row.primaryId !== stop.primaryId) throw new Error(`Stop names a different primary at ${stop.id}`);
        if (stop.lastDoseDate && stop.lastDoseDate < row.start!.effectiveAt) throw new Error(`Dose before start at ${stop.id}`);
        row.stop = stop;
      }
    }
  }
  return rows;
}

/**
 * Doxorubicin-equivalent ratios for late cardiomyopathy, from Feijen and colleagues, "Derivation of Anthracycline and
 * Anthraquinone Equivalence Ratios to Doxorubicin for Late-Onset Cardiotoxicity" (JAMA Oncol 2019,
 * doi:10.1001/jamaoncol.2018.6634, PMID 30703192), read on Europe PMC 2026-12-12: "Relative to doxorubicin, the
 * equivalence ratios were 0.6 (95% CI, 0.4-1.0) for daunorubicin, 0.8 (95% CI, 0.5-2.8) for epirubicin, and 10.5
 * (95% CI, 6.2-19.1) for mitoxantrone. Outcomes were too rare to generate idarubicin-specific estimates." The cohort was
 * survivors of childhood cancer. Idarubicin and pegylated liposomal doxorubicin have no ratio here: a course of either
 * is exposure whose doxorubicin equivalent is unknown, never zero.
 */
const DOXORUBICIN_EQUIVALENCE: Readonly<Record<string, number>> = { doxorubicin: 1, daunorubicin: 0.6, epirubicin: 0.8, mitoxantrone: 10.5 };
/**
 * The doxorubicin label counts these together (DailyMed set id 00634b2b-4e48-4178-8877-28582af894ad, section 5.1,
 * read 2026-12-12): "Include prior doses of other anthracyclines or anthracenediones in calculations of total
 * cumulative dosage for doxorubicin hydrochloride."
 */
const ANTHRACYCLINE_LIKE: readonly string[] = [...ANTHRACYCLINES, "pegylated-liposomal-doxorubicin", "mitoxantrone"];
const DOSE_TRACKED: readonly string[] = ["cisplatin", "bleomycin", ...ANTHRACYCLINE_LIKE];
const round = (n: number) => Math.round(n * 100) / 100;

type DoseTotal = {
  unit: "mg/m²" | "units";
  /** The whole total, only when every course's dose is known. */
  total: number | "unknown";
  /** The sum of the courses whose dose is known: the whole total, or a floor under it. */
  knownTotal: number;
  hasUnknownCourses: boolean;
  unknownCourseIds: string[];
};
export type AnthracyclineEquivalent = {
  unit: "mg/m² doxorubicin-equivalent";
  knownTotal: number;
  hasUnknownCourses: boolean;
  /** Courses whose contribution is not counted: no recorded dose, still running, or no equivalence ratio. */
  unknownCourseIds: string[];
  unconvertedDrugs: string[];
  byDrug: Record<string, { mgM2: number; ratio: number }>;
};

function exposures(rows: Course[], at: string) {
  const totals = new Map<string, DoseTotal>();
  const priorExposures = rows.flatMap(({ drug, start, stop, primaryId }) => {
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
    if ((usesUnits && (mg !== undefined || perMg !== undefined || drug === "cisplatin" || ANTHRACYCLINE_LIKE.includes(drug))) ||
        (previous && previous.unit !== unit)) throw new Error(`Inconsistent dose units for ${drug}`);
    const perCycle = perMg ?? perUnits;
    const value = mg ?? units ?? (perCycle !== undefined && stop.cyclesCompleted !== undefined
      ? perCycle * stop.cyclesCompleted : undefined);
    const total: DoseTotal = previous ?? { unit, total: "unknown", knownTotal: 0, hasUnknownCourses: false, unknownCourseIds: [] };
    if (value === undefined) total.unknownCourseIds.push(stop.id);
    else total.knownTotal += value;
    total.hasUnknownCourses = total.unknownCourseIds.length > 0;
    total.total = total.hasUnknownCourses ? "unknown" : total.knownTotal;
    totals.set(drug, total);
    // A stop is dated to the last administration unless an earlier last dose is explicitly supplied.
    const lastDoseDate = stop.lastDoseDate ?? stop.effectiveAt;
    const classes = drugClassesOf(drug);
    if (ANTHRACYCLINES.includes(drug) || drug === "pegylated-liposomal-doxorubicin") classes.push("anthracycline");
    if (drug === "mitoxantrone") classes.push("anthracenedione");
    return [{
      drug, primaryId, classes, payload: payloadClassOf(drug), startEventId: start?.id, stopEventId: stop.id,
      line: start?.line, stopReason: stop.reason, classExhausted: stop.reason === "progression",
      lastDoseDate, treatmentFreeIntervalDays: days(lastDoseDate, at), treatmentFreeIntervalMonths: months(lastDoseDate, at),
      dose: value ?? "unknown" as const, unit,
    }];
  });
  // A course still running has given a dose nobody has totalled yet.
  for (const { drug, start, stop } of rows) {
    if (stop || !start || !DOSE_TRACKED.includes(drug)) continue;
    const total: DoseTotal = totals.get(drug) ??
      { unit: drug === "bleomycin" ? "units" : "mg/m²", total: "unknown", knownTotal: 0, hasUnknownCourses: true, unknownCourseIds: [] };
    total.unknownCourseIds.push(start.id);
    total.hasUnknownCourses = true;
    total.total = "unknown";
    totals.set(drug, total);
  }
  for (const total of totals.values()) {
    total.knownTotal = round(total.knownTotal);
    if (!total.hasUnknownCourses) total.total = total.knownTotal;
  }

  let anthracyclineEquivalent: AnthracyclineEquivalent | undefined;
  if (rows.some(r => ANTHRACYCLINE_LIKE.includes(r.drug))) {
    const eq: AnthracyclineEquivalent = {
      unit: "mg/m² doxorubicin-equivalent", knownTotal: 0, hasUnknownCourses: false, unknownCourseIds: [], unconvertedDrugs: [], byDrug: {},
    };
    for (const e of priorExposures) {
      if (!ANTHRACYCLINE_LIKE.includes(e.drug)) continue;
      const ratio = DOXORUBICIN_EQUIVALENCE[e.drug];
      if (ratio === undefined) eq.unconvertedDrugs.push(e.drug);
      if (ratio === undefined || e.dose === "unknown") {
        eq.unknownCourseIds.push(e.stopEventId);
        continue;
      }
      eq.knownTotal += e.dose * ratio;
      eq.byDrug[e.drug] = { mgM2: (eq.byDrug[e.drug]?.mgM2 ?? 0) + e.dose, ratio };
    }
    for (const { drug, start, stop } of rows) {
      if (stop || !start || !ANTHRACYCLINE_LIKE.includes(drug)) continue;
      if (DOXORUBICIN_EQUIVALENCE[drug] === undefined) eq.unconvertedDrugs.push(drug);
      eq.unknownCourseIds.push(start.id);
    }
    eq.knownTotal = round(eq.knownTotal);
    eq.unknownCourseIds = [...new Set(eq.unknownCourseIds)];
    eq.unconvertedDrugs = [...new Set(eq.unconvertedDrugs)].sort();
    eq.hasUnknownCourses = eq.unknownCourseIds.length > 0;
    anthracyclineEquivalent = eq;
  }
  return { priorExposures, cumulativeDoses: Object.fromEntries(totals), anthracyclineEquivalent };
}

type Observation = EventOf<"observation">;
type Conflict = { metric: string; effectiveAt: string; eventIds: string[] };
type Atoms = Record<string, string | number>;
type PatientFacts = Record<string, string[] | undefined>;
type Reading = { event: CareEvent; value: string; pending?: boolean };
export type LatestObservation = Observation & { stale: boolean; ageDays: number; freshnessDays: number; carriedForward: boolean };
/** A result that cannot speak against an earlier definitive one, kept so it is not lost. */
export type NonInformativeResult = {
  metric: string; eventId: string; value: string; priorEventIds: string[];
  reason: "plasmaNegativeAfterTissuePositive" | "plasmaNegativeAfterPositive";
};
export type StaleObservation = {
  metric: string; eventId: string; effectiveAt: string; ageDays: number; freshnessDays: number;
  value: number | string; unit?: string; carriedForward: boolean; repeatRequired: true; reason: string;
};

// Child-Turcotte-Pugh classification, Merck Manual Professional, Cirrhosis, and PMC5793147 table 2.
// Five components scored 1–3 each. Preserve the Situation schema's split of class B.
function childPughBand(score: number) {
  if (!Number.isInteger(score) || score < 5 || score > 15) return undefined;
  return score <= 6 ? "a" : score === 7 ? "b7" : score <= 9 ? "b8-9" : "c";
}
const childPughMetric = (metric: string) => metric === "childPugh" || metric === "childPughScore";

/**
 * Whether a reading falls outside the range that reassures, at the edges of the bands this module and the safety
 * gates already read: creatinine clearance and eGFR below 60, LVEF below 50%, neutrophils below 1500 and platelets
 * below 150 000 per µL, ECOG 2 or worse, a QTc of at least 450 ms (Kisqali start gate), bilirubin above
 * the upper limit of normal, Child-Pugh B or C. Undefined where the reading cannot be judged without its own
 * reference range.
 */
function outsideReassuringRange({ metric, value: n, unit, categorical }: Observation): boolean | undefined {
  const perUl = unit.endsWith("10^9/L") ? n * 1000 : n;
  switch (metric) {
    case "crcl": case "egfr": return n < 60;
    case "lvef": return n < 50;
    case "qtc": return qtcBarsStart("ribociclib", n);
    case "anc": return perUl < 1500;
    case "platelets": return perUl < 150_000;
    case "ecog": return n >= 2;
    case "bilirubin": return unit.endsWith("ULN") || unit === "×baseline" ? n > 1 : undefined;
    case "childPugh": case "childPughScore": {
      const bands = [categorical?.toLowerCase(), childPughBand(n)];
      return bands.some(b => b && ["b", "b7", "b8-9", "c"].includes(b)) ? true : bands.includes("a") ? false : undefined;
    }
    default: return undefined;
  }
}

// Never let a tie-break on id or report time choose a side in an unresolved disagreement.
function measurements(events: CareEvent[], q: Query, belongs: (e: CareEvent) => boolean) {
  const byMetric = new Map<string, Reading[]>();
  const conflictingObservations: Conflict[] = [];
  const nonInformativeResults: NonInformativeResult[] = [];
  const latest = new Map<string, LatestObservation>();
  const currentFacts = new Map<string, string | undefined>();
  function add(metric: string, event: CareEvent, value: string, pending = false, negativePlasma = false) {
    if (!belongs(event) && !(event.kind === "observation" ? patientMetrics.has(metric) : patientDimensions.has(metric))) return;
    const group = byMetric.get(metric) ?? [];
    // A tumour that sheds little DNA reads negative in plasma whatever it carries. A later negative plasma result
    // never unsets an earlier definitive one; it is recorded as uninformative instead.
    const definitive = group.filter(r => !r.pending);
    if (negativePlasma && definitive.length && group[0].event.effectiveAt < event.effectiveAt) {
      if (definitive.some(r => r.value !== value)) {
        nonInformativeResults.push({
          metric, eventId: event.id, value, priorEventIds: definitive.map(r => r.event.id),
          reason: definitive.some(r => r.event.kind === "specimen" && r.event.specimen === "tissue")
            ? "plasmaNegativeAfterTissuePositive" : "plasmaNegativeAfterPositive",
        });
      }
      return;
    }
    if (group.length && group[0].event.effectiveAt !== event.effectiveAt) group.length = 0;
    group.push({ event, value, pending });
    byMetric.set(metric, group);
  }
  for (const e of events) {
    if (e.kind === "observation") {
      // Compare score with score and stated class with stated class. Reconcile the two after freshness checks.
      add(childPughMetric(e.metric) ? "childPughScore" : e.metric, e, JSON.stringify([e.value, e.unit, e.categorical]));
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
        add(key, e, value, pending || negativePlasma, negativePlasma);
      }
      if (e.clone && DIMENSIONS.pdl1Assay.some(c => c === e.clone!.toLowerCase())) add("pdl1Assay", e, e.clone.toLowerCase());
    }
    if ("facts" in e) for (const [key, value] of Object.entries(e.facts ?? {})) add(key, e, value);
    if (e.kind === "response" && !e.facts?.pathologicResponse) {
      if (e.response === "pcr" || e.response === "residual")
        add("pathologicResponse", e, e.response === "pcr" ? "pcr" : "residual-class-not-stated");
    }
  }
  function reading(event: Observation): LatestObservation {
    const ageDays = days(event.effectiveAt, q.asOfClinical), freshnessDays = freshnessOf(q, event.metric);
    const stale = ageDays > freshnessDays;
    // An old reading never reassures. One outside the reassuring range is still read until a repeat replaces it.
    return { ...event, stale, ageDays, freshnessDays, carriedForward: stale && outsideReassuringRange(event) === true };
  }
  for (const [key, group] of byMetric) {
    const { event, value } = group[group.length - 1];
    const metric = event.kind === "observation" ? event.metric : key;
    if (new Set(group.map(r => r.value)).size > 1) {
      conflictingObservations.push({ metric, effectiveAt: event.effectiveAt, eventIds: group.map(r => r.event.id) });
      if (key !== "childPughScore") currentFacts.set(metric, undefined);
    } else if (event.kind === "observation") latest.set(metric, reading(event));
    else currentFacts.set(metric, group.every(r => r.pending) ? undefined : value);
  }
  // Tied scores may still agree on class. Never select a numeric winner from the tie.
  const childScores = (byMetric.get("childPughScore") ?? []).map(r => r.event).filter(e => e.kind === "observation").map(reading);
  return {
    latestObservations: Object.fromEntries(latest), conflictingObservations, nonInformativeResults, currentFacts,
    childScores, childFacts: byMetric.get("childPugh") ?? [], hepaticFacts: byMetric.get("hepaticFunction") ?? [],
  };
}

// The board reads some quantities as measurements and some as bands. Keep its units and its distinct scales.
const observationDimensions: Record<string, Dimension> = {
  crcl: "renalFunction", lvef: "cardiacFunction", ecog: "performanceStatus", qtc: "baselineQtc",
  anc: "anc", platelets: "platelets",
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
    case "weight":
      requireUnit("kg");
      atoms.weightKg = n;
      break;
    default:
      // Only explicitly mapped quantities can become decision atoms.
      if (e.categorical && Object.hasOwn(DIMENSIONS, metric)) patient[metric] = [e.categorical];
  }
}

// A category can come from the caller, a diagnosis, or the observation itself. A score never
// erases a discordant class. Retain the worst supported class for safety pending reconciliation.
function projectChildPugh(
  readings: LatestObservation[], stated: Reading[], hepatic: Reading[], patient: PatientFacts, atoms: Atoms, conflicts: ProjectionConflict[],
) {
  const scores = readings.filter(e => !e.stale || e.carriedForward);
  if (readings.length && !scores.length && !stated.length && patient.childPugh?.every(b => b === "a")) delete patient.childPugh;
  const bands = new Set<string>();
  const add = (category?: string) => {
    const band = category?.toLowerCase();
    if (band && ["a", "b", "b7", "b8-9", "c"].includes(band)) bands.add(band);
  };
  // Multi-valued model populations do not establish an individual patient's worst class.
  if (patient.childPugh?.length === 1) add(patient.childPugh[0]);
  for (const r of stated) if (!r.pending) add(r.value);
  for (const e of scores) {
    add(childPughBand(e.value));
    add(e.categorical);
  }
  const numeric = new Set(scores.map(e => e.value));
  if (numeric.size === 1) atoms.childPughScore = scores[0].value;
  if (!bands.size) return;

  const classes = new Set([...bands].map(b => b[0].toUpperCase()));
  const liver = new Set(hepatic.filter(r => !r.pending && r.event.kind !== "observation").map(r => r.value));
  if (patient.hepaticFunction?.length === 1) liver.add(patient.hepaticFunction[0]);
  for (const band of liver) if (HEPATIC_BAND_GRADES[band]) classes.add(HEPATIC_BAND_GRADES[band]);
  const worst = classes.has("C") ? "C" : classes.has("B") ? "B" : "A";
  const splitB = bands.has("b7") && bands.has("b8-9");
  const conflict = classes.size > 1 || splitB || (liver.has("adequate") && worst !== "A");
  if (conflict) {
    atoms.childPughConflict = "conflict";
    const values = [...bands, ...liver];
    conflicts.push({
      kind: "child-pugh-conflict", severity: "hold", dimension: "childPugh", values,
      eventIds: [...new Set([...scores.map(e => e.id), ...stated.map(r => r.event.id), ...hepatic.map(r => r.event.id)])],
      detail: `Child-Pugh and liver assessments conflict (${values.join(", ")}). Review the discrepancy before treatment. Safety checks use class ${worst}.`,
    });
  }
  if (!scores.length && !conflict) return;
  atoms.childPugh = worst;
  atoms.childPughClass = worst;
  if (worst === "B") patient.childPugh = bands.has("b8-9") ? ["b8-9"] : bands.has("b7") ? ["b7"] : ["b7", "b8-9"];
  else patient.childPugh = [worst.toLowerCase()];
}

const contextKeys = {
  pregnancy: "pregnancyStatus", anticoagulation: "anticoagulation", hbv: "hbvStatus",
  autoimmune: "immuneHistory", varices: "varicesBleedingRisk",
} as const;

// Comedications the timeline can name for the safety screens, by drug id. Strong CYP3A4 inhibitors and inducers come
// from the interaction table (DDI_LITE). The FDA table of drugs that interact with CYP enzymes and transporters
// (https://www.fda.gov/drugs/drug-interactions-labeling/healthcare-professionals-fdas-examples-drugs-interact-cyp-enzymes-and-transporter-systems,
// read 2026-12-12) adds "itraconazole 3A strong inhibitor P-gp inhibitor", lists ketoconazole and clarithromycin as
// P-gp inhibitors too, and spells rifampicin "rifampin". Proton pump inhibitors and H2 antagonists are named by class.
const PROTON_PUMP_INHIBITORS = ["omeprazole", "esomeprazole", "lansoprazole", "dexlansoprazole", "pantoprazole", "rabeprazole"];
const H2_ANTAGONISTS = ["famotidine", "cimetidine", "nizatidine", "ranitidine"];
const agentsOfStrength = (table: Readonly<Record<string, string>>, strength: "strong" | "moderate") =>
  Object.keys(table).filter(d => table[d] === strength);
export const COMEDICATION_FACTS: Readonly<Record<string, readonly (readonly [Dimension, string])[]>> = (() => {
  const out: Record<string, [Dimension, string][]> = {};
  const add = (ids: readonly string[], dimension: Dimension, value: string) => {
    for (const id of ids) (out[id] ??= []).push([dimension, value]);
  };
  // FDA table above: "quinidine 2D6 strong inhibitor P-gp inhibitor" and "cobicistat 3A strong inhibitor".
  add(["quinidine"], "pgpComedication", "inhibitor");
  add(["cobicistat"], "cyp3a4Comedication", "strong-inhibitor");
  // CRESEMBA §12.3 (DailyMed setid 8f7f73b8-586a-4df0-935f-fecd4696c16c): "Isavuconazole is a moderate inhibitor of CYP3A4".
  add(["isavuconazole"], "cyp3a4Comedication", "moderate-inhibitor");
  // ORKAMBI §7.3 (DailyMed setid 3fc1c40e-cfac-47a1-9e1a-61ead3570600): "Lumacaftor is a strong inducer of CYP3A."
  add(["lumacaftor-ivacaftor"], "cyp3a4Comedication", "strong-inducer");
  // Paxlovid boxed warning and §7.3 (DailyMed setid 8a99d6d6-fd9e-45bb-b1bf-48c7f761232a).
  add([...agentsOfStrength(DDI_LITE.inhibitor, "strong"), "itraconazole", "nirmatrelvir-ritonavir"], "cyp3a4Comedication", "strong-inhibitor");
  // Ibrance §7.1 (DailyMed setid fecbdd7d-b729-41b5-9872-231b8fe104ce).
  add(["nefazodone"], "cyp3a4Comedication", "strong-inhibitor");
  // Tukysa §§7.1, 12.3 (DailyMed setid f27eb1b9-b7fc-424e-988f-84dd7bb195a3).
  add(["gemfibrozil"], "cyp2c8Comedication", "strong-inhibitor");
  // Voranigo §§7.1, 12.3 (DailyMed setid 31405fee-55b7-4857-987e-2724ee76be84).
  add(["fluvoxamine"], "cyp1a2Comedication", "strong-inhibitor");
  add([...agentsOfStrength(DDI_LITE.inhibitor, "moderate"), "verapamil", "erythromycin"], "cyp3a4Comedication", "moderate-inhibitor");
  add([...agentsOfStrength(DDI_LITE.inducer, "strong"), "rifampin"], "cyp3a4Comedication", "strong-inducer");
  // Inlyta §7.2 (DailyMed setid 84137882-e000-47da-bd5b-fa76ab3c76f9).
  add(["phenobarbital"], "cyp3a4Comedication", "strong-inducer");
  // FDA table above and paroxetine §5.12 (DailyMed setid 326e8ab0-6886-4749-9544-885b37070051).
  // For cinacalcet follow the Sensipar interaction label (45028573-13c4-4c8b-ae62-6c75bba97c81),
  // which calls inhibition strong. The FDA clinical table lists moderate. Both trigger tamoxifen review.
  add(["paroxetine", "fluoxetine", "bupropion", "quinidine", "terbinafine", "cinacalcet"], "cyp2d6Comedication", "strong-inhibitor");
  add(["itraconazole", "ketoconazole", "clarithromycin"], "pgpComedication", "inhibitor");
  // Talzenna §7.1 (DailyMed setid f2423edd-6d24-495c-aec1-c2f457f08d9a) names both.
  // Afinitor §12.3 (2150f73a-179b-4afc-b8ce-67c85cc72f04) also identifies verapamil as a moderate CYP3A inhibitor.
  add(["carvedilol", "verapamil"], "pgpComedication", "inhibitor");
  add(PROTON_PUMP_INHIBITORS, "acidReducer", "ppi");
  add(H2_ANTAGONISTS, "acidReducer", "h2");
  // Use the treatment-dose screen unless a dose was recorded. Imbruvica §5.1 warns about
  // concomitant anticoagulants at either dose (DailyMed setid 0dfd0279-ff17-4ea9-89be-9803c71bab44).
  add(["warfarin", "apixaban", "rivaroxaban", "edoxaban", "dabigatran"], "anticoagulation", "therapeutic");
  return out;
})();

const siteWords = (site: string) => site.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
// A mantle field covers the mediastinal nodes. Whole words only.
const MEDIASTINAL_WORDS = ["mediastinal", "mediastinum", "mantle"];
const mediastinalField = (site: string) => siteWords(site).some(w => MEDIASTINAL_WORDS.includes(w));
/** A recorded field as a radiotherapy id the pregnancy gate reads: "Whole pelvis" is "whole-pelvis-radiotherapy". */
function radiotherapyId(site: string) {
  const words = siteWords(site);
  return [...words, ...(words.some(w => RADIOTHERAPY_WORDS.includes(w)) ? [] : ["radiotherapy"])].join("-");
}
const DOXORUBICIN_DOSE_BASIS = "The doxorubicin US label (DailyMed set id 00634b2b-4e48-4178-8877-28582af894ad, section 2.2, read 2026-12-12) gives 60 to 75 mg/m² every 21 days as a single agent and 40 to 75 mg/m² every 21 to 28 days in combination.";

export type ClinicalFlag = {
  kind: "anthracycline-after-mediastinal-radiotherapy" | "radiotherapy-in-pregnancy"
    | "checkpoint-rechallenge" | "adc-ild-rechallenge" | "trastuzumab-washout"
    | "hypersensitivity-rechallenge" | "bevacizumab-gi-perforation";
  drugId?: string; grade?: number;
  severity: Severity; eventIds: string[]; detail: string; basis: string;
};

const HERCEPTIN_BASIS = "Herceptin US prescribing information, sections 7 and 8.3 (DailyMed https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=492dbdb2-077e-4064-bff3-372d6af0a7a2).";

const toxicityDrugs = [
  "enzalutamide", "avapritinib", "lenvatinib", "axitinib",
  ...CHECKPOINT_INHIBITORS, ...ILD_HIGH_RISK_ADCS, "paclitaxel", ...DRUG_CLASSES.platinum, "bevacizumab",
  "enfortumab-vedotin", "rituximab", "thalidomide", "osimertinib", "dasatinib", "trametinib", "sunitinib",
];
const normalizeEvent = (event: EventOf<"toxicity">) => normalizeToxicity(event, toxicityDrugs);
const sjsTen = new Set(["sjs", "ten", "sjs-ten"]);
const cutaneousReactions = new Set([
  ...sjsTen, "rash", "exfoliative-rash", "exfoliative-dermatitis", "skin-exfoliation", "bullous-rash", "cutaneous-reaction",
]);
const adcIld = new Map([
  ["trastuzumab-deruxtecan", { atom: "priorTdxdIldGrade", label: "ENHERTU", setId: "7e67e73e-ddf4-4e4d-8b50-09d7514910b6" }],
  ["datopotamab-deruxtecan", { atom: "priorDatoDxdIldGrade", label: "DATROWAY", setId: "2950227c-6230-4ca4-a135-46e44d9424a0" }],
]);

// A preceding treatment alone does not establish causality. Resolution changes current symptoms,
// while the highest attributed grade remains relevant to rechallenge until corrected or withdrawn.
function projectToxicities(
  history: ReturnType<typeof normalizeEvent>[], patient: PatientFacts, atoms: Atoms,
  conflicts: ProjectionConflict[],
): ClinicalFlag[] {
  const flags: ClinicalFlag[] = [];
  const peak = (key: string, grade: number) => { atoms[key] = Math.max(Number(atoms[key] ?? 0), grade); };
  // PML is a current condition regardless of cause. On the latest clinical date, a simultaneous
  // resolved entry cannot cancel an active report without an explicit correction.
  const pml = history.filter(e => e.canonicalTerm === "pml");
  if (pml.some(e => e.effectiveAt === pml.at(-1)?.effectiveAt && e.grade > 0 && !e.resolved)) atoms.activePml = "present";
  for (const e of history) {
    const { canonicalTerm, canonicalDrug, grade } = e;
    if (grade > 0 && canonicalDrug === "enfortumab-vedotin" && sjsTen.has(canonicalTerm))
      peak("priorEnfortumabSjsGrade", grade);
    if (grade > 0 && canonicalDrug === "thalidomide" && cutaneousReactions.has(canonicalTerm))
      peak("priorThalidomideRashGrade", grade);
    if (grade > 0 && canonicalDrug === "osimertinib" && canonicalTerm === "symptomatic-chf")
      peak(RECHALLENGE_RULES.osimertinib.anyOf[0].atom, grade);
    if (grade > 0 && canonicalDrug === "dasatinib" && canonicalTerm === "pah")
      peak(RECHALLENGE_RULES.dasatinib.anyOf[0].atom, grade);
    if (grade > 0 && canonicalDrug === "trametinib" && canonicalTerm === "rvo")
      peak(RECHALLENGE_RULES.trametinib.anyOf[0].atom, grade);
    if (grade > 0 && canonicalDrug === "sunitinib" && canonicalTerm === "tma")
      peak(RECHALLENGE_RULES.sunitinib.anyOf[0].atom, grade);
    if (grade > 0 && canonicalDrug === "enzalutamide" && canonicalTerm === "seizure")
      peak(RECHALLENGE_RULES.enzalutamide.anyOf[0].atom, grade);
    if (grade > 0 && canonicalDrug === "avapritinib" && canonicalTerm === "intracranial-hemorrhage")
      peak(RECHALLENGE_RULES.avapritinib.anyOf[0].atom, grade);
    if (grade > 0 && canonicalDrug === "lenvatinib" && canonicalTerm === "arterial-thrombotic-event")
      peak(RECHALLENGE_RULES.lenvatinib.anyOf[0].atom, grade);
    if (grade > 0 && canonicalDrug === "axitinib" && canonicalTerm === "rpls")
      peak(RECHALLENGE_RULES.axitinib.anyOf[0].atom, grade);
    // Both contraindications name a history of hypersensitivity. A rash alone does not establish it.
    // The attributed drug stays on the flag even when the label concerns another platinum.
    if (grade > 0 && canonicalDrug && ["anaphylaxis", "severe-hypersensitivity", "hypersensitivity"].includes(canonicalTerm) &&
        (canonicalDrug === "paclitaxel" || DRUG_CLASSES.platinum.includes(canonicalDrug))) {
      const rule = canonicalDrug === "paclitaxel" ? RECHALLENGE_RULES.paclitaxel : RECHALLENGE_RULES.oxaliplatin;
      peak(rule.anyOf[0].atom, grade);
      flags.push({
        kind: "hypersensitivity-rechallenge", severity: "hold", eventIds: [e.id], drugId: canonicalDrug, grade,
        detail: `Grade ${grade} ${e.rawTerm} attributed to ${canonicalDrug}. ${rule.detail}`, basis: rule.basis,
      });
    }
    if (grade > 0 && canonicalTerm === "gastrointestinal-perforation" && canonicalDrug === "bevacizumab") {
      const rule = RECHALLENGE_RULES.bevacizumab;
      peak(rule.anyOf[0].atom, grade);
      flags.push({
        kind: "bevacizumab-gi-perforation", severity: "hold", eventIds: [e.id], drugId: canonicalDrug, grade,
        detail: `Grade ${grade} gastrointestinal perforation attributed to bevacizumab. ${rule.detail}`, basis: rule.basis,
      });
    }
    const lung = canonicalTerm === "ild", myocarditis = canonicalTerm === "myocarditis";
    if (lung) {
      patient.priorIld = ["history-of-ild"];
      atoms.interstitialLungDisease = e.resolved ? "history" : "active";
      const adc = canonicalDrug && adcIld.get(canonicalDrug);
      if (adc && grade >= 2) {
        peak(adc.atom, grade);
        flags.push({
          kind: "adc-ild-rechallenge", severity: "hold", eventIds: [e.id], drugId: canonicalDrug, grade,
          detail: `Grade ${grade} ILD or pneumonitis attributed to ${canonicalDrug}. The ${adc.label} label calls for permanent discontinuation for grade 2 or higher ILD or pneumonitis.`,
          basis: `${adc.label} US prescribing information, section 5.1 (DailyMed https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${adc.setId}).`,
        });
      }
    }
    if (canonicalTerm === "neuropathy") {
      if (e.resolved) {
        delete patient.baselineNeuropathy;
        delete atoms.neuropathyGrade;
      } else {
        patient.baselineNeuropathy = [grade >= 2 ? "grade-2-or-higher" : "none-or-grade-1"];
        atoms.neuropathyGrade = grade;
      }
    }

    const cause = e.causality?.toLowerCase();
    const checkpoint = canonicalDrug ? CHECKPOINT_INHIBITORS.includes(canonicalDrug)
      : cause === "checkpoint" || cause === "checkpoint-inhibitor" || e.immunePrefix === "checkpoint";
    if (checkpoint) {
      // A contradiction is a record discrepancy even when the toxicity itself was mild.
      // Do not silently turn it into a new treatment line or a blanket class contraindication.
      const pd1 = canonicalDrug && !["ipilimumab", "tremelimumab", "relatlimab"].includes(canonicalDrug);
      for (const dimension of ["chlPriorCheckpoint", "mesoCheckpointHistory", "npcPriorPd1", "analPriorPd1"] as const) {
        if ((dimension === "npcPriorPd1" || dimension === "analPriorPd1") && !pd1) continue;
        const stated = patient[dimension];
        if (stated?.length !== 1 || !["none", "naive"].includes(stated[0])) continue;
        const agent = canonicalDrug ?? "checkpoint inhibitor";
        atoms.checkpointHistoryConflict = "conflict";
        conflicts.push({
          kind: "checkpoint-history-conflict", severity: "warning", dimension, eventIds: [e.id], values: [stated[0], agent],
          detail: `The recorded history says no prior checkpoint therapy, but a toxicity is attributed to ${agent}. Verify this conflict before treatment.`,
        });
      }
    }
    const immune = e.immuneRelated ?? (checkpoint || cause === "immune-mediated" || cause === "immune-related" || !!e.immunePrefix);
    if (grade < 2 || e.immuneRelated === false || (canonicalDrug && !checkpoint)) continue;
    if (!myocarditis && (!immune || grade < 3)) continue;
    // Preserve the broader review of possible myocarditis and other severe immune events.
    // Named checkpoint or explicit immune attribution is required for the grade-specific safety atoms.
    if (immune && (myocarditis || lung)) {
      peak(myocarditis ? "priorCheckpointMyocarditisGrade" : "priorCheckpointPneumonitisGrade", grade);
    }
    atoms.checkpointRechallengeHold = "hold";
    const attribution = [e.drugId, e.causality].filter(Boolean).join(", ");
    flags.push({
      kind: "checkpoint-rechallenge", severity: "hold", eventIds: [e.id], basis: CHECKPOINT_BASIS, drugId: canonicalDrug, grade,
      detail: `Grade ${grade} ${e.rawTerm}${attribution ? " (" + attribution + ")" : ""}. Review causality and the drug label before any checkpoint rechallenge. ` +
        (lung ? "The pembrolizumab label calls for permanent discontinuation for grade 3 or 4 immune-mediated pneumonitis."
          : myocarditis || grade === 4
          ? "The pembrolizumab label calls for permanent discontinuation for grade 2–4 immune-mediated myocarditis or a life-threatening grade 4 immune-mediated reaction."
          : "Check organ-specific criteria for permanent discontinuation, including whether a severe immune reaction recurred and needed systemic immunosuppression."),
    });
  }
  return flags;
}

const outcomes = { progression: "progressed", intolerance: "intolerant", "planned-completion": "completed" } as const;
function treatmentInput(
  events: CareEvent[], rows: Course[], { priorExposures, cumulativeDoses, anthracyclineEquivalent }: ReturnType<typeof exposures>,
  atoms: Atoms, doseFloors: string[], mediastinal: boolean, primaryId: string | undefined,
): BoardOptions {
  if (!rows.length) return { atoms }; // An empty log does not establish treatment-naive status.
  // A known part of a total is a floor under it. Read it where it already reaches the review dose, and, after
  // mediastinal radiotherapy, wherever any anthracycline was given, since the label describes an additive risk.
  const read = (key: string, total: { knownTotal: number; hasUnknownCourses: boolean } | undefined, threshold: number, lowered = false) => {
    if (!total) return;
    if (!total.hasUnknownCourses) atoms[key] = total.knownTotal;
    else if (total.knownTotal >= threshold || (lowered && total.knownTotal > 0)) {
      atoms[key] = total.knownTotal;
      doseFloors.push(key);
    }
  };
  // Only the first atom is an equivalent. The other two read the actual dose of that formulation.
  const totals = {
    priorDoxorubicinMgM2: anthracyclineEquivalent,
    priorEpirubicinMgM2: cumulativeDoses.epirubicin,
    priorLiposomalDoxorubicinMgM2: cumulativeDoses["pegylated-liposomal-doxorubicin"],
  };
  for (const { atom, holdAtMgM2 } of ANTHRACYCLINE_CUMULATIVE_ATOMS) read(atom, totals[atom], holdAtMgM2, mediastinal);
  read("priorCisplatinMgM2", cumulativeDoses.cisplatin, CISPLATIN_CUMULATIVE_REVIEW_MG_M2);
  const bleomycin = cumulativeDoses.bleomycin;
  if (bleomycin && (!bleomycin.hasUnknownCourses || bleomycin.knownTotal > BLEOMYCIN_REVIEW_UNITS)) {
    atoms.priorBleomycinUnits = bleomycin.knownTotal;
    if (bleomycin.hasUnknownCourses) doseFloors.push("priorBleomycinUnits");
  }
  const lu = [...new Set(rows.filter(r => LU_PSMA.includes(r.drug)).map(r => r.stop))];
  const cycles = lu.reduce((sum, stop) => sum + (stop?.cyclesCompleted ?? 0), 0);
  if (lu.length && lu.every(stop => stop?.cyclesCompleted !== undefined)) atoms.priorLuPsmaCycles = cycles;
  else if (cycles > 0) {
    atoms.priorLuPsmaCycles = cycles;
    doseFloors.push("priorLuPsmaCycles");
  }

  // Lines, prerequisites and recurrence intervals belong to the selected primary.
  const lines = rows.filter(r => r.primaryId === primaryId);
  if (!lines.length) return { atoms };
  const priorDrugs = [...new Set(lines.map(c => c.drug))];
  const priorLines: PriorLine[] = [];
  for (const { drug, start, stop } of lines) {
    if (stop?.reason === "patient-preference" || stop?.reason === "other") continue;
    priorLines.push({ drug, line: start?.line, outcome: stop ? outcomes[stop.reason] : "ongoing" });
  }
  const options: BoardOptions = { atoms, priorDrugs };
  // There is no "unknown outcome" PriorLine. Do not relabel a stopped course as ongoing or completed.
  if (priorLines.length) options.priorLines = priorLines;
  const completed = priorExposures.filter(e => e.primaryId === primaryId);
  const recurrence = (last: string) => events.find(e => e.kind === "progression" && e.effectiveAt >= last);
  const platinum = completed.filter(e => e.classes.includes("platinum"));
  const lastPlatinum = platinum.map(e => e.lastDoseDate).sort().at(-1);
  if (lastPlatinum && !lines.some(r => !r.stop && drugClassesOf(r.drug).includes("platinum")) &&
      !platinum.some(e => e.lastDoseDate === lastPlatinum && e.classExhausted)) {
    const relapse = recurrence(lastPlatinum);
    if (relapse) atoms.platinumFreeMonths = months(lastPlatinum, relapse.effectiveAt);
  }
  // The board applies the unqualified interval to every prior line. Keep it unset for mixed dates.
  const lastDates = new Set(completed.map(e => e.lastDoseDate));
  if (completed.length === lines.length && lastDates.size === 1) {
    const last = completed[0].lastDoseDate;
    const progression = recurrence(last);
    if (completed.every(e => e.classExhausted)) options.treatmentFreeInterval = "on-treatment";
    else if (progression) {
      const interval = months(last, progression.effectiveAt);
      atoms.monthsSinceLastDose = interval;
      options.treatmentFreeInterval = interval < 12 ? "under-12-months" : "12-months-or-more";
    }
  }
  return options;
}

function project(h: History, q: Query, heads: CareEvent[]) {
  const resolved = heads.map(e => [e, contentOf(h, e)] as const);
  const retracted = new Set(resolved.filter(([, content]) => !content).map(([e]) => h.roots.get(e.id)!));
  const events = resolved.flatMap(([, content]) => content && content.effectiveAt <= q.asOfClinical ? [content] : [])
    .sort(eventOrder);
  const timelineWarnings: TimelineWarning[] = [];
  const { owner, primaryId, belongs, diagnosis, ambiguousBase, unassigned } = primaryScope(h, events, q);
  if (unassigned.length) timelineWarnings.push({
    kind: "unassigned-primary", severity: "warning", eventIds: unassigned,
    detail: "Several primaries are possible. Specify a primary id before using these events as tumour-specific evidence.",
  });
  const primaryEvents = events.filter(belongs);
  const toxicityHistory = events.filter(e => e.kind === "toxicity").map(normalizeEvent);
  const rows = courses(events, h.roots, retracted, timelineWarnings, owner);
  const exposure = exposures(rows, q.asOfClinical);
  const lifetimeDrugs = [...new Set(rows.map(r => r.drug))];
  // A legacy log may switch cancer without identifying episodes. Preserve exposure across that
  // switch, while an explicit primary query or tagged history returns only the selected drugs.
  const unscoped = !q.primaryId && !events.some(e => "primaryId" in e && e.primaryId);
  const { latestObservations, conflictingObservations, nonInformativeResults, currentFacts,
    childScores, childFacts, hepaticFacts } = measurements(events, q, belongs);
  const trastuzumab = exposure.priorExposures.filter(e => e.drug === "trastuzumab")
    .sort((a, b) => a.lastDoseDate.localeCompare(b.lastDoseDate)).at(-1);
  const monthsSinceLastTrastuzumab = rows.some(r => r.drug === "trastuzumab" && !r.stop)
    ? undefined : trastuzumab?.treatmentFreeIntervalMonths;

  // Corrections have already been resolved. Keep every independent report on the latest clinical
  // date for each medicine. Neither the report time nor the event id can settle a disagreement.
  type Medication = EventOf<"comorbidity-or-context">;
  const latestMedicines = new Map<string, Medication[]>();
  for (const e of events) {
    if (e.kind === "comorbidity-or-context" && e.context === "comedication") {
      const key = e.drugId ?? e.drugClass;
      if (!key) throw new Error("A comedication needs a drugId or drugClass");
      const group = latestMedicines.get(key);
      if (group && group[0].effectiveAt === e.effectiveAt) group.push(e);
      else latestMedicines.set(key, [e]);
    }
  }
  const medicines: Medication[] = [];
  const comedicationConflicts: ComedicationConflict[] = [];
  for (const [key, group] of latestMedicines) {
    const active = group.filter(e => e.value !== "stopped" && e.value !== "none");
    medicines.push(...active);
    if (active.length && active.length < group.length) {
      // Keep the possible exposure for interaction checks. This is a status dispute, distinct
      // from the simultaneous CYP3A inhibitor and inducer conflict below.
      comedicationConflicts.push({
        kind: "comedication-conflict", severity: "hold", dimension: "comedication", drugs: [key],
        values: [...new Set(group.map(e => e.value))].sort(), eventIds: group.map(e => e.id).sort(),
        detail: `Conflicting reports on ${group[0].effectiveAt} say ${key} is active and stopped. Safety checks assume it is active pending pharmacist review.`,
      });
    }
  }
  const activeMedicines = [...new Set([
    ...rows.filter(c => !c.stop).map(c => c.drug),
    ...medicines.flatMap(e => e.drugId ? [e.drugId] : []),
  ])].sort();
  // What the active comedications mean for the safety screens. Values on one dimension are kept together.
  const comedicationFacts = new Map<string, { values: Set<string>; agents: Map<string, string> }>();
  for (const e of medicines) {
    const named = [
      ...(e.drugClass && Object.hasOwn(DIMENSIONS, e.drugClass) ? [[e.drugClass, e.value] as const] : []),
      ...(e.drugId ? COMEDICATION_FACTS[e.drugId] ?? [] : []),
    ];
    for (const [dimension, value] of named) {
      const entry = comedicationFacts.get(dimension) ?? { values: new Set<string>(), agents: new Map<string, string>() };
      entry.values.add(value);
      entry.agents.set(e.id, e.drugId ?? dimension);
      comedicationFacts.set(dimension, entry);
    }
  }
  for (const [dimension, entry] of comedicationFacts) {
    if (entry.values.size > 1) entry.values.delete("none");
    // Two confirmed inhibitors still require the stronger screen. An inducer remains a separate conflict.
    if (dimension === "cyp3a4Comedication" && entry.values.has("strong-inhibitor")) entry.values.delete("moderate-inhibitor");
    // Concurrent acid reducers are confirmed exposures. Retain both classes and project the PPI separately.
    if (dimension === "acidReducer") continue;
    // The screens act on a fact only when every stated value agrees, so two different exposures would silence both.
    if (entry.values.size > 1) {
      const drugs = [...entry.agents.values()], values = [...entry.values];
      const target = dimension === "cyp3a4Comedication" ? "CYP3A4-sensitive therapies" : "affected therapies";
      comedicationConflicts.push({
        kind: "comedication-conflict", severity: "hold", dimension, drugs, values, eventIds: [...entry.agents.keys()],
        detail: `${drugs.join(" and ")} give ${values.join(" and ")} on ${dimension}. Hold ${target} for pharmacist review of the full medicine list.`,
      });
    }
  }
  timelineWarnings.push(...comedicationConflicts);

  // An active course of two inhibitors of one class is usually a missing stop.
  const running = rows.filter(c => c.start && !c.stop);
  for (const [i, a] of running.entries()) {
    for (const b of running.slice(i + 1)) {
      if (a.drug === b.drug) continue;
      const shared = drugClassesOf(a.drug).filter(c => c.endsWith("-tki") && drugClassesOf(b.drug).includes(c));
      if (shared.length) timelineWarnings.push({
        kind: "overlapping-same-class", severity: "warning", eventIds: [...new Set([a.start!.id, b.start!.id])], drugs: [a.drug, b.drug],
        detail: `${a.drug} and ${b.drug} are both recorded as active, and both are ${shared.join(", ")} drugs: check whether a stop is missing from the record`,
      });
    }
  }
  // An entry check, not a dosing limit: a total typed as a per-cycle dose, or a digit out of place.
  for (const start of new Set(rows.flatMap(r => r.drug === "doxorubicin" && r.start ? [r.start] : []))) {
    if (start.doseConfirmed) continue;
    const per = start.dosePerCycleMgPerM2;
    const value = typeof per === "number" ? per : per?.doxorubicin;
    if (value !== undefined && value > 75) timelineWarnings.push({
      kind: "implausible-dose", severity: "warning", eventIds: [start.id], drugs: ["doxorubicin"], basis: DOXORUBICIN_DOSE_BASIS,
      detail: `a per-cycle doxorubicin dose of ${value} mg/m² is above the labelled 75 mg/m² per cycle: check the entry, and mark it confirmed if it is right; the totals read it as entered`,
    });
  }

  const radiotherapyFields = events.flatMap(e => {
    if (e.kind !== "radiotherapy-field") return [];
    // A dated single fraction is complete that day. A missing multi-fraction end is unresolved.
    const end = e.endDate ?? (e.fractions === 1 ? e.effectiveAt : undefined);
    const active = end ? end >= q.asOfClinical : e.effectiveAt === q.asOfClinical ? true : undefined;
    return [{ ...e, active }];
  });
  // A field known now but dated later is planned.
  const plannedRadiotherapyFields = knownHeads(h, q.asOfKnown ?? q.asOfClinical).flatMap(head => {
    const content = contentOf(h, head);
    return content?.kind === "radiotherapy-field" && content.effectiveAt > q.asOfClinical ? [content] : [];
  }).sort(eventOrder);

  const describe = (metric: string, value: number | string, unit: string | undefined, ageDays: number, freshnessDays: number) =>
    `${metric} ${value}${unit ? ` ${unit}` : ""} was recorded ${ageDays} days ago, beyond its ${freshnessDays}-day window`;
  const staleObservations: StaleObservation[] = Object.values(latestObservations).filter(o => o.stale).map(o => ({
    metric: o.metric, eventId: o.id, effectiveAt: o.effectiveAt, ageDays: o.ageDays, freshnessDays: o.freshnessDays,
    value: o.value, unit: o.unit, carriedForward: o.carriedForward, repeatRequired: true,
    reason: describe(o.metric, o.value, o.unit, o.ageDays, o.freshnessDays) + (o.carriedForward
      ? ", and is outside the reassuring range: it is still read until a repeat replaces it"
      : outsideReassuringRange(o) === false ? ": too old to reassure, so it is not read until repeated"
        : ": it cannot be judged without its own reference range, so it is not read until repeated"),
  }));
  const pregnancy = events.filter(e => e.kind === "comorbidity-or-context" && e.context === "pregnancy").at(-1) as
    EventOf<"comorbidity-or-context"> | undefined;
  const stalePregnancy = pregnancy && days(pregnancy.effectiveAt, q.asOfClinical) > freshnessOf(q, "pregnancy") ? pregnancy : undefined;
  if (stalePregnancy) {
    const ageDays = days(stalePregnancy.effectiveAt, q.asOfClinical), freshnessDays = freshnessOf(q, "pregnancy");
    const carriedForward = stalePregnancy.value !== "not-pregnant";
    staleObservations.push({
      metric: "pregnancy", eventId: stalePregnancy.id, effectiveAt: stalePregnancy.effectiveAt, ageDays, freshnessDays,
      value: stalePregnancy.value, carriedForward, repeatRequired: true,
      reason: describe("pregnancy status", stalePregnancy.value, undefined, ageDays, freshnessDays) + (carriedForward
        ? ": it is still read until it is confirmed" : ": it no longer says the patient is not pregnant, so it is not read until confirmed"),
    });
  }
  const repeatRequired = staleObservations.map(s => s.metric).sort();
  const resistanceEvidence = primaryEvents.flatMap(e => e.kind === "progression" && e.resistanceMutation
    ? [{ eventId: e.id, effectiveAt: e.effectiveAt, mutation: e.resistanceMutation, sites: e.sites }] : []);

  function toPatientInput(baseSituation: Situation) {
    const patient: PatientFacts = {};
    const cancer = diagnosis?.cancerId ?? baseSituation.cancer;
    const atoms: Atoms = {};
    for (const [key, value] of Object.entries(baseSituation)) {
      if (Array.isArray(value) && (patientDimensions.has(key) || (baseSituation.cancer === cancer && !ambiguousBase)))
        patient[key] = value;
    }
    let tissue = false;
    for (const e of events) {
      if (e.kind === "comorbidity-or-context" && e.context !== "comedication") {
        // An expired not-pregnant status says nothing now: fall back to what the caller states, or to nothing.
        if (e.context === "contraception") atoms.contraceptionStatus = e.value;
        else if (e === stalePregnancy && e.value === "not-pregnant") {
          if (baseSituation.pregnancyStatus) patient.pregnancyStatus = [...baseSituation.pregnancyStatus];
          else delete patient.pregnancyStatus;
        } else patient[contextKeys[e.context]] = [e.value];
      }
      if (e.kind === "specimen" && belongs(e)) {
        // A plasma specimen after tissue leaves the tissue result standing.
        if (e.specimen === "tissue") {
          patient.specimenSource = ["tissue"];
          tissue = true;
        } else if (!tissue) delete patient.specimenSource;
        if (e.reflexStatus === "complete") delete patient.her2Reflex;
        if (e.reflexStatus === "pending" && Object.keys(e.findings).some(k => HER2_DIMENSIONS.some(d => d === k)) &&
            e.assay === "ihc-2+") patient.her2Reflex = ["ihc-2-pending-ish"];
      }
    }
    for (const [dimension, { values }] of comedicationFacts) {
      // Situation has no P-gp inducer value. Preserve an explicitly recorded strong inducer for the sirolimus screen.
      if (dimension === "pgpComedication") {
        if (values.has("strong-inducer")) atoms.pgpComedication = "strong-inducer";
        const inhibitors = [...values].filter(v => v !== "strong-inducer").map(v => v === "strong-inhibitor" ? "inhibitor" : v);
        if (inhibitors.length) patient[dimension] = [...new Set(inhibitors)];
        continue;
      }
      // A stated anticoagulant dose is more specific than the drug's name.
      if (dimension === "anticoagulation" && patient.anticoagulation?.some(v => v !== "none")) continue;
      patient[dimension] = [...values];
    }
    if (comedicationConflicts.some(c => c.dimension === "cyp3a4Comedication"))
      atoms.cyp3a4ComedicationConflict = "hold";
    if (comedicationFacts.get("acidReducer")?.values.has("ppi")) atoms.activePpi = "active";
    for (const { drug, atom } of METHOTREXATE_INTERACTIONS) {
      if (activeMedicines.includes(drug)) atoms[atom] = "active";
    }
    if (medicines.some(e => (e.drugId ?? e.drugClass) === "warfarin")) atoms.anticoagulant = "warfarin";
    for (const [key, value] of currentFacts) {
      if (value === undefined) {
        delete patient[key];
        if (Object.hasOwn(observationDimensions, key)) delete patient[observationDimensions[key]];
      } else patient[key] = [value];
    }
    for (const e of Object.values(latestObservations)) {
      if (childPughMetric(e.metric)) continue;
      if (Object.hasOwn(observationDimensions, e.metric)) delete patient[observationDimensions[e.metric]];
      if (!e.stale || e.carriedForward) applyObservation(e, patient, atoms);
    }
    // Preserve the disagreement for drug-specific checks without claiming either QTc as definitive.
    if (conflictingObservations.some(c => c.metric === "qtc")) {
      delete patient.baselineQtc;
      atoms.qtcConflict = "conflict";
    }
    const conflicts: ProjectionConflict[] = [];
    projectChildPugh(childScores, childFacts, hepaticFacts, patient, atoms, conflicts);
    const clinicalFlags = projectToxicities(toxicityHistory, patient, atoms, conflicts);
    const mediastinal = radiotherapyFields.filter(f => f.totalGy > 0 && mediastinalField(f.site));
    if (mediastinal.length) atoms.priorMediastinalRadiotherapyGy = round(mediastinal.reduce((sum, f) => sum + f.totalGy, 0));
    const doseFloors: string[] = [];
    const options = treatmentInput(primaryEvents, rows, exposure, atoms, doseFloors, mediastinal.length > 0, primaryId);
    if (unscoped && diagnosis && rows.some(r => r.primaryId !== undefined && r.primaryId !== primaryId)) {
      options.priorDrugsForPrimary = options.priorDrugs ?? null;
      options.priorDrugs = lifetimeDrugs;
    }
    const parsed = resolveHer2Reflex(SituationSchema.parse({ cancer, ...patient }), atoms);

    if (trastuzumab && monthsSinceLastTrastuzumab !== undefined) {
      atoms.monthsSinceLastTrastuzumab = monthsSinceLastTrastuzumab;
      if (monthsSinceLastTrastuzumab < 7) clinicalFlags.push({
        kind: "trastuzumab-washout", severity: "warning", eventIds: [trastuzumab.stopEventId], basis: HERCEPTIN_BASIS,
        detail: `Last trastuzumab dose ${trastuzumab.lastDoseDate}. Because of cardiac risk, avoid anthracyclines if possible for up to 7 months after stopping Herceptin and monitor cardiac function closely if used. Counsel patients who can become pregnant about effective contraception for 7 months after the last dose.`,
      });
    }
    if (mediastinal.length) {
      const eq = exposure.anthracyclineEquivalent;
      const given = eq ? `; ${eq.knownTotal} mg/m² doxorubicin-equivalent is recorded${eq.hasUnknownCourses ? " so far, with courses still uncounted" : ""}` : "";
      clinicalFlags.push({
        kind: "anthracycline-after-mediastinal-radiotherapy", severity: "warning", eventIds: mediastinal.map(f => f.id),
        detail: `${atoms.priorMediastinalRadiotherapyGy} Gy to the mediastinum${given}. Review heart risk before any further anthracycline, even below the cumulative dose threshold.`,
        basis: MEDIASTINAL_BASIS,
      });
    }
    // A field that is running, or whose end is not recorded, or that is planned, reaches a pregnancy that continues.
    const fields = [...radiotherapyFields.filter(f => f.active !== false), ...plannedRadiotherapyFields];
    for (const alert of fields.length ? radiotherapyPregnancyAlerts(fields.map(f => radiotherapyId(f.site)), parsed, cancer) : []) {
      clinicalFlags.push({
        kind: "radiotherapy-in-pregnancy", severity: alert.severity, eventIds: fields.map(f => f.id),
        detail: `the patient is pregnant and a radiotherapy field is running or planned: ${alert.detail}`, basis: alert.basis,
      });
    }
    const safetyHolds = [
      ...comedicationConflicts, ...conflicts.filter(c => c.severity === "hold"), ...clinicalFlags.filter(f => f.severity === "hold"),
    ];
    const timeline = {
      primaryId, lifetimeDrugs, toxicityHistory, monthsSinceLastTrastuzumab, comedicationConflicts, safetyHolds, conflicts,
      timelineWarnings: [...timelineWarnings, ...conflicts],
      radiotherapyFields: [
        ...radiotherapyFields.map(f => ({ eventId: f.id, site: f.site, totalGy: f.totalGy, fractions: f.fractions, effectiveAt: f.effectiveAt, endDate: f.endDate, active: f.active, planned: false })),
        ...plannedRadiotherapyFields.map(f => ({ eventId: f.id, site: f.site, totalGy: f.totalGy, fractions: f.fractions, effectiveAt: f.effectiveAt, endDate: f.endDate, active: false as boolean | undefined, planned: true })),
      ],
      clinicalFlags, staleObservations, repeatRequired, doseFloors, resistanceEvidence, nonInformativeResults,
    };
    return { ...options, atoms, patient: parsed, timeline, safetyHolds };
  }
  return {
    events, activeMedicines, ...exposure, latestObservations, conflictingObservations, nonInformativeResults,
    staleObservations, repeatRequired, radiotherapyFields, plannedRadiotherapyFields, resistanceEvidence, timelineWarnings,
    primaryId, toxicityHistory, monthsSinceLastTrastuzumab, comedicationConflicts,
    progressions: primaryEvents.filter(e => e.kind === "progression"), toPatientInput,
  };
}

export function projectCareState(events: readonly CareEvent[], query: CareQuery) {
  const h = history(events), q = querySchema.parse(query);
  return project(h, q, visibleHeads(h, q));
}

export type CareState = ReturnType<typeof projectCareState>;
export type PatientInput = ReturnType<CareState["toPatientInput"]>;
// The board reads only its own options; the timeline's review items ride alongside unread.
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
    const input = state.toPatientInput({ cancer: model.situation.cancer });
    const board = assess(g, model, input);
    return { q, heads, state, board, timeline: input.timeline, result: decisions(board) };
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
  // A timeline hold needs to survive comparison even if no option-specific board rule consumes it.
  return {
    ...boardChanges(a.board, b.board), drivingEvents: [...drivers.values()].sort(eventOrder),
    beforeTimeline: a.timeline, afterTimeline: b.timeline,
  };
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
