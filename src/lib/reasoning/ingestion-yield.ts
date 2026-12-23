import type { PaperResult } from "@/lib/paper-result";

/**
 * THE EXTRACTION-YIELD AUDIT.
 *
 * How much of what a peer-reviewed paper reports has OnCo actually carried into the argument graph? A paper can be
 * "in" the corpus with one hazard ratio read from its abstract, and nothing about its overall survival, its harms, its
 * subgroups, its clock or its later data cuts. That paper is cited, looks covered, and is not. This module scores each
 * paper against an eight-point richness checklist and a wiring check, so the thin ones can be found and backfilled.
 *
 * It is pure: it reads the data it is handed (results, bindings, claims, defeaters, cohorts, paper metadata), so the
 * tests can feed it small synthetic corpora and the CLI (scripts/reasoning/ingestion-audit.ts) feeds it the real one.
 *
 * Scoring, per paper, 0-100:
 *   extraction (70%)  mean of the applicable checklist items, each 0..1, from what the typed results contain.
 *   wiring     (30%)  for the results the checklist picked as the paper's load-bearing ones: has an id (citable), is
 *                     bound to a typed situation and endpoint, and is cited as a line of at least one claim.
 * The score is a map of where to look, not a verdict on the paper; the checklist cannot know that a trial reported
 * no subgroup analysis. Items that cannot apply (no sibling data cut, not a trial) are left out, never scored 0.
 */

/** What a paper record says about the paper itself, from the corpus. All optional: a result may cite a PMID the corpus has no record for. */
export type PaperMeta = {
  pmid: string;
  /** Corpus entity id, when the corpus has a record. */
  id?: string;
  name?: string;
  paperType?: string;
  studyRole?: string;
  year?: number;
  /** Corpus trial ids this paper reports. */
  trials?: readonly string[];
  /** Registry ids the paper records (NCT...). */
  registrations?: readonly string[];
  /** Inbound links in the corpus graph: how many records point at this paper. A proxy for how much the site leans on it. */
  degree?: number;
  /** Whether the paper record carries stated caveats. */
  hasCaveats?: boolean;
};

export type YieldClaim = { id: string; evidence?: readonly { result?: string }[] };
export type YieldBinding = { result: string };
export type YieldDefeater = { target: { result?: string; claim?: string } };
export type YieldCohort = { id: string; n?: number; trial?: string };
export type YieldSlice = { slice: string; claims: readonly YieldClaim[] };

export type YieldInputs = {
  paperResults: Record<string, readonly PaperResult[]>;
  papers: readonly PaperMeta[];
  claims: readonly YieldClaim[];
  bindings: readonly YieldBinding[];
  defeaters: readonly YieldDefeater[];
  cohorts: readonly YieldCohort[];
  /** Per-slice claim lists, so a score can be rolled up by argument slice. */
  slices?: readonly YieldSlice[];
};

export const CHECKLIST = [
  ["primary-efficacy", "Primary endpoint with an interval, a test or posterior probability, and a verbatim source span"],
  ["survival", "Overall survival or a mature follow-up cut (or an explicit immature / not-reached note)"],
  ["safety", "Safety: grade 3 or higher adverse events or discontinuation"],
  ["subgroup", "Subgroup results with a tested interaction"],
  ["typing", "Time origin, confidence level and non-inferiority margin typed"],
  ["supersession", "Later or earlier data cuts of the same trial chained with supersedes"],
  ["provenance", "Cohort linked, with sample size and trial registration"],
  ["defeaters", "Defeaters or methodological caveats captured"],
] as const;
export type ItemId = (typeof CHECKLIST)[number][0];

export type ItemScore = {
  id: ItemId;
  label: string;
  /** False when the item cannot apply to this paper; it is then left out of the score. */
  applicable: boolean;
  /** 0..1. */
  score: number;
  /** The result ids (or "#index" for a result with no id) that satisfied the item, best first. */
  picks: string[];
  /** What is missing, in words an extractor can act on. */
  missing: string[];
};

