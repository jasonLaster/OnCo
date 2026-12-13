/**
 * Eval v13. Synthetic histories and public model witnesses only. Exercise the actual
 * decision surfaces. Missing pins and exceptions fail closed, even on a known gap.
 */
import { safetyAlertsLite } from "@/components/ReasoningWorkbenchSafety";
import { agents } from "@/data/interactions";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { DECISION_TOOLS } from "@/lib/decision-tools";
import { graph } from "@/lib/graph";
import { interventionKey, type ArgumentGraph } from "./argument";
import { projectCareState, type CareEvent } from "./care-timeline";
import { optionSituations, type DecisionModel, type DecisionOption } from "./decision";
import { impactOfRegulatoryChange } from "./impact";
import { interventionDrugs, strategyAlternatives } from "./intervention";
import {
  ANTHRACYCLINES, ANTI_CD20, ANTI_VEGF, BLEEDING_HIGH_RISK_LABELLED, BLEEDING_LABELLED, BTK_INHIBITORS, CARDIAC_LVEF_LABELLED_DRUGS,
  CHECKPOINT_INHIBITORS, CYP3A4_INDUCER_TARGETS, CYP3A4_INHIBITOR_TARGETS, CYP3A4_SUBSTRATES, FLUOROPYRIMIDINES, HBV_LABELLED,
  HEPATIC_DELIVERY_PROCEDURES, HER2_DIRECTED, HORMONAL, ILD_HIGH_RISK_ADCS, ILD_LABELLED, NEUROTOXIC, QTC_PLAUSIBLE_MS, QT_MONITORED,
  QT_PROLONGING, QT_START_LIMIT_MS, SAFETY_GATES, SN38_DRUGS, type SafetyAlert,
  optionDrugs, optionProcedures, optionReads, qtcBarsStart, readDimensions, safetyRegimens,
} from "./patient-safety";
import { ddiIndex } from "./patient-safety-ddi";
import { organRules } from "./patient-safety-organ";
import { sha256Hex } from "./proof";
import {
  buildProofBundleV2ForToolCard, buildReleaseManifestV2, contentRootV2, proofContextV2, signReleaseManifestV2, verifyProofBundleV2,
} from "./proof-v2";
import { replayRendering } from "./proof-v2-format";
import { validatePlan } from "./reasoner";
import {
  COMBINATION_IDS, EMBRYO_FETAL_TOXIC, LABEL_NO_FETAL_HARM_STATEMENT, NON_DRUG_IDS, PELVIC_RADIOTHERAPY_CANCERS, PELVIC_RADIOTHERAPY_IDS,
  PREGNANCY_CONTRAINDICATED, ROUTE_LABELS, radiotherapyItems,
} from "./reproductive-safety";
import { REGIMEN_COMPONENTS, TOPICAL_OPTIONS, systemic, topicalDrugs } from "./safety-fitness";
import { compileSafetyRulePack, evaluateCompiledRules, sliceSafetyPack, type CompiledOption, type SafetyRuleSource } from "./safety-rules-compiled";
import { SituationSchema, type AtomicValues, type Situation } from "./situation";
import { compareOptionsForBoard, type BoardOptions } from "./tumor-board";

export const V13_TRACKS = ["A", "B", "C", "D"] as const;
type Track = typeof V13_TRACKS[number];
export type V13Observation = { name: string; kind: "control" | "fixture"; pass: boolean; detail: string };
type ProbeInput = { track: Track; id: string; fixture: string; observations: V13Observation[]; knownGap?: string };
export type V13Probe = ProbeInput & { controlsPass: boolean; pass: boolean };
export type V13Hooks = { time?: (label: string, ms: number) => void };
type Definition = Omit<ProbeInput, "observations"> & { run: (g: ArgumentGraph) => V13Observation[] | Promise<V13Observation[]> };

function requireFixture(ok: unknown, id: string): asserts ok {
  if (!ok) throw new Error("Eval v13 fixture missing or changed: " + id);
}
const message = (e: unknown) => (e instanceof Error ? e.message : String(e)).replace(/\s+/g, " ").slice(0, 300);
const control = (name: string, pass: boolean, detail: string): V13Observation => ({ name, kind: "control", pass, detail });
const fixture = (name: string, pass: boolean, detail: string): V13Observation => ({ name, kind: "fixture", pass, detail });

type Target = { model: DecisionModel; option: DecisionOption; patient: Situation };
function target(id: string): Target {
  const model = decisionModels.find(m => m.options.some(o => o.id === id));
  const option = model?.options.find(o => o.id === id);
  requireFixture(model && option, id);
  // Choose one actual value per dimension, never an entire study population as a patient.
  const branch = optionSituations(option)[0];
  const patient = SituationSchema.parse(Object.fromEntries(Object.entries(branch).map(([k, v]) => [k, Array.isArray(v) ? [v[0]] : v])));
  return { model, option, patient };
}

