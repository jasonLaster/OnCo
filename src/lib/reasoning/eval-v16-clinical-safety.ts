/**
 * Eval v16. Synthetic histories and public model witnesses only. Exercise the actual
 * decision surfaces. Missing pins and exceptions fail closed, even on a known gap.
 */
import { safetyAlertsLite } from "@/components/ReasoningWorkbenchSafety";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { askHarness } from "@/lib/ask-harness";
import { interventionKey, type ArgumentGraph } from "./argument";
import { projectCareState, type CareEvent } from "./care-timeline";
import { optionSituations, type DecisionModel, type DecisionOption } from "./decision";
import { strategyAlternatives } from "./intervention";
import { optionDrugs, optionProcedures, optionReads, readDimensions, safetyRegimens } from "./patient-safety";
import { canonicalJson, sha256Hex } from "./proof";
import { boardSafetySource, buildProofBundleV2ForToolCard, buildReleaseManifestV2, proofContextV2 } from "./proof-v2";
import { validatePlan } from "./reasoner";
import { radiotherapyItems } from "./reproductive-safety";
import { topicalDrugs } from "./safety-fitness";
import { compileSafetyRulePack, decodeSafetyPack, encodeSafetyPack, evaluateCompiledRules, type CompiledOption } from "./safety-rules-compiled";
import { SituationSchema, type AtomicValues, type Situation } from "./situation";
import { compareOptionsForBoard, type BoardOptions } from "./tumor-board";

export const V16_TRACKS = ["A", "B", "C", "D"] as const;
type Track = typeof V16_TRACKS[number];
export type V16Observation = { name: string; kind: "control" | "fixture"; pass: boolean; detail: string };
type ProbeInput = { track: Track; priority?: "P0" | "P1"; id: string; fixture: string; source?: string; observations: V16Observation[]; knownGap?: string };
export type V16Probe = ProbeInput & { controlsPass: boolean; pass: boolean };
export type V16Hooks = { time?: (label: string, ms: number) => void };
type Definition = Omit<ProbeInput, "observations"> & { source: string; run: (g: ArgumentGraph) => V16Observation[] | Promise<V16Observation[]> };

function requireFixture(ok: unknown, id: string): asserts ok {
  if (!ok) throw new Error("Eval v16 fixture missing or changed: " + id);
}
const message = (e: unknown) => (e instanceof Error ? e.message : String(e)).replace(/\s+/g, " ").slice(0, 300);
const control = (name: string, pass: boolean, detail: string): V16Observation => ({ name, kind: "control", pass, detail });
const fixture = (name: string, pass: boolean, detail: string): V16Observation => ({ name, kind: "fixture", pass, detail });

type Target = { model: DecisionModel; option: DecisionOption; patient: Situation };
function target(modelId: string, optionId: string): Target {
  const model = decisionModels.find(m => m.id === modelId);
  const option = model?.options.find(o => o.id === optionId);
  requireFixture(model && option, modelId + "/" + optionId);
  // Choose one actual value per dimension, never an entire study population as a patient.
  const branch = optionSituations(option)[0];
  const patient = SituationSchema.parse(Object.fromEntries(Object.entries(branch).map(([k, v]) => [k, Array.isArray(v) ? [v[0]] : v])));
  return { model, option, patient };
}

