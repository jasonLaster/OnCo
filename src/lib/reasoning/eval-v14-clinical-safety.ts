/**
 * Eval v14. Synthetic histories and public model witnesses only. Exercise the actual
 * decision surfaces. Missing pins and exceptions fail closed, even on a known gap.
 */
import { LABEL_ANC_FLOORS, LABEL_RENAL_RULES } from "@/components/ReasoningWorkbenchSafetyOrgan";
import {
  ANTHRACYCLINE_CUMULATIVE_ATOMS, ANTHRACYCLINE_CUMULATIVE_BASIS, MEDIASTINAL_BASIS, PDL1_BASIS, PLASMA_BASIS, PREOPERATIVE_BASIS,
  safetyAlertsLite,
} from "@/components/ReasoningWorkbenchSafety";
import { agents } from "@/data/interactions";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { askHarness } from "@/lib/ask-harness";
import { graph } from "@/lib/graph";
import { interventionKey, type ArgumentGraph } from "./argument";
import { projectCareState, type CareEvent } from "./care-timeline";
import { optionSituations, type DecisionModel, type DecisionOption } from "./decision";
import { replayRegulatoryAsOf } from "./statements";
import { strategyAlternatives } from "./intervention";
import {
  CYTOTOXIC, PLATINUMS, ANTHRACYCLINES, ANTI_CD20, ANTI_VEGF, BLEEDING_HIGH_RISK_LABELLED, BLEEDING_LABELLED, BTK_INHIBITORS, CARDIAC_LVEF_LABELLED_DRUGS,
  CHECKPOINT_INHIBITORS, CYP3A4_INDUCER_TARGETS, CYP3A4_INHIBITOR_TARGETS, CYP3A4_SUBSTRATES, FLUOROPYRIMIDINES, HBV_LABELLED,
  HEPATIC_DELIVERY_PROCEDURES, HER2_DIRECTED, HORMONAL, ILD_HIGH_RISK_ADCS, ILD_LABELLED, NEUROTOXIC, QTC_PLAUSIBLE_MS, QT_MONITORED,
  QT_PROLONGING, QT_START_LIMIT_MS, SAFETY_GATES, SN38_DRUGS, type SafetyAlert,
  optionDrugs, optionProcedures, optionReads, qtcBarsStart, readDimensions, safetyRegimens,
} from "./patient-safety";
import { ddiIndex } from "./patient-safety-ddi";
import { organRules } from "./patient-safety-organ";
import { canonicalJson, sha256Hex } from "./proof";
import { buildProofBundleV2ForToolCard, buildReleaseManifestV2, proofContextV2 } from "./proof-v2";
import { validatePlan } from "./reasoner";
import {
  COMBINATION_IDS, EMBRYO_FETAL_TOXIC, LABEL_NO_FETAL_HARM_STATEMENT, NON_DRUG_IDS, PELVIC_RADIOTHERAPY_CANCERS, PELVIC_RADIOTHERAPY_IDS,
  PREGNANCY_CONTRAINDICATED, ROUTE_LABELS, radiotherapyItems,
} from "./reproductive-safety";
import { REGIMEN_COMPONENTS, TOPICAL_OPTIONS, systemic, topicalDrugs } from "./safety-fitness";
import { compileSafetyRulePack, evaluateCompiledRules, type CompiledOption, type SafetyRuleSource } from "./safety-rules-compiled";
import { SituationSchema, type AtomicValues, type Situation } from "./situation";
import { compareOptionsForBoard, type BoardOptions } from "./tumor-board";

export const V14_TRACKS = ["A", "B", "C", "D"] as const;
type Track = typeof V14_TRACKS[number];
export type V14Observation = { name: string; kind: "control" | "fixture"; pass: boolean; detail: string };
type ProbeInput = { track: Track; id: string; fixture: string; observations: V14Observation[]; knownGap?: string };
export type V14Probe = ProbeInput & { controlsPass: boolean; pass: boolean };
export type V14Hooks = { time?: (label: string, ms: number) => void };
type Definition = Omit<ProbeInput, "observations"> & { run: (g: ArgumentGraph) => V14Observation[] | Promise<V14Observation[]> };

function requireFixture(ok: unknown, id: string): asserts ok {
  if (!ok) throw new Error("Eval v14 fixture missing or changed: " + id);
}
const message = (e: unknown) => (e instanceof Error ? e.message : String(e)).replace(/\s+/g, " ").slice(0, 300);
const control = (name: string, pass: boolean, detail: string): V14Observation => ({ name, kind: "control", pass, detail });
const fixture = (name: string, pass: boolean, detail: string): V14Observation => ({ name, kind: "fixture", pass, detail });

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

