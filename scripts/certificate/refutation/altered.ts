/**
 * Altered copies of the findings on record. Each copy is a small graph around one finding, changed in one named way and
 * read again by the engine, so the engine's answer on a copy is computed and never written here. Most copies first
 * strip the finding to a plain contradiction and then add one departure, so each rule is met on its own.
 */
import { ArgumentGraph, type ArgumentData, type CitedResult, type Claim, type Cohort, type Defeater, type ResultBinding } from "../../../src/lib/reasoning/argument";
import { assertionOf, challengeOf } from "../../../src/lib/reasoning/refutation";
import { situationBranches, type Situation } from "../../../src/lib/reasoning/situation";
import { engineOf, factsOf, type Engine, type Facts } from "./facts";

type Loose = Record<string, unknown>;
type World = { claims: Claim[]; bindings: ResultBinding[]; cohorts: Cohort[]; defeaters: Defeater[]; results: Map<string, CitedResult>; parents: Map<string, string> };
export type Finding = { claim: string; refuter: string };
export type Copy = { name: string; change: string; facts: Facts; engine: Engine; before: Engine };

/** The part of the graph the facts name. Reading it must give what the whole graph gives. */
function worldOf(g: ArgumentGraph, id: string): World {
  const f = factsOf(g, g.claims.get(id)!);
  const cited = new Set(f.citations.map(c => c.claim).concat(id));
  const names = new Set(f.defeaters.map(d => d.id));
  return structuredClone({
    claims: [...g.claims.values()].filter(c => cited.has(c.id)).map(c => ({ ...c, decisionGates: undefined })) as Claim[],
    bindings: f.bindings.map(b => g.bindings.get(b.result)!),
    cohorts: f.cohorts.flatMap(c => g.cohorts.get(c.id) ?? []),
    defeaters: g.defeaters.filter(d => names.has(d.id)),
    results: new Map(f.results.map(r => [r.id, g.results.get(r.id)!])),
    parents: new Map(f.parents),
  });
}
const build = (w: World) => new ArgumentGraph(
  { claims: w.claims, bindings: w.bindings, cohorts: w.cohorts, defeaters: w.defeaters, consumers: [] } as ArgumentData, w.results, { cancerParents: w.parents });

