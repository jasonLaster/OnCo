import type { PaperResult } from "@/lib/paper-result";
import type { ArgumentData, ArgumentGraph, Assumption, AssumptionRef, Claim, Composition, CompositionInput, Defeater, ModelInput } from "./argument";
import { CompositionSchema } from "./argument-schema";
import type { DecisionModel } from "./decision";
import { interventionDrugs, interventionKey, type InterventionItem } from "./intervention";
import { extractStatementNumbers } from "./number-parser";
import { compareOptions, covariateConcepts, gradeClaim, resultCovariateOverlaps, type GradeTier, type OptionComparison } from "./reasoner";
import { situationBranches, situationGaps, type Dimension, type DimensionGap, type Situation } from "./situation";

/**
 * TRANSFERABILITY: typed assumptions, what happens when one fails, and composed cross-setting estimates.
 *
 * A translation claim carries an estimate from the people its premises measured to people nobody measured. Until now
 * the graph held the reason as one sentence (`Claim.assumption`) and graded every such claim one step down. With typed
 * assumptions (`Claim.assumptions`, `AssumptionSchema`) the carrying is checkable:
 *
 *   premiseTransferGaps   how a claim departs from one premise: population, endpoint, clock, treatments
 *   assumptionAudit       every live departure bridged by an assumption from that premise; no bridge over nothing;
 *                         ids, premises, warrants and the absence claim resolved; no absolute figure carried on a ratio
 *   assumptionStatus      contested (an open defeater aims at it), qualified (a stated one), or unchallenged
 *   assumptionsUnder      the typed assumptions a claim rests on, through its premises
 *   impactOfAssumption    the claims, inputs, cards and options that would move if it failed
 *   whatIfFails           a decision model compared before and after one assumption is removed
 *   composeEstimate       a landmark rate and carried hazard ratios composed into one figure for an estimand, with
 *                         its value under each assumption's failure and each ratio's interval
 *
 * The grading of a typed claim is in reasoner.ts (`premiseRoute`). docs/TRANSFERABILITY-ASSUMPTIONS.md is the
 * reference.
 */

/** Dimensions of difference that are not situation dimensions. */
export const NON_SITUATION_BRIDGES = ["endpoint", "timeOrigin", "intervention", "comparator", "regimen"] as const;

/** One way a claim departs from a premise it carries from. */
export type TransferGap = {
  premise: string;
  key: string;
  detail: string;
  /** Other people (a population that differs) or another treatment comparison: GRADE's serious indirectness. */
  serious: boolean;
  population?: DimensionGap;
};

const SERIOUS_KEYS = new Set(["intervention", "comparator", "regimen"]);
const COMPARATIVE_KINDS = new Set<Claim["kind"]>(["effect", "safety", "translation"]);
const fmt = (v: readonly string[] | "any") => (v === "any" ? "any" : v.join("|") || "none");
const keysOf = (xs: readonly InterventionItem[]) => [...new Set(xs.map(interventionKey))].sort();
type Clinical = Extract<PaperResult, { endpoint: string }>;
const clinical = (r: PaperResult | undefined): Clinical | undefined => (r && "endpoint" in r ? (r as Clinical) : undefined);

export const refKey = (ref: AssumptionRef) => `${ref.claim}/assumption/${ref.assumption}`;
const sameRef = (a: AssumptionRef, b: AssumptionRef) => a.claim === b.claim && a.assumption === b.assumption;

/** The typed assumption a reference names, or undefined. */
export function assumptionOf(g: ArgumentGraph, ref: AssumptionRef): Assumption | undefined {
  return g.claims.get(ref.claim)?.assumptions?.find(a => a.id === ref.assumption);
}

/**
 * How a claim departs from one of its premises, at the level of the claims: the population (any difference but a
 * narrower premise), the endpoint, the time origin, and, between two comparative claims, the treatments compared and
 * the regimen. An absence premise is not a source and has none.
 */
export function premiseTransferGaps(g: ArgumentGraph, claim: Claim, premiseId: string): TransferGap[] {
  const p = g.claims.get(premiseId);
  if (!p || p.kind === "absence") return [];
  const out: TransferGap[] = [];
  for (const gap of situationGaps(claim.situation, p.situation, g.cancerParents)) {
    if (gap.kind === "narrower") continue;
    out.push({ premise: premiseId, key: gap.dimension, detail: `${gap.kind}: claim ${fmt(gap.claim)}, premise ${fmt(gap.result)}`, serious: gap.kind === "differs", population: gap });
  }
  if (claim.outcome && p.outcome && claim.outcome.endpoint !== p.outcome.endpoint) {
    out.push({ premise: premiseId, key: "endpoint", detail: `claim ${claim.outcome.endpoint}, premise ${p.outcome.endpoint}`, serious: false });
  }
  if (claim.outcome?.timeOrigin && p.outcome?.timeOrigin !== claim.outcome.timeOrigin) {
    out.push({ premise: premiseId, key: "timeOrigin", detail: `claim from ${claim.outcome.timeOrigin}, premise ${p.outcome?.timeOrigin ? `from ${p.outcome.timeOrigin}` : "clock not recorded"}`, serious: false });
  }
  if (COMPARATIVE_KINDS.has(claim.kind) && COMPARATIVE_KINDS.has(p.kind) && p.intervention.length && claim.intervention.length) {
    const [ci, pi, cc, pc] = [claim.intervention, p.intervention, claim.comparator, p.comparator].map(keysOf);
    if (ci.join() !== pi.join()) out.push({ premise: premiseId, key: "intervention", detail: `claim ${fmt(ci)}, premise ${fmt(pi)}`, serious: true });
    if (cc.join() !== pc.join()) out.push({ premise: premiseId, key: "comparator", detail: `claim ${fmt(cc)}, premise ${fmt(pc)}`, serious: true });
  }
  if (claim.regimen && p.regimen !== claim.regimen) out.push({ premise: premiseId, key: "regimen", detail: `claim ${claim.regimen}, premise ${p.regimen ?? "not recorded"}`, serious: true });
  return out.map(x => ({ ...x, serious: x.serious || SERIOUS_KEYS.has(x.key) }));
}

