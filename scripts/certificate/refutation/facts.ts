/**
 * What a reader needs to decide whether a contrary study counts, as the graph records it, and separately what the
 * engine concluded. Nothing under `facts` is an engine conclusion: no gap, relation, tier, side, independence or
 * answer appears there. `Facts` and `Engine` become two Lean types, and the Lean derivation takes only the first.
 */
import { cohortParents, type ArgumentGraph, type Claim, type ResultBinding } from "../../../src/lib/reasoning/argument";
import type { InterventionItem } from "../../../src/lib/reasoning/intervention";
import { assertionOf, challengeOf, type RefutationGap } from "../../../src/lib/reasoning/refutation";
import { situationBranches, situationDimensions, type Situation } from "../../../src/lib/reasoning/situation";

type Loose = Record<string, unknown>;
const text = (x: unknown) => (typeof x === "string" && x ? x : null);

// Printed treatments. A bare string is a drug; the Lean side decides which lists are the same treatment.
const item = (x: InterventionItem) => (typeof x === "string"
  ? { kind: "drug", id: x, qualifier: null } : { kind: x.kind, id: x.id, qualifier: x.qualifier ?? null });
const itemKey = (x: InterventionItem) => JSON.stringify(item(x));
const armKey = (xs: InterventionItem[]) => xs.map(itemKey).sort().join();
const printedArms = (b: ResultBinding) => [
  armKey([...(b.background ?? []), ...b.intervention]), armKey([...(b.background ?? []), ...b.comparator]),
];

const situation = (s: Situation) => ({
  // A key present with no value leaves the dimension open.
  cancer: s.cancer, dims: situationDimensions(s).flatMap(d => (s[d] === undefined ? [] : [{ dim: d, values: s[d] as readonly string[] }])),
});

type Index = {
  arms: Map<string, string[]>;
  later: Map<string, string[]>;
  citations: Map<string, { claim: string; direction: string; inference: string }[]>;
  order: Map<string, number>;
};
const indexes = new WeakMap<ArgumentGraph, Index>();
const push = <T>(m: Map<string, T[]>, k: string, v: T) => { const xs = m.get(k); if (xs) xs.push(v); else m.set(k, [v]); };

function indexOf(g: ArgumentGraph): Index {
  const hit = indexes.get(g);
  if (hit) return hit;
  const out: Index = { arms: new Map(), later: new Map(), citations: new Map(), order: new Map() };
  for (const b of g.bindings.values()) {
    const [i, k] = printedArms(b);
    for (const key of new Set([`${i}|${k}`, `${k}|${i}`])) push(out.arms, key, b.result);
  }
  for (const [id, { result }] of g.results) {
    out.order.set(id, out.order.size);
    const earlier = "endpoint" in result ? text((result as Loose).supersedes) : null;
    if (earlier) push(out.later, earlier, id);
  }
  for (const c of g.claims.values()) for (const l of c.evidence) {
    if (l.result) push(out.citations, l.result, { claim: c.id, direction: l.direction, inference: l.inference });
  }
  indexes.set(g, out);
  return out;
}

function resultRow(g: ArgumentGraph, id: string) {
  const { pmid, result } = g.results.get(id)!;
  const r = result as unknown as Loose;
  const clinical = "endpoint" in r;
  const ci = r.confidenceInterval as { lower?: unknown; upper?: unknown } | undefined;
  const t = r.hypothesisTest as Loose | undefined;
  const lm = r.landmark as { value?: unknown; unit?: unknown } | string | undefined;
  return {
    id, pmid, kind: r.kind, perUnit: r.perUnit !== undefined, referenceGroup: text(r.referenceGroup), measure: text(r.measure),
    estimate: typeof r.estimate === "number" ? r.estimate : null,
    interval: ci && typeof ci.lower === "number" && typeof ci.upper === "number" ? [ci.lower, ci.upper] : null,
    test: t ? { p: typeof t.pValue === "number" ? t.pValue : null, sidedness: text(t.sidedness), type: text(t.testType), relation: text(t.relation) } : null,
    groupBasis: clinical ? text(r.groupBasis) : null, analysisMethod: text(r.analysisMethod),
    subgroup: clinical && Boolean(r.subgroup), analysis: clinical ? text(r.analysis) : null,
    timeOrigin: clinical ? text(r.timeOrigin) : null, cohort: clinical ? text(r.cohort) : null,
    supersedes: clinical ? text(r.supersedes) : null,
    landmark: lm && typeof lm === "object" && "value" in lm ? `${String(lm.value)} ${String(lm.unit ?? "")}`.trim() : null,
  };
}

/** Every ratio on the claim's treatments in either order, whatever its endpoint and people, and all the claim cites,
 * with the records they lead to. */