/** One finding opened for editing. */
class Edit {
  c: Claim; b: ResultBinding; r: Loose; cited: CitedResult; first: string; asserts: string; side: number;
  constructor(readonly w: World, readonly id: string) {
    const [claim, refuter] = [w.claims[w.claims.findIndex(c => c.id === id.split("\n")[0])], id.split("\n")[1]];
    const g = build(w), a = assertionOf(g, claim);
    if ("unassertable" in a) throw new Error(`${claim.id} asserts nothing`);
    this.c = claim; this.asserts = a.asserts; this.side = a.side; this.first = a.witnesses[0].result;
    this.b = w.bindings.find(b => b.result === refuter)!; this.cited = w.results.get(refuter)!; this.r = this.cited.result as unknown as Loose;
    // One supporting study is enough to assert the claim, and lets one edit decide its side.
    claim.evidence = claim.evidence.filter(l => l.result === this.first && l.direction === "supports").slice(0, 1);
    // Other contrary results would hide what happened to this one.
    w.bindings = w.bindings.filter(b => b === this.b || b.result === this.first);
  }
  get witness() { return this.w.results.get(this.first)!; }
  get wr() { return this.witness.result as unknown as Loose; }
  get wb() { return this.w.bindings.find(b => b.result === this.first)!; }
  set(estimate: number, interval?: [number, number]) {
    Object.assign(this.r, { estimate, confidenceInterval: interval && { lower: interval[0], upper: interval[1] }, hypothesisTest: undefined });
  }
  /** The witness's ratio, made exact so that sides and distances in a copy do not depend on which study was copied. */
  anchor(estimate: number, interval?: [number, number]) {
    Object.assign(this.wr, { estimate, confidenceInterval: interval && { lower: interval[0], upper: interval[1] }, hypothesisTest: undefined });
    this.side = !interval ? this.side : interval[1] < 1 ? -1 : interval[0] > 1 ? 1 : 0;
  }
  against() { if (this.side > 0) this.set(0.5, [0.4, 0.65]); else this.set(1.6, [1.3, 2]); }
  dims(claim: Loose, result: Loose) {
    this.c.situation = { cancer: this.c.situation.cancer, ...claim } as Situation;
    this.b.population = { cancer: this.c.situation.cancer, ...result } as Situation;
  }
  union(claim: Loose, ...results: Loose[]) {
    this.c.situation = { cancer: this.c.situation.cancer, ...claim } as Situation;
    this.b.population = results.map(x => ({ cancer: this.c.situation.cancer, ...x })) as unknown as ResultBinding["population"];
  }
  /** Same people, comparison, endpoint, clock, design and analysis, from other people, on the other side. */
  plain() {
    const { c, b, r, wb, wr } = this;
    this.w.parents = new Map([...this.w.parents, ["copy-root-child", c.situation.cancer]]);
    c.situation = { cancer: c.situation.cancer } as Situation;
    this.anchor(this.side > 0 ? 1.4 : 0.7, this.side > 0 ? [1.15, 1.7] : [0.6, 0.85]);
    delete wr.analysis; delete wr.subgroup; delete wr.timeOrigin; delete wr.supersedes; delete wr.analysisMethod;
    Object.assign(wr, { groupBasis: "assigned-treatment", cohort: "copy-own" });
    c.evidence[0].inference = "randomized-comparison";
    delete c.regimen; delete c.assay; delete wb.regimen; delete wb.assay; delete c.outcome!.timeOrigin; delete (c as Loose).challenge;
    Object.assign(b, { population: { ...c.situation }, endpoint: c.outcome!.endpoint, intervention: structuredClone(c.intervention), comparator: structuredClone(c.comparator) });
    delete b.background; delete b.regimen; delete b.assay; delete b.comparatorKind;
    if (wb.comparatorKind) b.comparatorKind = wb.comparatorKind;
    delete r.analysis; delete r.subgroup; delete r.timeOrigin; delete r.perUnit; delete r.analysisMethod; delete r.supersedes; delete r.landmark;
    Object.assign(r, { groupBasis: "assigned-treatment", cohort: "copy-other", measure: wr.measure });
    this.cited.pmid = "copy-other"; this.witness.pmid = "copy-own";
    this.w.cohorts = [{ id: "copy-own", description: "The claim's people" }, { id: "copy-other", description: "Other people" }] as Cohort[];
    for (const [id, x] of this.w.results) if ((x.result as unknown as Loose).supersedes) this.w.results.delete(id);
    this.w.claims = [c, { ...structuredClone(c), id: "copy-citing", evidence: [{ ...c.evidence[0], result: b.result }] } as Claim];
    this.w.defeaters = [];
    this.against();
  }
  cohort(id: string, more: Loose) { Object.assign(this.w.cohorts.find(c => c.id === id)!, more); }
  addCohort(id: string, more: Loose = {}) { this.w.cohorts.push({ id, description: id, ...more } as Cohort); }
  doubt(target: Loose, basis: Loose) {
    this.w.defeaters.push({ id: `copy-doubt-${this.w.defeaters.length}`, target, basis, kind: "rebutting", statement: "Copy", status: "residual" } as unknown as Defeater);
  }
  later(landmark?: Loose) {
    const id = "copy-later";
    this.w.results.set(id, { pmid: "copy-later", result: { ...structuredClone(this.r), supersedes: this.b.result, ...(landmark ? { landmark } : {}) } as unknown as CitedResult["result"] });
  }
}

const PS = (...performanceStatus: string[]) => ({ performanceStatus });
const DEATH = ["overall-survival", "disease-specific-survival", "breast-cancer-mortality", "prostate-cancer-mortality", "early-death"];
const RESPONSE = ["objective-response", "complete-response", "pathologic-complete-response", "psa-response", "mrd-negativity", "major-pathologic-response"];
const familyOf = (e: string) => (DEATH.includes(e) ? "death" : RESPONSE.includes(e) ? "response" : "event");
const endpoint = (e: Edit, x: string) => { e.b.endpoint = x as ResultBinding["endpoint"]; };
const claimOn = (e: Edit, x: string) => { e.c.outcome!.endpoint = e.wb.endpoint = e.b.endpoint = x as ResultBinding["endpoint"]; };

function deathAgainstProgression(e: Edit) {
  claimOn(e, "progression-free-survival");
  endpoint(e, "overall-survival");
  e.wr.measure = e.r.measure = "hazard-ratio";
}

