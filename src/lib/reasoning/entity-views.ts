import { argumentGraph, decisionModels } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import { routeFor } from "@/lib/kinds";
import { COMPILED_DECISION_TOOLS, toolById } from "@/lib/decision-tools";
import type { PaperResult } from "@/lib/paper-result";
import type { ArgumentGraph, Claim } from "./argument";
import type { DecisionModel } from "./decision";
import { interventionDrugs } from "./intervention";
import type { ClosureGap, GradeEntry, GradeTier, ResolutionTarget, TrialFreshness } from "./reasoner";

/**
 * WHAT THE ARGUMENT GRAPH SAYS ABOUT ONE RECORD.
 *
 * The argument graph (src/data/reasoning) holds claims, the results they cite, defeaters and decision models. A reader
 * opening a trial, a medicine or a cancer page has no way to reach any of it. This module projects the graph onto the
 * three record kinds so that a page can show, for the one record it is about: the data cuts of a trial in order, the
 * claims resting on it with their certainty and what lowered it, the open doubts, and the trials that could answer them.
 *
 * Everything here is read from the graph and the reasoner; nothing is written or estimated. The index is built once per
 * process on first use, in a single pass over the claims, results and models, and each view is built once per id, so a
 * static export that renders every record page pays for a Map lookup per page, and a record the graph does not model
 * (almost every record) gets `null` and renders nothing.
 */

export type DowngradeView = { domain: GradeEntry["domain"]; steps: number; reason: string; status?: GradeEntry["status"] };

export type DefeaterView = { id: string; kind: "rebutting" | "undermining" | "undercutting"; statement: string };

export type ClaimView = {
  id: string;
  kind: Claim["kind"];
  statement: string;
  /** The cancer id the claim speaks for. */
  cancer: string;
  endpoint?: string;
  tier: GradeTier;
  /** Where grading started, so a reader can see how far the claim fell. */
  start: GradeTier;
  independentCohorts: number;
  /** Every ledger entry of the grade, so the page can show the whole reasoning; `downgrades` is the part that lowered it. */
  ledger: DowngradeView[];
  downgrades: DowngradeView[];
  openDefeaters: DefeaterView[];
  /** Doubts the program found for itself (an interval crossing 1, a post hoc subgroup), own and inherited, by status. */
  openDoubts: number;
  acceptedDoubts: number;
  /** Ongoing registry ids that a search for this claim found. */
  ongoingTrials: string[];
  /** Corpus trial ids and drug ids the claim cites or is about. */
  trials: string[];
  drugs: string[];
};

export type CutView = {
  resultId: string;
  pmid: string;
  pubmedUrl: string;
  /** The corpus paper record of this cut, when the corpus has one. */
  paper?: { id: string; name: string; year?: number; route: string };
  endpoint: string;
  /** "HR 0.50 (95% CI 0.39 to 0.64)", "94.5% vs 88.3% at 3 years": the figure as the result holds it. */
  figure: string;
  population: string;
  followUp?: string;
  /** False when the paper itself calls the analysis interim or immature. */
  final?: boolean;
  isHead: boolean;
};

export type NullStratumView = ClosureGap & { stratumCut: CutView };

export type ChainView = { endpoint: string; /** The people the latest cut counts, as its paper words them. */ population: string; cuts: CutView[] };

export type TrialReasoningView = {
  trial: string;
  /** Each result that a later data cut replaced, as its cuts in order, earliest first and the latest last. */
  supersessionChains: ChainView[];
  claims: ClaimView[];
  freshnessAlerts: TrialFreshness[];
  /** The closure audit's rows for this trial, each with the uncited stratum's own figure and population. */
  uncitedNullStrata: NullStratumView[];
};

export type ModelRef = {
  id: string;
  title: string;
  cancer: string;
  options: number;
  /** The decision aid that rests on the same claims, when one exists (/tools/<id>/). */
  tool?: { id: string; href: string; name: string };
};

export type DrugCancerView = {
  cancer: string;
  efficacy: ClaimView[];
  overallSurvival: ClaimView[];
  safety: ClaimView[];
  absence: ClaimView[];
  /** Ongoing registry ids named by this group's searches, deduplicated. */
  ongoingTrials: string[];
};

