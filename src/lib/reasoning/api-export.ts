import { argumentGraph, decisionModels, namedSlices } from "@/data/reasoning";
import { DECISION_TOOLS } from "@/lib/decision-tools";
import { graph as corpusGraph } from "@/lib/graph";
import { EXPORT_LICENCE } from "@/lib/csv";
import type { ArgumentGraph, Claim } from "./argument";
import type { DecisionModel } from "./decision";
import { runReasoningEval } from "./eval";
import { interventionKey } from "./intervention";
import { auditPatterns, type PatternGap } from "./patterns";
import {
  GRADE_TIERS, gradeClaim, type ClaimGrade, type ClosureGap, type CrossTrialStaleness, type GradeTier, type OptionComparison,
  type OptionPair, type ResolutionTarget, type SupersessionAudit,
} from "./reasoner";
import { cancerAncestors, describeSituation, situationBranches, type Situation } from "./situation";

/**
 * THE REASONING API: one pure builder for the static files under /api/v1/reasoning/.
 *
 * scripts/build-reasoning-api.ts writes what this returns; the /reasoning/ page renders its index and audits on the
 * server; the workbench and the WebMCP tools fetch the files. All three read the same objects, so a figure on the
 * page is the figure in the file.
 *
 *   index.json              counts, GRADE tiers by slice, the eval summary, every decision model, the 25 open questions
 *                           whose answer would move the most options, claims and model inputs
 *   decisions/<id>.json     one decision model, compared at its own situation: options with graded arguments, the
 *                           downgrade ledger of each, head-to-head and incomparable pairs, conflicts, prerequisites,
 *                           open uncertainties with their registered trials, and the model's open questions
 *   claims.json             every claim, compact: tier, downgrades, open defeaters, cited PMIDs, trials, premises
 *   audits.json             the corpus audits: cite closure, coverage gaps, trial freshness, supersession, patterns
 *
 * Nothing here estimates a benefit or recommends an option. A decision is evaluated at its own stated situation, so an
 * option whose eligibility turns on something that situation leaves open (a biomarker, a stage) is `undetermined`, not
 * ineligible; a reader's own situation decides it. Tiers are certainty of evidence (GRADE), not size of effect.
 */

export const REASONING_API_VERSION = 1;
export const REASONING_API_BASE = "/api/v1/reasoning";
export const REASONING_DISCLAIMER = "Certainty tiers grade how sure the evidence is, not how large a benefit is. Not medical advice: a decision depends on details of a person's situation that these models leave open.";
const TOP_OPEN_QUESTIONS = 25;

/** The pilot slices by folder name, read directly from `src/data/reasoning/index.ts` so new slices are never missed. */
const SLICES: readonly (readonly [string, { readonly claims: readonly { id: string }[]; readonly decisions?: readonly { id: string }[] }])[] = namedSlices;

export type ApiTier = GradeTier;
export const API_TIERS: readonly ApiTier[] = [...GRADE_TIERS, "untested"];
export type TierCounts = Record<ApiTier, number>;

/** One step of a GRADE ledger that lowered the claim. Notes that changed nothing are left out. */
export type ApiDowngrade = { domain: string; steps: number; reason: string; status?: "open" | "residual" };

export type ApiClaim = {
  id: string;
  slice: string;
  cancer: string;
  kind: Claim["kind"];
  statement: string;
  tier: ApiTier;
  downgrades: ApiDowngrade[];
  openDefeaters: string[];
  citedPmids: string[];
  ongoingTrials: string[];
  premises: string[];
  /**
   * True when the claim has supporting results and every one of them is an earlier data cut whose later cut the claim
   * does not cite: the claim rests only on figures a newer cut has replaced. Absent otherwise, so that the claim file,
   * which every page of a client fetches, does not carry two empty fields on every row.
   */
  supersededOnly?: true;
  /** Each earlier cut the claim cites whose latest cut it does not: `earlier` is the cited result, `latest` the head of its chain. Absent when there is none. */
  supersededByCuts?: { earlier: string; latest: string }[];
};

export type ApiArgument = {
  claim: string;
  summary: string;
  statement: string;
  tier: ApiTier;
  downgrades: ApiDowngrade[];
  openDoubts: number;
  independentCohorts: number;
};

