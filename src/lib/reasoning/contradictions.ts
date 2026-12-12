import type { RegulatoryRecord } from "@/data/reasoning/regulatory";
import { interventionKey, type ArgumentGraph, type Claim } from "./argument";
import { optionSituations, type DecisionModel, type DecisionOption } from "./decision";
import { DIMENSIONS, DIMENSION_NAMES, cancerRelation, dimensionRelation, situationGaps, type Situation } from "./situation";
import { auditTrialProseAlignment, conflictingHeadFigures, type OutcomeCorpus, type ProseAlignment } from "./trial-outcomes";

/** Review candidates, never an automatic change to evidence, grade or eligibility. */
export const CATEGORIES = [
  "claim-vs-claim", "regulatory-scope-gap", "dual-side-claim", "prose-vs-graph", "single-arm-overgrading",
] as const;

type Point = { claim: string; result: string; measure: string; estimate: number; sign: number };
type ScopeGap = {
  category: "regulatory-scope-gap"; model: string; option: string; claim: string; record: string;
  authority: RegulatoryRecord["authority"]; branch: number;
  classification: "cross-jurisdiction" | "annotated" | "unannotated";
  dimensions: { dimension: string; option: readonly string[] | "any"; permitted: readonly string[] | "any" }[];
  summary: string;
};
export type Contradiction =
  | { category: "claim-vs-claim"; endpoint: string; left: Point; right: Point }
  | ScopeGap
  | { category: "dual-side-claim"; model: string; option: string; claim: string }
  | ({ category: "prose-vs-graph"; status: "stale" | "mixed" | "head-mismatch";
       conflicts: ReturnType<typeof conflictingHeadFigures> } & Pick<ProseAlignment, "trial" | "field" | "staleFigures" | "detail">)
  | { category: "single-arm-overgrading"; claim: string; tier: "high" | "moderate"; results: string[] };

const arm = (items: Claim["intervention"]) => items.map(interventionKey).sort();
const overlaps = (g: ArgumentGraph, a: Situation, b: Situation) =>
  cancerRelation(a.cancer, b.cancer, g.cancerParents) !== "differs"
  && DIMENSION_NAMES.every(d => dimensionRelation(a, b, d, g.cancerParents) !== "differs");

// Interpret only oriented estimates. An interval spanning the null does not change which
// side its point lies on, nor does an opposition imply statistical significance.
function points(g: ArgumentGraph, c: Claim): Point[] {
  const out: Point[] = [];
  for (const line of c.evidence) {
    const id = line.result;
    if (!id || line.direction !== "supports" || g.supersededForEstimand(id)) continue;
    const r = g.results.get(id)?.result;
    const b = g.bindings.get(id);
    if (!r || (b && (b.endpoint !== c.outcome?.endpoint ||
      JSON.stringify(arm(b.intervention)) !== JSON.stringify(arm(c.intervention)) ||
      JSON.stringify(arm(b.comparator)) !== JSON.stringify(arm(c.comparator))))) continue;
    const add = (measure: string, estimate: number, neutral = 0) => {
      if (estimate !== neutral) out.push({ claim: c.id, result: id, measure, estimate, sign: Math.sign(estimate - neutral) });
    };
    if (r.kind === "relative-effect" && !r.perUnit && r.referenceGroup !== "not-stated") {
      add(r.measure, r.estimate, 1);
    } else if ("difference" in r && r.difference && typeof r.difference === "object") {
      const d = r.difference;
      if ("percentagePoints" in d && typeof d.percentagePoints === "number") add("percentage-points", d.percentagePoints);
      if ("value" in d && typeof d.value === "number") add(r.kind, "direction" in d && d.direction === "decrease" ? -Math.abs(d.value) : d.value);
    }
  }
  return out;
}

function acknowledged(g: ArgumentGraph, a: Point, b: Point) {
  return g.claims.get(a.claim)!.evidence.some(l => l.direction === "disputes" && l.result === b.result)
    || g.defeatersOn(a.claim).some(d => d.kind === "rebutting"
      && (!("result" in d.target) || d.target.result === a.result)
      && (("claim" in d.basis && d.basis.claim === b.claim) || ("result" in d.basis && d.basis.result === b.result)));
}

function auditClaims(g: ArgumentGraph, out: Contradiction[]) {
  const groups = new Map<string, { claim: Claim; points: Point[] }[]>();
  for (const c of g.claims.values()) {
    const support = c.evidence.filter(l => l.direction === "supports");
    if (!c.premises.length && support.length && support.every(l => l.result && l.inference === "single-arm")
      && !g.defeatersOn(c.id).some(d => d.status !== "resolved" && d.kind !== "rebutting")) {
      const { tier } = g.gradeClaim(c.id);
      if (tier === "moderate" || tier === "high") {
        out.push({ category: "single-arm-overgrading", claim: c.id, tier, results: support.map(l => l.result!) });
      }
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
        out.push({ category: "claim-vs-claim", endpoint: c.outcome.endpoint, left, right });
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

function auditOptions(g: ArgumentGraph, models: readonly DecisionModel[], records: readonly RegulatoryRecord[], out: Contradiction[]) {
  const byClaim = new Map<string, RegulatoryRecord[]>();
  for (const r of records) {
    if (!["active-label", "optimized", "recommended"].includes(r.status)) continue;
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
      for (const { claim, record, summary, gaps, against } of compared) {
        if (!gaps.length) continue;
        const split = compared.some(other => other.record.authority !== record.authority && !other.against && !other.gaps.length
          && (claim.intervention.length === 0 || claim.intervention.some(i => arm(other.claim.intervention).includes(interventionKey(i)))))
          || (/\b(?:US|FDA)\b/.test(summary) && /\b(?:EU|EMA)\b/.test(summary) && /\b(?:no score|unlike|whereas|but|only in)\b/i.test(summary));
        out.push({
          category: "regulatory-scope-gap", model: model.id, option: option.id, claim: claim.id, record: record.id,
          authority: record.authority, branch, classification: split ? "cross-jurisdiction" : against ? "annotated" : "unannotated",
          dimensions: gaps.map(d => ({ dimension: d.dimension, option: d.result, permitted: d.claim })), summary,
        });
      }
    }
  }
}

export function auditContradictions(g: ArgumentGraph, models: readonly DecisionModel[], records: readonly RegulatoryRecord[], corpus: OutcomeCorpus) {
  const findings: Contradiction[] = [];
  auditClaims(g, findings);
  auditOptions(g, models, records, findings);
  for (const row of auditTrialProseAlignment(g, corpus)) {
    const { trial, field, status, staleFigures } = row;
    const conflicts = conflictingHeadFigures(g, row);
    if (!staleFigures.length && !conflicts.length) continue;
    const detail = [staleFigures.length ? row.detail : "", ...conflicts.map(c =>
      `prints HR ${c.figure} against ${c.head} (HR ${c.expected})`)].filter(Boolean).join("; ");
    findings.push({ category: "prose-vs-graph", trial, field, staleFigures, detail, conflicts,
      status: status === "mixed" || status === "stale" ? status : "head-mismatch" });
  }
  const counts = Object.fromEntries(CATEGORIES.map(category => [category, findings.filter(f => f.category === category).length])) as Record<typeof CATEGORIES[number], number>;
  return { counts, findings };
}