export type DrugReasoningView = { drug: string; byCancer: DrugCancerView[]; decisionModels: ModelRef[]; claimCount: number };

export type TierCount = Record<GradeTier, number>;

export type OpenQuestionView = {
  kind: ResolutionTarget["kind"];
  id: string;
  statement: string;
  model: string;
  modelTitle: string;
  options: number;
  claims: number;
  unblocksOptions: number;
};

export type CancerReasoningView = {
  cancer: string;
  /** Cancer ids whose claims are counted: this record and every record below it in the corpus hierarchy. */
  covers: string[];
  models: ModelRef[];
  claimCount: number;
  tiers: TierCount;
  openDefeaters: number;
  /** The five claims least certain of those graded low or very low, those with open reasons for doubt first. */
  weakestClaims: ClaimView[];
  openQuestions: OpenQuestionView[];
};

const EMPTY_TIERS = (): TierCount => ({ high: 0, moderate: 0, low: 0, "very-low": 0, untested: 0 });

type Index = {
  g: ArgumentGraph;
  claimViews: Map<string, ClaimView>;
  trialResults: Map<string, string[]>;
  trialClaims: Map<string, string[]>;
  drugClaims: Map<string, string[]>;
  cancerClaims: Map<string, string[]>;
  children: Map<string, string[]>;
  models: ModelRef[];
  drugModels: Map<string, ModelRef[]>;
  freshness: Map<string, TrialFreshness[]>;
  closure: Map<string, ClosureGap[]>;
  papers: Map<string, { id: string; name: string; year?: number; route: string }>;
};

let index: Index | undefined;
const caches = { trial: new Map<string, TrialReasoningView | null>(), drug: new Map<string, DrugReasoningView | null>(), cancer: new Map<string, CancerReasoningView | null>() };
const resolutions = new Map<string, ResolutionTarget[]>();

const push = <K, V>(m: Map<K, V[]>, k: K, v: V) => { const l = m.get(k); if (l) { if (!l.includes(v)) l.push(v); } else m.set(k, [v]); };

/** The corpus trial ids a result belongs to: the `trial` of its cohort and of every cohort that contains it. */
function trialsOfResult(g: ArgumentGraph, resultId: string): string[] {
  const cohort = (g.results.get(resultId)?.result as { cohort?: string } | undefined)?.cohort;
  if (!cohort) return [];
  return [...new Set(g.cohortChain(cohort).map(c => g.cohorts.get(c)?.trial).filter((t): t is string => Boolean(t)))];
}

function claimView(g: ArgumentGraph, c: Claim, trials: string[]): ClaimView {
  const grade = g.gradeClaim(c.id);
  const standing = g.standing(c.id);
  const ledger = grade.ledger.map(e => ({ domain: e.domain, steps: e.steps, reason: e.reason, ...(e.status ? { status: e.status } : {}) }));
  return {
    id: c.id, kind: c.kind, statement: c.statement, cancer: c.situation.cancer, endpoint: c.outcome?.endpoint,
    tier: grade.tier, start: grade.start, independentCohorts: grade.independentCohorts,
    ledger, downgrades: ledger.filter(e => e.steps > 0),
    openDefeaters: g.defeatersOn(c.id).filter(d => d.status === "open").map(d => ({ id: d.id, kind: d.kind, statement: d.statement })),
    openDoubts: standing.own.open + standing.inherited.open,
    acceptedDoubts: standing.own.residual + standing.inherited.residual,
    ongoingTrials: [...new Set(c.searches.flatMap(s => s.ongoingTrials ?? []))],
    trials, drugs: interventionDrugs(c.intervention),
  };
}