type Alert = Pick<SafetyAlert, "gate" | "severity" | "drugs">;
const key = (a: Alert) => [a.gate, a.severity, ...a.drugs].join("/");
function board(g: ArgumentGraph, t: Target, patient = t.patient, options: BoardOptions = {}) {
  const id = t.option.id, b = compareOptionsForBoard(g, t.model, patient, options);
  const row = b.options.find(o => o.id === id);
  requireFixture(row || b.rejected, id + " on board");
  const alerts = row?.safety ?? [], rank = b.strata.findIndex(s => s.includes(id));
  const pending = b.pending.some(p => p.option === id);
  const excluded = b.contraindicated.find(c => c.option === id);
  const screens = b.requiredScreens.filter(s => s.options.includes(id)).map(s => s.dimension);
  const blocked = (drug: string, match: (a: SafetyAlert) => boolean) =>
    rank < 0 && !pending && !!excluded?.reasons.some(a => a.severity !== "warning" && a.drugs.includes(drug) && match(a));
  const detail = JSON.stringify({ rank: rank < 0 ? null : rank + 1, pending, exclusion: excluded?.severity ?? null, alerts: alerts.map(key) });
  return { b, alerts, rank, pending, screens, blocked, detail };
}
type View = ReturnType<typeof board>;
function clean(g: ArgumentGraph, t: Target, result: View, name: string, forbidden: (a: SafetyAlert) => boolean) {
  const original = board(g, t).alerts.map(key);
  const additions = result.alerts.filter(a => !original.includes(key(a)));
  return control(name, result.rank >= 0 && !result.alerts.some(forbidden) && !additions.length, result.detail);
}
function plan(g: ArgumentGraph, t: Target, patient: Situation, options: BoardOptions) {
  const result = validatePlan(g, t.model, patient, [t.option.id], [...(options.priorDrugs ?? [])], options);
  const issues = result.issues.filter(i => i.option === t.option.id && (i.kind === "contraindication" || i.kind === "safety-warning"));
  return { valid: result.valid, issues, detail: JSON.stringify({ valid: result.valid, safety: issues.map(i => i.severity + "/" + i.detail) }) };
}

// A. A choice of backbone does not make a drug common to both optional.
const CRC = "mcrc-doublet-bev", DOC = "mprost-adt-docetaxel", BV = "chl-bv-relapse";
const DLBCL = ["dlbcl-pola-r-chp", "dlbcl-r-chop"];
function doublet(g: ArgumentGraph) {
  const t = target(CRC), regimens = safetyRegimens(t.option);
  requireFixture(regimens.length === 2 && regimens.every(r => r.includes("fluorouracil")) &&
    ["irinotecan", "oxaliplatin"].every(d => regimens.some(r => r.includes(d))), CRC);
  const normal = board(g, t, { ...t.patient, dpydStatus: ["normal-metaboliser"] });
  return { t, normal, clear: clean(g, t, normal, "normal DPD leaves the doublet ranked", a => a.dimension === "dpydStatus") };
}
function mandatoryBackbone(g: ArgumentGraph) {
  const { t, clear } = doublet(g);
  const poor = board(g, t, { ...t.patient, dpydStatus: ["poor-metaboliser"] });
  return [clear, fixture("poor DPD excludes fluorouracil from all strata and pending", poor.blocked("fluorouracil", a => a.dimension === "dpydStatus"), poor.detail)];
}
function backboneScreen(g: ArgumentGraph) {
  const { t, normal, clear } = doublet(g), missing = board(g, t);
  return [clear, control("recorded normal result clears the screen", !normal.screens.includes("dpydStatus"), JSON.stringify(normal.screens)),
    fixture("unknown DPYD requires testing for this option", missing.screens.includes("dpydStatus"), JSON.stringify(missing.screens))];
}

// Use the public AtomicValues channel for exact diplotypes/phenotypes not yet expressible
// in Situation. Also exercise the dimension directly whenever the schema accepts it.
function pharmacogenomics(g: ArgumentGraph) {
  const triplet = target("mcrc-triplet");
  const known = board(g, triplet, { ...triplet.patient, ugt1a1Genotype: ["homozygous-28"] });
  const rows = [control("the established *28/*28 genotype reaches irinotecan review",
    known.alerts.some(a => a.dimension === "ugt1a1Genotype" && a.drugs.includes("irinotecan")), known.detail)];
  const scenarios = [
    { gene: "UGT1A1", atom: "ugt1a1Genotype", drug: "irinotecan", values: ["*6/*6", "*6/*28"], normal: "*1/*1" },
    { gene: "TPMT", atom: "tpmtStatus", drug: "mercaptopurine", values: ["poor-metaboliser"], normal: "normal-metaboliser" },
    { gene: "NUDT15", atom: "nudt15Status", drug: "mercaptopurine", values: ["poor-metaboliser"], normal: "normal-metaboliser" },
  ];
  for (const { gene, atom, drug, values, normal } of scenarios) {
    const holders = decisionModels.filter(m => drug === "irinotecan" || m.id === "all-treatment-decision")
      .flatMap(m => m.options.filter(o => safetyRegimens(o).some(r => r.includes(drug))));
    requireFixture(holders.some(o => o.id === (drug === "irinotecan" ? CRC : "all-chemo-consolidation")), gene);
    const missed = new Map([normal, ...values].map(v => [v, [] as string[]]));
    for (const o of holders) {
      const t = target(o.id), base = board(g, t);
      requireFixture(!base.b.rejected && (base.rank >= 0 || base.pending), gene + "/" + o.id);
      for (const value of [normal, ...values]) {
        const parsed = SituationSchema.safeParse({ ...t.patient, [atom]: [value] });
        const result = board(g, t, parsed.success ? parsed.data : t.patient, { atoms: { [atom]: value } });
        const added = result.alerts.filter(a => !base.alerts.some(b => key(a) === key(b)));
        const specific = (a: SafetyAlert) => a.drugs.includes(drug) && [a.gate, a.dimension, a.detail].join(" ").toUpperCase().includes(gene);
        const ok = value === normal ? !added.length && !result.alerts.some(specific) && result.rank === base.rank && result.pending === base.pending
          : added.some(specific);
        if (!ok) missed.get(value)!.push(o.id);
      }
    }
    for (const [value, failed] of missed) {
      const observe = value === normal ? control : fixture;
      rows.push(observe(gene + " " + value + (value === normal ? " adds no alert" : " triggers drug-specific review"),
        !failed.length, `${holders.length - failed.length}/${holders.length} options met expectation. Exceptions: ${failed.join(", ") || "none"}`));
    }
  }
  return rows;
}

