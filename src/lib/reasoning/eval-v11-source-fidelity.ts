/**
 * Eval v11 checks the stored corpus and its consumers, without refetching sources.
 * Pin the witnesses before running the auditors. A missing fixture or a no-op edit
 * is a broken evaluation, never a caught mutation or an acceptable known gap.
 */
import { safetyAlertsLite } from "@/components/ReasoningWorkbenchSafety";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { enrolmentEnvelopesWave16 } from "@/data/reasoning/enrolment-envelopes-wave16";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { graph } from "@/lib/graph";
import { unsourcedNumbers } from "@/lib/paper-result";
import { ArgumentGraph, interventionKey } from "./argument";
import { auditContradictions, type Contradiction } from "./contradictions";
import { evaluateDecision, optionSituations, type DecisionModel } from "./decision";
import { evaluateEligibilityLite } from "./eligibility";
import { envelopeNumberGrounding } from "./enrolment-envelope";
import { corpusLineageContext } from "./lineage-export";
import { contraindicationAlertsFor } from "./patient-safety";
import { buildProofBundle, merkleRoot, proofLeaves, verifyProofBundle } from "./proof";
import type { Situation } from "./situation";
import { diffStatementSnapshots } from "./statements";
import { headlineFor, type OutcomeCorpus } from "./trial-outcomes";

export const V11_TRACKS = ["A", "B", "C", "D"] as const;
type Track = typeof V11_TRACKS[number];
type Observation = { pass: boolean; detail: string };
type ProbeInput = {
  track: Track; id: string; fixture: string; control: Observation; mutation: Observation;
  knownGap?: string;
};

export type V11Probe = ProbeInput & { pass: boolean };

function probe(track: Track, id: string, fixture: string, control: Observation, mutation: Observation, knownGap?: string): ProbeInput {
  return { track, id: "v11-mut-" + id, fixture, control, mutation, knownGap };
}

function requireFixture(ok: unknown, id: string): asserts ok {
  if (!ok) throw new Error("Eval v11 fixture missing or changed: " + id);
}

// New indexes and caches for each fault. Share read-only records and clone
// every record we edit, including its nested evidence and source fields.
function fork(g: ArgumentGraph, shareResults = false) {
  return new ArgumentGraph({
    claims: [...g.claims.values()], bindings: [...g.bindings.values()], cohorts: [...g.cohorts.values()],
    defeaters: [...g.defeaters], consumers: g.consumers, inputs: g.inputs,
  }, shareResults ? g.results : new Map(g.results), { cancerParents: g.cancerParents });
}

const olympia = "olympia-os-hr-itt-2026";
const singleArm = "dlbcl-glofitamab-single-arm";
const defeater = "dlbcl-glofitamab-no-control";
const pacific = "siii-pacific";

function swappedFigure(g: ArgumentGraph) {
  const os = g.results.get(olympia), donor = g.results.get("olympia-ddfs-hr-itt-2026");
  requireFixture(os && donor && os.pmid === donor.pmid && os.result.kind === "relative-effect"
    && donor.result.kind === "relative-effect" && os.result.estimate === 0.72 && donor.result.estimate === 0.65, olympia);
  const copy = structuredClone(os.result);
  copy.estimate = donor.result.estimate;
  const clean = unsourcedNumbers(os.result), bad = unsourcedNumbers(copy);
  return probe("A", "swapped-figure", olympia,
    { pass: !clean.length, detail: "OS estimate " + os.result.estimate + ", unsourced: " + JSON.stringify(clean) },
    { pass: bad.includes(copy.estimate), detail: "DDFS estimate " + copy.estimate + ", unsourced: " + JSON.stringify(bad) });
}