/**
 * The dimensions on which a premise's own supporting results depart from the claim: what the premise's claim-level
 * situation can hide (KEYNOTE-522's RCB results were randomized before neoadjuvant treatment, though the claim they
 * support speaks of people at surgery). A bridge may name one of these without being stale; it need not.
 */
function premiseResultGapKeys(g: ArgumentGraph, claim: Claim, premiseId: string): Set<string> {
  const out = new Set<string>();
  const p = g.claims.get(premiseId);
  for (const l of p?.evidence ?? []) {
    if (!l.result || l.direction !== "supports") continue;
    const b = g.bindings.get(l.result);
    const r = clinical(g.results.get(l.result)?.result);
    if (!b) continue;
    for (const gap of situationGaps(claim.situation, b.population, g.cancerParents)) if (gap.kind !== "narrower") out.add(gap.dimension);
    if (claim.outcome && b.endpoint !== claim.outcome.endpoint) out.add("endpoint");
    if (claim.outcome?.timeOrigin && r?.timeOrigin !== claim.outcome.timeOrigin) out.add("timeOrigin");
  }
  return out;
}

export type AssumptionIssueCode =
  | "duplicate-id" | "unknown-premise" | "not-a-premise" | "unknown-warrant" | "self-warrant" | "unknown-untested" | "untested-not-absence"
  | "unbridged-gap" | "stale-bridge" | "absolute-transported" | "unknown-target";
export type AssumptionIssue = { code: AssumptionIssueCode; claim: string; assumption?: string; premise?: string; key?: string; detail: string };

/**
 * Whether a premise's gap on `key` is bridged by a transfer another premise already makes from the same source: a
 * premise `q` of the claim whose own typed assumption carries from `premiseId` across `key`, where `q` does not itself
 * differ from the claim on `key`. A claim built on a translation reuses that translation's bridge instead of repeating
 * it under another name.
 */
function inheritedBridge(g: ArgumentGraph, claim: Claim, premiseId: string, key: string): string | undefined {
  for (const q of claim.premises) {
    if (q === premiseId) continue;
    const qc = g.claims.get(q);
    const carrying = qc?.assumptions?.find(a => a.from.includes(premiseId) && a.bridges.includes(key));
    if (carrying && !premiseTransferGaps(g, claim, q).some(x => x.key === key)) return `${q}/assumption/${carrying.id}`;
  }
  return undefined;
}

/** The figures a result states on an absolute scale: each group's percentage and a stated difference. */
function absoluteNumbers(r: PaperResult | undefined): number[] {
  if (!r || (r as { kind?: string }).kind === "relative-effect" || (r as { kind?: string }).kind === "interaction-test") return [];
  const x = r as Record<string, unknown>;
  const out: number[] = [];
  const num = (v: unknown) => { if (typeof v === "number" && Number.isFinite(v)) out.push(v); };
  for (const grp of (Array.isArray(x.groups) ? x.groups : []) as Record<string, unknown>[]) { num(grp?.percent); num(grp?.estimatedPercent); }
  const d = x.difference as Record<string, unknown> | undefined;
  if (d && typeof d === "object") { num(d.value); num(d.percentagePoints); }
  return out;
}

const numberForms = (n: number) => new Set([n, -n].flatMap(x => [String(x), x.toFixed(1), x.toFixed(2)]));

/**
 * SCALE LEGALITY. Through an assumption that carries a relative effect (or only a direction, or a null), a claim may
 * restate its source's ratios and nothing absolute: a landmark rate or a risk difference depends on the source's
 * baseline risk, which a ratio does not carry. A figure in the claim's statement that is an absolute figure of a
 * premise carried that way, and that neither the claim's own lines nor a `baseline-exchangeability` assumption from
 * that premise accounts for, is an open `absolute-transported` doubt.
 */
export function absoluteTransported(g: ArgumentGraph, claim: Claim): { assumption: string; premise: string; numbers: number[] }[] {
  if (!claim.assumptions?.length) return [];
  const own = new Set<string>();
  for (const l of claim.evidence) {
    const r = l.result ? g.results.get(l.result)?.result : undefined;
    for (const n of absoluteNumbers(r)) numberForms(n).forEach(f => own.add(f));
  }
  const stated = extractStatementNumbers(claim.statement, g.trialNames());
  const exchangeable = new Set(claim.assumptions.filter(a => a.kind === "baseline-exchangeability" || a.carries === "absolute-risk").flatMap(a => a.from));
  const out: { assumption: string; premise: string; numbers: number[] }[] = [];
  for (const a of claim.assumptions) {
    if (a.carries === "absolute-risk" || a.carries === "hazard-shape") continue;
    for (const p of a.from) {
      if (exchangeable.has(p)) continue;
      const theirs = new Set<string>();
      for (const l of g.claims.get(p)?.evidence ?? []) {
        const r = l.result ? g.results.get(l.result)?.result : undefined;
        for (const n of absoluteNumbers(r)) numberForms(n).forEach(f => theirs.add(f));
      }
      const hit = stated.filter(n => !numberForms(n).has("0") && [...numberForms(n)].some(f => theirs.has(f)) && ![...numberForms(n)].some(f => own.has(f)));
      if (hit.length) out.push({ assumption: a.id, premise: p, numbers: [...new Set(hit)] });
    }
  }
  return out;
}

