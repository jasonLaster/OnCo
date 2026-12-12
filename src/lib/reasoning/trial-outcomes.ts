import { argumentGraph } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import { routeFor, type Kind } from "@/lib/kinds";
import type { PaperResult } from "@/lib/paper-result";
import type { ArgumentGraph } from "./argument";
import { headlineNumbers } from "./reasoner";

/**
 * WHAT A TRIAL FOUND, AT ITS LATEST DATA CUT.
 *
 * One answer to "what is this trial's headline result", read from the publication results (`src/data/paper-results*.json`)
 * and the `supersedes` chains between them, for every caller: the trial page's reasoning section, Ask's reasoning card and
 * the audit that compares a trial record's own prose with what the graph holds. Before this module each caller walked the
 * chains itself, and the trial record's `result` sentence, written once by hand, went on quoting the first report after a
 * later cut had replaced it (ADAURA's overall-survival hazard ratio 0.49, replaced by 0.52 in 2026).
 *
 * A head cut is a result on the trial's root cohort (its whole randomized population, not a subgroup) that no later cut
 * replaces, for the trial's primary endpoint and then overall survival. It carries the verbatim span the figure was read
 * from and the paper it came from, and the earlier cuts it replaced, so a reader can see both what the trial found and
 * how the number moved. Nothing here is estimated or rounded: every figure is the result's own field.
 */

// ---------------------------------------------------------------------------------------------------------------------
// TYPES
// ---------------------------------------------------------------------------------------------------------------------

/** The corpus as this module reads it: records by id and the paper records. `graph()` satisfies it. */
export type OutcomeCorpus = { get(id: string): unknown; kind(kind: "paper"): readonly unknown[] };

export type PaperRef = { id: string; name: string; year?: number; route: string };

export type CutView = {
  resultId: string;
  pmid: string;
  pubmedUrl: string;
  /** The corpus paper record of this cut, when the corpus has one. */
  paper?: PaperRef;
  endpoint: string;
  /** "HR 0.50 (95% CI 0.39 to 0.64)", "94.5% vs 88.3% at 3 years": the figure as the result holds it. */
  figure: string;
  population: string;
  followUp?: string;
  /** False when the paper itself calls the analysis interim or immature. */
  final?: boolean;
  isHead: boolean;
};

export type ChainView = { endpoint: string; /** The people the latest cut counts, as its paper words them. */ population: string; cuts: CutView[] };

/** An earlier cut a head cut replaced, labelled for a reader: its figure and the year it was published. */
export type ReplacedCut = { label: string; resultId: string; year?: number; pmid: string };

export type HeadCut = CutView & {
  /** True for the trial's primary endpoint (as its papers label it, or as its first report led with it). */
  primary: boolean;
  /** The year of the cut's paper, when the corpus records it. */
  year?: number;
  /** The verbatim text the figure was read from, and where in the paper. */
  sourceSpan: { section: "abstract" | "full-text"; location?: string; text: string };
  doi?: string;
  doiUrl?: string;
  /** The earlier cuts of the same estimate this one replaced, nearest first. Absent when it replaced none. */
  replaces?: ReplacedCut[];
};

/** A figure the trial record's prose prints that only an earlier cut reported. */
export type StaleFigure = { figure: number; resultId: string; year?: number; head: string };

export type TrialHeadline = {
  trialId: string;
  /** True when the graph holds any result for this trial. */
  traced: boolean;
  cuts: HeadCut[];
  /** The supersession chain of every head cut that replaced an earlier one, earliest cut first. */
  history: ChainView[];
  /** True when the trial record's `result` sentence prints a figure that only a replaced cut reported. */
  supersededInProse: boolean;
  /** The trial record's own `result` sentence, as written. */
  prose?: string;
  staleFigures: StaleFigure[];
};

export type HeadlineOptions = { g?: ArgumentGraph; corpus?: OutcomeCorpus };

// ---------------------------------------------------------------------------------------------------------------------
// FORMATTING (shared with entity-views)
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

// ---------------------------------------------------------------------------------------------------------------------
// INDEX: built once per graph and corpus
// ---------------------------------------------------------------------------------------------------------------------

type Index = {
  g: ArgumentGraph;
  corpus: OutcomeCorpus;
  papers: Map<string, PaperRef>;
  dois: Map<string, string>;
  /** Result ids by the corpus trial whose cohort (or an enclosing cohort) they belong to. */
  trialResults: Map<string, string[]>;
  headlines: Map<string, TrialHeadline>;
};
const indexes = new WeakMap<ArgumentGraph, WeakMap<object, Index>>();