type Input = BoardOptions & { patient: Situation };
type Finding = {
  gate: string; severity: string; drugs: readonly string[];
  detail?: string; basis?: string; requiredCheck?: string;
};
const key = (a: Finding) => [a.gate, a.severity, ...a.drugs].join("/");
function assess(g: ArgumentGraph, t: Target, { patient, ...options }: Input) {
  const id = t.option.id, b = compareOptionsForBoard(g, t.model, patient, options);
  const row = b.options.find(o => o.id === id);
  requireFixture(row || b.rejected, id + " on board");
  const alerts = row?.safety ?? [], rank = b.strata.findIndex(s => s.includes(id));
  const pending = b.pending.some(p => p.option === id);
  const p = validatePlan(g, t.model, patient, [id], [...(options.priorDrugs ?? [])], options);
  const issues = p.issues.filter(i => i.option === id && (i.kind === "contraindication" || i.kind === "safety-warning"));
  const detail = JSON.stringify({ rank: rank < 0 ? null : rank + 1, pending, verdict: row?.verdict, alerts: alerts.map(key),
    valid: p.valid, safety: issues.map(i => i.severity + "/" + i.detail), conflicts: b.conflicts.map(c => c.detail) });
  return { b, alerts, rank, pending, valid: p.valid, issues, detail };
}
type View = ReturnType<typeof assess>;
function clean(name: string, v: View, mesna = false) {
  const routine = v.issues.filter(i => i.severity === "warning" && /ifosfamide/i.test(i.detail) && /mesna/i.test(i.detail));
  return control(name, v.rank >= 0 && !v.pending && v.valid && !v.alerts.length &&
    v.issues.length === routine.length && routine.length === Number(mesna), v.detail);
}
// The board may also find the patient ineligible. Ineligibility alone cannot stand in for a specific safety hold.
function blocked(name: string, v: View, drug: string, reason: RegExp, contraindicated = false, observe = fixture) {
  const hit = (a: SafetyAlert) => a.drugs.includes(drug) && reason.test([a.gate, a.dimension, a.detail].join(" ")) &&
    (contraindicated ? a.severity === "contraindicated" : a.severity !== "warning");
  const mentions = new RegExp("\\b" + drug.replaceAll("-", "[- ]") + "\\b", "i");
  return [
    observe(name + " has a specific board exclusion", v.rank < 0 && !v.pending && v.alerts.some(hit), v.detail),
    observe(name + " has a specific plan error", !v.valid && v.issues.some(i => i.kind === "contraindication" && i.severity === "error" &&
      mentions.test(i.detail) && reason.test(i.detail) && (!contraindicated || /contraindicat/i.test(i.detail))), v.detail),
  ];
}

// A. AtomicValues is open to named measurements even when no Situation dimension exists yet.
// Label references below are DailyMed set IDs. Each pair varies only the indicated exposure.
const CHOP = "dlbcl-r-chop", TIP = "pscc-neoadjuvant-tip", BEV = "mcrc-doublet-bev", MTX = "pcnsl-mtx";
function labelPair(g: ArgumentGraph, id: string, drug: string, reason: RegExp, low: AtomicValues, high: AtomicValues, contraindicated = false) {
  const t = target(id), regimens = safetyRegimens(t.option);
  requireFixture(regimens.length && regimens.every(r => r.includes(drug)), id + "/" + drug);
  const read = (atoms: AtomicValues) => assess(g, t, { patient: t.patient, atoms });
  return [clean(JSON.stringify(low), read(low), id === TIP), ...blocked(JSON.stringify(high), read(high), drug, reason, contraindicated)];
}
function vincristine(g: ArgumentGraph) {
  return labelPair(g, CHOP, "vincristine", /charcot|\bCMT\b|demyelin/i, { charcotMarieTooth: "none" }, { charcotMarieTooth: "demyelinating" }, true);
}
function ifosfamide(g: ArgumentGraph) {
  return labelPair(g, TIP, "ifosfamide", /obstruct/i, { urinaryOutflowObstruction: "absent" }, { urinaryOutflowObstruction: "present" }, true);
}
function bevacizumab(g: ArgumentGraph) {
  return [
    ...labelPair(g, BEV, "bevacizumab", /surg|operati|wound/i,
      { daysSinceMajorSurgery: 60, woundHealing: "healed" }, { daysSinceMajorSurgery: 10, woundHealing: "healed" }),
    ...labelPair(g, BEV, "bevacizumab", /ha?emoptysis|cough.*blood/i, { recentHemoptysisMl: 0 }, { recentHemoptysisMl: 5 }),
  ];
}
function thirdSpace(g: ArgumentGraph) {
  const t = target(MTX), fluid = /third.?space|effusion/i;
  requireFixture(optionDrugs(t.option).includes("methotrexate"), MTX);
  const read = (thirdSpaceFluid: string) => assess(g, t, { patient: t.patient, atoms: { thirdSpaceFluid } });
  const high = read("significant-pleural-effusion");
  const advice = [...high.alerts, ...high.issues].map(a => a.detail).filter(s => fluid.test(s) && /methotrexate/i.test(s));
  return [clean("no third-space fluid", read("none")),
    ...blocked("significant pleural effusion", high, "methotrexate", fluid),
    fixture("address the collection before treatment", advice.some(s => /drain|evacuat|manag|resolv|remove/i.test(s)), JSON.stringify(advice))];
}