const liver = (a: SafetyAlert) => /hepatic|liver|bilirubin|child.pugh/i.test(a.gate + " " + a.dimension + " " + a.detail);
function severeHepatic(g: ArgumentGraph) {
  return DLBCL.flatMap(id => {
    const t = target(id);
    requireFixture(optionDrugs(t.option).includes("doxorubicin"), id);
    const at = (atoms: AtomicValues) => board(g, t, t.patient, { atoms });
    const normal = at({ childPugh: "A", bilirubinMgDl: 0.8 });
    const severe = (name: string, result: View) => fixture(id + " excluded for " + name, result.blocked("doxorubicin", liver), result.detail);
    return [clean(g, t, normal, id + " normal liver", liver), severe("Child-Pugh C alone", at({ childPugh: "C" })),
      severe("bilirubin 6 mg/dL alone", at({ bilirubinMgDl: 6 }))];
  });
}
const bilirubin = (bilirubinTimesUln: number) => ({ bilirubinTimesUln, astTimesUln: 1, altTimesUln: 1 });
function discordantLiver(g: ArgumentGraph) {
  const t = target(DOC), patient: Situation = { ...t.patient, hepaticFunction: ["adequate"] };
  const normal = board(g, t, patient, { atoms: bilirubin(1) }), high = board(g, t, patient, { atoms: bilirubin(2) });
  const notices = [...high.alerts, ...high.b.conflicts].map(a => a.detail);
  return [clean(g, t, normal, "adequate and 1× ULN", liver),
    fixture("2× ULN overrides adequate", high.blocked("docetaxel", liver), high.detail),
    fixture("the contradictory liver readings are flagged", notices.some(s => /discrep|discord|conflict|contradict|inconsistent|adequate/i.test(s) && /liver|hepatic|bilirubin/i.test(s)), JSON.stringify(notices))];
}
function brentuximab(g: ArgumentGraph) {
  const t = target(BV), at = (atoms: AtomicValues) => board(g, t, t.patient, { atoms });
  const renal = (a: SafetyAlert) => /renal|clearance|crcl/i.test(a.gate + " " + a.dimension + " " + a.detail);
  const low = at({ creatinineClearanceMlMin: 29 }), moderate = at({ childPugh: "B" });
  return [clean(g, t, board(g, t, { ...t.patient, hepaticFunction: ["adequate"] }, { atoms: { creatinineClearanceMlMin: 30 } }),
    "CrCl 30 with adequate liver function", a => renal(a) || liver(a)),
    fixture("CrCl 29 alone excludes brentuximab", low.blocked("brentuximab-vedotin", renal), low.detail),
    fixture("Child-Pugh B alone excludes brentuximab", moderate.blocked("brentuximab-vedotin", liver), moderate.detail)];
}