function cohortAlias(g: ArgumentGraph) {
  const id = "np30179-cr-2022", alias = id + "-replication";
  const cited = g.results.get(id), binding = g.bindings.get(id), claim = g.claims.get(singleArm);
  const line = claim?.evidence.find(l => l.result === id && l.direction === "supports");
  const cohort = g.cohorts.get("np30179-itt"), newId = "np30179-replication";
  requireFixture(claim && line && !line.overlapNote && binding && cohort && cited?.result.kind === "reported-percentage"
    && cited.result.cohort === cohort.id && !g.results.has(alias) && !g.cohorts.has(newId), id);
  const edited = fork(g);
  const duplicate = structuredClone(cohort);
  duplicate.id = newId;
  delete duplicate.containedIn;
  delete duplicate.overlapsWith;
  edited.cohorts.set(newId, duplicate);
  edited.results.set(alias, { pmid: cited.pmid, result: { ...structuredClone(cited.result), id: alias, cohort: newId } });
  edited.bindings.set(alias, { ...structuredClone(binding), result: alias });
  const copy = structuredClone(claim);
  copy.evidence.push({ ...structuredClone(line), result: alias });
  edited.claims.set(copy.id, copy);

  // A provenance match alone does not prevent a second vote in the grade.
  const count = g.gradeClaim(singleArm).independentCohorts;
  const after = edited.gradeClaim(singleArm).independentCohorts;
  const overlap = (a: ArgumentGraph) => a.doubts(a.claims.get(singleArm)!)
    .filter(d => d.status === "open" && d.key.includes("/overlap-"));
  const flagged = overlap(edited).some(d => d.key.endsWith("/overlap-" + alias) || d.on.result === alias);
  return probe("A", "wrong-cohort-overlap", id,
    { pass: count === 1 && !overlap(g).length, detail: count + " independent cohort(s)" },
    { pass: after === count || flagged, detail: after + " independent cohort(s), same provenance: " +
      edited.sameProvenance(id, alias) + ", open overlap doubt: " + flagged });
}

function alteredClock(g: ArgumentGraph) {
  const id = "starglo-os-hr-3y-2026", claim = g.claims.get("dlbcl-starglo-os");
  const line = claim?.evidence.find(l => l.result === id), cited = g.results.get(id);
  requireFixture(claim && line && claim.outcome?.timeOrigin === "randomization" && g.bindings.has(id)
    && cited?.result.kind === "relative-effect" && cited.result.timeOrigin === "randomization", id);
  const edited = fork(g);
  edited.results.set(id, { pmid: cited.pmid, result: { ...structuredClone(cited.result), timeOrigin: "diagnosis" } });
  const clock = (a: ArgumentGraph) => a.lineGaps(claim, line).find(d => d.key === "timeOrigin");
  const before = clock(g), after = clock(edited);
  return probe("A", "altered-time-origin", id,
    { pass: !before, detail: before?.detail ?? "Matched randomization" },
    { pass: !!after, detail: after?.detail ?? "Diagnosis accepted" });
}

function staleHead(g: ArgumentGraph) {
  const earlier = "olympia-os-hr-itt-2022";
  const claim = structuredClone(g.claims.get("olaparib-os-gbrca-residual-without-io"));
  const line = claim?.evidence.find(l => l.result === olympia);
  requireFixture(claim && line && g.results.has(earlier) && g.supersededBy(earlier) === olympia
    && !g.supersededBy(olympia) && !line.applicability.superseded, olympia);
  line.result = earlier;
  const edited = fork(g);
  edited.claims.set(claim.id, claim);
  const audit = (a: ArgumentGraph) => a.auditSupersession().unnotedCitations.filter(c => c.claim === claim.id);
  const before = audit(g), after = audit(edited);
  return probe("B", "stale-superseded-head", claim.id,
    { pass: !before.length, detail: "Unnoted cuts: " + JSON.stringify(before) },
    { pass: after.some(c => c.result === earlier && c.head === olympia), detail: "Unnoted cuts: " + JSON.stringify(after) });
}