function build(): Index {
  const g = argumentGraph();
  const corpus = graph();

  const papers = new Map<string, { id: string; name: string; year?: number; route: string }>();
  for (const p of corpus.kind("paper")) {
    const pmid = (p as { pmid?: string; pubmedIndex?: { pmid?: string } }).pmid ?? (p as { pubmedIndex?: { pmid?: string } }).pubmedIndex?.pmid;
    if (pmid) papers.set(pmid, { id: p.id, name: p.name, year: (p as { year?: number }).year, route: routeFor(p) });
  }

  const trialResults = new Map<string, string[]>();
  for (const rid of g.results.keys()) for (const t of trialsOfResult(g, rid)) push(trialResults, t, rid);

  const children = new Map<string, string[]>();
  for (const [child, parent] of g.cancerParents) push(children, parent, child);

  const trialClaims = new Map<string, string[]>();
  const drugClaims = new Map<string, string[]>();
  const cancerClaims = new Map<string, string[]>();
  const claimViews = new Map<string, ClaimView>();
  for (const c of g.claims.values()) {
    const trials = [...new Set(c.evidence.flatMap(l => (l.result ? trialsOfResult(g, l.result) : [])))].sort();
    claimViews.set(c.id, claimView(g, c, trials));
    for (const t of trials) push(trialClaims, t, c.id);
    for (const d of interventionDrugs(c.intervention)) push(drugClaims, d, c.id);
    push(cancerClaims, c.situation.cancer, c.id);
  }

  // A decision model names a drug through its options; an option's unanswered questions are absence claims about it.
  const models: ModelRef[] = [];
  const drugModels = new Map<string, ModelRef[]>();
  const consumers = g.consumers;
  for (const m of decisionModels) {
    const cited = new Set(m.options.flatMap(o => [...o.argumentsFor, ...o.argumentsAgainst].map(a => a.claim).concat(o.uncertainties)));
    const compiledTool = COMPILED_DECISION_TOOLS.find(t => t.compiled?.model === m.id);
    const toolId = consumers.find(u => u.claims.some(cl => cited.has(cl)))?.tool;
    const tool = compiledTool ?? (toolId ? toolById(toolId) : undefined);
    const ref: ModelRef = { id: m.id, title: m.title, cancer: m.situation.cancer, options: m.options.length, ...(tool ? { tool: { id: tool.id, href: `/tools/${tool.id}/`, name: tool.title } } : {}) };
    models.push(ref);
    for (const o of m.options) {
      for (const d of interventionDrugs(o.intervention)) push(drugModels, d, ref);
      for (const u of o.uncertainties) {
        const uc = g.claims.get(u);
        if (!uc) continue;
        for (const d of interventionDrugs(o.intervention)) push(drugClaims, d, uc.id);
      }
    }
  }

  const freshness = new Map<string, TrialFreshness[]>();
  for (const f of g.auditTrialFreshness(corpus)) push(freshness, f.trial, f);
  const closure = new Map<string, ClosureGap[]>();
  for (const gap of g.citeClosure()) push(closure, gap.claim, gap);

  return { g, claimViews, trialResults, trialClaims, drugClaims, cancerClaims, children, models, drugModels, freshness, closure, papers };
}

const ix = (): Index => (index ??= build());

// ---------------------------------------------------------------------------------------------------------------------
// FORMATTING
// ---------------------------------------------------------------------------------------------------------------------

const MEASURE: Record<string, string> = { "hazard-ratio": "HR", "odds-ratio": "OR", "risk-ratio": "RR", "rate-ratio": "rate ratio" };
const num = (n: number) => String(n);
const level = (ci: { levelPercent?: number }) => (ci.levelPercent !== undefined ? `${ci.levelPercent}% CI` : "CI");

function timeText(value: number, unit: string): string {
  const u = unit.replace(/s$/, "");
  const short = u === "month" ? "mo" : u === "year" ? "y" : u === "week" ? "wk" : u === "day" ? "d" : u;
  return `${num(value)} ${short}`;
}