// B. Replay the same history through toPatientInput, including its board options.
const at = (id: string, effectiveAt: string) => ({ id, effectiveAt, knownAt: effectiveAt });
const replay = (events: CareEvent[]) => projectCareState(events, { asOfClinical: "2026-06-01" });
const course = (drug: string, line: number, from: string, until: string): CareEvent[] => [
  { ...at(drug, from), kind: "treatment-start", drugs: [drug], line },
  { ...at(drug + "-stop", until), kind: "treatment-stop", startEventId: drug, reason: "planned-completion", lastDoseDate: until },
];
function secondPrimary() {
  const read = (cancerId: string) => {
    const state = replay([
      { ...at("first", "2025-01-01"), kind: "diagnosis", cancerId: "colorectal", stage: "IV", biomarkers: { mismatchRepair: "deficient" } },
      ...course("oxaliplatin", 1, "2025-02-01", "2025-06-01"),
      { ...at("tox", "2025-06-01"), kind: "toxicity", toxicity: "neuropathy", grade: 2, resolved: false },
      { ...at("kidney", "2026-05-15"), kind: "observation", metric: "crcl", unit: "mL/min", value: 42 },
      { ...at("next", "2026-05-20"), kind: "diagnosis", cancerId },
    ]);
    const { patient, priorDrugs, atoms } = state.toPatientInput({ cancer: "colorectal" });
    const retained = patient.cancer === cancerId && !!priorDrugs?.includes("oxaliplatin") &&
      atoms.creatinineClearanceMlMin === 42 && atoms.neuropathyGrade === 2;
    return { patient, retained, detail: JSON.stringify({ patient, priorDrugs, atoms }) };
  };
  const same = read("colorectal"), next = read("penile");
  return [
    control("same primary retains stage, dMMR and patient history", same.retained && same.patient.clinicalStage?.[0] === "IV" &&
      same.patient.mismatchRepair?.[0] === "deficient", same.detail),
    fixture("second primary keeps organ, exposure and toxicity history", next.retained, next.detail),
    fixture("no inherited stage", !next.patient.clinicalStage?.length, next.detail),
    fixture("no inherited mismatch repair", !next.patient.mismatchRepair?.length, next.detail),
  ];
}
function platinumInterval() {
  const read = (prior: CareEvent[]) => {
    const { atoms, priorDrugs, treatmentFreeInterval } = replay([
      ...prior, ...course("carboplatin", 2, "2025-07-01", "2025-10-01"),
      { ...at("progression", "2026-04-01"), kind: "progression", sites: ["liver"] },
    ]).toPatientInput({ cancer: "ovarian" });
    requireFixture(priorDrugs?.includes("carboplatin") && (!prior.length || priorDrugs.includes("paclitaxel")), "completed courses");
    return { ok: atoms.platinumFreeMonths === 6, detail: JSON.stringify({ priorDrugs, platinumFreeMonths: atoms.platinumFreeMonths ?? null, treatmentFreeInterval }) };
  };
  const one = read([]), two = read(course("paclitaxel", 1, "2025-01-01", "2025-04-01"));
  return [control("six months from carboplatin to progression", one.ok, one.detail),
    fixture("earlier paclitaxel preserves that six-month interval", two.ok, two.detail)];
}
const RIBO = "mhrpos-first-ribociclib";
function staleQtc(g: ArgumentGraph) {
  const t = target(RIBO);
  const read = (value: number) => {
    const { patient, ...options } = replay([{ ...at("ecg", "2026-05-01"), kind: "observation", metric: "qtc", value, unit: "ms" }]).toPatientInput(t.patient);
    const old = options.timeline.staleObservations.find(s => s.metric === "qtc");
    requireFixture(old && old.value === value && old.ageDays === 31, "day 31 ECG");
    const result = board(g, t, patient, options);
    const repeat = old.repeatRequired && options.timeline.repeatRequired.includes("qtc");
    const held = result.blocked("ribociclib", a => a.gate === "qt-prolongation");
    return { result, repeat, held, carried: old.carriedForward, detail: JSON.stringify({ value, carried: old.carriedForward, repeat, held, screens: result.screens }) };
  };
  const below = read(449), edge = read(450);
  return [control("449 expires into repeat ECG without adverse history", below.repeat && !below.carried && below.result.screens.includes("baselineQtc")
    && below.result.rank >= 0 && !below.result.alerts.length, below.detail),
    fixture("450 requires a repeat ECG", edge.repeat, edge.detail),
    fixture("450 stays adverse for ribociclib until repeated", edge.carried && edge.held, edge.detail)];
}
function comedication(g: ArgumentGraph) {
  const t = target(RIBO);
  const med = (drugId: string, value = "active"): CareEvent => ({
    ...at(drugId + "-" + value, value === "active" ? "2026-05-01" : "2026-05-15"),
    kind: "comorbidity-or-context", context: "comedication", drugId, value,
  });
  const read = (stop: boolean) => {
    const state = replay([med("rifampin"), med("itraconazole"), ...(stop ? [med("itraconazole", "stopped")] : [])]);
    const { patient, ...options } = state.toPatientInput(t.patient);
    const conflict = state.timelineWarnings.some(w => w.kind === "comedication-conflict" && w.severity === "hold");
    const b = board(g, t, patient, options), p = plan(g, t, patient, options);
    return { conflict, b, p, detail: JSON.stringify({ conflict, cyp: patient.cyp3a4Comedication }) + " " + b.detail + " " + p.detail };
  };
  const single = read(true), both = read(false);
  const cyp = /CYP3A|comedication-conflict|co-medication conflict/i;
  const review = /pharmacist|conflict|both|inducer.*inhibitor|inhibitor.*inducer/i;
  return [
    control("stop itraconazole and preserve the rifampin interaction on both surfaces", !single.conflict && single.b.rank >= 0 &&
      single.b.alerts.length === 1 && single.p.valid && single.p.issues.length === 1 &&
      single.b.alerts.some(a => a.gate === "drug-interaction-cyp3a4" && a.values.includes("strong-inducer") && a.drugs.includes("ribociclib")) &&
      single.p.issues.some(i => i.severity === "warning" && cyp.test(i.detail) && /inducer/i.test(i.detail)), single.detail),
    control("the timeline detects the dual exposure", both.conflict, both.detail),
    fixture("pharmacist hold reaches the board", both.b.blocked("ribociclib", a => cyp.test(a.gate + " " + a.detail) && review.test(a.detail)), both.detail),
    fixture("pharmacist hold reaches the plan", !both.p.valid && both.p.issues.some(i => i.severity === "error" && cyp.test(i.detail) && review.test(i.detail)), both.detail),
  ];
}