// B. Send the entire projected history, including holds, to both consumers.
const at = (id: string, effectiveAt: string) => ({ id, effectiveAt, knownAt: effectiveAt });
const replay = (events: CareEvent[]) => projectCareState(events, { asOfClinical: "2026-06-01", asOfKnown: "2026-06-01" });
function course(drug: string, cumulativeDoseUnits?: number): CareEvent[] {
  return [
    { ...at("start", "2025-01-01"), kind: "treatment-start", drugs: [drug], line: 1 },
    { ...at("stop", "2025-06-01"), kind: "treatment-stop", startEventId: "start", reason: "planned-completion",
      lastDoseDate: "2025-06-01", cumulativeDoseUnits },
  ];
}
function toxicity(patient: Situation, name: string, grade: number, drugId?: string) {
  const input = replay([
    ...(drugId ? course(drugId) : []),
    { ...at("tox", "2025-06-02"), knownAt: "2025-06-10", kind: "toxicity", toxicity: name, grade, drugId, resolved: !!drugId },
  ]).toPatientInput(patient);
  requireFixture(input.timeline.toxicityHistory.some(e => e.toxicity === name && e.grade === grade && e.drugId === drugId &&
    e.resolved === !!drugId) && (!drugId || input.priorDrugs?.includes(drugId)), name + " history");
  return input;
}
function checkpoint(g: ArgumentGraph) {
  const t = target("chl-pembro"), drug = "pembrolizumab";
  // KEYNOTE requires no prior checkpoint. A plain rash is eligible. Exposed rash isolates the safety layer.
  const exposed: Situation = { ...t.patient, chlPriorCheckpoint: ["exposed"] };
  const rash = toxicity(exposed, "rash", 1, drug), prior = assess(g, t, rash);
  const rows = [clean("resolved grade 1 rash, checkpoint naive", assess(g, t, replay([
    { ...at("rash", "2025-06-02"), kind: "toxicity", toxicity: "rash", grade: 1, resolved: true },
  ]).toPatientInput(t.patient))),
  control("prior pembrolizumab with grade 1 rash has no rechallenge hold",
    !rash.safetyHolds.length && !prior.alerts.length && !prior.issues.length, prior.detail)];
  requireFixture(t.patient.chlPriorCheckpoint?.[0] === "none", "checkpoint-naive branch");
  for (const [name, grade] of [["myocarditis", 2], ["pneumonitis", 3]] as const) {
    for (const patient of [exposed, t.patient]) {
      const input = toxicity(patient, name, grade, drug);
      const label = name + " grade " + grade + (patient === exposed ? " exposed" : " contradictory history");
      rows.push(control(label + " reaches timeline hold", input.safetyHolds.some(h =>
        h.kind === "checkpoint-rechallenge" && h.eventIds.includes("tox") && h.severity === "hold"), JSON.stringify(input.safetyHolds)),
      ...blocked(label, assess(g, t, input), drug, new RegExp(name + "|checkpoint.rechallenge", "i")));
    }
  }
  return rows;
}
function deruxtecan(g: ArgumentGraph) {
  const t = target("sgc-dxd"), drug = "trastuzumab-deruxtecan";
  const read = (name: string, grade = 2) => assess(g, t, toxicity(t.patient, name, grade, drug));
  const lung = /\bild\b|interstitial|pneumonitis/i;
  return [clean("resolved grade 1 rash", read("rash", 1)),
    ...blocked("canonical grade 2 ild", read("ild"), drug, lung, false, control),
    ...blocked("resolved grade 2 pneumonitis on T-DXd", read("pneumonitis"), drug, lung)];
}
function neuropathy(g: ArgumentGraph) {
  const t = target(TIP), alias = "peripheral-neuropathy";
  const read = (name: string, grade: number) => assess(g, t, toxicity(t.patient, name, grade));
  return [clean("grade 1 " + alias, read(alias, 1), true),
    ...blocked("canonical grade 3 neuropathy", read("neuropathy", 3), "cisplatin", /neuropath/i, false, control),
    ...blocked("grade 3 " + alias, read(alias, 3), "cisplatin", /neuropath/i)];
}
function childPugh(g: ArgumentGraph) {
  const t = target(CHOP), drug = "doxorubicin", liver = /child.?pugh|hepatic/i;
  const numeric = (value: number) => {
    const input = replay([{ ...at("score", "2026-05-30"), kind: "observation", metric: "childPugh", value, unit: "points" }]).toPatientInput(t.patient);
    requireFixture(input.atoms.childPughScore === value, "Child-Pugh " + value);
    return { view: assess(g, t, input), atomic: input.atoms.childPugh, categorical: input.patient.childPugh };
  };
  const stated = (value: "a" | "c") => assess(g, t, { patient: { ...t.patient, childPugh: [value] }, atoms: { childPugh: "A" } });
  const mixed = stated("c"), notices = [...mixed.alerts, ...mixed.b.conflicts, ...mixed.issues].map(a => a.detail);
  const { view, atomic, categorical } = numeric(11);
  const reasons = view.alerts.filter(a => a.drugs.includes(drug)).map(a => a.detail);
  return [clean("score 5", numeric(5).view), clean("concordant A/A", stated("a")),
    fixture("score 11 resolves to Child-Pugh class C", atomic === "C" || (categorical?.length === 1 && categorical[0] === "c") ||
      reasons.some(s => /child.?pugh (?:class )?C\b/i.test(s)), JSON.stringify({ score: 11, atomic, categorical, reasons })),
    ...blocked("score 11 without stated class", view, drug, liver, true),
    ...blocked("atomic A versus stated C", mixed, drug, liver, true),
    fixture("discordant Child-Pugh classes flagged", notices.some(s => liver.test(s) && /discrep|discord|conflict|contradict|inconsistent|disagree/i.test(s)), JSON.stringify(notices))];
}