export type ApiOption = {
  id: string;
  label: string;
  /** One line per eligibility branch (`describeSituation`); several lines are alternatives. */
  appliesTo: string[];
  /**
   * The same branches as `appliesTo`, typed: each is a conjunction of dimension values, and the option applies to a
   * person inside any one. A client that holds a person's situation evaluates the option itself with
   * `evaluateEligibilityLite(branches, person)` (src/lib/reasoning/eligibility.ts), with no server and no schema library.
   */
  branches: Situation[];
  intervention: string[];
  requiresPrior: string[];
  conflictsWith: string[];
  eligibility: OptionComparison["eligibility"];
  missingDimensions: string[];
  verdict: OptionComparison["verdict"];
  strongestFor: ApiTier;
  strongestAgainst: ApiTier;
  independentCohorts: number;
  argumentsFor: ApiArgument[];
  argumentsAgainst: ApiArgument[];
  uncertainties: { claim: string; statement: string; ongoingTrials: string[] }[];
  openDefeaters: { id: string; kind: string; statement: string }[];
  dominatedBy: string[];
};

/** An open defeater or a registered trial, with what an answer would move. Option ids are `<model>/<option>`. */
export type ApiOpenQuestion = {
  kind: ResolutionTarget["kind"];
  id: string;
  statement: string;
  url?: string;
  models: string[];
  cancers: string[];
  options: string[];
  claims: string[];
  inputs: string[];
  unblocksOptions: string[];
  unblocksInputs: string[];
};

export type ApiDecision = {
  version: number;
  id: string;
  title: string;
  slice: string;
  cancer: string;
  situation: Situation;
  situationText: string;
  /**
   * The corpus's cancer hierarchy as it bears on this model: child to parent, for every cancer under or above a cancer the
   * model's situation or option branches name. `evaluateEligibilityLite(option.branches, person, cancerParents)` needs it
   * to read "colon cancer" as inside "colorectal"; the file holds it so the client needs nothing else.
   */
  cancerParents: Record<string, string>;
  /** What the options were compared for: the decision's own situation, never a person's. */
  evaluatedAt: "decision-situation";
  options: ApiOption[];
  ranking: string[];
  pairs: OptionPair[];
  openQuestions: ApiOpenQuestion[];
  tiers: TierCounts;
  attribution: string;
  disclaimer: string;
};

export type ApiDecisionSummary = {
  id: string; title: string; slice: string; cancer: string; options: number; headToHead: number; incomparable: number; openQuestions: number; url: string;
};

export type ApiSliceSummary = { id: string; decision?: string; cancers: string[]; claims: number; tiers: TierCounts };

export type ApiEvalSummary = { version: string; compositePct: number; assertionPct: number; checks: number; passed: number; axes: { axis: string; passed: number; total: number; pct: number }[] };

export type ApiIndex = {
  version: number;
  counts: { slices: number; claims: number; defeaters: number; openDefeaters: number; inputs: number; decisions: number; options: number; openQuestions: number };
  tiers: TierCounts;
  slices: ApiSliceSummary[];
  eval: ApiEvalSummary;
  decisions: ApiDecisionSummary[];
  openQuestions: ApiOpenQuestion[];
  /** The same ranking within each cancer a decision model is about, up to 25 each, so a cancer's questions are not cut by the corpus-wide top 25. */
  openQuestionsByCancer: Record<string, ApiOpenQuestion[]>;
  /** How many open questions each cancer has in all, before the lists above are cut to 25. */
  openQuestionCountsByCancer: Record<string, number>;
  files: { index: string; claims: string; audits: string; decision: string };
  attribution: string;
  disclaimer: string;
};

export type ApiClaims = { version: number; count: number; claims: ApiClaim[]; attribution: string; disclaimer: string };

export type ApiAudits = {
  version: number;
  citeClosure: { count: number; rows: ClosureGap[] };
  coverageGaps: { claims: number; cells: number; rows: { claim: string; cancer: string; cells: Record<string, string>[] }[] };
  trialFreshness: { count: number; staleFigures: number; missingHeadPaper: number; rows: { trial: string; latest: string; status: string; detail: string }[] };
  supersession: SupersessionAudit;
  crossTrial: { count: number; rows: CrossTrialStaleness[] };
  patterns: { drugsAudited: number; absencesAudited: number; cardsAudited: number; gaps: number; byPattern: Record<PatternGap["pattern"], number>; rows: PatternGap[] };
  attribution: string;
};

export type ReasoningApi = { index: ApiIndex; claims: ApiClaims; audits: ApiAudits; decisions: ApiDecision[] };