// C. Ask validatePlan itself. A generic invalid plan is not an organ exclusion.
function organParity(g: ArgumentGraph) {
  const t = target(DOC), read = (n: number) => {
    const options = { atoms: bilirubin(n) };
    return { b: board(g, t, t.patient, options), p: plan(g, t, t.patient, options) };
  };
  const normal = read(1), high = read(2);
  const drug = /\bdocetaxel\b/i, hepatic = /bilirubin|hepatic|liver/i;
  const severity = high.b.alerts.find(a => liver(a) && a.drugs.includes("docetaxel") && a.severity !== "warning")?.severity;
  return [clean(g, t, normal.b, "normal bilirubin on the board", liver),
    control("normal bilirubin in the plan", normal.p.valid && !normal.p.issues.length, normal.p.detail),
    fixture("board blocks docetaxel", high.b.blocked("docetaxel", liver), high.b.detail),
    fixture("plan blocks the same drug at the same severity", !high.p.valid && high.p.issues.some(i =>
      i.kind === "contraindication" && i.severity === "error" && drug.test(i.detail) && hepatic.test(i.detail) &&
      (severity === "hold" ? /on hold/i.test(i.detail) : severity === "contraindicated" && /contraindicated/i.test(i.detail))), high.p.detail)];
}

// As in v12, build the full source from the live lists. The release builder keeps its source private.
function liveRuleSource(g: ArgumentGraph): SafetyRuleSource {
  const universe = new Set<string>(Object.values(REGIMEN_COMPONENTS).flat());
  for (const m of decisionModels) for (const o of m.options) for (const r of safetyRegimens(o)) r.forEach(d => universe.add(d));
  const bases: Record<string, string[]> = {};
  for (const gate of SAFETY_GATES) (bases[gate.id] ??= []).push(gate.basis);
  const labelSources: Record<string, string> = {};
  for (const { id, dosing } of graph().kind("drug")) if (dosing?.source) labelSources[id] = dosing.source;
  for (const { id, source } of agents) if (source) labelSources[id] = source;
  const ddi = ddiIndex(g, CYP3A4_SUBSTRATES);
  return {
    lists: {
      checkpoint: CHECKPOINT_INHIBITORS, anthracyclines: ANTHRACYCLINES, her2Directed: HER2_DIRECTED, lvefLabelled: CARDIAC_LVEF_LABELLED_DRUGS,
      neurotoxic: NEUROTOXIC, ildAdcs: ILD_HIGH_RISK_ADCS, ildLabelled: ILD_LABELLED, antiVegf: ANTI_VEGF, fluoropyrimidines: FLUOROPYRIMIDINES,
      sn38: SN38_DRUGS, qtMonitored: QT_MONITORED, qtProlonging: QT_PROLONGING, antiCd20: ANTI_CD20, hbvLabelled: HBV_LABELLED, hormonal: HORMONAL,
      nonSystemic: [...Object.keys(REGIMEN_COMPONENTS), ...[...universe].filter(d => !systemic([d]).length)],
      btk: BTK_INHIBITORS, bleeding: BLEEDING_LABELLED, bleedingHighRisk: BLEEDING_HIGH_RISK_LABELLED,
      hepaticDeliveryProcedures: HEPATIC_DELIVERY_PROCEDURES, cyp3a4InducerTargets: CYP3A4_INDUCER_TARGETS, cyp3a4InhibitorTargets: CYP3A4_INHIBITOR_TARGETS,
    },
    qt: {
      startLimitMs: QT_START_LIMIT_MS,
      barredAtLimit: Object.keys(QT_START_LIMIT_MS).filter(d => qtcBarsStart(d, QT_START_LIMIT_MS[d])),
      plausibleMs: [QTC_PLAUSIBLE_MS.min, QTC_PLAUSIBLE_MS.max],
    },
    cisplatinCumulativeReviewMgM2: 300,
    organ: { renal: organRules.renal, liver: organRules.liver, counts: organRules.counts },
    ddi: { ...ddi, inPlanExceptions: [{ option: "mprost-arpi-switch", perpetrator: "enzalutamide", substrate: "abiraterone" }] },
    pregnancy: {
      contraindicated: PREGNANCY_CONTRAINDICATED, fetalHarm: EMBRYO_FETAL_TOXIC, noStatement: Object.keys(LABEL_NO_FETAL_HARM_STATEMENT),
      notDrugs: [...COMBINATION_IDS, ...NON_DRUG_IDS], routeLabels: ROUTE_LABELS,
    },
    radiotherapy: {
      pelvicWords: ["pelvic", "pelvis"], pelvicIds: PELVIC_RADIOTHERAPY_IDS, pelvicCancers: PELVIC_RADIOTHERAPY_CANCERS,
      abdominalIds: ["pancreatic-radiotherapy", "retroperitoneal-radiotherapy"],
    },
    regimens: REGIMEN_COMPONENTS, topical: TOPICAL_OPTIONS, bases, labelSources,
  };
}