export type PaperYield = {
  pmid: string;
  id?: string;
  name?: string;
  paperType?: string;
  trials: string[];
  slices: string[];
  resultsCount: number;
  /** Results of a clinical shape (those that can carry an id, a cohort and a time origin). */
  clinicalCount: number;
  /** Clinical results with an id. */
  citableCount: number;
  /** Citable results with a typed binding. */
  boundCount: number;
  /** Bound results cited as a line of a claim. */
  citedInClaimsCount: number;
  items: ItemScore[];
  extraction: number;
  wiring: number;
  score: number;
  impact: number;
  /** impact x (100 - score) / 100: what a backfill of this paper is worth, relative to the others. */
  backfillValue: number;
  gaps: string[];
};

export type UnboundDebt = {
  /** Clinical results with no id: they cannot be cited by anything. */
  noId: number;
  /** Results with an id that no binding types. */
  idNotBound: number;
  /** Bound results no claim cites. */
  boundNotCited: number;
  /** Load-bearing results (the checklist's picks) missing an id, a binding or a citation. */
  coreUnwired: number;
};

export type YieldReport = {
  papers: PaperYield[];
  /** Mean paper score over every paper with extracted results. */
  corpusScore: number;
  /** Mean paper score over papers some claim cites. */
  citedScore: number;
  bySlice: { slice: string; papers: number; score: number }[];
  debt: UnboundDebt;
  /** Trial papers (randomized, non-randomized, meta-analysis) with a PMID and no extracted result at all. */
  unextractedTrialPapers: PaperMeta[];
  itemCoverage: { id: ItemId; label: string; applicable: number; mean: number }[];
};

/** A result read by field name across every kind of PaperResult; the checklist asks about fields a kind may not have. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type R = Record<string, any>;

const CLINICAL_TIMED = new Set(["landmark-rate", "median-time-to-event", "restricted-mean-time"]);
const TRIAL_TYPES = new Set(["rct", "nonrandomized-trial", "meta-analysis"]);
const CUT_ROLES = new Set(["primary-report", "updated-analysis"]);

const isClinical = (r: R) => "endpoint" in r;
const isHazardRatio = (r: R) => r.kind === "relative-effect" && r.measure === "hazard-ratio";
const isTimed = (r: R) => CLINICAL_TIMED.has(r.kind) || isHazardRatio(r);
const rid = (r: R) => (typeof r.id === "string" ? r.id : undefined);

/** Confidence and credible intervals whose schema can record a level. */
function intervals(r: R): R[] {
  const out: R[] = [];
  for (const k of ["confidenceInterval", "credibleInterval"]) if (r[k]) out.push(r[k]);
  if (r.difference?.confidenceInterval) out.push(r.difference.confidenceInterval);
  if (Array.isArray(r.groups)) for (const g of r.groups) {
    const interval = g?.confidenceInterval ?? g?.credibleInterval;
    if (interval) out.push(interval);
  }
  if (r.kind === "diagnostic-accuracy") for (const measure of r.measures) {
    const ci = measure.confidenceInterval ?? measure.confidenceIntervalProportion;
    if (ci) out.push(ci);
  }
  return out;
}
// A continuous summary spread records the interval bounds but has no levelPercent field.
const hasInterval = (r: R) => intervals(r).length > 0 || Boolean(r.confidenceBound ?? r.difference?.confidenceBound) ||
  (r.kind === "continuous-summary" && Array.isArray(r.groups) && r.groups.some(g => g?.summary?.spread?.type === "confidence-interval"));
const isPrimary = (r: R) => r.analysis === "primary" || r.analysis === "co-primary";
const hasInference = (r: R) => {
  const t = r.hypothesisTest;
  if (t && (t.pValue !== undefined || t.falseDiscoveryRate !== undefined || t.margin !== undefined)) return true;
  // A Bayesian decision probability and its interval earn independent credit.
  // A model estimate or a probability mentioned only in prose supplies neither.
  const p = r.posteriorProbability;
  return isPrimary(r) && typeof p?.statement === "string" && p.statement.trim().length > 0 &&
    typeof p.probability === "number" && p.probability >= 0 && p.probability <= 1;
};
const hasSpan = (r: R) => typeof r.source?.text === "string" && r.source.text.trim().length > 0;
const text = (r: R) => `${r.endpoint ?? ""} ${r.endpointDefinition ?? ""}`;