/** The figure a result states, in the words its own fields give: nothing is computed or rounded. */
export function figureOf(r: PaperResult): string {
  const x = r as Record<string, unknown>;
  const groups = Array.isArray(x.groups) ? x.groups as Record<string, unknown>[] : [];
  switch (r.kind) {
    case "relative-effect": {
      const ci = r.confidenceInterval, bound = r.confidenceBound, cred = r.credibleInterval;
      const head = `${MEASURE[r.measure] ?? r.measure} ${num(r.estimate)}`;
      if (ci) return `${head} (${level(ci)} ${num(ci.lower)} to ${num(ci.upper)})`;
      if (cred) return `${head} (credible interval ${num(cred.lower)} to ${num(cred.upper)})`;
      if (bound) return `${head} (one-sided ${bound.direction} bound ${num(bound.value)})`;
      return head;
    }
    case "landmark-rate": {
      const lm = r.landmark === "time-not-stated" ? "" : ` at ${timeText(r.landmark.value, r.landmark.unit)}`;
      const parts = groups.map(g => `${g.group}: ${g.percent !== undefined ? (g.percent === "not-estimable" ? "not estimable" : `${g.percent}%`) : `${g.proportion}`}`);
      return parts.length ? `${parts.join("; ")}${lm}` : "rate as printed";
    }
    case "median-time-to-event": {
      const parts = groups.map(g => `${g.group}: median ${typeof g.median === "number" ? timeText(g.median, r.unit) : String(g.median).replace(/-/g, " ")}`);
      return parts.join("; ");
    }
    case "observed-proportion":
      return groups.map(g => `${g.group}: ${g.numerator}/${g.denominator}`).join("; ");
    case "reported-percentage":
      return groups.map(g => `${g.group}: ${g.percent !== undefined ? `${g.percent}%` : "range as printed"}`).join("; ");
    default:
      return String(r.kind).replace(/-/g, " ");
  }
}

function followUpOf(r: PaperResult): string | undefined {
  const f = (r as { followUp?: { statistic: string; value: number; unit: string } }).followUp;
  return f ? `${f.statistic} follow-up ${timeText(f.value, f.unit)}` : undefined;
}

