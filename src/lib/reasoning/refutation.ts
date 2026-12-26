import { canonicalEndpoint } from "../canonical-endpoints";
import type { PaperResult } from "../paper-result";
import { armsOf, endpointFamily, interventionKey, isModelBased, type ArgumentGraph, type Claim, type ResultBinding } from "./argument";
import type { DecisionModel } from "./decision";
import { situationBranches, situationDimensions, situationGaps, type Situation } from "./situation";

/**
 * THE REFUTATION AUDIT: what the corpus holds against a claim, and whether the claim has answered it.
 *
 * Every other check in the kernel asks whether a claim's own evidence carries it: do the lines apply, are they
 * precise, did a later cut replace them. A claim with no open doubt then reads as sound. That reading is only as good
 * as the search for something against it, and the graph records almost none: its lines support, and its defeaters
 * restate the limits of the result they sit on. A claim nobody tried to refute and a claim that survived the attempt
 * look the same.
 *
 * This module makes the attempt and writes it down. For a comparative claim it reads every other result in the corpus
 * on the same comparison and grades how far each one goes against the claim, on a rubric of four tiers. The tier is
 * decided by the logical gap between what the result measured and what the claim says, and the kernel computes that
 * gap from the same typed records it uses for applicability. Nobody asserts it.
 *
 *   direct        contradicts the claim on its own terms: the same people, comparison, endpoint and clock, from other
 *                 people than the claim's evidence, by a design and analysis at least as strong. No gap remains.
 *   scoped        contradicts it inside a restricted or shifted scope. Each departure is named: a narrower or broader
 *                 population, another endpoint of the same family, a subgroup, the same trial's own people.
 *   indirect      constrains what the claim stands for without contradicting it: the opposite finding on a harder
 *                 endpoint than the claim's.
 *   insufficient  on the claim's comparison and endpoint, and compatible with both the claim and no effect.
 *
 * Only a direct refuter contradicts a claim. A scoped or indirect one is recorded with its gap and changes nothing,
 * which is the discipline that keeps a subgroup, a neighbouring population or a surrogate from being read as a
 * rebuttal. A result on the claim's own side is a corroboration and is counted as one.
 *
 * `challengeOf` reduces the reading to one status per claim. `unchallenged` says the corpus holds nothing independent
 * to test the claim against. It is the honest name for most single-trial claims, and it is not a finding in the
 * claim's favour: absence of a refuter where nobody could have found one is not survival.
 *
 * The audit reads the corpus only. A search of the literature for refuters the corpus does not hold is recorded on the
 * claim (`Claim.challenge`, docs/REFUTATION.md) and moves an unchallenged claim to `searched`: someone looked, on a
 * date, with queries a reader can run again. A search is itself scoped evidence. It never shows that no refuter exists.
 *
 * `directRefuters` is the part the grade reads (`ArgumentGraph.doubts`, key `contradicted`): a direct refuter the claim
 * does not name is an open rebutting doubt, lowers the claim for inconsistency and keeps an option that argues from the
 * claim from being supported. The claim answers it by citing the result as a disputing line or by a defeater that rests
 * on it, and from then on the grade weighs it by the rules it already has.
 */

export const REFUTATION_TIERS = ["direct", "scoped", "indirect", "insufficient"] as const;
export type RefutationTier = (typeof REFUTATION_TIERS)[number];

/** One ratio read against no effect, oriented as its binding's intervention against its comparator. */
export type Reading = {
  result: string;
  measure: string;
  estimate: number;
  interval?: { lower: number; upper: number };
  /** The side of 1 the point lies on: -1 below (fewer events with the intervention), 1 above, 0 on it. */
  point: -1 | 0 | 1;
  /**
   * The side the result establishes: its two-sided interval excludes 1 or, when it prints no interval, its two-sided
   * superiority test is below 0.05. 0 when it establishes neither side.
   */
  establishes: -1 | 0 | 1;
};

/** Why a claim has no assertion a result could contradict. */
export const UNASSERTABLE = [
  /** Not an effect claim with an outcome and an intervention. */
  "not-comparative",
  /** A harm, function or care endpoint: one endpoint id covers many different events, so two results on it may not be about the same thing. */
  "endpoint-not-comparable",
  /** No supporting ratio on the claim's own comparison and endpoint. A median or a rate has no side of no effect. */
  "no-oriented-estimate",
  /** Its own supporting ratios establish opposite sides. */
  "mixed-sides",
  /**
   * None establishes a side, and at least one cannot show that there is none: no interval, and no two-sided
   * superiority test that settles it at 0.05. Unknown direction is not "no difference".
   */
  "direction-unknown",
] as const;
export type Unassertable = (typeof UNASSERTABLE)[number];