export const trialUrl = (nct: string) => `https://clinicaltrials.gov/study/${nct}`;
export const pubmedUrl = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
export const decisionFile = (id: string) => `${REASONING_API_BASE}/decisions/${id}.json`;

const emptyTiers = (): TierCounts => ({ high: 0, moderate: 0, low: 0, "very-low": 0, untested: 0 });
const tierRank = (t: ApiTier) => API_TIERS.indexOf(t);

function downgrades(grade: ClaimGrade): ApiDowngrade[] {
  return grade.ledger.filter(e => e.steps > 0).map(e => ({ domain: e.domain, steps: e.steps, reason: e.reason, ...(e.status ? { status: e.status } : {}) }));
}

function claimSlices(): Map<string, string> {
  const out = new Map<string, string>();
  for (const [slice, data] of SLICES) for (const c of data.claims) out.set(c.id, slice);
  return out;
}

function modelSlices(): Map<string, string> {
  const out = new Map<string, string>();
  for (const [slice, data] of SLICES) for (const d of data.decisions ?? []) out.set(d.id, slice);
  return out;
}

/** Open defeaters on a claim or on anything it rests on. */
function openDefeatersOf(g: ArgumentGraph, id: string): string[] {
  return [...new Set([id, ...g.premisesOf(id)].flatMap(c => g.defeatersOn(c).filter(d => d.status === "open").map(d => d.id)))];
}

/** The latest cut of a result's chain, stopping on a cycle. */
function latestCut(g: ArgumentGraph, rid: string): string {
  const seen = new Set([rid]);
  let cur = rid;
  for (let next = g.supersededBy(cur); next && !seen.has(next); next = g.supersededBy(cur)) { seen.add(next); cur = next; }
  return cur;
}

/** The earlier cuts a claim cites whose latest cut it does not, and whether those are all the claim's support rests on. */
function supersededCuts(g: ArgumentGraph, c: Claim): Pick<ApiClaim, "supersededOnly" | "supersededByCuts"> {
  const cited = new Set(c.evidence.flatMap(l => (l.result ? [l.result] : [])));
  const stale = (rid: string) => {
    if (!g.supersededBy(rid)) return undefined;
    const latest = latestCut(g, rid);
    return cited.has(latest) ? undefined : { earlier: rid, latest };
  };
  const rows = new Map<string, { earlier: string; latest: string }>();
  for (const l of c.evidence) if (l.result) { const s = stale(l.result); if (s) rows.set(l.result, s); }
  const supporting = [...new Set(c.evidence.filter(l => l.direction === "supports" && l.result && g.results.has(l.result)).map(l => l.result!))];
  if (!rows.size) return {};
  return {
    ...(supporting.length > 0 && supporting.every(rid => rows.has(rid)) ? { supersededOnly: true as const } : {}),
    supersededByCuts: [...rows.values()].sort((a, b) => a.earlier.localeCompare(b.earlier)),
  };
}

function exportClaim(g: ArgumentGraph, c: Claim, slice: string): ApiClaim {
  const grade = gradeClaim(g, c.id);
  const pmids = c.evidence.flatMap(l => (l.result && g.results.get(l.result) ? [g.results.get(l.result)!.pmid] : []));
  return {
    id: c.id, slice, cancer: c.situation.cancer, kind: c.kind, statement: c.statement, tier: grade.tier,
    downgrades: downgrades(grade), openDefeaters: openDefeatersOf(g, c.id), citedPmids: [...new Set(pmids)],
    ongoingTrials: [...new Set(c.searches.flatMap(s => s.ongoingTrials ?? []))], premises: c.premises,
    ...supersededCuts(g, c),
  };
}

function exportArgument(g: ArgumentGraph, a: OptionComparison["for"][number]): ApiArgument {
  const c = g.claims.get(a.claim);
  return {
    claim: a.claim, summary: a.summary, statement: c?.statement ?? "", tier: a.tier,
    downgrades: c ? downgrades(gradeClaim(g, a.claim)) : [], openDoubts: a.openDoubts, independentCohorts: a.independentCohorts,
  };
}

const sortQuestions = (a: ApiOpenQuestion, b: ApiOpenQuestion) =>
  b.unblocksOptions.length - a.unblocksOptions.length
  || b.unblocksInputs.length - a.unblocksInputs.length
  || b.options.length - a.options.length
  || b.claims.length - a.claims.length
  || b.inputs.length - a.inputs.length
  || a.id.localeCompare(b.id);