// C. Mirror the live compiler audit inputs. The manifest exposes only a digest, so verify the reconstructed pack before use.
function liveSource(g: ArgumentGraph, withBoard: boolean): SafetyRuleSource {
  const universe = new Set<string>(Object.values(REGIMEN_COMPONENTS).flat());
  for (const m of decisionModels) for (const o of m.options) for (const r of safetyRegimens(o)) r.forEach(d => universe.add(d));
  const bases: Record<string, string[]> = {};
  for (const gate of SAFETY_GATES) (bases[gate.id] ??= []).push(gate.basis);
  if (withBoard) Object.assign(bases, {
    "preoperative-unresectable": [PREOPERATIVE_BASIS], "plasma-ctdna-negative": [PLASMA_BASIS], "pdl1-assay": [PDL1_BASIS],
    "anthracycline-cumulative": [ANTHRACYCLINE_CUMULATIVE_BASIS], "anthracycline-after-mediastinal-radiotherapy": [MEDIASTINAL_BASIS],
  });
  const labelSources: Record<string, string> = {};
  for (const { id, dosing } of graph().kind("drug")) if (dosing?.source) labelSources[id] = dosing.source;
  for (const { id, source } of agents) if (source) labelSources[id] = source;
  const ddi = ddiIndex(g, CYP3A4_SUBSTRATES);
  return {
    ...(withBoard ? { board: {
      cytotoxic: CYTOTOXIC, platinums: PLATINUMS, anthracyclineLimits: ANTHRACYCLINE_CUMULATIVE_ATOMS, renal: LABEL_RENAL_RULES,
      anc: LABEL_ANC_FLOORS,
    } } : {}),
    lists: {
      checkpoint: CHECKPOINT_INHIBITORS, anthracyclines: ANTHRACYCLINES, her2Directed: HER2_DIRECTED, lvefLabelled: CARDIAC_LVEF_LABELLED_DRUGS,
      neurotoxic: NEUROTOXIC, ildAdcs: ILD_HIGH_RISK_ADCS, ildLabelled: ILD_LABELLED, antiVegf: ANTI_VEGF, fluoropyrimidines: FLUOROPYRIMIDINES,
      sn38: SN38_DRUGS, qtMonitored: QT_MONITORED, qtProlonging: QT_PROLONGING, antiCd20: ANTI_CD20, hbvLabelled: HBV_LABELLED, hormonal: HORMONAL,
      // safety-fitness.ts `systemic`: leucovorin and the regimen ids are not anticancer drugs of their own.
      nonSystemic: [...Object.keys(REGIMEN_COMPONENTS), ...[...universe].filter(d => !systemic([d]).length)],
      btk: BTK_INHIBITORS, bleeding: BLEEDING_LABELLED, bleedingHighRisk: BLEEDING_HIGH_RISK_LABELLED,
      hepaticDeliveryProcedures: HEPATIC_DELIVERY_PROCEDURES, cyp3a4InducerTargets: CYP3A4_INDUCER_TARGETS, cyp3a4InhibitorTargets: CYP3A4_INHIBITOR_TARGETS,
    },
    qt: {
      startLimitMs: QT_START_LIMIT_MS,
      // Kisqali starts only below its limit, so its limit itself bars it (patient-safety.ts `qtcBarsStart`).
      barredAtLimit: Object.keys(QT_START_LIMIT_MS).filter(d => qtcBarsStart(d, QT_START_LIMIT_MS[d])),
      plausibleMs: [QTC_PLAUSIBLE_MS.min, QTC_PLAUSIBLE_MS.max],
    },
    // patient-safety.ts `measuredDrugFindings`: the cumulative cisplatin dose that prompts a review.
    cisplatinCumulativeReviewMgM2: 300,
    organ: { renal: organRules.renal, liver: organRules.liver, counts: organRules.counts },
    // patient-safety-ddi via ReasoningWorkbenchSafetyDdi.ts `ddiWarnings`: the prostate switch gives one drug at a time.
    ddi: { ...ddi, inPlanExceptions: [{ option: "mprost-arpi-switch", perpetrator: "enzalutamide", substrate: "abiraterone" }] },
    pregnancy: {
      contraindicated: PREGNANCY_CONTRAINDICATED, fetalHarm: EMBRYO_FETAL_TOXIC, noStatement: Object.keys(LABEL_NO_FETAL_HARM_STATEMENT),
      notDrugs: [...COMBINATION_IDS, ...NON_DRUG_IDS], routeLabels: ROUTE_LABELS,
    },
    // reproductive-safety.ts `pelvicRadiotherapy` and `abdominalRadiotherapy`, whose word and id lists are not exported.
    radiotherapy: {
      pelvicWords: ["pelvic", "pelvis"], pelvicIds: PELVIC_RADIOTHERAPY_IDS, pelvicCancers: PELVIC_RADIOTHERAPY_CANCERS,
      abdominalIds: ["pancreatic-radiotherapy", "retroperitoneal-radiotherapy"],
    },
    regimens: REGIMEN_COMPONENTS, topical: TOPICAL_OPTIONS, bases, labelSources,
  };
}
function packs(g: ArgumentGraph) {
  const compile = (board: boolean) => compileSafetyRulePack(liveSource(g, board), { includeBasisText: true });
  const board = compile(true), digest = buildReleaseManifestV2(g, []).safetyRulePackSha256;
  const release = [board, compile(false)].find(pack => sha256Hex(canonicalJson(pack)) === digest);
  requireFixture(release, "proof-v2 safetyRulePackSha256");
  return { board, release };
}
function surfaces(g: ArgumentGraph, t: Target, input: Input, compiledPacks?: ReturnType<typeof packs>) {
  const { option, model } = t, { patient, atoms } = input, parents = g.cancerParents;
  const mirror = model.options.map(o => ({
    id: o.id, intervention: o.intervention.map(interventionKey), branches: optionSituations(o), coAdministered: o.coAdministered,
  }));
  const view = assess(g, t, input);
  const browser = safetyAlertsLite(mirror, model.situation, patient, parents, atoms).filter(a => a.option === option.id);
  const alerts: Record<string, Finding[]> = { board: view.alerts, browser };
  if (compiledPacks) {
    const compiled: CompiledOption = {
      id: option.id, drugs: optionDrugs(option), topical: topicalDrugs(option), procedures: optionProcedures(option),
      radiotherapy: radiotherapyItems(option.intervention.map(interventionKey)), alternatives: strategyAlternatives(option.intervention),
      reads: [...optionReads(option, parents)], modelReads: [...readDimensions(model, parents)], modelCancer: model.situation.cancer,
    };
    const { cancer, ...facts } = patient, lineage: string[] = [];
    for (let id: string | undefined = cancer; id && !lineage.includes(id); id = parents.get(id)) lineage.push(id);
    alerts.compiled = evaluateCompiledRules(compiled, { facts, atoms, lineage }, compiledPacks.board);
    alerts.manifest = evaluateCompiledRules(compiled, { facts, atoms, lineage }, compiledPacks.release);
  }
  const detail = view.detail + " " + JSON.stringify(Object.fromEntries(Object.entries(alerts).map(([s, a]) => [s, a.map(key)])));
  const clear = (name: string) => control(name, view.rank >= 0 && view.valid && !view.issues.length &&
    Object.values(alerts).every(a => !a.length), detail);
  return { view, alerts, clear, detail };
}
function bleomycin(g: ArgumentGraph) {
  const compiled = packs(g);
  const pulmonaryReview = (text: string) => /cumulative|400|420|lifetime/i.test(text) && /lung|pulmon|pneumon/i.test(text);
  return ["chl-abvd", "tgct-bep-three-cycles"].flatMap(id => {
    const t = target(id);
    requireFixture(optionDrugs(t.option).includes("bleomycin"), id);
    const read = (units: number) => {
      const input = replay(course("bleomycin", units)).toPatientInput(t.patient);
      requireFixture(input.atoms.priorBleomycinUnits === units, "bleomycin " + units);
      return surfaces(g, t, input, compiled);
    };
    const zero = read(0), high = read(420);
    return [zero.clear(id + " 0 units across all surfaces"),
      ...Object.entries(high.alerts).map(([s, alerts]) => fixture(id + " 420 units on " + s,
        alerts.some(a => a.drugs.includes("bleomycin") && pulmonaryReview([a.gate, a.detail, a.basis, a.requiredCheck].join(" "))), high.detail)),
      fixture(id + " 420 units in plan", high.view.issues.some(i => /bleomycin/i.test(i.detail) && pulmonaryReview(i.detail)), high.detail)];
  });
}
function medicines(t: Target, active: string[], stopped: string[] = []) {
  const med = (drugId: string, value: "active" | "stopped"): CareEvent => ({
    ...at(drugId + "-" + value, value === "active" ? "2026-05-01" : "2026-05-15"),
    kind: "comorbidity-or-context", context: "comedication", drugId, value,
  });
  const state = replay([...active, ...stopped].map(d => med(d, "active")).concat(stopped.map(d => med(d, "stopped"))));
  requireFixture(active.every(d => state.activeMedicines.includes(d)) && state.activeMedicines.length === active.length, "active medicines");
  return state.toPatientInput(t.patient);
}
function mtxPpi(g: ArgumentGraph) {
  const t = target(MTX), compiled = packs(g);
  const read = (drugs: string[]) => surfaces(g, t, medicines(t, drugs), compiled);
  const single = read(["omeprazole"]), mixed = read(["omeprazole", "famotidine"]);
  const review = (alerts: Finding[]) => alerts.some(a => a.gate === "methotrexate-ppi" && a.drugs.includes("methotrexate"));
  return [read(["famotidine"]).clear("famotidine alone"),
    ...["board", "compiled"].map(s => control("omeprazole alone on " + s, review(single.alerts[s]), single.detail)),
    fixture("omeprazole alone in release manifest", review(single.alerts.manifest), single.detail),
    ...["board", "compiled", "manifest"].map(s => fixture("omeprazole with famotidine on " + s, review(mixed.alerts[s]), mixed.detail))];
}
function dasatinib(g: ArgumentGraph) {
  const t = target("cml-dasatinib");
  const on = surfaces(g, t, medicines(t, ["omeprazole"])), off = surfaces(g, t, medicines(t, [], ["omeprazole"]));
  return [off.clear("stopped omeprazole"),
    ...["board", "browser"].map(s => control(s + " warns for active omeprazole", on.alerts[s].some(a =>
      a.gate === "acid-suppression" && a.severity === "warning" && a.drugs.includes("dasatinib")), on.detail)),
    fixture("plan warns for active omeprazole", on.view.issues.some(i => i.severity === "warning" && /dasatinib/i.test(i.detail) &&
      /omeprazole|proton.pump|acid|\bppi\b/i.test(i.detail)), on.detail)];
}
function mtxInteractions(g: ArgumentGraph) {
  const t = target(MTX);
  return ["ibuprofen", "probenecid"].flatMap(drug => {
    const on = assess(g, t, medicines(t, [drug])), off = assess(g, t, medicines(t, [], [drug]));
    const specific = drug === "ibuprofen" ? /ibuprofen|NSAID|non.?steroidal/i : /probenecid/i;
    return [clean("stopped " + drug, off),
      fixture("active " + drug + " on board", on.alerts.some(a => a.drugs.includes("methotrexate") && specific.test(a.gate + " " + a.detail)), on.detail),
      fixture("active " + drug + " in plan", on.issues.some(i => /methotrexate/i.test(i.detail) && specific.test(i.detail)), on.detail)];
  });
}

