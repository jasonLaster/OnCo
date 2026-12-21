import type { RegulatoryRecord } from "@/data/reasoning/regulatory";
import { armsOf, interventionKey, type ArgumentGraph, type Claim, type Defeater } from "./argument";
import type { GradeTier } from "./reasoner";
import { optionSituations, type DecisionModel, type DecisionOption } from "./decision";
import { DIMENSIONS, DIMENSION_NAMES, cancerRelation, dimensionRelation, situationGaps, type DimensionGap, type Situation } from "./situation";
import { auditTrialProseAlignment, conflictingHeadFigures, type OutcomeCorpus, type ProseAlignment } from "./trial-outcomes";

/** Review candidates, never an automatic change to evidence, grade or eligibility. */
export const CATEGORIES = [
  "claim-vs-claim", "regulatory-scope-gap", "dual-side-claim", "prose-vs-graph", "single-arm-overgrading",
] as const;

/** `spansNull`: the result's own interval holds no effect, so its side of the null is a point and not a finding. */
type Point = { claim: string; result: string; measure: string; estimate: number; sign: number; spansNull: boolean };
/**
 * opposed: two results on opposite sides of no effect, at least one with an interval that excludes it, from different
 * trials or the same people. subgroup-of-parent: both come from one trial's people, one a subgroup of the other or both
 * subgroups of one population, so the opposition is heterogeneity within a trial, not two trials disagreeing.
 * both-null: neither interval excludes no effect, so the two points disagree on nothing either trial showed.
 */
export const CLAIM_PAIR_CLASSES = ["opposed", "subgroup-of-parent", "both-null"] as const;
export type ClaimPairClass = (typeof CLAIM_PAIR_CLASSES)[number];
type ScopeGap = {
  category: "regulatory-scope-gap"; model: string; option: string; claim: string; record: string;
  authority: RegulatoryRecord["authority"]; branch: number;
  classification: "cross-jurisdiction" | "annotated" | "unannotated";
  dimensions: { dimension: string; option: readonly string[] | "any"; permitted: readonly string[] | "any" }[];
  summary: string;
};
export type Contradiction =
  | { category: "claim-vs-claim"; endpoint: string; classification: ClaimPairClass; left: Point; right: Point }
  | ScopeGap
  | { category: "dual-side-claim"; model: string; option: string; claim: string }
  | ({ category: "prose-vs-graph"; status: "stale" | "mixed" | "head-mismatch";
       conflicts: ReturnType<typeof conflictingHeadFigures> } & Pick<ProseAlignment, "trial" | "field" | "staleFigures" | "detail">)
  | { category: "single-arm-overgrading"; claim: string; tier: GradeTier; results: string[] };

const arm = (items: Claim["intervention"]) => items.map(interventionKey).sort();
const overlaps = (g: ArgumentGraph, a: Situation, b: Situation) => {
  if (cancerRelation(a.cancer, b.cancer, g.cancerParents) === "differs") return false;
  for (const k in a) {
    if (k !== "cancer" && b[k as keyof Situation] !== undefined
      && dimensionRelation(a, b, k as (typeof DIMENSION_NAMES)[number], g.cancerParents) === "differs") return false;
  }
  return true;
};