/** A model's open questions, with option ids prefixed by the model so questions from several models can be merged. */
function modelQuestions(g: ArgumentGraph, m: DecisionModel): ApiOpenQuestion[] {
  return g.whatIfResolved(m, m.situation).map(t => ({
    kind: t.kind, id: t.id, statement: t.statement, ...(t.kind === "ongoing-trial" ? { url: trialUrl(t.id) } : {}),
    models: [m.id], cancers: [m.situation.cancer],
    options: t.options.map(o => `${m.id}/${o}`), claims: t.claims, inputs: t.inputs,
    unblocksOptions: t.unblocksOptions.map(o => `${m.id}/${o}`), unblocksInputs: t.unblocksInputs,
  }));
}

/**
 * Open questions across every model, one row per defeater or trial: a question several decisions share counts every
 * option it moves, which is what makes it worth answering first. The order is the engine's (`whatIfResolved`).
 */
export function mergeOpenQuestions(rows: ApiOpenQuestion[]): ApiOpenQuestion[] {
  const merged = new Map<string, ApiOpenQuestion>();
  const union = (a: string[], b: string[]) => [...new Set([...a, ...b])];
  for (const r of rows) {
    const key = `${r.kind}:${r.id}`;
    const m = merged.get(key);
    if (!m) { merged.set(key, { ...r }); continue; }
    merged.set(key, {
      ...m,
      // A trial's statement names the claims it would answer in each model; keep every one.
      statement: m.statement === r.statement ? m.statement : `${m.statement}; ${r.statement.replace(/^would answer /, "")}`,
      models: union(m.models, r.models), cancers: union(m.cancers, r.cancers), options: union(m.options, r.options),
      claims: union(m.claims, r.claims), inputs: union(m.inputs, r.inputs),
      unblocksOptions: union(m.unblocksOptions, r.unblocksOptions), unblocksInputs: union(m.unblocksInputs, r.unblocksInputs),
    });
  }
  return [...merged.values()].sort(sortQuestions);
}

