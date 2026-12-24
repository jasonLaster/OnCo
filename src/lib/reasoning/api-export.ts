import { CLAIM_INDEX_FILE, packClaims, type ClaimIndex } from "./claim-index";
import { argumentGraph, decisionModels, namedSlices } from "@/data/reasoning";
import { REGULATORY_RECORDS, type RegulatoryRecord } from "@/data/reasoning/regulatory";
import { DECISION_TOOLS } from "@/lib/decision-tools";
import { graph as corpusGraph } from "@/lib/graph";
import { routeFor } from "@/lib/kinds";
import { EXPORT_LICENCE } from "@/lib/csv";
import type { ArgumentGraph, Claim } from "./argument";
import type { DecisionModel } from "./decision";
import { runReasoningEval } from "./eval";
import { buildLineageContext } from "./lineage";
import { corpusLineageContext, lineageCorpus } from "./lineage-export";
import { auditPatterns, type PatternGap } from "./patterns";
import { claimProofRoots, computeGraphSha256 } from "./proof";
import { emptyTierCounts, latestCut, modelOpenQuestions, projectClaim, projectModelOverview, type ArgumentProjection, type LedgerStep } from "./projection";
import {
  GRADE_TIERS, type ClosureGap, type CrossTrialStaleness, type GradeTier, type OptionComparison,
  type OptionPair, type ResolutionTarget, type SupersessionAudit,
} from "./reasoner";
import { cancerAncestors, situationBranches, type Situation } from "./situation";
import { replayRegulatoryAsOf, type RegulatoryTransition } from "./statements";
import { cutViewFor, trialsOfResult } from "./trial-outcomes";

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
 *   claims.json             every claim as a named v1 object: tier, downgrades, open defeaters, cited PMIDs, trials, premises
 *   claim-index-v2.json    the same claims as tuples for the workbench and WebMCP
 *   audits.json             the corpus audits: cite closure, coverage gaps, trial freshness, supersession, patterns
 *   timeline.json           what changed over time: every chain of data cuts, earliest to latest, with the claims still
 *                           citing an earlier cut; and every dated regulatory event, with the changes in fixed windows
 *                           replayed by `replayRegulatoryAsOf`
 *
 * index.json and claims.json carry `proof`: the SHA-256 of the whole argument graph they were built from and the Merkle
 * root over every claim's proof bundle (src/lib/reasoning/proof.ts). Each claim's own root is in the proof manifest
 * (scripts/build-proof-api.ts), not on its row: the tuple index is fetched whole and held to about half a kilobyte a claim.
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
export type ApiDowngrade = LedgerStep;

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

/** One graded argument for or against an option (projection.ts `projectModelOverview`). */
export type ApiArgument = ArgumentProjection;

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
  /**
   * The backbones the option's trials gave with it that `intervention` does not name, one drug list per backbone
   * (`DecisionOption.coAdministered`); present only when declared. The browser's safety gates read them.
   */
  coAdministered?: string[][];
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
  files: { index: string; claims: string; audits: string; decision: string; timeline: string };
  /** Absent from a build over a graph handed in, unless asked for. */
  proof?: ApiProof;
  attribution: string;
  disclaimer: string;
};

/**
 * What the files were built from, as hashes a reader can check: `graphSha256` is `computeGraphSha256` of the argument
 * graph, `claimsMerkleRoot` the Merkle root over `claim|<id>|<proof root>` of every claim (`claimProofRoots`).
 */
export type ApiProof = { graphSha256: string; claimsMerkleRoot: string; claims: number };

export type ApiClaims = { version: number; count: number; proof?: ApiProof; claims: ApiClaim[]; attribution: string; disclaimer: string };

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

/** One data cut of a result, as the timeline prints it. */
export type ApiTimelineCut = {
  resultId: string;
  pmid: string;
  /** The year of the cut's paper, when the corpus records the paper. Never estimated. */
  year?: number;
  /** The OnCo page of the cut's paper, when the corpus holds the paper. */
  paperRoute?: string;
  figure: string;
  followUp?: string;
  /** False when the paper calls the analysis interim or immature. */
  final?: boolean;
};

/** One chain of data cuts of one estimate, earliest first and its latest cut (the head) last. */
export type ApiSupersessionChain = {
  head: string;
  /** Corpus trial ids the head's cohort belongs to. */
  trials: string[];
  endpoint: string;
  /** The people the latest cut counts, as its paper words them. */
  population: string;
  cuts: ApiTimelineCut[];
  /** Claims that cite the latest cut. */
  citingHead: string[];
  /** Claims that cite an earlier cut of this chain and not the latest: they print a replaced figure. */
  citingEarlierOnly: string[];
};