function proseDrift(g: ArgumentGraph) {
  const corpus = graph(), trial = corpus.get("sequoia");
  const head = "cll-sequoia-pfs-hr-2025", earlier = "cll-sequoia-pfs-hr-2022";
  const old = g.results.get(earlier)?.result, current = g.results.get(head)?.result;
  requireFixture(trial?.kind === "trial" && old?.kind === "relative-effect" && current?.kind === "relative-effect"
    && current.supersedes === earlier && old.estimate !== current.estimate, head);
  const copy = structuredClone(trial);
  copy.summary = trial.summary.replace("hazard ratio of " + current.estimate, "hazard ratio of " + old.estimate);
  requireFixture(copy.summary !== trial.summary, trial.id);
  const overlay: OutcomeCorpus = { kind: k => corpus.kind(k), get: id => id === trial.id ? copy : corpus.get(id) };
  // Read the field-level matches used by the freshness ratchet. Only this
  // trial changed, so the overlay needs no second pass over unrelated trials.
  const before = headlineFor(trial.id, { g, corpus }), after = headlineFor(trial.id, { g, corpus: overlay });
  requireFixture(before.cuts.some(c => c.resultId === head) && before.fields.summary === trial.summary
    && after.fields.summary === copy.summary, head);
  const clean = before.staleMatches.filter(f => f.field === "summary");
  const bad = after.staleMatches.filter(f => f.field === "summary");
  return probe("B", "prose-number-drift", trial.id + ".summary",
    { pass: !clean.length, detail: "Stale figures: " + JSON.stringify(clean) },
    { pass: bad.some(f => f.head === head && f.resultId === earlier && f.figure === old.estimate),
      detail: "Stale figures: " + JSON.stringify(bad) });
}

function droppedDefeater(g: ArgumentGraph, baseline: Contradiction[]) {
  const edited = fork(g, true);
  const index = edited.defeaters.findIndex(d => d.id === defeater && d.status === "open"
    && "claim" in d.target && d.target.claim === singleArm);
  requireFixture(index >= 0 && decisionModels.some(m => m.options.some(o => o.argumentsFor.some(a => a.claim === singleArm))), defeater);
  edited.defeaters.splice(index, 1);
  const finding = (rows: Contradiction[]) => rows.find(f => f.category === "single-arm-overgrading" && f.claim === singleArm);
  const before = finding(baseline);
  const after = finding(auditContradictions(edited, decisionModels, REGULATORY_RECORDS, graph()).findings);
  return probe("B", "dropped-defeater", defeater,
    { pass: !before, detail: before?.category ?? "Open no-control objection retained" },
    { pass: !!after, detail: after?.category ?? "No finding at tier " + edited.gradeClaim(singleArm).tier });
}

function clauseTamper(ctx: ReturnType<typeof corpusLineageContext>) {
  const { registry } = ctx;
  const id = "nsclc3-nice-ta798-access";
  const rec = registry.records.find(r => r.jurisdiction === "UK" && registry.links.get(r.id)?.citedByClaims.includes(id));
  requireFixture(rec && rec.text.includes("1% or more"), id);
  const copy = structuredClone(rec);
  copy.text = copy.text.replace("1% or more", "5% or more");
  const before = diffStatementSnapshots(registry, { [rec.id]: rec.text });
  const after = diffStatementSnapshots(registry, { [copy.id]: copy.text });
  return probe("C", "regulatory-clause-tamper", rec.id,
    { pass: before.unchanged.includes(rec.id) && !before.changed.length, detail: "Unchanged: " + before.unchanged.join() },
    { pass: after.changed.some(c => c.id === rec.id) && after.staleClaims.includes(id), detail: "Stale claims: " + after.staleClaims.join() });
}