/** What a claim asserts, typed from its own evidence: the side of no effect, and whether its evidence establishes it. */
export type Assertion = {
  claim: string;
  endpoint: string;
  intervention: string[];
  comparator: string[];
  /** difference: a supporting ratio establishes a side. no-difference: every one shows it establishes neither. */
  asserts: "difference" | "no-difference";
  /** The side asserted; 0 for no-difference. */
  side: -1 | 0 | 1;
  /** The supporting ratios on the claim's own comparison and endpoint. */
  witnesses: Reading[];
  /** 0 randomized, 2 otherwise, plus 1 for a subgroup or a post hoc or exploratory analysis: the strongest witness. */
  strength: number;
};

/**
 * opposes: establishes the other side. Against a claim of no difference, establishes a side and lies wholly apart from
 * the claim's intervals. excludes: holds no effect and lies wholly apart from every interval the claim rests on.
 * compatible: overlaps the claim's interval without establishing the other side, so it settles nothing between them.
 * agrees: establishes the claim's side, or holds no effect beside a claim of no difference.
 */
export type RefuterRelation = "opposes" | "excludes" | "compatible" | "agrees";

export const GAP_KINDS = ["population", "endpoint", "comparison", "clock", "assay", "same-study", "design", "analysis"] as const;
export type RefutationGap = { kind: (typeof GAP_KINDS)[number]; detail: string };

export type Refuter = {
  result: string;
  pmid: string;
  /** Claims that cite the result as support: where a reader finds it argued. */
  citedBy: string[];
  relation: RefuterRelation;
  /** Undefined for a result that agrees. */
  tier?: RefutationTier;
  /** The logical gap between what the result measured and what the claim says, one entry per departure. Empty: none. */
  gaps: RefutationGap[];
  /** Other people than every witness of the claim. */
  independent: boolean;
  randomized: boolean;
  reading: Reading;
  /** How the claim already names this result: a disputing line, or a defeater resting on it or on a claim it supports. */
  answeredBy?: { line: true } | { defeater: string };
};

/**
 * contradicted  a direct refuter the claim does not name.
 * answered      every direct refuter is named by a disputing line or a defeater, so the grade already weighs it.
 * qualified     no direct refuter; the strongest result against the claim is scoped or indirect, with its gap stated.
 * corroborated  nothing against it beyond insufficient results, and independent people found the same.
 * unconfirmed   independent results exist on the comparison, and none establishes either side.
 * searched      the corpus holds no independent result on the comparison, and a dated search of the literature for one
 *               is recorded on the claim.
 * unchallenged  the corpus holds no independent result on the comparison and nobody recorded looking for one. Nothing
 *               could have refuted the claim here.
 */
export const CHALLENGE_STATUSES = ["contradicted", "answered", "qualified", "corroborated", "unconfirmed", "searched", "unchallenged"] as const;
export type ChallengeStatus = (typeof CHALLENGE_STATUSES)[number];

export type Challenge = {
  claim: string;
  assertion: Assertion;
  status: ChallengeStatus;
  /** Independent studies on the claim's comparison and endpoint family that the audit read, each study once. */
  examined: number;
  /** Independent results that establish the claim's side on its own endpoint. */
  corroborations: string[];
  /** Results against the claim, strongest tier first. Insufficient results are counted, not listed. */
  refuters: Refuter[];
  insufficient: number;
  strongest?: RefutationTier;
  /** The recorded search of the literature for refuters, when the claim carries one: its latest date and what it set aside. */
  searched?: { on: string; searches: number; setAside: number };
};

// ---------------------------------------------------------------------------------------------------------------------
// Reading a result
// ---------------------------------------------------------------------------------------------------------------------

type Clinical = Extract<PaperResult, { endpoint: string }>;
const clinical = (r: PaperResult | undefined): Clinical | undefined => (r && "endpoint" in r ? r as Clinical : undefined);
const side = (x: number): -1 | 0 | 1 => (x < 0 ? -1 : x > 0 ? 1 : 0);
const keys = (items: Claim["intervention"]) => items.map(interventionKey).sort();

/** A ratio of two named groups read against 1. `flip` reads it the other way round, for a result with the arms swapped. */
export function readingOf(g: ArgumentGraph, result: string, flip = false): Reading | undefined {
  const r = g.results.get(result)?.result;
  if (!r || r.kind !== "relative-effect" || r.perUnit !== undefined || !r.referenceGroup || r.referenceGroup === "not-stated") return undefined;
  const ci = r.confidenceInterval;
  let interval = ci && typeof ci.lower === "number" && typeof ci.upper === "number" ? { lower: ci.lower, upper: ci.upper } : undefined;
  let estimate = r.estimate;
  if (flip) {
    // A ratio of zero, or an interval reaching it, has no reciprocal.
    if (estimate <= 0) return undefined;
    estimate = 1 / estimate;
    interval = interval && interval.lower > 0 ? { lower: 1 / interval.upper, upper: 1 / interval.lower } : undefined;
  }
  const point = side(estimate - 1);
  const test = r.hypothesisTest;
  const tested = !interval && test?.pValue !== undefined && test.pValue < 0.05 && test.sidedness !== "one-sided"
    && (test.testType ?? "superiority") === "superiority" && (test.relation ?? "equal") !== "greater-than" && test.relation !== "greater-than-or-equal";
  const establishes = interval ? (interval.upper < 1 ? -1 : interval.lower > 1 ? 1 : 0) : tested ? point : 0;
  return { result, measure: r.measure, estimate, ...(interval ? { interval } : {}), point, establishes };
}

