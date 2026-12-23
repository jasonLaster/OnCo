import { graph } from "@/lib/graph";
import type { PaperResult } from "@/lib/paper-result";
import { ArgumentGraph, type CitedResult, type Claim, type Defeater } from "./argument";
import { gradeClaim, type GradeTier } from "./reasoner";

/**
 * THE GRAPH AS IT STOOD ON A DATE.
 *
 * A claim's certainty, the head of a supersession chain and the lines a claim rests on all change as papers are
 * published: IMbrave050's recurrence-free survival favoured adjuvant atezolizumab with bevacizumab at the 2023 interim
 * analysis and no longer did at the later analysis. `argumentGraphAsOf` rebuilds the graph from what had been published
 * by a year, so the same engine (`gradeClaim`, `supersededBy`, `evaluateDecision`, `compareOptions`) answers as it
 * would have then. Nothing is re-estimated: every figure is a result the corpus holds.
 *
 * Dating. A result is dated by the publication year of its paper, as the corpus paper record gives it (`yearOf`). A
 * result whose paper has no year is undated. An undated result that supersedes a dated one cannot be older than it, so
 * it is hidden before that year; otherwise an undated result is kept and listed in `undated`, never given a year it
 * does not have. A result that supersedes a hidden one is hidden too: a later cut cannot be published before the cut it
 * replaces. Dates are read to the year, because that is what the paper records hold; a full date is cut to its year.
 *
 * What changes as of a year:
 *   results         only the visible ones, so `supersededBy` finds the latest visible cut as the head of each chain.
 *   claims          each evidence line citing a hidden result is removed, and a `superseded` note on a line whose
 *                   result has no visible later cut is dropped; a claim left with no line it had is listed as `unborn`
 *                   and kept, so a decision model that cites it still evaluates (its grade is then untested).
 *   defeaters       one aimed at a hidden result, or whose basis is a hidden result, did not exist yet and is removed;
 *                   a resolution resting on a hidden result had not happened, so the defeater is open again.
 *   bindings        only those of visible results.
 * Claims, cohorts, consumers, model inputs, searches and situations are the graph's own: the as-of graph answers what
 * the evidence then said, in today's words for the questions.
 */

export type AsOf = number | string;

/** The year of an as-of date: a year, "YYYY", or an ISO date "YYYY-MM-DD" (cut to its year). */
export function asOfYear(asOf: AsOf): number {
  if (typeof asOf === "number" && Number.isInteger(asOf) && asOf >= 1000 && asOf <= 9999) return asOf;
  if (typeof asOf === "string") {
    const m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(asOf.trim());
    if (m) return Number(m[1]);
  }
  throw new Error(`as-of date ${JSON.stringify(asOf)} is not a year, "YYYY" or "YYYY-MM-DD"`);
}

export type AsOfOptions = {
  /** Publication year of a PubMed id; defaults to the corpus paper records. */
  yearOf?: (pmid: string) => number | undefined;
};

let corpusYears: Map<string, number> | undefined;
/**
 * The year a paper was available, by PubMed id, from the corpus paper records: its publication year, or the year the
 * record was read (`asOf`) when that is earlier. A paper's `year` is its journal issue, and a paper read online ahead of
 * print was available before it: the S1706 adverse-event analysis is a 2027 issue, read as an accepted manuscript on
 * 2026-12-11, so it belongs to the graph as of 2026.
 */
export function corpusPaperYear(pmid: string): number | undefined {
  if (!corpusYears) {
    corpusYears = new Map();
    for (const p of graph().kind("paper") as { pmid?: string; pubmedIndex?: { pmid?: string }; year?: number; asOf?: string }[]) {
      const id = p.pmid ?? p.pubmedIndex?.pmid;
      if (!id || typeof p.year !== "number" || corpusYears.has(id)) continue;
      const read = /^\d{4}/.test(p.asOf ?? "") ? Number(p.asOf!.slice(0, 4)) : undefined;
      corpusYears.set(id, read !== undefined ? Math.min(p.year, read) : p.year);
    }
  }
  return corpusYears.get(pmid);
}