function scopeLeak(g: ArgumentGraph, model: DecisionModel, baseline: Contradiction[]) {
  // The live option cites NICE NG122. TA798 is a separate statement, tested above.
  const id = "nsclc-ng122-durvalumab-after-chemoradiotherapy", record = "nice-ng122-2024-03";
  const copy = structuredClone(model), option = copy.options.find(o => o.id === pacific);
  requireFixture(option && option.argumentsFor.some(a => a.claim === id), pacific);
  const [branch] = optionSituations(option);
  requireFixture(branch.pdl1TumourCells?.length && !branch.pdl1TumourCells.includes("below-1"), id);
  delete branch.pdl1TumourCells;
  const gaps = (rows: Contradiction[]) => rows
    .filter(f => f.category === "regulatory-scope-gap")
    .filter(f => f.option === pacific && f.claim === id && f.record === record);
  const models = decisionModels.map(m => m.id === model.id ? copy : m);
  const before = gaps(baseline), after = gaps(auditContradictions(g, models, REGULATORY_RECORDS, graph()).findings);
  return probe("C", "cross-jurisdiction-leak", record + "/" + pacific,
    { pass: !before.length, detail: "Scope gaps: " + before.length },
    { pass: after.some(f => f.dimensions.some(d => d.dimension === "pdl1TumourCells" && d.option === "any")),
      detail: "Scope gaps: " + JSON.stringify(after.flatMap(f => f.dimensions)) });
}

function envelopeBound() {
  const row = enrolmentEnvelopesWave16.find(r => r.cohortId === "ascent-final-itt");
  requireFixture(row && row.renalMinCrCl === 60 && row.sources.some(s => s.supports.includes("renalMinCrCl")
    && s.url.includes(row.nctId)), "ascent-final-itt");
  const copy = structuredClone(row);
  copy.renalMinCrCl = 30;
  const before = envelopeNumberGrounding(row), after = envelopeNumberGrounding(copy);
  return probe("C", "ungrounded-envelope-bound", row.nctId + "/" + row.cohortId,
    { pass: !before.length, detail: "Ungrounded: " + JSON.stringify(before) },
    { pass: after.some(n => n.field === "renalMinCrCl" && n.value === copy.renalMinCrCl), detail: "Ungrounded: " + JSON.stringify(after) });
}

function proofLeaf(g: ArgumentGraph, ctx: ReturnType<typeof corpusLineageContext>) {
  const bundle = buildProofBundle(g, { kind: "claim", claimId: singleArm }, ctx);
  const copy = structuredClone(bundle), leaf = copy.claims.find(c => c.id === singleArm);
  requireFixture(leaf && leaf.openDefeaters.includes(defeater), defeater);
  leaf.openDefeaters = leaf.openDefeaters.filter(d => d !== defeater);
  // Even a consistently resealed bundle must fail against the live graph.
  copy.merkleRoot = merkleRoot(proofLeaves(copy));
  const before = verifyProofBundle(bundle, g, ctx), after = verifyProofBundle(copy, g, ctx);
  return probe("D", "proof-tamper-leaf", singleArm,
    { pass: before.valid, detail: before.errors.join() || "Proof verified" },
    { pass: !after.valid && after.errors.some(e => e.startsWith("claim-open-defeaters-mismatch: " + singleArm + ":")),
      detail: after.errors.join() || "Resealed proof accepted" });
}

function safetyDrop(g: ArgumentGraph, model: DecisionModel, patient: Situation) {
  const exposed: Situation = { ...patient, checkpointEligibility: ["ineligible"] };
  const mirror = model.options.map(o => ({ id: o.id, intervention: o.intervention.map(interventionKey),
    branches: optionSituations(o), coAdministered: o.coAdministered }));
  const copy = structuredClone(mirror), row = copy.find(o => o.id === pacific);
  requireFixture(row && row.intervention.some(k => k.split("(")[0] === "durvalumab"), pacific);
  row.intervention = row.intervention.filter(k => k.split("(")[0] !== "durvalumab");

  // Compare the same option and gate from both engines. Silence on both
  // surfaces cannot establish parity, nor can a different alert earn credit.
  const signature = (alerts: { option: string; gate: string; severity: string; drugs: string[]; deferredToModel: boolean }[]) =>
    alerts.filter(a => a.option === pacific && a.gate === "checkpoint-ineligible" && a.drugs.includes("durvalumab"))
      .map(a => a.severity + (a.deferredToModel ? "/deferred" : "/direct")).sort().join() || "silent";
  const server = signature(contraindicationAlertsFor(g, model, exposed));
  const browser = (options: typeof mirror) => signature(safetyAlertsLite(options, model.situation, exposed, g.cancerParents));
  const before = browser(mirror), after = browser(copy);
  return probe("D", "silent-safety-drop", pacific + "/checkpoint-ineligible",
    { pass: server === "contraindicated/direct" && server === before, detail: "Server " + server + ", browser " + before },
    { pass: server !== after && after === "silent", detail: "Server " + server + ", browser " + after });
}