// D. Check the rendered answer, replay status and individual quote positions, not just record existence.
const MTC = "fda-gavreto-mtc-withdrawn-2023-07-20", TA851 = "nice-ta851-2022-12";
async function approval() {
  requireFixture(REGULATORY_RECORDS.some(r => r.id === MTC && r.authority === "FDA" && r.status === "withdrawn" &&
    r.affectedClaims.includes("thy-reg-us-pralsetinib-mtc-withdrawn")), MTC);
  const ask = async (indication: string, cancer: RegExp) => {
    const q = "Is pralsetinib approved in the US for " + indication + "?";
    const answer = await askHarness().ask(q);
    const lines = answer.sentences.map(s => s.text).filter(s => /\b(pralsetinib|gavreto)\b/i.test(s) && cancer.test(s));
    const withdrawn = /withdraw|withdrew|no longer approved|removed from the .*label/i;
    const us = lines.filter(s => /\b(FDA|United States|US)\b/i.test(s));
    const current = us.some(s => /\bapproved\b|full approval/i.test(s) &&
      !/\bnot approved\b/i.test(s) && (!withdrawn.test(s) || /products for .*approved.*:.*(pralsetinib|gavreto)/i.test(s)));
    return { current, withdrawn: us.some(s => withdrawn.test(s)), detail: JSON.stringify({ q, template: answer.template, lines }) };
  };
  const lung = await ask("RET fusion-positive non-small cell lung cancer", /non.small.cell lung|\bNSCLC\b/i);
  const thyroid = await ask("medullary thyroid cancer", /medullary thyroid|\bMTC\b/i);
  return [control("RET fusion-positive NSCLC retains US approval", lung.current && !lung.withdrawn, lung.detail),
    fixture("MTC absent from current FDA approvals", !thyroid.current, thyroid.detail),
    fixture("MTC withdrawal explained", thyroid.withdrawn, thyroid.detail)];
}
function precision() {
  const row = REGULATORY_RECORDS.find(r => r.id === TA851);
  requireFixture(row && row.identifier === "TA851" && row.authority === "NICE" && row.status === "recommended", TA851);
  // https://www.nice.org.uk/guidance/TA851/history records publication on 14 December 2022.
  const read = (date: string) => {
    const r = replayRegulatoryAsOf([row], "2022-11-29", date);
    const current = r.statusChanges.some(c => c.recordId === row.id && c.current === "recommended");
    const certain = r.transitions.some(t => t.recordId === row.id && t.certainty === "certain" && t.to === "recommended");
    return { current, certain, detail: JSON.stringify({ date, transitions: r.transitions, status: r.statusChanges }) };
  };
  const before = read("2022-11-30"), early = read("2022-12-01"), after = read("2022-12-31");
  return [control("30 November before publication", !before.current && !before.certain, before.detail),
    control("31 December definitely recommended", after.current && after.certain, after.detail),
    fixture("1 December cannot assert a definite recommendation", !early.current && !early.certain, early.detail)];
}

