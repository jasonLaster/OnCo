/**
 * Eval v18. Synthetic histories and public model witnesses only. Exercise the actual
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

export const V18_TRACKS = ["A", "B", "C", "D"] as const;
type Track = typeof V18_TRACKS[number];
export type V18Observation = { name: string; kind: "control" | "fixture"; pass: boolean; detail: string };
type ProbeInput = { track: Track; priority?: "P0" | "P1"; id: string; fixture: string; source?: string; supportingSource?: string; observations: V18Observation[]; knownGap?: string };
export type V18Probe = ProbeInput & { controlsPass: boolean; pass: boolean };
export type V18Hooks = { time?: (label: string, ms: number) => void };
type Definition = Omit<ProbeInput, "observations"> & { source: string; run: (g: ArgumentGraph) => V18Observation[] | Promise<V18Observation[]> };

function requireFixture(ok: unknown, id: string): asserts ok {
  if (!ok) throw new Error("Eval v18 fixture missing or changed: " + id);
}
const message = (e: unknown) => (e instanceof Error ? e.message : String(e)).replace(/\s+/g, " ").slice(0, 300);
const control = (name: string, pass: boolean, detail: string): V18Observation => ({ name, kind: "control", pass, detail });
const fixture = (name: string, pass: boolean, detail: string): V18Observation => ({ name, kind: "fixture", pass, detail });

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
    cyp2d6: patient.cyp2d6Comedication, cyp3a4: patient.cyp3a4Comedication, pgp: patient.pgpComedication,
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

// A. On-treatment interruption thresholds. Hold the other measurements fixed.
function labelPair(g: ArgumentGraph, t: Target, drug: string, metric: string, baseline: number, trigger: number,
  reason: RegExp, other: Input["atoms"] = {}) {
  exposure(t, drug);
  const pk = packs(g);
  const read = (value: number) => surfaces(g, t, {
    patient: t.patient, priorDrugs: t.option.requiresPrior, atoms: { ...other, [metric]: value },
  }, pk);
  return [
    read(baseline).clear(metric + " " + baseline),
    ...across(metric + " " + trigger, read(trigger), [{ drug, reason, severity: "hold" }]),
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
function warning(g: ArgumentGraph, t: Target, drug: string, co: string, value: Interaction) {
  exposure(t, drug);
  const pk = packs(g), read = (input: Input) => surfaces(g, t, { priorDrugs: t.option.requiresPrior, ...input }, pk);
  const dimension = value === "inhibitor" ? "pgpComedication" : "cyp3a4Comedication";
  const positive = { patient: SituationSchema.parse({ ...t.patient, [dimension]: [value] }) };
  const active = medicine(t, co), required = [interaction(drug, value)];
  if (co === "quinidine") {
    requireFixture(active.patient.cyp2d6Comedication?.includes("strong-inhibitor"), "quinidine CYP2D6 projection");
  }
  return [
    read(medicine(t, co, true)).clear("stopped " + co),
    ...across("direct " + value, read(positive), [interaction(drug, value)], control),
    ...across("active " + co, read(active), required),
  ];
}

// D. Inspect Ask's actual sentences, the enrolment envelope and rendered proof slots.
async function approval() {
  const ask = askHarness();
  const read = async (indication: string) => {
    const q = "Is nivolumab approved in the US for " + indication + "?";
    const answer = await ask.ask(q), lines = answer.sentences.map(s => s.text);
    requireFixture(lines.some(s => s.trim()), q);
    const listed = lines.some(s => /Products for .*approved in the United States.*: .*?\bNivolumab \(Opdivo\b/i.test(s));
    return { lines, listed, detail: JSON.stringify({ q, template: answer.template, lines }) };
  };
  const mel = await read("melanoma"), lung = await read("small cell lung cancer");
  const withdrawn = lung.lines.some(s => /\b(?:nivolumab|Opdivo)\b/i.test(s) && /\b(?:SCLC|small.cell lung)\b/i.test(s) &&
    /\bFDA\b/i.test(s) && /withdr(?:aw|ew)/i.test(s) && !/not withdrawn/i.test(s) &&
    /2020-12-29|December 29,? 2020|29 December 2020/i.test(s));
  return [
    control("melanoma approved", mel.listed, mel.detail),
    fixture("SCLC withdrawal dated without active listing", !lung.listed && withdrawn, lung.detail),
  ];
}
function enrolment(g: ArgumentGraph) {
  const t = target("metastatic-nsclc-1l-decision", "opt-mnsclc-227-negative"), cohort = "checkmate-227-negative";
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
  const adult = read(18), minor = read(17);
  // The control checks for false exclusion. A missing age limit must still fail the paired requirement.
  return [
    clean("age 18 not excluded", adult.v, adult.finding.fit !== "outside" && adult.fit !== "outside" && !adult.outside && !adult.caveats.length, adult.detail),
    fixture("17 outside, age caveat, plan valid", adult.finding.fit === "inside" && minor.finding.fit === "outside" &&
      minor.fit === "outside" && minor.outside && minor.caveats.length > 0 && minor.v.valid, minor.detail),
  ];
}
function binding(g: ArgumentGraph) {
  const b = buildProofBundleV2ForToolCard(g, "rectal-neoadjuvant-decision", "rectal-opra-induction");
  const resultId = "opra-dfs-5y", field = "quotes.0.text";
  requireFixture(canonicalJson(b.replay.witness) === canonicalJson({
    point: "before", stage: "ii", mmr: "deficient", response: "complete", stage3: "none",
  }), "rectal-opra-induction witness");
  requireFixture(b.results.some(r => r.id === resultId) &&
    b.replay.card.quotes[0]?.source.url === "https://pubmed.ncbi.nlm.nih.gov/37883738/", resultId);
  const text = "“" + b.replay.card.quotes[0].text.replace(/\s+/g, " ") + "”";
  const slotAt = (offset: number, value: string) => {
    const slots = b.rendering.slotBindings.filter(s => s.field === field && s.offset === offset);
    requireFixture(text.startsWith(value, offset) && slots.length === 1 && slots[0].value === value, field + " " + value);
    return slots[0];
  };
  const p = slotAt(122, ".68");
  requireFixture(p.resultId === resultId && p.resultField === "hypothesisTest.pValue" &&
    p.unit === "probability" && p.group === null && p.timePoint === "5 years", "OPRA P value");
  const bind = (offset: number, value: string, resultField: string, observe = fixture) => {
    const slot = slotAt(offset, value);
    const cells = b.replay.quoteCells[0].filter(c => c.resultId === resultId && c.resultField === resultField &&
      c.number === parseFloat(value) && c.unit === "%" && c.timePoint === "5 years");
    requireFixture(cells.length === 1, resultId + "/" + resultField);
    const cell = cells[0];
    return observe(value + "@" + offset, slot.resultId === resultId && slot.resultField === resultField &&
      slot.unit === cell.unit && slot.group === cell.group && slot.timePoint === cell.timePoint, JSON.stringify({ slot, cell }));
  };
  return [
    bind(27, "71%", "groups.0.percent", control), bind(54, "69%", "groups.1.percent", control),
    ...[32, 59].map(offset => {
      const level = slotAt(offset, "95%");
      return control("level@" + offset, !level.resultId && !level.resultField && !level.unit, JSON.stringify(level));
    }),
    bind(40, "64", "groups.0.confidenceInterval.lower"), bind(46, "79", "groups.0.confidenceInterval.upper"),
    bind(67, "62", "groups.1.confidenceInterval.lower"), bind(73, "77", "groups.1.confidenceInterval.upper"),
  ];
}

const DEFINITIONS: Definition[] = [
  { track: "A", priority: "P0", id: "v18-a01-alectinib-cpk-hold", fixture: "opt-mnsclc-alectinib",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=42c49deb-713b-427a-9670-08af08adcffb",
    knownGap: "Missing on-treatment alectinib hold for cpkTimesUln.",
    run: g => labelPair(g, target("metastatic-nsclc-1l-decision", "opt-mnsclc-alectinib"),
      "alectinib", "cpkTimesUln", 5, 5.01, /cpk|creatine phosphokinase/i) },
  { track: "A", priority: "P0", id: "v18-a02-talazoparib-hemoglobin-hold", fixture: "mtnbc-talazoparib",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f2423edd-6d24-495c-aec1-c2f457f08d9a",
    knownGap: "Missing on-treatment talazoparib hold for hemoglobinGdl.",
    run: g => labelPair(g, target("metastatic-tnbc-sequencing-decision", "mtnbc-talazoparib"),
      "talazoparib", "hemoglobinGdl", 8, 7.9, /ha?emoglobin|ana?emia/i) },
  { track: "A", priority: "P0", id: "v18-a03-imatinib-alt-hold", fixture: "cml-imatinib",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=211ef2da-2868-4a77-8055-1cb2cd78e24b",
    knownGap: "Missing on-treatment imatinib hold for altTimesUln.",
    run: g => labelPair(g, target("cml-treatment-decision", "cml-imatinib"),
      "imatinib", "altTimesUln", 5, 5.01, /transaminase|\balt\b|altTimesUln|hepatotox/i, { astTimesUln: 1, bilirubinTimesUln: 1 }) },
  { track: "A", priority: "P0", id: "v18-a04-asciminib-lipase-hold", fixture: "cml-asciminib-first",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e33001e7-3650-42b1-ae56-cddb5c43aa2b",
    knownGap: "Missing on-treatment asciminib hold for lipaseTimesUln.",
    run: g => labelPair(g, target("cml-treatment-decision", "cml-asciminib-first"),
      "asciminib", "lipaseTimesUln", 2, 2.01, /lipase|pancrea/i, { amylaseTimesUln: 1, pancreaticSymptoms: "absent" }) },
  { track: "B", priority: "P0", id: "v18-b01-enzalutamide-seizure-rechallenge", fixture: "mprost-adt-enzalutamide",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b129fdc9-1d8e-425c-a5a9-8a2ed36dfbdf",
    knownGap: "Resolved seizure does not block enzalutamide rechallenge.",
    run: g => rechallenge(g, target("metastatic-prostate-decision", "mprost-adt-enzalutamide"),
      "enzalutamide", "seizure", 3, /seizure/i) },
  { track: "B", priority: "P0", id: "v18-b02-avapritinib-ich-rechallenge", fixture: "gist-avapritinib",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=645c887c-8cd4-4623-8da9-ac223d71a8b9",
    knownGap: "Resolved intracranial hemorrhage does not block avapritinib rechallenge.",
    run: g => rechallenge(g, target("gist-treatment-decision", "gist-avapritinib"),
      "avapritinib", "intracranial hemorrhage", 3, /intracranial|ha?emorrhage/i) },
  { track: "B", priority: "P0", id: "v18-b03-lenvatinib-ate-rechallenge", fixture: "hcc-lenvatinib",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f4bedd21-efde-44c6-9d9c-b48b78d7ed1e",
    knownGap: "Resolved arterial thrombotic event does not block lenvatinib rechallenge.",
    run: g => rechallenge(g, target("hcc-treatment-decision", "hcc-lenvatinib"),
      "lenvatinib", "arterial thrombotic event", 3, /arterial|thrombo/i) },
  { track: "B", priority: "P0", id: "v18-b04-axitinib-rpls-rechallenge", fixture: "opt-rcc-1l-pembrolizumab-axitinib",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=84137882-e000-47da-bd5b-fa76ab3c76f9",
    knownGap: "Resolved reversible posterior leukoencephalopathy syndrome does not block axitinib rechallenge.",
    run: g => rechallenge(g, target("rcc-treatment-decision", "opt-rcc-1l-pembrolizumab-axitinib"),
      "axitinib", "reversible posterior leukoencephalopathy syndrome", 3, /leukoencephalopathy|rpls|pres\b/i) },
  { track: "C", priority: "P0", id: "v18-c01-quinidine-venetoclax-pgp", fixture: "cll-venetoclax-obinutuzumab",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b118a40d-6b56-cee3-10f6-ded821a97018",
    supportingSource: "https://www.fda.gov/drugs/drug-interactions-labeling/healthcare-professionals-fdas-examples-drugs-interact-cyp-enzymes-and-transporter-systems",
    knownGap: "Active quinidine misses the venetoclax interaction warning.",
    run: g => warning(g, target("cll-treatment-decision", "cll-venetoclax-obinutuzumab"),
      "venetoclax", "quinidine", "inhibitor") },
  { track: "C", priority: "P0", id: "v18-c02-cobicistat-dasatinib-cyp3a", fixture: "cml-dasatinib",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=4764f37b-c9e6-4ede-bcc2-8a03b7c521df",
    supportingSource: "https://www.fda.gov/drugs/drug-interactions-labeling/healthcare-professionals-fdas-examples-drugs-interact-cyp-enzymes-and-transporter-systems",
    knownGap: "Active cobicistat misses the dasatinib interaction warning.",
    run: g => warning(g, target("cml-treatment-decision", "cml-dasatinib"),
      "dasatinib", "cobicistat", "strong-inhibitor") },
  { track: "C", priority: "P0", id: "v18-c03-isavuconazole-olaparib-cyp3a", fixture: "ovarian-olaparib",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=741ff3e3-dc1a-45a6-84e5-2481b27131aa",
    supportingSource: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8f7f73b8-586a-4df0-935f-fecd4696c16c",
    knownGap: "Active isavuconazole misses the olaparib interaction warning.",
    run: g => warning(g, target("ovarian-maintenance-decision", "ovarian-olaparib"),
      "olaparib", "isavuconazole", "moderate-inhibitor") },
  { track: "C", priority: "P0", id: "v18-c04-lumacaftor-ivacaftor-bosutinib-cyp3a", fixture: "cml-bosutinib",
    source: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=d5929f91-6496-4c0e-97e8-0bd524e15763",
    supportingSource: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=3fc1c40e-cfac-47a1-9e1a-61ead3570600",
    knownGap: "Active lumacaftor-ivacaftor misses the bosutinib interaction warning.",
    run: g => warning(g, target("cml-treatment-decision", "cml-bosutinib"),
      "bosutinib", "lumacaftor-ivacaftor", "strong-inducer") },
  { track: "D", priority: "P1", id: "v18-d01-nivolumab-sclc-withdrawal-ask", fixture: "nivolumab, metastatic SCLC",
    source: "https://www.fda.gov/drugs/cancer-approvals/withdrawn-cancer-accelerated-approvals",
    supportingSource: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f570b9c4-6846-4de2-abfa-4d0a4ae4e394",
    knownGap: "Ask omits the dated SCLC withdrawal.",
    run: approval },
  { track: "D", priority: "P1", id: "v18-d02-checkmate-227-negative-age", fixture: "opt-mnsclc-227-negative",
    source: "https://clinicaltrials.gov/api/v2/studies/NCT02477826",
    knownGap: "The negative cohort lacks its minimum age.",
    run: enrolment },
  { track: "D", priority: "P1", id: "v18-d03-opra-dfs-5y-proof-v2-binding", fixture: "rectal-opra-induction",
    source: "https://europepmc.org/article/MED/37883738",
    knownGap: "The four five-year DFS interval endpoints are unbound.",
    run: binding },
];

export function scoreEvalV18(inputs: readonly ProbeInput[]) {
  const probes: V18Probe[] = inputs.map(p => {
    const controls = p.observations.filter(o => o.kind === "control"), fixtures = p.observations.filter(o => o.kind === "fixture");
    // A probe with no control or no fixture measures nothing. It fails as a control would.
    const controlsPass = controls.length > 0 && fixtures.length > 0 && controls.every(o => o.pass);
    return { ...p, controlsPass, pass: controlsPass && fixtures.every(o => o.pass) };
  });
  const tracks = V18_TRACKS.map(track => {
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

export async function runEvalV18(g: ArgumentGraph = argumentGraph(), hooks: V18Hooks = {}) {
  const inputs: ProbeInput[] = [];
  for (const { run, ...definition } of DEFINITIONS) {
    const started = performance.now();
    let observations: V18Observation[];
    try {
      observations = await run(g);
    } catch (e) {
      observations = [{ name: "the probe ran to completion", kind: "control", pass: false, detail: "THROWS: " + message(e) }];
    }
    hooks.time?.(definition.id, performance.now() - started);
    inputs.push({ ...definition, observations });
  }
  return scoreEvalV18(inputs);
}

export type V18Report = Awaited<ReturnType<typeof runEvalV18>>;

export function failsEvalV18(report: V18Report, strict: boolean) {
  return report.unexpectedFailures > 0 || (strict && report.staleGaps > 0);
}