/**
 * Every rule a typed assumption is held to, for one claim or for the whole graph. Empty when the carrying is whole:
 * every live difference between a claim and a premise it carries from is named by an assumption from that premise (or
 * by one a premise translation already makes from it), no assumption names a dimension on which nothing differs,
 * every id resolves, and no absolute figure crosses on a ratio.
 */
export function assumptionAudit(g: ArgumentGraph, claimId?: string): AssumptionIssue[] {
  const out: AssumptionIssue[] = [];
  const claims = claimId ? [g.claims.get(claimId)].filter((c): c is Claim => Boolean(c)) : [...g.claims.values()];
  for (const c of claims) {
    const typed = c.assumptions ?? [];
    if (!typed.length) continue;
    const ids = typed.map(a => a.id);
    for (const dup of ids.filter((x, i) => ids.indexOf(x) !== i)) out.push({ code: "duplicate-id", claim: c.id, assumption: dup, detail: `assumption id ${dup} is used twice` });
    for (const a of typed) {
      for (const p of a.from) {
        if (!g.claims.has(p)) out.push({ code: "unknown-premise", claim: c.id, assumption: a.id, premise: p, detail: `${a.id} carries from ${p}, which does not exist` });
        else if (!c.premises.includes(p)) out.push({ code: "not-a-premise", claim: c.id, assumption: a.id, premise: p, detail: `${a.id} carries from ${p}, which is not a premise of ${c.id}` });
      }
      for (const w of a.warrant ?? []) {
        if (w === c.id) out.push({ code: "self-warrant", claim: c.id, assumption: a.id, detail: `${a.id} is warranted by the claim that holds it` });
        else if (!g.claims.has(w)) out.push({ code: "unknown-warrant", claim: c.id, assumption: a.id, detail: `${a.id} names warrant ${w}, which does not exist` });
      }
      if (a.untestedPer) {
        const u = g.claims.get(a.untestedPer);
        if (!u) out.push({ code: "unknown-untested", claim: c.id, assumption: a.id, detail: `${a.id} names ${a.untestedPer}, which does not exist` });
        else if (u.kind !== "absence") out.push({ code: "untested-not-absence", claim: c.id, assumption: a.id, detail: `${a.id} names ${a.untestedPer} as the record that nobody tested it, but it is a ${u.kind} claim` });
      }
    }
    // Closure: each live gap of each premise edge is bridged.
    for (const p of c.premises) {
      for (const gap of premiseTransferGaps(g, c, p)) {
        if (typed.some(a => a.from.includes(p) && a.bridges.includes(gap.key))) continue;
        if (inheritedBridge(g, c, p, gap.key)) continue;
        out.push({ code: "unbridged-gap", claim: c.id, premise: p, key: gap.key, detail: `${c.id} departs from premise ${p} on ${gap.key} (${gap.detail}) and no assumption from ${p} bridges it` });
      }
    }
    // Staleness: each bridge names a live difference, of the premise claims or of their supporting results.
    for (const a of typed) {
      for (const b of a.bridges) {
        const live = a.from.some(p => premiseTransferGaps(g, c, p).some(x => x.key === b) || premiseResultGapKeys(g, c, p).has(b));
        if (!live) out.push({ code: "stale-bridge", claim: c.id, assumption: a.id, key: b, detail: `${a.id} bridges ${b}, on which ${c.id} does not depart from ${a.from.join(", ")}` });
      }
    }
    for (const t of absoluteTransported(g, c)) {
      out.push({ code: "absolute-transported", claim: c.id, assumption: t.assumption, premise: t.premise, detail: `${c.id} states ${t.numbers.join(", ")}, an absolute figure of ${t.premise}, carried by ${t.assumption} on a relative scale` });
    }
  }
  // Defeaters aimed at an assumption name one that exists.
  for (const d of g.defeaters) {
    if (!("assumption" in d.target)) continue;
    const ref = d.target as AssumptionRef;
    if (claimId && ref.claim !== claimId) continue;
    if (!assumptionOf(g, ref)) out.push({ code: "unknown-target", claim: ref.claim, assumption: ref.assumption, detail: `defeater ${d.id} targets ${refKey(ref)}, which does not exist` });
  }
  return out;
}

/** The stated defeaters aimed at one typed assumption. */
export function defeatersOnAssumption(g: ArgumentGraph, ref: AssumptionRef): Defeater[] {
  return g.defeatersOn(ref.claim).filter(d => "assumption" in d.target && sameRef(d.target as AssumptionRef, ref));
}

export type AssumptionStatus = "contested" | "qualified" | "unchallenged";

/** contested: an open defeater aims at the assumption. qualified: a residual one does. unchallenged: none, or all resolved. */
export function assumptionStatus(g: ArgumentGraph, ref: AssumptionRef): AssumptionStatus {
  const ds = defeatersOnAssumption(g, ref);
  return ds.some(d => d.status === "open") ? "contested" : ds.some(d => d.status === "residual") ? "qualified" : "unchallenged";
}

/** `depth`: 0 for the claim's own, else the premise's place in `premisesOf` plus one. */
export type HeldAssumption = { ref: AssumptionRef; assumption: Assumption; status: AssumptionStatus; depth: number };

/** The typed assumptions a claim rests on: its own, then its premises', nearest first. */
export function assumptionsUnder(g: ArgumentGraph, claimId: string): HeldAssumption[] {
  const chain = [claimId, ...g.premisesOf(claimId)];
  return chain.flatMap((c, depth) => (g.claims.get(c)?.assumptions ?? []).map(a => {
    const ref = { claim: c, assumption: a.id };
    return { ref, assumption: a, status: assumptionStatus(g, ref), depth };
  }));
}

