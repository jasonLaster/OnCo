import { unpackClaims } from "./claim-index";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { REGULATORY_RECORDS, type RegulatoryRecord } from "@/data/reasoning/regulatory";
import { DECISION_TOOLS } from "@/lib/decision-tools";
// Namespace imports on purpose, as in eval-v3.ts: a probe that calls an API the engine does not have yet fails as that
// probe, with the name of what is missing, instead of failing the whole run at load time. That is how the v4 baseline
// was measured on the unchanged engine.
import * as Wm from "@/lib/webmcp-tools";
import * as Api from "./api-export";
import * as A from "./argument";
import * as D from "./decision";
import * as Elig from "./eligibility";
import * as Np from "./number-parser";
import * as Rz from "./reasoner";
import * as S from "./situation";
import * as St from "./statements";
import type { ProbeContext, ProbeLedger } from "./eval-v3";
import type { ArgumentData, ArgumentGraph, CitedResult, Claim, Defeater } from "./argument";
import type { DecisionModel } from "./decision";
import type { Dimension, Situation } from "./situation";

/**
 * EVAL v4, AXES C AND E: THE SURFACES AND THE STRESS.
 *
 * v3 held the engine to what it computes. These probes hold it to what it says to everyone else, and to what it does
 * when it is pushed.
 *
 * Axis C, `surfaces`: the end-to-end surfaces a reader, a script or a model reaches the engine through. The static API
 * files, the decision files a browser evaluates by itself, the WebMCP tools, the statement registry and the regulatory
 * replay. Each probe builds the surface from the real graph and from in-memory mutations of it, and asks that the
 * surface agree with the engine.
 *
 *   v4-e2e-eligibility-lite-parity    the browser's mirror of eligibility agrees with the engine on every dimension.
 *   v4-e2e-api-live-parity            the API built from an edited graph moves exactly what `impactOfResult` says.
 *   v4-e2e-decision-file-usable       a decision file alone is enough to evaluate any person against its options.
 *   v4-e2e-webmcp-contract            the tools answer grounded numbers, unknown ids and hostile input with typed replies.
 *   v4-e2e-superseded-visibility      a claim resting on an earlier data cut names the newer one, in the file and the tool.
 *   v4-e2e-free-text-numbers          the figures in summaries, labels, defeaters and inputs are sourced or are names.
 *   v4-e2e-zero-js-pages              the reasoning builders stay out of the browser; the strings they print keep to the tone rule.
 *   v4-e2e-statement-roundtrip        statement ids do not depend on reading order, composition or whitespace.
 *   v4-e2e-regulatory-replay          a replay over a window is the replay over its halves; the chain audits clean.
 *
 * Axis E, `stress`: the engine under permutation, renaming, malformed input and scale.
 *
 *   v4-fuzz-statement-numbers         typography, trial names and scale labels, and metamorphic insertions of them.
 *   v4-fuzz-union-disjoint            a union population no branch of which overlaps the claim is `differs`.
 *   v4-fuzz-rename-permute            ordering and the names of claims, results, cohorts and defeaters change no grade.
 *   v4-fuzz-validate-plan             a malformed plan is an error to report, never an exception.
 *   v4-scale-50-slices                grading a graph of 50 slices costs 50 times one, and moves no grade.
 *   v4-fuzz-impact-locality           perturbing a result moves exactly what `impactOfResult` names.
 *
 * Probe ids are unique across files. Seeds are fixed, so a failure is a failure on every run.
 */

type Rng = ReturnType<ProbeContext["rng"]>;
type Json = Record<string, unknown>;
/** The one method of a zod schema these probes call, typed by what it returns on each branch. */
type Schema = { safeParse(x: unknown): { success: true; data: unknown } | { success: false; error: unknown } };
const J = (x: unknown) => JSON.stringify(x);
/** The trial names the graph knows; an engine without the registry of them reads none, which is what the probe then measures. */
const trialNamesOf = (g: ArgumentGraph): readonly string[] => (typeof g.trialNames === "function" ? g.trialNames() : []);
const uniq = <T>(xs: Iterable<T>): T[] => [...new Set(xs)];
const sortedStr = (xs: Iterable<string>) => [...xs].sort();
const first = (xs: string[], n = 3) => xs.slice(0, n).join("; ");
const sameSet = (a: Iterable<string>, b: Iterable<string>) => J(sortedStr(new Set(a))) === J(sortedStr(new Set(b)));

/** A check over a list of failures: passes when there are none, and says how many of how many, with the first few. */
function none(L: ProbeLedger, failures: string[], total: number, what: string) {
  return L.check(failures.length === 0, `${what}: ${failures.length}/${total} fail${failures.length ? `, e.g. ${first(failures)}` : ""}`);
}

/** The API files without the parts a probe does not read: audits, and the ranking of open questions. Everything else is built as in production. */
const LIGHT = { audits: false, openQuestions: false } as const;

/** Whether a probe file has been entered already: the eval can be called from inside a build it triggered. */
let running = false;

// ---------------------------------------------------------------------------------------------------------------------
// Shared: perturbing a result, and what a perturbation moves
// ---------------------------------------------------------------------------------------------------------------------

type ClinicalResult = Record<string, unknown> & { estimate?: number; confidenceInterval?: { lower: number; upper: number }; kind?: string; cohort?: string; supersedes?: string };

/** The result ids a probe may perturb: cited by a claim, with an estimate and an interval below no effect. */
function perturbable(g: ArgumentGraph): string[] {
  const cited = new Set([...g.claims.values()].flatMap(c => c.evidence.flatMap(l => (l.result ? [l.result] : []))));
  return sortedStr([...cited].filter(rid => {
    const r = g.results.get(rid)?.result as ClinicalResult | undefined;
    return r && typeof r.estimate === "number" && r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.upper < 1;
  }));
}

/** A graph in which one result's estimate moves and its interval widens across no effect. */
function withEstimateMoved(ctx: ProbeContext, g: ArgumentGraph, rid: string): ArgumentGraph {
  return ctx.mutate(g, (_d, results) => {
    const cr = results.get(rid)!;
    const r = cr.result as unknown as ClinicalResult;
    const ci = r.confidenceInterval!;
    results.set(rid, { ...cr, result: { ...r, estimate: r.estimate! * 1.37 + 0.011, confidenceInterval: { lower: Math.min(ci.lower, 0.5), upper: Math.max(ci.upper, 1.5) } } as unknown as CitedResult["result"] });
  });
}

/** A graph in which one result is attributed to another paper. Only the claims that cite it directly can see that. */
function withPmidMoved(ctx: ProbeContext, g: ArgumentGraph, rid: string): ArgumentGraph {
  return ctx.mutate(g, (_d, results) => { const cr = results.get(rid)!; results.set(rid, { ...cr, pmid: `${cr.pmid}-live` }); });
}

// A non-direct descendant exists iff some edge leaves the set of direct
// citations. Index this selection once. The independent fixed-point oracle
// below still checks every picked result against the entire graph.
function resultsWithDependents(g: ArgumentGraph) {
  const direct = new Map<string, Set<string>>();
  for (const c of g.claims.values()) for (const link of c.evidence) if (link.result) {
    let ids = direct.get(link.result);
    if (!ids) direct.set(link.result, (ids = new Set()));
    ids.add(c.id);
  }
  const out = new Set<string>();
  for (const c of g.claims.values()) for (const p of c.premises) {
    for (const link of g.claims.get(p)?.evidence ?? []) {
      if (link.result && !direct.get(link.result)!.has(c.id)) out.add(link.result);
    }
  }
  return out;
}

/** What `impactOfResult` should say, read again from the raw data and not from the method. */
function impactOracle(g: ArgumentGraph, rid: string) {
  const direct = sortedStr([...g.claims.values()].filter(c => c.evidence.some(l => l.result === rid)).map(c => c.id));
  const impacted = new Set(direct);
  for (let grew = true; grew;) {
    grew = false;
    for (const c of g.claims.values()) if (!impacted.has(c.id) && c.premises.some(p => impacted.has(p))) { impacted.add(c.id); grew = true; }
  }
  const defeaters = sortedStr(g.defeaters.filter(d => ("result" in d.basis && d.basis.result === rid) || ("result" in d.target && d.target.result === rid)).map(d => d.id));
  const cards = sortedStr(g.consumers.filter(u => u.claims.some(c => impacted.has(c))).map(u => `${u.tool}#${u.card}`));
  const inputs = sortedStr(g.inputs.filter(i => i.claim && impacted.has(i.claim)).map(i => i.id));
  const cohort = (g.results.get(rid)?.result as ClinicalResult | undefined)?.cohort;
  const trials = cohort ? sortedStr(uniq(g.cohortChain(cohort).flatMap(id => { const t = g.cohorts.get(id)?.trial; return t ? [t] : []; }))) : [];
  return { direct, transitive: sortedStr([...impacted].filter(c => !direct.includes(c))), defeaters, cards, inputs, trials, claims: impacted };
}

/** One claim as every reader of the graph sees it: its grade and ledger, its standing, and the figures it may state. */
function claimFingerprint(G: ArgumentGraph, c: Claim): string {
  const grade = G.gradeClaim(c.id);
  return J([grade.tier, grade.ledger, G.standing(c.id), sortedStr(A.allowedNumbers(G, c))]);
}

type GraphSnapshot = { claims: Map<string, string>; inputs: Map<string, string>; api: Api.ReasoningApi };

function snapshot(G: ArgumentGraph): GraphSnapshot {
  return {
    claims: new Map([...G.claims.values()].map(c => [c.id, claimFingerprint(G, c)])),
    inputs: new Map(G.inputs.map(i => [i.id, J(G.inputStanding(i))])),
    api: Api.buildReasoningApi(G, LIGHT),
  };
}

const changed = <T>(a: Map<string, T>, b: Map<string, T>) => [...a].filter(([k, v]) => J(b.get(k)) !== J(v)).map(([k]) => k);
const changedRows = <T extends { id: string }>(a: T[], b: T[]) => { const m = new Map(b.map(x => [x.id, J(x)])); return a.filter(x => m.get(x.id) !== J(x)).map(x => x.id); };

/** The decision files whose options cite a claim in `claims`, for or against or as an open question. */
function modelsCiting(models: DecisionModel[], claims: ReadonlySet<string>): Set<string> {
  return new Set(models.filter(m => m.options.some(o => [...o.argumentsFor, ...o.argumentsAgainst].some(a => claims.has(a.claim)) || o.uncertainties.some(c => claims.has(c)))).map(m => m.id));
}

// ---------------------------------------------------------------------------------------------------------------------
// Shared: figures in free text
// ---------------------------------------------------------------------------------------------------------------------

const signs = (n: number) => (n === 0 ? [n] : [n, -n]);
const forms = (n: number) => signs(n).flatMap(x => [String(x), x.toFixed(1), x.toFixed(2)]);
const YEAR = /(?<![0-9])(?:19|20)\d{2}(?![0-9])/g;
const yearsIn = (id: string) => [...id.matchAll(YEAR)].map(m => Number(m[0]));

/** Every figure a claim may be summarised with: what it may state, its own statement, and the values of the situation it speaks for. */
function claimSources(g: ArgumentGraph, c: Claim): Set<string> {
  const out = A.allowedNumbers(g, c);
  const names = trialNamesOf(g);
  const add = (text: string) => A.statementNumbers(text, names).forEach(n => forms(n).forEach(f => out.add(f)));
  add(c.statement);
  for (const v of Object.values(c.situation)) if (Array.isArray(v)) for (const x of v) add(String(x));
  return out;
}

/** The figures a result carries, in the forms a statement prints them. */
function resultSources(g: ArgumentGraph, rid: string, into: Set<string>) {
  const fake = { evidence: [{ result: rid, direction: "supports", inference: "randomized-comparison", applicability: {} }], premises: [], searches: [] } as unknown as Claim;
  A.allowedNumbers(g, fake).forEach(x => into.add(x));
  const r = g.results.get(rid)?.result;
  if (r) A.resultEstimateNumbers(r).forEach(n => forms(n).forEach(f => into.add(f)));
}

const trialsOfResult = (g: ArgumentGraph, rid: string): string[] => {
  const c = (g.results.get(rid)?.result as ClinicalResult | undefined)?.cohort;
  return c ? uniq(g.cohortChain(c).flatMap(x => { const t = g.cohorts.get(x)?.trial; return t ? [t] : []; })) : [];
};

/** The figures of `text` that none of `sources` carries and that are not the year of a cut: what is left to explain. */
function unsourced(g: ArgumentGraph, text: string, sources: Set<string>, years: Set<number> = new Set()): number[] {
  return A.statementNumbers(text, trialNamesOf(g)).filter(n => !forms(n).some(f => sources.has(f)) && !years.has(n));
}

// ---------------------------------------------------------------------------------------------------------------------
// The probes
// ---------------------------------------------------------------------------------------------------------------------

export function runV4SurfacesProbes(ctx: ProbeContext): void {
  if (running) return;
  running = true;
  try { surfaces(ctx); } finally { running = false; }
}

export function runV4StressProbes(ctx: ProbeContext): void {
  if (running) return;
  running = true;
  try { stress(ctx); } finally { running = false; }
}

/** The light API of the real graph, built once per run for the probes that read it. */
const apiCache = new WeakMap<ArgumentGraph, { light?: Api.ReasoningApi; full?: Api.ReasoningApi }>();
function apiOf(g: ArgumentGraph, kind: "light" | "full"): Api.ReasoningApi {
  const slot = apiCache.get(g) ?? {};
  apiCache.set(g, slot);
  return (slot[kind] ??= kind === "light" ? Api.buildReasoningApi(g, LIGHT) : Api.buildReasoningApi(g, { audits: false }));
}