type Clinical = PaperResult & { supersedes?: string; estimate?: number; confidenceInterval?: { lower?: number; upper?: number }; measure?: string; endpoint?: string };
const clinical = (r: CitedResult | undefined): Clinical | undefined => r?.result as Clinical | undefined;

export type ResultDating = { year?: number; earliest?: number; visible: boolean };

/** A result's dating whatever the year asked: its own year or the one it inherits, and the first year it is visible. */
type Dated = { own?: number; earliest?: number; from: number };

// The corpus dating of a graph is the same for every year, so it is read once. A graph whose results are added to after
// that is read afresh. A caller's own `yearOf` is never cached.
type DatedIndex = { dated: Map<string, Dated>; superseding: Array<{ rid: string; earlier: string; from: number }> };
const corpusDating = new WeakMap<ArgumentGraph, { results: number; index: DatedIndex }>();
function dateResultsIndex(g: ArgumentGraph, yearOf?: (pmid: string) => number | undefined): DatedIndex {
  if (!yearOf) {
    const hit = corpusDating.get(g);
    if (hit && hit.results === g.results.size) return hit.index;
  }
  const read = yearOf ?? corpusPaperYear;
  const dated = new Map<string, Dated>();
  const superseding: DatedIndex["superseding"] = [];
  const visit = (rid: string, stack?: Set<string>): Dated => {
    const hit = dated.get(rid);
    if (hit) return hit;
    const cited = g.results.get(rid);
    const own = cited ? read(cited.pmid) : undefined;
    const earlier = clinical(cited)?.supersedes;
    let prior: Dated | undefined;
    // The stack is built only for a result that supersedes another: most do not.
    if (earlier && earlier !== rid && !stack?.has(earlier) && g.results.has(earlier)) prior = visit(earlier, new Set(stack).add(rid));
    const priorYear = prior ? prior.own ?? prior.earliest : undefined;
    const d: Dated = { own, earliest: own ?? priorYear, from: Math.max(own ?? priorYear ?? -Infinity, prior ? prior.from : -Infinity) };
    dated.set(rid, d);
    if (earlier) superseding.push({ rid, earlier, from: d.from });
    return d;
  };
  for (const rid of g.results.keys()) visit(rid);
  const index: DatedIndex = { dated, superseding };
  if (!yearOf) corpusDating.set(g, { results: g.results.size, index });
  return index;
}
const dateResults = (g: ArgumentGraph, yearOf?: (pmid: string) => number | undefined) => dateResultsIndex(g, yearOf).dated;

/** When each result of a graph was published, and whether it is visible by a year. */
export function datingAsOf(g: ArgumentGraph, asOf: AsOf, opts: AsOfOptions = {}): Map<string, ResultDating> {
  const year = asOfYear(asOf);
  const out = new Map<string, ResultDating>();
  for (const [rid, { own, earliest, from }] of dateResults(g, opts.yearOf)) {
    const visible = from <= year;
    out.set(rid, own !== undefined ? { year: own, visible } : earliest !== undefined ? { earliest, visible } : { visible });
  }
  return out;
}

export type AsOfReport = {
  asOfYear: number;
  /** Result ids hidden as of the year. */
  hidden: string[];
  /** Visible result ids whose paper has no year in the corpus. */
  undated: string[];
  /** Claims that cited results, none of which had been published. */
  unborn: string[];
  /** Defeaters removed, and defeaters reopened because their resolution rests on a hidden result. */
  removedDefeaters: string[];
  reopenedDefeaters: string[];
};

// Sorted only when a caller asks: most as-of graphs are only queried.
const reports = new WeakMap<ArgumentGraph, () => AsOfReport>();
/** What `argumentGraphAsOf` removed or could not date, for a graph it built. */
export function asOfReportOf(g: ArgumentGraph): AsOfReport | undefined {
  return reports.get(g)?.();
}

const basisResult = (b: Defeater["basis"] | undefined): string | undefined => (b && "result" in b ? b.result : undefined);