/** Claims that rest on any of `ids`, transitively, with the ids themselves. */
function withDependents(g: ArgumentGraph, ids: Iterable<string>): string[] {
  const dependents = new Map<string, string[]>();
  for (const c of g.claims.values()) for (const p of c.premises) dependents.set(p, [...(dependents.get(p) ?? []), c.id]);
  const out = new Set(ids);
  const stack = [...out];
  while (stack.length) for (const d of dependents.get(stack.pop()!) ?? []) if (!out.has(d)) { out.add(d); stack.push(d); }
  return [...out];
}

/** The claims a composition reads, with every claim holding one of its assumptions. */
function compositionClaims(c: Composition): string[] {
  return [...new Set([c.baseline.claim, ...c.modifiers.map(m => m.claim), ...c.baseline.via.map(r => r.claim), ...c.modifiers.flatMap(m => m.via.map(r => r.claim))])];
}
const compositionRefs = (c: Composition): AssumptionRef[] => {
  const all = [...c.baseline.via, ...c.modifiers.flatMap(m => m.via)];
  return all.filter((r, i) => all.findIndex(x => sameRef(x, r)) === i);
};

export type AssumptionImpact = {
  assumption: AssumptionRef;
  /** The claim that holds it, then everything resting on that claim. */
  claims: string[];
  inputs: string[];
  /** Inputs composed through it (`ModelInput.composition`). */
  composedInputs: string[];
  cards: string[];
  /** `<model>/<option>` for every option arguing from or naming one of the claims. */
  options: string[];
  defeaters: string[];
};

/** Everything that rests on one typed assumption: what would move if it failed. */
export function impactOfAssumption(g: ArgumentGraph, ref: AssumptionRef, models: readonly DecisionModel[] = []): AssumptionImpact {
  const claims = withDependents(g, [ref.claim]);
  const set = new Set(claims);
  const composed = g.inputs.filter(i => i.composition && (compositionRefs(parseComposition(i.composition)).some(r => sameRef(r, ref)) || compositionClaims(parseComposition(i.composition)).some(c => set.has(c))));
  const inputs = [...new Set([...g.inputs.filter(i => i.claim && set.has(i.claim)).map(i => i.id), ...composed.map(i => i.id)])];
  const cards = g.consumers.filter(u => u.claims.some(c => set.has(c))).map(u => `${u.tool}#${u.card}`);
  const options = models.flatMap(m => m.options.filter(o =>
    o.argumentsFor.some(a => set.has(a.claim)) || o.argumentsAgainst.some(a => set.has(a.claim)) || o.uncertainties.some(u => set.has(u))).map(o => `${m.id}/${o.id}`));
  return { assumption: ref, claims, inputs, composedInputs: composed.map(i => i.id), cards, options, defeaters: defeatersOnAssumption(g, ref).map(d => d.id) };
}

/** The graph's data, for a copy to edit. */
function dataOf(g: ArgumentGraph): ArgumentData {
  return { claims: [...g.claims.values()], defeaters: [...g.defeaters], bindings: [...g.bindings.values()], cohorts: [...g.cohorts.values()], consumers: [...g.consumers], inputs: [...g.inputs] };
}

/**
 * The graph as it would be if one typed assumption were false: its claim loses the premises the assumption carried from
 * (and any other assumption that carried only from them), so the route through those premises is gone and the claim
 * stands on what is left, its own lines or nothing. Defeaters aimed at the removed assumptions go with them.
 */
export function withoutAssumption(g: ArgumentGraph, ref: AssumptionRef): ArgumentGraph {
  const holder = g.claims.get(ref.claim);
  const a = assumptionOf(g, ref);
  if (!holder || !a) throw new Error(`No assumption ${refKey(ref)}`);
  const removed = new Set(a.from);
  const kept = (holder.assumptions ?? []).filter(x => x.id !== a.id).map(x => ({ ...x, from: x.from.filter(p => !removed.has(p)) })).filter(x => x.from.length);
  const gone = new Set((holder.assumptions ?? []).filter(x => !kept.some(k => k.id === x.id)).map(x => x.id));
  const edited: Claim = { ...holder, premises: holder.premises.filter(p => !removed.has(p)), assumptions: kept.length ? kept : undefined };
  const data = dataOf(g);
  data.claims = data.claims.map(c => (c.id === holder.id ? edited : c));
  data.defeaters = data.defeaters.filter(d => !("assumption" in d.target && d.target.claim === holder.id && gone.has((d.target as AssumptionRef).assumption)));
  return g.derive(data);
}

export type OptionState = Pick<OptionComparison, "verdict" | "strongestFor" | "strongestComparative" | "openDefeaters" | "dominatedBy">;
export type WhatIfFails = {
  assumption: AssumptionRef;
  failsTo: Assumption["failsTo"];
  claims: { claim: string; before: GradeTier; after: GradeTier; changed: boolean }[];
  options: { option: string; before: OptionState; after: OptionState; changed: boolean }[];
  inputs: { input: string; before: string; after: string; composed?: { before?: number; after?: number; range?: [number, number] }; changed: boolean }[];
  ranking: { before: string[]; after: string[] };
};

const optionState = (o: OptionComparison): OptionState => ({ verdict: o.verdict, strongestFor: o.strongestFor, strongestComparative: o.strongestComparative, openDefeaters: o.openDefeaters, dominatedBy: o.dominatedBy });
const sameState = (a: OptionState, b: OptionState) => JSON.stringify(a) === JSON.stringify(b);