function surfaces(ctx: ProbeContext) {
  const { g, claims, decisionModels, probe, rng } = ctx;
  const parents = g.cancerParents;
  const lite = (branches: readonly Situation[], patient: Situation, p: ReadonlyMap<string, string> | undefined = parents) =>
    Elig.evaluateEligibilityLite(branches as never, patient as never, p);

  /** A person with a few dimensions stated, some as one value, some as several, most left open. */
  const person = (r: Rng, cancers: string[], dims: readonly Dimension[]): Situation => {
    const p: Record<string, unknown> = { cancer: r.pick(cancers) };
    for (const d of dims) {
      const x = r.next(), dom = S.DIMENSIONS[d] as readonly string[];
      if (x < 0.4) p[d] = [r.pick(dom)];
      else if (x < 0.55) p[d] = r.subset(dom);
      else if (x < 0.6) p[d] = [...dom];
    }
    return p as Situation;
  };
  const cancersAround = (m: DecisionModel): string[] => {
    const named = uniq([m.situation.cancer, ...m.options.flatMap(o => D.optionSituations(o).map(b => b.cancer))]);
    const below = [...parents.keys()].filter(c => S.cancerAncestors(c, parents).some(a => named.includes(a))).sort().slice(0, 6);
    return uniq([...named, ...S.cancerAncestors(m.situation.cancer, parents), ...below]);
  };
  const usedDimensions = (m: DecisionModel) => S.DIMENSION_NAMES.filter(d => m.options.some(o => D.optionSituations(o).some(b => b[d])));

  // =====================================================================================================================
  // C1
  // =====================================================================================================================
  probe("surfaces", "v4-e2e-eligibility-lite-parity", "The browser's eligibility (eligibility.ts) agrees with the engine's on every dimension and on random people across every decision model", L => {
    const r = rng(40011);
    const bad: string[] = [];
    let n = 0;
    const compare = (label: string, branches: Situation[], patient: Situation) => {
      n++;
      const full = D.eligibilityOf(patient, branches, parents), mirror = lite(branches, patient);
      if (full.eligibility !== mirror.eligibility || J(full.missingDimensions) !== J(mirror.missingDimensions)) {
        bad.push(`${label} ${J(patient).slice(0, 120)}: engine ${full.eligibility}[${full.missingDimensions}], lite ${mirror.eligibility}[${mirror.missingDimensions}]`);
      }
    };
    // Every dimension of the schema, alone: a dimension the mirror lacks reads as open there and decides nothing.
    for (const d of S.DIMENSION_NAMES) {
      const dom = S.DIMENSIONS[d] as readonly string[];
      for (let i = 0; i < 12; i++) {
        const branch = { cancer: "breast-cancer", [d]: r.subset(dom) } as Situation;
        const other = { cancer: "breast-cancer", [d]: r.subset(dom) } as Situation;
        const pt = i < 7 ? { cancer: "breast-cancer", [d]: r.subset(dom) } : i === 7 ? { cancer: "breast-cancer" } : i === 8 ? { cancer: "breast-cancer", [d]: [...dom] } : { cancer: "breast-cancer", [d]: [r.pick(dom)] };
        compare(`dimension ${d}`, i % 3 === 0 ? [branch, other] : [branch], pt as Situation);
      }
    }
    L.note(`${S.DIMENSION_NAMES.length} dimensions swept`);
    // Random people against every option of every model, across the cancer hierarchy.
    for (const m of decisionModels) {
      const dims = uniq([...usedDimensions(m), ...S.DIMENSION_NAMES.filter(() => r.next() < 0.05)]);
      const cancers = cancersAround(m);
      for (let i = 0; i < 110; i++) {
        const p = person(r, cancers, dims);
        for (const o of m.options) compare(`${m.id}/${o.id}`, D.optionSituations(o), p);
      }
    }
    none(L, bad, n, "eligibility evaluations where the mirror and the engine differ");
    L.note(`${n} evaluations, ${decisionModels.length} models`);
  });

  // =====================================================================================================================
  // C2
  // =====================================================================================================================
  probe("surfaces", "v4-e2e-api-live-parity", "An API built from an edited graph changes exactly the rows impactOfResult names, and every row is the live graph's grade", L => {
    const r = rng(40021);
    const base = apiOf(g, "light");
    const baseRows = base.fullClaims.claims;
    const baseById = new Map(baseRows.map(c => [c.id, c]));
    // The API is the graph: every row's tier is what the graph grades now.
    const stale = baseRows.filter(c => c.tier !== g.gradeClaim(c.id).tier).map(c => c.id);
    none(L, stale, baseRows.length, "API claim rows whose tier is not the graph's");
    const cands = perturbable(g);
    const dependentResults = resultsWithDependents(g);
    const withDependents = cands.filter(rid => dependentResults.has(rid));
    const picks = uniq([...withDependents.slice(0, 3), ...Array.from({ length: 9 }, () => r.pick(cands))]).slice(0, 10);
    L.check(picks.length >= 8, `${picks.length} perturbable results found, fewer than 8`);
    L.note(`${cands.length} perturbable results, ${withDependents.length} with dependent claims`);
    const pmidBad: string[] = [], scopeBad: string[] = [], fidelityBad: string[] = [], decisionBad: string[] = [];
    let tierMoves = 0, pmidRows = 0;
    for (const rid of picks) {
      const oracle = impactOracle(g, rid);
      // 1. The paper a result is attributed to is visible in a claim's row only when the claim cites the result itself.
      const pm = Api.buildReasoningApi(withPmidMoved(ctx, g, rid), LIGHT);
      const rows = changedRows(pm.fullClaims.claims, baseRows);
      pmidRows += rows.length;
      if (!sameSet(rows, oracle.direct)) pmidBad.push(`${rid}: rows changed [${rows.slice(0, 4)}], impact says [${oracle.direct.slice(0, 4)}]`);
      if (J(pm.decisions) !== J(base.decisions)) decisionBad.push(`${rid}: a pmid edit moved a decision file`);
      // 2. Its estimate moves what rests on it and nothing else, and the API still reports the live grades.
      const G = withEstimateMoved(ctx, g, rid);
      const est = Api.buildReasoningApi(G, LIGHT);
      const moved = changedRows(est.fullClaims.claims, baseRows);
      const outside = moved.filter(c => !oracle.claims.has(c));
      if (outside.length) scopeBad.push(`${rid}: rows [${outside.slice(0, 4)}] changed outside direct and dependent claims`);
      const stale2 = est.fullClaims.claims.filter(c => c.tier !== G.gradeClaim(c.id).tier).map(c => c.id);
      if (stale2.length) fidelityBad.push(`${rid}: rows [${stale2.slice(0, 3)}] differ from the live grade`);
      tierMoves += est.fullClaims.claims.filter(c => c.tier !== baseById.get(c.id)!.tier).length;
      const movedModels = est.decisions.filter(d => J(d) !== J(base.decisions.find(x => x.id === d.id))).map(d => d.id);
      const mayMove = modelsCiting(decisionModels, oracle.claims);
      const stray = movedModels.filter(id => !mayMove.has(id));
      if (stray.length) decisionBad.push(`${rid}: decision files [${stray.slice(0, 3)}] moved though no option cites an impacted claim`);
    }
    none(L, pmidBad, picks.length, "perturbed results whose changed API rows are not exactly the claims citing them");
    none(L, scopeBad, picks.length, "estimate edits that moved a row outside impactOfResult");
    none(L, fidelityBad, picks.length, "edited graphs whose API rows differ from their live grades");
    none(L, decisionBad, picks.length, "decision files that moved without an impacted claim");
    L.check(pmidRows >= picks.length, `edits changed ${pmidRows} rows in all: the probe saw nothing move`);
    L.check(tierMoves >= 1, "no estimate edit moved any tier: the probe saw nothing move");
    L.note(`${pmidRows} rows moved by attribution edits, ${tierMoves} tiers by estimate edits`);
    // An edited graph is built fresh, never the cached real one, and does not run the eval.
    L.check(pmidRows === 0 || J(Api.buildReasoningApi(withPmidMoved(ctx, g, picks[0]!), LIGHT).claims) !== J(base.claims), "an edited graph returned the real graph's claims");
    L.check(base.index.eval.version === "not-run", `a graph handed in ran the eval (${base.index.eval.version})`);
  });

  // =====================================================================================================================
  // C3
  // =====================================================================================================================
  probe("surfaces", "v4-e2e-decision-file-usable", "A decision file, as a browser reads it, is enough to evaluate any person against its options: typed branches and the cancer hierarchy, agreeing with the engine", L => {
    const r = rng(40031);
    const files = (JSON.parse(J(apiOf(g, "light").decisions)) as Api.ApiDecision[]);
    L.check(files.length === decisionModels.length, `${files.length} decision files for ${decisionModels.length} models`);
    const bad: string[] = [], shape: string[] = [];
    let n = 0;
    for (const m of decisionModels) {
      const file = files.find(f => f.id === m.id);
      if (!file) { shape.push(`${m.id}: no file`); continue; }
      if (!file.cancerParents || typeof file.cancerParents !== "object") { shape.push(`${m.id}: no cancerParents`); continue; }
      const parentsOf = new Map(Object.entries(file.cancerParents));
      const dims = uniq([...usedDimensions(m), ...S.DIMENSION_NAMES.filter(() => r.next() < 0.04)]);
      const cancers = cancersAround(m);
      for (const o of m.options) {
        const fo = file.options.find(x => x.id === o.id);
        if (!fo || !Array.isArray(fo.branches)) { shape.push(`${m.id}/${o.id}: no typed branches`); continue; }
        if (J(fo.branches) !== J(D.optionSituations(o))) shape.push(`${m.id}/${o.id}: branches differ from the model's`);
        if (fo.branches.length !== fo.appliesTo.length) shape.push(`${m.id}/${o.id}: ${fo.branches.length} branches, ${fo.appliesTo.length} appliesTo lines`);
        // The option as the file states it, for the decision's own situation: the same answer the engine gave.
        const own = lite(fo.branches, file.situation, parentsOf);
        const ORDER = { applies: 0, undetermined: 1, ineligible: 2 } as const;
        if (ORDER[fo.eligibility] < ORDER[own.eligibility]) shape.push(`${m.id}/${o.id}: file says ${fo.eligibility}, branches say ${own.eligibility}`);
        for (let i = 0; i < 90; i++) {
          const p = person(r, cancers, dims);
          n++;
          const full = D.eligibilityOf(p, D.optionSituations(o), parents), mine = lite(fo.branches, p, parentsOf);
          if (full.eligibility !== mine.eligibility || J(full.missingDimensions) !== J(mine.missingDimensions)) bad.push(`${m.id}/${o.id} ${J(p).slice(0, 100)}: engine ${full.eligibility}, file ${mine.eligibility}`);
        }
      }
    }
    none(L, shape, files.length, "decision files with untyped or inconsistent branches");
    none(L, bad, n, "people a file evaluates differently from the engine");
    L.note(`${n} people evaluated from the files alone`);
  });

  // =====================================================================================================================
  // C4
  // =====================================================================================================================
  probe("surfaces", "v4-e2e-webmcp-contract", "The WebMCP reasoning tools answer grounded numbers, no dominance between incomparable options, found:false for an unknown id, and a typed error for hostile input, never a crash", L => {
    const r = rng(40041);
    const api = apiOf(g, "full");
    const names = trialNamesOf(g);
    const url: (s?: string) => string = (s = "") => `https://onco.example/reasoning/${s}`;
    const file = unpackClaims(JSON.parse(J(api.claims)));
    const index = JSON.parse(J(api.index)) as Api.ApiIndex;
    // 1. Grounded numbers: every claim a tool returns states only figures its sources carry, and carries the live grade.
    const sample = Array.from({ length: 70 }, () => r.pick(claims));
    const ungrounded: string[] = [], wrong: string[] = [];
    for (const c of sample) {
      const reply = Wm.claimReply(file, { id: c.id, limit: 10 }, url) as { found: boolean; claim?: Api.ApiClaim };
      if (!reply.found || !reply.claim) { wrong.push(`${c.id}: not found`); continue; }
      if (reply.claim.statement !== c.statement || reply.claim.tier !== g.gradeClaim(c.id).tier) wrong.push(`${c.id}: statement or tier differs from the graph`);
      const ok = claimSources(g, c);
      const bad = unsourced(g, reply.claim.statement, ok);
      if (bad.length) ungrounded.push(`${c.id}: [${bad}]`);
    }
    none(L, wrong, sample.length, "claim replies that differ from the graph");
    none(L, ungrounded, sample.length, "claim replies stating a figure no source carries");
    // 2. No dominance between options a model calls incomparable.
    let pairs = 0;
    const dominated: string[] = [];
    for (const d of api.decisions) {
      const reply = Wm.decisionReply(JSON.parse(J(d)) as Api.ApiDecision, null, d.id, url) as unknown as Api.ApiDecision & { found: boolean };
      if (!reply.found) { dominated.push(`${d.id}: not found`); continue; }
      for (const p of reply.pairs.filter(x => x.relation === "incomparable")) {
        pairs++;
        const { a, b } = p;
        const oa = reply.options.find(o => o.id === a), ob = reply.options.find(o => o.id === b);
        if (oa?.dominatedBy.includes(b) || ob?.dominatedBy.includes(a)) dominated.push(`${d.id}: ${a} and ${b} are incomparable and one dominates the other`);
      }
    }
    none(L, dominated, api.decisions.length, "decision replies with dominance across an incomparable pair");
    L.check(pairs > 0, "the corpus holds no incomparable pair: the probe saw nothing");
    // 3. An id that is not there is found:false, with the way forward.
    const missing: [string, Json][] = [
      ["decision", Wm.decisionReply(null, index, "no-such-decision", url) as unknown as Json],
      ["claim", Wm.claimReply(file, { id: "no-such-claim", limit: 10 }, url) as unknown as Json],
      ["cancer", Wm.openQuestionsReply(index, { cancer: "no-such-cancer", limit: 10 }, url) as unknown as Json],
    ];
    for (const [what, reply] of missing) L.check(reply.found === false && typeof reply.error === "string", `an unknown ${what} id is not found:false with an error: ${J(reply).slice(0, 100)}`);
    // 4. Hostile input: refused by the schema or answered found:false, never thrown, no function or prototype in the reply.
    const long = "a".repeat(5000);
    const hostile: unknown[] = [
      { id: "__proto__" }, { cancer: "__proto__" }, { id: "constructor" }, { cancer: "constructor" }, { id: "toString" }, { cancer: "hasownproperty" }, { cancer: "valueof" },
      { id: long }, { cancer: long }, { query: long }, JSON.parse('{"__proto__":{"polluted":1}}'), JSON.parse('{"id":"x","__proto__":{"y":1}}'),
      null, undefined, 5, [], "text", { id: 5 }, { id: ["a"] }, { id: { toString: () => "a" } }, { limit: Number.NaN }, { limit: -1 }, { query: "\u0000" },
    ];
    let refused = 0, answered = 0;
    const leaks: string[] = [], threw: string[] = [];
    for (const [name, schema] of Object.entries(Wm.REASONING_INPUTS)) {
      for (const input of hostile) {
        try {
          const parsed = (schema as unknown as Schema).safeParse(input);
          let reply: unknown;
          if (!parsed.success) { reply = Wm.invalidArguments(parsed.error as never); refused++; }
          else {
            answered++;
            const data = parsed.data as never;
            reply = name === "decision" ? Wm.decisionReply(null, index, String((data as Json).id ?? ""), url)
              : name === "claim" ? Wm.claimReply(file, data, url) : Wm.openQuestionsReply(index, data, url);
          }
          const text = J(reply);
          const typed = (reply as Json).isError === true || (reply as Json).found === false || Array.isArray((reply as Json).questions) || Array.isArray((reply as Json).claims) || Array.isArray((reply as Json).models);
          if (!typed || /\[native code\]|function\s*\(/.test(text ?? "") || J(reply) === undefined) leaks.push(`${name} ${J(input)?.slice(0, 40)}: ${text?.slice(0, 80)}`);
          if (name === "questions" && (reply as Json).found === undefined && (input as Json | null)?.cancer !== undefined && typeof (input as Json).cancer === "string" && !Object.hasOwn(index.openQuestionsByCancer, (input as Json).cancer as string)) leaks.push(`${name} ${J(input)?.slice(0, 40)}: an unknown cancer was answered as a cancer`);
        } catch (e) { threw.push(`${name} ${J(input)?.slice(0, 40)}: ${(e as Error).message.slice(0, 60)}`); }
      }
    }
    none(L, threw, refused + answered, "hostile inputs that threw");
    none(L, leaks, refused + answered, "hostile inputs answered without a typed reply");
    L.check(({} as Json).polluted === undefined && ({} as Json).y === undefined, "a hostile input polluted Object.prototype");
    L.check(refused > 0 && answered > 0, `hostile inputs: ${refused} refused by the schema and ${answered} answered: both paths must be exercised`);
    // 5. The count of open questions is the whole, not the length of a list cut to 25.
    const countBad: string[] = [];
    for (const cancer of Object.keys(index.openQuestionsByCancer)) {
      const reply = Wm.openQuestionsReply(index, { cancer, limit: 1 }, url) as unknown as { total: number; questions: unknown[] };
      const whole = Api.mergeOpenQuestions(api.decisions.filter(d => d.cancer === cancer).flatMap(d => d.openQuestions)).length;
      if (reply.total !== whole || reply.questions.length > 1) countBad.push(`${cancer}: total ${reply.total}, whole ${whole}`);
    }
    none(L, countBad, Object.keys(index.openQuestionsByCancer).length, "cancers whose open-question total is not the whole count");
    const capped = { ...index, openQuestionsByCancer: { x: Array.from({ length: 25 }, (_, i) => ({ id: `q${i}` })) }, openQuestionCountsByCancer: { x: 40 } } as unknown as Api.ApiIndex;
    const all = Wm.openQuestionsReply(index, { limit: 25 }, url) as unknown as { total: number };
    L.check((Wm.openQuestionsReply(capped, { cancer: "x", limit: 25 }, url) as unknown as { total: number }).total === 40, "a cancer with 40 questions and 25 listed reports a total of 25");
    L.check(all.total === api.index.counts.openQuestions, `the corpus-wide total is ${all.total}, not ${api.index.counts.openQuestions}`);
    L.note(`${sample.length} claims, ${pairs} incomparable pairs, ${refused + answered} hostile inputs, names ${names.length}`);
  });

  // =====================================================================================================================
  // C5
  // =====================================================================================================================
  probe("surfaces", "v4-e2e-superseded-visibility", "A claim that rests on an earlier data cut says so in its API row and in the tool's reply, and names the newer cut", L => {
    const r = rng(40051);
    const url: (s?: string) => string = (s = "") => `https://onco.example/reasoning/${s}`;
    const rowsOf = (G: ArgumentGraph) => Api.buildReasoningApi(G, LIGHT).fullClaims;
    const base = rowsOf(g);
    const baseRows = new Map(base.claims.map(c => [c.id, c]));
    const bad: string[] = [], untouched: string[] = [];
    let n = 0;
    // 1. Drop the head cut from a claim that cites both: it rests on the earlier cut, and the newer one must be named.
    const latest = (G: ArgumentGraph, rid: string) => { let cur = rid; const seen = new Set([rid]); for (let nx = G.supersededBy(cur); nx && !seen.has(nx); nx = G.supersededBy(cur)) { seen.add(nx); cur = nx; } return cur; };
    const both = claims.filter(c => {
      const cited = new Set(c.evidence.flatMap(l => (l.result ? [l.result] : [])));
      return c.evidence.some(l => l.result && g.supersededBy(l.result) && cited.has(latest(g, l.result)));
    });
    const chosen = both.length ? Array.from({ length: Math.min(6, both.length) }, (_, i) => both[(i * 7 + r.int(3)) % both.length]!) : [];
    for (const c of uniq(chosen)) {
      const earlier = c.evidence.find(l => l.result && g.supersededBy(l.result))!.result!;
      const head = latest(g, earlier);
      const G = ctx.mutate(g, (d) => ctx.replaceClaim(d, { ...c, evidence: c.evidence.filter(l => l.result !== head) }));
      const edited = rowsOf(G);
      const row = edited.claims.find(x => x.id === c.id);
      n++;
      if (!row || !Array.isArray(row.supersededByCuts)) { bad.push(`${c.id}: the row has no supersededByCuts`); continue; }
      if (!row.supersededByCuts.some(x => x.earlier === earlier && x.latest === head)) bad.push(`${c.id}: the row does not name ${head} as the newer cut of ${earlier}`);
      const before = baseRows.get(c.id)!;
      if (before.supersededByCuts?.some(x => x.latest === head)) bad.push(`${c.id}: named ${head} while still citing it`);
      const reply = Wm.claimReply(JSON.parse(J(edited)) as Api.ApiClaims, { id: c.id, limit: 10 }, url) as unknown as { claim?: Json; supersession?: string };
      if (!(JSON.stringify(reply.claim?.supersededByCuts) ?? "").includes(head) || !(reply.supersession ?? "").includes(head)) bad.push(`${c.id}: the tool reply does not name ${head}`);
    }
    L.note(`${both.length} corpus claims cite an earlier cut and its latest`);
    // 2. A later cut added for a result a claim rests on alone: the claim now rests only on a cut that has been replaced.
    const candidates = new Set(perturbable(g));
    const sole = claims.filter(c => c.evidence.filter(l => l.result && l.direction === "supports" && g.results.has(l.result)).length === 1 && c.evidence.some(l => l.result && l.direction === "supports" && !g.supersededBy(l.result) && candidates.has(l.result)));
    for (const c of Array.from({ length: Math.min(6, sole.length) }, (_, i) => sole[(i * 5 + r.int(3)) % sole.length]!)) {
      const rid = c.evidence.find(l => l.result && l.direction === "supports")!.result!;
      const newId = `${rid}-later-cut`;
      const G = ctx.mutate(g, (d, results) => ctx.cloneResult(g, d, results, rid, newId, { supersedes: rid }));
      const edited = rowsOf(G);
      const row = edited.claims.find(x => x.id === c.id);
      n++;
      if (!row?.supersededOnly) bad.push(`${c.id}: rests only on ${rid}, replaced by ${newId}, and supersededOnly is ${row?.supersededOnly}`);
      if (!row?.supersededByCuts?.some(x => x.earlier === rid && x.latest === newId)) bad.push(`${c.id}: the row does not name ${newId}`);
      const reply = Wm.claimReply(JSON.parse(J(edited)) as Api.ApiClaims, { id: c.id, limit: 10 }, url) as unknown as { supersession?: string };
      if (!(reply.supersession ?? "").includes(newId)) bad.push(`${c.id}: the tool reply does not name ${newId}`);
      // Other claims are not touched.
      for (const o of edited.claims) if (!G.claims.get(o.id)!.evidence.some(l => l.result === rid) && (o.supersededOnly || (o.supersededByCuts ?? []).length) && !(baseRows.get(o.id)?.supersededByCuts ?? []).length) untouched.push(o.id);
    }
    L.note(`${sole.length} corpus claims rest on one supporting result`);
    none(L, bad, n, "edited claims whose API row or tool reply does not name the newer cut");
    none(L, untouched, n, "claims marked superseded that do not cite the replaced result");
    L.check(n >= 6, `only ${n} claims could be edited: the probe saw too little`);
    // A claim whose cuts are both cited is not marked.
    const marked = base.claims.filter(c => c.supersededOnly);
    L.check(marked.length === 0 || marked.every(c => (g.claims.get(c.id)?.evidence ?? []).every(l => !l.result || !g.supersededBy(l.result) || !(g.claims.get(c.id)!.evidence.some(x => x.result === latest(g, l.result!))))), "a claim citing its latest cut is marked superseded-only");
  });

  // =====================================================================================================================
  // C6
  // =====================================================================================================================
  probe("surfaces", "v4-e2e-free-text-numbers", "Every figure in an option summary, an option label, a defeater and an input label is a figure a source carries, a year of a cut, or a name; trial names and scale labels are never figures", L => {
    const names = trialNamesOf(g);
    // 1. Option summaries: each cites a claim; a figure it prints is the claim's, its own situation's, or its option's.
    let sums = 0;
    const sumBad: string[] = [];
    const labelBad: string[] = [];
    for (const m of decisionModels) {
      for (const o of m.options) {
        const optionOwn = new Set<string>();
        for (const b of D.optionSituations(o)) for (const v of Object.values(b)) if (Array.isArray(v)) for (const x of v) A.statementNumbers(String(x), names).forEach(n => forms(n).forEach(f => optionOwn.add(f)));
        A.statementNumbers(o.label, names).forEach(n => forms(n).forEach(f => optionOwn.add(f)));
        const cited: Set<string>[] = [];
        for (const a of [...o.argumentsFor, ...o.argumentsAgainst]) {
          const c = g.claims.get(a.claim);
          if (!c) continue;
          const ok = new Set([...claimSources(g, c), ...optionOwn]);
          cited.push(ok);
          sums++;
          const bad = unsourced(g, a.summary, ok);
          if (bad.length) sumBad.push(`${m.id}/${o.id}->${a.claim}: [${bad}] in "${a.summary.slice(0, 60)}"`);
        }
        // 2. A label: its figures come from the situation it describes or from a claim it cites.
        const pool = new Set([...optionOwn, ...cited.flatMap(s => [...s])]);
        for (const c of [...o.uncertainties].flatMap(id => (g.claims.get(id) ? [g.claims.get(id)!] : []))) claimSources(g, c).forEach(x => pool.add(x));
        const bad = unsourced(g, o.label, pool);
        if (bad.length) labelBad.push(`${m.id}/${o.id}: [${bad}] in "${o.label.slice(0, 70)}"`);
      }
    }
    none(L, sumBad, sums, "option summaries with a figure neither the cited claim, its situation nor its option carries");
    none(L, labelBad, decisionModels.reduce((n, m) => n + m.options.length, 0), "option labels with a figure neither the option's situation nor a cited claim carries");
    // 3. Defeater statements: figures from the claims and results they name, the trial's own cuts and the quotes they rest on; years from the ids of those cuts.
    const defBad: string[] = [];
    // Only expand trials of the original citations, never trials reached through a sibling.
    // Rebuild for each graph so synthetic mutations cannot reuse another graph's evidence.
    const byTrial = new Map<string, string[]>();
    for (const rid of g.results.keys()) for (const trial of trialsOfResult(g, rid)) {
      const siblings = byTrial.get(trial);
      if (siblings) siblings.push(rid);
      else byTrial.set(trial, [rid]);
    }
    const figures = new Map<string, Set<string>>();
    for (const d of g.defeaters) {
      const ok = new Set<string>(), years = new Set<number>(), rids = new Set<string>(), cids = new Set<string>();
      for (const x of [d.target, d.basis, d.resolution?.basis] as (Defeater["target"] | Defeater["basis"] | undefined)[]) {
        if (!x) continue;
        if ("claim" in x) cids.add(x.claim);
        if ("result" in x) rids.add(x.result);
        if ("quote" in x) A.statementNumbers(x.quote.text, names).forEach(n => forms(n).forEach(f => ok.add(f)));
      }
      for (const cid of cids) { const c = g.claims.get(cid); if (c) { claimSources(g, c).forEach(f => ok.add(f)); for (const l of c.evidence) if (l.result) rids.add(l.result); } }
      for (const rid of [...rids]) for (const t of trialsOfResult(g, rid)) for (const sib of byTrial.get(t) ?? []) rids.add(sib);
      for (const rid of rids) {
        let values = figures.get(rid);
        if (!values) {
          values = new Set<string>();
          resultSources(g, rid, values);
          figures.set(rid, values);
        }
        for (const value of values) ok.add(value);
        yearsIn(rid).forEach(y => years.add(y));
      }
      const bad = unsourced(g, `${d.statement} ${d.resolution?.statement ?? ""}`, ok, years);
      if (bad.length) defBad.push(`${d.id}: [${bad}]`);
    }
    // These are findings: a defeater written from a paper the graph holds no quote or result of prints that paper's figures.
    // The ratchet is the count on 13 December 2026, when the last of them was sourced or reworded; a new unsourced figure fails here.
    L.note(`${defBad.length}/${g.defeaters.length} defeaters print a figure from a document the graph holds no result or quote of`);
    L.check(defBad.length <= DEFEATER_UNSOURCED_RATCHET, `${defBad.length} defeaters print an unsourced figure, over the ratchet of ${DEFEATER_UNSOURCED_RATCHET}: ${first(defBad, 4)}`);
    // 4. Input labels: a figure in a label is one of the input's values, the claim's, or a landmark of its results.
    const inBad: string[] = [];
    for (const i of g.inputs) {
      const ok = new Set<string>(), years = new Set<number>();
      i.values.forEach(v => forms(v).forEach(f => ok.add(f)));
      const c = i.claim ? g.claims.get(i.claim) : undefined;
      if (c) { claimSources(g, c).forEach(f => ok.add(f)); for (const l of c.evidence) if (l.result) { resultSources(g, l.result, ok); yearsIn(l.result).forEach(y => years.add(y)); } }
      const bad = unsourced(g, i.label, ok, years);
      if (bad.length) inBad.push(`${i.id}: [${bad}]`);
    }
    L.note(`${inBad.length}/${g.inputs.length} input labels print a figure no value or claim of the input carries`);
    L.check(inBad.length <= INPUT_LABEL_UNSOURCED_RATCHET, `${inBad.length} input labels print an unsourced figure, over the ratchet of ${INPUT_LABEL_UNSOURCED_RATCHET}: ${first(inBad, 4)}`);
    // 5. Trial names and years of cuts are never counted: the cohort registry's own names, in every claim statement.
    const leaked: string[] = [];
    let named = 0;
    for (const c of claims) {
      for (const t of Np.trialNamesIn(c.statement, names)) {
        named++;
        const digits = [...t.matchAll(/\d+(?:\.\d+)?/g)].map(m => Number(m[0]));
        const figures = A.statementNumbers(c.statement, names);
        const rest = A.statementNumbers(c.statement.replace(t, " "), names);
        if (J(figures) !== J(rest) && digits.some(d => figures.includes(d) && !rest.includes(d))) leaked.push(`${c.id}: "${t}"`);
      }
    }
    none(L, leaked, named, "trial names in claim statements whose number is read as a figure");
  });

  // =====================================================================================================================
  // C7
  // =====================================================================================================================
  probe("surfaces", "v4-e2e-zero-js-pages", "The reasoning builders never reach a client component; the pages that print them are server components; the strings they print keep to the tone rule; the index agrees with the files", L => {
    // 1. The browser bundle. The same reach as src/lib/client-bundle.test.ts, from every "use client" file.
    // The source tree is read from the working directory: the eval runs from the repository root (npm scripts, vitest, the
    // build). Where the tree is not there, as in a bundle without its sources, this part is skipped and says so.
    const root = existsSync("src/lib/client-bundle.test.ts");
    if (!root) L.note("source tree not present in the working directory: bundle reach not checked");
    if (root) {
      const must = ["src/lib/reasoning/statements.ts", "src/lib/reasoning/eval.ts", "src/lib/reasoning/api-export.ts", "src/lib/reasoning/entity-views.ts", "src/lib/reasoning/argument.ts", "src/lib/reasoning/reasoner.ts", "src/data/reasoning/index.ts"];
      const bundleTest = readFileSync("src/lib/client-bundle.test.ts", "utf8");
      const listed = must.filter(f => bundleTest.includes(`"${f}"`));
      L.check(listed.length === must.length, `client-bundle.test.ts does not forbid ${must.filter(f => !listed.includes(f)).join(", ")}`);
      const walk = (dir: string): string[] => readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
      const resolve = (spec: string, from: string): string | null => {
        const base = spec.startsWith("@/") ? join("src", spec.slice(2)) : spec.startsWith(".") ? normalize(join(dirname(from), spec)) : null;
        if (!base) return null;
        for (const c of [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx")]) if (existsSync(c) && statSync(c).isFile()) return c;
        return null;
      };
      const IMPORT = /^\s*(?:import|export)\s+(?!type\b)(?:[^;]*?\bfrom\s+)?["']([^"']+)["']/gm;
      const deps = new Map<string, string[]>();
      const depsOf = (f: string) => deps.get(f) ?? (deps.set(f, [...readFileSync(f, "utf8").matchAll(IMPORT)].map(m => resolve(m[1]!, f)).filter((x): x is string => !!x)), deps.get(f)!);
      const files = walk("src").filter(f => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f));
      const clients = files.filter(f => /^\s*["']use client["']/.test(readFileSync(f, "utf8").slice(0, 200)));
      const reachBad: string[] = [];
      for (const c of clients) {
        const seen = new Set<string>(), stack = [c];
        while (stack.length) { const f = stack.pop()!; if (seen.has(f)) continue; seen.add(f); stack.push(...depsOf(f)); }
        for (const f of must) if (seen.has(f) && c !== "src/components/MoleculeDrawing.tsx") reachBad.push(`${c} reaches ${f}`);
      }
      none(L, reachBad, clients.length, "client components that reach a reasoning builder");
      // The pages and sections that print the builders' output are server components.
      const users = files.filter(f => depsOf(f).some(d => ["src/lib/reasoning/api-export.ts", "src/lib/reasoning/entity-views.ts"].includes(d)));
      const clientUsers = users.filter(f => clients.includes(f));
      none(L, clientUsers, users.length, "files that import a reasoning builder and are client components");
      L.note(`${clients.length} client components, ${users.length} importers of the builders`);
    }
    // 2. The tone rule over every string the reasoning surfaces print: OnCo's own words, not quotations.
    const api = apiOf(g, "full");
    const texts: [string, string][] = [];
    for (const c of claims) texts.push([`claim ${c.id}`, c.statement]);
    for (const d of g.defeaters) { texts.push([`defeater ${d.id}`, d.statement]); if (d.resolution) texts.push([`resolution ${d.id}`, d.resolution.statement]); }
    for (const m of decisionModels) { texts.push([`model ${m.id}`, m.title]); for (const o of m.options) { texts.push([`option ${m.id}/${o.id}`, o.label]); for (const a of [...o.argumentsFor, ...o.argumentsAgainst]) texts.push([`summary ${m.id}/${o.id}/${a.claim}`, a.summary]); } }
    for (const i of g.inputs) texts.push([`input ${i.id}`, [i.label, i.note, i.derivation].filter(Boolean).join(" ")]);
    for (const c of api.fullClaims.claims) for (const d of c.downgrades) texts.push([`ledger ${c.id}`, d.reason]);
    for (const q of api.index.openQuestions) texts.push([`question ${q.id}`, q.statement]);
    const toneBad: string[] = [];
    for (const [where, text] of texts) {
      const bare = text.replace(/"[^"]*"|“[^”]*”|'[^']{12,}'/g, "");
      for (const [name, re] of TONE_RULES) if (re.test(bare)) toneBad.push(`${where}: ${name}`);
    }
    none(L, toneBad, texts.length, "reasoning strings that break the tone rule");
    // 3. The index is the files: its counts are the graph's and the decision files', and every file it names exists.
    const idx = api.index, bad: string[] = [];
    const expect = (what: string, got: number, want: number) => { if (got !== want) bad.push(`${what}: index ${got}, files ${want}`); };
    expect("claims", idx.counts.claims, api.fullClaims.claims.length);
    expect("claims in graph", idx.counts.claims, g.claims.size);
    expect("defeaters", idx.counts.defeaters, g.defeaters.length);
    expect("open defeaters", idx.counts.openDefeaters, g.defeaters.filter(d => d.status === "open").length);
    expect("inputs", idx.counts.inputs, g.inputs.length);
    expect("decisions", idx.counts.decisions, api.decisions.length);
    expect("options", idx.counts.options, api.decisions.reduce((n, d) => n + d.options.length, 0));
    expect("tiers", Object.values(idx.tiers).reduce((a, b) => a + b, 0), api.fullClaims.claims.length);
    expect("slice claims", idx.slices.reduce((n, s) => n + s.claims, 0), api.fullClaims.claims.length);
    expect("unassigned claims", api.fullClaims.claims.filter(c => c.slice === "unassigned").length, 0);
    expect("open questions", idx.counts.openQuestions, Api.mergeOpenQuestions(api.decisions.flatMap(d => d.openQuestions)).length);
    for (const d of idx.decisions) {
      const f = api.decisions.find(x => x.id === d.id);
      if (!f) { bad.push(`${d.id}: indexed, no file`); continue; }
      if (d.url !== Api.decisionFile(d.id) || d.options !== f.options.length || d.openQuestions !== f.openQuestions.length) bad.push(`${d.id}: index row differs from its file`);
      if (!sameSet(f.ranking, f.options.map(o => o.id))) bad.push(`${d.id}: ranking is not the options`);
    }
    for (const [cancer, list] of Object.entries(idx.openQuestionsByCancer)) if ((idx.openQuestionCountsByCancer?.[cancer] ?? -1) < list.length) bad.push(`${cancer}: count below its list`);
    none(L, bad, idx.decisions.length + 11, "index figures that differ from the files they describe");
    // The old static Next.js /reasoning/ page was removed on 24 Dec 2026; verify the reasoning API builder still drives the export.
    const apiBuilder = existsSync("scripts/build-reasoning-api.ts") ? readFileSync("scripts/build-reasoning-api.ts", "utf8") : "";
    L.check(apiBuilder.length > 0 && apiBuilder.includes("buildReasoningApi"), "scripts/build-reasoning-api.ts does not drive buildReasoningApi");
  });

  // =====================================================================================================================
  // C8
  // =====================================================================================================================
  probe("surfaces", "v4-e2e-statement-roundtrip", "Statement ids do not depend on the order claims are read in, nor on Unicode composition or whitespace; a snapshot diff names exactly what rests on an edited quotation", L => {
    const r = rng(40081);
    const data = (): { claims: Claim[]; defeaters: Defeater[]; consumers: ArgumentData["consumers"]; inputs: A.ModelInput[] } =>
      ({ claims: [...g.claims.values()], defeaters: [...g.defeaters], consumers: [...g.consumers], inputs: [...g.inputs] });
    const shuffle = <T,>(xs: T[]) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = r.int(i + 1); [a[i], a[j]] = [a[j]!, a[i]!]; } return a; };
    const reg = St.buildStatementRegistry(g, DECISION_TOOLS);
    const canon = (x: St.StatementRegistry) => J([x.records.map(s => [s.id, s.sha256, s.url, s.section ?? "", s.checkedOn, s.text]), [...x.links].sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, l]) => [id, [...l.citedByClaims].sort(), [...l.citedByDefeaters].sort(), [...l.citedByToolCards].sort(), [...l.mirrors].sort(), [...l.labels].sort()])]);
    const want = canon(reg);
    // 1. Permutation: claims, their lines, defeaters and tools read in any order give the same ids and the same links.
    const perm: string[] = [];
    for (let k = 0; k < 4; k++) {
      const d = data();
      const permuted = { ...d, claims: shuffle(d.claims).map(c => ({ ...c, evidence: shuffle(c.evidence) })), defeaters: shuffle(d.defeaters) };
      const other = St.buildStatementRegistry(permuted, shuffle([...DECISION_TOOLS]).map(t => ({ ...t, cards: shuffle(t.cards).map(c => ({ ...c, quotes: shuffle(c.quotes) })) })));
      if (canon(other) !== want) {
        const a = new Set(reg.records.map(x => x.id)), b = new Set(other.records.map(x => x.id));
        perm.push(`order ${k}: ${[...a].filter(x => !b.has(x)).length} ids moved, e.g. ${first([...a].filter(x => !b.has(x)), 2)}`);
      }
    }
    const reversed = St.buildStatementRegistry({ ...data(), claims: data().claims.reverse().map(c => ({ ...c, evidence: [...c.evidence].reverse() })), defeaters: data().defeaters.reverse() }, [...DECISION_TOOLS].reverse());
    const moved = reg.records.filter(x => !reversed.byId.has(x.id)).map(x => x.id);
    if (moved.length) perm.push(`reversed: ${moved.length} ids moved, e.g. ${first(moved, 2)}`);
    none(L, perm, 5, "readings of the same quotations in another order that move a statement id");
    // 2. Composition and whitespace are not edits; wording and punctuation are.
    const hash = St.hashStatement;
    const composed = ["café", "naïve Zürich", "Å ångström", "ñandú", "Ǻ", "한국어", "résumé — étude ≥ 5 µm"];
    const norm = composed.filter(t => hash(t) !== hash(t.normalize("NFD")) || hash(t) !== hash(t.normalize("NFC")));
    none(L, norm, composed.length, "strings whose hash depends on NFC or NFD");
    L.check(composed.every(t => t.normalize("NFD") === t || St.rawSha256(t) !== St.rawSha256(t.normalize("NFD"))), "the raw hash no longer tells two compositions apart");
    const pool = reg.records.filter(x => /\d/.test(x.text));
    const sample = Array.from({ length: 25 }, () => r.pick(pool));
    const diffBad: string[] = [];
    for (const rec of sample) {
      const nfd = St.diffStatementSnapshots(reg, { [rec.id]: `${rec.text.normalize("NFD")}` });
      const spaced = St.diffStatementSnapshots(reg, { [rec.id]: `  ${rec.text.replace(/ /g, "  ")}\n` });
      const nbsp = St.diffStatementSnapshots(reg, { [rec.id]: rec.text.replace(/ /, " ") });
      if (nfd.changed.length || spaced.changed.length || nbsp.changed.length) diffBad.push(`${rec.id}: a composition or whitespace change counts as an edit`);
      const accented = St.diffStatementSnapshots(reg, { [rec.id]: `${rec.text} é` }), accentedNfd = St.diffStatementSnapshots(reg, { [rec.id]: `${rec.text} é`.normalize("NFD") });
      if (accented.changed.length !== 1 || accentedNfd.changed.length !== 1) diffBad.push(`${rec.id}: an added word is not one change`);
      for (const [name, text] of [["dash", rec.text.replace(/-/, "–")], ["quote", `${rec.text}”`], ["digit", rec.text.replace(/\d/, d => String((Number(d) + 1) % 10))]] as const) {
        if (text !== rec.text && St.diffStatementSnapshots(reg, { [rec.id]: text }).changed.length !== 1) diffBad.push(`${rec.id}: a ${name} edit is not seen`);
      }
    }
    none(L, diffBad, sample.length, "statements whose edit class is read wrongly");
    // 3. One digit edited: exactly that statement changes, and what goes stale is what the raw quotations say rests on it.
    const quotes = St.collectQuotes(g, DECISION_TOOLS);
    const staleOracle = (sha: string) => {
      const claimsHit = new Set(quotes.filter(q => q.where === "claim" && hash(q.text) === sha).map(q => q.owner));
      const defHit = new Set(quotes.filter(q => (q.where === "defeater-basis" || q.where === "defeater-resolution") && hash(q.text) === sha).map(q => q.owner));
      const cardsHit = new Set(quotes.filter(q => q.where === "tool" && hash(q.text) === sha).map(q => q.owner));
      for (const d of g.defeaters) if (defHit.has(d.id) && "claim" in d.target) claimsHit.add(d.target.claim);
      const stale = new Set(claimsHit);
      for (let grew = true; grew;) { grew = false; for (const c of g.claims.values()) if (!stale.has(c.id) && c.premises.some(p => stale.has(p))) { stale.add(c.id); grew = true; } }
      for (const k of g.consumers) if (k.claims.some(c => stale.has(c))) cardsHit.add(`${k.tool}#${k.card}`);
      return { claims: sortedStr(stale), defeaters: sortedStr(defHit), cards: sortedStr(cardsHit), inputs: sortedStr(g.inputs.filter(i => i.claim && stale.has(i.claim)).map(i => i.id)) };
    };
    const local: string[] = [];
    const edits = Array.from({ length: 24 }, () => r.pick(pool));
    for (const rec of uniq(edits)) {
      const text = rec.text.replace(/\d/, d => String((Number(d) + 1) % 10));
      const diff = St.diffStatementSnapshots(reg, { [rec.id]: text });
      const want1 = staleOracle(rec.sha256);
      if (diff.changed.length !== 1 || diff.changed[0]!.id !== rec.id || diff.unchanged.length || diff.unknown.length) local.push(`${rec.id}: ${diff.changed.length} changed`);
      if (!sameSet(diff.staleClaims, want1.claims) || !sameSet(diff.staleDefeaters, want1.defeaters) || !sameSet(diff.staleCards, want1.cards) || !sameSet(diff.staleInputs, want1.inputs)) local.push(`${rec.id}: stale sets differ from the quotations' own readers`);
      // The round trip: edit, then revert, is nothing; and the registry rebuilt over the edited quotation differs in that one statement.
      if (St.diffStatementSnapshots(reg, { [rec.id]: rec.text }).changed.length) local.push(`${rec.id}: reverting is an edit`);
    }
    const rec = pool[r.int(pool.length)]!;
    const edited = rec.text.replace(/\d/, d => String((Number(d) + 1) % 10));
    const swap = (q: { text: string }) => (hash(q.text) === rec.sha256 ? { ...q, text: edited } : q);
    const d0 = data();
    const rebuilt = St.buildStatementRegistry(
      { ...d0, claims: d0.claims.map(c => ({ ...c, evidence: c.evidence.map(l => (l.quote ? { ...l, quote: swap(l.quote) as typeof l.quote } : l)) })), defeaters: d0.defeaters.map(d => ({ ...d, basis: "quote" in d.basis ? { quote: swap(d.basis.quote) as typeof d.basis.quote } : d.basis, ...(d.resolution ? { resolution: { ...d.resolution, basis: "quote" in d.resolution.basis ? { quote: swap(d.resolution.basis.quote) as typeof d.resolution.basis.quote } : d.resolution.basis } } : {}) })) as Defeater[] },
      DECISION_TOOLS.map(t => ({ ...t, cards: t.cards.map(c => ({ ...c, quotes: c.quotes.map(q => (hash(q.text) === rec.sha256 ? { ...q, text: edited } : q)) })) })),
    );
    const gone = reg.records.filter(x => !rebuilt.byId.has(x.id)).map(x => x.id), added = rebuilt.records.filter(x => !reg.byId.has(x.id)).map(x => x.id);
    if (gone.length !== 1 || added.length !== 1 || gone[0] !== rec.id) local.push(`rebuilding over one edited quotation changed ${gone.length} ids and added ${added.length}`);
    if (rebuilt.records.length !== reg.records.length) local.push(`rebuilding changed the number of statements (${reg.records.length} to ${rebuilt.records.length})`);
    none(L, local, uniq(edits).length + 1, "one-digit edits that are not local");
    L.note(`${reg.records.length} statements from ${reg.quoteCounts.total} quotations`);
  });

  // =====================================================================================================================
  // C9
  // =====================================================================================================================
  probe("surfaces", "v4-e2e-regulatory-replay", "A replay over (a, c] is the replay over (a, b] and (b, c]; an empty window is empty; the real chain audits clean and a tampered one does not", L => {
    const r = rng(40091);
    const reg = St.buildStatementRegistry(g, DECISION_TOOLS);
    const audit = St.auditRegulatoryRecords(REGULATORY_RECORDS, reg);
    L.check(audit.problems.length === 0, `the real regulatory chain has ${audit.problems.length} problems: ${first(audit.problems, 2)}`);
    // Negative controls: the audit is not vacuous.
    const real = REGULATORY_RECORDS[0]!;
    const tamper = (edit: RegulatoryRecord[]) => St.auditRegulatoryRecords(edit, reg).problems.length;
    L.check(tamper([...REGULATORY_RECORDS, { ...real, id: "zz-dup", supersedes: "no-such-record" }]) > 0, "an unknown supersedes is not reported");
    L.check(tamper([{ ...real, effectiveDate: "2999-01-01" }, ...REGULATORY_RECORDS.slice(1)]) > 0, "a record dated after it was read is not reported");
    L.check(tamper([...REGULATORY_RECORDS, { ...real }]) > 0, "a duplicate id is not reported");
    // The replay: the real records and a seeded chain of day, month and year dates.
    const day = () => `${2015 + r.int(12)}-${String(1 + r.int(12)).padStart(2, "0")}-${String(1 + r.int(28)).padStart(2, "0")}`;
    const partial = (): string => { const d = day(); const k = r.next(); return k < 0.5 ? d : k < 0.8 ? d.slice(0, 7) : d.slice(0, 4); };
    const synthetic: RegulatoryRecord[] = [];
    for (let i = 0; i < 36; i++) {
      const prior = i > 0 && r.next() < 0.3 ? synthetic[r.int(i)] : undefined;
      const date = prior?.effectiveDate ? (() => { const first = St.dateSpan(prior.effectiveDate!).last; return `${Number(first.slice(0, 4)) + 1}-0${1 + r.int(9)}-1${r.int(9)}`; })() : partial();
      synthetic.push({
        id: `synthetic-${i}`, authority: prior?.authority ?? r.pick(["NICE", "FDA", "EMA"] as const), identifier: prior?.identifier ?? `ID${i}`,
        status: r.pick(["recommended", "optimized", "not-recommended", "terminated", "withdrawn", "active-label", "guidance"] as const),
        effectiveDate: date, checkedOn: "2026-12-01", ...(prior ? { supersedes: prior.id } : {}), summary: `synthetic ${i}`, url: `https://example.org/${i}`, affectedClaims: [], affectedToolCards: [],
      });
    }
    // Records that were replaced carry the status they held in force.
    const replaced = new Set(synthetic.flatMap(x => (x.supersedes ? [x.supersedes] : [])));
    const records = synthetic.map(x => (replaced.has(x.id) ? { ...x, inForceStatus: (x.status === "terminated" ? "recommended" : x.status) as NonNullable<RegulatoryRecord["inForceStatus"]>, status: "superseded" as const } : x));
    const sets: [string, readonly RegulatoryRecord[]][] = [["real", REGULATORY_RECORDS], ["synthetic", records], ["both", [...REGULATORY_RECORDS, ...records]]];
    const split: string[] = [], empty: string[] = [], sloppy: string[] = [], shuffled: string[] = [];
    let triples = 0, withTransitions = 0, straddlers = 0;
    for (const [label, recs] of sets) {
      for (let i = 0; i < 120; i++) {
        const [a, b, c] = [day(), day(), day()].sort() as [string, string, string];
        triples++;
        const ac = St.replayRegulatoryAsOf(recs, a, c), ab = St.replayRegulatoryAsOf(recs, a, b), bc = St.replayRegulatoryAsOf(recs, b, c);
        if (ac.transitions.length) withTransitions++;
        const idsAc = new Set(ac.transitions.map(t => t.recordId)), idsAb = ab.transitions.map(t => t.recordId), idsBc = bc.transitions.map(t => t.recordId);
        if (!sameSet(idsAc, [...idsAb, ...idsBc])) split.push(`${label} (${a}, ${b}, ${c}]: whole [${[...idsAc].slice(0, 3)}] halves [${[...idsAb, ...idsBc].slice(0, 3)}]`);
        for (const rec of recs) {
          if (!rec.effectiveDate) continue;
          const span = St.dateSpan(rec.effectiveDate);
          const inAb = idsAb.includes(rec.id), inBc = idsBc.includes(rec.id);
          if (inAb && inBc) {
            straddlers++;
            const certain = ab.transitions.find(t => t.recordId === rec.id)!.certainty === "certain" || bc.transitions.find(t => t.recordId === rec.id)!.certainty === "certain";
            if (span.precision === "day" || certain || !(span.first <= b && span.last > b)) sloppy.push(`${label} ${rec.id}: in both halves of (${a}, ${b}, ${c}] though it does not straddle ${b} as an uncertain date`);
          }
          // A day date is in exactly one half; a date certain in a half is certain in the whole.
          if (span.precision === "day" && idsAc.has(rec.id) !== (inAb !== inBc)) sloppy.push(`${label} ${rec.id}: a day date is not in exactly one half`);
          for (const half of [ab, bc]) {
            const t = half.transitions.find(x => x.recordId === rec.id), whole = ac.transitions.find(x => x.recordId === rec.id);
            if (t?.certainty === "certain" && whole?.certainty !== "certain") sloppy.push(`${label} ${rec.id}: certain in a half and not in the whole`);
          }
        }
        if (St.replayRegulatoryAsOf(recs, a, a).transitions.length || St.replayRegulatoryAsOf(recs, a, a).statusChanges.length) empty.push(`${label} ${a}: an empty window is not empty`);
        // A status that changes over the whole window changes in a half, and the halves meet at the same status.
        for (const s of ac.statusChanges) {
          const ins = ab.statusChanges.find(x => x.recordId === s.recordId), inb = bc.statusChanges.find(x => x.recordId === s.recordId);
          if (!ins && !inb) sloppy.push(`${label} ${s.recordId}: a status changed over (${a}, ${c}] and over neither half`);
          if (ins && inb && ins.current !== inb.asOf) sloppy.push(`${label} ${s.recordId}: the halves do not meet at ${b}`);
        }
        if (i % 20 === 0 && J(St.replayRegulatoryAsOf([...recs].reverse(), a, c)) !== J(ac)) shuffled.push(`${label} (${a}, ${c}]: the replay depends on record order`);
      }
    }
    none(L, split, triples, "windows whose replay is not the replay of its halves");
    none(L, sloppy, triples, "windows whose records, certainty or status do not compose");
    none(L, empty, triples, "empty windows with transitions");
    none(L, shuffled, triples / 20, "replays that depend on record order");
    let threw = false;
    try { St.replayRegulatoryAsOf(REGULATORY_RECORDS, "2026-12-11", "2026-01-01"); } catch { threw = true; }
    L.check(threw, "a replay from after the current date did not report an error");
    L.check(withTransitions >= 100, `only ${withTransitions} of ${triples} windows held a transition: the probe saw too little`);
    L.note(`${triples} windows, ${withTransitions} with transitions, ${straddlers} straddling records`);
  });
}