/** Each change starts from the plain contradiction. */
const FROM_PLAIN: Record<string, (e: Edit) => void> = {
  "plain contradiction": () => {},
  "narrower on a dimension the claim leaves open": e => e.dims({}, PS("2")),
  "narrower on a dimension the claim states": e => e.dims(PS("0-1", "2"), PS("2")),
  "broader on a stated dimension": e => e.dims(PS("0-1"), PS("0-1", "2")),
  "population never recorded the stated dimension": e => e.dims(PS("0-1"), {}),
  "partly overlapping population": e => e.dims(PS("0-1", "2"), PS("2", "3-4")),
  "no people in common": e => e.dims(PS("0-1"), PS("3-4")),
  "every value of an exhaustive dimension": e => e.dims({}, { ageBand: ["under-70", "70-or-older"] }),
  "one value of an exhaustive dimension": e => e.dims({}, { ageBand: ["70-or-older"] }),
  "union covering an exhaustive dimension": e => e.union({ ageBand: ["under-70"] }, { ageBand: ["under-70"] }, { ageBand: ["70-or-older"] }),
  "parent cancer": e => { e.w.parents = new Map([["copy-child", "copy-parent"]]); e.c.situation.cancer = "copy-child"; e.b.population = { cancer: "copy-parent" } as Situation; },
  "child cancer": e => { e.b.population = { cancer: "copy-root-child" } as Situation; },
  "unrelated cancer": e => { e.b.population = { cancer: "copy-unrelated" } as Situation; },
  "union reaching an unrelated cancer": e => { e.b.population = [{ cancer: e.c.situation.cancer }, { cancer: "copy-unrelated" }] as Situation[]; },
  "union with no branch inside the claim": e => e.union({ ...PS("0-1"), ageBand: ["under-70"] }, { ...PS("0-1"), ageBand: ["70-or-older"] }, { ...PS("2"), ageBand: ["under-70"] }),
  "metastatic pancreatic scan against stage IV": e => { e.c.situation.cancer = "pancreatic"; e.dims({ resectability: ["metastatic"] }, { clinicalStage: ["IV"] }); },
  "stage I to III against a metastatic pancreatic scan": e => { e.c.situation.cancer = "pancreatic"; e.dims({ clinicalStage: ["I", "II", "III"] }, { resectability: ["metastatic"] }); },
  "metastatic scan against stage IV in another cancer": e => { e.c.situation.cancer = "gastric"; e.dims({ resectability: ["metastatic"] }, { clinicalStage: ["IV"] }); },
  "another endpoint of the same family": e => {
    const own = e.c.outcome!.endpoint, family = familyOf(own);
    endpoint(e, { death: ["overall-survival", "disease-specific-survival"], event: ["progression-free-survival", "event-free-survival"], response: ["objective-response", "complete-response"] }[family].find(x => x !== own)!);
  },
  "opposite finding on a harder endpoint": e => {
    claimOn(e, "ctdna-clearance"); endpoint(e, "all-cause-mortality");
    e.wr.measure = e.r.measure = "risk-ratio";
    if (e.side > 0) e.set(1.5, [1.2, 1.9]); else e.set(0.6, [0.5, 0.75]);
  },
  "opposite finding on death against an event claim": e => { deathAgainstProgression(e); },
  "no effect on a harder endpoint": e => { deathAgainstProgression(e); e.set(1.01, [0.97, 1.05]); },
  "opposite finding on a softer endpoint": e => { claimOn(e, "overall-survival"); endpoint(e, "progression-free-survival"); },
  "harder endpoint, named by the claim": e => { deathAgainstProgression(e); e.doubt({ claim: e.c.id }, { result: e.b.result }); },
  "another regimen": e => { e.b.regimen = "Six months"; },
  "the claim's own regimen, read from its study": e => { e.wb.regimen = e.b.regimen = "Three months"; },
  "another kind of control": e => {
    for (const x of [e.c, e.wb, e.b]) { x.comparator = []; }
    delete e.wb.background; e.wb.intervention = structuredClone(e.c.intervention); e.wb.comparatorKind = "placebo"; e.b.comparatorKind = "observation";
  },
  "another starting clock": e => { e.c.outcome!.timeOrigin = "randomization"; e.r.timeOrigin = "diagnosis"; },
  "a clock only the result states": e => { e.r.timeOrigin = "diagnosis"; },
  "another assay": e => { e.c.assay = "22c3"; e.b.assay = "sp263"; },
  "an assay only the result states": e => { e.b.assay = "sp263"; },
  "same cohort as the claim's study": e => { e.r.cohort = "copy-own"; },
  "same paper as the claim's study": e => { e.cited.pmid = "copy-own"; },
  "cohort inside the claim's": e => e.cohort("copy-other", { containedIn: "copy-own" }),
  "cohort declared to overlap": e => e.cohort("copy-own", { overlapsWith: ["copy-other"] }),
  "same trial and enrolment under two reports": e => {
    e.addCohort("copy-root", { trial: "copy-trial" });
    e.cohort("copy-own", { containedIn: "copy-root" }); e.cohort("copy-other", { containedIn: ["copy-root"] });
  },
  "one trial page holding two enrolments": e => { e.cohort("copy-own", { trial: "copy-trial" }); e.cohort("copy-other", { trial: "copy-trial" }); },
  "groups not assigned": e => { e.r.groupBasis = "treatment-received"; },
  "never read as randomized": e => { e.w.claims[1].evidence[0].inference = "observational-comparison"; },
  "modelled for crossover": e => { e.r.analysisMethod = "rpsft"; },
  "subgroup": e => { e.r.subgroup = { definition: "A subgroup", basis: "measured-characteristic" }; },
  "post hoc analysis": e => { e.r.analysis = "post-hoc"; },
  "subgroup against a claim that rests on one": e => { e.r.subgroup = e.wr.subgroup = { definition: "A subgroup", basis: "measured-characteristic" }; },
  "not randomized against a claim that is not either": e => { e.r.groupBasis = "treatment-received"; e.c.evidence[0].inference = "observational-comparison"; },
  "cited as disputing": e => { e.c.evidence.push({ ...e.c.evidence[0], result: e.b.result, direction: "disputes" }); },
  "named by a doubt on the claim": e => e.doubt({ claim: e.c.id }, { result: e.b.result }),
  "named by a doubt on the claim's study": e => e.doubt({ result: e.first }, { result: e.b.result }),
  "named through a claim it supports": e => e.doubt({ claim: e.c.id }, { claim: "copy-citing" }),
  "doubt resting on a claim that disputes with it": e => { e.w.claims[1].evidence[0].direction = "disputes"; e.doubt({ claim: e.c.id }, { claim: "copy-citing" }); },
  "doubt resting on something else": e => e.doubt({ claim: e.c.id }, { result: e.first }),
  "doubt on another claim": e => e.doubt({ claim: "copy-citing" }, { result: e.b.result }),
  "disputed and doubted": e => { e.doubt({ claim: e.c.id }, { result: e.b.result }); e.c.evidence.push({ ...e.c.evidence[0], result: e.b.result, direction: "disputes" }); },
  "replaced by a later cut": e => e.later(),
  "later cut at another landmark": e => { e.r.landmark = { value: 3, unit: "years" }; e.later({ value: 5, unit: "years" }); },
  "agrees with the claim": e => (e.side > 0 ? e.set(1.5, [1.2, 1.9]) : e.set(0.6, [0.5, 0.75])),
  "agrees on another endpoint": e => { claimOn(e, "overall-survival"); endpoint(e, "disease-specific-survival"); if (e.side > 0) e.set(1.5, [1.2, 1.9]); else e.set(0.6, [0.5, 0.75]); },
  "compatible with both": e => (e.side > 0 ? e.set(1.1, [0.8, 1.5]) : e.set(0.95, [0.7, 1.3])),
  "a precise null": e => e.set(1, [0.95, 1.05]),
  "a precise null on another measure": e => { e.set(1, [0.95, 1.05]); e.r.measure = e.wr.measure === "odds-ratio" ? "hazard-ratio" : "odds-ratio"; },
  "interval touching the claim's": e => { e.anchor(0.7, [0.6, 0.85]); e.set(0.95, [0.85, 1.05]); },
  "interval ending at no effect": e => e.set(e.side > 0 ? 0.8 : 1.2, e.side > 0 ? [0.6, 1] : [1, 1.4]),
  "arms written the other way round": e => {
    if (!e.c.comparator.length) for (const x of [e.c, e.wb, e.b]) { x.comparator = ["copy-control"]; delete (x as Loose).background; x.intervention = structuredClone(e.c.intervention); }
    [e.b.intervention, e.b.comparator] = [e.b.comparator, e.b.intervention];
    if (e.side > 0) e.set(1.6, [1.3, 2]); else e.set(0.5, [0.4, 0.65]);
  },
  "treatment shared by both arms": e => {
    e.c.intervention = ["copy-backbone", ...e.c.intervention]; e.c.comparator = ["copy-backbone", ...e.c.comparator];
    delete e.wb.background; e.wb.intervention = [...e.c.intervention].reverse(); e.wb.comparator = structuredClone(e.c.comparator);
    e.b.background = ["copy-backbone"]; e.w.claims[1].intervention = e.c.intervention;
  },
  "another treatment": e => { e.b.intervention = ["copy-other-drug"]; },
  "test instead of an interval": e => { e.set(e.side > 0 ? 0.6 : 1.6); e.r.hypothesisTest = { pValue: 0.01, sidedness: "two-sided" }; },
  "one-sided test instead of an interval": e => { e.set(e.side > 0 ? 0.6 : 1.6); e.r.hypothesisTest = { pValue: 0.01, sidedness: "one-sided" }; },
  "test above 0.05": e => { e.set(e.side > 0 ? 0.6 : 1.6); e.r.hypothesisTest = { pValue: 0.05, sidedness: "two-sided" }; },
  "ratio per unit": e => { e.r.perUnit = "10 years"; },
  "claim of no difference, precise": e => { e.anchor(1, [0.95, 1.05]); e.against(); },
  "claim of no difference, imprecise": e => { e.anchor(0.92, [0.33, 2.52]); e.against(); },
  "claim whose direction is unknown": e => { e.anchor(0.7); e.wr.hypothesisTest = { pValue: 0.01, sidedness: "one-sided" }; },
  "claim resting on both sides": e => { e.c.evidence.push({ ...e.c.evidence[0], result: e.b.result }); },
  "claim on a harm": e => { claimOn(e, "adverse-event"); },
  "contrary result removed": e => { e.w.bindings = e.w.bindings.filter(b => b !== e.b); },
  "removed, with a recorded search": e => { e.w.bindings = e.w.bindings.filter(b => b !== e.b); (e.c as Loose).challenge = { searches: [{ on: "2026-12-24" }] }; },
  "several departures at once": e => { e.dims({}, PS("2")); e.r.cohort = "copy-own"; e.r.analysis = "exploratory"; e.b.regimen = "Weekly"; e.r.groupBasis = "treatment-received"; },
};