/**
 * A decision model compared for one patient as the graph stands and as it would stand if one typed assumption were
 * false (`withoutAssumption`): every claim, option and input it bears on, before and after. A composed input takes the
 * value the assumption's `failsTo` gives it.
 */
export function whatIfFails(g: ArgumentGraph, model: DecisionModel, patient: Situation, ref: AssumptionRef): WhatIfFails {
  const a = assumptionOf(g, ref);
  if (!a) throw new Error(`No assumption ${refKey(ref)}`);
  const after = withoutAssumption(g, ref);
  const impact = impactOfAssumption(g, ref, [model]);
  const claims = impact.claims.map(id => {
    const before = gradeClaim(g, id).tier, now = gradeClaim(after, id).tier;
    return { claim: id, before, after: now, changed: before !== now };
  });
  const cmpBefore = compareOptions(g, model, patient), cmpAfter = compareOptions(after, model, patient);
  const options = cmpBefore.options.map(o => {
    const x = cmpAfter.options.find(y => y.id === o.id)!;
    const before = optionState(o), now = optionState(x);
    return { option: o.id, before, after: now, changed: !sameState(before, now) };
  });
  const inputs = impact.inputs.map(id => {
    const i = g.inputs.find(x => x.id === id)!;
    const before = g.inputStanding(i).verdict;
    if (i.composition) {
      const was = composeEstimate(g, i.composition), now = composeEstimate(g, i.composition, { failed: [ref] });
      const touched = compositionRefs(parseComposition(i.composition)).some(r => sameRef(r, ref));
      const verdict = touched ? "assumption-failed" : after.inputStanding(i).verdict;
      return { input: id, before, after: verdict, composed: { before: was.central, after: now.central, ...(now.centralRange ? { range: now.centralRange } : {}) }, changed: verdict !== before || was.central !== now.central };
    }
    const now = after.inputStanding(i).verdict;
    return { input: id, before, after: now, changed: before !== now };
  });
  return { assumption: ref, failsTo: a.failsTo, claims, options, inputs, ranking: { before: cmpBefore.ranking, after: cmpAfter.ranking } };
}

// ---------------------------------------------------------------------------------------------------------------------
// COMPOSITION
// ---------------------------------------------------------------------------------------------------------------------

export type CompositionIssueCode =
  | "missing-claim" | "missing-result" | "missing-binding" | "not-cited" | "baseline-not-landmark" | "baseline-group-missing" | "landmark-mismatch"
  | "modifier-not-hazard-ratio" | "unknown-assumption" | "unbridged-gap" | "covariate-double-count" | "stratum-double-count" | "treatment-already-given";
export type CompositionIssue = { code: CompositionIssueCode; component: string; key?: string; detail: string };

export type CompositionScenario = {
  kind: "fails-to" | "ci-lower" | "ci-upper";
  /** The component the scenario changes: `baseline` or a modifier's result id. */
  component: string;
  assumption?: AssumptionRef;
  failsTo?: Assumption["failsTo"];
  /** The composed figure, in percent, when the scenario fixes one. */
  value?: number;
  /** The span the figure could lie in, when the scenario bounds it without fixing it (a smaller effect). */
  range?: [number, number];
  note: string;
};

export type ComposedEstimate = {
  valid: boolean;
  errors: CompositionIssue[];
  /** The baseline landmark rate, percent. */
  baseline?: number;
  hazardRatios: { claim: string; result: string; role: "treatment-effect" | "prognostic-factor"; estimate: number; lower?: number; upper?: number }[];
  /** S = S0 ^ (product of hazard ratios), percent; undefined when invalid, or when a failed assumption leaves it unknown. */
  central?: number;
  /** When a failed assumption bounds the figure without fixing it. */
  centralRange?: [number, number];
  scenarios: CompositionScenario[];
  /** The least and greatest figure across the central value and every scenario that fixes or bounds one. */
  range?: { min: number; max: number };
  assumptions: { ref: AssumptionRef; kind?: Assumption["kind"]; failsTo?: Assumption["failsTo"]; status: AssumptionStatus | "unknown"; component: string }[];
  contested: AssumptionRef[];
};

/** A composition as the schema reads it, with its defaults; accepts the parsed form unchanged. */
export function parseComposition(c: Composition | CompositionInput): Composition {
  return CompositionSchema.parse(c);
}

const MONTHS: Record<"months" | "years", number> = { months: 1, years: 12 };
const sameLandmark = (a: { value: number; unit: "months" | "years" }, b: { value: number; unit?: string }) =>
  b.unit !== undefined && b.unit in MONTHS && Math.abs(a.value * MONTHS[a.unit] - b.value * MONTHS[b.unit as "months" | "years"]) < 1e-9;

/**
 * The situation dimensions a prognostic concept (`covariateConcepts`) restricts. A baseline already confined to values
 * of one of these dimensions already holds the factor's information: a per-unit RCB ratio applied to an RCB-II rate
 * counts RCB twice.
 */
export const CONCEPT_DIMENSIONS: Readonly<Record<string, readonly Dimension[]>> = {
  rcb: ["pathologicResponse"],
  pcr: ["pathologicResponse"],
  stage: ["clinicalStage"],
};

/**
 * How one component of a composition departs from its estimand: the component claim's population against the
 * estimand's (the claim's lines carry their own notes for the rest), any population of the cited result that differs
 * outright, and the result's own endpoint and clock, since the number composed is the result's.
 */