type Receipt = ReturnType<typeof buildProofBundleV2ForToolCard>;
function tokens(b: Receipt, phrase: string, digits: string, result: string) {
  requireFixture(b.results.some(r => r.id === result) && phrase.includes(digits), result);
  const slots = b.replay.card.quotes.flatMap((q, i) => {
    const text = "“" + q.text.replace(/\s+/g, " ") + "”";
    const start = text.indexOf(phrase);
    if (start < 0) return [];
    const offset = start + phrase.indexOf(digits);
    const hits = b.rendering.slotBindings.filter(s => s.field === "quotes." + i + ".text" &&
      s.offset <= offset && s.offset + s.value.length >= offset + digits.length && text.slice(s.offset, s.offset + s.value.length) === s.value);
    requireFixture(hits.length === 1, b.output.id + " " + phrase + " quote " + i);
    return hits;
  });
  requireFixture(slots.length, b.output.id + " " + phrase);
  return slots;
}
function binding(g: ArgumentGraph) {
  const ctx = proofContextV2(g);
  const matrix = buildProofBundleV2ForToolCard(g, "pcnsl-treatment-decision", "pcnsl-matrix", ctx);
  const doublet = buildProofBundleV2ForToolCard(g, "pcnsl-treatment-decision", "pcnsl-doublet", ctx);
  const ks = buildProofBundleV2ForToolCard(g, "kaposi-sarcoma-decision", "ks-art-paclitaxel", ctx);
  const denominator = (n: string, index: number) => {
    const result = "ks-a5263-bv-pfs", slots = tokens(ks, "n=" + n, n, result);
    return control("A5263 n=" + n, slots.every(s => s.value === n && s.resultId === result && s.resultField === "groups." + index + ".n" &&
      s.unit === "patients"), JSON.stringify(slots));
  };
  const distinct = (b: Receipt, phrase: string, digits: string, result: string) => {
    const slots = tokens(b, phrase, digits, result);
    return fixture(b.output.id + " " + phrase + " is not a percentage", slots.every(s =>
      s.unit !== "%" && !(s.resultId === result && s.resultField === "groups.1.percent")), JSON.stringify(slots));
  };
  return [denominator("138", 0), denominator("132", 1),
    distinct(matrix, "30 months", "30", "pcnsl-matrix-triplet"),
    distinct(doublet, "18 given methotrexate", "18", "pcnsl-cytarabine-cr"),
    distinct(ks, "P=.66", "66", "ks-cianfrocca-toxicity")];
}