const isSurvival = (r: R) => /\boverall survival\b|\bOS\b|death from any cause|all-cause mortality/i.test(text(r));
const isSafety = (r: R) =>
  r.kind === "adverse-event-table" || r.endpointType === "safety" || r.adverseEventGrade !== undefined ||
  /adverse event|toxicit|discontinu|grade (?:≥|>=)?\s*[345]|treatment-related|safety/i.test(text(r));
const isEfficacy = (r: R) => isClinical(r) && !isSafety(r) && r.endpointType !== "biomarker" && r.endpointType !== "patient-reported";
const isNonInferiority = (r: R) => r.hypothesisTest?.testType === "non-inferiority" || r.hypothesisTest?.margin !== undefined;
const hasMaturity = (r: R) => r.maturity !== undefined || r.followUp !== undefined;

/** The endpoint a result measures, reduced to a family, so two papers' results for it can be compared. */
const ENDPOINT_FAMILIES: [string, RegExp][] = [
  ["os", /\boverall survival\b|\bOS\b/i], ["idfs", /invasive disease-free/i], ["pfs", /progression-free|\bPFS\b/i], ["efs", /event-free|\bEFS\b/i],
  ["dfs", /disease-free|\bDFS\b/i], ["rfs", /recurrence-free|relapse-free/i], ["pcr", /pathologic(?:al)? complete response|\bpCR\b/i],
  ["orr", /objective response|overall response/i],
];
const endpointKey = (r: R): string | undefined => ENDPOINT_FAMILIES.find(([, re]) => re.test(String(r.endpoint ?? "")))?.[0];

// Include continuous, rate, discrimination, correlation and comparison-test kinds so papers whose primary outcome is
// not a proportion or hazard ratio (e.g. continuous-summary, whose CI hasInterval already reads) are not scored 0.0
// solely for lacking an explicit analysis: "primary" tag.
const EFFICACY_KINDS = new Set([
  "relative-effect", "landmark-rate", "median-time-to-event", "observed-proportion", "reported-percentage",
  "restricted-mean-time", "model-estimated-proportion", "continuous-summary", "score-difference",
  "incidence-rate", "model-discrimination", "comparison-test", "correlation",
]);

/** The most useful result for an item: prefers one already wired (id, bound, cited), then the one with most typed detail. */
function best(candidates: R[], wired: (r: R) => number, detail: (r: R) => number): R[] {
  return [...candidates].sort((a, b) => wired(b) - wired(a) || detail(b) - detail(a));
}

type Ctx = {
  meta: PaperMeta | undefined;
  results: readonly R[];
  bound: Set<string>;
  cited: Set<string>;
  targeted: Set<string>;
  cohorts: Map<string, YieldCohort>;
  superseded: Set<string>;
  hasCutSibling: boolean;
  trialLike: boolean;
};

/**
 * Whether the paper tests a treatment's effect on a clinical outcome, so survival, harms and subgroups are things it
 * would report. A paper whose clinical results are all patient-reported or biomarker readouts does not owe them.
 */
const reportsEfficacy = (rs: readonly R[]) => rs.some(r => isClinical(r) && isEfficacy(r));

const label = (id: ItemId) => CHECKLIST.find(c => c[0] === id)![1];
const na = (id: ItemId): ItemScore => ({ id, label: label(id), applicable: false, score: 0, picks: [], missing: [] });
const pick = (r: R, i: number) => rid(r) ?? `#${i}`;