function untested(g: ArgumentGraph, model: DecisionModel, patient: Situation) {
  const pending = structuredClone(patient);
  requireFixture(pending.driverAlteration?.[0] === "no-egfr-alk", pacific);
  delete pending.driverAlteration;
  const ids = ["siii-alk", pacific];
  function read(p: Situation) {
    const server = evaluateDecision(g, model, p);
    return ids.flatMap(id => {
      const option = model.options.find(o => o.id === id), row = server.find(r => r.id === id);
      requireFixture(option && row, id);
      const browser = evaluateEligibilityLite(optionSituations(option), p, g.cancerParents);
      return [row, browser].map(r => ({ id, eligibility: r.eligibility, missing: r.missingDimensions }));
    });
  }
  const before = read(patient), after = read(pending);
  return probe("D", "untested-to-negative", ids.join("/") + "/driverAlteration",
    { pass: before.every(r => r.eligibility === (r.id === pacific ? "applies" : "ineligible")), detail: JSON.stringify(before) },
    { pass: after.every(r => r.eligibility === "undetermined" && r.missing.includes("driverAlteration")), detail: JSON.stringify(after) });
}

export function scoreEvalV11(inputs: readonly ProbeInput[]) {
  const probes: V11Probe[] = inputs.map(p => ({ ...p, pass: p.control.pass && p.mutation.pass }));
  const tracks = V11_TRACKS.map(track => {
    const rows = probes.filter(p => p.track === track);
    requireFixture(rows.length === 3, "track " + track);
    const passed = rows.filter(p => p.pass).length;
    return { track, passed, total: rows.length, passPct: 100 * passed / rows.length };
  });
  const total = probes.length, passed = probes.filter(p => p.pass).length;
  const falseAlarms = probes.filter(p => !p.control.pass).length;
  // A pre-existing alarm is never evidence of a catch, even on a declared gap.
  return {
    tracks, probes, total, passed, compositePct: 100 * passed / total,
    mutationsCaught: passed, mutationCatchPct: 100 * passed / total,
    controlsPassed: total - falseAlarms, falseAlarms, falseAlarmPct: 100 * falseAlarms / total,
    knownGaps: probes.filter(p => p.knownGap && p.control.pass && !p.mutation.pass).length,
    unexpectedFailures: probes.filter(p => !p.control.pass || (!p.mutation.pass && !p.knownGap)).length,
    staleGaps: probes.filter(p => p.knownGap && p.pass).length,
  };
}

// The timer starts after graph load. The clinical argument graph and
// the edition's entity graph are independently lazy. Load both, leaving
// lineage construction, every control and every mutation inside the timer.
export function loadEvalV11Inputs() {
  const g = argumentGraph();
  graph();
  return g;
}

export function runEvalV11(g = argumentGraph()) {
  const model = decisionModels.find(m => m.id === "nsclc-stage3-decision");
  const option = model?.options.find(o => o.id === pacific);
  requireFixture(model && option, pacific);
  // Public model witness only. Narrow the PD-L1 band to one eligible value.
  const patient: Situation = { ...structuredClone(optionSituations(option)[0]), pdl1TumourCells: ["1-to-49"] };
  const baseline = auditContradictions(g, decisionModels, REGULATORY_RECORDS, graph()).findings;
  const ctx = corpusLineageContext(g);
  return scoreEvalV11([
    swappedFigure(g), cohortAlias(g), alteredClock(g),
    staleHead(g), proseDrift(g), droppedDefeater(g, baseline),
    clauseTamper(ctx), scopeLeak(g, model, baseline), envelopeBound(),
    proofLeaf(g, ctx), safetyDrop(g, model, patient), untested(g, model, patient),
  ]);
}

export type V11Report = ReturnType<typeof runEvalV11>;