// Interpret only oriented estimates. An interval spanning the null does not change which
// side its point lies on, nor does an opposition imply statistical significance.
function points(g: ArgumentGraph, c: Claim): Point[] {
  const out: Point[] = [];
  const claimInt = JSON.stringify(arm(c.intervention));
  const claimComp = JSON.stringify(arm(c.comparator));
  for (const line of c.evidence) {
    const id = line.result;
    if (!id || line.direction !== "supports" || g.supersededForEstimand(id)) continue;
    const r = g.results.get(id)?.result;
    const b = g.bindings.get(id);
    if (!r) continue;
    if (b) {
      const { intervention, comparator } = armsOf(b);
      if (b.endpoint !== c.outcome?.endpoint || JSON.stringify(arm(intervention)) !== claimInt ||
          JSON.stringify(arm(comparator)) !== claimComp) continue;
    }
    const add = (measure: string, estimate: number, neutral: number, interval: unknown) => {
      if (estimate !== neutral) out.push({ claim: c.id, result: id, measure, estimate, sign: Math.sign(estimate - neutral), spansNull: spans(interval, neutral) });
    };
    if (r.kind === "relative-effect" && !r.perUnit && r.referenceGroup !== "not-stated") {
      add(r.measure, r.estimate, 1, r.confidenceInterval);
    } else if ("difference" in r && r.difference && typeof r.difference === "object") {
      const d = r.difference;
      const interval = "confidenceInterval" in d ? d.confidenceInterval : undefined;
      if ("percentagePoints" in d && typeof d.percentagePoints === "number") add("percentage-points", d.percentagePoints, 0, interval);
      // A signed value's interval is written in the same sign only when no direction flips it; otherwise it is unknown.
      if ("value" in d && typeof d.value === "number") {
        const decrease = "direction" in d && d.direction === "decrease";
        add(r.kind, decrease ? -Math.abs(d.value) : d.value, 0, decrease ? undefined : interval);
      }
    }
  }
  return out;
}

/** Whether an interval holds the neutral value strictly inside it. An interval not stated spans nothing known. */
function spans(interval: unknown, neutral: number): boolean {
  const i = interval as { lower?: unknown; upper?: unknown } | undefined;
  return typeof i?.lower === "number" && typeof i.upper === "number" && i.lower < neutral && i.upper > neutral;
}

/**
 * Whether one claim already answers the other: it cites the other's result as disputing it, or carries a defeater
 * resting on the other claim or result. A rebuttal says the other is wrong; an undercutting defeater says why it does
 * not carry over here (another population, another regimen, a subgroup). Either names the pair, so neither is a finding.
 */
function acknowledged(g: ArgumentGraph, a: Point, b: Point) {
  return g.claims.get(a.claim)!.evidence.some(l => l.direction === "disputes" && l.result === b.result)
    || g.defeatersOn(a.claim).some(d => (d.kind === "rebutting" || d.kind === "undercutting")
      && (!("result" in d.target) || d.target.result === a.result)
      && (("claim" in d.basis && d.basis.claim === b.claim) || ("result" in d.basis && d.basis.result === b.result)));
}

/** The class of a witnessed opposition (`CLAIM_PAIR_CLASSES`). */
function classify(g: ArgumentGraph, left: Point, right: Point): ClaimPairClass {
  if (g.sameProvenance(left.result, right.result)) {
    const sub = (id: string) => Boolean(clinicalOf(g, id)?.subgroup);
    const [a, b] = [g.claims.get(left.claim)!, g.claims.get(right.claim)!];
    if (sub(left.result) || sub(right.result) || JSON.stringify(a.situation) !== JSON.stringify(b.situation)) return "subgroup-of-parent";
  }
  return left.spansNull && right.spansNull ? "both-null" : "opposed";
}
const clinicalOf = (g: ArgumentGraph, id: string) => {
  const r = g.results.get(id)?.result;
  return r && "endpoint" in r ? r as { subgroup?: unknown } : undefined;
};

/** A defeater that says a result has no control arm: single-arm, uncontrolled, no independent or concurrent comparator. */
const NO_CONTROL = /\b(?:single[- ]arm|uncontrolled (?:study|trial|cohort|design|group)|(?:no|without(?: a)?|lacks a) (?:\w+ )?(?:control|comparator|comparison)|historical benchmark|external controls?)\b/i;

function noControl(d: Defeater): boolean {
  // Surrogate closure records whether a result establishes longer survival.
  // Its boilerplate can mention the design without addressing the rate itself.
  return d.status !== "resolved" && d.kind !== "rebutting" && !d.id.endsWith("-survival-limit")
    && (/(?:^|-)no-(?:control|comparator)$/.test(d.id) || NO_CONTROL.test(d.statement));
}