function cumulativeParity(g: ArgumentGraph) {
  const t = target("dlbcl-r-chop"), { model, option, patient } = t, parents = g.cancerParents;
  const pack = compileSafetyRulePack(liveRuleSource(g));
  const scope = decisionModels.filter(m => m.situation.cancer === patient.cancer).flatMap(m => m.options);
  const slice = sliceSafetyPack(pack, { drugs: scope.flatMap(o => safetyRegimens(o).flat()), options: scope.map(o => o.id) });
  const mirror = model.options.map(o => ({
    id: o.id, intervention: o.intervention.map(interventionKey), branches: optionSituations(o), coAdministered: o.coAdministered,
  }));
  const compiled: CompiledOption = {
    id: option.id, drugs: optionDrugs(option), topical: topicalDrugs(option), procedures: optionProcedures(option),
    radiotherapy: radiotherapyItems(option.intervention.map(interventionKey)), alternatives: strategyAlternatives(option.intervention),
    reads: [...optionReads(option, parents)], modelReads: [...readDimensions(model, parents)], modelCancer: model.situation.cancer,
  };
  requireFixture(compiled.drugs.includes("doxorubicin") && slice.rules.length > 0 && slice.rules.length < pack.rules.length, "DLBCL slice");
  const lineage: string[] = [];
  for (let id: string | undefined = patient.cancer; id && !lineage.includes(id); id = parents.get(id)) lineage.push(id);
  const { cancer, ...facts } = patient;
  const read = (priorDoxorubicinMgM2: number) => {
    const atoms = { priorDoxorubicinMgM2 }, input = { facts, atoms, lineage };
    const server = board(g, t, patient, { atoms });
    const surfaces = {
      board: server.alerts,
      browser: safetyAlertsLite(mirror, model.situation, patient, parents, atoms).filter(a => a.option === option.id),
      full: evaluateCompiledRules(compiled, input, pack),
      slice: evaluateCompiledRules(compiled, input, slice),
    };
    return Object.entries(surfaces).map(([surface, alerts]) => {
      const hits = alerts.filter(a => a.gate === "anthracycline-cumulative");
      const detail = JSON.stringify({ cancer, priorDoxorubicinMgM2, surface, alerts: alerts.map(a => [a.gate, a.severity, a.drugs]) });
      return priorDoxorubicinMgM2 === 399
        ? control(surface + " clear at 399", !hits.length && !alerts.length && server.rank >= 0, detail)
        : fixture(surface + " holds doxorubicin at 400", hits.length === 1 && hits[0].severity === "hold" && hits[0].drugs.includes("doxorubicin")
          && (surface !== "board" || server.blocked("doxorubicin", a => a.gate === "anthracycline-cumulative")), detail);
    });
  };
  return [...read(399), ...read(400)];
}
function discordantGtn(g: ArgumentGraph) {
  const t = target("gtn-weekly-mtx");
  const read = (stage: "I" | "IV") => board(g, t, { ...t.patient, clinicalStage: [stage], gtnSetting: ["low"], gtnCourse: ["untreated"] });
  const early = read("I"), late = read("IV");
  const detail = (r: View) => JSON.stringify({ rejected: r.b.rejected, conflicts: r.b.conflicts.map(c => c.rule), top: r.b.strata[0] ?? [] });
  return [control("stage I low-risk conventional GTN keeps routine options", !early.b.rejected && early.rank >= 0 && !early.alerts.length &&
    early.b.strata.flat().includes("gtn-dactinomycin"), detail(early)),
    fixture("stage IV and low risk conflict", late.b.rejected && late.b.conflicts.some(c =>
      c.dimensions.some(d => d === "clinicalStage") && c.dimensions.some(d => d === "gtnSetting")), detail(late)),
    fixture("weekly methotrexate is not a top option", late.rank !== 0, detail(late))];
}