function indexFor(g: ArgumentGraph, corpus: OutcomeCorpus): Index {
  let byCorpus = indexes.get(g);
  if (!byCorpus) { byCorpus = new WeakMap(); indexes.set(g, byCorpus); }
  const hit = byCorpus.get(corpus);
  if (hit) return hit;
  const papers = new Map<string, PaperRef>();
  const dois = new Map<string, string>();
  for (const p of corpus.kind("paper") as { id: string; kind: Kind; name: string; pmid?: string; pubmedIndex?: { pmid?: string }; year?: number; doi?: string }[]) {
    const pmid = p.pmid ?? p.pubmedIndex?.pmid;
    if (!pmid) continue;
    papers.set(pmid, { id: p.id, name: p.name, year: p.year, route: routeFor({ kind: p.kind ?? "paper", id: p.id }) });
    if (p.doi) dois.set(pmid, p.doi);
  }
  const trialResults = new Map<string, string[]>();
  for (const rid of g.results.keys()) for (const t of trialsOfResult(g, rid)) {
    const l = trialResults.get(t);
    if (l) l.push(rid); else trialResults.set(t, [rid]);
  }
  const ix: Index = { g, corpus, papers, dois, trialResults, headlines: new Map() };
  byCorpus.set(corpus, ix);
  return ix;
}

const resolve = (opts: HeadlineOptions = {}): Index => indexFor(opts.g ?? argumentGraph(), opts.corpus ?? (graph() as unknown as OutcomeCorpus));

type Clinical = PaperResult & { cohort?: string; supersedes?: string; endpoint?: string; population?: string; analysis?: string; analysisMethod?: string; maturity?: { final?: boolean }; subgroup?: unknown; source?: { section: "abstract" | "full-text"; location?: string; text: string } };
const clinical = (g: ArgumentGraph, rid: string) => g.results.get(rid)?.result as Clinical | undefined;

/** The corpus trial ids a result belongs to: the `trial` of its cohort and of every cohort that contains it. */
export function trialsOfResult(g: ArgumentGraph, resultId: string): string[] {
  const cohort = clinical(g, resultId)?.cohort;
  if (!cohort) return [];
  return [...new Set(g.cohortChain(cohort).map(c => g.cohorts.get(c)?.trial).filter((t): t is string => Boolean(t)))];
}

/** Whether a result's cohort is the trial's root: a cohort of the trial with no enclosing cohort of the same trial. */
function onRootCohort(g: ArgumentGraph, rid: string, trialId: string): boolean {
  const cohort = clinical(g, rid)?.cohort;
  if (!cohort || g.cohorts.get(cohort)?.trial !== trialId) return false;
  return g.cohortChain(cohort).slice(1).every(c => g.cohorts.get(c)?.trial !== trialId);
}

/** The cuts a result replaced, nearest first, stopping on a cycle or a result the graph does not hold. */
function earlierOf(g: ArgumentGraph, rid: string): string[] {
  const out: string[] = [];
  for (let e = clinical(g, rid)?.supersedes; e && e !== rid && !out.includes(e) && g.results.has(e); e = clinical(g, e)?.supersedes) out.push(e);
  return out;
}

/** One cut of a result as a page shows it: its figure, population, follow-up, paper and PubMed link. */
export function cutViewFor(resultId: string, isHead: boolean, opts?: HeadlineOptions): CutView {
  return cutView(resolve(opts), resultId, isHead);
}

function cutView(ix: Index, rid: string, isHead: boolean): CutView {
  const cited = ix.g.results.get(rid)!;
  const r = cited.result as Clinical;
  return {
    resultId: rid, pmid: cited.pmid, pubmedUrl: `https://pubmed.ncbi.nlm.nih.gov/${cited.pmid}/`, paper: ix.papers.get(cited.pmid),
    endpoint: r.endpoint ?? String(r.kind), figure: figureOf(cited.result), population: r.population ?? "",
    followUp: followUpOf(cited.result),
    final: r.maturity?.final !== undefined ? r.maturity.final : r.analysis === "interim" ? false : undefined,
    isHead,
  };
}

/** A chain of cuts ending at `head`, earliest first; a single result that replaced nothing gives a chain of one. */
function chainOf(ix: Index, head: string): ChainView {
  const path = [head, ...earlierOf(ix.g, head)].reverse();
  const cuts = path.map(rid => cutView(ix, rid, rid === head));
  return { endpoint: cuts[cuts.length - 1].endpoint, population: cuts[cuts.length - 1].population, cuts };
}

/**
 * Every supersession chain the graph holds for a trial, in any of its cohorts: each result a later cut replaced, as its
 * cuts in order, earliest first. Longest chains first, then the most recently published, then by endpoint. The trial
 * page's reasoning section reads this (src/lib/reasoning/entity-views.ts).
 */