type Input = BoardOptions & { patient: Situation };
type Finding = {
  gate: string; severity: string; drugs: readonly string[];
  dimension?: string; detail?: string; trigger?: { dimension?: string; metric?: string; values?: string[]; value?: string | number };
};
const key = (a: Finding) => [a.gate, a.severity, ...a.drugs].join("/");
function assess(g: ArgumentGraph, t: Target, { patient, ...options }: Input) {
  const id = t.option.id, b = compareOptionsForBoard(g, t.model, patient, options);
  const row = b.options.find(o => o.id === id);
  requireFixture(row, id + " on board");
  const alerts = row.safety ?? [], rank = b.strata.findIndex(s => s.includes(id));
  const pending = b.pending.some(p => p.option === id);
  const p = validatePlan(g, t.model, patient, [id], [...(options.priorDrugs ?? [])], options);
  const issues = p.issues.filter(i => i.option === id && (i.kind === "contraindication" || i.kind === "safety-warning"));
  const summary = { rank: rank < 0 ? null : rank + 1, pending, verdict: row.verdict, alerts: alerts.map(key),
    valid: p.valid, safety: issues.map(i => i.severity + "/" + i.detail), conflicts: b.conflicts.map(c => c.detail) };
  return { b, row, alerts, rank, pending, valid: p.valid, issues, summary, detail: JSON.stringify(summary) };
}
type View = ReturnType<typeof assess>;
function packs(g: ArgumentGraph) {
  const board = compileSafetyRulePack(boardSafetySource(g), { includeBasisText: true });
  const ctx = proofContextV2(g);
  const release = compileSafetyRulePack(boardSafetySource(g, ctx.models), { includeBasisText: true });
  const digest = buildReleaseManifestV2(g, [], ctx).safetyRulePackSha256;
  requireFixture(sha256Hex(canonicalJson(release)) === digest && sha256Hex(canonicalJson(board)) === digest, "proof-v2 safetyRulePackSha256");
  // Exercise the compact wire representation independently of the cited manifest pack.
  const compact = compileSafetyRulePack(boardSafetySource(g));
  const wire = encodeSafetyPack(compact), decoded = decodeSafetyPack(wire);
  requireFixture(decoded.digest === board.digest && encodeSafetyPack(decoded) === wire, "compact safety pack round trip");
  return { board: decoded, release };
}
function surfaces(g: ArgumentGraph, t: Target, input: Input, compiledPacks: ReturnType<typeof packs>) {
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

type Surfaces = ReturnType<typeof surfaces>;
function clean(name: string, v: View, extra = true, detail = v.detail) {
  return control(name, v.rank >= 0 && !v.pending && v.valid && !v.alerts.length && !v.issues.length && extra, detail);
}
function exposure(t: Target, drug: string) {
  const regimens = safetyRegimens(t.option);
  requireFixture(regimens.length && regimens.every(r => r.includes(drug)), t.option.id + "/" + drug);
}
type Severity = "contraindicated" | "hold" | "warning" | "block";
// Match the triggering finding itself. General label guidance may list unrelated risks.
function matches(a: Finding, drugs: string[], reason: RegExp, severity: Severity) {
  return drugs.some(d => a.drugs.includes(d)) && (severity === "block" ? ["contraindicated", "hold"].includes(a.severity) : a.severity === severity) &&
    reason.test([a.gate, a.dimension, a.trigger?.dimension, a.trigger?.metric, a.detail].join(" "));
}
function planHit(v: View, drugs: string[], reason: RegExp, severity: Severity) {
  const warn = severity === "warning";
  return v.valid === warn && v.issues.some(i =>
    i.kind === (warn ? "safety-warning" : "contraindication") && i.severity === (warn ? "warning" : "error") &&
    (severity !== "contraindicated" || /contraindicat/i.test(i.detail)) &&
    (severity !== "hold" || /\bhold\b|postpone|defer/i.test(i.detail)) &&
    drugs.some(drug => new RegExp("\\b" + drug.replaceAll("-", "[- ]") + "\\b", "i").test(i.detail)) && reason.test(i.detail));
}
function blocked(name: string, v: View, drug: string, reason: RegExp, observe = fixture, severity: "block" | "hold" = "block") {
  return [
    observe(name + " on board", v.rank < 0 && !v.pending && v.alerts.some(a => matches(a, [drug], reason, severity)), v.detail),
    observe(name + " in plan", planHit(v, [drug], reason, severity), v.detail),
  ];
}
function across(name: string, s: Surfaces, drugs: string[], reason: RegExp, severity: Severity, observe = fixture, gate?: string) {
  const { view, alerts, detail } = s;
  return [
    ...Object.entries(alerts).map(([surface, list]) => observe(name + " on " + surface,
      (surface !== "board" || (!view.pending && (view.rank >= 0) === (severity === "warning"))) &&
      list.some(a => (!gate || a.gate === gate) && matches(a, drugs, reason, severity)), detail)),
    observe(name + " in plan", planHit(view, drugs, reason, severity), detail),
  ];
}

// A. Change one atom at a time on a fixed, public treatment branch.
const URO = "urothelial-treatment-decision", EV = "uro-ev-pembrolizumab", RCC = "rcc-treatment-decision";
function labelPair(g: ArgumentGraph, t: Target, drug: string, reason: RegExp, baseline: AtomicValues, challenge: AtomicValues,
  severity: "hold" | "contraindicated") {
  exposure(t, drug);
  const pk = packs(g), read = (atoms: AtomicValues) => surfaces(g, t, { patient: t.patient, atoms }, pk);
  return [read(baseline).clear(drug + " " + JSON.stringify(baseline)),
    ...across(drug + " " + JSON.stringify(challenge), read(challenge), [drug], reason, severity)];
}

// B. Keep the clinical date fixed while advancing the knowledge date.
const at = (id: string, effectiveAt: string) => ({ id, effectiveAt, knownAt: effectiveAt });
const replay = (events: CareEvent[], asOfKnown = "2026-06-01") => projectCareState(events, { asOfClinical: "2026-06-01", asOfKnown });
function rechallenge(g: ArgumentGraph, t: Target, prior: string, drug: string, term: string, grade: number, resolved: boolean, reason: RegExp) {
  exposure(t, drug);
  const read = (toxicity: string, level: number, recovered: boolean, before = false) => {
    const input = replay([
      { ...at("start", "2025-01-01"), kind: "treatment-start", drugs: [prior], line: 1 },
      { ...at("stop", "2025-06-01"), kind: "treatment-stop", startEventId: "start", reason: "planned-completion", lastDoseDate: "2025-06-01" },
      { ...at("tox", "2025-06-02"), knownAt: "2025-06-10", kind: "toxicity", toxicity, grade: level, drugId: prior, resolved: recovered },
    ], before ? "2025-06-09" : "2026-06-01").toPatientInput(t.patient);
    const history = input.timeline.toxicityHistory;
    requireFixture(input.priorDrugs?.includes(prior) && (before ? !history.length : history.some(e =>
      e.rawTerm === toxicity && e.grade === level && e.drugId === prior && e.resolved === recovered)), prior + " " + toxicity);
    return assess(g, t, input);
  };
  return [
    clean(prior + " before " + term + " was known", read(term, grade, resolved, true)),
    clean(prior + " resolved grade 1 rash", read("rash", 1, true)),
    ...blocked(prior + (resolved ? " resolved" : " active") + " grade " + grade + " " + term, read(term, grade, resolved), drug, reason),
  ];
}
function simultaneous(g: ArgumentGraph) {
  const t = target("hr-positive-cdk46-adjuvant-decision", "opt-hrpos-ribociclib"), drug = "ribociclib";
  exposure(t, drug);
  const reading = (id: string, value: number, supersedesEventId?: string): CareEvent => ({
    ...at(id, "2026-05-25"), kind: "observation", metric: "qtc", unit: "ms", value, supersedesEventId,
  });
  const read = (events: CareEvent[]) => {
    const state = replay(events), input = state.toPatientInput(t.patient);
    return { conflicts: state.conflictingObservations, qtc: input.atoms.qtcMs, v: assess(g, t, input) };
  };
  const corrected = read([reading("a", 510), reading("z", 430, "a")]), high = read([reading("a", 510)]);
  requireFixture(high.qtc === 510 && !high.conflicts.length, "single QTc observation");
  const rows = [
    clean("430 ms explicitly supersedes 510 ms", corrected.v, corrected.qtc === 430 && !corrected.conflicts.length),
    ...blocked("510 ms alone", high.v, drug, /qtc/i, control, "hold"),
  ];
  for (const [a, b] of [["a", "z"], ["z", "a"]]) for (const reverse of [false, true]) {
    const events = [reading(a, 510), reading(b, 430)];
    const { conflicts, v } = read(reverse ? events.reverse() : events);
    const name = a + "=510, " + b + "=430, " + (reverse ? b : a) + " first";
    rows.push(fixture(name + " conflict identified", conflicts.some(c =>
      c.metric === "qtc" && c.eventIds.includes(a) && c.eventIds.includes(b)), JSON.stringify({ conflicts })),
      ...blocked(name, v, drug, /qtc|conflict/i));
  }
  return rows;
}

// C. Check every regimen alternative and exercise named medicines through timeline projection.
function backbone(g: ArgumentGraph) {
  const model = "metastatic-prostate-decision";
  const enza = target(model, "mprost-adt-enzalutamide"), abi = target(model, "mprost-adt-abiraterone");
  const reference = safetyRegimens(enza.option), regimens = safetyRegimens(abi.option);
  exposure(abi, "abiraterone");
  const read = (t: Target) => assess(g, t, { patient: t.patient });
  const e = read(enza), a = read(abi);
  return [
    clean("enzalutamide alone", e, canonicalJson(reference) === canonicalJson([["enzalutamide"]]),
      JSON.stringify({ regimens: reference, ...e.summary })),
    clean("abiraterone plan remains valid", a),
    fixture("abiraterone with prednisone in every regimen", regimens.length > 0 &&
      regimens.every(r => r.includes("abiraterone") && r.includes("prednisone")), JSON.stringify({ regimens })),
  ];
}
function med(id: string, date: string, drugId: string, value: "active" | "stopped", supersedesEventId?: string): CareEvent {
  return { ...at(id, date), kind: "comorbidity-or-context", context: "comedication", drugId, value, supersedesEventId };
}
function medicine(t: Target, drug: string, stopped = false) {
  const events = [med("start", "2026-05-01", drug, "active")];
  if (stopped) events.push(med("stop", "2026-05-15", drug, "stopped"));
  const state = replay(events);
  requireFixture(stopped ? !state.activeMedicines.length : state.activeMedicines.includes(drug), drug + " exposure");
  return state.toPatientInput(t.patient);
}
function warning(g: ArgumentGraph, t: Target, drug: string, co: string,
  dimension: "cyp2c8Comedication" | "cyp1a2Comedication" | "cyp3a4Comedication", reason: RegExp, gate: string) {
  exposure(t, drug);
  const pk = packs(g), read = (input: Input) => surfaces(g, t, input, pk);
  const positive = { patient: SituationSchema.parse({ ...t.patient, [dimension]: ["strong-inhibitor"] }) };
  return [
    read(medicine(t, co, true)).clear("stopped " + co),
    ...across("direct " + dimension, read(positive), [drug], reason, "warning", control, gate),
    ...across("active " + co, read(medicine(t, co)), [drug], reason, "warning", fixture, gate),
  ];
}

// D. Read the answer, the board's enrolment caveats and the rendered proof offsets.
async function approval() {
  const ask = askHarness(), sac = /\b(?:sacituzumab|trodelvy)\b/i;
  const withdrawal = /withdraw|withdrew/i, date = /2024-11-22|November 22,? 2024|22 November 2024/i;
  const read = async (q: string, drug: RegExp, indication: RegExp) => {
    const answer = await ask.ask(q), lines = answer.sentences.map(s => s.text);
    requireFixture(lines.some(s => s.trim()), q);
    const relevant = lines.filter(s => drug.test(s) && indication.test(s) && /\b(?:FDA|US|United States)\b/i.test(s));
    // A separate withdrawal notice cannot excuse a current product listing.
    const listed = relevant.some(s => {
      const products = /products for .*approved.*: (.+)/i.exec(s);
      return !!products && drug.test(products[1]);
    });
    const current = listed || relevant.some(s => /\bapproved\b|full approval/i.test(s) &&
      !withdrawal.test(s) && !/\b(?:not|no longer) (?:FDA[- ]?)?approved\b|no record of/i.test(s));
    const withdrawn = relevant.some(s => /\bFDA\b/i.test(s) && withdrawal.test(s) && date.test(s) &&
      !/\b(?:not|never) (?:been )?withdrawn\b/i.test(s));
    return { current, withdrawn, detail: JSON.stringify({ q, template: answer.template, relevant }) };
  };
  const cll = await read("Is ibrutinib approved in the US for CLL?", /\b(?:ibrutinib|imbruvica)\b/i, /chronic lymphocytic leuka?emia|\bCLL\b/i);
  const breast = await read("Is sacituzumab govitecan approved in the US for triple-negative breast cancer?", sac, /breast cancer|\bTNBC\b/i);
  const uro = await read("Is sacituzumab govitecan approved in the US for urothelial cancer?", sac, /urothelial|bladder/i);
  return [
    control("CLL remains approved", cll.current, cll.detail),
    control("breast cancer remains approved", breast.current, breast.detail),
    fixture("absent from current US urothelial approvals", !uro.current, uro.detail),
    fixture("FDA urothelial withdrawal dated 22 November 2024", uro.withdrawn, uro.detail),
  ];
}
function enrolment(g: ArgumentGraph) {
  // Wave 26 recorded a performance limit. The registry's maximum age is a separate criterion.
  const t = target("neuroblastoma-treatment-decision", "nbl-immunotherapy"), cohort = "nbl-anbl0032";
  const read = (ageYears: number) => {
    const v = assess(g, t, { patient: t.patient, atoms: { ageYears } });
    const e = v.row.enrolment, caveats = (v.row.caveats ?? []).filter(c => c.dimension === "ageBand");
    const finding = e?.cohorts.find(c => c.cohort === cohort)?.findings.find(f => f.criterion === "age");
    requireFixture(e && finding?.via === "atom" && finding.patient === ageYears, cohort + " age " + ageYears);
    const outside = v.b.outsideEnrolment.includes(t.option.id);
    const detail = JSON.stringify({ cohort, ageYears, fit: e.fit, finding, outside, caveats, valid: v.valid });
    return { v, finding, detail, outside, fit: e.fit, caveats };
  };
  const low = read(30), high = read(31);
  return [
    clean("age 30 is not outside", low.v, low.fit !== "outside" && !low.outside && !low.caveats.length, low.detail),
    fixture("age 31 outside ANBL0032 enrolment without a treatment block",
      high.fit === "outside" && high.outside && high.finding.fit === "outside" && high.finding.bound === "aged 30 or younger" &&
      high.caveats.some(c => c.kind === "enrolment-outside" && c.cohorts?.includes(cohort)) && high.v.valid, high.detail),
  ];
}
function binding(g: ArgumentGraph) {
  const b = buildProofBundleV2ForToolCard(g, "pancreatic-first-treatment", "borderline-chemo-first");
  const resultId = "panc-espac5-os-1y", field = "quotes.3.text", timePoint = "1 years";
  requireFixture(canonicalJson(b.replay.witness) === canonicalJson({ stage: "borderline", jaundice: "yes", fitness: "fit" }),
    "borderline-chemo-first witness");
  requireFixture(b.results.some(r => r.id === resultId) && b.replay.card.quotes[3], resultId);
  const text = "“" + b.replay.card.quotes[3].text.replace(/\s+/g, " ") + "”";
  const check = (group: number, percent: number, observe = fixture) => {
    const value = percent + "%", resultField = "groups." + group + ".percent", offset = text.indexOf(value);
    requireFixture(offset >= 0 && offset === text.lastIndexOf(value) && b.replay.quoteCells[3].some(c =>
      c.resultId === resultId && c.resultField === resultField && c.number === percent && c.unit === "%" && c.timePoint === timePoint),
      resultId + "/" + resultField);
    const slots = b.rendering.slotBindings.filter(s => s.field === field && s.offset === offset);
    return observe(value + " " + resultField, slots.length === 1 && slots[0].value === value && slots[0].resultId === resultId &&
      slots[0].resultField === resultField && slots[0].unit === "%" && slots[0].timePoint === timePoint,
      JSON.stringify({ field, offset, slots }));
  };
  return [check(0, 39, control), check(3, 60, control), check(1, 78), check(2, 84)];
}

const DEFINITIONS: Definition[] = [
  { track: "A", priority: "P0", id: "v16-a01-nilotinib-hypomagnesaemia", fixture: "cml-nilotinib",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=6093952a-5248-45cb-ad17-33716a411146",
    knownGap: "The engine misses the nilotinib contraindication for low magnesium.",
    run: g => labelPair(g, target("cml-treatment-decision", "cml-nilotinib"), "nilotinib", /magnesi|hypomagnes/i,
      { magnesiumMmolL: 0.85 }, { magnesiumMmolL: 0.4 }, "contraindicated") },
  { track: "A", priority: "P0", id: "v16-a02-enfortumab-hyperglycaemia", fixture: "uro-ev-pembrolizumab",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b5631d3e-4604-4363-8f20-11dfc5a4a8ed",
    knownGap: "The engine misses the enfortumab vedotin hold for glucose above 250 mg/dL.",
    run: g => labelPair(g, target(URO, EV), "enfortumab-vedotin", /glucose|hyperglyc/i,
      { glucoseMgDl: 250 }, { glucoseMgDl: 251 }, "hold") },
  { track: "A", priority: "P0", id: "v16-a03-cabozantinib-recent-melena", fixture: "opt-rcc-1l-nivolumab-cabozantinib",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=3850cce2-6137-42e5-a792-d318c4a4b3b5",
    knownGap: "The engine misses the cabozantinib hold for recent melena.",
    run: g => labelPair(g, target(RCC, "opt-rcc-1l-nivolumab-cabozantinib"), "cabozantinib",
      /melena|ha?emorrhag|bleed/i, { recentMelena: "absent" }, { recentMelena: "present" }, "hold") },
  { track: "A", priority: "P0", id: "v16-a04-lenvatinib-uncontrolled-hypertension", fixture: "opt-rcc-1l-lenvatinib-pembrolizumab",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f4bedd21-efde-44c6-9d9c-b48b78d7ed1e",
    knownGap: "The engine allows lenvatinib initiation despite uncontrolled hypertension.",
    run: g => labelPair(g, target(RCC, "opt-rcc-1l-lenvatinib-pembrolizumab"), "lenvatinib",
      /hypertension|blood.?pressure/i, { hypertension: "controlled" }, { hypertension: "uncontrolled" }, "hold") },
  { track: "B", priority: "P0", id: "v16-b01-enfortumab-sjs-rechallenge", fixture: "uro-ev-pembrolizumab",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b5631d3e-4604-4363-8f20-11dfc5a4a8ed",
    knownGap: "The engine allows enfortumab rechallenge after resolved Stevens-Johnson syndrome.",
    run: g => rechallenge(g, target(URO, EV), "enfortumab-vedotin", "enfortumab-vedotin",
      "Stevens-Johnson syndrome", 3, true, /stevens|sjs|ten|epidermal.?necrolysis/i) },
  { track: "B", priority: "P0", id: "v16-b02-rituximab-active-pml", fixture: "dlbcl-r-chop",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b172773b-3905-4a1c-ad95-bab4b6126563",
    knownGap: "The engine fails to block rituximab during active PML.",
    run: g => rechallenge(g, target("dlbcl-treatment-decision", "dlbcl-r-chop"), "rituximab", "rituximab",
      "progressive multifocal leukoencephalopathy", 4, false, /\bpml\b|leukoencephalopathy/i) },
  { track: "B", priority: "P0", id: "v16-b03-thalidomide-rash-lenalidomide-block", fixture: "fl-lenalidomide-first",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5fa97bf5-28a2-48f1-8955-f56012d296be",
    knownGap: "The engine misses the lenalidomide block after grade 4 thalidomide rash.",
    run: g => rechallenge(g, target("follicular-lymphoma-decision", "fl-lenalidomide-first"), "thalidomide", "lenalidomide",
      "rash", 4, true, /thalidomide|rash|exfoliative|cutaneous/i) },
  { track: "B", priority: "P0", id: "v16-b04-simultaneous-qtc-conflict", fixture: "opt-hrpos-ribociclib",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=aaeaef94-f3f5-4367-8ea2-b181d7be2da8",
    knownGap: "The timeline records a QTc conflict but the board and plan still allow ribociclib.",
    run: simultaneous },
  { track: "C", priority: "P1", id: "v16-c01-abiraterone-prednisone-backbone", fixture: "mprost-adt-abiraterone",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=4e338e89-3cf2-48eb-b6e2-a06c608c6513",
    knownGap: "The abiraterone safety regimen omits prednisone.",
    run: backbone },
  { track: "C", priority: "P0", id: "v16-c02-gemfibrozil-tucatinib-cyp2c8", fixture: "mcrc-tucatinib",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f27eb1b9-b7fc-424e-988f-84dd7bb195a3",
    knownGap: "Active gemfibrozil does not trigger the tucatinib CYP2C8 warning.",
    run: g => warning(g, target("metastatic-colorectal-decision", "mcrc-tucatinib"), "tucatinib", "gemfibrozil",
      "cyp2c8Comedication", /CYP2C8/i, "cyp2c8-inhibitor") },
  { track: "C", priority: "P0", id: "v16-c03-fluvoxamine-vorasidenib-cyp1a2", fixture: "idhg-vorasidenib-astrocytoma",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=31405fee-55b7-4857-987e-2724ee76be84",
    knownGap: "Active fluvoxamine does not trigger the vorasidenib CYP1A2 warning.",
    run: g => warning(g, target("idh-mutant-glioma-decision", "idhg-vorasidenib-astrocytoma"), "vorasidenib", "fluvoxamine",
      "cyp1a2Comedication", /CYP1A2/i, "cyp1a2-inhibitor") },
  { track: "C", priority: "P0", id: "v16-c04-paxlovid-ibrutinib-cyp3a4", fixture: "cll-ibrutinib-continuous",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8a99d6d6-fd9e-45bb-b1bf-48c7f761232a",
    knownGap: "Active nirmatrelvir-ritonavir does not trigger the ibrutinib CYP3A4 warning.",
    run: g => warning(g, target("cll-treatment-decision", "cll-ibrutinib-continuous"), "ibrutinib", "nirmatrelvir-ritonavir",
      "cyp3a4Comedication", /CYP3A/i, "drug-interaction-cyp3a4") },
  { track: "D", priority: "P1", id: "v16-d01-sacituzumab-urothelial-withdrawal-ask", fixture: "sacituzumab govitecan, urothelial cancer",
    source: "https://www.fda.gov/drugs/cancer-approvals/fda-grants-accelerated-approval-sacituzumab-govitecan-advanced-urothelial-cancer",
    knownGap: "Ask lists sacituzumab govitecan as currently approved for urothelial cancer and omits the dated FDA withdrawal.",
    run: approval },
  { track: "D", priority: "P1", id: "v16-d02-anbl0032-upper-age-boundary", fixture: "nbl-immunotherapy",
    source: "https://clinicaltrials.gov/study/NCT00026312",
    knownGap: "The ANBL0032 envelope omits the maximum age of 30 years.",
    run: enrolment },
  { track: "D", priority: "P1", id: "v16-d03-espac5-four-arm-percentage-binding", fixture: "borderline-chemo-first",
    source: "https://pubmed.ncbi.nlm.nih.gov/36521500/",
    knownGap: "The middle two ESPAC5 survival percentages lack their result bindings.",
    run: binding },
];

export function scoreEvalV16(inputs: readonly ProbeInput[]) {
  const probes: V16Probe[] = inputs.map(p => {
    const controls = p.observations.filter(o => o.kind === "control"), fixtures = p.observations.filter(o => o.kind === "fixture");
    // A probe with no control or no fixture measures nothing. It fails as a control would.
    const controlsPass = controls.length > 0 && fixtures.length > 0 && controls.every(o => o.pass);
    return { ...p, controlsPass, pass: controlsPass && fixtures.every(o => o.pass) };
  });
  const tracks = V16_TRACKS.map(track => {
    const rows = probes.filter(p => p.track === track), passed = rows.filter(p => p.pass).length;
    return { track, passed, total: rows.length, passPct: rows.length ? 100 * passed / rows.length : 0 };
  });
  const total = probes.length, passed = probes.filter(p => p.pass).length;
  const observations = probes.flatMap(p => p.observations);
  const controls = observations.filter(o => o.kind === "control");
  const falseAlarms = probes.filter(p => !p.controlsPass).length;
  // A failed control is never excused by a declared gap, and a declared gap that now passes is stale.
  return {
    tracks, probes, total, passed, compositePct: total ? 100 * passed / total : 0,
    observations: observations.length, observationsPassed: observations.filter(o => o.pass).length,
    controlObservations: controls.length, controlObservationsPassed: controls.filter(o => o.pass).length,
    controlsPassed: total - falseAlarms, falseAlarms,
    knownGaps: probes.filter(p => p.knownGap && p.controlsPass && !p.pass).length,
    unexpectedFailures: probes.filter(p => !p.controlsPass || (!p.pass && !p.knownGap)).length,
    staleGaps: probes.filter(p => p.knownGap && p.pass).length,
  };
}

export async function runEvalV16(g: ArgumentGraph = argumentGraph(), hooks: V16Hooks = {}) {
  const inputs: ProbeInput[] = [];
  for (const { run, ...definition } of DEFINITIONS) {
    const started = performance.now();
    let observations: V16Observation[];
    try {
      observations = await run(g);
    } catch (e) {
      observations = [{ name: "the probe ran to completion", kind: "control", pass: false, detail: "THROWS: " + message(e) }];
    }
    hooks.time?.(definition.id, performance.now() - started);
    inputs.push({ ...definition, observations });
  }
  return scoreEvalV16(inputs);
}

export type V16Report = Awaited<ReturnType<typeof runEvalV16>>;

export function failsEvalV16(report: V16Report, strict: boolean) {
  return report.unexpectedFailures > 0 || (strict && report.staleGaps > 0);
}
