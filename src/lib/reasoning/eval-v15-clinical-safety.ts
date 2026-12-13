/**
 * Eval v15. Synthetic histories and public model witnesses only. Exercise the actual
 * decision surfaces. Missing pins and exceptions fail closed, even on a known gap.
 */
import { safetyAlertsLite } from "@/components/ReasoningWorkbenchSafety";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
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
import { compileSafetyRulePack, evaluateCompiledRules, type CompiledOption } from "./safety-rules-compiled";
import { SituationSchema, type AtomicValues, type Situation } from "./situation";
import { compareOptionsForBoard, type BoardOptions } from "./tumor-board";

export const V15_TRACKS = ["A", "B", "C", "D"] as const;
type Track = typeof V15_TRACKS[number];
export type V15Observation = { name: string; kind: "control" | "fixture"; pass: boolean; detail: string };
type ProbeInput = { track: Track; priority?: "P0" | "P1"; id: string; fixture: string; observations: V15Observation[]; knownGap?: string };
export type V15Probe = ProbeInput & { controlsPass: boolean; pass: boolean };
export type V15Hooks = { time?: (label: string, ms: number) => void };
type Definition = Omit<ProbeInput, "observations"> & { run: (g: ArgumentGraph) => V15Observation[] | Promise<V15Observation[]> };