export function supersessionChainsFor(trialId: string, opts?: HeadlineOptions): ChainView[] {
  const ix = resolve(opts);
  const chains: ChainView[] = [];
  for (const head of ix.trialResults.get(trialId) ?? []) {
    if (ix.g.supersededBy(head)) continue;
    // A result no later cut replaces and that replaces none is a single estimate, not a timeline.
    if (!earlierOf(ix.g, head).length) continue;
    chains.push(chainOf(ix, head));
  }
  const latestYear = (c: ChainView) => c.cuts[c.cuts.length - 1].paper?.year ?? 0;
  return chains.sort((a, b) => b.cuts.length - a.cuts.length || latestYear(b) - latestYear(a) || a.endpoint.localeCompare(b.endpoint));
}

// ---------------------------------------------------------------------------------------------------------------------
// HEAD CUTS
// ---------------------------------------------------------------------------------------------------------------------

const isOverallSurvival = (key: string) => key === "overall-survival" || /^overall survival$/i.test(key);
const endpointKey = (g: ArgumentGraph, rid: string) => g.endpointOf(rid) ?? (clinical(g, rid)?.endpoint ?? "").toLowerCase().trim();

/**
 * The trial's headline results at their latest cut: for its primary endpoint, then overall survival, the result on its
 * root cohort that no later cut replaces. A ratio of the randomized comparison is the headline; a crossover-adjusted
 * or per-protocol re-estimate, a subgroup, a landmark rate or a median is not.
 */
export function headlineFor(trialId: string, opts?: HeadlineOptions): TrialHeadline {
  const ix = resolve(opts);
  const hit = ix.headlines.get(trialId);
  if (hit) return hit;
  const { g } = ix;
  const all = ix.trialResults.get(trialId) ?? [];
  const yearOf = (rid: string) => ix.papers.get(g.results.get(rid)!.pmid)?.year;

  const candidates = all.filter((rid) => {
    const r = clinical(g, rid)!;
    if (r.kind !== "relative-effect" || g.supersededBy(rid) || r.subgroup) return false;
    if (r.analysisMethod && r.analysisMethod !== "itt") return false;
    return onRootCohort(g, rid, trialId);
  });
  // One head per endpoint: the latest published, then the one with the longest history.
  const byEndpoint = new Map<string, string>();
  for (const rid of candidates) {
    const key = endpointKey(g, rid);
    const held = byEndpoint.get(key);
    if (!held || (yearOf(rid) ?? 0) > (yearOf(held) ?? 0) || ((yearOf(rid) ?? 0) === (yearOf(held) ?? 0) && earlierOf(g, rid).length > earlierOf(g, held).length)) byEndpoint.set(key, rid);
  }
  // The primary endpoint as the trial's papers label it, anywhere in the trial; failing that, what its first report led with.
  const primaryKeys = new Set(all.filter((rid) => ["primary", "co-primary"].includes(clinical(g, rid)!.analysis ?? "")).map((rid) => endpointKey(g, rid)));
  if (!primaryKeys.size) {
    const first = all.filter((rid) => clinical(g, rid)!.kind === "relative-effect" && onRootCohort(g, rid, trialId))
      .sort((a, b) => (yearOf(a) ?? 9999) - (yearOf(b) ?? 9999) || a.localeCompare(b))[0];
    if (first) primaryKeys.add(endpointKey(g, first));
  }
  const keys = [...byEndpoint.keys()].filter((k) => primaryKeys.has(k) || isOverallSurvival(k))
    .sort((a, b) => Number(primaryKeys.has(b)) - Number(primaryKeys.has(a)) || Number(isOverallSurvival(b)) - Number(isOverallSurvival(a)) || a.localeCompare(b));

  const cuts: HeadCut[] = keys.map((k) => {
    const rid = byEndpoint.get(k)!;
    const view = cutView(ix, rid, true);
    const r = clinical(g, rid)!;
    const earlier = earlierOf(g, rid);
    const doi = ix.dois.get(view.pmid);
    const year = yearOf(rid);
    return {
      ...view, primary: primaryKeys.has(k), ...(year ? { year } : {}),
      sourceSpan: { section: r.source?.section ?? "abstract", ...(r.source?.location ? { location: r.source.location } : {}), text: r.source?.text ?? "" },
      ...(doi ? { doi, doiUrl: `https://doi.org/${doi}` } : {}),
      ...(earlier.length ? {
        replaces: earlier.map((e) => {
          const y = yearOf(e);
          return { label: `${figureOf(g.results.get(e)!.result)}${y ? `, ${y}` : ""}`, resultId: e, ...(y ? { year: y } : {}), pmid: g.results.get(e)!.pmid };
        }),
      } : {}),
    };
  });
  const history = cuts.filter((c) => c.replaces).map((c) => chainOf(ix, c.resultId));

  // The trial record's own sentence: a figure it prints that a replaced cut reported, and the head cut did not, is stale.
  const record = ix.corpus.get(trialId) as { kind?: string; result?: string } | undefined;
  const prose = record?.kind === "trial" && record.result ? record.result : undefined;
  const stated = prose ? numbersIn(prose) : [];
  const staleFigures: StaleFigure[] = [];
  for (const c of cuts) {
    const headResult = g.results.get(c.resultId)!.result;
    // Include the head cut's own interval endpoints so a record printing e.g. "HR 0.90 (95% CI 0.72 to 1.12)" does not
    // misflag its own lower bound as an earlier cut's point estimate.
    const current = [
      ...headlineNumbers(headResult),
      ...(headResult.kind === "relative-effect" && headResult.confidenceInterval ? [headResult.confidenceInterval.lower, headResult.confidenceInterval.upper] : []),
      ...(headResult.kind === "relative-effect" && headResult.credibleInterval ? [headResult.credibleInterval.lower, headResult.credibleInterval.upper] : []),
    ];
    for (const e of c.replaces ?? []) {
      for (const n of headlineNumbers(g.results.get(e.resultId)!.result)) {
        if (current.some((m) => same(m, n)) || !stated.some((s) => same(s, n)) || staleFigures.some((x) => same(x.figure, n))) continue;
        staleFigures.push({ figure: n, resultId: e.resultId, ...(e.year ? { year: e.year } : {}), head: c.resultId });
      }
    }
  }
  const view: TrialHeadline = { trialId, traced: all.length > 0, cuts, history, supersededInProse: staleFigures.length > 0, ...(prose ? { prose } : {}), staleFigures };
  ix.headlines.set(trialId, view);
  return view;
}