export function factsOf(g: ArgumentGraph, c: Claim) {
  const index = indexOf(g);
  // A claim that compares no treatment asserts nothing a result could contradict; its own record shows that.
  const compares = c.kind === "effect" && c.outcome !== undefined && c.intervention.length > 0;
  const cited = compares ? c.evidence.flatMap(l => (l.result && g.results.has(l.result) ? [l.result] : [])) : [];
  const compared = new Set(cited);
  if (compares) for (const id of index.arms.get(`${armKey(c.intervention)}|${armKey(c.comparator)}`) ?? []) {
    // Only a ratio can be read against no effect. Nothing else about a result is a reason to leave it out here.
    if (g.results.get(id)?.result.kind === "relative-effect") compared.add(id);
  }
  const rows = new Set(compared);
  for (const id of compared) for (const next of index.later.get(id) ?? []) rows.add(next);
  // Graph order matters: when two later cuts name one result, the engine reads the last.
  const results = [...rows].sort((a, b) => index.order.get(a)! - index.order.get(b)!).map(id => resultRow(g, id));

  const cohorts = new Map<string, { id: string; parents: string[]; trial: string | null; overlaps: string[] }>();
  const visit = (id: string) => {
    if (cohorts.has(id)) return;
    const record = g.cohorts.get(id);
    const row = { id, parents: cohortParents(record), trial: record?.trial ?? null, overlaps: record?.overlapsWith ?? [] };
    cohorts.set(id, row);
    row.parents.forEach(visit);
  };
  for (const r of results) if (r.cohort) visit(r.cohort);

  const bindings = [...compared].flatMap(id => {
    const b = g.bindings.get(id);
    return b ? [{
      result: id, population: situationBranches(b.population).map(situation), endpoint: b.endpoint,
      intervention: b.intervention.map(item), comparator: b.comparator.map(item), background: (b.background ?? []).map(item),
      comparatorKind: b.comparatorKind ?? null, regimen: b.regimen ?? null, assay: b.assay ?? null,
    }] : [];
  });
  const parents: [string, string][] = [];
  const seen = new Set<string>();
  for (let x of [c.situation.cancer, ...bindings.flatMap(b => b.population.map(s => s.cancer))]) {
    for (let up = g.cancerParents.get(x); up && !seen.has(x); up = g.cancerParents.get(x)) { seen.add(x); parents.push([x, up]); x = up; }
  }
  return {
    claim: {
      id: c.id, kind: c.kind, endpoint: c.outcome?.endpoint ?? null, timeOrigin: c.outcome?.timeOrigin ?? null,
      intervention: c.intervention.map(item), comparator: c.comparator.map(item), situation: situation(c.situation),
      regimen: c.regimen ?? null, assay: c.assay ?? null, searches: c.challenge?.searches?.length ?? 0,
      lines: c.evidence.flatMap(l => (l.result ? [{ result: l.result, direction: l.direction, inference: l.inference }] : [])),
    },
    results, bindings, cohorts: [...cohorts.values()],
    citations: [...compared].flatMap(result => (index.citations.get(result) ?? []).map(x => ({ result, ...x }))),
    defeaters: !compares ? [] : g.defeaters.flatMap(d => {
      const targetClaim = "claim" in d.target ? d.target.claim : null;
      const targetResult = "result" in d.target ? d.target.result as string : null;
      const basisResult = "result" in d.basis ? d.basis.result : null, basisClaim = "claim" in d.basis ? d.basis.claim : null;
      // Doubts elsewhere that rest on a compared result are kept: Lean decides that they do not answer for this claim.
      const near = targetClaim === c.id || (targetResult && cited.includes(targetResult)) || (basisResult && compared.has(basisResult));
      return near ? [{ id: d.id, targetClaim, targetResult, basisResult, basisClaim }] : [];
    }),
    parents,
  };
}
export type Facts = ReturnType<typeof factsOf>;

/** The engine words its gaps for readers. Read each back as the typed reason it prints, and refuse any wording not known. */
function reason({ kind, detail }: RefutationGap): string[] {
  const take = (re: RegExp) => {
    const m = re.exec(detail);
    if (!m) throw new Error(`unread ${kind} gap: ${detail}`);
    return [kind, ...m.slice(1).filter(x => x !== undefined)];
  };
  switch (kind) {
    case "population": return take(/^(\S+) (broader|narrower|partial|differs): /);
    case "endpoint": return take(/^claim (\S+), result (\S+)$/);
    case "comparison": return take(/^(regimen|control): claim /);
    case "clock": return take(/^claim from .+, result from (\S+)$/);
    case "assay": return take(/^claim read by (.+), result by (.+)$/);
    case "analysis": return take(/^an? (subgroup|post-hoc|exploratory)(?: analysis)?, against /);
    case "same-study": case "design": return [kind];
  }
}

export function engineOf(g: ArgumentGraph, c: Claim) {
  const a = assertionOf(g, c), ch = challengeOf(g, c);
  if ("unassertable" in a || !ch) return { unassertable: "unassertable" in a ? a.unassertable : "missing" };
  return {
    unassertable: null, asserts: a.asserts, side: a.side, strength: a.strength, status: ch.status, insufficient: ch.insufficient,
    corroborations: ch.corroborations,
    refuters: ch.refuters.map(r => ({
      result: r.result, relation: r.relation, tier: r.tier!, independent: r.independent, randomized: r.randomized, citedBy: r.citedBy,
      answer: !r.answeredBy ? null : "line" in r.answeredBy ? { line: true } : { defeater: r.answeredBy.defeater },
      gaps: r.gaps.map(reason),
    })),
  };
}
export type Engine = ReturnType<typeof engineOf>;