export function componentGaps(g: ArgumentGraph, estimand: Composition["estimand"], claimId: string, resultId: string): TransferGap[] {
  const claim = g.claims.get(claimId);
  const b = g.bindings.get(resultId);
  const r = clinical(g.results.get(resultId)?.result);
  const out: TransferGap[] = [];
  const seen = new Set<string>();
  const add = (gap: TransferGap) => { if (!seen.has(gap.key)) { seen.add(gap.key); out.push(gap); } };
  if (claim) for (const gap of situationGaps(estimand.situation, claim.situation, g.cancerParents)) {
    if (gap.kind !== "narrower") add({ premise: claimId, key: gap.dimension, detail: `${gap.kind}: estimand ${fmt(gap.claim)}, ${claimId} ${fmt(gap.result)}`, serious: gap.kind === "differs", population: gap });
  }
  if (b) for (const gap of situationGaps(estimand.situation, b.population, g.cancerParents)) {
    if (gap.kind === "differs") add({ premise: resultId, key: gap.dimension, detail: `differs: estimand ${fmt(gap.claim)}, ${resultId} measured ${fmt(gap.result)}`, serious: true, population: gap });
  }
  if (b && b.endpoint !== estimand.endpoint) add({ premise: resultId, key: "endpoint", detail: `estimand ${estimand.endpoint}, ${resultId} ${b.endpoint}`, serious: false });
  if (r?.timeOrigin !== estimand.timeOrigin) add({ premise: resultId, key: "timeOrigin", detail: `estimand from ${estimand.timeOrigin}, ${resultId} ${r?.timeOrigin && r.timeOrigin !== "not-stated" ? `from ${r.timeOrigin}` : "clock not stated"}`, serious: false });
  return out;
}

const pct = (s0: number, hr: number) => 100 * Math.pow(s0 / 100, hr);

/**
 * Compose an estimate (`CompositionSchema`) and check it. The baseline must be a landmark rate at the estimand's
 * landmark, of a named group, cited by its claim; each modifier a hazard ratio cited by its claim. Every departure of
 * each component from the estimand must be bridged by one of its `via` assumptions. Three double counts are refused:
 * two models one of which already adjusts for the other's factor (unless a `modifier-independence` assumption says
 * why not), a prognostic factor on a dimension the baseline's population is already confined to, and a treatment the
 * baseline group was already given.
 *
 * The result is a set of figures, never one probability: the central value under proportional hazards, the value under
 * each assumption's failure (no effect: that ratio becomes 1; a smaller effect: between the two; a source that does not
 * apply, or an unknown direction: no figure), and the value at each end of each ratio's interval. `failed` composes as
 * if those assumptions were false, which is what `whatIfFails` reports.
 */