function cutView(i: Index, rid: string, isHead: boolean): CutView {
  const cited = i.g.results.get(rid)!;
  const r = cited.result as PaperResult & { endpoint?: string; population?: string; maturity?: { final?: boolean }; analysis?: string };
  return {
    resultId: rid, pmid: cited.pmid, pubmedUrl: `https://pubmed.ncbi.nlm.nih.gov/${cited.pmid}/`, paper: i.papers.get(cited.pmid),
    endpoint: r.endpoint ?? String(r.kind), figure: figureOf(cited.result), population: r.population ?? "",
    followUp: followUpOf(cited.result),
    final: r.maturity?.final !== undefined ? r.maturity.final : r.analysis === "interim" ? false : undefined,
    isHead,
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// VIEWS
// ---------------------------------------------------------------------------------------------------------------------

/** The data cuts, claims and doubts the graph holds for one trial record, or null when it holds none. */
export function trialReasoningView(trialId: string): TrialReasoningView | null {
  const hit = caches.trial.get(trialId);
  if (hit !== undefined) return hit;
  const i = ix();
  const results = i.trialResults.get(trialId) ?? [];
  const claimIds = i.trialClaims.get(trialId) ?? [];
  if (!results.length && !claimIds.length) { caches.trial.set(trialId, null); return null; }

  const inTrial = new Set(results);
  const supersedes = (rid: string) => (i.g.results.get(rid)?.result as { supersedes?: string } | undefined)?.supersedes;
  const chains: ChainView[] = [];
  for (const head of results) {
    if (i.g.supersededBy(head)) continue;
    const path = [head];
    for (let e = supersedes(head); e && !path.includes(e) && i.g.results.has(e); e = supersedes(e)) path.push(e);
    path.reverse();
    // A result no later cut replaces and that replaces none is a single estimate, not a timeline; the claims that cite it state it.
    if (path.length < 2) continue;
    const cuts = path.map(rid => cutView(i, rid, rid === head));
    chains.push({ endpoint: cuts[cuts.length - 1].endpoint, population: cuts[cuts.length - 1].population, cuts });
  }
  // The same trial's chains in the order their latest cut was published, then by name, so the page does not shuffle.
  const latestYear = (c: ChainView) => c.cuts[c.cuts.length - 1].paper?.year ?? 0;
  chains.sort((a, b) => b.cuts.length - a.cuts.length || latestYear(b) - latestYear(a) || a.endpoint.localeCompare(b.endpoint));

  const claims = claimIds.map(id => i.claimViews.get(id)!).sort(byTier);
  const closure = claimIds.flatMap(id => i.closure.get(id) ?? []).filter(gap => gap.trials.includes(trialId) || inTrial.has(gap.cited))
    .map(gap => ({ ...gap, stratumCut: cutView(i, gap.stratum, true) }));
  const view: TrialReasoningView = {
    trial: trialId, supersessionChains: chains, claims,
    freshnessAlerts: i.freshness.get(trialId) ?? [], uncitedNullStrata: closure,
  };
  caches.trial.set(trialId, view);
  return view;
}

const TIER_ORDER: Record<GradeTier, number> = { high: 0, moderate: 1, low: 2, "very-low": 3, untested: 4 };
const byTier = (a: ClaimView, b: ClaimView) => TIER_ORDER[a.tier] - TIER_ORDER[b.tier] || a.id.localeCompare(b.id);

/** The claims about one medicine, by cancer and by kind, and the decision models that offer it; null when the graph has none. */
export function drugReasoningView(drugId: string): DrugReasoningView | null {
  const hit = caches.drug.get(drugId);
  if (hit !== undefined) return hit;
  const i = ix();
  const ids = i.drugClaims.get(drugId) ?? [];
  if (!ids.length) { caches.drug.set(drugId, null); return null; }

  const byCancer = new Map<string, DrugCancerView>();
  for (const id of ids) {
    const v = i.claimViews.get(id)!;
    const slot = byCancer.get(v.cancer) ?? { cancer: v.cancer, efficacy: [], overallSurvival: [], safety: [], absence: [], ongoingTrials: [] };
    byCancer.set(v.cancer, slot);
    if (v.kind === "absence") slot.absence.push(v);
    else if (v.kind === "safety") slot.safety.push(v);
    else if ((v.kind === "effect" || v.kind === "translation") && v.endpoint === "overall-survival") slot.overallSurvival.push(v);
    else if (v.kind === "effect" || v.kind === "translation" || v.kind === "rate") slot.efficacy.push(v);
    else continue;
    for (const t of v.ongoingTrials) if (!slot.ongoingTrials.includes(t)) slot.ongoingTrials.push(t);
  }
  const groups = [...byCancer.values()].filter(c => c.efficacy.length + c.overallSurvival.length + c.safety.length + c.absence.length > 0);
  for (const c of groups) { c.efficacy.sort(byTier); c.overallSurvival.sort(byTier); c.safety.sort(byTier); c.absence.sort(byTier); c.ongoingTrials.sort(); }
  groups.sort((a, b) => count(b) - count(a) || a.cancer.localeCompare(b.cancer));
  const view = groups.length
    ? { drug: drugId, byCancer: groups, decisionModels: i.drugModels.get(drugId) ?? [], claimCount: groups.reduce((n, c) => n + count(c), 0) }
    : null;
  caches.drug.set(drugId, view);
  return view;
}

const count = (c: DrugCancerView) => c.efficacy.length + c.overallSurvival.length + c.safety.length + c.absence.length;

/** The cancer id and every cancer below it in the corpus hierarchy. */
function coverOf(i: Index, cancerId: string): string[] {
  const out = [cancerId];
  for (let k = 0; k < out.length; k++) for (const c of i.children.get(out[k]) ?? []) if (!out.includes(c)) out.push(c);
  return out;
}

/**
 * Breast subtype records whose people the argument graph writes as breast cancer narrowed by `receptorStatus`: the graph
 * has no claim on the subtype's own id, so the subtype page reads the parent's claims and models that name its receptor
 * group. Each id is the corpus record's own definition ("HR-positive / HER2-negative breast cancer"), not a guess.
 */
const RECEPTOR_OF: Record<string, readonly string[]> = {
  tnbc: ["triple-negative"],
  "breast-her2-positive": ["her2-positive"],
  "breast-hr-positive": ["hr-positive-her2-negative"],
};

/** Whether a situation, written for an ancestor cancer, names the receptor group of this subtype page. */
const namesReceptor = (s: { receptorStatus?: readonly string[] }, cancerId: string) =>
  !!s.receptorStatus && (RECEPTOR_OF[cancerId] ?? []).some(r => s.receptorStatus!.includes(r as never));

function ancestorsOf(i: Index, cancerId: string): string[] {
  const out: string[] = [];
  for (let p = i.g.cancerParents.get(cancerId); p && !out.includes(p) && p !== cancerId; p = i.g.cancerParents.get(p)) out.push(p);
  return out;
}

function resolutionsFor(i: Index, model: DecisionModel): ResolutionTarget[] {
  let r = resolutions.get(model.id);
  if (!r) resolutions.set(model.id, (r = i.g.whatIfResolved(model, model.situation)));
  return r;
}

/** The decision models, certainty profile and open questions of one cancer, counting its subtypes; null when the graph has none. */
export function cancerReasoningView(cancerId: string): CancerReasoningView | null {
  const hit = caches.cancer.get(cancerId);
  if (hit !== undefined) return hit;
  const i = ix();
  const covers = coverOf(i, cancerId);
  const coverSet = new Set(covers);
  // A subtype with a receptor definition also reads the claims and models its ancestors wrote for that receptor group.
  const parents = RECEPTOR_OF[cancerId] ? ancestorsOf(i, cancerId) : [];
  const inScope = (cancer: string, s: { receptorStatus?: readonly string[] }) => coverSet.has(cancer) || (parents.includes(cancer) && namesReceptor(s, cancerId));
  const claimIds = [...new Set([...covers, ...parents].flatMap(c => i.cancerClaims.get(c) ?? []))].filter(id => inScope(i.g.claims.get(id)!.situation.cancer, i.g.claims.get(id)!.situation));
  const modelScope = decisionModels.filter(m => inScope(m.situation.cancer, m.situation));
  const modelIds = new Set(modelScope.map(m => m.id));
  const models = i.models.filter(m => modelIds.has(m.id));
  if (!claimIds.length && !models.length) { caches.cancer.set(cancerId, null); return null; }

  const tiers = EMPTY_TIERS();
  let openDefeaters = 0;
  const weak: ClaimView[] = [];
  for (const id of claimIds) {
    const v = i.claimViews.get(id)!;
    tiers[v.tier]++; openDefeaters += v.openDefeaters.length;
    if (v.tier === "low" || v.tier === "very-low") weak.push(v);
  }
  weak.sort((a, b) => TIER_ORDER[b.tier] - TIER_ORDER[a.tier] || b.openDefeaters.length - a.openDefeaters.length || a.id.localeCompare(b.id));

  const open: OpenQuestionView[] = [];
  for (const m of modelScope) {
    for (const t of resolutionsFor(i, m)) open.push({ kind: t.kind, id: t.id, statement: t.statement, model: m.id, modelTitle: m.title, options: t.options.length, claims: t.claims.length, unblocksOptions: t.unblocksOptions.length });
  }
  open.sort((a, b) => b.unblocksOptions - a.unblocksOptions || b.options - a.options || b.claims - a.claims || a.id.localeCompare(b.id) || a.model.localeCompare(b.model));
  // One entry per question: a defeater or registry id that two models share is listed once, with the first model's name.
  const seen = new Set<string>();
  const openQuestions = open.filter(q => !seen.has(`${q.kind}/${q.id}`) && !!seen.add(`${q.kind}/${q.id}`)).slice(0, 5);

  const view: CancerReasoningView = { cancer: cancerId, covers, models, claimCount: claimIds.length, tiers, openDefeaters, weakestClaims: weak.slice(0, 5), openQuestions };
  caches.cancer.set(cancerId, view);
  return view;
}

/** The entity ids that have a view: what the section can render, for tests and for reports. */
export function modeledEntities(): { trials: string[]; drugs: string[]; cancers: string[] } {
  const i = ix();
  const known = (kind: string) => (id: string) => graph().get(id)?.kind === kind;
  const trials = [...new Set([...i.trialResults.keys(), ...i.trialClaims.keys()])].filter(known("trial")).filter(t => trialReasoningView(t)).sort();
  const drugs = [...i.drugClaims.keys()].filter(known("drug")).filter(d => drugReasoningView(d)).sort();
  const cancerIds = new Set<string>();
  for (const c of [...i.cancerClaims.keys(), ...i.models.map(m => m.cancer), ...Object.keys(RECEPTOR_OF)]) {
    cancerIds.add(c);
    for (let p = i.g.cancerParents.get(c); p && !cancerIds.has(p); p = i.g.cancerParents.get(p)) cancerIds.add(p);
  }
  const cancers = [...cancerIds].filter(known("cancer")).filter(c => cancerReasoningView(c)).sort();
  return { trials, drugs, cancers };
}

/** The record kinds the section renders on. */
export const REASONING_KINDS = ["trial", "drug", "cancer"] as const;