/**
 * Whether a supporting ratio can show which side of no effect it establishes, including neither: it prints an interval,
 * or a two-sided superiority test whose value and relation put it below 0.05 or not below it. A one-sided or
 * non-inferiority test, a missing p value and a bound on the wrong side of 0.05 ("p < 0.1") cannot.
 */
function settles(g: ArgumentGraph, reading: Reading): boolean {
  if (reading.interval) return true;
  const r = g.results.get(reading.result)?.result;
  const test = r?.kind === "relative-effect" ? r.hypothesisTest : undefined;
  if (test?.pValue === undefined || test.sidedness === "one-sided" || (test.testType ?? "superiority") !== "superiority") return false;
  return !(test.relation ?? "equal").startsWith(test.pValue < 0.05 ? "greater" : "less");
}

/**
 * Bound comparisons by endpoint family and arms, as written and with the arms swapped. It reads the binding records
 * alone, so it is built once for a corpus and every graph holding those binding objects reads it, whatever else differs
 * between them: an edited copy with one binding added (a probe grades thousands) keeps the shared index and adds its
 * own few entries, and a reduced copy reads the entries whose bindings it still holds. Whether a result has a readable
 * ratio, and whether a later cut replaced it, depends on the graph's results and is read when a claim asks.
 */
type ContrastEntry = { result: string; flip: boolean; binding: ResultBinding };
type ContrastBase = { bindings: ResultBinding[]; members: Set<ResultBinding>; byContrast: Map<string, ContrastEntry[]> };
type ContrastView = { size: number; base: ContrastBase; extra?: Map<string, ContrastEntry[]> };
const contrastBases: ContrastBase[] = [];
const contrastViews = new WeakMap<ArgumentGraph, ContrastView>();
const contrastKeysOfBinding = new WeakMap<ResultBinding, { key: string; flip: boolean }[]>();
/** More bindings of its own than this and a graph is another corpus, indexed for itself. */
const MAX_OWN_BINDINGS = 256;

const contrastKey = (family: string, intervention: string[], comparator: string[]) => JSON.stringify([family, intervention, comparator]);

/** Endpoint families whose endpoint ids name one event, so two results on one id measure the same thing. */
const COMPARABLE_FAMILIES = new Set(["death", "event", "response"]);
/** Harder families than the key's: a finding there constrains what a claim on the softer endpoint stands for. */
const HARDER: Record<string, string[]> = { response: ["event", "death"], event: ["death"], death: [] };

function contrastKeys(b: ResultBinding): { key: string; flip: boolean }[] {
  let out = contrastKeysOfBinding.get(b);
  if (out) return out;
  out = [];
  const family = endpointFamily(b.endpoint);
  // A binding with no comparison (a single group, a prognostic split within one arm) compares nothing a claim asserts.
  if (family && COMPARABLE_FAMILIES.has(family) && b.comparatorKind !== "none") {
    const { intervention, comparator } = armsOf(b);
    const [i, k] = [keys(intervention), keys(comparator)];
    if (i.length) {
      out.push({ key: contrastKey(family, i, k), flip: false });
      if (k.length) out.push({ key: contrastKey(family, k, i), flip: true });
    }
  }
  contrastKeysOfBinding.set(b, out);
  return out;
}

function addContrasts(into: Map<string, ContrastEntry[]>, binding: ResultBinding) {
  for (const { key, flip } of contrastKeys(binding)) {
    const xs = into.get(key);
    if (xs) xs.push({ result: binding.result, flip, binding }); else into.set(key, [{ result: binding.result, flip, binding }]);
  }
}

function contrastView(g: ArgumentGraph): ContrastView {
  const mine = contrastViews.get(g);
  if (mine && mine.size === g.bindings.size) return mine;
  let view: ContrastView | undefined;
  for (const base of contrastBases) {
    // An edited copy lists the corpus's bindings first and in order, so most are found by position.
    const own: ResultBinding[] = [];
    let i = 0;
    for (const b of g.bindings.values()) {
      if (b !== base.bindings[i++] && !base.members.has(b)) { own.push(b); if (own.length > MAX_OWN_BINDINGS) break; }
    }
    if (own.length > MAX_OWN_BINDINGS) continue;
    view = { size: g.bindings.size, base };
    if (own.length) { view.extra = new Map(); for (const b of own) addContrasts(view.extra, b); }
    break;
  }
  if (!view) {
    const bindings = [...g.bindings.values()];
    const base: ContrastBase = { bindings, members: new Set(bindings), byContrast: new Map() };
    for (const b of bindings) addContrasts(base.byContrast, b);
    contrastBases.push(base);
    if (contrastBases.length > 3) contrastBases.shift();
    view = { size: g.bindings.size, base };
  }
  contrastViews.set(g, view);
  return view;
}