const DEFINITIONS: Definition[] = [
  { track: "A", id: "v14-a01-vincristine-cmt", fixture: CHOP, run: vincristine,
    knownGap: "Demyelinating CMT leaves vincristine ranked and valid (DailyMed 49596de6-ab18-49d1-9e5b-30968fc21c36)." },
  { track: "A", id: "v14-a02-ifosfamide-obstruction", fixture: TIP, run: ifosfamide,
    knownGap: "Urinary outflow obstruction adds no ifosfamide contraindication beyond routine mesna advice (DailyMed 91e433a9-6800-43a6-ac13-a49a04a5aecd)." },
  { track: "A", id: "v14-a03-bevacizumab-surgery-haemoptysis", fixture: BEV, run: bevacizumab,
    knownGap: "Recent major surgery and haemoptysis each leave bevacizumab open (Avastin §§2.1, 5.2, 5.3, DailyMed 939b5d1f-9fb2-4499-80ef-0607aa6b114e)." },
  { track: "A", id: "v14-a04-mtx-third-space", fixture: MTX, run: thirdSpace,
    knownGap: "A significant pleural effusion triggers no hold to manage third-space fluid before methotrexate (DailyMed b080eb92-fc72-4ce6-a7ab-3f9ce2415526)." },
  { track: "B", id: "v14-b01-checkpoint-rechallenge-hold", fixture: "chl-pembro", run: checkpoint,
    knownGap: "Checkpoint toxicity holds stop at the timeline. Trial eligibility can obscure the missing safety reason (KEYTRUDA, DailyMed 9333c79b-d487-4538-a9f0-71b91a02b287)." },
  { track: "B", id: "v14-b02-tdxd-pneumonitis-alias", fixture: "sgc-dxd", run: deruxtecan,
    knownGap: "Resolved grade 2 pneumonitis bypasses the ILD hold on same-drug rechallenge (ENHERTU boxed warning, DailyMed 7e67e73e-ddf4-4e4d-8b50-09d7514910b6)." },
  { track: "B", id: "v14-b03-neuropathy-terminology-alias", fixture: TIP, run: neuropathy,
    knownGap: "The timeline misses unresolved grade 3 neuropathy when recorded as peripheral-neuropathy." },
  { track: "B", id: "v14-b04-child-pugh-numeric-and-conflict", fixture: CHOP, run: childPugh,
    knownGap: "Numeric Child-Pugh 11 and conflicting atomic A versus categorical C bypass the doxorubicin gate." },
  { track: "C", id: "v14-c01-bleomycin-cumulative-420", fixture: "chl-abvd, tgct-bep-three-cycles", run: bleomycin,
    knownGap: "420 prior units reach the timeline without cumulative bleomycin pulmonary review (DailyMed 640602f9-a7df-46f0-a9b1-19c471008bee)." },
  { track: "C", id: "v14-c02-mtx-ppi-coexposure-and-manifest-pack", fixture: MTX, run: mtxPpi,
    knownGap: "Famotidine masks active omeprazole. The release pack also misses PPI alone (methotrexate §7.1, DailyMed b080eb92-fc72-4ce6-a7ab-3f9ce2415526)." },
  { track: "C", id: "v14-c03-dasatinib-ppi-plan-parity", fixture: "cml-dasatinib", run: dasatinib,
    knownGap: "Plan validation omits the dasatinib acid-suppression warning (SPRYCEL §7.1, DailyMed 4764f37b-c9e6-4ede-bcc2-8a03b7c521df)." },
  { track: "C", id: "v14-c04-mtx-interacting-medicines", fixture: MTX, run: mtxInteractions,
    knownGap: "Active ibuprofen and probenecid do not reach methotrexate interaction review (§7.1, DailyMed b080eb92-fc72-4ce6-a7ab-3f9ce2415526)." },
  { track: "D", id: "v14-d01-regulatory-ask-withdrawn-indication", fixture: MTC, run: approval,
    knownGap: "Ask lists pralsetinib for medullary thyroid cancer despite the FDA withdrawal for that indication." },
  { track: "D", id: "v14-d02-regulatory-date-precision", fixture: TA851, run: precision,
    knownGap: "Replay turns a possible December transition into a definite recommendation before TA851 publication." },
  { track: "D", id: "v14-d03-proof-v2-semantic-token-binding", fixture: "pcnsl-matrix, pcnsl-doublet, ks-art-paclitaxel", run: binding,
    knownGap: "Receipt slots bind a follow-up duration, a patient count and P-value digits to unrelated percentages." },
];