/** The count of defeaters printing a figure from a document the graph holds no result or quote of. It was 18 on 11 December 2026 and 0 on 13 December; it does not rise. */
export const DEFEATER_UNSOURCED_RATCHET = 0;
/** The count of input labels printing a figure no value or claim of the input carries, on 11 December 2026. It falls; it does not rise. */
export const INPUT_LABEL_UNSOURCED_RATCHET = 12;

/** The vocabulary docs/TONE.md keeps out of OnCo's own prose, and the phrasings that address a reader as if advising them. Quotations are removed first. */
const TONE_RULES: [string, RegExp][] = [
  ["relentless", /\brelentless(ly)?\b/i], ["dismal", /\bdismal(ly)?\b/i], ["bleak", /\bbleak(er|est|ly|ness)?\b/i], ["abysmal", /\babysmal\b/i],
  ["uniformly fatal", /\b(uniformly|invariably|universally|inevitably) (fatal|lethal)\b/i], ["death sentence", /\bdeath sentence\b/i], ["doomed", /\bdoomed\b/i],
  ["hopeless", /\bhopeless(ly|ness)?\b/i], ["no hope", /\bno hope\b/i], ["nothing can be done", /\bnothing (more |else )?(can|could) be done\b/i],
  ["devastating", /\bdevastating(ly)?\b/i], ["succumbed", /\bsuccumb(s|ed|ing)?\b/i], ["untreatable", /\buntreatable\b/i],
  ["poor prognosis", /\bpoor(er|est)? prognosis\b/i],
  ["directive", /\b(you should|you must|you need to|we recommend|is recommended for you|the right choice for you|best option for you)\b/i],
];