/**
 * The argument graph as it stood at the end of `asOf`'s year: see the module comment. The returned graph is a new
 * `ArgumentGraph` with the same cancer hierarchy; every engine function works on it unchanged.
 */
export function argumentGraphAsOf(g: ArgumentGraph, asOf: AsOf, opts: AsOfOptions = {}): ArgumentGraph {
  const year = asOfYear(asOf);
  const { dated: dating, superseding } = dateResultsIndex(g, opts.yearOf);
  const results = new Map<string, CitedResult>();
  for (const [rid, cited] of g.results) if ((dating.get(rid)?.from ?? Infinity) <= year) results.set(rid, cited);
  const laterVisible = new Set<string>();
  for (let i = 0; i < superseding.length; i++) {
    const s = superseding[i];
    if (s.from <= year) laterVisible.add(s.earlier);
  }

  const unborn: string[] = [];
  const claims: Claim[] = [];
  const hasHidden = results.size < g.results.size;
  for (const c of g.claims.values()) {
    const ev = c.evidence;
    let changed = false;
    for (let i = 0; i < ev.length; i++) {
      const l = ev[i];
      if (!l.result) continue;
      if ((hasHidden && !results.has(l.result) && g.results.has(l.result)) ||
        (l.applicability.superseded !== undefined && !laterVisible.has(l.result))) {
        changed = true;
        break;
      }
    }
    if (!changed) {
      claims.push(c);
      continue;
    }
    const evidence: Claim["evidence"] = [];
    let hadResult = false, keptResult = false, keptQuote = false;
    for (let i = 0; i < ev.length; i++) {
      const l = ev[i];
      if (l.result) {
        hadResult = true;
        if (hasHidden && !results.has(l.result) && g.results.has(l.result)) continue;
        keptResult = true;
        if (l.applicability.superseded !== undefined && !laterVisible.has(l.result)) {
          const { superseded: _dropped, ...applicability } = l.applicability;
          void _dropped;
          evidence.push({ ...l, applicability });
        } else {
          evidence.push(l);
        }
      } else {
        if (l.quote) keptQuote = true;
        evidence.push(l);
      }
    }
    if (hadResult && !keptResult && !keptQuote) unborn.push(c.id);
    claims.push({ ...c, evidence });
  }

  const removedDefeaters: string[] = [];
  const reopenedDefeaters: string[] = [];
  let defeaters: Defeater[];
  if (!hasHidden) {
    defeaters = [...g.defeaters];
  } else {
    const hidden = (rid: string | undefined) => rid !== undefined && g.results.has(rid) && !results.has(rid);
    defeaters = [];
    for (const d of g.defeaters) {
      const target = "result" in d.target ? d.target.result : undefined;
      if (hidden(target) || hidden(basisResult(d.basis))) { removedDefeaters.push(d.id); continue; }
      if (d.status === "resolved" && hidden(basisResult(d.resolution?.basis))) {
        const { resolution: _r, ...rest } = d;
        void _r;
        defeaters.push({ ...rest, status: "open" });
        reopenedDefeaters.push(d.id);
        continue;
      }
      defeaters.push(d);
    }
  }

  const bindings = hasHidden ? [...g.bindings.values()].filter(b => results.has(b.result)) : [...g.bindings.values()];
  const out = new ArgumentGraph({
    claims, defeaters,
    bindings,
    cohorts: [...g.cohorts.values()],
    consumers: g.consumers,
    inputs: g.inputs,
  }, results, { cancerParents: g.cancerParents, wholeTrialAnalysisSets: g.wholeTrialAnalysisSets, paperResults: g.paperResults() });
  let report: AsOfReport | undefined;
  reports.set(out, () => report ??= {
    asOfYear: year,
    hidden: [...g.results.keys()].filter(rid => !results.has(rid)).sort(),
    undated: [...results.keys()].filter(rid => dating.get(rid)?.own === undefined).sort(),
    unborn: unborn.sort(),
    removedDefeaters: removedDefeaters.sort(),
    reopenedDefeaters: reopenedDefeaters.sort(),
  });
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// Belief revision over one chain
// ---------------------------------------------------------------------------------------------------------------------

/** The cuts of the chain a result belongs to, earliest first, following `supersedes` back and `supersededBy` forward. */
export function chainOf(g: ArgumentGraph, resultId: string): string[] {
  const back: string[] = [];
  const seen = new Set<string>([resultId]);
  for (let e = clinical(g.results.get(resultId))?.supersedes; e && g.results.has(e) && !seen.has(e); e = clinical(g.results.get(e))?.supersedes) { back.push(e); seen.add(e); }
  const forward: string[] = [];
  for (let n = g.supersededBy(resultId); n && !seen.has(n); n = g.supersededBy(n)) { forward.push(n); seen.add(n); }
  return [...back.reverse(), resultId, ...forward];
}

/** Whether a measure is a ratio, whose line of no difference is 1 (otherwise 0). */
const isRatio = (measure: string | undefined) => /ratio/i.test(measure ?? "");

export type ChainView = {
  asOfYear: number;
  /** The latest cut published by the year, or undefined when none had been. */
  head?: string;
  pmid?: string;
  year?: number;
  estimate?: number;
  lower?: number;
  upper?: number;
  /** The interval excludes no difference (1 for a ratio, 0 otherwise); undefined when the result states no interval. */
  excludesNull?: boolean;
  /** Each claim citing a cut of the chain, with its GRADE tier as of the year. */
  claimTiers: { claim: string; tier: GradeTier }[];
};

/**
 * One chain as of each year: the head cut then visible, its estimate and interval as the result holds them, whether
 * the interval excluded no difference, and the GRADE tier of every claim citing the chain, recomputed on the as-of
 * graph. The demonstration of belief revision: IMbrave050 recurrence-free survival as of 2023 and as of 2026.
 */
const claimsByResultCache = new WeakMap<ArgumentGraph, Map<string, string[]>>();
function claimsCitingResult(g: ArgumentGraph): Map<string, string[]> {
  let map = claimsByResultCache.get(g);
  if (!map) {
    map = new Map();
    for (const c of g.claims.values()) {
      for (const l of c.evidence) {
        if (!l.result) continue;
        const list = map.get(l.result);
        if (list) { if (list[list.length - 1] !== c.id) list.push(c.id); }
        else map.set(l.result, [c.id]);
      }
    }
    claimsByResultCache.set(g, map);
  }
  return map;
}

export function replayChain(g: ArgumentGraph, resultId: string, years: readonly AsOf[], opts: AsOfOptions = {}, viewAt?: (year: number) => ArgumentGraph): ChainView[] {
  const chain = chainOf(g, resultId);
  const byResult = claimsCitingResult(g);
  const citingSet = new Set<string>();
  for (const rid of chain) for (const cid of byResult.get(rid) ?? []) citingSet.add(cid);
  const citing = [...citingSet].sort();
  return years.map(y => {
    const year = asOfYear(y);
    const view = viewAt?.(year) ?? argumentGraphAsOf(g, year, opts);
    const head = [...chain].reverse().find(rid => view.results.has(rid));
    const r = head ? clinical(view.results.get(head)) : undefined;
    const lower = r?.confidenceInterval?.lower, upper = r?.confidenceInterval?.upper;
    const nul = isRatio(r?.measure) ? 1 : 0;
    const excludesNull = lower !== undefined && upper !== undefined ? upper < nul || lower > nul : undefined;
    return {
      asOfYear: year,
      ...(head ? { head, pmid: view.results.get(head)!.pmid } : {}),
      ...(head && (opts.yearOf ?? corpusPaperYear)(view.results.get(head)!.pmid) !== undefined ? { year: (opts.yearOf ?? corpusPaperYear)(view.results.get(head)!.pmid) } : {}),
      ...(typeof r?.estimate === "number" ? { estimate: r.estimate } : {}),
      ...(lower !== undefined ? { lower } : {}),
      ...(upper !== undefined ? { upper } : {}),
      ...(excludesNull !== undefined ? { excludesNull } : {}),
      claimTiers: citing.map(claim => ({ claim, tier: gradeClaim(view, claim).tier })),
    };
  });
}