function scoreItems(c: Ctx): { items: ItemScore[]; core: R[] } {
  const rs = c.results;
  const index = new Map<R, number>(rs.map((r, i) => [r, i]));
  const wired = (r: R) => (rid(r) ? 1 + (c.bound.has(rid(r)!) ? 1 : 0) + (c.cited.has(rid(r)!) ? 1 : 0) : 0);
  const detail = (r: R) => (hasInterval(r) ? 1 : 0) + (hasInference(r) ? 1 : 0) + (r.timeOrigin ? 1 : 0) + (hasMaturity(r) ? 1 : 0) + (r.cohort ? 1 : 0) + (r.analysis ? 1 : 0);
  const clinicals = rs.filter(isClinical);
  const diagnostics = rs.filter(r => r.kind === "diagnostic-accuracy" && hasSpan(r));
  const items: ItemScore[] = [];
  const core: R[] = [];
  const owes = c.trialLike && reportsEfficacy(rs);
  /** The candidate already furthest through the pipeline: any one result for an item being citable, bound and cited is what wiring credits. */
  const mostWired = (cands: R[]): R | undefined => cands.reduce<R | undefined>((a, r) => (!a || wired(r) > wired(a) ? r : a), undefined);
  const done = (item: ItemScore, picked: R[]) => {
    item.picks = picked.map(r => pick(r, index.get(r)!));
    items.push(item);
  };

  // 1. Keep the historical checklist key for comparisons across audit runs.
  {
    const item: ItemScore = { id: "primary-efficacy", label: label("primary-efficacy"), applicable: true, score: 0, picks: [], missing: [] };
    // A declared primary endpoint can be toxicity (GAP70+). A better-wired secondary
    // outcome must not supply either its completeness score or its wiring credit.
    const primary = clinicals.filter(isPrimary);
    const candidates = primary.length ? primary : clinicals.filter(r => !isSafety(r) && EFFICACY_KINDS.has(r.kind));
    const ranked = best(candidates, r => (isEfficacy(r) ? 2 : 0) + wired(r), detail);
    // Accuracy measures cannot carry analysis or id. Prefer their quoted intervals
    // to a bare fallback count, but never displace a declared primary or a tested result.
    let top = ranked[0];
    if (!primary.length && (!top || (!hasInterval(top) && !hasInference(top)))) {
      top = diagnostics.find(hasInterval) ?? top;
    }
    if (!top) item.missing.push("no marked primary endpoint or eligible efficacy result extracted");
    else {
      const interval = hasInterval(top), inference = hasInference(top);
      const bayesian = top.kind === "model-estimated-proportion" || top.credibleInterval || top.posteriorProbability;
      item.score = 0.4 + (interval ? 0.3 : 0) + (inference ? 0.3 : 0);
      if (!interval) item.missing.push(bayesian ? "primary result has no credible interval" : "primary result has no confidence interval");
      if (!inference) item.missing.push(bayesian ? "primary result has no typed posterior probability" : "primary result has no typed p-value or test");
      if (!hasSpan(top)) { item.score = Math.min(item.score, 0.4); item.missing.push("no verbatim source span"); }
      if (!isPrimary(top)) item.missing.push("no result is marked analysis: primary");
      // Only clinical candidates can be wired. A diagnostic-only paper has no such pick.
      const wireable = mostWired(ranked);
      if (wireable) core.push(wireable);
    }
    done(item, top ? [top] : []);
  }

  // 2. Survival, or an explicit statement that the data are immature.
  if (!owes) items.push(na("survival"));
  else {
    const item: ItemScore = { id: "survival", label: label("survival"), applicable: true, score: 0, picks: [], missing: [] };
    const os = best(clinicals.filter(r => isSurvival(r) && EFFICACY_KINDS.has(r.kind)), wired, detail);
    const immature = clinicals.filter(r => (isSurvival(r) || isTimed(r)) && (r.maturity !== undefined || r.followUp !== undefined || r.groups?.some?.((g: R) => g.median === "not-reached")));
    if (os[0]) {
      item.score = 0.7 + (hasMaturity(os[0]) || immature.length ? 0.3 : 0);
      if (item.score < 1) item.missing.push("OS result has no follow-up or maturity (events, final or interim)");
      core.push(mostWired(os)!);
      done(item, [os[0]]);
    } else {
      if (immature.length) item.score = 0.5;
      item.missing.push("no overall survival result", ...(immature.length ? [] : ["and no note that survival is immature or not reached"]));
      done(item, immature.slice(0, 1));
    }
  }

  // 3. Safety.
  if (!owes) items.push(na("safety"));
  else {
    const item: ItemScore = { id: "safety", label: label("safety"), applicable: true, score: 0, picks: [], missing: [] };
    const safe = best(clinicals.filter(isSafety), wired, detail);
    if (!safe[0]) item.missing.push("no grade 3+ adverse-event or discontinuation result");
    else {
      const severe = safe.find(r => r.adverseEventGrade?.minimum >= 3 || /grade (?:≥|>=)?\s*[345]|discontinu|serious/i.test(text(r)));
      item.score = severe ? 1 : 0.6;
      if (!severe) item.missing.push("safety result is not graded (add grade 3+ or discontinuation)");
      core.push(mostWired(severe ? safe.filter(r => r.adverseEventGrade?.minimum >= 3 || /grade (?:≥|>=)?\s*[345]|discontinu|serious/i.test(text(r))) : safe)!);
    }
    done(item, safe[0] ? [safe[0]] : []);
  }

  // 4. Subgroups with an interaction test.
  if (!owes) items.push(na("subgroup"));
  else {
    const item: ItemScore = { id: "subgroup", label: label("subgroup"), applicable: true, score: 0, picks: [], missing: [] };
    const inter = best(rs.filter(r => r.kind === "interaction-test"), wired, detail);
    // A stated claim that the effect differs or is consistent, with no test of interaction behind it, is worth recording but weaker.
    const stated = best(rs.filter(r => r.kind === "effect-modification-claim"), wired, detail);
    const subs = rs.filter(r => r.subgroup !== undefined);
    if (inter[0]) { item.score = 1; core.push(mostWired(inter)!); }
    else if (stated[0]) { item.score = 0.6; item.missing.push("effect-modification claim with no tested interaction"); core.push(mostWired(stated)!); }
    else if (subs.length) { item.score = 0.4; item.missing.push("subgroup results with no interaction test"); }
    else item.missing.push("no subgroup or interaction result");
    done(item, inter[0] ? [inter[0]] : stated[0] ? [stated[0]] : subs.slice(0, 1));
  }

  // 5. Typing: time origin on timed results, confidence level on intervals, margin on non-inferiority tests.
  {
    const item: ItemScore = { id: "typing", label: label("typing"), applicable: false, score: 0, picks: [], missing: [] };
    const parts: number[] = [];
    const timed = clinicals.filter(isTimed);
    if (timed.length) {
      const have = timed.filter(r => r.timeOrigin && r.timeOrigin !== "not-stated").length;
      parts.push(have / timed.length);
      if (have < timed.length) item.missing.push(`${timed.length - have} timed result(s) with no timeOrigin`);
    }
    const iv = [...clinicals, ...diagnostics].flatMap(intervals);
    if (iv.length) {
      const have = iv.filter(i => i.levelPercent !== undefined).length;
      parts.push(have / iv.length);
      if (have < iv.length) item.missing.push(`${iv.length - have} interval(s) with no levelPercent`);
    }
    const ni = clinicals.filter(isNonInferiority);
    if (ni.length) {
      const have = ni.filter(r => r.hypothesisTest?.margin !== undefined && r.hypothesisTest?.marginScale !== undefined).length;
      parts.push(have / ni.length);
      if (have < ni.length) item.missing.push("non-inferiority test with no typed margin and scale");
    }
    if (parts.length) { item.applicable = true; item.score = parts.reduce((a, b) => a + b, 0) / parts.length; }
    items.push(item);
  }

  // 6. Supersession: this paper sits in a chain of data cuts of one trial and its results say so.
  {
    const links = rs.filter(r => r.supersedes !== undefined || (rid(r) && c.superseded.has(rid(r)!)));
    if (!c.hasCutSibling && !links.length) items.push(na("supersession"));
    else {
      const item: ItemScore = { id: "supersession", label: label("supersession"), applicable: true, score: links.length ? 1 : 0, picks: [], missing: [] };
      if (!links.length) item.missing.push("another data cut of this trial is extracted but no supersedes edge joins them");
      done(item, links.slice(0, 1));
    }
  }

  // 7. Provenance: cohort named, with a sample size, and the trial's registry id.
  {
    const item: ItemScore = { id: "provenance", label: label("provenance"), applicable: true, score: 0, picks: [], missing: [] };
    const parts: number[] = [];
    if (clinicals.length) {
      const withCohort = clinicals.filter(r => r.cohort).length;
      parts.push(withCohort / clinicals.length);
      if (withCohort < clinicals.length) item.missing.push(`${clinicals.length - withCohort} clinical result(s) with no cohort`);
      const sized = clinicals.some(r => r.nAnalysed !== undefined || r.groups?.some?.((g: R) => g && typeof g === "object" && (g.n !== undefined || g.denominator !== undefined)) ||
        (r.cohort && c.cohorts.get(r.cohort)?.n !== undefined));
      parts.push(sized ? 1 : 0);
      if (!sized) item.missing.push("no sample size on any result or registered cohort");
    } else { parts.push(0); item.missing.push("no clinical result to carry a cohort"); }
    if (c.trialLike) {
      const nct = (c.meta?.registrations ?? []).some(x => /^NCT\d{8}$/.test(x)) || clinicals.some(r => r.cohort && c.cohorts.get(r.cohort)?.trial);
      parts.push(nct ? 1 : 0);
      if (!nct) item.missing.push("no NCT registration or trial-linked cohort");
    }
    item.score = parts.reduce((a, b) => a + b, 0) / parts.length;
    done(item, clinicals.filter(r => r.cohort).slice(0, 1));
  }

  // 8. Defeaters and methodological caveats.
  {
    const item: ItemScore = { id: "defeaters", label: label("defeaters"), applicable: true, score: 0, picks: [], missing: [] };
    const defeated = rs.filter(r => rid(r) && c.targeted.has(rid(r)!));
    const typed = rs.filter(r => r.maturity !== undefined || r.multiplicity !== undefined || r.comparisonContext !== undefined || r.sourceConflict !== undefined ||
      r.missingData !== undefined || r.biomarkerRole?.limitStated !== undefined || r.subgroup?.prespecified !== undefined);
    if (defeated.length) item.score = 1;
    else if (typed.length || c.meta?.hasCaveats) item.score = 0.5;
    if (item.score < 1) item.missing.push(item.score ? "caveats are typed on results but no defeater is argued" : "no defeater and no typed caveat (maturity, multiplicity, subgroup prespecification, comparison context)");
    done(item, defeated.length ? defeated.slice(0, 1) : typed.slice(0, 1));
  }

  return { items, core };
}