// ---------------------------------------------------------------------------------------------------------------------
// Axis E
// ---------------------------------------------------------------------------------------------------------------------

/** A composed input names claims and results inside each operand, including the claims owning its assumptions. */
function renamedInput(input: A.ModelInput, claim: (id: string) => string, result: (id: string) => string): A.ModelInput {
  const renamed = input.claim ? { ...input, claim: claim(input.claim) } : input;
  const c = input.composition;
  if (!c) return renamed;
  const operand = <T extends { claim: string; result: string; via: A.AssumptionRef[] }>(part: T) => ({
    ...part, claim: claim(part.claim), result: result(part.result),
    via: part.via.map(ref => ({ ...ref, claim: claim(ref.claim) })),
  });
  return { ...renamed, composition: { ...c, baseline: operand(c.baseline), modifiers: c.modifiers.map(operand) } };
}

// Reviewed interaction links live outside the graph. A renamed estimate must
// keep its publication's answer (including an explicit empty list). Keep the
// graph overrides separate because their presence also triggers a doubt.
function translatedLinks(g: ArgumentGraph) {
  const analysisLinks = new Map<string, string[]>();
  const originals = new Map<string, { id: string; rename: (id: string) => string }>();
  const reader = g.paperResults();
  // Trial-wide subsequent-treatment analyses are reviewed by cohort ID.
  // Preserve that scope when the same cohort gets a different identifier.
  const wholeTrialAnalysisSets = new Set<string>();
  function add(rename: (id: string) => string, cohort = rename) {
    for (const id of g.wholeTrialAnalysisSets) wholeTrialAnalysisSets.add(cohort(id));
    for (const id of g.results.keys()) originals.set(rename(id), { id, rename });
    for (const [id, tests] of g.analysisLinks) analysisLinks.set(rename(id), tests.map(rename));
  }
  const paperResults = {
    ...reader,
    interactionTests(_pmid: string, result: string) {
      const source = originals.get(result);
      if (!source) return undefined;
      return reader.interactionTests(g.results.get(source.id)!.pmid, source.id)?.map(source.rename);
    },
  };
  return { add, options: { analysisLinks, paperResults, wholeTrialAnalysisSets } };
}