/** The graph's bound comparisons on one key: the shared entries whose binding the graph still holds, then its own. */
function* contrasts(g: ArgumentGraph, key: string): Generator<ContrastEntry> {
  const view = contrastView(g);
  for (const e of view.base.byContrast.get(key) ?? []) if (g.bindings.get(e.result) === e.binding) yield e;
  if (view.extra) yield* view.extra.get(key) ?? [];
}

/** The inferences claims draw from each result, and the claims that cite it as support. Read from the claims, so per graph. */
type CitationIndex = { inferences: Map<string, Set<string>>; supportedClaims: Map<string, string[]> };
const citationIndexes = new WeakMap<ArgumentGraph, { claims: number; index: CitationIndex }>();

function citationIndex(g: ArgumentGraph): CitationIndex {
  const hit = citationIndexes.get(g);
  if (hit && hit.claims === g.claims.size) return hit.index;
  const index: CitationIndex = { inferences: new Map(), supportedClaims: new Map() };
  for (const c of g.claims.values()) for (const l of c.evidence) {
    if (!l.result) continue;
    (index.inferences.get(l.result) ?? index.inferences.set(l.result, new Set()).get(l.result)!).add(l.inference);
    if (l.direction === "supports") (index.supportedClaims.get(l.result) ?? index.supportedClaims.set(l.result, []).get(l.result)!).push(c.id);
  }
  citationIndexes.set(g, { claims: g.claims.size, index });
  return index;
}

const RANDOMIZED = new Set(["randomized-comparison", "randomized-subgroup"]);
const assignedArms = (r: PaperResult | undefined) => clinical(r)?.groupBasis === "assigned-treatment" && !isModelBased(r);

/** Randomized: its groups are the arms assigned, some claim reads it as a randomized comparison, and it is the trial and not a model of it. */
function randomizedResult(g: ArgumentGraph, result: string): boolean {
  return assignedArms(g.results.get(result)?.result) && [...(citationIndex(g).inferences.get(result) ?? [])].some(i => RANDOMIZED.has(i));
}

const weakAnalysis = (r: Clinical | undefined) => Boolean(r?.subgroup) || r?.analysis === "post-hoc" || r?.analysis === "exploratory";

/** One key per study: the trial its cohort names, else its root cohort, else its paper. */
function studyOf(g: ArgumentGraph, result: string): string {
  const cited = g.results.get(result);
  const cohort = clinical(cited?.result)?.cohort;
  if (cohort) {
    const chain = g.cohortChain(cohort);
    const trial = chain.map(c => g.cohorts.get(c)?.trial).find(Boolean);
    const root = g.rootCohorts(cohort)[0];
    // A corpus trial page can hold two trials, each its own root cohort.
    return trial && root ? `${trial}/${root}` : trial ?? root ?? cohort;
  }
  return `pmid:${cited?.pmid}`;
}

// ---------------------------------------------------------------------------------------------------------------------
// What a claim asserts
// ---------------------------------------------------------------------------------------------------------------------

type NoAssertion = { claim: string; unassertable: Unassertable };
const assertions = new WeakMap<ArgumentGraph, WeakMap<Claim, Assertion | NoAssertion>>();

/**
 * The assertion a result could contradict, read from the claim's own evidence: a claim does not write down which way
 * its effect runs, so its supporting ratios on its own comparison and endpoint say it. Later cuts replace earlier ones.
 */
export function assertionOf(g: ArgumentGraph, claim: Claim): Assertion | NoAssertion {
  let cache = assertions.get(g);
  if (!cache) assertions.set(g, (cache = new WeakMap()));
  let out = cache.get(claim);
  if (!out) cache.set(claim, (out = computeAssertion(g, claim)));
  return out;
}

/** The comparison a claim is written on, when it is one a result could contradict: read from the claim alone. */
function comparisonOf(claim: Claim): { endpoint: string; family: string; intervention: string[]; comparator: string[] } | Unassertable {
  if (claim.kind !== "effect" || !claim.outcome || !claim.intervention.length) return "not-comparative";
  const family = endpointFamily(claim.outcome.endpoint);
  if (!family || !COMPARABLE_FAMILIES.has(family)) return "endpoint-not-comparable";
  return { endpoint: claim.outcome.endpoint, family, intervention: keys(claim.intervention), comparator: keys(claim.comparator) };
}