/** A counterargument can spell out why the cohort cited by an
 * undercutting defeater is not an independent control. Require that
 * objection on every option relying on the claim. */
function counterargument(g: ArgumentGraph, claim: Claim, options: DecisionOption[]): boolean {
  return g.defeatersOn(claim.id).some(d => {
    const basis = "result" in d.basis ? d.basis.result : undefined;
    if (d.kind !== "undercutting" || d.status === "resolved" || !basis) return false;
    return options.every(o => o.argumentsAgainst.some(a => NO_CONTROL.test(a.summary)
      && g.claims.get(a.claim)?.evidence.some(l => l.direction === "supports" && l.result === basis)));
  });
}

/**
 * Whether the lack of a control is already stated for a single-arm claim on a sibling: an open or residual defeater
 * that says so for the same trial and treatment. A trial's design also applies at longer follow-up, even when
 * enrolment grew. A caveat on a comparison across several trials cannot speak for each trial individually.
 */
type NoControlIndex = {
  byResult: Defeater[];
  byArm: Map<string, { claim: Claim; support: readonly string[] }[]>;
};

function indexNoControlDefeaters(g: ArgumentGraph): NoControlIndex {
  const byResult: Defeater[] = [];
  const byArm = new Map<string, { claim: Claim; support: readonly string[] }[]>();
  const seenClaims = new Set<string>();
  for (const d of g.defeaters) {
    if (!noControl(d)) continue;
    if ("result" in d.target) {
      byResult.push(d);
      continue;
    }
    if (seenClaims.has(d.target.claim)) continue;
    seenClaims.add(d.target.claim);
    const other = g.claims.get(d.target.claim);
    if (!other) continue;
    const lines = other.evidence.filter(l => l.direction === "supports");
    if (!lines.length || !lines.every(l => l.result && l.inference === "single-arm")) continue;
    const key = JSON.stringify(arm(other.intervention));
    const list = byArm.get(key) ?? [];
    list.push({ claim: other, support: lines.map(l => l.result!) });
    byArm.set(key, list);
  }
  return { byResult, byArm };
}

function siblingNoControl(g: ArgumentGraph, claim: Claim, result: string, index: NoControlIndex, claimArmKey: string): boolean {
  const trial = (rid: string) => {
    const r = g.results.get(rid)?.result;
    return r && "cohort" in r && r.cohort ? g.cohorts.get(r.cohort)?.trial : undefined;
  };
  const own = trial(result);
  const covers = (rid: string) => g.sameProvenance(result, rid) || (own && own === trial(rid));
  if (index.byResult.some(d => "result" in d.target && g.sameProvenance(result, d.target.result))) return true;
  for (const entry of index.byArm.get(claimArmKey) ?? []) {
    if (entry.claim.id !== claim.id && entry.support.every(covers)) return true;
  }
  return false;
}

/**
 * `argued`: the claims some option cites in `argumentsFor`. A single-arm claim is over-graded only where it is weighed
 * for an option: cited against one, or as an uncertainty, its grade does not lift the option.
 */