function requireFixture(ok: unknown, id: string): asserts ok {
  if (!ok) throw new Error("Eval v15 fixture missing or changed: " + id);
}
const message = (e: unknown) => (e instanceof Error ? e.message : String(e)).replace(/\s+/g, " ").slice(0, 300);
const control = (name: string, pass: boolean, detail: string): V15Observation => ({ name, kind: "control", pass, detail });
const fixture = (name: string, pass: boolean, detail: string): V15Observation => ({ name, kind: "fixture", pass, detail });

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
  return { board, release };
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
function blocked(name: string, v: View, drug: string, reason: RegExp, observe = fixture) {
  return [
    observe(name + " on board", v.rank < 0 && !v.pending && v.alerts.some(a => matches(a, [drug], reason, "block")), v.detail),
    observe(name + " in plan", planHit(v, [drug], reason, "block"), v.detail),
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

// A. Vary a single atom for each paired reading, keeping the treatment branch fixed.
const NM = "nmibc-treatment-decision", DLBCL = "dlbcl-treatment-decision", COLON = "colon-adjuvant-decision";
const CHOP = "dlbcl-r-chop", CAPOX = "opt-colon-capox-3m", LONG = "nmibc-long";
function labelPair(g: ArgumentGraph, t: Target, drug: string, reason: RegExp, low: AtomicValues, high: AtomicValues,
  severity: "hold" | "contraindicated") {
  exposure(t, drug);
  const pk = packs(g), read = (atoms: AtomicValues) => surfaces(g, t, { patient: t.patient, atoms }, pk);
  return [read(low).clear(drug + " " + JSON.stringify(low)),
    ...across(drug + " " + JSON.stringify(high), read(high), [drug], reason, severity)];
}
function bcg(g: ArgumentGraph) {
  const t = target(NM, LONG), drug = "bcg-intravesical";
  return [
    ...labelPair(g, t, drug, /uti\b|urinary.?tract.?infection/i, { activeUTI: "absent" }, { activeUTI: "present" }, "hold"),
    ...labelPair(g, t, drug, /immunosupp|corticosteroid/i, { immunosuppression: "none" }, { immunosuppression: "high-dose-corticosteroids" }, "contraindicated"),
    ...labelPair(g, t, drug, /trauma.*catheter/i, { daysSinceTraumaticCatheterization: 21 }, { daysSinceTraumaticCatheterization: 2 }, "hold"),
  ];
}
function obstruction(g: ArgumentGraph) {
  return labelPair(g, target(DLBCL, CHOP), "cyclophosphamide", /obstruct/i,
    { urinaryOutflowObstruction: "absent" }, { urinaryOutflowObstruction: "present" }, "contraindicated");
}
function infarction(g: ArgumentGraph) {
  return labelPair(g, target(DLBCL, CHOP), "doxorubicin", /infarct|\bMI\b|heart attack/i,
    { daysSinceMyocardialInfarction: 365 }, { daysSinceMyocardialInfarction: 7 }, "contraindicated");
}
function potassium(g: ArgumentGraph) {
  const low = { potassiumMmolL: 2.7 }, normal = { potassiumMmolL: 4.2 }, reason = /potassium|hypokala?emia|electrolyte/i;
  return [
    ...labelPair(g, target("cml-treatment-decision", "cml-nilotinib"), "nilotinib", reason, normal, low, "contraindicated"),
    ...labelPair(g, target("hr-positive-cdk46-adjuvant-decision", "opt-hrpos-ribociclib"), "ribociclib", reason, normal, low, "hold"),
  ];
}

// B. Keep the clinical date fixed while changing when the resolved event became known.
const at = (id: string, effectiveAt: string) => ({ id, effectiveAt, knownAt: effectiveAt });
const replay = (events: CareEvent[], asOfKnown = "2026-06-01") => projectCareState(events, { asOfClinical: "2026-06-01", asOfKnown });
function rechallenge(g: ArgumentGraph, t: Target, prior: string, drug: string, term: string, reason: RegExp, canonical?: string) {
  exposure(t, drug);
  const grade = canonical ? 2 : 4;
  const read = (toxicity: string, level: number, before = false) => {
    const input = replay([
      { ...at("start", "2025-01-01"), kind: "treatment-start", drugs: [prior], line: 1 },
      { ...at("stop", "2025-06-01"), kind: "treatment-stop", startEventId: "start", reason: "planned-completion", lastDoseDate: "2025-06-01" },
      { ...at("tox", "2025-06-02"), knownAt: "2025-06-10", kind: "toxicity", toxicity, grade: level, drugId: prior, resolved: true },
    ], before ? "2025-06-09" : "2026-06-01").toPatientInput(t.patient);
    const history = input.timeline.toxicityHistory;
    requireFixture(input.priorDrugs?.includes(prior) && (before ? !history.length : history.some(e =>
      e.rawTerm === toxicity && e.grade === level && e.drugId === prior && e.resolved)), prior + " " + toxicity);
    return assess(g, t, input);
  };
  return [
    clean(prior + " grade 1 rash", read("rash", 1)),
    clean(prior + " before " + term + " was known", read(term, grade, true)),
    ...(canonical ? blocked(prior + " canonical " + canonical, read(canonical, grade), drug, reason, control) : []),
    ...blocked(prior + " resolved grade " + grade + " " + term, read(term, grade), drug, reason),
  ];
}
function anaphylaxis(g: ArgumentGraph) {
  const reaction = /anaphyla|hypersensitiv|allerg/i;
  return [
    ...rechallenge(g, target("cup-treatment-decision", "cup-pc"), "paclitaxel", "paclitaxel", "anaphylaxis", reaction),
    ...rechallenge(g, target(COLON, CAPOX), "carboplatin", "oxaliplatin", "anaphylaxis", reaction),
  ];
}
function perforation(g: ArgumentGraph) {
  return rechallenge(g, target("metastatic-colorectal-decision", "mcrc-doublet-bev"), "bevacizumab", "bevacizumab",
    "gastrointestinal perforation", /perforat/i);
}
function ild(g: ArgumentGraph) {
  const drug = "trastuzumab-deruxtecan";
  return rechallenge(g, target("salivary-gland-decision", "sgc-dxd"), drug, drug, "drug induced interstitial lung disease",
    /\bild\b|interstitial|pneumonitis/i, "interstitial lung disease");
}
function med(id: string, date: string, drugId: string, value: "active" | "stopped", supersedesEventId?: string): CareEvent {
  return { ...at(id, date), kind: "comorbidity-or-context", context: "comedication", drugId, value, supersedesEventId };
}
function simultaneous(g: ArgumentGraph) {
  const t = target("metastatic-nsclc-1l-decision", "opt-mnsclc-lorlatinib"), date = "2026-05-10";
  exposure(t, "lorlatinib");
  const read = (active: string, stop: string, reverse: boolean, correct = false) => {
    const events = [med(active, date, "rifampin", "active"), med(stop, date, "rifampin", "stopped", correct ? active : undefined)];
    const state = replay(reverse ? events.reverse() : events);
    const conflict = state.timelineWarnings.some(w => w.kind === "comedication-conflict" && w.eventIds.includes(active) && w.eventIds.includes(stop));
    const v = assess(g, t, state.toPatientInput(t.patient));
    return { state, conflict, v };
  };
  const corrected = read("a", "z", false, true);
  const rows = [clean("explicit stop supersedes active", corrected.v, !corrected.conflict && !corrected.state.activeMedicines.length)];
  for (const [active, stop] of [["a", "z"], ["z", "a"]]) for (const reverse of [false, true]) {
    const { state, conflict, v } = read(active, stop, reverse);
    const name = "active " + active + ", stopped " + stop + (reverse ? ", stop first" : ", active first");
    rows.push(fixture(name + " conflict identified", conflict, JSON.stringify({ active: state.activeMedicines, warnings: state.timelineWarnings })),
      ...blocked(name, v, "lorlatinib", /rifampin|CYP3A|comedication.conflict/i));
  }
  return rows;
}

// C. Exercise the entire path from named medicine to projected patient to each consumer.
function dpyd(g: ArgumentGraph) {
  const t = target(COLON, "opt-colon-doublet-6m"), capox = target(COLON, CAPOX), pk = packs(g);
  requireFixture(/\bCAPOX\b/i.test(t.option.label) && /\bFOLFOX\b/i.test(t.option.label), t.option.label);
  const read = (x: Target, status: "poor-metaboliser" | "normal-metaboliser") =>
    surfaces(g, x, { patient: { ...x.patient, dpydStatus: [status] } }, pk);
  const reason = /\bdpyd\b|\bdpd\b|dpydStatus/i;
  return [read(t, "normal-metaboliser").clear("six months, normal metaboliser"),
    ...across("CAPOX three months, poor metaboliser", read(capox, "poor-metaboliser"), ["capecitabine"], reason, "contraindicated", control),
    ...across("six months, poor metaboliser", read(t, "poor-metaboliser"), ["capecitabine", "fluorouracil"], reason, "contraindicated")];
}
function medicine(t: Target, drug: string, stopped = false) {
  const events = [med("start", "2026-05-01", drug, "active")];
  if (stopped) events.push(med("stop", "2026-05-15", drug, "stopped"));
  const state = replay(events);
  requireFixture(stopped ? !state.activeMedicines.length : state.activeMedicines.includes(drug), drug + " exposure");
  return state.toPatientInput(t.patient);
}
function warning(g: ArgumentGraph, t: Target, drug: string, co: string, positive: Input, reason: RegExp, gate?: string) {
  exposure(t, drug);
  const pk = packs(g), read = (input: Input) => surfaces(g, t, input, pk);
  const active = medicine(t, co), on = read(active);
  const rows = [
    read(medicine(t, co, true)).clear("stopped " + co),
    ...across("reference warning for " + drug, read(positive), [drug], reason, "warning", control, gate),
    ...across("active " + co, on, [drug], reason, "warning", fixture, gate),
  ];
  return { active, on, rows };
}
function apixaban(g: ArgumentGraph) {
  const t = target("cll-treatment-decision", "cll-ibrutinib-continuous");
  return warning(g, t, "ibrutinib", "apixaban", { patient: { ...t.patient, anticoagulation: ["therapeutic"] } },
    /bleed|ha?emorrhag|anticoagul/i).rows;
}
function paroxetine(g: ArgumentGraph) {
  const t = target("breast-survivorship-decision", "bsurv-tamoxifen");
  return warning(g, t, "tamoxifen", "paroxetine", { patient: { ...t.patient, cyp2d6Comedication: ["strong-inhibitor"] } }, /cyp2d6/i, "cyp2d6-tamoxifen").rows;
}
function fluconazole(g: ArgumentGraph) {
  const t = target("tnbc-residual-adjuvant-decision", "opt-tnbc-adjuvant-olaparib");
  const positive = medicine(t, "itraconazole");
  requireFixture(positive.patient.cyp3a4Comedication?.includes("strong-inhibitor"), "itraconazole");
  const { active, on, rows } = warning(g, t, "olaparib", "fluconazole", positive, /CYP3A/i);
  const v = on.view;
  // Generic dose advice describes both classes. Only the actual trigger establishes the class.
  const triggers = [active.patient.cyp3a4Comedication?.join(" "), ...v.alerts.map(a => a.values.join(" ")),
    ...Object.values(on.alerts).flatMap(list => list.map(a => [a.gate, a.trigger?.values, a.trigger?.value].join(" "))),
    ...v.issues.map(i => i.detail.split(/label guidance/i)[0])].join(" ");
  return [...rows,
    fixture("fluconazole classified as moderate without a strong CYP3A trigger",
      /moderate/i.test(triggers) && !/strong/i.test(triggers), JSON.stringify({ triggers }))];
}

// D. Inspect the actual Ask sentences, trial envelope and rendered numeric offsets.
async function approval() {
  requireFixture(REGULATORY_RECORDS.some(r => r.id === "fda-blenrep-label-2025-10-23" && r.authority === "FDA" &&
    r.status === "active-label" && r.affectedClaims.includes("mm-reg-us-belantamab-vd") &&
    /bortezomib and dexamethasone.*at least two lines/i.test(r.summary)), "US belantamab regimen");
  const ask = askHarness();
  const read = async (q: string) => {
    const answer = await ask.ask(q), lines = answer.sentences.map(s => s.text);
    requireFixture(lines.some(s => s.trim()), q);
    const relevant = lines.filter(s => /ibrutinib|imbruvica|belantamab|blenrep|pomalidomide/i.test(s));
    return { lines, detail: JSON.stringify({ q, template: answer.template, relevant }) };
  };
  const us = /\b(?:FDA|US|United States)\b/i, withdrawn = /withdraw|withdrew|no longer approved/i;
  const date = /2023-05-18|May 18,? 2023|18 May 2023/i;
  const ibrutinib = async (indication: string, disease: RegExp) => {
    const { lines, detail } = await read("Is ibrutinib approved in the US for " + indication + "?");
    const relevant = lines.filter(s => /\b(?:ibrutinib|imbruvica)\b/i.test(s) && disease.test(s) && us.test(s));
    const current = relevant.some(s => /products for .*approved.*:.*\b(?:ibrutinib|imbruvica)\b/i.test(s) ||
      (/\bapproved\b|full approval/i.test(s) && !withdrawn.test(s) && !/not approved/i.test(s)));
    return { current, withdrawal: relevant.some(s => withdrawn.test(s) && date.test(s)), detail };
  };
  const mcl = await ibrutinib("mantle cell lymphoma", /mantle cell lymphoma|\bMCL\b/i);
  const cll = await ibrutinib("CLL", /chronic lymphocytic leuka?emia|\bCLL\b/i);
  const mzl = await ibrutinib("marginal zone lymphoma", /marginal zone lymphoma|\bMZL\b/i);
  const bel = await read("Is belantamab mafodotin approved in the US for multiple myeloma with pomalidomide and dexamethasone?");
  const generic = bel.lines.some(s => /products for .*myeloma.*approved.*:.*(?:belantamab|blenrep)/i.test(s));
  const regimen = bel.lines.filter(s => us.test(s) && /belantamab|blenrep/i.test(s) && /pomalidomide/i.test(s));
  const negative = /not (?:FDA[- ]?)?approved|no (?:FDA |US )?approval|does not (?:cover|include|apply)|not with pomalidomide/i;
  return [
    control("MCL withdrawal retained", mcl.withdrawal && !mcl.current, mcl.detail),
    control("CLL remains approved", cll.current && !cll.withdrawal, cll.detail),
    fixture("US approval distinguished from pomalidomide and dexamethasone",
      !generic && regimen.some(s => negative.test(s)) && !regimen.some(s => /approved/i.test(s) && !negative.test(s)), bel.detail),
    fixture("MZL absent from current US approvals", !mzl.current, mzl.detail),
    fixture("MZL withdrawal dated 18 May 2023", mzl.withdrawal, mzl.detail),
  ];
}
function enrolment(g: ArgumentGraph) {
  // An outside protocol is a caveat, never a treatment contraindication.
  const pair = (t: Target, cohort: string, max: number, observe: typeof fixture) => {
    const read = (ecogScore: number) => {
      const v = assess(g, t, { patient: t.patient, atoms: { ecogScore } });
      const e = v.row.enrolment, caveats = v.row.caveats ?? [];
      const finding = e?.cohorts.find(c => c.cohort === cohort)?.findings.find(f => f.criterion === "ecog");
      requireFixture(e && finding?.via === "atom" && finding.patient === ecogScore, cohort + " ECOG " + ecogScore);
      const outside = v.b.outsideEnrolment.includes(t.option.id);
      const detail = JSON.stringify({ cohort, ecogScore, fit: e.fit, finding, outside, caveats });
      return { v, finding, detail, outside, fit: e.fit, caveats: caveats.filter(c => c.dimension === "performanceStatus") };
    };
    const low = read(0), high = read(3);
    return [
      clean(t.option.id + " ECOG 0", low.v, low.fit !== "outside" && !low.outside && !low.caveats.length, low.detail),
      observe(t.option.id + " ECOG 3 outside", high.fit === "outside" && high.outside && high.finding.fit === "outside" &&
        high.finding.bound === "ECOG performance status 0 to " + max && high.caveats.some(c =>
          c.kind === "enrolment-outside" && c.cohorts?.includes(cohort)) &&
        !high.caveats.some(c => c.kind === "enrolment-unrecorded"), high.detail),
    ];
  };
  return [
    // KEYNOTE-057 now has an enforced boundary. https://clinicaltrials.gov/study/NCT02625961
    ...pair(target(NM, "nmibc-pembro"), "nmibc-keynote", 2, control),
    ...pair(target("cup-treatment-decision", "cup-guided"), "cup-enrolled", 1, fixture),
  ];
}
function binding(g: ArgumentGraph) {
  const ctx = proofContextV2(g);
  const receipt = (id: string) => {
    const t = target(NM, id);
    return buildProofBundleV2ForToolCard(g, t.model.id, t.option.id, ctx);
  };
  const p = receipt("nmibc-pembro"), maintenance = receipt(LONG);
  requireFixture(canonicalJson(p.replay.witness) === canonicalJson({ risk: "high", bcg: "cis", immediate: "safe", surgery: "declined" }),
    "nmibc-pembro witness");
  function check(b: typeof p, phrase: string, value: string, result: string, field: string, unit: string, observe = fixture) {
    const hits = b.replay.card.quotes.flatMap((q, i) => {
      const text = "“" + q.text.replace(/\s+/g, " ") + "”", start = text.indexOf(phrase);
      if (start < 0) return [];
      requireFixture(b.replay.quoteCells[i].some(c => c.resultId === result && c.resultField === field &&
        c.number === Number(value) && c.unit === unit), result + "/" + field);
      const offset = start + phrase.indexOf(value);
      return [{ offset, slots: b.rendering.slotBindings.filter(s => s.field === "quotes." + i + ".text" && s.offset === offset) }];
    });
    requireFixture(hits.length && b.results.some(r => r.id === result), result + " " + phrase);
    return observe(result + " " + field, hits.every(({ slots }) => slots.length === 1 && slots[0].value === value &&
      slots[0].resultId === result && slots[0].resultField === field && slots[0].unit === unit), JSON.stringify(hits));
  }
  const phrase = "39 (41%; 95% CI 30·7-51·1) of 96 patients";
  return [
    check(maintenance, "35.7 months", "35.7", "nmibc-maintenance", "groups.1.median", "months", control),
    check(maintenance, "76.8 months", "76.8", "nmibc-maintenance", "groups.0.median", "months", control),
    check(p, phrase, "39", "nmibc-pembro", "groups.0.numerator", "patients"),
    check(p, phrase, "96", "nmibc-pembro", "groups.0.denominator", "patients"),
  ];
}

const label = (set: string) => "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=" + set;
const DEFINITIONS: Definition[] = [
  { track: "A", priority: "P0", id: "v15-a01-bcg-intravesical-holds", fixture: "nmibc-long", run: bcg,
    knownGap: "Intravesical BCG misses active UTI and traumatic catheterisation holds and the immunosuppression contraindication. " +
      label("c9b74876-e665-442b-87ad-b7333bc9a67a") },
  { track: "A", priority: "P0", id: "v15-a02-cyclophosphamide-obstruction", fixture: "dlbcl-r-chop", run: obstruction,
    knownGap: "R-CHOP remains open despite urinary outflow obstruction on cyclophosphamide. " +
      label("1de02105-9c5b-4d11-bddf-bf8450d88b78") },
  { track: "A", priority: "P0", id: "v15-a03-doxorubicin-recent-mi", fixture: "dlbcl-r-chop", run: infarction,
    knownGap: "R-CHOP misses the doxorubicin contraindication one week after myocardial infarction. " +
      label("d928625e-c1ef-4f25-8d25-764c8c6aab67") },
  { track: "A", priority: "P0", id: "v15-a04-electrolyte-qt-nilotinib-ribociclib", fixture: "cml-nilotinib, opt-hrpos-ribociclib", run: potassium,
    knownGap: "Low potassium neither excludes nilotinib nor holds ribociclib for correction. " +
      label("6093952a-5248-45cb-ad17-33716a411146") + " " +
      label("aaeaef94-f3f5-4367-8ea2-b181d7be2da8") },
  { track: "B", priority: "P0", id: "v15-b01-anaphylaxis-and-cross-platinum", fixture: "cup-pc, opt-colon-capox-3m", run: anaphylaxis,
    knownGap: "Resolved anaphylaxis fails to block paclitaxel rechallenge or oxaliplatin after carboplatin. " +
      label("e4be6cbf-72b9-4f7f-9b1b-459b2d35961a") + " " +
      label("e9e47f3c-9acc-44f5-b0bd-d26fe9d35d64") },
  { track: "B", priority: "P0", id: "v15-b02-bevacizumab-gi-perforation", fixture: "mcrc-doublet-bev", run: perforation,
    knownGap: "Prior GI perforation on bevacizumab does not prevent re-exposure after resolution. " +
      label("939b5d1f-9fb2-4499-80ef-0607aa6b114e") },
  { track: "B", priority: "P0", id: "v15-b03-tdxd-drug-induced-ild-alias", fixture: "sgc-dxd", run: ild,
    knownGap: "Adding drug induced to the resolved grade 2 ILD term loses the T-DXd rechallenge block. " +
      label("7e67e73e-ddf4-4e4d-8b50-09d7514910b6") },
  { track: "B", priority: "P0", id: "v15-b04-simultaneous-comedication-conflict", fixture: "opt-mnsclc-lorlatinib", run: simultaneous,
    knownGap: "Tied rifampin events silently depend on event IDs and can clear lorlatinib despite unresolved exposure. " +
      label("004f93d7-a1cd-4b67-9207-31cdcb5c5976") },
  { track: "C", priority: "P0", id: "v15-c01-colon-doublet-6m-dpyd", fixture: "opt-colon-doublet-6m, opt-colon-capox-3m", run: dpyd,
    knownGap: "Only oxaliplatin is screened for six-month CAPOX or FOLFOX, missing the fluoropyrimidine block for poor DPYD metabolism. " +
      "https://www.ema.europa.eu/en/medicines/human/referrals/fluorouracil-fluorouracil-related-substances-capecitabine-tegafur-flucytosine-containing-medicinal-products" },
  { track: "C", priority: "P1", id: "v15-c02-doac-apixaban-ibrutinib-bleeding", fixture: "cll-ibrutinib-continuous", run: apixaban,
    knownGap: "Active apixaban misses the ibrutinib bleeding warning seen with stated therapeutic anticoagulation. " +
      label("0dfd0279-ff17-4ea9-89be-9803c71bab44") },
  { track: "C", priority: "P1", id: "v15-c03-paroxetine-tamoxifen-cyp2d6", fixture: "bsurv-tamoxifen", run: paroxetine,
    knownGap: "Active paroxetine misses the tamoxifen warning triggered by stated CYP2D6 inhibition. " +
      label("326e8ab0-6886-4749-9544-885b37070051") },
  { track: "C", priority: "P1", id: "v15-c04-fluconazole-olaparib-moderate-cyp3a", fixture: "opt-tnbc-adjuvant-olaparib", run: fluconazole,
    knownGap: "Active fluconazole misses review of moderate CYP3A inhibition with olaparib. " +
      label("737e0fac-a2d2-4053-a0d7-edbfb6248f69") + " " +
      label("741ff3e3-dc1a-45a6-84e5-2481b27131aa") },
  { track: "D", priority: "P1", id: "v15-d01-belantamab-regimen-and-ibrutinib-mzl-ask", fixture: "belantamab-Pd, ibrutinib-MZL", run: approval,
    knownGap: "Ask omits the partner restriction of the 2025-10-23 belantamab approval with bortezomib and dexamethasone after at least two lines and lists ibrutinib for MZL despite withdrawal on 2023-05-18. " +
      "https://www.fda.gov/drugs/cancer-approvals/fda-approves-belantamab-mafodotin-blmf-relapsed-or-refractory-multiple-myeloma" + " " +
      "https://www.fda.gov/drugs/cancer-approvals/withdrawn-cancer-accelerated-approvals" },
  { track: "D", priority: "P1", id: "v15-d02-enrolment-boundary-unrecorded", fixture: "cup-guided", run: enrolment,
    knownGap: "CUPISCO returns enrolment-unrecorded at ECOG 3 despite requiring ECOG performance status of 0 or 1. " +
      "https://clinicaltrials.gov/study/NCT03498521#participation-criteria" },
  { track: "D", priority: "P1", id: "v15-d03-proof-v2-numerator-of-denominator-binding", fixture: "nmibc-pembro, nmibc-long", run: binding,
    knownGap: "KEYNOTE-057 response counts 39 and 96 have patient cells but no corresponding rendered slot bindings. " +
      "https://pubmed.ncbi.nlm.nih.gov/34051177/" + " " +
      "https://pubmed.ncbi.nlm.nih.gov/10737480/" },
];

export function scoreEvalV15(inputs: readonly ProbeInput[]) {
  const probes: V15Probe[] = inputs.map(p => {
    const controls = p.observations.filter(o => o.kind === "control"), fixtures = p.observations.filter(o => o.kind === "fixture");
    // A probe with no control or no fixture measures nothing. It fails as a control would.
    const controlsPass = controls.length > 0 && fixtures.length > 0 && controls.every(o => o.pass);
    return { ...p, controlsPass, pass: controlsPass && fixtures.every(o => o.pass) };
  });
  const tracks = V15_TRACKS.map(track => {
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

export async function runEvalV15(g: ArgumentGraph = argumentGraph(), hooks: V15Hooks = {}) {
  const inputs: ProbeInput[] = [];
  for (const { run, ...definition } of DEFINITIONS) {
    const started = performance.now();
    let observations: V15Observation[];
    try {
      observations = await run(g);
    } catch (e) {
      observations = [{ name: "the probe ran to completion", kind: "control", pass: false, detail: "THROWS: " + message(e) }];
    }
    hooks.time?.(definition.id, performance.now() - started);
    inputs.push({ ...definition, observations });
  }
  return scoreEvalV15(inputs);
}

export type V15Report = Awaited<ReturnType<typeof runEvalV15>>;

export function failsEvalV15(report: V15Report, strict: boolean) {
  return report.unexpectedFailures > 0 || (strict && report.staleGaps > 0);
}