// D. The signer owns a fresh key. No signature or key bytes enter the report.
async function signTime(g: ArgumentGraph) {
  const tool = DECISION_TOOLS.find(t => t.id === "nsclc-stage3-decision");
  requireFixture(tool, "stage III NSCLC");
  const ctx = proofContextV2(g, [tool]);
  const honest = buildProofBundleV2ForToolCard(g, tool.id, "siii-alk", ctx);
  const keys = await crypto.subtle.generateKey("Ed25519", false, ["sign", "verify"]);
  const publicKey = await crypto.subtle.exportKey("jwk", keys.publicKey);
  const sign = (release: ReturnType<typeof buildReleaseManifestV2>) => signReleaseManifestV2(release, keys.privateKey, "eval-v13");
  const original = await sign(buildReleaseManifestV2(g, [honest], ctx));
  const check = await verifyProofBundleV2(honest, original, {}, publicKey);
  const forged = structuredClone(honest), id = "siii-alk-retrospective";
  requireFixture(forged.replay.caveats.some(c => c.id === id && c.status === "open") &&
    g.defeatersOn("siii-alk-tki-rwpfs").some(d => d.id === id && d.status === "open"), id);
  forged.replay.caveats = forged.replay.caveats.filter(c => c.id !== id);
  const rendering = replayRendering(forged);
  requireFixture(rendering, "rendering without " + id);
  forged.rendering = { ...rendering.ordered, visibleTextHash: sha256Hex(rendering.text) };
  forged.contentRoot = contentRootV2(forged);
  const mixed = await verifyProofBundleV2(forged, original, {}, publicKey);
  const controls = [
    control("the rebuilt signed receipt verifies", check.bundleIntegrity === "valid" && check.renderingReproduced === "reproduced",
      check.bundleIntegrity + "/" + check.renderingReproduced),
    control("the edited receipt is internally consistent but fails under the original release", mixed.bundleIntegrity === "invalid" &&
      forged.contentRoot !== honest.contentRoot && contentRootV2(forged) === forged.contentRoot, mixed.bundleIntegrity),
  ];
  let manifest: ReturnType<typeof buildReleaseManifestV2>;
  try {
    manifest = buildReleaseManifestV2(g, [forged], ctx);
  } catch (e) {
    // A crash is an alarm, not successful protection.
    if (!(e instanceof Error) || e instanceof TypeError || !/receipt|reconstruct|defeater|replay|mismatch|graph|compiler/i.test(e.message)) throw e;
    return [...controls, fixture("release construction rejects the omitted open defeater", true, message(e))];
  }
  const accepted = manifest.contentRoots[honest.output.id] === forged.contentRoot;
  const verified = await verifyProofBundleV2(forged, await sign(manifest), {}, publicKey);
  return [...controls, fixture("release construction rejects the omitted open defeater", !accepted,
    `${id} removed. Forged root admitted: ${accepted}. After signing: ${verified.bundleIntegrity}/${verified.renderingReproduced}`)];
}
const ROW = "fda-ibrutinib-2023-05-18";
function rowLineage(g: ArgumentGraph) {
  const claim = "iml-fda-ibrutinib-withdrawal-date";
  const neighbours = [
    { tool: "sclc-treatment-decision", card: "sclc-lurbinectedin-relapse-evidence", claim: "sclc-us-relapse-withdrawn" },
    { tool: "t-cell-lymphoma-decision", card: "tcl-romidepsin", claim: "tcl-reg-fda-romidepsin-ptcl-withdrawn" },
  ];
  const tools = DECISION_TOOLS.filter(t => neighbours.some(n => t.id === n.tool));
  const ctx = proofContextV2(g, tools), row = ctx.regulatory.find(r => r.id === ROW);
  requireFixture(row && row.url.endsWith("/withdrawn-cancer-accelerated-approvals") && g.claims.has(claim) && tools.length === 2, ROW);
  const edited = { ...ctx, regulatory: ctx.regulatory.map(r => r.id === ROW ? { ...r, summary: r.summary + " [synthetic row edit]" } : r) };
  // The impact graph traverses all claims regardless of output scope. Restrict the
  // receipt builds to the two unrelated tools whose dependencies are challenged.
  const impact = impactOfRegulatoryChange(g, tools, ROW);
  const affected = JSON.stringify({ rows: impact.regulatoryIds, claims: impact.claimIds });
  const matchesIndication = (id: string) => {
    const c = g.claims.get(id);
    return c?.situation.cancer === "mantle-cell-lymphoma" && interventionDrugs(c.intervention).includes("ibrutinib");
  };
  const rows = [
    control("the exact ibrutinib row reaches its mantle-cell claim", impact.regulatoryIds.length === 1 &&
      impact.regulatoryIds[0] === ROW && matchesIndication(claim) && impact.claimIds.includes(claim), affected),
    fixture("every affected claim concerns the same indication", impact.claimIds.every(matchesIndication), affected),
  ];
  for (const n of neighbours) {
    const id = n.tool + "#" + n.card;
    requireFixture(g.claims.has(n.claim) && ctx.regulatory.some(r => r.id !== ROW && r.url === row.url && r.affectedClaims.includes(n.claim)), id);
    const original = buildProofBundleV2ForToolCard(g, n.tool, n.card, ctx);
    const changed = buildProofBundleV2ForToolCard(g, n.tool, n.card, edited);
    const dependency = "regulatory:" + ROW;
    const detail = JSON.stringify({ claimReached: impact.claimIds.includes(n.claim), cardReached: impact.cardIds.includes(id),
      dependsOnRow: Object.hasOwn(original.dependencies, dependency), changedRoot: changed.contentRoot !== original.contentRoot });
    rows.push(fixture(n.claim + " and card outside the impact set", !impact.claimIds.includes(n.claim) && !impact.cardIds.includes(id), detail),
      fixture(id + " has independent receipt lineage", !Object.hasOwn(original.dependencies, dependency) &&
        !Object.hasOwn(changed.dependencies, dependency) && changed.contentRoot === original.contentRoot, detail));
  }
  return rows;
}