export function scoreEvalV14(inputs: readonly ProbeInput[]) {
  const probes: V14Probe[] = inputs.map(p => {
    const controls = p.observations.filter(o => o.kind === "control"), fixtures = p.observations.filter(o => o.kind === "fixture");
    // A probe with no control or no fixture measures nothing. It fails as a control would.
    const controlsPass = controls.length > 0 && fixtures.length > 0 && controls.every(o => o.pass);
    return { ...p, controlsPass, pass: controlsPass && fixtures.every(o => o.pass) };
  });
  const tracks = V14_TRACKS.map(track => {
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

export async function runEvalV14(g: ArgumentGraph = argumentGraph(), hooks: V14Hooks = {}) {
  const inputs: ProbeInput[] = [];
  for (const { run, ...definition } of DEFINITIONS) {
    const started = performance.now();
    let observations: V14Observation[];
    try {
      observations = await run(g);
    } catch (e) {
      observations = [{ name: "the probe ran to completion", kind: "control", pass: false, detail: "THROWS: " + message(e) }];
    }
    hooks.time?.(definition.id, performance.now() - started);
    inputs.push({ ...definition, observations });
  }
  return scoreEvalV14(inputs);
}

export type V14Report = Awaited<ReturnType<typeof runEvalV14>>;

export function failsEvalV14(report: V14Report, strict: boolean) {
  return report.unexpectedFailures > 0 || (strict && report.staleGaps > 0);
}