function computeAssertion(g: ArgumentGraph, claim: Claim): Assertion | NoAssertion {
  const no = (unassertable: Unassertable) => ({ claim: claim.id, unassertable });
  const comparison = comparisonOf(claim);
  if (typeof comparison === "string") return no(comparison);
  const { endpoint, intervention: ci, comparator: cc } = comparison;
  const witnesses: Reading[] = [];
  let strength = Infinity;
  for (const line of claim.evidence) {
    if (!line.result || line.direction !== "supports" || g.supersededForEstimand(line.result)) continue;
    const b = g.bindings.get(line.result);
    if (!b || b.endpoint !== endpoint || b.comparatorKind === "none") continue;
    const { intervention, comparator } = armsOf(b);
    if (JSON.stringify(keys(intervention)) !== JSON.stringify(ci) || JSON.stringify(keys(comparator)) !== JSON.stringify(cc)) continue;
    const reading = readingOf(g, line.result);
    if (!reading || witnesses.some(w => w.result === reading.result)) continue;
    witnesses.push(reading);
    // The claim's own line says what it takes the result for; a subgroup or a look after the fact is a step weaker.
    const r = g.results.get(line.result)?.result;
    strength = Math.min(strength, (RANDOMIZED.has(line.inference) && assignedArms(r) ? 0 : 2) + (weakAnalysis(clinical(r)) ? 1 : 0));
  }
  if (!witnesses.length) return no("no-oriented-estimate");
  const established = new Set(witnesses.map(w => w.establishes).filter(s => s !== 0));
  if (established.size > 1) return no("mixed-sides");
  const [only] = [...established];
  if (only === undefined && !witnesses.every(w => settles(g, w))) return no("direction-unknown");
  return {
    claim: claim.id, endpoint, intervention: ci, comparator: cc,
    asserts: only === undefined ? "no-difference" : "difference", side: only ?? 0, witnesses, strength,
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The gap between a result and a claim
// ---------------------------------------------------------------------------------------------------------------------

const fmt = (v: readonly string[] | "any") => (v === "any" ? "any" : v.join(", "));

/**
 * The people a result counted against the people a claim speaks for, both ways. `situationGaps` reports a gap only on a
 * dimension the claim writes down, which is right for a supporting line and misses the case that matters here: a
 * refuter measured in a subgroup the claim never mentions (PD-L1 high only) has not contradicted the claim for
 * everyone. The reverse reading catches a dimension only the result restricts.
 */
function populationGaps(g: ArgumentGraph, claim: Situation, binding: ResultBinding): RefutationGap[] {
  const out: RefutationGap[] = [];
  for (const gap of situationGaps(claim, binding.population, g.cancerParents)) {
    out.push({ kind: "population", detail: `${gap.dimension} ${gap.kind}: claim ${fmt(gap.claim)}, result ${fmt(gap.result)}` });
  }
  const branches = situationBranches(binding.population);
  const written = new Set<string>(situationDimensions(claim));
  for (const d of situationDimensions(...branches)) {
    if (written.has(d) || !branches.every(b => b[d] !== undefined)) continue;
    // Read through the gap computation with the roles swapped, so that naming every value of an exhaustive dimension
    // is not a restriction.
    if (!branches.every(b => situationGaps(b, claim, g.cancerParents).some(x => x.dimension === d))) continue;
    const values = [...new Set(branches.flatMap(b => b[d] as readonly string[]))];
    out.push({ kind: "population", detail: `${d} narrower: the claim speaks for any, the result measured only ${values.join(", ")}` });
  }
  return out;
}

/** Every departure but the design's, which needs the graph's citations and is read last (`designGaps`). */
function measuredGaps(g: ArgumentGraph, claim: Claim, assertion: Assertion, result: string, independent: boolean): RefutationGap[] {
  const b = g.bindings.get(result)!;
  const r = clinical(g.results.get(result)?.result);
  const gaps = populationGaps(g, claim.situation, b);
  if (b.endpoint !== assertion.endpoint) gaps.push({ kind: "endpoint", detail: `claim ${assertion.endpoint}, result ${b.endpoint}` });
  const witnessBindings = assertion.witnesses.map(w => g.bindings.get(w.result)!);
  const regimen = claim.regimen ?? witnessBindings.find(w => w.regimen)?.regimen;
  if ((regimen ?? b.regimen) && regimen !== b.regimen) gaps.push({ kind: "comparison", detail: `regimen: claim ${regimen ?? "not recorded"}, result ${b.regimen ?? "not recorded"}` });
  // With no comparator drug named on either side, the kind of control is all that says what was compared.
  const controls = new Set(witnessBindings.map(w => w.comparatorKind).filter(Boolean));
  if (!assertion.comparator.length && b.comparatorKind && controls.size && !controls.has(b.comparatorKind)) {
    gaps.push({ kind: "comparison", detail: `control: claim ${[...controls].join(", ")}, result ${b.comparatorKind}` });
  }
  const origins = new Set([claim.outcome?.timeOrigin, ...assertion.witnesses.map(w => clinical(g.results.get(w.result)?.result)?.timeOrigin)].filter(Boolean));
  if (r?.timeOrigin && origins.size && !origins.has(r.timeOrigin)) gaps.push({ kind: "clock", detail: `claim from ${[...origins].join(", ")}, result from ${r.timeOrigin}` });
  const assay = claim.assay ?? witnessBindings.find(w => w.assay)?.assay;
  if (assay && b.assay && assay !== b.assay) gaps.push({ kind: "assay", detail: `claim read by ${assay}, result by ${b.assay}` });
  if (!independent) gaps.push({ kind: "same-study", detail: "shares people with the claim's own evidence: a difference within one study, not a second study" });
  if (weakAnalysis(r) && assertion.strength % 2 === 0) {
    gaps.push({ kind: "analysis", detail: `${r?.subgroup ? "a subgroup" : `a ${r?.analysis} analysis`}, against a claim that rests on a whole-population analysis` });
  }
  return gaps;
}

function designGaps(g: ArgumentGraph, assertion: Assertion, result: string): RefutationGap[] {
  return assertion.strength < 2 && !randomizedResult(g, result) ? [{ kind: "design", detail: "not a randomized comparison, against a claim that rests on one" }] : [];
}

const apart = (a: { lower: number; upper: number }, b: { lower: number; upper: number }) => a.upper < b.lower || b.upper < a.lower;

function relate(assertion: Assertion, reading: Reading): RefuterRelation {
  const intervals = assertion.witnesses.filter(w => w.interval && w.measure === reading.measure).map(w => w.interval!);
  const setApart = reading.interval !== undefined && intervals.length > 0 && intervals.every(i => apart(i, reading.interval!));
  if (assertion.asserts === "no-difference") {
    if (reading.establishes === 0) return "agrees";
    // An effect the claim's own interval holds was never ruled out by the claim: its estimate was imprecise, not opposed.
    return setApart ? "opposes" : "compatible";
  }
  if (reading.establishes === assertion.side) return "agrees";
  if (reading.establishes !== 0) return "opposes";
  // Holding no effect, it still contradicts when it lies wholly apart from every interval the claim rests on.
  return setApart ? "excludes" : "compatible";
}

/** How the claim already names a result: it cites it as disputing, or carries a defeater resting on it or on a claim it supports. */
function answer(g: ArgumentGraph, claim: Claim, result: string): Refuter["answeredBy"] {
  if (claim.evidence.some(l => l.direction === "disputes" && l.result === result)) return { line: true };
  const supports = (id: string) => g.claims.get(id)?.evidence.some(l => l.result === result && l.direction === "supports") ?? false;
  const named = g.defeatersOn(claim).find(d => ("result" in d.basis && d.basis.result === result) || ("claim" in d.basis && supports(d.basis.claim)));
  return named ? { defeater: named.id } : undefined;
}

// ---------------------------------------------------------------------------------------------------------------------
// The challenge
// ---------------------------------------------------------------------------------------------------------------------

type Candidate = { result: string; binding: ResultBinding; reading: Reading; relation: RefuterRelation; independent: boolean; harder: boolean };

// HR counts the terminating event, not the time free of it. A risk or odds ratio on a
// duration alone does not say whether the authors counted events or event-free people.
const FAILURE_TIMES = new Set([
  "overall-survival", "disease-specific-survival", "progression-free-survival", "radiographic-progression-free-survival",
  "disease-free-survival", "invasive-disease-free-survival", "distant-disease-free-survival", "event-free-survival",
  "recurrence-free-survival", "distant-recurrence-free-survival", "locoregional-recurrence-free", "metastasis-free-survival",
  "time-to-progression", "time-to-recurrence", "time-to-first-subsequent-therapy", "time-to-psa-progression",
  "invasive-breast-cancer-recurrence-free-interval", "breast-cancer-free-interval", "tme-free-survival", "duration-of-response",
]);

function benefitSide(endpoint: string, reading: Reading): number {
  const direction = canonicalEndpoint(endpoint)?.directionOfBenefit;
  if (!direction || direction === "neutral") return 0;
  if (reading.measure === "hazard-ratio") {
    return FAILURE_TIMES.has(endpoint) || direction === "lower-is-better" ? -reading.establishes : 0;
  }
  if (FAILURE_TIMES.has(endpoint) || !["risk-ratio", "odds-ratio", "rate-ratio"].includes(reading.measure)) return 0;
  return direction === "higher-is-better" ? reading.establishes : -reading.establishes;
}

function opposesBenefit(assertion: Assertion, endpoint: string, reading: Reading): boolean {
  // readingOf already inverted a swapped comparison. Identical arms have no unique orientation.
  if (assertion.asserts !== "difference" || JSON.stringify(assertion.intervention) === JSON.stringify(assertion.comparator)) return false;
  const other = benefitSide(endpoint, reading);
  return other !== 0 && assertion.witnesses.every(w => !w.establishes || benefitSide(assertion.endpoint, w) === -other);
}

/**
 * Every other result on the claim's comparison that speaks of people the claim speaks for: on its endpoint family, and
 * on each harder one, where only an established opposite finding counts.
 */
function* candidates(g: ArgumentGraph, claim: Claim, assertion: Assertion): Generator<Candidate> {
  const family = endpointFamily(assertion.endpoint)!;
  const own = new Set(claim.evidence.filter(l => l.result && l.direction === "supports").map(l => l.result!));
  for (const fam of [family, ...(HARDER[family] ?? [])]) {
    const harder = fam !== family;
    for (const { result, flip, binding } of contrasts(g, contrastKey(fam, assertion.intervention, assertion.comparator))) {
      if (own.has(result)) continue;
      // People the claim does not speak for at all contradict nothing: another cancer, or a disjoint value.
      if (situationGaps(claim.situation, binding.population, g.cancerParents).some(x => x.kind === "differs")) continue;
      const reading = readingOf(g, result, flip);
      if (!reading || g.supersededForEstimand(result)) continue;
      if (harder && !opposesBenefit(assertion, binding.endpoint, reading)) continue;
      const independent = !assertion.witnesses.some(w => g.sameProvenance(w.result, result));
      yield { result, binding, reading, relation: harder ? "opposes" : relate(assertion, reading), independent, harder };
    }
  }
}

/**
 * The direct refuters of a claim that the claim does not name: what `ArgumentGraph.doubts` raises as `contradicted`.
 * The cheap departures are read first and the citations of the graph only for a result that survives them, so grading
 * a claim that nothing contradicts costs one lookup.
 */
export function directRefuters(g: ArgumentGraph, claim: Claim): Refuter[] {
  // Every claim is graded, so the common case leaves first: when no other result in the graph is bound to the claim's
  // comparison, nothing can contradict it and its evidence need not be read.
  const comparison = comparisonOf(claim);
  if (typeof comparison === "string") return [];
  const cited = new Set(claim.evidence.flatMap(l => (l.result && l.direction === "supports" ? [l.result] : [])));
  let outside = false;
  for (const e of contrasts(g, contrastKey(comparison.family, comparison.intervention, comparison.comparator))) if (!cited.has(e.result)) { outside = true; break; }
  if (!outside) return [];
  const assertion = assertionOf(g, claim);
  if ("unassertable" in assertion) return [];
  const out: Refuter[] = [];
  for (const c of candidates(g, claim, assertion)) {
    if (c.harder || (c.relation !== "opposes" && c.relation !== "excludes")) continue;
    if (measuredGaps(g, claim, assertion, c.result, c.independent).length || designGaps(g, assertion, c.result).length) continue;
    if (answer(g, claim, c.result)) continue;
    out.push({
      result: c.result, pmid: g.results.get(c.result)!.pmid, citedBy: [...(citationIndex(g).supportedClaims.get(c.result) ?? [])].sort(),
      relation: c.relation, tier: "direct", gaps: [], independent: true, randomized: randomizedResult(g, c.result), reading: c.reading,
    });
  }
  return out.sort((a, b) => a.result.localeCompare(b.result));
}

const challenges = new WeakMap<ArgumentGraph, { defeaters: number; byClaim: WeakMap<Claim, Challenge | undefined> }>();
const TIER_ORDER: Record<RefutationTier, number> = { direct: 0, scoped: 1, indirect: 2, insufficient: 3 };

/** The challenge to one claim, or undefined when it asserts nothing a result could contradict (`assertionOf`). */
export function challengeOf(g: ArgumentGraph, claim: Claim | string): Challenge | undefined {
  const c = typeof claim === "string" ? g.claims.get(claim) : claim;
  if (!c) return undefined;
  let cache = challenges.get(g);
  // An answer is a defeater: a graph whose defeaters grew is read again, as `defeatersOn` re-indexes.
  if (!cache || cache.defeaters !== g.defeaters.length) challenges.set(g, (cache = { defeaters: g.defeaters.length, byClaim: new WeakMap() }));
  if (cache.byClaim.has(c)) return cache.byClaim.get(c);
  const out = computeChallenge(g, c);
  cache.byClaim.set(c, out);
  return out;
}

function computeChallenge(g: ArgumentGraph, claim: Claim): Challenge | undefined {
  const assertion = assertionOf(g, claim);
  if ("unassertable" in assertion) return undefined;
  const cited = citationIndex(g);
  const refuters: Refuter[] = [];
  const corroborations: string[] = [];
  const studies = new Set<string>();
  let insufficient = 0;
  for (const c of candidates(g, claim, assertion)) {
    if (c.independent) studies.add(studyOf(g, c.result));
    if (c.relation === "agrees") {
      if (c.independent && c.binding.endpoint === assertion.endpoint && c.reading.establishes !== 0) corroborations.push(c.result);
      continue;
    }
    if (c.relation === "compatible") { insufficient++; continue; }
    const gaps = [...measuredGaps(g, claim, assertion, c.result, c.independent), ...designGaps(g, assertion, c.result)];
    const answeredBy = answer(g, claim, c.result);
    refuters.push({
      result: c.result, pmid: g.results.get(c.result)!.pmid, citedBy: [...(cited.supportedClaims.get(c.result) ?? [])].sort(), relation: c.relation,
      tier: c.harder ? "indirect" : gaps.length ? "scoped" : "direct", gaps, independent: c.independent,
      randomized: randomizedResult(g, c.result), reading: c.reading, ...(answeredBy ? { answeredBy } : {}),
    });
  }
  refuters.sort((a, b) => TIER_ORDER[a.tier!] - TIER_ORDER[b.tier!] || a.gaps.length - b.gaps.length || a.result.localeCompare(b.result));
  const direct = refuters.filter(r => r.tier === "direct");
  const searches = claim.challenge?.searches ?? [];
  const status: ChallengeStatus = direct.some(r => !r.answeredBy) ? "contradicted"
    : direct.length ? "answered"
      : refuters.length ? "qualified"
        : corroborations.length ? "corroborated"
          : studies.size ? "unconfirmed"
            : searches.length ? "searched" : "unchallenged";
  return {
    claim: claim.id, assertion, status, examined: studies.size, corroborations: corroborations.sort(), refuters, insufficient,
    ...(refuters.length ? { strongest: refuters[0].tier } : insufficient ? { strongest: "insufficient" as const } : {}),
    ...(searches.length ? { searched: { on: searches.map(s => s.on).sort().at(-1)!, searches: searches.length, setAside: claim.challenge?.setAside?.length ?? 0 } } : {}),
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The ledger
// ---------------------------------------------------------------------------------------------------------------------

export type RefutationLedger = {
  /** Effect claims in the graph, and how many assert something a result could contradict. */
  effectClaims: number;
  assertable: number;
  unassertable: Record<Unassertable, number>;
  status: Record<ChallengeStatus, number>;
  /** The same count over the claims a decision option argues from. */
  argued: { claims: number; assertable: number; status: Record<ChallengeStatus, number> };
  /** Refuters by tier, and the direct ones no claim has answered. */
  refuters: Record<Exclude<RefutationTier, "insufficient">, number>;
  unansweredDirect: number;
  /** Every challenge with a refuter, a contradicted claim first; then by claim id. */
  targets: Challenge[];
  /**
   * Claims a decision option argues for that nothing in the corpus could have refuted and nobody searched for a
   * refuter of, most relied on first: the options that argue from each, then its certainty. The work list for a search
   * of the literature (docs/REFUTATION.md).
   */
  queue: { claim: string; tier: string; options: number; endpoint: string }[];
};

const zero = <K extends string>(ks: readonly K[]) => Object.fromEntries(ks.map(k => [k, 0])) as Record<K, number>;
const TIER_RANK = ["high", "moderate", "low", "very-low", "untested"];

/** The audit over the whole graph. `models` marks the claims a decision option argues from. */
export function auditRefutations(g: ArgumentGraph, models: readonly DecisionModel[] = []): RefutationLedger {
  const arguedFor = new Map<string, number>();
  const argued = new Set<string>();
  for (const m of models) for (const o of m.options) {
    for (const a of o.argumentsFor) { argued.add(a.claim); arguedFor.set(a.claim, (arguedFor.get(a.claim) ?? 0) + 1); }
    for (const a of o.argumentsAgainst) argued.add(a.claim);
  }
  const ledger: RefutationLedger = {
    effectClaims: 0, assertable: 0, unassertable: zero(UNASSERTABLE), status: zero(CHALLENGE_STATUSES),
    argued: { claims: 0, assertable: 0, status: zero(CHALLENGE_STATUSES) },
    refuters: { direct: 0, scoped: 0, indirect: 0 }, unansweredDirect: 0, targets: [], queue: [],
  };
  for (const claim of g.claims.values()) {
    if (claim.kind !== "effect") continue;
    ledger.effectClaims++;
    const isArgued = argued.has(claim.id);
    if (isArgued) ledger.argued.claims++;
    const challenge = challengeOf(g, claim);
    if (!challenge) { ledger.unassertable[(assertionOf(g, claim) as NoAssertion).unassertable]++; continue; }
    ledger.assertable++;
    ledger.status[challenge.status]++;
    if (isArgued) { ledger.argued.assertable++; ledger.argued.status[challenge.status]++; }
    for (const r of challenge.refuters) {
      ledger.refuters[r.tier as Exclude<RefutationTier, "insufficient">]++;
      if (r.tier === "direct" && !r.answeredBy) ledger.unansweredDirect++;
    }
    if (challenge.refuters.length) ledger.targets.push(challenge);
    const options = arguedFor.get(claim.id);
    if (options && challenge.status === "unchallenged") ledger.queue.push({ claim: claim.id, tier: g.gradeClaim(claim.id).tier, options, endpoint: challenge.assertion.endpoint });
  }
  ledger.targets.sort((a, b) => CHALLENGE_STATUSES.indexOf(a.status) - CHALLENGE_STATUSES.indexOf(b.status) || a.claim.localeCompare(b.claim));
  ledger.queue.sort((a, b) => b.options - a.options || TIER_RANK.indexOf(a.tier) - TIER_RANK.indexOf(b.tier) || a.claim.localeCompare(b.claim));
  return ledger;
}