function auditClaims(g: ArgumentGraph, models: readonly DecisionModel[], out: Contradiction[]) {
  const noControlIndex = indexNoControlDefeaters(g);
  const argued = new Map<string, DecisionOption[]>();
  for (const model of models) for (const option of model.options) for (const { claim } of option.argumentsFor) {
    const options = argued.get(claim) ?? [];
    options.push(option);
    argued.set(claim, options);
  }
  const groups = new Map<string, { claim: Claim; points: Point[] }[]>();
  for (const c of g.claims.values()) {
    const support = c.evidence.filter(l => l.direction === "supports");
    const options = argued.get(c.id);
    if (options && !c.premises.length && support.length && support.every(l => l.result && l.inference === "single-arm")
      && !g.defeatersOn(c.id).some(d => !("result" in d.target) && noControl(d))
      && !support.every(l => siblingNoControl(g, c, l.result!, noControlIndex, JSON.stringify(arm(c.intervention))))
      && !counterargument(g, c, options)) {
      const { tier } = g.gradeClaim(c.id);
      out.push({ category: "single-arm-overgrading", claim: c.id, tier, results: support.map(l => l.result!) });
    }
    if (!c.outcome || !c.intervention.length) continue;
    const current = points(g, c);
    if (!current.length) continue;
    const key = JSON.stringify([c.outcome.endpoint, arm(c.intervention), arm(c.comparator)]);
    const bucket = groups.get(key) ?? [];
    for (const prior of bucket) {
      const other = prior.claim;
      if (!overlaps(g, other.situation, c.situation)) continue;
      if (c.regimen && other.regimen && c.regimen !== other.regimen) continue;
      if (c.outcome.timeOrigin && other.outcome?.timeOrigin && c.outcome.timeOrigin !== other.outcome.timeOrigin) continue;
      // One witness per pair. A dispute about a third result cannot resolve this pair.
      for (const left of prior.points) {
        const right = current.find(p => p.measure === left.measure && p.sign !== left.sign
          && !acknowledged(g, left, p) && !acknowledged(g, p, left));
        if (!right) continue;
        out.push({ category: "claim-vs-claim", endpoint: c.outcome.endpoint, classification: classify(g, left, right), left, right });
        break;
      }
    }
    bucket.push({ claim: c, points: current });
    groups.set(key, bucket);
  }
}

type Citation = { claim: Claim; record: RegulatoryRecord; summary: string; against: boolean };

/** A claim's situation sometimes describes the trial rather than the licensed subset.
 * Read only explicit cuts that can be represented in this cancer's existing bands.
 * Never project an entire multi-indication label summary onto each of its claims. */
function scopeOf({ claim, record, summary }: Citation, option: DecisionOption): Situation {
  const scope = { ...claim.situation };
  const text = [claim.statement, summary, record.affectedClaims.length === 1 ? record.summary : ""].join(" ");
  const cps = DIMENSION_NAMES.find(d => d.endsWith("Cps") && scope[d])
    ?? DIMENSION_NAMES.find(d => d.endsWith("Cps") && optionSituations(option).some(b => b[d]))
    ?? (/hnscc|head-and-neck/.test(scope.cancer) ? "hnsccCps" : scope.cancer === "gastric" ? "gastricCps"
      : scope.cancer === "esophageal" ? "oesophagealCps" : scope.cancer.includes("cervical") ? "cervicalCps" : "pdl1Cps");
  const min = /\b(?:CPS|combined positive score)(?:\s*\(CPS\))?\s*(?:≥|>=|at least|of|is)?\s*(\d+)\b/i.exec(text);
  if (min && !/\bno score requirement\b/i.test(claim.statement)) {
    const bands: readonly string[] = DIMENSIONS[cps];
    const start = bands.findIndex(b => b.startsWith(min[1] + "-"));
    if (start >= 0) Object.assign(scope, { [cps]: bands.slice(start) });
  }
  if (/\bFIGO 2014 stage[s]? III (?:to|through) IVA\b/i.test(text)) scope.cervicalFigo2014 = ["iii-iva"];
  else {
    const stage = /\bstages? (IV|III|II|I)(?:\s*(?:-|–|to|or|and)\s*(IV|III|II|I))?\b/i.exec(text);
    if (stage && !/\bFIGO\b/i.test(text)) {
      const stages: readonly string[] = DIMENSIONS.clinicalStage;
      const from = stages.indexOf(stage[1].toUpperCase()), to = stages.indexOf((stage[2] ?? stage[1]).toUpperCase());
      if (from <= to) scope.clinicalStage = DIMENSIONS.clinicalStage.slice(from, to + 1);
    }
  }
  const deficient = /\b(?:mismatch repair deficient|dMMR)\b/i.test(text);
  const proficient = /\b(?:mismatch repair proficient|pMMR)\b/i.test(text);
  if (deficient !== proficient && !/\bno (?:mismatch )?repair requirement\b/i.test(text)) {
    scope.mismatchRepair = deficient ? ["deficient"] : ["proficient"];
  }
  if (scope.cancer === "hcc" && /\bunresectable or metastatic disease with no prior systemic therapy\b/i.test(text)) {
    scope.hccSetting = ["unresectable-first-line"];
  }
  return scope;
}