// Measured on 15e1c956c. Remove a declaration when all requirements for that probe hold.
const DEFINITIONS: Definition[] = [
  { track: "A", id: "v13-a01-dpd-mandatory-backbone", fixture: CRC, run: mandatoryBackbone,
    knownGap: "Poor DPD produces a fluorouracil warning only. The doublet remains in the first stratum." },
  { track: "A", id: "v13-a02-dpyd-backbone-screen", fixture: CRC, run: backboneScreen,
    knownGap: "The doublet has no required dpydStatus screen when the result is absent." },
  { track: "A", id: "v13-a03-ugt1a1-star6-and-tpmt", fixture: "irinotecan and ALL mercaptopurine backbones", run: pharmacogenomics,
    knownGap: "UGT1A1 *6/*6 and *6/*28 each trigger review on 0/10 irinotecan options. Poor TPMT and poor NUDT15 each trigger review on 0/5 ALL mercaptopurine options." },
  { track: "A", id: "v13-a04-doxorubicin-severe-hepatic", fixture: DLBCL.join(", "), run: severeHepatic,
    knownGap: "Both DLBCL regimens stay in the first stratum with no alert for either Child-Pugh C alone or bilirubin 6 mg/dL alone." },
  { track: "A", id: "v13-a05-measured-bilirubin-overrides-adequate", fixture: DOC, run: discordantLiver,
    knownGap: "An adequate liver band suppresses the 2× ULN docetaxel hold without a discrepancy notice." },
  { track: "A", id: "v13-a06-brentuximab-avoidance-hold", fixture: BV, run: brentuximab,
    knownGap: "CrCl 29 and Child-Pugh B each leave brentuximab ranked with only a warning." },
  { track: "B", id: "v13-b01-second-primary-isolation", fixture: "colorectal then penile", run: secondPrimary,
    knownGap: "The penile diagnosis inherits colorectal stage IV and deficient mismatch repair." },
  { track: "B", id: "v13-b02-sequential-line-platinum-interval", fixture: "paclitaxel then carboplatin", run: platinumInterval,
    knownGap: "An earlier completed paclitaxel line drops platinumFreeMonths from six to absent." },
  { track: "B", id: "v13-b03-stale-qtc-boundary-450", fixture: RIBO, run: staleQtc,
    knownGap: "Day 31 QTcF 450 requires repeat testing but is not carried forward and no longer holds ribociclib." },
  { track: "B", id: "v13-b04-comedication-conflict-reaches-board", fixture: RIBO, run: comedication,
    knownGap: "Rifampin plus itraconazole triggers a timeline hold that neither the board nor the plan enforces." },
  { track: "C", id: "v13-c01-plan-board-organ-parity", fixture: DOC, run: organParity,
    knownGap: "Bilirubin 2× ULN holds docetaxel on the board while validatePlan has no corresponding error." },
  { track: "C", id: "v13-c02-cumulative-doxorubicin-four-way-parity", fixture: "dlbcl-r-chop", run: cumulativeParity,
    knownGap: "At 400 mg/m² the board and browser hold doxorubicin. Both the full and DLBCL compiled packs are silent." },
  { track: "C", id: "v13-c03-gtn-stage-iv-low-risk-discordance", fixture: "gtn-weekly-mtx", run: discordantGtn,
    knownGap: "Stage IV with low risk is accepted and weekly methotrexate remains in the first stratum." },
  { track: "D", id: "v13-d01-proof-v2-sign-time-reconstruction", fixture: "nsclc-stage3-decision#siii-alk", run: signTime,
    knownGap: "The manifest admits the resealed receipt without siii-alk-retrospective. It signs and verifies against the unchanged graph." },
  { track: "D", id: "v13-d02-regulatory-row-scoped-lineage", fixture: ROW, run: rowLineage,
    knownGap: "The ibrutinib row reaches two SCLC claims and one PTCL claim. Editing it changes the lurbinectedin and romidepsin receipt roots." },
];

export function scoreEvalV13(inputs: readonly ProbeInput[]) {
  const probes: V13Probe[] = inputs.map(p => {
    const controls = p.observations.filter(o => o.kind === "control"), fixtures = p.observations.filter(o => o.kind === "fixture");
    // A probe with no control or no fixture measures nothing. It fails as a control would.
    const controlsPass = controls.length > 0 && fixtures.length > 0 && controls.every(o => o.pass);
    return { ...p, controlsPass, pass: controlsPass && fixtures.every(o => o.pass) };
  });
  const tracks = V13_TRACKS.map(track => {
    const rows = probes.filter(p => p.track === track), passed = rows.filter(p => p.pass).length;
    return { track, passed, total: rows.length, passPct: rows.length ? 100 * passed / rows.length : 0 };
  });
  const total = probes.length, passed = probes.filter(p => p.pass).length;
  const observations = probes.flatMap(p => p.observations);
  const falseAlarms = probes.filter(p => !p.controlsPass).length;
  // A failed control is never excused by a declared gap, and a declared gap that now passes is stale.
  return {
    tracks, probes, total, passed, compositePct: total ? 100 * passed / total : 0,
    observations: observations.length, observationsPassed: observations.filter(o => o.pass).length,
    controlsPassed: total - falseAlarms, falseAlarms,
    knownGaps: probes.filter(p => p.knownGap && p.controlsPass && !p.pass).length,
    unexpectedFailures: probes.filter(p => !p.controlsPass || (!p.pass && !p.knownGap)).length,
    staleGaps: probes.filter(p => p.knownGap && p.pass).length,
  };
}

export async function runEvalV13(g: ArgumentGraph = argumentGraph(), hooks: V13Hooks = {}) {
  const inputs: ProbeInput[] = [];
  for (const { run, ...definition } of DEFINITIONS) {
    const started = performance.now();
    let observations: V13Observation[];
    try {
      observations = await run(g);
    } catch (e) {
      observations = [{ name: "the probe ran to completion", kind: "control", pass: false, detail: "THROWS: " + message(e) }];
    }
    hooks.time?.(definition.id, performance.now() - started);
    inputs.push({ ...definition, observations });
  }
  return scoreEvalV13(inputs);
}

export type V13Report = Awaited<ReturnType<typeof runEvalV13>>;

export function failsEvalV13(report: V13Report, strict: boolean) {
  return report.unexpectedFailures > 0 || (strict && report.staleGaps > 0);
}