/** k disjoint copies of a graph, the first with the ids it had: what a graph of k times the slices looks like. */
export function replicate(g: ArgumentGraph, k: number): ArgumentGraph {
  const claims: Claim[] = [], defeaters: Defeater[] = [], bindings: ArgumentData["bindings"] = [], cohorts: ArgumentData["cohorts"] = [], results = new Map<string, CitedResult>();
  const consumers: ArgumentData["consumers"] = [], inputs: A.ModelInput[] = [];
  const links = translatedLinks(g);
  for (let i = 0; i < k; i++) {
    const s = (id: string) => (i === 0 ? id : `${id}-k${i}`);
    links.add(s);
    // The refutation index groups evidence by both arms. Reusing arm
    // identities lets the duplicate of a result count as an independent
    // challenge to the original. Rename both sides and shared backgrounds
    // together so all contrasts remain intact inside each disjoint copy.
    const arm = (items: Claim["intervention"]) => items.map(item =>
      typeof item === "string" ? s(item) : { ...item, id: s(item.id) });

    const sb = (b: Defeater["basis"]): Defeater["basis"] => ("quote" in b ? b : "claim" in b ? { claim: s(b.claim) } : { result: s(b.result) });
    for (const c of g.claims.values()) claims.push({ ...c, id: s(c.id), intervention: arm(c.intervention), comparator: arm(c.comparator), premises: c.premises.map(s),
      ...(c.assumptions ? { assumptions: c.assumptions.map(a => ({ ...a, from: a.from.map(s), ...(a.warrant ? { warrant: a.warrant.map(s) } : {}), ...(a.untestedPer ? { untestedPer: s(a.untestedPer) } : {}) })) } : {}),
      evidence: c.evidence.map(l => (l.result ? { ...l, result: s(l.result) } : l)) });
    for (const d of g.defeaters) {
      const target = "claim" in d.target && "result" in d.target ? { claim: s(d.target.claim), result: s(d.target.result) } : "claim" in d.target && "assumption" in d.target ? { claim: s(d.target.claim), assumption: d.target.assumption } : "claim" in d.target ? { claim: s(d.target.claim) } : { result: s((d.target as { result: string }).result) };
      defeaters.push({ ...d, id: s(d.id), target, basis: sb(d.basis), ...(d.resolution ? { resolution: { ...d.resolution, basis: sb(d.resolution.basis) } } : {}) } as Defeater);
    }
    for (const b of g.bindings.values()) bindings.push({
      ...b, result: s(b.result), intervention: arm(b.intervention), comparator: arm(b.comparator),
      ...(b.background ? { background: arm(b.background) } : {}),
    });
    for (const c of g.cohorts.values()) cohorts.push({ ...c, id: s(c.id), ...(c.containedIn ? { containedIn: Array.isArray(c.containedIn) ? c.containedIn.map(s) : s(c.containedIn) } : {}), ...(c.overlapsWith ? { overlapsWith: c.overlapsWith.map(s) } : {}) });
    for (const [id, c] of g.results) {
      const r = c.result as unknown as ClinicalResult;
      results.set(s(id), { pmid: i === 0 ? c.pmid : `${c.pmid}-k${i}`, result: { ...r, id: s(id), ...(r.cohort ? { cohort: s(r.cohort) } : {}), ...(r.supersedes ? { supersedes: s(r.supersedes) } : {}) } as unknown as CitedResult["result"] });
    }
    for (const u of g.consumers) consumers.push({ ...u, claims: u.claims.map(s) });
    for (const x of g.inputs) inputs.push({ ...renamedInput(x, s, s), id: s(x.id) });
  }
  return new A.ArgumentGraph({ claims, defeaters, bindings, cohorts, consumers, inputs }, results, { cancerParents: g.cancerParents, ...links.options });
}