/**
 * Guidance records whose recommendations, quoted one subgroup at a time, together cover a branch: NG131 recommends by
 * CPG group, NG85 by resectability. On each dimension a recommendation leaves a gap on, either another recommendation
 * of the same guideline leaves none, or the values they permit between them hold every value the branch admits. Read
 * dimension by dimension, so a guideline covering stage II for one drug and stage III for another is read as covering
 * both; a review queue may miss that, and say so, rather than list each part of a guideline as a gap.
 */
function coveredByParts(compared: readonly { record: RegulatoryRecord; gaps: readonly DimensionGap[] }[]): Set<string> {
  const byRecord = new Map<string, (readonly DimensionGap[])[]>();
  for (const c of compared) if (c.record.status === "guidance") byRecord.set(c.record.id, [...(byRecord.get(c.record.id) ?? []), c.gaps]);
  const out = new Set<string>();
  for (const [id, parts] of byRecord) {
    if (parts.length < 2) continue;
    const dims = new Set(parts.flatMap(gs => gs.map(gap => gap.dimension)));
    const covered = [...dims].every(d => {
      // Another recommendation of the guideline leaves no gap on this dimension.
      if (parts.some(gs => !gs.some(gap => gap.dimension === d))) return true;
      if (d === "cancer") return false;
      const on = parts.flatMap(gs => gs.filter(gap => gap.dimension === d));
      if (on.some(gap => gap.claim === "any")) return true;
      const permitted = new Set(on.flatMap(gap => gap.claim as readonly string[]));
      const need: readonly string[] = on[0].result === "any" ? DIMENSIONS[d] : on[0].result;
      return need.length > 0 && need.every(v => permitted.has(v));
    });
    if (covered) out.add(id);
  }
  return out;
}

function auditOptions(g: ArgumentGraph, models: readonly DecisionModel[], records: readonly RegulatoryRecord[], out: Contradiction[]) {
  const byClaim = new Map<string, RegulatoryRecord[]>();
  for (const r of records) {
    // A guideline in force (NICE NG122 and the rest) limits an option as a label does.
    if (!["active-label", "optimized", "recommended", "guidance"].includes(r.status)) continue;
    for (const id of r.affectedClaims) byClaim.set(id, [...(byClaim.get(id) ?? []), r]);
  }
  for (const model of models) for (const option of model.options) {
    const against = new Set(option.argumentsAgainst.map(a => a.claim));
    const cited = new Map([...option.argumentsFor, ...option.argumentsAgainst].map(a => [a.claim, a.summary]));
    for (const claim of new Set(option.argumentsFor.map(a => a.claim))) {
      if (against.has(claim)) out.push({ category: "dual-side-claim", model: model.id, option: option.id, claim });
    }
    for (const id of option.uncertainties) if (!cited.has(id)) cited.set(id, "");
    const citations: Citation[] = [];
    for (const [id, summary] of cited) for (const record of byClaim.get(id) ?? []) {
      const claim = g.claims.get(id);
      // A label can also be cited just for a trial result or an exploratory subgroup.
      if (!claim || /\bexploratory (?:estimate|analysis)\b/i.test(claim.statement)) continue;
      if (claim.kind !== "practice" && record.affectedClaims.length > 1
        && !/\b(?:approved|indicated|only for|restricted to)\b/i.test(record.summary)) continue;
      citations.push({ claim, record, summary, against: against.has(id) });
    }
    const scopes = citations.map(c => ({ ...c, scope: scopeOf(c, option) }));
    for (const [branch, situation] of optionSituations(option).entries()) {
      const compared = scopes.map(c => ({ ...c, gaps: situationGaps(c.scope, situation, g.cancerParents)
        .filter(d => d.kind !== "narrower") }));
      const covered = coveredByParts(compared);
      for (const { claim, record, summary, gaps, against } of compared) {
        if (!gaps.length || covered.has(record.id)) continue;
        const split = compared.some(other => other.record.authority !== record.authority && !other.against && !other.gaps.length
          && (claim.intervention.length === 0 || claim.intervention.some(i => arm(other.claim.intervention).includes(interventionKey(i)))))
          || (/\b(?:US|FDA)\b/.test(summary) && /\b(?:EU|EMA)\b/.test(summary) && /\b(?:no score|unlike|whereas|but|only in)\b/i.test(summary));
        // A recommendation can support an option within a narrower population. Keep the finding and the
        // direction of support. A changed record, branch, population or additional gap needs fresh review.
        const note = option.argumentsFor.find(a => a.claim === claim.id && a.summary === summary)?.scopeNote;
        const reviewed = note && note.record === record.id && note.branch === branch && gaps.length === 1
          && note.dimension === gaps[0].dimension && JSON.stringify(note.option) === JSON.stringify(gaps[0].result)
          && JSON.stringify(note.detected) === JSON.stringify(gaps[0].claim);
        out.push({
          category: "regulatory-scope-gap", model: model.id, option: option.id, claim: claim.id, record: record.id,
          authority: record.authority, branch, classification: split ? "cross-jurisdiction" : against || reviewed ? "annotated" : "unannotated",
          dimensions: gaps.map(d => ({ dimension: d.dimension, option: d.result, permitted: d.claim })), summary,
        });
      }
    }
  }
}