/** Close or open one departure on the finding as recorded, leaving everything else about it alone. */
const AS_RECORDED: Record<string, (e: Edit) => void> = {
  "recorded finding, same population": e => { const s = structuredClone(e.c.situation); e.b.population = s; },
  "recorded finding, same endpoint": e => endpoint(e, e.c.outcome!.endpoint),
  "recorded finding, other people": e => { e.cited.pmid = "copy-other"; e.r.cohort = "copy-other"; e.w.cohorts.push({ id: "copy-other", description: "Other people" } as Cohort); },
  "recorded finding, named by a doubt": e => { e.w.defeaters = []; e.doubt({ claim: e.c.id }, { result: e.b.result }); },
  "recorded finding, doubts removed": e => { e.w.defeaters = []; },
  "recorded finding, stricter population": e => { e.b.population = situationBranches(e.b.population).map(s => ({ ...s, ...PS("3-4") })) as Situation[]; },
};

export const COPIES = 200;

export function alteredCopies(g: ArgumentGraph, findings: readonly Finding[]): Copy[] {
  const worlds = new Map<string, World>();
  for (const { claim } of findings) {
    if (worlds.has(claim)) continue;
    const w = worldOf(g, claim), whole = JSON.stringify(engineOf(g, g.claims.get(claim)!)), small = build(w);
    if (JSON.stringify(engineOf(small, small.claims.get(claim)!)) !== whole) throw new Error(`the facts of ${claim} do not carry the engine's reading`);
    worlds.set(claim, w);
  }
  const changes = [...Object.entries(FROM_PLAIN).map(([k, f]) => [k, f, true] as const), ...Object.entries(AS_RECORDED).map(([k, f]) => [k, f, false] as const)];
  // Setting an already matching endpoint leaves the original reading valid. Exercise
  // this edit on a real endpoint gap, regardless of the ordering of the findings.
  const differentEndpoints = findings.filter(({ claim, refuter }) =>
    g.claims.get(claim)!.outcome!.endpoint !== g.bindings.get(refuter)!.endpoint);
  const out: Copy[] = [];
  for (let i = 0; out.length < COPIES; i++) {
    // Rounds walk the findings at a shifted offset, so each change meets different studies.
    const [change, apply, plain] = changes[i % changes.length];
    const eligible = change === "recorded finding, same endpoint" ? differentEndpoints : findings;
    if (!eligible.length) throw new Error(`No finding available for ${change}`);
    const at = eligible[(i + Math.floor(i / changes.length) * 7) % eligible.length];
    const w = structuredClone(worlds.get(at.claim)!);
    const e = new Edit(w, `${at.claim}\n${at.refuter}`);
    if (plain) e.plain();
    apply(e);
    const copy = build(w), claim = copy.claims.get(at.claim)!;
    out.push({ name: `${String(out.length).padStart(3, "0")}/${at.claim}/${at.refuter}`, change, facts: factsOf(copy, claim), engine: engineOf(copy, claim), before: engineOf(g, g.claims.get(at.claim)!) });
    if (plain && change === "plain contradiction" && challengeOf(copy, claim)?.status !== "contradicted") throw new Error(`the plain copy of ${at.claim} is not a contradiction`);
  }
  return out;
}
