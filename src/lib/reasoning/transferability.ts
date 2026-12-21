import type { PaperResult } from "@/lib/paper-result";
import type { ArgumentData, ArgumentGraph, Assumption, AssumptionRef, Claim, Composition, CompositionInput, Defeater, ModelInput } from "./argument";
import { armsOf, compositionParts, CompositionSchema, ENDPOINT_FAMILY, OPERATOR_OBLIGATIONS, type CompositionIssueCode } from "./argument-schema";
import type { DecisionModel } from "./decision";
import { drugClassesOf, interventionDrugs, interventionKey, payloadClassOf, type InterventionItem } from "./intervention";
import { logStandardError, Z95 } from "./interval-math";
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
 *                         its value under each assumption's failure and each ratio's interval, and a typed
 *                         `evaluation`: estimated, scenarios only, unknown, or refused with the reasons
 *
 * The grading of a typed claim is in reasoner.ts (`premiseRoute`). docs/TRANSFERABILITY-ASSUMPTIONS.md is the
 * reference.
 */

/** Dimensions of difference that are not situation dimensions. */
export const NON_SITUATION_BRIDGES = ["endpoint", "timeOrigin", "intervention", "comparator", "regimen"] as const;

/** What an operator itself assumes (`OPERATOR_OBLIGATIONS`): a bridge key that names no difference between claims. */
const OBLIGATION_KEYS: ReadonlySet<string> = new Set(OPERATOR_OBLIGATIONS);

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
  let named: Set<string> | undefined;
  /** Every assumption some composed input names, found once and only when an obligation is met. */
  const obligated = () => (named ??= new Set(g.inputs.flatMap(i => (i.composition ? compositionParts(i.composition).flatMap(p => p.via.map(refKey)) : []))));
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
    // Staleness: each bridge names a live difference, of the premise claims or of their supporting results. An operator
    // obligation is no difference between claims: it is live exactly when a composition names the assumption.
    for (const a of typed) {
      for (const b of a.bridges) {
        if (OBLIGATION_KEYS.has(b)) {
          if (!obligated().has(refKey({ claim: c.id, assumption: a.id }))) out.push({ code: "stale-bridge", claim: c.id, assumption: a.id, key: b, detail: `${a.id} names the operator obligation ${b}, and no composition names ${a.id}` });
          continue;
        }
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
  const parts = compositionParts(c);
  return [...new Set([...parts.map(p => p.claim), ...parts.flatMap(p => p.via.map(r => r.claim))])];
}
const compositionRefs = (c: Composition): AssumptionRef[] => {
  const all = compositionParts(c).flatMap(p => p.via);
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
  /**
   * `composed`: a composed input's figure before and after. `after` when the failure fixes one, `range` when it bounds
   * one, `scenarios` when it leaves named cases and no bound (two effects that may not multiply).
   */
  inputs: { input: string; before: string; after: string; composed?: { before?: number; after?: number; range?: [number, number]; scenarios?: { value?: number; range?: [number, number]; note: string }[] }; changed: boolean }[];
  ranking: { before: string[]; after: string[] };
};

const optionState = (o: OptionComparison): OptionState => ({ verdict: o.verdict, strongestFor: o.strongestFor, strongestComparative: o.strongestComparative, openDefeaters: o.openDefeaters, dominatedBy: o.dominatedBy });
const sameState = (a: OptionState, b: OptionState) => JSON.stringify(a) === JSON.stringify(b);

/**
 * A decision model compared for one patient as the graph stands and as it would stand if one typed assumption were
 * false (`withoutAssumption`): every claim, option and input it bears on, before and after. A composed input takes the
 * value the assumption's `failsTo` gives it, read once across every operand that names the assumption. An assumption
 * that two effects multiply leaves named scenarios when it fails: each effect alone, and both.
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
      const ev = now.evaluation;
      const scenarios = ev.status === "scenarios-only" && !now.centralRange ? ev.scenarios.map(x => ({ ...(x.value !== undefined ? { value: x.value } : {}), ...(x.range ? { range: x.range } : {}), note: x.note })) : undefined;
      return { input: id, before, after: verdict, composed: { before: was.central, after: now.central, ...(now.centralRange ? { range: now.centralRange } : {}), ...(scenarios ? { scenarios } : {}) }, changed: verdict !== before || was.central !== now.central };
    }
    const now = after.inputStanding(i).verdict;
    return { input: id, before, after: now, changed: before !== now };
  });
  return { assumption: ref, failsTo: a.failsTo, claims, options, inputs, ranking: { before: cmpBefore.ranking, after: cmpAfter.ranking } };
}

// ---------------------------------------------------------------------------------------------------------------------
// COMPOSITION
// ---------------------------------------------------------------------------------------------------------------------

/**
 * refuse: no figure is given. cap: a figure is given over a gap the composition has not answered. note: something a
 * reader of the figure should be told, which changes nothing.
 */
export type CompositionIssueSeverity = "refuse" | "cap" | "note";
export type CompositionIssue = {
  code: CompositionIssueCode;
  severity: CompositionIssueSeverity;
  component: string;
  key?: string;
  detail: string;
  /** What the engine read, and what the rule needed, where one value says it. */
  observed?: string;
  expected?: string;
};

/**
 * Findings come back in one fixed order whatever order the checks ran in: structure (does everything named exist and
 * is it the right kind of thing), identity (does each assumption belong to the operand it is on), estimand, independence,
 * hazard shape, interval.
 */
const ISSUE_ORDER: Record<CompositionIssueCode, number> = {
  "missing-claim": 0, "missing-result": 0, "missing-binding": 0, "not-cited": 0, "unknown-assumption": 0, "baseline-not-landmark": 0,
  "baseline-group-missing": 0, "modifier-not-hazard-ratio": 0,
  "assumption-source-mismatch": 1, "assumption-scale-mismatch": 1,
  "landmark-mismatch": 2, "surrogate-to-survival": 2, "unbridged-gap": 2,
  "covariate-double-count": 3, "stratum-double-count": 3, "treatment-already-given": 3, "interaction-unidentified": 3, "mechanism-overlap": 3,
  "shared-participants": 3,
  "non-proportional-hazards": 4, "time-specific-ratio": 4, "hazard-shape-unstated": 4,
  "ci-level-missing": 5, "ci-log-asymmetry": 5, "invalid-log-estimate": 5,
};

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

/**
 * One case of an evaluation. Unlike `CompositionScenario`, an assumption is read once across every operand that names
 * it, and an interval says whose it is: one ratio's own, the ratios' together, or the baseline's.
 */
export type EvaluationScenario = {
  kind: "assumption-fails" | "independence-fails" | "ratio-interval" | "joint-ratio-interval" | "baseline-interval";
  /** Which end of an interval. */
  end?: "lower" | "upper";
  /** The components the scenario changes. */
  components: string[];
  assumption?: AssumptionRef;
  failsTo?: Assumption["failsTo"];
  /** The level of the interval the scenario reads, percent; absent when its publication states none. */
  levelPercent?: number;
  value?: number;
  range?: [number, number];
  note: string;
};

/** The ratios' product with the sampling interval of all of them together, on the log scale. */
export type JointRatio = { product: number; logSE: number; levelPercent: 95; lower: number; upper: number; components: string[] };

/**
 * WHAT A COMPOSITION COMES TO, as one of four typed outcomes. estimated: a figure, with every case that moves it.
 * scenarios-only: named cases and no single figure (an assumption has failed in a way that fixes none). unknown: a
 * failed assumption leaves nothing to compute from. refused: a rule is broken, and the findings say which.
 *
 * `caps` and `notes` are findings that did not stop the figure. A sampling interval here says how far chance could move
 * the figure if every assumption holds; it says nothing about whether they hold.
 */
export type CompositionEvaluation =
  | {
    status: "estimated";
    estimate: { kind: "landmark-probability"; percent: number };
    /** Given for two or more ratios whose standard errors can each be rebuilt and that share no participants. */
    ratio?: JointRatio;
    scenarios: EvaluationScenario[];
    /** The least and greatest figure across the estimate and every scenario. */
    range: { min: number; max: number };
    caps: CompositionIssue[];
    notes: CompositionIssue[];
  }
  | { status: "scenarios-only"; scenarios: EvaluationScenario[]; caps: CompositionIssue[]; notes: CompositionIssue[] }
  | { status: "unknown"; reason: string; caps: CompositionIssue[]; notes: CompositionIssue[] }
  | { status: "refused"; issues: CompositionIssue[]; caps: CompositionIssue[]; notes: CompositionIssue[] };

export type ComposedEstimate = {
  valid: boolean;
  /** The findings that refuse the composition, in the fixed order. Empty when it composes. */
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
  /** The typed outcome, with the cases the fields above do not hold: joint and baseline intervals, and findings that did not refuse. */
  evaluation: CompositionEvaluation;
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

/** Kinds that meet an operator's own obligation and carry no figure across a difference between people. */
const OBLIGATION_KINDS: ReadonlySet<Assumption["kind"]> = new Set(["modifier-independence", "hazard-shape"]);

/**
 * Compose an estimate (`CompositionSchema`) and check it. The baseline must be a landmark rate at the estimand's
 * landmark, of a named group, cited by its claim; each modifier a hazard ratio cited by its claim. Every departure of
 * each component from the estimand must be bridged by one of its `via` assumptions, and an assumption bridges only for
 * an operand it carries from, on the scale that operand is on (`assumption-source-mismatch`, `assumption-scale-mismatch`).
 *
 * Refused outright, whatever is assumed: a ratio its publication reports as non-proportional or prints for one time or
 * period (`non-proportional-hazards`, `time-specific-ratio`), since one exponent cannot stand for an effect that
 * changed; a survival estimand built from a recurrence or progression figure (`surrogate-to-survival`); two treatments'
 * ratios multiplied with no assumption that they may be (`interaction-unidentified`); and two ratios for one drug or one
 * class (`mechanism-overlap`). Three double counts are refused as before: two models one of which already adjusts for
 * the other's factor (unless a `modifier-independence` assumption says why not), a prognostic factor on a dimension the
 * baseline's population is already confined to, and a treatment the baseline group was already given.
 *
 * The result is a set of figures, never one probability: the central value under proportional hazards, the value under
 * each assumption's failure (no effect: that ratio becomes 1; a smaller effect: between the two; a source that does not
 * apply, or an unknown direction: no figure), and the value at each end of each ratio's interval. `failed` composes as
 * if those assumptions were false, which is what `whatIfFails` reports; each is read once across every operand naming
 * it. When the failed assumption is that two effects multiply, no bound follows (the effects could also work against
 * each other), so the outcome is named scenarios: each effect alone, and both.
 *
 * `evaluation` is the typed outcome. It adds what the older fields leave out: the ratios' joint interval on the log
 * scale, the baseline's own interval where its publication prints one, and findings that did not refuse.
 */
export function composeEstimate(g: ArgumentGraph, source: ModelInput | Composition | CompositionInput, options: { failed?: AssumptionRef[] } = {}): ComposedEstimate {
  const raw = "composition" in source ? source.composition : (source as Composition);
  if (!raw) throw new Error("composeEstimate: the input has no composition");
  const c = parseComposition(raw);
  const issues: CompositionIssue[] = [];
  const add = (severity: CompositionIssueSeverity, code: CompositionIssueCode, component: string, detail: string, more: { key?: string; observed?: string; expected?: string } = {}) =>
    issues.push({ code, severity, component, detail, ...(more.key ? { key: more.key } : {}), ...(more.observed !== undefined ? { observed: more.observed } : {}), ...(more.expected !== undefined ? { expected: more.expected } : {}) });
  const err = (code: CompositionIssueCode, component: string, detail: string, key?: string) => add("refuse", code, component, detail, key ? { key } : {});
  const cites = (claimId: string, resultId: string) => g.claims.get(claimId)?.evidence.some(l => l.result === resultId) ?? false;
  const assumptions: ComposedEstimate["assumptions"] = [];
  const failed = options.failed ?? [];

  /**
   * The assumptions an operand may use. One that does not carry from the operand's claim (nor is held by it) bridges
   * nothing for this operand, and one on the wrong scale cannot carry its number: a rate needs `absolute-risk`, a ratio
   * `relative-effect`. Either is refused and left out of what follows.
   */
  const resolveVia = (component: string, claimId: string, scale: "absolute-risk" | "relative-effect", via: AssumptionRef[]) => {
    const found: { ref: AssumptionRef; a: Assumption }[] = [];
    for (const ref of via) {
      const a = assumptionOf(g, ref);
      assumptions.push({ ref, ...(a ? { kind: a.kind, failsTo: a.failsTo } : {}), status: a ? assumptionStatus(g, ref) : "unknown", component });
      if (!a) { err("unknown-assumption", component, `${refKey(ref)} does not exist`); continue; }
      const elsewhere = !a.from.includes(claimId) && ref.claim !== claimId;
      const offScale = !OBLIGATION_KINDS.has(a.kind) && a.carries !== scale;
      if (elsewhere) add("refuse", "assumption-source-mismatch", component, `${refKey(ref)} carries from ${a.from.join(", ")}, not from ${claimId}: it bridges nothing for ${component}`, { observed: a.from.join(", "), expected: claimId });
      if (offScale) add("refuse", "assumption-scale-mismatch", component, `${refKey(ref)} carries ${a.carries}, and ${component} is ${scale === "absolute-risk" ? "a rate, which only an absolute-risk assumption carries" : "a ratio, which only a relative-effect assumption carries"}`, { observed: a.carries, expected: scale });
      if (!elsewhere && !offScale) found.push({ ref, a });
    }
    return found;
  };
  const closure = (component: string, claimId: string, resultId: string, via: { a: Assumption }[]) => {
    const bridged = new Set(via.flatMap(v => v.a.bridges));
    for (const gap of componentGaps(g, c.estimand, claimId, resultId)) {
      if (!bridged.has(gap.key)) err("unbridged-gap", component, `${component} departs from the estimand on ${gap.key} (${gap.detail}) and none of its assumptions bridges it`, gap.key);
    }
  };
  /** A survival estimand cannot be reached from a figure that counts recurrence or progression, by any assumption. */
  const survivalEstimand = ENDPOINT_FAMILY[c.estimand.endpoint] === "death";
  const surrogate = (component: string, resultId: string) => {
    const b = g.bindings.get(resultId);
    if (survivalEstimand && b && ENDPOINT_FAMILY[b.endpoint] === "event") {
      add("refuse", "surrogate-to-survival", component, `the estimand is ${c.estimand.endpoint} and ${resultId} measures ${b.endpoint}: a figure for recurrence or progression is not one for survival, and no assumption here may carry it there`, { key: "endpoint", observed: b.endpoint, expected: c.estimand.endpoint });
    }
  };

  // Baseline.
  type Interval = { levelPercent?: number; lower: number; upper: number };
  const baseClaim = g.claims.get(c.baseline.claim);
  const baseResult = g.results.get(c.baseline.result)?.result as (PaperResult & { kind?: string; landmark?: { value: number; unit?: string } | string; groups?: { group?: string; percent?: number; confidenceInterval?: Interval }[] }) | undefined;
  const baseVia = resolveVia("baseline", c.baseline.claim, "absolute-risk", c.baseline.via);
  let s0: number | undefined;
  let s0Interval: Interval | undefined;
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
      else {
        s0 = grp.percent;
        // Bounds printed as proportions beside the percentage ("56.6% (95% CI, 0.45 to 0.70)") are stored as printed.
        // The arithmetic below is in percent, so they are moved to that scale here and nowhere else.
        const ci = grp.confidenceInterval;
        const percentOf = (bound: number) => Number((bound * 100).toPrecision(12));
        s0Interval = ci && "scale" in ci && ci.scale === "proportion" ? { ...ci, lower: percentOf(ci.lower), upper: percentOf(ci.upper) } : ci;
      }
    }
    if (baseClaim) closure("baseline", c.baseline.claim, c.baseline.result, baseVia);
    surrogate("baseline", c.baseline.result);
  }
  if (!g.bindings.has(c.baseline.result) && baseResult) err("missing-binding", "baseline", `${c.baseline.result} has no binding`);

  // Modifiers.
  const hazardRatios: ComposedEstimate["hazardRatios"] = [];
  const modVia = new Map<string, { ref: AssumptionRef; a: Assumption }[]>();
  /** Each ratio's standard error on the log scale, where its interval allows one. */
  const logSE = new Map<string, number>();
  const levels = new Map<string, number>();
  for (const m of c.modifiers) {
    const via = resolveVia(m.result, m.claim, "relative-effect", m.via);
    modVia.set(m.result, via);
    const r = g.results.get(m.result)?.result as { kind?: string; measure?: string; estimate?: number; confidenceInterval?: Interval; hazards?: string; effectTime?: unknown } | undefined;
    if (!g.claims.has(m.claim)) { err("missing-claim", m.result, `claim ${m.claim} does not exist`); continue; }
    if (!r) { err("missing-result", m.result, `result ${m.result} does not exist`); continue; }
    if (!cites(m.claim, m.result)) err("not-cited", m.result, `${m.claim} does not cite ${m.result}`);
    if (r.kind !== "relative-effect" || r.measure !== "hazard-ratio" || typeof r.estimate !== "number") { err("modifier-not-hazard-ratio", m.result, `${m.result} is not a hazard ratio`); continue; }
    if (!g.bindings.has(m.result)) err("missing-binding", m.result, `${m.result} has no binding`);
    hazardRatios.push({ claim: m.claim, result: m.result, role: m.role, estimate: r.estimate, ...(r.confidenceInterval ? { lower: r.confidenceInterval.lower, upper: r.confidenceInterval.upper } : {}) });
    closure(m.result, m.claim, m.result, via);
    surrogate(m.result, m.result);
    // Hazard shape. One ratio as an exponent assumes the hazards kept one proportion across follow-up.
    if (r.hazards === "non-proportional") {
      add("refuse", "non-proportional-hazards", m.result, `${m.result} is a hazard ratio its publication reports as non-proportional: it averages an effect that changed over follow-up and cannot be used as one exponent, whatever else the claim cites`, { key: "hazardShape", observed: "non-proportional", expected: "proportional" });
    } else if (r.hazards !== "proportional" && !via.some(v => v.a.kind === "hazard-shape")) {
      add("cap", "hazard-shape-unstated", m.result, `${m.result} does not say its hazards were proportional, and no hazard-shape assumption says the ratio may be used across follow-up`, { key: "hazardShape", ...(r.hazards ? { observed: r.hazards } : {}) });
    }
    if (r.effectTime !== undefined) {
      add("refuse", "time-specific-ratio", m.result, `${m.result} is printed for one time or one period of follow-up (${JSON.stringify(r.effectTime)}), not for the follow-up the landmark spans`, { key: "hazardShape" });
    }
    // Interval. The standard error is rebuilt at the level the publication states, never an assumed 95%.
    if (!r.confidenceInterval) add("note", "ci-level-missing", m.result, `${m.result} prints no two-sided confidence interval, so its sampling error is not in any scenario`);
    else {
      if (r.confidenceInterval.levelPercent !== undefined) levels.set(m.result, r.confidenceInterval.levelPercent);
      const se = logStandardError({ estimate: r.estimate, ...r.confidenceInterval });
      if (se.ok) logSE.set(m.result, se.widened);
      else add("note", se.issue, m.result, `${m.result}: ${se.detail}; no standard error is rebuilt from it`);
    }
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
      const modifier = b && armsOf(b);
      const control = modifier ? interventionDrugs(modifier.comparator) : [];
      const added = modifier ? interventionDrugs(modifier.intervention).filter(d => !control.includes(d)) : [];
      const groups = baseResult.groups ?? [];
      const index = groups.findIndex(x => x.group === c.baseline.group);
      const baseline = armsOf(baseBinding);
      const arm = index === 0 ? baseline.intervention : index > 0 ? baseline.comparator : baseBinding.background ?? [];
      const given = new Set(interventionDrugs(arm));
      const label = c.baseline.group.toLowerCase();
      const already = added.filter(d => given.has(d) || new RegExp(`\\b${d.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(label));
      if (already.length) err("treatment-already-given", m.result, `the baseline group "${c.baseline.group}" already received ${already.join(", ")}, the treatment ${m.result} measures`);
    }
  }
  // Two treatments. Their ratios multiply only if an assumption on each says they may, and never for one drug or class.
  const treatments = c.modifiers.filter(m => m.role === "treatment-effect" && hazardRatios.some(h => h.result === m.result));
  if (treatments.length > 1) {
    for (const m of treatments) {
      if (!independence(m.result)) add("refuse", "interaction-unidentified", m.result, `${m.result} is multiplied with another treatment's ratio and names no modifier-independence assumption: no result here measures the two treatments together`, { key: "independence" });
    }
    const addedItems = (resultId: string): InterventionItem[] => {
      const b = g.bindings.get(resultId);
      if (!b) return [];
      const { intervention, comparator } = armsOf(b);
      const control = new Set(comparator.map(interventionKey));
      return intervention.filter(x => !control.has(interventionKey(x)));
    };
    const classes = (xs: InterventionItem[]) => new Set(xs.flatMap(x => [payloadClassOf(x), ...interventionDrugs([x]).flatMap(drugClassesOf)]).filter((k): k is string => Boolean(k)));
    for (let i = 0; i < treatments.length; i++) for (let j = i + 1; j < treatments.length; j++) {
      const x = addedItems(treatments[i].result), y = addedItems(treatments[j].result);
      const same = interventionDrugs(x).filter(d => interventionDrugs(y).includes(d));
      const shared = [...classes(x)].filter(k => classes(y).has(k));
      if (!same.length && !shared.length) continue;
      add("refuse", "mechanism-overlap", treatments[j].result, `${treatments[i].result} and ${treatments[j].result} both measure ${same.length ? same.join(", ") : `a drug of the class ${shared.join(", ")}`}: their ratios are not two separate effects, and no assumption makes them so`, { key: "intervention", observed: same.length ? same.join(", ") : shared.join(", ") });
    }
  }
  // People counted in two operands. Legitimate for a figure; not two independent samples for an interval.
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    if (!g.sameProvenance(ids[i], ids[j])) continue;
    add("note", "shared-participants", componentOf(ids[j]), `${ids[i]} and ${ids[j]} come from the same people or the same report: their sampling errors are not independent`);
  }

  issues.sort((a, b) => ISSUE_ORDER[a.code] - ISSUE_ORDER[b.code]);
  const errors = issues.filter(i => i.severity === "refuse");
  const caps = issues.filter(i => i.severity === "cap"), notes = issues.filter(i => i.severity === "note");
  const valid = errors.length === 0;
  const allRefs = [...baseVia.map(v => ({ ...v, component: "baseline" })), ...c.modifiers.flatMap(m => (modVia.get(m.result) ?? []).map(v => ({ ...v, component: m.result })))];
  const contested = allRefs.filter(v => assumptionStatus(g, v.ref) === "contested").map(v => v.ref).filter((r, i, xs) => xs.findIndex(x => sameRef(x, r)) === i);
  const out: ComposedEstimate = { valid, errors, ...(s0 !== undefined ? { baseline: s0 } : {}), hazardRatios, scenarios: [], assumptions, contested, evaluation: { status: "refused", issues: errors, caps, notes } };
  if (!valid || s0 === undefined) return out;

  const product = (hrs: Map<string, number>) => hazardRatios.reduce((p, h) => p * (hrs.get(h.result) ?? h.estimate), 1);
  const at = (overrides: [string, number][] = [], base: number = s0!) => pct(base, product(new Map(overrides)));
  const off = (components: readonly string[]) => components.map(x => [x, 1] as [string, number]);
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

  // Each assumption once, with every operand that names it.
  type Held = { ref: AssumptionRef; a: Assumption; components: string[] };
  const held: Held[] = [];
  for (const v of allRefs) {
    const h = held.find(x => sameRef(x.ref, v.ref));
    if (!h) held.push({ ref: v.ref, a: v.a, components: [v.component] });
    else if (!h.components.includes(v.component)) h.components.push(v.component);
  }
  type Effect = { kind: "unknown"; note: string } | { kind: "null" | "smaller" | "independence"; components: string[] };
  const effectOf = (h: Held): Effect => {
    const ratios = h.components.filter(x => x !== "baseline");
    if (h.a.kind === "modifier-independence") {
      return ratios.length ? { kind: "independence", components: ratios } : { kind: "unknown", note: `the baseline and a ratio could not be multiplied; no figure follows from it` };
    }
    if (h.components.includes("baseline")) return { kind: "unknown", note: `the baseline ${c.baseline.result} would not stand for the estimand's people; no figure follows from it` };
    switch (h.a.failsTo) {
      case "no-effect": return { kind: "null", components: ratios };
      case "smaller-effect": return { kind: "smaller", components: ratios };
      case "source-does-not-apply": return { kind: "unknown", note: `${ratios.join(" and ")} would not apply to the estimand's people; no figure follows from it` };
      case "unknown-direction": return { kind: "unknown", note: `${ratios.join(" and ")} could be larger or smaller in the estimand's people; no figure follows from it` };
    }
  };
  /**
   * The named cases when "these effects multiply" is false: each effect alone, and all of them in full. Never a bound:
   * the effects could also work against each other, so the product is neither a ceiling nor a floor.
   */
  const independenceCases = (members: readonly string[], overrides: [string, number][], smaller: readonly string[]): EvaluationScenario[] => {
    const figure = (o: [string, number][]) => {
      const v = at([...overrides, ...o]);
      if (!smaller.length) return { value: v };
      const w = at([...overrides, ...o, ...off(smaller)]);
      return { range: [Math.min(v, w), Math.max(v, w)] as [number, number] };
    };
    const alone = members.length > 1
      ? members.map(m => ({ kind: "independence-fails" as const, components: [m], ...figure(off(members.filter(x => x !== m))), note: `${m} alone: ${members.filter(x => x !== m).join(" and ")} adding nothing to it` }))
      : members.map(m => ({ kind: "independence-fails" as const, components: [m], ...figure(off([m])), note: `without ${m}: it adds nothing to what the other operands already count` }));
    return [...alone, { kind: "independence-fails" as const, components: [...members], ...figure([]), note: `${members.join(" and ")} in full, as if the effects did multiply` }];
  };

  // The central figure under the assumptions `failed` names.
  const failedHeld = held.filter(h => failed.some(f => sameRef(f, h.ref)));
  const effects = failedHeld.map(h => ({ h, e: effectOf(h) }));
  const unknown = effects.flatMap(x => (x.e.kind === "unknown" ? [x.e.note] : []));
  const componentsOf = (kind: "null" | "smaller" | "independence") => [...new Set(effects.flatMap(x => (x.e.kind === kind ? x.e.components : [])))];
  const overrides = off(componentsOf("null"));
  const smaller = componentsOf("smaller"), apart = componentsOf("independence");
  let failedCases: EvaluationScenario[] | undefined;
  if (!failedHeld.length) out.central = at();
  else if (unknown.length) { /* no figure */ }
  else if (apart.length) {
    const ref = effects.find(x => x.e.kind === "independence")!.h;
    failedCases = independenceCases(apart, overrides, smaller).map(s => ({ ...s, assumption: ref.ref, failsTo: ref.a.failsTo }));
  } else if (smaller.length) {
    const lo = at(overrides), hi = at([...overrides, ...off(smaller)]);
    out.centralRange = [Math.min(lo, hi), Math.max(lo, hi)];
    failedCases = [{ kind: "assumption-fails", components: smaller, range: out.centralRange, note: `${smaller.join(" and ")} smaller than measured: between no effect and the measured ratio` }];
  } else out.central = at(overrides);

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

  // The typed outcome.
  if (unknown.length) out.evaluation = { status: "unknown", reason: unknown.join("; "), caps, notes };
  else if (failedCases) out.evaluation = { status: "scenarios-only", scenarios: failedCases, caps, notes };
  else {
    const central = out.central!;
    const scenarios: EvaluationScenario[] = [];
    for (const h of failedHeld.length ? [] : held) {
      const e = effectOf(h);
      const base = { assumption: h.ref, failsTo: h.a.failsTo };
      if (e.kind === "unknown") scenarios.push({ kind: "assumption-fails", components: h.components, ...base, note: e.note });
      else if (e.kind === "null") scenarios.push({ kind: "assumption-fails", components: e.components, ...base, value: at(off(e.components)), note: `${e.components.join(" and ")} as no effect (hazard ratio 1)` });
      else if (e.kind === "smaller") {
        const v = at(off(e.components));
        scenarios.push({ kind: "assumption-fails", components: e.components, ...base, range: [Math.min(v, central), Math.max(v, central)], note: `${e.components.join(" and ")} smaller than measured: between no effect and the measured ratio` });
      } else scenarios.push(...independenceCases(e.components, [], []).slice(0, -1).map(s => ({ ...s, ...base })));
    }
    let ratio: JointRatio | undefined;
    if (!failedHeld.length) {
      for (const h of hazardRatios) {
        const level = levels.get(h.result);
        const of = level !== undefined ? `its own ${level}% interval` : "its own interval, whose level its publication does not state";
        if (h.lower !== undefined) scenarios.push({ kind: "ratio-interval", end: "lower", components: [h.result], ...(level !== undefined ? { levelPercent: level } : {}), value: at([[h.result, h.lower]]), note: `${h.result} at the lower end of ${of} (${h.lower}): the sampling error of this one ratio, every other operand as measured` });
        if (h.upper !== undefined) scenarios.push({ kind: "ratio-interval", end: "upper", components: [h.result], ...(level !== undefined ? { levelPercent: level } : {}), value: at([[h.result, h.upper]]), note: `${h.result} at the upper end of ${of} (${h.upper}): the sampling error of this one ratio, every other operand as measured` });
      }
      // Two or more ratios move together: one interval for their product, each standard error at its own stated level.
      const together = hazardRatios.some((h, i) => hazardRatios.some((o, j) => j > i && g.sameProvenance(h.result, o.result)));
      if (hazardRatios.length > 1 && !together && hazardRatios.every(h => logSE.has(h.result))) {
        const se = Math.sqrt(hazardRatios.reduce((sum, h) => sum + Math.pow(logSE.get(h.result)!, 2), 0));
        const all = hazardRatios.reduce((p, h) => p * h.estimate, 1);
        ratio = { product: all, logSE: se, levelPercent: 95, lower: all * Math.exp(-Z95 * se), upper: all * Math.exp(Z95 * se), components: hazardRatios.map(h => h.result) };
        const names = `the ${hazardRatios.length} ratios together`;
        scenarios.push({ kind: "joint-ratio-interval", end: "lower", components: ratio.components, levelPercent: 95, value: pct(s0, ratio.lower), note: `${names} at the lower end of their joint 95% interval on the log scale (product ${ratio.lower.toFixed(3)}); the baseline's own sampling error is not in it` });
        scenarios.push({ kind: "joint-ratio-interval", end: "upper", components: ratio.components, levelPercent: 95, value: pct(s0, ratio.upper), note: `${names} at the upper end of their joint 95% interval on the log scale (product ${ratio.upper.toFixed(3)}); the baseline's own sampling error is not in it` });
      }
      if (s0Interval) {
        const level = s0Interval.levelPercent;
        const of = level !== undefined ? `its own ${level}% interval` : "its own interval, whose level its publication does not state";
        for (const end of ["lower", "upper"] as const) {
          scenarios.push({ kind: "baseline-interval", end, components: ["baseline"], ...(level !== undefined ? { levelPercent: level } : {}), value: at([], s0Interval[end]), note: `the baseline ${c.baseline.result} at the ${end} end of ${of} (${s0Interval[end]}%), every ratio as measured` });
        }
      }
    }
    const all = [central, ...scenarios.flatMap(s => [...(s.value !== undefined ? [s.value] : []), ...(s.range ?? [])])];
    out.evaluation = { status: "estimated", estimate: { kind: "landmark-probability", percent: central }, ...(ratio ? { ratio } : {}), scenarios, range: { min: Math.min(...all), max: Math.max(...all) }, caps, notes };
  }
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