/** The child-to-parent links of every cancer at or below, and every ancestor of, a cancer a model's situation or option branches name. */
function decisionCancerParents(g: ArgumentGraph, m: DecisionModel): Record<string, string> {
  const named = new Set([m.situation.cancer, ...m.options.flatMap(o => situationBranches(o.appliesTo).map(b => b.cancer))]);
  const out: Record<string, string> = {};
  for (const [child, parent] of g.cancerParents) if ([child, ...cancerAncestors(child, g.cancerParents)].some(c => named.has(c))) out[child] = parent;
  for (const c of named) {
    for (let cur: string | undefined = c; cur;) {
      const up = g.cancerParents.get(cur);
      if (!up || out[cur] === up) break;
      out[cur] = up;
      cur = up;
    }
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}

function exportDecision(g: ArgumentGraph, m: DecisionModel, slice: string, withQuestions = true): ApiDecision {
  const cmp = g.compareOptions(m, m.situation);
  const byId = new Map(m.options.map(o => [o.id, o]));
  const tiers = emptyTiers();
  const options: ApiOption[] = cmp.options.map(o => {
    const src = byId.get(o.id)!;
    const argumentsFor = o.for.map(a => exportArgument(g, a));
    const argumentsAgainst = o.against.map(a => exportArgument(g, a));
    for (const a of [...argumentsFor, ...argumentsAgainst]) tiers[a.tier]++;
    return {
      id: o.id, label: o.label,
      appliesTo: situationBranches(src.appliesTo).map(b => describeSituation(b)),
      branches: situationBranches(src.appliesTo),
      intervention: src.intervention.map(interventionKey), requiresPrior: src.requiresPrior, conflictsWith: src.conflictsWith,
      eligibility: o.eligibility, missingDimensions: o.missingDimensions, verdict: o.verdict,
      strongestFor: o.strongestFor, strongestAgainst: o.strongestAgainst, independentCohorts: o.independentCohorts,
      argumentsFor, argumentsAgainst, uncertainties: o.uncertainties,
      openDefeaters: o.openDefeaters.map(id => {
        const d = g.defeaters.find(x => x.id === id);
        return { id, kind: d?.kind ?? "", statement: d?.statement ?? "" };
      }),
      dominatedBy: o.dominatedBy,
    };
  });
  return {
    version: REASONING_API_VERSION, id: m.id, title: m.title, slice, cancer: m.situation.cancer, situation: m.situation,
    situationText: describeSituation(m.situation), cancerParents: decisionCancerParents(g, m), evaluatedAt: "decision-situation",
    options, ranking: cmp.ranking, pairs: cmp.pairs, openQuestions: withQuestions ? modelQuestions(g, m).sort(sortQuestions) : [], tiers,
    attribution: EXPORT_LICENCE, disclaimer: REASONING_DISCLAIMER,
  };
}

/** The text a decision-tool card prints, so the pattern audit does not ask a card with no figure for a model input. */
function cardText(use: string): string | undefined {
  const [tool, card] = use.split("#");
  const c = DECISION_TOOLS.find(t => t.id === tool)?.cards.find(x => x.id === card);
  return c ? [c.title, c.meaning, ...c.quotes.map(q => q.text), ...(c.questions ?? [])].join(" ") : undefined;
}

function exportAudits(g: ArgumentGraph): ApiAudits {
  const closure = g.citeClosure();
  const coverage = [...g.claims.values()].map(c => ({ claim: c.id, cancer: c.situation.cancer, cells: g.coverageGaps(c) as Record<string, string>[] })).filter(r => r.cells.length);
  const fresh = g.auditTrialFreshness(corpusGraph()).map(r => ({ trial: r.trial, latest: r.latest, status: r.status, detail: r.detail }));
  const cross = g.auditCrossTrialFreshness();
  const pat = auditPatterns(g, { cardText });
  const byPattern = { "adjuvant-drug-evidence": 0, "absence-bridge": 0, "decision-card-integrity": 0 } as Record<PatternGap["pattern"], number>;
  for (const gap of pat.gaps) byPattern[gap.pattern]++;
  return {
    version: REASONING_API_VERSION,
    citeClosure: { count: closure.length, rows: closure },
    coverageGaps: { claims: coverage.length, cells: coverage.reduce((n, r) => n + r.cells.length, 0), rows: coverage },
    trialFreshness: { count: fresh.length, staleFigures: fresh.filter(r => r.status === "stale-figures").length, missingHeadPaper: fresh.filter(r => r.status === "missing-head-paper").length, rows: fresh },
    supersession: g.auditSupersession(),
    crossTrial: { count: cross.length, rows: cross },
    patterns: { drugsAudited: pat.drugsAudited, absencesAudited: pat.absencesAudited, cardsAudited: pat.cardsAudited, gaps: pat.gaps.length, byPattern, rows: pat.gaps },
    attribution: EXPORT_LICENCE,
  };
}

function exportEval(): ApiEvalSummary {
  const r = runReasoningEval();
  return { version: r.version, compositePct: r.compositePct, assertionPct: r.assertionPct, checks: r.checks.length, passed: r.checks.filter(c => c.passed).length, axes: r.axes };
}

let cached: ReasoningApi | undefined;

/** What the eval field says of a graph that was handed in: the benchmark is run on the real graph only. */
const EVAL_NOT_RUN: ApiEvalSummary = { version: "not-run", compositePct: 0, assertionPct: 0, checks: 0, passed: 0, axes: [] };

const EMPTY_AUDITS = (): ApiAudits => ({
  version: REASONING_API_VERSION,
  citeClosure: { count: 0, rows: [] },
  coverageGaps: { claims: 0, cells: 0, rows: [] },
  trialFreshness: { count: 0, staleFigures: 0, missingHeadPaper: 0, rows: [] },
  supersession: { edges: 0, heads: [], cycles: [], branches: [], cohortMismatches: [], unnotedCitations: [], landmarkMismatches: [], assessorMismatches: [] },
  crossTrial: { count: 0, rows: [] },
  patterns: { drugsAudited: 0, absencesAudited: 0, cardsAudited: 0, gaps: 0, byPattern: { "adjuvant-drug-evidence": 0, "absence-bridge": 0, "decision-card-integrity": 0 }, rows: [] },
  attribution: EXPORT_LICENCE,
});

/** What `buildReasoningApi` builds and what it skips. All three are on unless a caller that only reads the claim and decision files turns them off. */
export type ReasoningApiOptions = {
  /** The eval summary to print. With a graph handed in it is not run: this, or "not-run". */
  eval?: ApiEvalSummary;
  /** Build audits.json. Off, it is the right shape and empty. */
  audits?: boolean;
  /** Rank each decision's open questions, which is the slowest part of a build. Off, the lists are empty. */
  openQuestions?: boolean;
};

/**
 * Every file of the reasoning API, as objects. With no argument it is built once per process over the real graph: the
 * graph, the grades and the eval are fixed for a build. Given a graph (an edited copy, a probe's mutation) it is built
 * fresh and never cached, and the eval is not run on it: `eval` is `options.eval` or says "not-run", which also keeps
 * the eval's own probes from calling the eval.
 */
export function buildReasoningApi(graph?: ArgumentGraph, options: ReasoningApiOptions = {}): ReasoningApi {
  if (!graph && cached) return cached;
  const g = graph ?? argumentGraph();
  const sliceOf = claimSlices();
  const modelSlice = modelSlices();

  const claimRows = [...g.claims.values()].map(c => exportClaim(g, c, sliceOf.get(c.id) ?? "unassigned"));
  const tiers = emptyTiers();
  for (const c of claimRows) tiers[c.tier]++;

  const decisions = decisionModels.map(m => exportDecision(g, m, modelSlice.get(m.id) ?? "unassigned", options.openQuestions !== false));
  const allQuestions = mergeOpenQuestions(decisions.flatMap(d => d.openQuestions));

  const cancerQuestions = [...new Set(decisions.map(d => d.cancer))].sort().map(cancer =>
    [cancer, mergeOpenQuestions(decisions.filter(d => d.cancer === cancer).flatMap(d => d.openQuestions))] as const);

  const slices: ApiSliceSummary[] = SLICES.map(([id, data]) => {
    const rows = claimRows.filter(c => c.slice === id);
    const t = emptyTiers();
    for (const c of rows) t[c.tier]++;
    return { id, decision: data.decisions?.[0]?.id, cancers: [...new Set(rows.map(c => c.cancer))].sort(), claims: rows.length, tiers: t };
  });

  const index: ApiIndex = {
    version: REASONING_API_VERSION,
    counts: {
      slices: SLICES.length, claims: g.claims.size, defeaters: g.defeaters.length, openDefeaters: g.defeaters.filter(d => d.status === "open").length,
      inputs: g.inputs.length, decisions: decisions.length, options: decisions.reduce((n, d) => n + d.options.length, 0), openQuestions: allQuestions.length,
    },
    tiers,
    slices,
    eval: graph ? (options.eval ?? EVAL_NOT_RUN) : exportEval(),
    decisions: decisions.map(d => ({
      id: d.id, title: d.title, slice: d.slice, cancer: d.cancer, options: d.options.length,
      headToHead: d.pairs.filter(p => p.relation === "head-to-head").length, incomparable: d.pairs.filter(p => p.relation === "incomparable").length,
      openQuestions: d.openQuestions.length, url: decisionFile(d.id),
    })),
    openQuestions: allQuestions.slice(0, TOP_OPEN_QUESTIONS),
    openQuestionsByCancer: Object.fromEntries(cancerQuestions.map(([cancer, rows]) => [cancer, rows.slice(0, TOP_OPEN_QUESTIONS)])),
    openQuestionCountsByCancer: Object.fromEntries(cancerQuestions.map(([cancer, rows]) => [cancer, rows.length])),
    files: { index: `${REASONING_API_BASE}/index.json`, claims: `${REASONING_API_BASE}/claims.json`, audits: `${REASONING_API_BASE}/audits.json`, decision: `${REASONING_API_BASE}/decisions/{id}.json` },
    attribution: EXPORT_LICENCE,
    disclaimer: REASONING_DISCLAIMER,
  };

  const api: ReasoningApi = {
    index,
    claims: { version: REASONING_API_VERSION, count: claimRows.length, claims: claimRows, attribution: EXPORT_LICENCE, disclaimer: REASONING_DISCLAIMER },
    audits: options.audits === false ? EMPTY_AUDITS() : exportAudits(g),
    decisions,
  };
  if (!graph) cached = api;
  return api;
}

/** The files to write, by path under public/api/v1/reasoning/. */
export function reasoningApiFiles(api: ReasoningApi = buildReasoningApi()): { path: string; data: unknown }[] {
  return [
    { path: "index.json", data: api.index },
    { path: "claims.json", data: api.claims },
    { path: "audits.json", data: api.audits },
    ...api.decisions.map(d => ({ path: `decisions/${d.id}.json`, data: d })),
  ];
}

/** Tier order for sorting, most certain first. */
export const compareTiers = (a: ApiTier, b: ApiTier) => tierRank(a) - tierRank(b);