/** The share of a paper's checklist picks that are citable, typed and cited, as 0..1. */
function wiringOf(core: R[], bound: Set<string>, cited: Set<string>): number {
  if (!core.length) return 0;
  const parts = core.map(r => {
    const id = rid(r);
    return ((id ? 1 : 0) + (id && bound.has(id) ? 1 : 0) + (id && cited.has(id) ? 1 : 0)) / 3;
  });
  return parts.reduce((a, b) => a + b, 0) / parts.length;
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** How much the site leans on a paper: inbound links, plus weight for a trial's own report. */
export function impactOf(m: PaperMeta | undefined, citedClaims: number): number {
  const trial = m?.paperType !== undefined && TRIAL_TYPES.has(m.paperType) && (m.trials?.length ?? 0) > 0;
  return (m?.degree ?? 0) + (trial ? 25 : 0) + (m?.studyRole === "primary-report" ? 10 : 0) + 3 * citedClaims;
}

export function auditYield(inputs: YieldInputs): YieldReport {
  const bound = new Set(inputs.bindings.map(b => b.result));
  const cited = new Set<string>();
  const claimCount = new Map<string, number>();
  for (const c of inputs.claims) for (const l of c.evidence ?? []) if (l.result) { cited.add(l.result); claimCount.set(l.result, (claimCount.get(l.result) ?? 0) + 1); }
  const targeted = new Set<string>();
  for (const d of inputs.defeaters) if (d.target.result) targeted.add(d.target.result);
  // A claim that carries a defeater also defeats each result it cites.
  const defeatedClaims = new Set(inputs.defeaters.map(d => d.target.claim).filter((x): x is string => Boolean(x)));
  for (const c of inputs.claims) if (defeatedClaims.has(c.id)) for (const l of c.evidence ?? []) if (l.result) targeted.add(l.result);

  const superseded = new Set<string>();
  const pmidOfResult = new Map<string, string>();
  for (const [pmid, rs] of Object.entries(inputs.paperResults)) for (const r of rs as unknown as R[]) {
    if (r.supersedes) superseded.add(r.supersedes);
    if (rid(r)) pmidOfResult.set(rid(r)!, pmid);
  }
  const cohorts = new Map(inputs.cohorts.map(c => [c.id, c]));
  const metaByPmid = new Map(inputs.papers.map(p => [p.pmid, p]));
  const pmidsByTrial = new Map<string, string[]>();
  for (const p of inputs.papers) for (const t of p.trials ?? []) pmidsByTrial.set(t, [...(pmidsByTrial.get(t) ?? []), p.pmid]);

  /**
   * Whether another extracted paper of the same trial reports one of this paper's survival-type endpoints, so a later
   * cut could replace an earlier one. A trial's PFS paper and its later OS paper are siblings, not cuts of each other.
   */
  const cutSibling = (m: PaperMeta | undefined, mine: readonly R[]): boolean => {
    if (!m) return false;
    const keys = new Set(mine.filter(r => isClinical(r) && isEfficacy(r)).map(r => endpointKey(r)).filter((k): k is string => Boolean(k)));
    for (const t of m.trials ?? []) for (const other of pmidsByTrial.get(t) ?? []) {
      const o = metaByPmid.get(other);
      const theirs = inputs.paperResults[other] as unknown as R[] | undefined;
      if (!o || other === m.pmid || !theirs) continue;
      // A paper that explicitly declares a non-cut studyRole (e.g. secondary-analysis, biomarker-substudy) is not a
      // data cut of the primary analysis, even when another paper of the same trial has no studyRole recorded.
      const cutOrUnlabelled = (role: string | undefined) => !role || CUT_ROLES.has(role);
      const bothCuts = CUT_ROLES.has(m.studyRole ?? "") && CUT_ROLES.has(o.studyRole ?? "");
      const unlabelled = (!m.studyRole || !o.studyRole) && cutOrUnlabelled(m.studyRole) && cutOrUnlabelled(o.studyRole)
        && m.paperType === "rct" && o.paperType === "rct" && m.year !== o.year;
      if (!(bothCuts || unlabelled)) continue;
      if (theirs.some(r => isClinical(r) && isEfficacy(r) && keys.has(endpointKey(r) ?? "\0"))) return true;
    }
    return false;
  };

  const sliceOfPmid = new Map<string, Set<string>>();
  for (const s of inputs.slices ?? []) for (const c of s.claims) for (const l of c.evidence ?? []) {
    const pm = l.result ? pmidOfResult.get(l.result) : undefined;
    if (pm) sliceOfPmid.set(pm, (sliceOfPmid.get(pm) ?? new Set()).add(s.slice));
  }

  const debt: UnboundDebt = { noId: 0, idNotBound: 0, boundNotCited: 0, coreUnwired: 0 };
  const papers: PaperYield[] = [];
  for (const [pmid, all] of Object.entries(inputs.paperResults)) {
    const results = all as unknown as R[];
    const meta = metaByPmid.get(pmid);
    const trialLike = meta?.paperType !== undefined ? TRIAL_TYPES.has(meta.paperType)
      : results.some(r => r.groupBasis === "assigned-treatment" || r.groupBasis === "assigned-strategy");
    const clinicals = results.filter(isClinical);
    const ided = clinicals.filter(r => rid(r));
    const boundHere = ided.filter(r => bound.has(rid(r)!));
    const citedHere = boundHere.filter(r => cited.has(rid(r)!));
    debt.noId += clinicals.length - ided.length;
    debt.idNotBound += ided.length - boundHere.length;
    debt.boundNotCited += boundHere.length - citedHere.length;

    const { items, core } = scoreItems({ meta, results, bound, cited, targeted, cohorts, superseded, hasCutSibling: cutSibling(meta, results), trialLike });
    const applicable = items.filter(i => i.applicable);
    const extraction = mean(applicable.map(i => i.score)) * 100;
    const wiring = wiringOf(core, bound, cited) * 100;
    const score = round1(0.7 * extraction + 0.3 * wiring);
    for (const r of core) { const id = rid(r); if (!id || !bound.has(id) || !cited.has(id)) debt.coreUnwired++; }
    const impact = impactOf(meta, citedHere.reduce((n, r) => n + (claimCount.get(rid(r)!) ?? 0), 0));
    const gaps = applicable.filter(i => i.score < 1).flatMap(i => i.missing.map(m => `${i.id}: ${m}`));
    for (const r of core) { const id = rid(r); if (!id) gaps.push(`wiring: a load-bearing result has no id`); else if (!bound.has(id)) gaps.push(`wiring: ${id} is not bound`); else if (!cited.has(id)) gaps.push(`wiring: ${id} is not cited by a claim`); }
    papers.push({
      pmid, id: meta?.id, name: meta?.name, paperType: meta?.paperType, trials: [...(meta?.trials ?? [])],
      slices: [...(sliceOfPmid.get(pmid) ?? [])].sort(),
      resultsCount: results.length, clinicalCount: clinicals.length, citableCount: ided.length, boundCount: boundHere.length, citedInClaimsCount: citedHere.length,
      items, extraction: round1(extraction), wiring: round1(wiring), score, impact, backfillValue: round1(impact * (100 - score) / 100), gaps,
    });
  }

  const bySliceMap = new Map<string, number[]>();
  for (const p of papers) for (const s of p.slices) bySliceMap.set(s, [...(bySliceMap.get(s) ?? []), p.score]);
  const cited_ = papers.filter(p => p.slices.length > 0 || p.citedInClaimsCount > 0);
  const unextractedTrialPapers = inputs.papers.filter(p => p.paperType && TRIAL_TYPES.has(p.paperType) && !inputs.paperResults[p.pmid]);
  const itemCoverage = CHECKLIST.map(([id, lab]) => {
    const rows = papers.flatMap(p => p.items.filter(i => i.id === id && i.applicable));
    return { id, label: lab, applicable: rows.length, mean: round1(mean(rows.map(r => r.score)) * 100) };
  });
  return {
    papers,
    corpusScore: round1(mean(papers.map(p => p.score))),
    citedScore: round1(mean(cited_.map(p => p.score))),
    bySlice: [...bySliceMap].map(([slice, xs]) => ({ slice, papers: xs.length, score: round1(mean(xs)) })).sort((a, b) => a.score - b.score),
    debt,
    unextractedTrialPapers,
    itemCoverage,
  };
}

/** The papers most worth another read: high impact and low yield, trial reports only. */
export function topBackfill(report: YieldReport, n: number): PaperYield[] {
  return report.papers
    .filter(p => p.paperType === undefined || TRIAL_TYPES.has(p.paperType))
    .sort((a, b) => b.backfillValue - a.backfillValue || a.score - b.score)
    .slice(0, n);
}

/** Keep the trial queue first. Observational papers can inform prognosis and access
 * without being scored as trials or being treated as evidence of treatment effects. */
export function ingestionCandidates(inputs: YieldInputs, report: YieldReport) {
  const priority = (a: PaperMeta, b: PaperMeta) =>
    (b.degree ?? 0) - (a.degree ?? 0) || (b.year ?? 0) - (a.year ?? 0) || a.pmid.localeCompare(b.pmid);
  const candidates: { pmid: string; queue: "backfill" | "unextracted" | "observational" }[] = [];
  const seen = new Set<string>();
  const add = (pmid: string, queue: typeof candidates[number]["queue"]) => {
    // Use the assembled results so older TypeScript registrations count too.
    if (seen.has(pmid) || inputs.paperResults[pmid]?.some(row => row.source.section === "full-text")) return;
    seen.add(pmid);
    candidates.push({ pmid, queue });
  };
  for (const p of topBackfill(report, report.papers.length)) add(p.pmid, "backfill");
  for (const p of [...report.unextractedTrialPapers].sort(priority)) add(p.pmid, "unextracted");
  const observational = inputs.papers.filter(p => p.paperType === "observational" || p.paperType === "real-world");
  for (const p of observational.sort(priority)) add(p.pmid, "observational");
  return candidates;
}