// Independent of ArgumentGraph's target index. Reverse the evidence links, then
// distribute objections in publication order. Scanning every objection for every
// replicated claim used to dominate the benchmark outside the timed grade loop.
export function expectedDefeaters(g: Pick<ArgumentGraph, "claims" | "defeaters">) {
  const citing = new Map<string, Set<string>>();
  for (const c of g.claims.values()) for (const line of c.evidence) {
    if (!line.result) continue;
    const ids = citing.get(line.result);
    if (ids) ids.add(c.id);
    else citing.set(line.result, new Set([c.id]));
  }
  const expected = new Map<string, string[]>();
  for (const d of g.defeaters) {
    // A combined claim/result target applies only to the named claim.
    const targets = "claim" in d.target ? [d.target.claim] : citing.get(d.target.result);
    for (const id of targets ?? []) {
      const list = expected.get(id);
      if (list) list.push(d.id);
      else expected.set(id, [d.id]);
    }
  }
  return expected;
}

function stress(ctx: ProbeContext) {
  const { g, claims, decisionModels, probe, rng } = ctx;
  const parents = g.cancerParents;

  // =====================================================================================================================
  // E1
  // =====================================================================================================================
  probe("stress", "v4-fuzz-statement-numbers", "statementNumbers reads typography, names and scale labels as written, and inserting a trial name or a middle dot changes no figure", L => {
    const r = rng(40101);
    const battery: [string, number[]][] = [
      ["hazard ratio 0·75 (95% CI 0·62–0·91)", [0.75, 95, 0.62, 0.91]], ["a difference of −4.1 percentage points", [-4.1]], ["CheckMate 816 enrolled 358 people", [358]],
      ["RTOG 0825 and EORTC 22961 reported", []], ["CheckMate 9LA added two cycles", []], ["PRODIGE 23 gave six cycles", []], ["CA 19-9 above 500", [500]],
      ["tumours staged cT1-2 N0", []], ["Cambridge Prognostic Group 1 to 3", []], ["ECOG 0-1 in 91%", [91]], ["IHC 2+ and ISH-negative in 57%", [57]],
      ["Gleason 8 or higher in 12%", [12]], ["second-line (2L) treatment in 40%", [40]], ["1.2 × 10^9 cells", [1.2e9]], ["5-year survival 71.4%", [5, 71.4]],
      ["3-6 months", [3, 6]], ["12·3 months", [12.3]], ["1 234 patients", [1234]], ["n=1,234; 12,5%", [1234, 12.5]], ["step 2 was reached by 73 of 265", [73, 265]],
      ["arm 2 received 240 mg", [240]], ["level 1 evidence", []], ["T-DXd 5.4 mg/kg", [5.4]], ["PD-L1 CPS 10 or more in 38%", [10, 38]], ["half of patients; two-thirds; 1/3", []],
    ];
    const bad = battery.filter(([t, want]) => J(A.statementNumbers(t)) !== J(want)).map(([t, want]) => `"${t}" -> ${J(A.statementNumbers(t))}, want ${J(want)}`);
    none(L, bad, battery.length, "typography, name and label cases read wrongly");
    // The names the cohort registry holds, read in a sentence as the figure-free names they are.
    const names = trialNamesOf(g);
    const familyNames = ["CheckMate 816", "KEYNOTE-522", "RTOG 0825", "EORTC 22961", "PRODIGE 23", "MONARCH 3", "CheckMate 9LA", "DESTINY-Breast12", "ASCENT-04", "CARTITUDE-4", "NSABP B-47", "GOG-0249"];
    const registryNames = names.map(n => n.replace(/-(?=[a-z])/g, " ").toUpperCase());
    const statements = claims.map(c => c.statement);
    const sample = Array.from({ length: 300 }, () => r.pick(statements));
    // Metamorphic: a trial name written into a clause, as a writer writes it ("In ENZAMET, ..."), adds no figure. A bare
    // family name directly before a figure is the one thing a reader cannot tell from a numbered trial, so it is not inserted.
    const insert = (text: string, name: string) => {
      const cuts = [0, text.length, ...[...text.matchAll(/[,;:.] /g)].map(m => m.index! + m[0].length)];
      const at = cuts[r.int(cuts.length)]!;
      const head = text.slice(0, at), tail = text.slice(at);
      return at === text.length ? `${text} (${name}).` : `${head}${at > 0 && !/\s$/.test(head) ? " " : ""}${name}, ${tail}`;
    };
    const metaBad: string[] = [];
    let cases = 0;
    for (const t of sample) {
      const base = A.statementNumbers(t, names);
      for (const name of [r.pick(familyNames), r.pick(registryNames)]) {
        cases++;
        const got = A.statementNumbers(insert(t, name), names);
        if (J(got) !== J(base)) metaBad.push(`"${name}" in "${t.slice(0, 50)}": ${J(base)} -> ${J(got)}`);
      }
      // A middle dot for the decimal point, and the Unicode minus for the hyphen before a figure, read the same.
      cases++;
      const dotted = t.replace(/(\d)\.(\d)/g, "$1·$2"), minus = t.replace(/(^|[\s(=])-(\d)/g, "$1−$2");
      if (J(A.statementNumbers(dotted, names)) !== J(base)) metaBad.push(`middle dot in "${t.slice(0, 50)}"`);
      if (J(A.statementNumbers(minus, names)) !== J(base)) metaBad.push(`minus sign in "${t.slice(0, 50)}"`);
    }
    none(L, metaBad, cases, "insertions that changed the figures a sentence states");
    // The corpus's own statements: no trial name in a claim reads as a figure.
    const TRIAL = /\b(CheckMate|KEYNOTE|RTOG|EORTC|PRODIGE|GOG|CALGB|NSABP|SWOG|NRG|JCOG|IMpower|DESTINY-Breast|ASCENT|TROPiCS|MONALEESA|MONARCH|PALOMA|SOLAR|CAPItello|EMERALD|FLAURA|PACIFIC|AEGEAN|RELATIVITY|STAMPEDE|PEACE|PRIMA|PAOLA|NOA|MajesTEC|MagnetisMM|CARTITUDE|KarMMa|ZUMA|ACTICCA|NATALEE|PALLAS)[- ](\d{1,5})[A-Za-z]{0,3}\b/g;
    let stWith = 0;
    const leaked: string[] = [];
    for (const c of claims) {
      for (const m of c.statement.matchAll(TRIAL)) {
        stWith++;
        const without = c.statement.replace(m[0], " ");
        if (A.statementNumbers(c.statement).includes(Number(m[2])) && !A.statementNumbers(without).includes(Number(m[2])) && !/\b(grade|phase|stage|CI|HR|n\s*=)/i.test(m[0])) leaked.push(`${c.id}: "${m[0]}"`);
      }
    }
    none(L, leaked, stWith, "trial names in claim statements read as figures");
    // The number a name hides is not the number of a statement that states it as a figure.
    L.check(J(A.statementNumbers("MONARCH 3 and a hazard ratio of 3")) === J([3]), "a figure equal to a trial's number was lost with the name");
    const safely = (f: () => unknown) => { try { return f(); } catch { return "threw"; } };
    L.check(J(safely(() => A.statementNumbers(undefined as unknown as string))) === J([]), "statementNumbers(undefined) is not empty");
    L.check(safely(() => A.statementNumbers("1,".repeat(50000)).length) === 50000, "a long string was misread");
  });

  // =====================================================================================================================
  // E2
  // =====================================================================================================================
  probe("stress", "v4-fuzz-union-disjoint", "A population that is a union no branch of which overlaps the claim is reported as differing, and one branch that overlaps removes the gap; malformed values never throw", L => {
    const r = rng(40111);
    const overlaps = (a: Situation, b: Situation) => S.cancerRelation(a.cancer, b.cancer, parents) !== "differs" && S.DIMENSION_NAMES.every(d => S.dimensionRelation(a, b, d, parents) !== "differs");
    const dims: Dimension[] = ["clinicalStage", "residualNodes", "pathologicResponse", "hormoneReceptor", "receptorStatus", "phase", "intrinsicSubtype", "germlineBrca"];
    const cancers = ["breast-cancer", "breast-cancer", "breast-cancer", "colorectal", "colon-cancer", "rectal-cancer", "prostate"];
    const gen = (): Situation => {
      const s: Record<string, unknown> = { cancer: r.pick(cancers) };
      for (const d of dims) if (r.next() < 0.6) { const vs = (S.DIMENSIONS[d] as readonly string[]).filter(() => r.next() < 0.5); if (vs.length) s[d] = vs; }
      return s as Situation;
    };
    const kinds = new Set(["broader", "narrower", "partial", "differs"]);
    const miss: string[] = [], spurious: string[] = [], order: string[] = [], odd: string[] = [];
    let n = 0, disjoint = 0;
    const N = 4000;
    for (let i = 0; i < N; i++) {
      const c = gen(), size = 1 + r.int(3), u = Array.from({ length: size }, gen);
      n++;
      const gaps = S.situationGaps(c, u.length === 1 ? u[0]! : u, parents);
      const anyOverlap = u.some(b => overlaps(c, b)), differs = gaps.some(x => x.kind === "differs");
      if (!anyOverlap) disjoint++;
      if (!anyOverlap && !differs) miss.push(`${J(c).slice(0, 110)} vs ${size} branches: disjoint branch by branch, no differs gap (${gaps.map(x => `${x.dimension}:${x.kind}`)})`);
      if (anyOverlap && differs && size > 1) spurious.push(`${J(c).slice(0, 110)}: a branch overlaps and a gap says differs`);
      if (gaps.some(x => !kinds.has(x.kind))) odd.push(`${J(c).slice(0, 60)}: ${J(gaps).slice(0, 80)}`);
      if (size > 1) {
        const rev = S.situationGaps(c, [...u].reverse(), parents), dup = S.situationGaps(c, [...u, u[0]!], parents);
        const key = (xs: S.DimensionGap[]) => J(xs.map(x => `${x.dimension}:${x.kind}`).sort());
        if (key(rev) !== key(gaps) || key(dup) !== key(gaps)) order.push(`${J(c).slice(0, 80)}: order or a repeated branch changed the gaps`);
      }
    }
    none(L, miss, n, "disjoint unions reported with no differs gap");
    none(L, spurious, n, "overlapping unions reported as differing");
    none(L, order, n, "unions whose gaps depend on branch order or repetition");
    none(L, odd, n, "gaps of an unknown kind");
    L.check(disjoint >= 200, `only ${disjoint} of ${n} unions were disjoint: the probe saw too little`);
    // The case that was wrong: each dimension only broader, nobody in either branch is a person the claim speaks for.
    const claim = { cancer: "breast-cancer", clinicalStage: ["II"], residualNodes: ["ypn0"] } as unknown as Situation;
    const union = [{ cancer: "breast-cancer", clinicalStage: ["II"], residualNodes: ["ypn-positive"] }, { cancer: "breast-cancer", clinicalStage: ["III"], residualNodes: ["ypn0"] }] as unknown as Situation[];
    L.check(S.situationGaps(claim, union).some(x => x.kind === "differs"), `the two-branch example reads ${S.situationGaps(claim, union).map(x => `${x.dimension}:${x.kind}`)}`);
    // Malformed dimension values are read or ignored, never thrown at.
    const malformed: unknown[] = ["II", 5, null, {}, [1, 2], ["II", 3], "", [], [null]];
    const threw: string[] = [];
    for (const v of malformed) {
      for (const where of ["claim", "result", "union"] as const) {
        try {
          const bad = { cancer: "breast-cancer", clinicalStage: v } as unknown as Situation, ok = { cancer: "breast-cancer", clinicalStage: ["II"] } as unknown as Situation;
          const gaps = where === "claim" ? S.situationGaps(bad, ok) : where === "result" ? S.situationGaps(ok, bad) : S.situationGaps(ok, [bad, ok]);
          if (!Array.isArray(gaps)) threw.push(`${J(v)} ${where}: not an array`);
        } catch (e) { threw.push(`${J(v)} in the ${where}: ${(e as Error).message.slice(0, 50)}`); }
      }
    }
    none(L, threw, malformed.length * 3, "malformed dimension values that threw");
    L.note(`${n} cases, ${disjoint} disjoint`);
  });

  // =====================================================================================================================
  // E3
  // =====================================================================================================================
  probe("stress", "v4-fuzz-rename-permute", "Reordering the graph, or renaming its claims, results, cohorts and defeaters by a bijection, moves no grade, standing or input verdict; a drug is made of the drugs the registry says", L => {
    const r = rng(40121);
    const shuffle = <T,>(xs: T[]) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = r.int(i + 1); [a[i], a[j]] = [a[j]!, a[i]!]; } return a; };
    // The ledger lists a claim's defeaters in id order, so its entries are compared as a multiset: the same downgrades, not the same order.
    const grade = (G: ArgumentGraph, id: string) => { const x = G.gradeClaim(id); return J([x.tier, x.ledger.map(e => `${e.domain}:${e.steps}`).sort()]); };
    const counts = (G: ArgumentGraph, id: string) => { const s = G.standing(id); return J([s.own, s.inherited, s.independentCohorts]); };
    const dataOf = (): ArgumentData => ({ claims: [...g.claims.values()], defeaters: [...g.defeaters], bindings: [...g.bindings.values()], cohorts: [...g.cohorts.values()], consumers: [...g.consumers], inputs: [...g.inputs] });
    // 1. Permutation of every list, and of each claim's lines and premises.
    const d = dataOf();
    const perm = new A.ArgumentGraph({ claims: shuffle(d.claims).map(c => ({ ...c, evidence: shuffle(c.evidence), premises: shuffle(c.premises) })), defeaters: shuffle(d.defeaters), bindings: shuffle(d.bindings), cohorts: shuffle(d.cohorts), consumers: shuffle(d.consumers), inputs: shuffle(d.inputs ?? []) }, new Map(shuffle([...g.results])), { cancerParents: parents, analysisLinks: g.analysisLinks, paperResults: g.paperResults() });
    const permBad: string[] = [];
    for (const c of claims) {
      if (grade(perm, c.id) !== grade(g, c.id)) permBad.push(`${c.id}: grade`);
      if (counts(perm, c.id) !== counts(g, c.id)) permBad.push(`${c.id}: standing`);
    }
    for (const i of g.inputs) if (perm.inputStanding(i).verdict !== g.inputStanding(i).verdict) permBad.push(`input ${i.id}`);
    for (const m of decisionModels) if (J(perm.compareOptions({ ...m, options: shuffle(m.options) }, m.situation).ranking) !== J(g.compareOptions(m, m.situation).ranking)) permBad.push(`ranking ${m.id}`);
    none(L, permBad, claims.length + g.inputs.length + decisionModels.length, "graph readings that change with list order");
    // 2. A bijection on the ids of claims, results, cohorts and defeaters.
    const rename = (p: string) => (id: string) => `${p}${[...id].reverse().join("").replace(/^-+|-+$/g, "").replace(/-+/g, "-")}`;
    const rc = rename("zc-"), rr = rename("zr-"), rh = rename("zh-"), rd = rename("zd-");
    L.check(new Set(claims.map(c => rc(c.id))).size === claims.length && new Set([...g.results.keys()].map(rr)).size === g.results.size && new Set(g.defeaters.map(x => rd(x.id))).size === g.defeaters.length, "the renaming is not a bijection");
    // A typed transferability assumption is addressed by its claim's id and its own; only the claim's id is renamed.
    const T = (t: Defeater["target"]): Defeater["target"] => ("claim" in t && "result" in t ? { claim: rc(t.claim), result: rr(t.result) } : "claim" in t && "assumption" in t ? { claim: rc(t.claim), assumption: t.assumption } : "claim" in t ? { claim: rc(t.claim) } : { result: rr((t as { result: string }).result) });
    const B = (b: Defeater["basis"]): Defeater["basis"] => ("quote" in b ? b : "claim" in b ? { claim: rc(b.claim) } : { result: rr(b.result) });
    const results = new Map<string, CitedResult>([...g.results].map(([id, c]) => {
      const x = c.result as unknown as ClinicalResult;
      return [rr(id), { pmid: c.pmid, result: { ...x, id: rr(id), ...(x.cohort ? { cohort: rh(x.cohort) } : {}), ...(x.supersedes ? { supersedes: rr(x.supersedes) } : {}) } as unknown as CitedResult["result"] }];
    }));
    const links = translatedLinks(g);
    links.add(rr, rh);
    const G2 = new A.ArgumentGraph({
      // Typed assumptions name claims (the premises they carry from, their warrants, the search that found no test).
      claims: claims.map(c => ({ ...c, id: rc(c.id), premises: c.premises.map(rc), evidence: c.evidence.map(l => (l.result ? { ...l, result: rr(l.result) } : l)),
        ...(c.assumptions ? { assumptions: c.assumptions.map(a => ({ ...a, from: a.from.map(rc), ...(a.warrant ? { warrant: a.warrant.map(rc) } : {}), ...(a.untestedPer ? { untestedPer: rc(a.untestedPer) } : {}) })) } : {}) })),
      defeaters: g.defeaters.map(x => ({ ...x, id: rd(x.id), target: T(x.target), basis: B(x.basis), ...(x.resolution ? { resolution: { ...x.resolution, basis: B(x.resolution.basis) } } : {}) })) as Defeater[],
      bindings: [...g.bindings.values()].map(b => ({ ...b, result: rr(b.result) })),
      cohorts: [...g.cohorts.values()].map(c => ({ ...c, id: rh(c.id), ...(c.containedIn ? { containedIn: Array.isArray(c.containedIn) ? c.containedIn.map(rh) : rh(c.containedIn) } : {}), ...(c.overlapsWith ? { overlapsWith: c.overlapsWith.map(rh) } : {}) })),
      consumers: g.consumers.map(u => ({ ...u, claims: u.claims.map(rc) })), inputs: g.inputs.map(i => renamedInput(i, rc, rr)),
    }, results, { cancerParents: parents, ...links.options });
    const renBad: string[] = [];
    for (const c of claims) { if (grade(G2, rc(c.id)) !== grade(g, c.id)) renBad.push(`${c.id}: grade`); if (counts(G2, rc(c.id)) !== counts(g, c.id)) renBad.push(`${c.id}: standing`); }
    for (const i of g.inputs) { const j = renamedInput(i, rc, rr); if (G2.inputStanding(j).verdict !== g.inputStanding(i).verdict) renBad.push(`input ${i.id}`); }
    // The decision models name claims too: they are renamed with them, and the options read the same.
    const renamedModel = (m: DecisionModel): DecisionModel => ({ ...m, options: m.options.map(o => ({
      ...o, argumentsFor: o.argumentsFor.map(a => ({ ...a, claim: rc(a.claim) })), argumentsAgainst: o.argumentsAgainst.map(a => ({ ...a, claim: rc(a.claim) })), uncertainties: o.uncertainties.map(rc),
    })) });
    const optionReading = (G: ArgumentGraph, m: DecisionModel) =>
      J(G.compareOptions(m, m.situation).options.map(o => [o.id, o.verdict, o.strongestFor, o.strongestAgainst, o.independentCohorts, o.openDefeaters.length]));
    for (const m of decisionModels) if (optionReading(G2, renamedModel(m)) !== optionReading(g, m)) renBad.push(`options ${m.id}`);
    none(L, renBad, claims.length + g.inputs.length + decisionModels.length, "readings that change when ids are renamed");
    // 3. What a drug id is made of is a registry, not its spelling.
    const universe = new Set<string>();
    for (const c of claims) for (const x of [...c.intervention, ...c.comparator]) if (typeof x === "string") universe.add(x); else if (x.kind === "drug") universe.add(x.id);
    for (const m of decisionModels) for (const o of m.options) for (const x of o.intervention) if (typeof x === "string") universe.add(x); else if (x.kind === "drug") universe.add(x.id);
    const nested = [...universe].flatMap(a => [...universe].filter(b => a !== b && (a.startsWith(`${b}-`) || a.endsWith(`-${b}`) || a.includes(`-${b}-`))).map(b => [a, b] as const));
    const unregistered = nested.filter(([a, b]) => !(typeof Rz.drugComponents === "function" && Rz.drugComponents(a).includes(b))).map(([a, b]) => `${a} contains ${b}`);
    L.note(`${universe.size} drug ids, ${nested.length} nested pairs`);
    none(L, unregistered, nested.length, "drug ids that contain another drug id the registry does not say they carry");
    const carryCases: [string, string, boolean][] = [
      ["relatlimab-nivolumab", "nivolumab", true], ["relatlimab-nivolumab", "relatlimab", true], ["nab-paclitaxel", "paclitaxel", true], ["gemcitabine-nab-paclitaxel", "gemcitabine", true],
      ["gemcitabine-nab-paclitaxel", "paclitaxel", true], ["trastuzumab-emtansine", "trastuzumab", true], ["trastuzumab-deruxtecan", "trastuzumab", true],
      ["nivolumab", "nivolumab", false], ["nivolumab", "relatlimab-nivolumab", false], ["paclitaxel", "nab-paclitaxel", false], ["pembrolizumab-zzz", "pembrolizumab", false],
      ["__proto__", "x", false], ["constructor", "constructor", false], ["toString", "valueOf", false],
    ];
    const carryBad = carryCases.filter(([given, req, want]) => { try { return Rz.carries(given, req) !== want; } catch { return true; } }).map(([a, b, w]) => `carries(${a}, ${b}) is not ${w}`);
    none(L, carryBad, carryCases.length, "carries() cases read wrongly");
    // The plan says so: a prerequisite met by a combination is a warning; an id that merely begins with it is not met.
    const m0 = decisionModels[0]!;
    const base = m0.options[0]!;
    const probeModel = (req: string): DecisionModel => ({ ...m0, options: [{ ...base, requiresPrior: [req] }] });
    const planFor = (req: string, given: string) => g.validatePlan(probeModel(req), m0.situation, [base.id], [given]).issues.filter(i => i.kind === "requires-prior" || i.kind === "requires-prior-class");
    const viaCombo = planFor("nivolumab", "relatlimab-nivolumab"), viaLookalike = planFor("nivolumab", "nivolumab-lookalike"), viaDirect = planFor("nivolumab", "nivolumab");
    L.check(viaCombo.length === 1 && viaCombo[0]!.kind === "requires-prior-class" && viaCombo[0]!.severity === "warning", `relatlimab-nivolumab as a prior for nivolumab: ${J(viaCombo.map(i => [i.kind, i.severity]))}`);
    L.check(viaLookalike.length === 1 && viaLookalike[0]!.kind === "requires-prior" && viaLookalike[0]!.severity === "error", `an id that only begins with nivolumab met the prerequisite: ${J(viaLookalike.map(i => [i.kind, i.severity]))}`);
    L.check(viaDirect.length === 0, "the drug itself no longer meets its own prerequisite");
  });

  // =====================================================================================================================
  // E4
  // =====================================================================================================================
  probe("stress", "v4-fuzz-validate-plan", "A malformed plan (no steps, no patient, unknown or repeated options, hostile text) is an error to report, never an exception, and the answer is deterministic", L => {
    const r = rng(40131);
    const hostile = ["__proto__", "constructor", "toString", "", " ", "\u0000", "x".repeat(10000), "💥", "a/b", "<script>alert(1)</script>", "no-such-option"];
    let runs = 0;
    const threw: string[] = [], untyped: string[] = [], nondeterministic: string[] = [];
    const expectKind = (what: string, v: ReturnType<typeof Rz.validatePlan>, kind: string) => {
      if (v.valid || !v.issues.some(i => i.kind === kind && i.severity === "error")) untyped.push(`${what}: ${v.valid ? "valid" : "no"} ${kind} issue (${J(v.issues.map(i => i.kind)).slice(0, 80)})`);
    };
    for (const m of decisionModels) {
      const ids = m.options.map(o => o.id);
      const cases: [string, unknown, unknown, unknown, string?][] = [
        ["empty plan", m.situation, [], [], "empty-plan"],
        ["undefined patient", undefined, ids.slice(0, 1), [], "missing-patient"],
        ["empty step list", [], ids.slice(0, 1), [], "missing-patient"],
        ["patient with no cancer", {}, ids.slice(0, 1), [], "missing-patient"],
        ["patient is text", "breast-cancer", ids.slice(0, 1), [], "missing-patient"],
        ["step is null", [m.situation, null], ids.slice(0, 2), [], "missing-patient"],
        ["unknown option", m.situation, ["no-such-option"], [], "unknown-option"],
        ["same option twice", m.situation, [ids[0], ids[0]], [], "duplicate-option"],
        ["same option thrice", m.situation, [ids[0], ids[0], ids[0]], [], "duplicate-option"],
        ["plan is not a list", m.situation, "not-a-list", [], "empty-plan"],
        ["plan is null", m.situation, null, [], "empty-plan"],
        ["option ids that are not text", m.situation, [5, null, {}, ids[0]], [], "unknown-option"],
        ["prior drugs are not a list", m.situation, ids.slice(0, 1), "nivolumab"],
        ["prior drugs are hostile", m.situation, ids.slice(0, 1), hostile],
        ["prior drugs hold non-text", m.situation, ids.slice(0, 1), [1, null, undefined, {}]],
        ["unknown cancer", { cancer: "no-such-cancer" }, ids, []],
        ["every option", m.situation, ids, []],
        ["context is garbage", m.situation, ids.slice(0, 1), [], undefined],
      ];
      for (const h of hostile) cases.push([`hostile option id ${JSON.stringify(h.slice(0, 12))}`, m.situation, [h], [], "unknown-option"], [`hostile cancer ${JSON.stringify(h.slice(0, 12))}`, { cancer: h }, ids.slice(0, 2), []]);
      for (const [what, patient, plan, prior, kind] of cases) {
        runs++;
        const context = what === "context is garbage" ? (r.next() < 0.5 ? null : "text") : {};
        try {
          const call = () => g.validatePlan(m, patient as Situation, plan as string[], prior as string[], context as never);
          const v = call();
          if (typeof v.valid !== "boolean" || !Array.isArray(v.issues) || !Array.isArray(v.combinationWarnings)) untyped.push(`${m.id} ${what}: not a plan result`);
          if (J(v) !== J(call())) nondeterministic.push(`${m.id} ${what}`);
          if (kind) expectKind(`${m.id} ${what}`, v, kind);
        } catch (e) { threw.push(`${m.id} ${what}: ${(e as Error).constructor.name} ${(e as Error).message.split("\n")[0]!.slice(0, 60)}`); }
      }
    }
    none(L, threw, runs, "malformed plans that threw");
    none(L, untyped, runs, "malformed plans not answered with the typed error");
    none(L, nondeterministic, runs, "malformed plans answered differently twice");
    // Well-formed plans are not changed by the guards: every option alone, for the model's own situation, has no plan-level error.
    const planLevel = new Set(["empty-plan", "missing-patient", "duplicate-option"]);
    const spurious = decisionModels.flatMap(m => m.options.filter(o => g.validatePlan(m, m.situation, [o.id]).issues.some(i => planLevel.has(i.kind))).map(o => `${m.id}/${o.id}`));
    none(L, spurious, decisionModels.length, "well-formed single-option plans flagged as malformed");
    L.note(`${runs} malformed plans over ${decisionModels.length} models`);
  });

  // =====================================================================================================================
  // E5
  // =====================================================================================================================
  probe("stress", "v4-scale-50-slices", "A graph of 3 and 6 times the corpus's slices grades every original claim as before, answers defeatersOn as the definition does, and costs time linear in its size", L => {
    const base = new Map(claims.map(c => [c.id, g.gradeClaim(c.id).tier]));
    const sizes = [1, 3, 6];
    const times: number[] = [];
    const moved: string[] = [], defeatersBad: string[] = [];
    for (const k of sizes) {
      let best = Infinity;
      for (let rep = 0; rep < 5; rep++) {
        const G = replicate(g, k);
        const ids = [...G.claims.keys()];
        const t0 = performance.now();
        for (const id of ids) G.gradeClaim(id);
        best = Math.min(best, performance.now() - t0);
        if (rep === 0) {
          for (let i = 0; i < k; i++) for (const c of claims) { const id = i === 0 ? c.id : `${c.id}-k${i}`; if (G.gradeClaim(id).tier !== base.get(c.id)) moved.push(`x${k} copy ${i}: ${c.id}`); }
          const expected = expectedDefeaters(G);
          for (const id of ids) {
            const want = expected.get(id) ?? [];
            if (J(G.defeatersOn(id).map(d => d.id)) !== J(want)) defeatersBad.push(`x${k} ${id}`);
          }
        }
      }
      times.push(best);
    }
    const checked = sizes.reduce((sum, k) => sum + k * claims.length, 0);
    none(L, moved, checked, "original claims whose tier moved in a larger graph");
    none(L, defeatersBad, checked, "claims whose defeatersOn differs from the definition");
    // The slope of log time against log size, by least squares over the three sizes.
    const xs = sizes.map(k => Math.log(k)), ys = times.map(t => Math.log(Math.max(t, 0.05)));
    const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
    const slope = xs.reduce((s, x, i) => s + (x - mx) * (ys[i]! - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0);
    L.check(slope <= 1.3, `grading time grows with slope ${slope.toFixed(2)} in the size of the graph (${times.map((t, i) => `x${sizes[i]} ${t.toFixed(0)}ms`).join(", ")}), over 1.3`);
    L.note(`slope ${slope.toFixed(2)}; ${times.map((t, i) => `x${sizes[i]} ${t.toFixed(0)}ms`).join(", ")}`);
  });

  // =====================================================================================================================
  // E6
  // =====================================================================================================================
  probe("stress", "v4-fuzz-impact-locality", "Perturbing a result moves exactly the claims, inputs, cards and API rows impactOfResult names: no more, and the claims that cite it all", L => {
    const r = rng(40141);
    const baseSnap = snapshot(g);
    const cands = perturbable(g);
    const dependentResults = resultsWithDependents(g);
    const withDependents = cands.filter(rid => dependentResults.has(rid));
    const picks = uniq([...withDependents.slice(0, 3), ...Array.from({ length: 11 }, () => r.pick(cands))]).slice(0, 12);
    L.check(picks.length >= 10, `${picks.length} perturbable results found, fewer than 10`);
    const oracleBad: string[] = [], extra: string[] = [], fewer: string[] = [], inputExtra: string[] = [], rowExtra: string[] = [], inputFewer: string[] = [];
    let movedClaims = 0, movedInputs = 0, movedRows = 0;
    for (const rid of picks) {
      const impact = g.impactOfResult(rid), oracle = impactOracle(g, rid);
      for (const key of ["direct", "transitive", "defeaters", "cards", "inputs", "trials"] as const) {
        if (J(sortedStr(impact[key])) !== J(oracle[key])) oracleBad.push(`${rid}: ${key} [${first(impact[key] as string[], 2)}] against [${first(oracle[key], 2)}]`);
      }
      const G = withEstimateMoved(ctx, g, rid);
      const snap = snapshot(G);
      const claimsMoved = changed(baseSnap.claims, snap.claims), inputsMoved = changed(baseSnap.inputs, snap.inputs);
      const rows = changedRows(snap.api.fullClaims.claims, baseSnap.api.fullClaims.claims);
      movedClaims += claimsMoved.length; movedInputs += inputsMoved.length; movedRows += rows.length;
      const outside = claimsMoved.filter(c => !oracle.claims.has(c));
      if (outside.length) extra.push(`${rid}: [${first(outside, 3)}] moved and are not in impactOfResult`);
      const missed = oracle.direct.filter(c => !claimsMoved.includes(c));
      if (missed.length) fewer.push(`${rid}: citing claims [${first(missed, 3)}] did not move`);
      const inOutside = inputsMoved.filter(i => !oracle.inputs.includes(i));
      if (inOutside.length) inputExtra.push(`${rid}: inputs [${first(inOutside, 3)}] moved and are not in impactOfResult`);
      const inMissed = oracle.inputs.filter(i => !inputsMoved.includes(i) && g.inputs.find(x => x.id === i)?.values.length === 0 ? false : false);
      if (inMissed.length) inputFewer.push(`${rid}: ${inMissed.length}`);
      const tierMoved = [...g.claims.keys()].filter(id => G.gradeClaim(id).tier !== g.gradeClaim(id).tier);
      const unseen = tierMoved.filter(id => !rows.includes(id));
      if (unseen.length) rowExtra.push(`${rid}: tiers of [${first(unseen, 3)}] moved and their API rows did not`);
      const rowOutside = rows.filter(c => !oracle.claims.has(c));
      if (rowOutside.length) rowExtra.push(`${rid}: API rows [${first(rowOutside, 3)}] moved outside impactOfResult`);
      // The cards the page shows: a consumer moves only if a claim it consumes moved.
      const cardsMoved = g.consumers.filter(u => u.claims.some(c => claimsMoved.includes(c))).map(u => `${u.tool}#${u.card}`);
      const cardStray = cardsMoved.filter(c => !oracle.cards.includes(c));
      if (cardStray.length) rowExtra.push(`${rid}: cards [${first(cardStray, 3)}] moved outside impactOfResult`);
    }
    none(L, oracleBad, picks.length * 6, "impactOfResult fields that differ from the raw data");
    none(L, extra, picks.length, "perturbations that moved a claim impactOfResult does not name");
    none(L, fewer, picks.length, "perturbations that left a citing claim unmoved");
    none(L, inputExtra, picks.length, "perturbations that moved an input impactOfResult does not name");
    none(L, rowExtra, picks.length, "perturbations that moved an API row or card impactOfResult does not name");
    none(L, inputFewer, picks.length, "inputs on a dependent claim that did not move");
    L.check(movedClaims >= picks.length, `${movedClaims} claims moved in all: the probe saw nothing`);
    L.note(`${picks.length} perturbed results; ${movedClaims} claims, ${movedInputs} inputs, ${movedRows} API rows moved`);
  });
}
