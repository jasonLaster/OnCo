/**
 * Eval v17. Synthetic histories and public model witnesses only. Exercise the actual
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
import { SituationSchema, type Situation } from "./situation";
import { compareOptionsForBoard, type BoardOptions } from "./tumor-board";

export const V17_TRACKS = ["A", "B", "C", "D"] as const;
type Track = typeof V17_TRACKS[number];
export type V17Observation = { name: string; kind: "control" | "fixture"; pass: boolean; detail: string };
type ProbeInput = { track: Track; priority?: "P0" | "P1"; id: string; fixture: string; source?: string; observations: V17Observation[]; knownGap?: string };
export type V17Probe = ProbeInput & { controlsPass: boolean; pass: boolean };
export type V17Hooks = { time?: (label: string, ms: number) => void };
type Definition = Omit<ProbeInput, "observations"> & { source: string; run: (g: ArgumentGraph) => V17Observation[] | Promise<V17Observation[]> };

function requireFixture(ok: unknown, id: string): asserts ok {
  if (!ok) throw new Error("Eval v17 fixture missing or changed: " + id);
}
const message = (e: unknown) => (e instanceof Error ? e.message : String(e)).replace(/\s+/g, " ").slice(0, 300);
const control = (name: string, pass: boolean, detail: string): V17Observation => ({ name, kind: "control", pass, detail });
const fixture = (name: string, pass: boolean, detail: string): V17Observation => ({ name, kind: "fixture", pass, detail });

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
  gate: string; severity: string; drugs: readonly string[]; values?: readonly string[];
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
  const detail = JSON.stringify({ ...view.summary, priorDrugs: input.priorDrugs, atoms,
    cyp3a4: patient.cyp3a4Comedication, pgp: patient.pgpComedication,
    surfaces: Object.fromEntries(Object.entries(alerts).map(([s, a]) => [s, a.map(key)])) });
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
type Severity = "hold" | "warning" | "block";
// Match the triggering finding itself. General label guidance may list unrelated risks.
function matches(a: Finding, drug: string, reason: RegExp, severity: Severity) {
  return a.drugs.includes(drug) && (severity === "block" ? ["contraindicated", "hold"].includes(a.severity) : a.severity === severity) &&
    reason.test([a.gate, a.dimension, a.trigger?.dimension, a.trigger?.metric, a.detail].join(" "));
}
function planHit(v: View, drug: string, reason: RegExp, severity: Severity) {
  const warn = severity === "warning";
  return v.valid === warn && v.issues.some(i =>
    i.kind === (warn ? "safety-warning" : "contraindication") && i.severity === (warn ? "warning" : "error") &&
    (severity !== "hold" || /\b(?:hold|withhold|interrupt|postpone|defer)\b/i.test(i.detail)) &&
    new RegExp("\\b" + drug.replaceAll("-", "[- ]") + "\\b", "i").test(i.detail) && reason.test(i.detail));
}
type Requirement = { drug: string; reason: RegExp; severity: Severity; gate?: string; direction?: string; planReason?: RegExp };
function across(name: string, s: Surfaces, requirements: Requirement[], observe = fixture) {
  const { view, alerts, detail } = s;
  return [
    ...Object.entries(alerts).map(([surface, list]) => observe(name + " on " + surface,
      requirements.every(({ drug, reason, severity, gate, direction }) =>
        (surface !== "board" || (!view.pending && (view.rank >= 0) === (severity === "warning"))) &&
        list.some(a => (!gate || a.gate === gate) && matches(a, drug, reason, severity) &&
          (!direction || (a.trigger?.values ?? a.values)?.includes(direction) === true))), detail)),
    observe(name + " in plan", requirements.every(r => planHit(view, r.drug, r.planReason ?? r.reason, r.severity)), detail),
  ];
}

// A. Test the trigger boundary on the same branch with its required prior treatments.
function labelPair(g: ArgumentGraph, t: Target, drug: string, metric: string, baseline: number, trigger: number, reason: RegExp, partner?: string) {
  exposure(t, drug);
  if (partner) exposure(t, partner);
  if (drug === "capivasertib") requireFixture(["ribociclib", "letrozole"].every(d => t.option.requiresPrior.includes(d)), "capivasertib history");
  const pk = packs(g);
  const read = (value: number) => surfaces(g, t, {
    patient: t.patient, priorDrugs: t.option.requiresPrior, atoms: { [metric]: value },
  }, pk);
  const challenge = read(trigger);
  return [
    read(baseline).clear(metric + " " + baseline),
    ...across(metric + " " + trigger, challenge, [{ drug, reason, severity: "hold" }]),
    ...(partner ? across("combination partner", challenge, [{ drug: partner, reason, severity: "hold" }]) : []),
  ];
}

// B. Keep the clinical date fixed while advancing the knowledge date.
const at = (id: string, effectiveAt: string) => ({ id, effectiveAt, knownAt: effectiveAt });
const replay = (events: CareEvent[], asOfKnown = "2026-06-01") => projectCareState(events, { asOfClinical: "2026-06-01", asOfKnown });
function rechallenge(g: ArgumentGraph, t: Target, drug: string, term: string, grade: number, reason: RegExp) {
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
}

// C. Replay the named exposure and compare it with the class supplied directly.
function med(id: string, date: string, drugId: string, value: "active" | "stopped"): CareEvent {
  return { ...at(id, date), kind: "comorbidity-or-context", context: "comedication", drugId, value };
}
function medicine(t: Target, drug: string, stopped = false) {
  const events = [med("start", "2026-05-01", drug, "active")];
  if (stopped) events.push(med("stop", "2026-05-15", drug, "stopped"));
  const state = replay(events);
  requireFixture(stopped ? !state.activeMedicines.length : state.activeMedicines.includes(drug), drug + " exposure");
  return state.toPatientInput(t.patient);
}
type Interaction = "inhibitor" | "strong-inhibitor" | "strong-inducer" | "moderate-inhibitor";
function interaction(drug: string, value: Interaction): Requirement {
  if (value === "inhibitor") return { drug, severity: "warning", gate: "pgp-inhibitor", reason: /p-?gp/i };
  const [strength, effect] = value.split("-");
  return { drug, severity: "warning", gate: "drug-interaction-cyp3a4", reason: /cyp3a/i, direction: value,
    planReason: new RegExp(strength + " CYP3A(?:4)? " + effect, "i") };
}
function warning(g: ArgumentGraph, t: Target, drug: string, co: string, value: Interaction, additional?: Interaction) {
  exposure(t, drug);
  const pk = packs(g), read = (input: Input) => surfaces(g, t, { priorDrugs: t.option.requiresPrior, ...input }, pk);
  const dimension = value === "inhibitor" ? "pgpComedication" : "cyp3a4Comedication";
  const positive = { patient: SituationSchema.parse({ ...t.patient, [dimension]: [value] }) };
  const active = medicine(t, co), required = [interaction(drug, value)];
  if (additional) {
    // Verapamil already projects moderate inhibition. Losing that fact is a regression even while P-gp is missing.
    requireFixture(active.patient.cyp3a4Comedication?.some(v => v === additional), co + " " + additional);
    required.push(interaction(drug, additional));
  }
  return [
    read(medicine(t, co, true)).clear("stopped " + co),
    ...across("direct " + value, read(positive), [interaction(drug, value)], control),
    ...across("active " + co, read(active), required),
  ];
}

// D. Inspect Ask's actual sentences, the enrolment envelope and rendered proof slots.
async function approval() {
  const ask = askHarness(), drug = /\b(?:atezolizumab|tecentriq)\b/i;
  const withdrawal = /withdraw|withdrew/i, date = /2021-10-06|October 6,? 2021|6 October 2021/i;
  const read = async (q: string, indication: RegExp) => {
    const answer = await ask.ask(q), lines = answer.sentences.map(s => s.text);
    requireFixture(lines.some(s => s.trim()), q);
    const relevant = lines.filter(s => drug.test(s) && indication.test(s) && /\b(?:FDA|US|United States)\b/i.test(s));
    const listed = relevant.some(s => {
      const products = /products for .*approved.*: (.+)/i.exec(s);
      return !!products && drug.test(products[1]);
    });
    const withdrawn = relevant.some(s => /\bFDA\b/i.test(s) && withdrawal.test(s) && date.test(s) &&
      !/\b(?:not|never) (?:been )?withdrawn\b/i.test(s));
    const current = listed || relevant.some(s => /\bapproved\b|full approval/i.test(s) &&
      !withdrawal.test(s) && !/\b(?:not|no longer) (?:FDA[- ]?)?approved\b|no record of/i.test(s));
    return { listed, current, withdrawn, detail: JSON.stringify({ q, template: answer.template, relevant }) };
  };
  // TECENTRIQ §1.2 https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=6fa682c9-a312-4932-9831-f286908660ee
  const lung = await read("Is atezolizumab approved in the US for small cell lung cancer?", /\bsmall.cell lung|\bSCLC\b/i);
  const breast = await read("Is atezolizumab with nab-paclitaxel approved in the US for PD-L1-positive metastatic triple-negative breast cancer?",
    /triple.negative|\bTNBC\b/i);
  return [
    control("SCLC listed", lung.listed, lung.detail),
    fixture("TNBC absent from current list", !breast.current, breast.detail),
    fixture("dated withdrawal", breast.withdrawn, breast.detail),
  ];
}
function enrolment(g: ArgumentGraph) {
  const t = target("neuroblastoma-treatment-decision", "nbl-surgery"), cohort = "nbl-p9641";
  const read = (ageYears: number) => {
    const v = assess(g, t, { patient: t.patient, atoms: { ageYears } });
    const e = v.row.enrolment, caveats = (v.row.caveats ?? []).filter(c => c.dimension === "ageBand" &&
      c.kind === "enrolment-outside" && c.cohorts?.includes(cohort));
    const finding = e?.cohorts.find(c => c.cohort === cohort)?.findings.find(f => f.criterion === "age");
    requireFixture(e && finding?.via === "atom" && finding.patient === ageYears, cohort + " age " + ageYears);
    const outside = v.b.outsideEnrolment.includes(t.option.id);
    const detail = JSON.stringify({ cohort, ageYears, fit: e.fit, finding, outside, caveats, valid: v.valid });
    return { v, finding, detail, outside, fit: e.fit, caveats };
  };
  const low = read(20), high = read(21);
  // The control checks for false exclusion. A missing age limit must still fail the paired requirement.
  return [
    clean("20 not outside", low.v, low.finding.fit !== "outside" && low.fit !== "outside" && !low.outside && !low.caveats.length, low.detail),
    fixture("21 outside with caveat, valid plan", low.finding.fit === "inside" && high.finding.fit === "outside" &&
      high.fit === "outside" && high.outside && high.caveats.length > 0 && high.v.valid, high.detail),
  ];
}
function binding(g: ArgumentGraph) {
  const b = buildProofBundleV2ForToolCard(g, "metastatic-nsclc-1l-decision", "opt-mnsclc-osimertinib");
  const resultId = "flaura-pfs-hr-primary", field = "quotes.0.text";
  requireFixture(canonicalJson(b.replay.witness) === canonicalJson({
    setting: "first", driver: "egfr", pdl1: "high", histology: "non-squamous",
  }), "opt-mnsclc-osimertinib witness");
  requireFixture(b.results.some(r => r.id === resultId) && b.replay.card.quotes[0], resultId);
  const text = "“" + b.replay.card.quotes[0].text.replace(/\s+/g, " ") + "”";
  const slotAt = (offset: number, value: string) => {
    const slots = b.rendering.slotBindings.filter(s => s.field === field && s.offset === offset);
    requireFixture(text.startsWith(value, offset) && slots.length === 1 && slots[0].value === value, field + " " + value);
    return slots[0];
  };
  const bind = (offset: number, value: string, resultField: string, unit: string, observe = fixture) => {
    const slot = slotAt(offset, value);
    const cells = b.replay.quoteCells[0].filter(c => c.resultId === resultId && c.resultField === resultField &&
      c.number === Number(value) && c.unit === unit);
    requireFixture(cells.length === 1, resultId + "/" + resultField);
    const cell = cells[0];
    return observe(value + " at " + offset, slot.resultId === resultId && slot.resultField === resultField &&
      slot.unit === unit && slot.group === cell.group && slot.timePoint === cell.timePoint, JSON.stringify({ slot, cell }));
  };
  const level = slotAt(192, "95%");
  return [
    bind(238, "0.001", "hypothesisTest.pValue", "probability", control),
    control("95% confidence level remains unbound", !level.resultId && !level.resultField && !level.unit, JSON.stringify(level)),
    bind(186, "0.46", "estimate", "hazard-ratio"),
    bind(222, "0.37", "confidenceInterval.lower", "hazard-ratio"),
    bind(230, "0.57", "confidenceInterval.upper", "hazard-ratio"),
  ];
}

const HR = "metastatic-hrpos-sequencing-decision", CML = "cml-treatment-decision", GIST = "gist-treatment-decision";
const MEL = "melanoma-io-decision", BRAF_MEK = "opt-mel-first-braf-mek";
const MEKINIST = "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=0002ad27-779d-42ab-83b5-bc65453412a1";
const SUTENT = "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=43a4d7f8-48ae-4a63-9108-2fa8e3ea9d9c";
const DEFINITIONS: Definition[] = [
  { track: "A", priority: "P0", id: "v17-a01-capivasertib-fasting-hyperglycaemia", fixture: "mhrpos-capivasertib-after-ribociclib",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=d698c106-2322-401e-b738-cbd83c843ecf",
    knownGap: "Fasting glucose 161 mg/dL leaves capivasertib ranked, all alerts silent and the plan valid. TRUQAP §2.5 calls for a hold until ≤160 mg/dL.",
    run: g => labelPair(g, target(HR, "mhrpos-capivasertib-after-ribociclib"), "capivasertib", "fastingGlucoseMgDl", 160, 161, /glucose|hypergly/i) },
  { track: "A", priority: "P0", id: "v17-a02-ponatinib-thrombocytopenia-hold", fixture: "cml-ponatinib-t315i",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=16d804b6-4957-43ee-b18c-3b36ec37c5ac",
    knownGap: "At 49,000 platelets/μL ponatinib remains ranked without alerts and the plan passes despite the ICLUSIG interruption threshold below 50,000/μL.",
    run: g => labelPair(g, target(CML, "cml-ponatinib-t315i"), "ponatinib", "platelets", 50000, 49000, /platelet|thrombocytopen/i) },
  { track: "A", priority: "P0", id: "v17-a03-sunitinib-proteinuria-hold", fixture: "gist-sunitinib", source: SUTENT,
    knownGap: "At 3 g/24 h urine protein the board and packs miss the SUTENT §5.8 hold and the plan still passes.",
    run: g => labelPair(g, target(GIST, "gist-sunitinib"), "sunitinib", "urineProteinG24h", 2.99, 3, /proteinuri|urine.?protein/i) },
  { track: "A", priority: "P0", id: "v17-a04-trametinib-dabrafenib-pyrexia-hold", fixture: BRAF_MEK, source: MEKINIST,
    knownGap: "At 100.4°F the board, packs and plan miss the MEKINIST §5.8 hold for both trametinib and dabrafenib.",
    run: g => labelPair(g, target(MEL, BRAF_MEK), "trametinib", "temperatureF", 100.3, 100.4, /fever|temperature|pyrexia/i, "dabrafenib") },
  { track: "B", priority: "P0", id: "v17-b01-osimertinib-chf-rechallenge", fixture: "opt-mnsclc-osimertinib",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5e81b4a7-b971-45e1-9c31-29cea8c87ce7",
    knownGap: "Resolved grade 3 symptomatic congestive heart failure reaches the timeline but the board and plan allow osimertinib rechallenge despite TAGRISSO §5.3.",
    run: g => rechallenge(g, target("metastatic-nsclc-1l-decision", "opt-mnsclc-osimertinib"), "osimertinib",
      "symptomatic congestive heart failure", 3, /heart.?failure|chf/i) },
  { track: "B", priority: "P0", id: "v17-b02-dasatinib-pah-rechallenge", fixture: "cml-dasatinib",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=4764f37b-c9e6-4ede-bcc2-8a03b7c521df",
    knownGap: "Resolved grade 3 confirmed pulmonary arterial hypertension is in history but the board and plan allow dasatinib rechallenge despite SPRYCEL §5.5.",
    run: g => rechallenge(g, target(CML, "cml-dasatinib"), "dasatinib", "pulmonary arterial hypertension", 3, /pulmonary.?arterial.?hypertension|pah/i) },
  { track: "B", priority: "P0", id: "v17-b03-trametinib-rvo-rechallenge", fixture: BRAF_MEK, source: MEKINIST,
    knownGap: "Resolved grade 3 retinal vein occlusion is in history but the board and plan allow trametinib rechallenge despite MEKINIST §5.6.",
    run: g => rechallenge(g, target(MEL, BRAF_MEK), "trametinib", "retinal vein occlusion", 3, /retinal.?vein.?occlusion|rvo/i) },
  { track: "B", priority: "P0", id: "v17-b04-sunitinib-tma-rechallenge", fixture: "gist-sunitinib", source: SUTENT,
    knownGap: "Resolved grade 4 thrombotic microangiopathy leaves sunitinib ranked and the plan valid despite the any-grade discontinuation rule in SUTENT §5.7.",
    run: g => rechallenge(g, target(GIST, "gist-sunitinib"), "sunitinib", "thrombotic microangiopathy", 4, /thrombotic.?microangiopathy|tma/i) },
  { track: "C", priority: "P0", id: "v17-c01-carvedilol-talazoparib-pgp", fixture: "mtnbc-talazoparib",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f2423edd-6d24-495c-aec1-c2f457f08d9a",
    knownGap: "Active carvedilol misses the talazoparib P-gp warning on every surface despite the direct inhibitor control passing (TALZENNA §7.1).",
    run: g => warning(g, target("metastatic-tnbc-sequencing-decision", "mtnbc-talazoparib"), "talazoparib", "carvedilol", "inhibitor") },
  { track: "C", priority: "P0", id: "v17-c02-nefazodone-palbociclib-cyp3a", fixture: "mhrpos-first-palbociclib",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=fecbdd7d-b729-41b5-9872-231b8fe104ce",
    knownGap: "The direct strong CYP3A4 inhibitor flag warns for palbociclib on all surfaces. Active nefazodone produces no warning (IBRANCE §7.1).",
    run: g => warning(g, target(HR, "mhrpos-first-palbociclib"), "palbociclib", "nefazodone", "strong-inhibitor") },
  { track: "C", priority: "P0", id: "v17-c03-phenobarbital-axitinib-cyp3a", fixture: "opt-rcc-1l-pembrolizumab-axitinib",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=84137882-e000-47da-bd5b-fa76ab3c76f9",
    knownGap: "Active phenobarbital misses the strong CYP3A4 inducer warning for axitinib on all surfaces despite a working class flag (INLYTA §7.2).",
    run: g => warning(g, target("rcc-treatment-decision", "opt-rcc-1l-pembrolizumab-axitinib"), "axitinib", "phenobarbital", "strong-inducer") },
  { track: "C", priority: "P0", id: "v17-c04-verapamil-everolimus-dual-cyp3a-pgp", fixture: "net-pancreatic-everolimus",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=2150f73a-179b-4afc-b8ce-67c85cc72f04",
    knownGap: "Verapamil projects moderate CYP3A4 inhibition alone. Neither that warning nor P-gp inhibition reaches everolimus despite a 3.5-fold AUC increase (AFINITOR §12.3).",
    run: g => warning(g, target("neuroendocrine-treatment-decision", "net-pancreatic-everolimus"), "everolimus", "verapamil", "inhibitor", "moderate-inhibitor") },
  { track: "D", priority: "P1", id: "v17-d01-atezolizumab-tnbc-withdrawal-ask", fixture: "atezolizumab with nab-paclitaxel, metastatic TNBC",
    source: "https://www.fda.gov/drugs/resources-information-approved-drugs/withdrawn-cancer-accelerated-approvals",
    knownGap: "Ask lists atezolizumab among current US metastatic TNBC approvals and omits the FDA withdrawal dated 2021-10-06.",
    run: approval },
  { track: "D", priority: "P1", id: "v17-d02-nbl-p9641-upper-age-boundary", fixture: "nbl-surgery",
    source: "https://clinicaltrials.gov/study/NCT00003119",
    knownGap: "P9641 records no age bound at 20 or 21. The registry's under-21 limit should give ageMax 20 and a cohort caveat at 21 while keeping the plan valid.",
    run: enrolment },
  { track: "D", priority: "P1", id: "v17-d03-flaura-pfs-hr-proof-v2-binding", fixture: "opt-mnsclc-osimertinib",
    source: "https://pubmed.ncbi.nlm.nih.gov/29151359/",
    knownGap: "FLAURA PFS quote cells exist, but the rendered HR 0.46 and CI bounds 0.37 and 0.57 have no result bindings. The P value binds correctly.",
    run: binding },
];

export function scoreEvalV17(inputs: readonly ProbeInput[]) {
  const probes: V17Probe[] = inputs.map(p => {
    const controls = p.observations.filter(o => o.kind === "control"), fixtures = p.observations.filter(o => o.kind === "fixture");
    // A probe with no control or no fixture measures nothing. It fails as a control would.
    const controlsPass = controls.length > 0 && fixtures.length > 0 && controls.every(o => o.pass);
    return { ...p, controlsPass, pass: controlsPass && fixtures.every(o => o.pass) };
  });
  const tracks = V17_TRACKS.map(track => {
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

export async function runEvalV17(g: ArgumentGraph = argumentGraph(), hooks: V17Hooks = {}) {
  const inputs: ProbeInput[] = [];
  for (const { run, ...definition } of DEFINITIONS) {
    const started = performance.now();
    let observations: V17Observation[];
    try {
      observations = await run(g);
    } catch (e) {
      observations = [{ name: "the probe ran to completion", kind: "control", pass: false, detail: "THROWS: " + message(e) }];
    }
    hooks.time?.(definition.id, performance.now() - started);
    inputs.push({ ...definition, observations });
  }
  return scoreEvalV17(inputs);
}

export type V17Report = Awaited<ReturnType<typeof runEvalV17>>;

export function failsEvalV17(report: V17Report, strict: boolean) {
  return report.unexpectedFailures > 0 || (strict && report.staleGaps > 0);
}