export function composeEstimate(g: ArgumentGraph, source: ModelInput | Composition | CompositionInput, options: { failed?: AssumptionRef[] } = {}): ComposedEstimate {
  const raw = "composition" in source ? source.composition : (source as Composition);
  if (!raw) throw new Error("composeEstimate: the input has no composition");
  const c = parseComposition(raw);
  const errors: CompositionIssue[] = [];
  const err = (code: CompositionIssueCode, component: string, detail: string, key?: string) => errors.push({ code, component, detail, ...(key ? { key } : {}) });
  const cites = (claimId: string, resultId: string) => g.claims.get(claimId)?.evidence.some(l => l.result === resultId) ?? false;
  const assumptions: ComposedEstimate["assumptions"] = [];
  const failed = options.failed ?? [];

  const resolveVia = (component: string, via: AssumptionRef[]) => {
    const found: { ref: AssumptionRef; a: Assumption }[] = [];
    for (const ref of via) {
      const a = assumptionOf(g, ref);
      assumptions.push({ ref, ...(a ? { kind: a.kind, failsTo: a.failsTo } : {}), status: a ? assumptionStatus(g, ref) : "unknown", component });
      if (!a) err("unknown-assumption", component, `${refKey(ref)} does not exist`);
      else found.push({ ref, a });
    }
    return found;
  };
  const closure = (component: string, claimId: string, resultId: string, via: { a: Assumption }[]) => {
    const bridged = new Set(via.flatMap(v => v.a.bridges));
    for (const gap of componentGaps(g, c.estimand, claimId, resultId)) {
      if (!bridged.has(gap.key)) err("unbridged-gap", component, `${component} departs from the estimand on ${gap.key} (${gap.detail}) and none of its assumptions bridges it`, gap.key);
    }
  };

  // Baseline.
  const baseClaim = g.claims.get(c.baseline.claim);
  const baseResult = g.results.get(c.baseline.result)?.result as (PaperResult & { kind?: string; landmark?: { value: number; unit?: string } | string; groups?: { group?: string; percent?: number }[] }) | undefined;
  const baseVia = resolveVia("baseline", c.baseline.via);
  let s0: number | undefined;
  if (!baseClaim) err("missing-claim", "baseline", `claim ${c.baseline.claim} does not exist`);
  if (!baseResult) err("missing-result", "baseline", `result ${c.baseline.result} does not exist`);
  else {
    if (baseClaim && !cites(c.baseline.claim, c.baseline.result)) err("not-cited", "baseline", `${c.baseline.claim} does not cite ${c.baseline.result}`);
    if (baseResult.kind !== "landmark-rate") err("baseline-not-landmark", "baseline", `${c.baseline.result} is a ${baseResult.kind}, not a landmark rate`);
    else {
      const lm = typeof baseResult.landmark === "object" ? baseResult.landmark : undefined;
      if (!lm || !sameLandmark(c.estimand.landmark, lm)) err("landmark-mismatch", "baseline", `${c.baseline.result} is read at ${lm ? `${lm.value} ${lm.unit}` : "no stated time"}, the estimand at ${c.estimand.landmark.value} ${c.estimand.landmark.unit}`);
      const grp = baseResult.groups?.find(x => x.group === c.baseline.group);
      if (typeof grp?.percent !== "number") err("baseline-group-missing", "baseline", `${c.baseline.result} has no rate for the group "${c.baseline.group}"`);
      else s0 = grp.percent;
    }
    if (baseClaim) closure("baseline", c.baseline.claim, c.baseline.result, baseVia);
  }
  if (!g.bindings.has(c.baseline.result) && baseResult) err("missing-binding", "baseline", `${c.baseline.result} has no binding`);

  // Modifiers.
  const hazardRatios: ComposedEstimate["hazardRatios"] = [];
  const modVia = new Map<string, { ref: AssumptionRef; a: Assumption }[]>();
  for (const m of c.modifiers) {
    const via = resolveVia(m.result, m.via);
    modVia.set(m.result, via);
    const r = g.results.get(m.result)?.result as { kind?: string; measure?: string; estimate?: number; confidenceInterval?: { lower: number; upper: number } } | undefined;
    if (!g.claims.has(m.claim)) { err("missing-claim", m.result, `claim ${m.claim} does not exist`); continue; }
    if (!r) { err("missing-result", m.result, `result ${m.result} does not exist`); continue; }
    if (!cites(m.claim, m.result)) err("not-cited", m.result, `${m.claim} does not cite ${m.result}`);
    if (r.kind !== "relative-effect" || r.measure !== "hazard-ratio" || typeof r.estimate !== "number") { err("modifier-not-hazard-ratio", m.result, `${m.result} is not a hazard ratio`); continue; }
    if (!g.bindings.has(m.result)) err("missing-binding", m.result, `${m.result} has no binding`);
    hazardRatios.push({ claim: m.claim, result: m.result, role: m.role, estimate: r.estimate, ...(r.confidenceInterval ? { lower: r.confidenceInterval.lower, upper: r.confidenceInterval.upper } : {}) });
    closure(m.result, m.claim, m.result, via);
  }

  // Double counts.
  const independence = (component: string) => (component === "baseline" ? baseVia : modVia.get(component) ?? []).some(v => v.a.kind === "modifier-independence");
  const componentOf = (resultId: string) => (resultId === c.baseline.result ? "baseline" : resultId);
  const ids = [c.baseline.result, ...c.modifiers.map(m => m.result)].filter(id => g.results.has(id));
  for (const o of resultCovariateOverlaps(g, ids).filter(x => x.kind === "double-count")) {
    const [x, y] = o.claims.map(componentOf);
    if (independence(x) || independence(y)) continue;
    err("covariate-double-count", y, `${o.detail}; no modifier-independence assumption says the two may be multiplied`);
  }
  const baseBinding = g.bindings.get(c.baseline.result);
  const baseRestricts = (d: Dimension) => baseBinding !== undefined && situationBranches(baseBinding.population).some(b => (b as Record<string, unknown>)[d] !== undefined);
  for (const m of c.modifiers) {
    const r = g.results.get(m.result)?.result as Record<string, unknown> | undefined;
    if (!r) continue;
    if (m.role === "prognostic-factor") {
      const concepts = [r.perUnit, r.group].filter((x): x is string => typeof x === "string").flatMap(covariateConcepts).filter(x => !x.startsWith("other:"));
      const dims = [...new Set(concepts.flatMap(k => CONCEPT_DIMENSIONS[k] ?? []))].filter(baseRestricts);
      if (dims.length) err("stratum-double-count", m.result, `${m.result} is a ratio for ${[...new Set(concepts)].join(", ")}, and the baseline ${c.baseline.result} is already confined on ${dims.join(", ")}: the factor would be counted twice`, dims[0]);
    } else if (baseBinding && baseResult) {
      const b = g.bindings.get(m.result);
      const added = b ? interventionDrugs(b.intervention).filter(d => !interventionDrugs(b.comparator).includes(d)) : [];
      const groups = baseResult.groups ?? [];
      const index = groups.findIndex(x => x.group === c.baseline.group);
      const given = new Set(index === 0 ? interventionDrugs(baseBinding.intervention) : index > 0 ? interventionDrugs(baseBinding.comparator) : []);
      const label = c.baseline.group.toLowerCase();
      const already = added.filter(d => given.has(d) || new RegExp(`\\b${d.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(label));
      if (already.length) err("treatment-already-given", m.result, `the baseline group "${c.baseline.group}" already received ${already.join(", ")}, the treatment ${m.result} measures`);
    }
  }

  const valid = errors.length === 0;
  const allRefs = [...baseVia.map(v => ({ ...v, component: "baseline" })), ...c.modifiers.flatMap(m => (modVia.get(m.result) ?? []).map(v => ({ ...v, component: m.result })))];
  const contested = allRefs.filter(v => assumptionStatus(g, v.ref) === "contested").map(v => v.ref).filter((r, i, xs) => xs.findIndex(x => sameRef(x, r)) === i);
  const out: ComposedEstimate = { valid, errors, ...(s0 !== undefined ? { baseline: s0 } : {}), hazardRatios, scenarios: [], assumptions, contested };
  if (!valid || s0 === undefined) return out;

  const product = (hrs: Map<string, number>) => hazardRatios.reduce((p, h) => p * (hrs.get(h.result) ?? h.estimate), 1);
  const at = (overrides: [string, number][] = []) => pct(s0!, product(new Map(overrides)));
  /** What a failed assumption does to the figure: fix it, bound it, or leave it unknown. */
  const failure = (component: string, a: Assumption): { value?: number; range?: [number, number]; note: string } => {
    const central = at();
    if (component === "baseline") {
      return { note: `the baseline ${c.baseline.result} would not stand for the estimand's people; no figure follows from it` };
    }
    switch (a.failsTo) {
      case "no-effect": { const v = at([[component, 1]]); return { value: v, note: `${component} as no effect (hazard ratio 1)` }; }
      case "smaller-effect": { const v = at([[component, 1]]); return { range: [Math.min(v, central), Math.max(v, central)], note: `${component} smaller than measured: between no effect and the measured ratio` }; }
      case "source-does-not-apply": return { note: `${component} would not apply to the estimand's people; no figure follows from it` };
      case "unknown-direction": return { note: `${component} could be larger or smaller in the estimand's people; no figure follows from it` };
    }
  };
  // The central figure under the assumptions `failed` names.
  const failedHere = allRefs.filter(v => failed.some(f => sameRef(f, v.ref)));
  if (!failedHere.length) out.central = at();
  else {
    const overrides: [string, number][] = [];
    let unknown = false, bounded = false;
    for (const v of failedHere) {
      if (v.component === "baseline" || v.a.failsTo === "source-does-not-apply" || v.a.failsTo === "unknown-direction") unknown = true;
      else if (v.a.failsTo === "no-effect") overrides.push([v.component, 1]);
      else bounded = true;
    }
    if (!unknown) {
      if (bounded) {
        const lo = at(overrides), hi = at([...overrides, ...failedHere.filter(v => v.a.failsTo === "smaller-effect").map(v => [v.component, 1] as [string, number])]);
        out.centralRange = [Math.min(lo, hi), Math.max(lo, hi)];
      } else out.central = at(overrides);
    }
  }
  const seen = new Set<string>();
  for (const v of allRefs) {
    const k = `${v.component}|${refKey(v.ref)}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.scenarios.push({ kind: "fails-to", component: v.component, assumption: v.ref, failsTo: v.a.failsTo, ...failure(v.component, v.a) });
  }
  for (const h of hazardRatios) {
    if (h.lower !== undefined) out.scenarios.push({ kind: "ci-lower", component: h.result, value: at([[h.result, h.lower]]), note: `${h.result} at the lower end of its interval (${h.lower})` });
    if (h.upper !== undefined) out.scenarios.push({ kind: "ci-upper", component: h.result, value: at([[h.result, h.upper]]), note: `${h.result} at the upper end of its interval (${h.upper})` });
  }
  const figures = [...(out.central !== undefined ? [out.central] : []), ...(out.centralRange ?? []), ...out.scenarios.flatMap(s => [...(s.value !== undefined ? [s.value] : []), ...(s.range ?? [])])];
  if (figures.length) out.range = { min: Math.min(...figures), max: Math.max(...figures) };
  return out;
}

/**
 * How a composed input stands (`ArgumentGraph.inputStanding` for an input with a composition). composition-invalid:
 * `composeEstimate` refuses it. contested: one of its assumptions is contested, or a stated defeater is open on a claim
 * it reads. conditional: it composes and nothing is open; it holds if its named assumptions hold, which is all a
 * composed figure can claim. unsourced-value: a value is neither the central figure nor a scenario's, and no derivation
 * says how it was reached.
 */
export function compositionStanding(g: ArgumentGraph, input: ModelInput) {
  const est = composeEstimate(g, input);
  const assumptions = est.assumptions.map(a => ({ ref: a.ref, status: a.status }));
  const warnings: string[] = [];
  if (!est.valid) return { verdict: "composition-invalid" as const, unsourcedValues: [] as number[], open: est.errors.map(e => e.detail), warnings, assumptions };
  const open: string[] = [];
  for (const ref of est.contested) open.push(`${ref.claim}: assumption ${ref.assumption} contested (${defeatersOnAssumption(g, ref).filter(d => d.status === "open").map(d => `defeater ${d.id}`).join(", ")})`);
  const c = parseComposition(input.composition!);
  const inVia = compositionRefs(c);
  const chain = [...new Set(compositionClaims(c).flatMap(id => [id, ...g.premisesOf(id)]))];
  for (const id of chain) {
    for (const d of g.defeatersOn(id)) {
      if (d.status !== "open") continue;
      if ("assumption" in d.target && inVia.some(r => sameRef(r, d.target as AssumptionRef))) continue;
      const line = `${id}: defeater ${d.id}`;
      if (!open.includes(line)) open.push(line);
    }
  }
  const figures = [est.central, ...est.scenarios.map(s => s.value)].filter((x): x is number => x !== undefined);
  const forms = new Set(figures.flatMap(f => [f.toFixed(0), f.toFixed(1), f.toFixed(2)]));
  const unsourcedValues = input.values.filter(v => ![String(v), v.toFixed(1), v.toFixed(2)].some(f => forms.has(f)));
  const verdict = unsourcedValues.length && !input.derivation ? "unsourced-value" as const : open.length ? "contested" as const : "conditional" as const;
  return { verdict, unsourcedValues, open, warnings, assumptions };
}

/** Every typed assumption in the graph, with its status. */
export function allAssumptions(g: ArgumentGraph): HeldAssumption[] {
  return [...g.claims.values()].flatMap(c => (c.assumptions ?? []).map(a => {
    const ref = { claim: c.id, assumption: a.id };
    return { ref, assumption: a, status: assumptionStatus(g, ref), depth: 0 };
  }));
}

/** Translation claims, and claims held by an assumption, that still state it as an untyped sentence. */
export function legacyTranslationClaims(g: ArgumentGraph): string[] {
  return [...g.claims.values()].filter(c => (c.kind === "translation" || c.assumption !== undefined) && !c.assumptions?.length).map(c => c.id).sort();
}
