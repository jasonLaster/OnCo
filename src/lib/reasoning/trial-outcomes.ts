import { argumentGraph } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import { routeFor, type Kind } from "@/lib/kinds";
import { effectTimeText } from "@/lib/effect-time";
import type { PaperResult } from "@/lib/paper-result";
import { landmarkOf, type ArgumentGraph } from "./argument";
import { extractStatementNumbers } from "./number-parser";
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
 * Root-cohort primary and overall survival results lead. Every additional chain follows with its own population,
 * including sub-cohorts and other endpoints. It carries the verbatim span the figure was read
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
  scope: "root" | "sub-cohort";
  /** The original root-cohort primary/OS selection, before appending the other chains. */
  headline: boolean;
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

export const PROSE_FIELDS = ["result", "summary", "tldr"] as const;
export type ProseField = typeof PROSE_FIELDS[number];

/** A figure the trial record's prose prints that only an earlier cut reported. */
export type StaleFigure = { field: ProseField; acrossLandmark?: true; figure: number; resultId: string; year?: number; head: string };

export type TrialHeadline = {
  trialId: string;
  /** True when the graph holds any result for this trial. */
  traced: boolean;
  cuts: HeadCut[];
  /** The supersession chain of every head cut that replaced an earlier one, earliest cut first. */
  history: ChainView[];
  /** True when any audited field prints a figure that only a replaced cut reported. */
  supersededInProse: boolean;
  /** The trial record's own `result` sentence, as written. */
  prose?: string;
  fields: Partial<Record<ProseField, string>>;
  /** One warning per printed number for Ask, which cannot display field attribution. */
  staleFigures: StaleFigure[];
  /** Every match, including equal figures in parallel cohorts and repeated fields. */
  staleMatches: StaleFigure[];
  /** Earlier figures explicitly tied to their own analysis or time point. */
  attributedHistory: StaleFigure[];
  /** Table evidence by chain. A sourced historical row is legitimate beside an updated row. */
  structuredHRs: StructuredHR[];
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
      // A ratio with a time of its own never prints without it: "HR at 2 years 0.59", not "HR 0.59".
      const when = effectTimeText(r);
      const head = `${MEASURE[r.measure] ?? r.measure}${when ? ` ${when}` : ""} ${num(r.estimate)}`;
      if (ci) return `${head} (${level(ci)} ${num(ci.lower)} to ${num(ci.upper)})`;
      if (cred) return `${head} (credible interval ${num(cred.lower)} to ${num(cred.upper)})`;
      if (bound) return `${head} (one-sided ${bound.direction} bound ${num(bound.value)})`;
      return head;
    }
    case "risk-difference": {
      const ci = r.confidenceInterval, bound = r.confidenceBound, cred = r.credibleInterval;
      const head = r.proportionDifference !== undefined
        ? `risk difference ${num(r.proportionDifference)}`
        : `risk difference ${num(r.percentagePoints!)} percentage points`;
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

// When prose explicitly identifies the endpoint, do not mistake a current PFS HR for
// a superseded OS HR with the same digits. Do not infer the endpoint from distant prose.
const HR_ENDPOINTS: Record<string, string> = {
  os: "overall-survival", pfs: "progression-free-survival", dfs: "disease-free-survival",
  idfs: "invasive-disease-free-survival", efs: "event-free-survival", rfs: "recurrence-free-survival",
};
const labelledHR = /\b(OS|PFS|DFS|iDFS|EFS|RFS|overall survival|progression-free survival)\s*:?\s*(?:HR|hazard ratio)\s*(?:of|was|=|:)?\s*(\d+[.·]\d+)\b/gi;

// Mask the interval where it occurs. A distinct point estimate elsewhere in the same
// sentence can have the same digits as a confidence limit, even for the same endpoint.
const interval = /\b(?:\d+(?:[.·]\d+)?\s*(?:%|per\s*cent)\s*)?(?:CI|CrI|confidence interval|credible interval)\s*[:,=]?\s*[\[(]?\s*[−-]?\d+(?:[.·]\d+)?%?\s*(?:to|[-–—,])\s*[−-]?\d+(?:[.·]\d+)?%?/gi;
const bound = /\b(?:upper|lower) (?:confidence )?(?:bound|limit)\s*(?:of|was|=|:)?\s*\d+(?:[.·]\d+)?%?/gi;

// A percentage can be shared by different endpoints (KEYNOTE-522 seven-year
// OS and the earlier Asian EFS cut). Bind only the immediately labelled rate
// and its paired comparator. Leave unlabelled repetitions in the audit.
const labelledRate = /\b(OS|PFS|DFS|iDFS|EFS|RFS|overall survival|progression-free survival|event-free survival)\s*(?:of|was|=|:)?\s*\d+(?:[.·]\d+)?%(?:\s+(?:vs\.?|versus)\s+\d+(?:[.·]\d+)?%)?/gi;
const survivalEndpoints = new Set(Object.values(HR_ENDPOINTS));

function points(text: string, endpoint?: string) {
  const keepEndpoint = (match: string, label: string) => {
    const key = label.toLowerCase();
    return !endpoint || (HR_ENDPOINTS[key] ?? key.replaceAll(" ", "-")) === endpoint ? match : " ";
  };
  const prose = text.replace(interval, " ").replace(bound, " ").replace(labelledHR, keepEndpoint);
  return extractStatementNumbers(endpoint && survivalEndpoints.has(endpoint) ? prose.replace(labelledRate, keepEndpoint) : prose);
}

const earlierAnalysis = /\b(?:primary|initial|first|original|interim|earlier)(?: interim)? (?:analysis|report|publication|results?|data cut)\b/i;
const timePoint = /\b(\d+(?:[.·]\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)[ -](year|month)s?\b/gi;
const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

function timesInMonths(text: string, endpoint?: string) {
  return Array.from(text.matchAll(timePoint))
    .filter(m => !endpoint || text.slice(m.index + m[0].length).trimStart().toLowerCase().startsWith(endpoint.toLowerCase()))
    .map(m => (Number(m[1].replace("·", ".")) || words.indexOf(m[1].toLowerCase())) * (/^year/i.test(m[2]) ? 12 : 1));
}

// An HR has no landmark of its own. An earlier report can nevertheless give it beside
// a timed endpoint. Require the same phrase in the source and clause, then a longer
// follow-up for that endpoint in the narrative. A follow-up duration alone is insufficient.
function timedReport(earlier: PaperResult, clause: string, text: string) {
  if (earlier.kind !== "relative-effect" || !earlier.endpoint) return false;
  const source = timesInMonths(earlier.source?.text ?? "", earlier.endpoint);
  return source.some(t => timesInMonths(clause, earlier.endpoint).includes(t) &&
    timesInMonths(text, earlier.endpoint).some(later => later > t));
}

type StructuredHR = { endpoint: string; hr: number; head: string; status: "current" | "historical" | "mismatch" };
type OutcomeRow = { endpoint: string; hr?: number; source?: string };
function structuredHRs(g: ArgumentGraph, cuts: HeadCut[], rows: OutcomeRow[]): StructuredHR[] {
  const out: StructuredHR[] = [];
  for (const { endpoint, hr, source } of rows) {
    if (hr === undefined) continue;
    const name = endpoint.split(/[,(:]|\s+at\s+\d/i)[0].trim().toLowerCase();
    const key = HR_ENDPOINTS[name] ?? name.replaceAll(" ", "-");
    const matches = cuts.filter(c => {
      const r = clinical(g, c.resultId);
      return r?.kind === "relative-effect" && r.measure === "hazard-ratio" &&
        (endpointKey(g, c.resultId) === key || r.endpoint?.toLowerCase() === name);
    });
    // A paper can report multiple arms. Only assign an HR to an unambiguous comparison.
    const sourced = matches.filter(c => source && (source === c.pubmedUrl || source === c.doiUrl ||
      c.replaces?.some(e => source === "https://pubmed.ncbi.nlm.nih.gov/" + e.pmid + "/")));
    const unqualified = name === endpoint.trim().toLowerCase();
    const pool = sourced.length ? sourced : matches;
    const root = pool.filter(c => c.headline);
    const candidates = unqualified && root.length ? root : pool;
    const exact = candidates.filter(c => [c.resultId, ...(c.replaces ?? []).map(e => e.resultId)].some(id =>
      headlineNumbers(g.results.get(id)!.result).includes(hr)));
    const unique = exact.length ? exact : candidates;
    if (unique.length !== 1) continue;
    const head = unique[0].resultId;
    const current = headlineNumbers(g.results.get(head)!.result).includes(hr);
    out.push({ endpoint, hr, head, status: current ? "current" : exact.length ? "historical" : "mismatch" });
  }
  return out;
}

/**
 * Keep the trial-wide primary and OS estimates first. Append every remaining chain by result id:
 * two arms or sub-cohorts can share an endpoint without sharing an estimate.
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

  const headlineIds = new Set(keys.map(k => byEndpoint.get(k)!));
  const chainIds = all.filter(id => !g.supersededBy(id) && earlierOf(g, id).length);
  // Some trials (Neo-AEGIS) only report a comparison on a nested analysis population.
  const nested = !headlineIds.size ? all.filter(id => {
    const r = clinical(g, id)!;
    return r.kind === "relative-effect" && !g.supersededBy(id) && !onRootCohort(g, id, trialId)
      && (primaryKeys.has(endpointKey(g, id)) || isOverallSurvival(endpointKey(g, id)));
  }) : [];
  const cuts: HeadCut[] = [...new Set([...headlineIds, ...chainIds, ...nested])].map((rid) => {
    const k = endpointKey(g, rid);
    const view = cutView(ix, rid, true);
    const r = clinical(g, rid)!;
    const earlier = earlierOf(g, rid);
    const doi = ix.dois.get(view.pmid);
    const year = yearOf(rid);
    const headline = headlineIds.has(rid);
    // Ask renders only endpoint and figure. Carry the population and comparison on extra
    // cuts so an additional arm or sub-cohort cannot read as another trial-wide estimate.
    const qualifier = [r.kind === "relative-effect" ? r.group : undefined, view.population].filter(Boolean).join(", ");
    return {
      ...view, headline, endpoint: headline || !qualifier ? view.endpoint : `${view.endpoint} (${qualifier})`,
      scope: onRootCohort(g, rid, trialId) && !r.subgroup ? "root" : "sub-cohort",
      primary: primaryKeys.has(k), ...(year ? { year } : {}),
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

  const record = ix.corpus.get(trialId) as { kind?: string; outcomes?: OutcomeRow[] } & Partial<Record<ProseField, string>> | undefined;
  const fields: TrialHeadline["fields"] = {};
  const staleMatches: StaleFigure[] = [];
  const attributedHistory: StaleFigure[] = [];
  const table = structuredHRs(g, cuts, record?.kind === "trial" ? record.outcomes ?? [] : []);
  for (const field of PROSE_FIELDS) {
    const text = record?.kind === "trial" && record[field];
    if (!text) continue;
    fields[field] = text;
    // Keep attribution local. A dated interim sentence cannot excuse a later unqualified repetition.
    const clauses = text.split(/(?:[.!?]\s+|;\s*|\n+)/);
    for (const c of cuts) {
      if (!c.replaces) continue;
      const head = g.results.get(c.resultId)!.result;
      const current = headlineNumbers(head);
      const endpoint = head.kind === "relative-effect" || head.kind === "landmark-rate" ? endpointKey(g, c.resultId) : undefined;
      const stated = clauses.map(clause => points(clause, endpoint));
      const updated = stated.some(ns => ns.some(n => current.includes(n)));
      for (const e of c.replaces) {
        const earlier = g.results.get(e.resultId)!.result;
        const from = landmarkOf(earlier), to = landmarkOf(head);
        const acrossLandmark = from && to && from !== to;
        for (const n of headlineNumbers(earlier)) {
          if (current.includes(n)) continue;
          for (const [i, clause] of clauses.entries()) {
            if (!stated[i].includes(n)) continue;
            const dated = e.year && new RegExp("\\b" + e.year + "\\b").test(clause);
            const attributed = !/\b(?:latest|updated)\b/i.test(clause) && (
              (acrossLandmark && timesInMonths(from).some(t => timesInMonths(clause).includes(t))) ||
              timedReport(earlier, clause, text) ||
              (dated && (updated || earlierAnalysis.test(clause))) ||
              (updated && earlierAnalysis.test(clause)));
            const bucket = attributed ? attributedHistory : staleMatches;
            if (bucket.some(x => x.field === field && x.head === c.resultId && x.figure === n)) continue;
            bucket.push({ field, ...(acrossLandmark ? { acrossLandmark: true } : {}), figure: n, resultId: e.resultId, ...(e.year ? { year: e.year } : {}), head: c.resultId });
          }
        }
      }
    }
  }
  const staleFigures = staleMatches.filter((s, index) => staleMatches.findIndex(other => other.figure === s.figure) === index);
  const view: TrialHeadline = { trialId, traced: all.length > 0, cuts, history, supersededInProse: !!staleFigures.length,
    fields, ...(fields.result ? { prose: fields.result } : {}), staleFigures, staleMatches, attributedHistory, structuredHRs: table };
  ix.headlines.set(trialId, view);
  return view;
}

/** Every corpus trial the graph holds a result for, sorted. */
export function tracedTrials(opts?: HeadlineOptions): string[] {
  return [...resolve(opts).trialResults.keys()].sort();
}

// ---------------------------------------------------------------------------------------------------------------------
// THE AUDIT: a trial record's prose against its head cuts
// ---------------------------------------------------------------------------------------------------------------------

export type ProseAlignment = {
  field: ProseField;
  trial: string;
  /**
   * aligned: the record prints a head cut's figure, or prints no figure a replaced cut reported.
   * stale: the record prints a figure only a replaced cut reported, and no head-cut figure.
   * mixed: the record prints a replaced cut's figure beside a head cut's (KATHERINE's iDFS 0.50 beside its OS 0.66).
   * attributed-history: an older figure is identified by its analysis or landmark.
   * no-prose: the field is absent.
   */
  status: "aligned" | "attributed-history" | "stale" | "mixed" | "no-prose";
  prose?: string;
  heads: Pick<HeadCut, "resultId" | "endpoint" | "figure" | "year" | "scope" | "headline">[];
  staleFigures: StaleFigure[];
  attributedHistory?: StaleFigure[];
  /** Different observation times, distinct from re-estimation at the same landmark. */
  acrossLandmark?: StaleFigure[];
  structuredHRs?: StructuredHR[];
  detail: string;
};

/** One row per trial and field, including fields with no prose. Never mix figures across fields. */
export function auditTrialProseAlignment(g: ArgumentGraph, corpus: OutcomeCorpus, legacy = false): ProseAlignment[] {
  const opts = { g, corpus };
  const out: ProseAlignment[] = [];
  for (const trial of tracedTrials(opts)) {
    const h = headlineFor(trial, opts);
    const selected = legacy ? h.cuts.filter(c => c.headline) : h.cuts;
    if (!selected.length) continue;
    const heads = selected.map(({ resultId, endpoint, figure, year, scope, headline }) =>
      ({ resultId, endpoint, figure, year, scope, headline }));
    const estimates = heads.flatMap(c => headlineNumbers(g.results.get(c.resultId)!.result));
    for (const field of PROSE_FIELDS) {
      if (legacy && field !== "result") continue;
      const prose = h.fields[field];
      const staleFigures = h.staleMatches.filter(s => s.field === field && heads.some(c => c.resultId === s.head));
      const attributedHistory = h.attributedHistory.filter(s => s.field === field && heads.some(c => c.resultId === s.head));
      const acrossLandmark = [...staleFigures, ...attributedHistory].filter(s => s.acrossLandmark);
      const structuredHRs = h.structuredHRs.filter(r => heads.some(c => c.resultId === r.head));
      const base = { trial, field, heads, staleFigures, attributedHistory, acrossLandmark, structuredHRs };
      if (!prose) {
        out.push({ ...base, status: "no-prose", detail: `the trial record has no ${field}` });
        continue;
      }
      const printsHead = points(prose).some(n => estimates.includes(n));
      const status = staleFigures.length ? (printsHead ? "mixed" : "stale")
        : attributedHistory.length ? "attributed-history" : "aligned";
      const detail = staleFigures.length
        ? staleFigures.map(s => `prints ${s.figure} from ${s.resultId}${s.year ? ` (${s.year})` : ""}; the latest cut is ${s.head} (${heads.find(c => c.resultId === s.head)!.figure})`).join("; ")
        : attributedHistory.length ? attributedHistory.map(s => `attributes ${s.figure} to ${s.resultId}`).join("; ")
        : "prints no figure that a later cut replaced";
      out.push({ ...base, status, prose, detail });
    }
  }
  return out;
}

/** Beyond stale figures: an explicit endpoint/HR pair opposing a unique latest HR, or
 * an explicitly labelled latest estimate that disagrees. Never guess among parallel arms. */
export function conflictingHeadFigures(g: ArgumentGraph, row: ProseAlignment) {
  const conflicts: { head: string; figure: number; expected: number }[] = [];
  if (!row.prose) return conflicts;
  for (const m of row.prose.matchAll(labelledHR)) {
    const key = m[1].toLowerCase();
    const endpoint = HR_ENDPOINTS[key] ?? key.replaceAll(" ", "-");
    const heads = row.heads.filter(h => {
      const r = clinical(g, h.resultId);
      return endpointKey(g, h.resultId) === endpoint && r?.kind === "relative-effect" && r.measure === "hazard-ratio";
    });
    if (heads.length !== 1) continue;
    const head = heads[0].resultId;
    const figure = Number(m[2].replace("·", "."));
    const [expected] = headlineNumbers(g.results.get(head)!.result);
    if (figure === expected || [...row.staleFigures, ...(row.attributedHistory ?? [])].some(s => s.head === head && s.figure === figure)) continue;
    const latest = /\b(?:latest|updated|final)\s*$/i.test(row.prose.slice(0, m.index));
    if (latest || (figure - 1) * (expected - 1) < 0) conflicts.push({ head, figure, expected });
  }
  return conflicts;
}