/** A dated regulatory record as a status change: what took effect, what it replaced, what it touches. */
export type ApiRegulatoryEvent = {
  id: string;
  authority: RegulatoryRecord["authority"];
  identifier: string;
  kind: RegulatoryTransition["kind"];
  /** The status it took effect with (for a record since replaced, the status it held while in force). */
  status: RegulatoryRecord["status"];
  /** True when a later record has replaced this one. */
  replaced: boolean;
  /** As exact as the source: `2023`, `2023-05` or `2023-05-02`. */
  date: string;
  precision: RegulatoryTransition["precision"];
  supersedes?: string;
  summary: string;
  url: string;
  checkedOn: string;
  affectedClaims: string[];
  affectedToolCards: string[];
};

/** A record no source we hold dates: listed, never placed on the timeline by a guess. */
export type ApiRegulatoryUndated = Pick<ApiRegulatoryEvent, "id" | "authority" | "identifier" | "status" | "summary" | "url" | "checkedOn" | "affectedClaims" | "affectedToolCards"> & { note: string };

/** `replayRegulatoryAsOf(records, asOf, current)`, compact: every change in (asOf, current]. */
export type ApiRegulatoryWindow = {
  asOf: string;
  current: string;
  transitions: Pick<RegulatoryTransition, "recordId" | "kind" | "date" | "certainty" | "to">[];
  statusChanges: { recordId: string; asOf: string; current: string }[];
  affectedClaims: string[];
  affectedToolCards: string[];
};

export type ApiTimeline = {
  version: number;
  /** Newest latest cut first; within a chain, earliest cut first. */
  supersessions: ApiSupersessionChain[];
  regulatory: {
    /** The earliest and latest dates any regulatory source we hold was read. `checkedTo` is the timeline's "now". */
    checkedFrom: string;
    checkedTo: string;
    /** Oldest first. */
    events: ApiRegulatoryEvent[];
    undated: ApiRegulatoryUndated[];
    /** Changes since the earliest reading, and since the start of this year and of two and five years ago. */
    windows: ApiRegulatoryWindow[];
  };
  /** The slice of every claim the timeline names, so a client can open its provenance file. */
  claimSlices: Record<string, string>;
  /** The OnCo page of every trial the timeline names that the corpus holds. */
  trialRoutes: Record<string, string>;
  attribution: string;
  disclaimer: string;
};

export type ReasoningApi = { index: ApiIndex; claims: ClaimIndex; fullClaims: ApiClaims; audits: ApiAudits; decisions: ApiDecision[]; timeline: ApiTimeline };

export const trialUrl = (nct: string) => `https://clinicaltrials.gov/study/${nct}`;
export const pubmedUrl = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
export const decisionFile = (id: string) => `${REASONING_API_BASE}/decisions/${id}.json`;

const emptyTiers = (): TierCounts => emptyTierCounts();
const tierRank = (t: ApiTier) => API_TIERS.indexOf(t);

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