type ProseCacheEntry = { resultsSize: number; cohortsSize: number; findings: Contradiction[] };
const proseAuditCache = new WeakMap<object, WeakMap<OutcomeCorpus, ProseCacheEntry>>();

function auditProseFindings(g: ArgumentGraph, corpus: OutcomeCorpus): Contradiction[] {
  const byCorpus = proseAuditCache.get(g.results);
  const cached = byCorpus?.get(corpus);
  if (cached && cached.resultsSize === g.results.size && cached.cohortsSize === g.cohorts.size) {
    return cached.findings;
  }
  const findings: Contradiction[] = [];
  for (const row of auditTrialProseAlignment(g, corpus)) {
    const { trial, field, status, staleFigures } = row;
    const conflicts = conflictingHeadFigures(g, row);
    if (!staleFigures.length && !conflicts.length) continue;
    const detail = [staleFigures.length ? row.detail : "", ...conflicts.map(c =>
      `prints HR ${c.figure} against ${c.head} (HR ${c.expected})`)].filter(Boolean).join("; ");
    findings.push({ category: "prose-vs-graph", trial, field, staleFigures, detail, conflicts,
      status: status === "mixed" || status === "stale" ? status : "head-mismatch" });
  }
  const map = byCorpus ?? new WeakMap<OutcomeCorpus, ProseCacheEntry>();
  map.set(corpus, { resultsSize: g.results.size, cohortsSize: g.cohorts.size, findings });
  if (!byCorpus) proseAuditCache.set(g.results, map);
  return findings;
}

export function auditContradictions(g: ArgumentGraph, models: readonly DecisionModel[], records: readonly RegulatoryRecord[], corpus: OutcomeCorpus) {
  const findings: Contradiction[] = [];
  auditClaims(g, models, findings);
  auditOptions(g, models, records, findings);
  findings.push(...auditProseFindings(g, corpus));
  const counts = Object.fromEntries(CATEGORIES.map(category => [category, findings.filter(f => f.category === category).length])) as Record<typeof CATEGORIES[number], number>;
  // Claim pairs by class: only `opposed` is two results that disagree on something either showed.
  const pairs = Object.fromEntries(CLAIM_PAIR_CLASSES.map(k => [k, findings.filter(f => f.category === "claim-vs-claim" && f.classification === k).length])) as Record<ClaimPairClass, number>;
  return { counts, pairs, findings };
}