const same = (a: number, b: number) => Math.abs(a - b) < 1e-9;
function numbersIn(text: string): number[] {
  return [...text.replace(/(\d),(?=\d{3}\b)/g, "$1").matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
}

/** Every corpus trial the graph holds a result for, sorted. */
export function tracedTrials(opts?: HeadlineOptions): string[] {
  return [...resolve(opts).trialResults.keys()].sort();
}

// ---------------------------------------------------------------------------------------------------------------------
// THE AUDIT: a trial record's prose against its head cuts
// ---------------------------------------------------------------------------------------------------------------------

export type ProseAlignment = {
  trial: string;
  /**
   * aligned: the record prints a head cut's figure, or prints no figure a replaced cut reported.
   * stale: the record prints a figure only a replaced cut reported, and no head-cut figure.
   * mixed: the record prints a replaced cut's figure beside a head cut's (KATHERINE's iDFS 0.50 beside its OS 0.66).
   * no-prose: the record has no result sentence to compare.
   */
  status: "aligned" | "stale" | "mixed" | "no-prose";
  prose?: string;
  heads: { resultId: string; endpoint: string; figure: string; year?: number }[];
  staleFigures: StaleFigure[];
  detail: string;
};

/**
 * Every traced trial with at least one head cut, its record's `result` sentence read against the head cuts, so that a
 * record still quoting an earlier cut is named with the figure, the cut it came from and the cut that replaced it.
 */
export function auditTrialProseAlignment(g: ArgumentGraph, corpus: OutcomeCorpus): ProseAlignment[] {
  const opts = { g, corpus };
  const out: ProseAlignment[] = [];
  for (const trial of tracedTrials(opts)) {
    const h = headlineFor(trial, opts);
    if (!h.cuts.length) continue;
    const heads = h.cuts.map((c) => ({ resultId: c.resultId, endpoint: c.endpoint, figure: c.figure, ...(c.year ? { year: c.year } : {}) }));
    if (!h.prose) { out.push({ trial, status: "no-prose", heads, staleFigures: [], detail: "the trial record has no result sentence" }); continue; }
    const stated = numbersIn(h.prose);
    const printsHead = h.cuts.some((c) => headlineNumbers(g.results.get(c.resultId)!.result).some((n) => stated.some((s) => same(s, n))));
    const status: ProseAlignment["status"] = !h.staleFigures.length ? "aligned" : printsHead ? "mixed" : "stale";
    const detail = h.staleFigures.length
      ? h.staleFigures.map((s) => `prints ${s.figure} from ${s.resultId}${s.year ? ` (${s.year})` : ""}; the latest cut is ${s.head} (${h.cuts.find((c) => c.resultId === s.head)!.figure})`).join("; ")
      : "prints no figure that a later cut replaced";
    out.push({ trial, status, prose: h.prose, heads, staleFigures: h.staleFigures, detail });
  }
  return out;
}