/** A claim row of claims.json: the projection's fields this file has always carried, in the same order. */
function exportClaim(g: ArgumentGraph, c: Claim, slice: string): ApiClaim {
  const p = projectClaim(g, c.id);
  return {
    id: p.id, slice, cancer: p.cancer, kind: p.kind, statement: p.statement, tier: p.tier,
    downgrades: p.downgrades, openDefeaters: p.openDefeatersWithPremises, citedPmids: p.citedPmids,
    ongoingTrials: p.ongoingTrials, premises: p.premises,
    // Sparse: the claim file is fetched whole, so a claim with no superseded cut carries neither field.
    ...(p.supersededOnly ? { supersededOnly: true as const } : {}),
    ...(p.supersededByCuts.length ? { supersededByCuts: p.supersededByCuts } : {}),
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
  return modelOpenQuestions(g, m).map(t => ({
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
  // Every ancestor, to the root: the descendant pass above already links a named cancer to its parent, so the walk
  // cannot stop at the first link it finds set. A patient stated at an ancestor (biliary tract cancer, above
  // incidental gallbladder cancer) is read against a subtype's branches only if the file holds the whole chain.
  for (const c of named) {
    const seen = new Set<string>();
    for (let cur: string | undefined = c; cur && !seen.has(cur);) {
      seen.add(cur);
      const up = g.cancerParents.get(cur);
      if (!up) break;
      out[cur] = up;
      cur = up;
    }
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}

function exportDecision(g: ArgumentGraph, m: DecisionModel, slice: string, withQuestions = true): ApiDecision {
  const o = projectModelOverview(g, m);
  const backbones = new Map(m.options.flatMap(x => (x.coAdministered ? [[x.id, x.coAdministered.map(alt => [...alt])] as const] : [])));
  const options: ApiOption[] = o.options.map(x => ({
    id: x.id, label: x.label, appliesTo: x.appliesTo, branches: x.branches,
    intervention: x.intervention, ...(backbones.has(x.id) ? { coAdministered: backbones.get(x.id) } : {}),
    requiresPrior: x.requiresPrior, conflictsWith: x.conflictsWith,
    eligibility: x.eligibility, missingDimensions: x.missingDimensions, verdict: x.verdict,
    strongestFor: x.strongestFor, strongestAgainst: x.strongestAgainst, independentCohorts: x.independentCohorts,
    argumentsFor: x.argumentsFor, argumentsAgainst: x.argumentsAgainst, uncertainties: x.uncertainties,
    openDefeaters: x.openDefeaters, dominatedBy: x.dominatedBy,
  }));
  return {
    version: REASONING_API_VERSION, id: m.id, title: m.title, slice, cancer: o.cancer, situation: m.situation,
    situationText: o.situationText, cancerParents: decisionCancerParents(g, m), evaluatedAt: "decision-situation",
    options, ranking: o.ranking, pairs: o.pairs, openQuestions: withQuestions ? modelQuestions(g, m).sort(sortQuestions) : [], tiers: { ...o.tiers },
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

// ---------------------------------------------------------------------------------------------------------------------
// TIMELINE
// ---------------------------------------------------------------------------------------------------------------------

/** The cut a result replaced, read from the result itself; undefined when none or when the graph does not hold it. */
function earlierCut(g: ArgumentGraph, rid: string): string | undefined {
  const e = (g.results.get(rid)?.result as { supersedes?: string } | undefined)?.supersedes;
  return e && e !== rid && g.results.has(e) ? e : undefined;
}

/** Every chain of data cuts in the graph, by its latest cut, and the claims that cite each end of it. */
function exportSupersessions(g: ArgumentGraph): ApiSupersessionChain[] {
  const citing = new Map<string, string[]>();
  const stale = new Map<string, string[]>();
  const push = (m: Map<string, string[]>, k: string, v: string) => { const l = m.get(k); if (!l) m.set(k, [v]); else if (!l.includes(v)) l.push(v); };
  for (const c of g.claims.values()) {
    for (const l of c.evidence) if (l.result) push(citing, l.result, c.id);
    for (const s of projectClaim(g, c.id).supersededByCuts) push(stale, s.latest, c.id);
  }
  const chains: { chain: ApiSupersessionChain; year: number }[] = [];
  for (const head of g.results.keys()) {
    if (g.supersededBy(head) || !earlierCut(g, head) || latestCut(g, head) !== head) continue;
    const path = [head];
    for (let e = earlierCut(g, head); e && !path.includes(e); e = earlierCut(g, e)) path.push(e);
    path.reverse();
    const views = path.map(rid => cutViewFor(rid, rid === head, { g }));
    const cuts: ApiTimelineCut[] = views.map(v => ({
      resultId: v.resultId, pmid: v.pmid,
      ...(v.paper?.year !== undefined ? { year: v.paper.year } : {}),
      ...(v.paper ? { paperRoute: v.paper.route } : {}),
      figure: v.figure,
      ...(v.followUp ? { followUp: v.followUp } : {}),
      ...(v.final !== undefined ? { final: v.final } : {}),
    }));
    const last = views[views.length - 1];
    chains.push({
      chain: {
        head, trials: trialsOfResult(g, head), endpoint: last.endpoint, population: last.population, cuts,
        citingHead: [...(citing.get(head) ?? [])].sort(), citingEarlierOnly: [...(stale.get(head) ?? [])].sort(),
      },
      year: cuts[cuts.length - 1].year ?? 0,
    });
  }
  return chains.sort((a, b) => b.year - a.year || b.chain.cuts.length - a.chain.cuts.length || a.chain.head.localeCompare(b.chain.head)).map(x => x.chain);
}

const replayed = (records: readonly RegulatoryRecord[], asOf: string, current: string): ApiRegulatoryWindow => {
  const r = replayRegulatoryAsOf(records, asOf, current);
  return {
    asOf: r.asOf, current: r.current,
    transitions: r.transitions.map(t => ({ recordId: t.recordId, kind: t.kind, date: t.date, certainty: t.certainty, to: t.to })),
    statusChanges: r.statusChanges, affectedClaims: r.affectedClaims, affectedToolCards: r.affectedToolCards,
  };
};

/**
 * The regulatory chain as a timeline. Every dated record is a transition of `replayRegulatoryAsOf` over the whole of
 * time up to the latest date a source was read, so its kind (took effect, replaced, terminated, withdrawn) is the
 * replay's and not re-derived here. "Now" is that latest reading, not the build date: the file says what the sources
 * said when they were read, and a rebuild on another day prints the same file.
 */
function exportRegulatory(records: readonly RegulatoryRecord[]): ApiTimeline["regulatory"] {
  const checked = records.map(r => r.checkedOn).sort();
  const checkedFrom = checked[0] ?? "1970-01-01", checkedTo = checked[checked.length - 1] ?? "1970-01-01";
  const byId = new Map(records.map(r => [r.id, r]));
  const replaced = new Set(records.flatMap(r => (r.supersedes ? [r.supersedes] : [])));
  const all = replayRegulatoryAsOf(records, "0001-01-01", checkedTo);
  const events: ApiRegulatoryEvent[] = all.transitions.map(t => {
    const r = byId.get(t.recordId)!;
    return {
      id: r.id, authority: r.authority, identifier: r.identifier, kind: t.kind, status: t.to, replaced: replaced.has(r.id) || r.status === "superseded",
      date: t.date, precision: t.precision, ...(t.supersedes ? { supersedes: t.supersedes } : {}),
      summary: r.summary, url: r.url, checkedOn: r.checkedOn, affectedClaims: t.affectedClaims, affectedToolCards: t.affectedToolCards,
    };
  });
  const undated: ApiRegulatoryUndated[] = all.undated.map(id => {
    const r = byId.get(id)!;
    return {
      id: r.id, authority: r.authority, identifier: r.identifier, status: r.status, summary: r.summary, url: r.url, checkedOn: r.checkedOn,
      affectedClaims: [...r.affectedClaims].sort(), affectedToolCards: [...r.affectedToolCards].sort(), note: r.note ?? "",
    };
  });
  const year = Number(checkedTo.slice(0, 4));
  const starts = [checkedFrom, `${year}-01-01`, `${year - 2}-01-01`, `${year - 5}-01-01`].filter((d, i, xs) => d < checkedTo && xs.indexOf(d) === i);
  return { checkedFrom, checkedTo, events, undated, windows: starts.map(asOf => replayed(records, asOf, checkedTo)) };
}

/** The timeline file: data cuts and regulatory changes, with what a client needs to link each claim and trial. */
export function exportTimeline(g: ArgumentGraph, records: readonly RegulatoryRecord[] = REGULATORY_RECORDS): ApiTimeline {
  const supersessions = exportSupersessions(g);
  const regulatory = exportRegulatory(records);
  const sliceOf = claimSlices();
  const claims = new Set([
    ...supersessions.flatMap(c => [...c.citingHead, ...c.citingEarlierOnly]),
    ...regulatory.events.flatMap(e => e.affectedClaims), ...regulatory.undated.flatMap(e => e.affectedClaims),
  ]);
  const corpus = corpusGraph();
  const trials = new Set(supersessions.flatMap(c => c.trials));
  return {
    version: REASONING_API_VERSION, supersessions, regulatory,
    claimSlices: Object.fromEntries([...claims].sort().flatMap(c => (sliceOf.has(c) ? [[c, sliceOf.get(c)!]] : []))),
    trialRoutes: Object.fromEntries([...trials].sort().flatMap(t => (corpus.get(t)?.kind === "trial" ? [[t, routeFor({ kind: "trial", id: t })]] : []))),
    attribution: EXPORT_LICENCE, disclaimer: REASONING_DISCLAIMER,
  };
}

const EMPTY_TIMELINE = (): ApiTimeline => ({
  version: REASONING_API_VERSION, supersessions: [],
  regulatory: { checkedFrom: "", checkedTo: "", events: [], undated: [], windows: [] },
  claimSlices: {}, trialRoutes: {}, attribution: EXPORT_LICENCE, disclaimer: REASONING_DISCLAIMER,
});

export function exportEval(r = runReasoningEval()): ApiEvalSummary {
  return { version: r.version, compositePct: r.compositePct, assertionPct: r.assertionPct, checks: r.checks.length, passed: r.checks.filter(c => c.passed).length, axes: r.axes };
}

// CI runs the complete benchmark once for both static consumers. The artifact
// is scoped to this workflow run and commit. Other builds evaluate in process.
export function buildEvalSummary(serialized = process.env.ONCO_BUILD_EVAL): ApiEvalSummary {
  if (serialized === undefined) return exportEval();
  const { sha, summary } = JSON.parse(serialized);
  if (!sha || sha !== process.env.GITHUB_SHA || !summary?.checks || !summary.axes?.length)
    throw new Error("Invalid or stale reasoning build evaluation");
  return summary;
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
  /** Build timeline.json. Defaults to `audits`, so a caller that skips the corpus audits skips this too. Off, it is empty. */
  timeline?: boolean;
  /** Hash the graph and every claim's proof bundle into `proof`. Defaults on for the corpus build and off for a graph handed in. */
  proofs?: boolean;
  /** Precomputed proof header (used by `scripts/build-reasoning-api.ts` to avoid building all claim proof bundles twice). */
  proof?: ApiProof;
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

  const proof = options.proof ?? ((options.proofs ?? !graph) ? exportProof(g, !graph) : undefined);

  const index: ApiIndex = {
    version: REASONING_API_VERSION,
    counts: {
      slices: SLICES.length, claims: g.claims.size, defeaters: g.defeaters.length, openDefeaters: g.defeaters.filter(d => d.status === "open").length,
      inputs: g.inputs.length, decisions: decisions.length, options: decisions.reduce((n, d) => n + d.options.length, 0), openQuestions: allQuestions.length,
    },
    tiers,
    slices,
    eval: graph ? (options.eval ?? EVAL_NOT_RUN) : buildEvalSummary(),
    decisions: decisions.map(d => ({
      id: d.id, title: d.title, slice: d.slice, cancer: d.cancer, options: d.options.length,
      headToHead: d.pairs.filter(p => p.relation === "head-to-head").length, incomparable: d.pairs.filter(p => p.relation === "incomparable").length,
      openQuestions: d.openQuestions.length, url: decisionFile(d.id),
    })),
    openQuestions: allQuestions.slice(0, TOP_OPEN_QUESTIONS),
    openQuestionsByCancer: Object.fromEntries(cancerQuestions.map(([cancer, rows]) => [cancer, rows.slice(0, TOP_OPEN_QUESTIONS)])),
    openQuestionCountsByCancer: Object.fromEntries(cancerQuestions.map(([cancer, rows]) => [cancer, rows.length])),
    files: { index: `${REASONING_API_BASE}/index.json`, claims: `${REASONING_API_BASE}/claims.json`, audits: `${REASONING_API_BASE}/audits.json`, decision: `${REASONING_API_BASE}/decisions/{id}.json`, timeline: `${REASONING_API_BASE}/timeline.json` },
    ...(proof ? { proof } : {}),
    attribution: EXPORT_LICENCE,
    disclaimer: REASONING_DISCLAIMER,
  };

  const fullClaims: ApiClaims = { version: REASONING_API_VERSION, count: claimRows.length, ...(proof ? { proof } : {}), claims: claimRows, attribution: EXPORT_LICENCE, disclaimer: REASONING_DISCLAIMER };
  // Edited-graph probes read the named rows and need no second copy of the graph.
  let packed: ClaimIndex | undefined;
  const api: ReasoningApi = {
    index,
    fullClaims,
    get claims() { return packed ??= packClaims(fullClaims, id => projectClaim(g, id).trials); },
    audits: options.audits === false ? EMPTY_AUDITS() : exportAudits(g),
    decisions,
    timeline: (options.timeline ?? options.audits !== false) ? exportTimeline(g) : EMPTY_TIMELINE(),
  };
  if (!graph) cached = api;
  return api;
}

/** The graph hash and the claims' proof root. The corpus build reuses the corpus lineage context; an edited graph gets its own. */
function exportProof(g: ArgumentGraph, isCorpus: boolean): ApiProof {
  const ctx = isCorpus ? corpusLineageContext(g) : buildLineageContext(g, { models: decisionModels, tools: DECISION_TOOLS, corpus: lineageCorpus(), regulatory: REGULATORY_RECORDS });
  return { graphSha256: computeGraphSha256(g), claimsMerkleRoot: claimProofRoots(g, ctx).merkleRoot, claims: g.claims.size };
}

/** The files to write, by path under public/api/v1/reasoning/. */
export function reasoningApiFiles(api: ReasoningApi = buildReasoningApi()): { path: string; data: unknown }[] {
  return [
    { path: "index.json", data: api.index },
    { path: "claims.json", data: api.fullClaims },
    { path: "audits.json", data: api.audits },
    { path: "timeline.json", data: api.timeline },
    { path: CLAIM_INDEX_FILE, data: api.claims },
    ...api.decisions.map(d => ({ path: `decisions/${d.id}.json`, data: d })),
  ];
}

/** Tier order for sorting, most certain first. */
export const compareTiers = (a: ApiTier, b: ApiTier) => tierRank(a) - tierRank(b);
