import { isReasoningEligibleResult, type PaperResult } from "@/lib/paper-result";
import { assessorOf, endpointFamily, interactionSignificant, isModelBased, landmarkOf, resultEstimateNumbers, type ArgumentGraph, type Assumption, type AssumptionRef, type AssumptionStatus, type Claim, type Defeater, type Doubt, type EvidenceLine, type ModelInput } from "./argument";
import { armsOf, compositionParts, standingForSafetyCategory, type SafetyPricedInBenefit, type SafetyProfile, type SafetyProfileCategory, type SafetyProfileSource } from "./argument-schema";
import { evaluateRule, type Criterion, type Rule, type Trust } from "./criterion";
import { evaluateDecision, optionSituations, type DecisionModel, type DecisionOption, type EvaluationContext, type MissingDimension, type OptionEvaluation, type RuledOutReason } from "./decision";
export type { RuledOutReason } from "./decision";
import { interventionDrugs, interventionKey, payloadClassOf, type InterventionItem } from "./intervention";
import { assayResolvedPatient, planSafetyIssues, type SafetyContext } from "./patient-safety";
import { cancerRelation, dimensionRelation, normalizeSituation, situationDimensions, within, type Dimension, type DimensionGap, type Situation } from "./situation";
import { situationToPatient, type SetAsideDoubt, type TrialCaveat } from "./trial-eligibility";
export type { SetAsideDoubt, TrialCaveat } from "./trial-eligibility";
import { classifyNote, type NoteClassification, type NoteType } from "./note-classifier";
export { classifyNote, NOTE_TYPES, type NoteClassification, type NoteType } from "./note-classifier";
import {
  computeOptionBenefitVerdict,
  type BenefitVerdictValue,
  type OptionOutcomeGrades,
  type OutcomeBucket,
  type OutcomeLine,
  type OutcomeStatus,
  type SurvivalGuardResult,
} from "./outcome-verdict";
export {
  computeOptionBenefitVerdict,
  computeOptionOutcomeGrades,
  detectWorseSurvival,
  formatOutcomeLabel,
  OUTCOME_BUCKETS,
  OUTCOME_BUCKET_LABELS,
  outcomeBucketOf,
  type BenefitVerdictValue,
  type OptionOutcomeGrades,
  type OutcomeBucket,
  type OutcomeLine,
  type OutcomeStatus,
  type SurvivalGuardResult,
  type UnifiedOptionVerdict,
} from "./outcome-verdict";

/**
 * THE SEMI-FORMAL REASONER.
 *
 * Reads over an argument graph the way a methodologist would, and writes down every step. Nothing here puts a number
 * on belief: a claim's certainty is a tier reached by stated downgrades from a stated starting point (GRADE), an option
 * is compared by the certainty of its arguments and the doubts left standing against it (eliminative argumentation),
 * and the value of resolving a doubt is the count of options, claims and model inputs it would move.
 *
 *   gradeClaim                GRADE-style certainty tier for one claim, with an itemized ledger of every downgrade.
 *   compareOptions            a decision model's options side by side for evidence comparison (eligibility, certainty,
 *                             doubts, and head-to-head pairs). Does NOT run the full patient-safety gate layer
 *                             (`SAFETY_GATES`, `labelSpecificSafetyAlerts`); patient-specific callers MUST use
 *                             `compareOptionsForBoard` / `tumorBoard` (tumor-board.ts).
 *   validatePlan              a chosen sequence of options checked against eligibility, prerequisites, exclusions and
 *                             what the graph says about combining them.
 *   covariateOverlaps         estimates that cannot be combined because one model already adjusts for the other's factor.
 *   whatIfResolved            open defeaters and ongoing trials ranked by what resolving each would move.
 *   auditTrialFreshness       corpus trial records that print a superseded cut or do not list the latest cut's paper.
 *   auditSupersession         every `supersedes` edge: cycles, branches, edges across cohorts, unnoted earlier cuts.
 *   auditCrossTrialFreshness  claims spanning trials that cite one trial's earlier cut and not its latest.
 *   citeClosure               uncited null strata of a trial a positive effect claim cites.
 *
 * The functions take the graph as their first argument; `ArgumentGraph` exposes each as a method.
 */

// ---------------------------------------------------------------------------------------------------------------------
// GRADE
// ---------------------------------------------------------------------------------------------------------------------

export const GRADE_TIERS = ["high", "moderate", "low", "very-low"] as const;
export type GradeTier = (typeof GRADE_TIERS)[number] | "untested";

export type GradeDomain = "design" | "risk-of-bias" | "inconsistency" | "indirectness" | "imprecision" | "premise" | "note";

/** One step of the ledger. `steps` is how many tiers it lowered the claim (0 for a note that changed nothing). */
export type GradeEntry = {
  domain: GradeDomain;
  steps: number;
  reason: string;
  /** Result ids, defeater ids or premise claim ids the entry rests on. */
  basis: string[];
  /**
   * What caused the entry, by key, so a reader can find it: the doubt keys of `ArgumentGraph.doubts` (including the
   * computed gap doubts behind indirectness), stated defeater ids, `<claim>/<result>/disputes` for a disputing line,
   * `<claim>/<result>/single-arm` for a design ceiling, premise claim ids, `<claim>/assumption` for a legacy
   * assumption sentence, or `<claim>/assumption/<id>` for a typed assumption.
   * Every entry that lowers the claim names at least one.
   */
  keys: string[];
  /** open: unanswered; residual: accepted and stated by the author. A stated limitation still lowers certainty. */
  status?: "open" | "residual";
};

export type ClaimGrade = {
  claim: string;
  tier: GradeTier;
  /** Where grading started: randomized evidence and prognostic cohorts start high, other observational evidence low. */
  start: GradeTier;
  basis: "randomized" | "observational" | "prognostic-cohort" | "premises" | "quote" | "search" | "assumption";
  /** The supporting lines of the chosen body of evidence: the lines the domains were judged on. */
  primaryLines: string[];
  independentCohorts: number;
  ledger: GradeEntry[];
};

const RANDOMIZED = new Set<EvidenceLine["inference"]>(["randomized-comparison", "randomized-subgroup"]);
const PROGNOSTIC_KINDS = new Set<Claim["kind"]>(["prognosis", "rate"]);
const COHORT_INFERENCES = new Set<EvidenceLine["inference"]>(["prognostic-association", "rate-description", "single-arm", "observational-comparison"]);
const tierIndex = (t: GradeTier): number => (t === "untested" ? GRADE_TIERS.length : GRADE_TIERS.indexOf(t));
const tierAt = (i: number): GradeTier => GRADE_TIERS[Math.min(GRADE_TIERS.length - 1, Math.max(0, i))];

/** A result can describe just one group even when it comes from a randomized trial. */
function singleArm(g: ArgumentGraph, line: EvidenceLine): boolean {
  const result = line.result && g.results.get(line.result)?.result;
  return line.inference === "single-arm" || !!result && "groupBasis" in result && result.groupBasis === "single-group";
}

/**
 * Where GRADE starts a line. Randomized comparisons start high. For a prognosis or a rate, a cohort that measured it is
 * the right design and starts high too (GRADE for prognosis, Iorio 2015); for an effect, the same cohort starts low.
 * A cross-trial comparison or a surrogate starts low for any claim. A crossover-adjusted estimate of a randomized trial
 * (IPCW, RPSFT, two-stage) starts low too: it rests on a model of who crossed over, not on randomization, so it is its
 * own body of evidence and never joins the randomized one to answer its doubts.
 */
function lineStart(g: ArgumentGraph, claim: Claim, line: EvidenceLine): number {
  if (line.result && isModelBased(g.results.get(line.result)?.result)) return 2;
  if (RANDOMIZED.has(line.inference)) return singleArm(g, line) ? 2 : 0;
  if (PROGNOSTIC_KINDS.has(claim.kind) && COHORT_INFERENCES.has(line.inference)) return 0;
  return 2;
}

const doubtSuffix = (d: Doubt) => d.key.split("/").slice(2).join("/");
const RISK_OF_BIAS = new Set(["subgroup", "post-randomization", "analysis", "model-based"]);
const IMPRECISION = new Set(["imprecise", "immature"]);
const DEFEATER_DOMAIN: Record<Defeater["kind"], GradeDomain> = { undermining: "risk-of-bias", rebutting: "inconsistency", undercutting: "indirectness" };

const gradeCache = new WeakMap<ArgumentGraph, Map<string, ClaimGrade>>();
const defeaterMapCache = new WeakMap<ArgumentGraph, ReadonlyMap<string, Defeater>>();
function defeatersById(g: ArgumentGraph): ReadonlyMap<string, Defeater> {
  let map = defeaterMapCache.get(g);
  if (!map) {
    map = new Map(g.defeaters.map(d => [d.id, d]));
    defeaterMapCache.set(g, map);
  }
  return map;
}

const SUBGROUP_RATIO_MEASURES = new Set(["hazard-ratio", "odds-ratio", "risk-ratio", "relative-risk", "rate-ratio"]);

/**
 * Release 1 Change 2 (Subgroup rule, Neon's stricter rule from DISCOUNTING.md Section 4):
 * A disputing `randomized-subgroup` line from the same trial as a supporting `randomized-comparison`
 * line is an *agreeing* subgroup (not inconsistency) when ALL three hold:
 *   1. It points the same way as the whole-trial estimate (`(sub < 1) === (whole < 1)`).
 *   2. Its confidence interval includes the whole-trial estimate (`sub.lower <= whole.estimate <= sub.upper`).
 *   3. No credible interaction test shows a significant difference (`interactionSignificant`).
 */
function isAgreeingSameTrialSubgroup(
  g: ArgumentGraph,
  line: EvidenceLine,
  primary: readonly EvidenceLine[],
): boolean {
  if (line.inference !== "randomized-subgroup" || !line.result) return false;
  const sub = g.results.get(line.result)?.result as
    | {
        kind?: string;
        measure?: string;
        estimate?: number;
        endpoint?: string;
        confidenceInterval?: { lower?: number; upper?: number };
      }
    | undefined;
  if (
    !sub ||
    sub.kind !== "relative-effect" ||
    !sub.measure ||
    !SUBGROUP_RATIO_MEASURES.has(sub.measure) ||
    typeof sub.estimate !== "number" ||
    !sub.confidenceInterval ||
    typeof sub.confidenceInterval.lower !== "number" ||
    typeof sub.confidenceInterval.upper !== "number"
  ) {
    return false;
  }
  // If a credible interaction test shows a difference, it is real disagreement. The subgroup's own p-value compares its
  // arms, not the subgroup with the rest of the trial, so it is not read here.
  if (
    g.interactionTestsFor(line.result).some(tid => {
      const tr = g.results.get(tid)?.result;
      return tr !== undefined && interactionSignificant(tr);
    })
  ) {
    return false;
  }

  const sharesTrial = (a: string, b: string): boolean => {
    if (g.shareCohort(a, b)) return true;
    const ra = g.results.get(a), rb = g.results.get(b);
    if (!ra || !rb) return false;
    if (ra.pmid === rb.pmid) return true;
    const ca = (ra.result as { cohort?: string }).cohort;
    const cb = (rb.result as { cohort?: string }).cohort;
    if (!ca || !cb) return false;
    const trialsOf = (c: string) =>
      new Set(g.cohortChain(c).map(id => g.cohorts.get(id)?.trial).filter((t): t is string => Boolean(t)));
    const ta = trialsOf(ca), tb = trialsOf(cb);
    return [...ta].some(t => tb.has(t));
  };

  const sameTrialWhole = primary
    .filter(w => w.direction === "supports" && RANDOMIZED.has(w.inference) && w.result && w.result !== line.result)
    .filter(w => sharesTrial(w.result!, line.result!))
    .map(w => ({ id: w.result!, r: g.results.get(w.result!)?.result as typeof sub }))
    .filter(
      x =>
        x.r &&
        x.r.kind === "relative-effect" &&
        x.r.measure === sub.measure &&
        typeof x.r.estimate === "number" &&
        x.r.confidenceInterval !== undefined,
    );
  if (!sameTrialWhole.length) return false;
  const sameEndpoint = sameTrialWhole.filter(x => x.r!.endpoint === sub.endpoint);
  const candidates = sameEndpoint.length ? sameEndpoint : sameTrialWhole;

  return candidates.some(x => {
    const wholeEst = x.r!.estimate!;
    const sameDirection = (sub.estimate! < 1) === (wholeEst < 1);
    const ciIncludesWhole =
      sub.confidenceInterval!.lower! <= wholeEst && sub.confidenceInterval!.upper! >= wholeEst;
    return sameDirection && ciIncludesWhole;
  });
}

/**
 * Whether `later` is a newer data cut of everything `earlier`'s report says about one endpoint in one population. The
 * `supersedes` link joins single estimates, so an interim report's hazard ratio is linked to the final one while its
 * median or landmark rate may not be. Both were read at the same cut: once the final report's tested ratio replaces the
 * interim ratio, the interim's other figures are no longer the claim's best reading. It needs a ratio with an interval
 * (a later median alone tests nothing), the same cohort and endpoint, and a recorded link between the two reports.
 * It answers immaturity only, never an interval that crosses no effect, and never moves a disputing line.
 */
function replacesReport(g: ArgumentGraph, later: string, earlier: string): boolean {
  type Cut = { kind?: string; cohort?: string; confidenceInterval?: unknown };
  const cut = (id: string) => g.results.get(id)?.result as Cut | undefined;
  const a = cut(earlier), b = cut(later), endpoint = g.endpointOf(earlier);
  const report = g.results.get(earlier)?.pmid;
  if (!a?.cohort || a.cohort !== b?.cohort || !endpoint || endpoint !== g.endpointOf(later)) return false;
  if (!report || b.kind !== "relative-effect" || !b.confidenceInterval) return false;
  const seen = new Set<string>([later]);
  for (let id = g.supersedes(later); id && !seen.has(id); id = g.supersedes(id)) {
    if (g.results.get(id)?.pmid === report) return true;
    seen.add(id);
  }
  return false;
}

/** A route to a tier before the premise floor: a body of evidence at one design level, or the claim's premises. */
type Candidate = { index: number; start: number; basis: ClaimGrade["basis"]; primary: string[]; ledger: GradeEntry[] };

/** A ceiling, not a second penalty for a no-control objection already in the ledger. */
function capSingleArm(candidate: Candidate, claim: Claim, lines: EvidenceLine[]): Candidate {
  const steps = tierIndex("low") - candidate.index;
  if (steps <= 0) return candidate;
  const basis = [...new Set(lines.map(l => l.result!))];
  candidate.ledger.push({
    domain: "design", steps, basis, keys: basis.map(id => `${claim.id}/${id}/single-arm`),
    reason: "single-arm evidence describes outcomes without a comparison group: capped at low", status: "residual",
  });
  candidate.index += steps;
  return candidate;
}

/**
 * A deterministic GRADE-style certainty tier for one claim, with the ledger that reached it.
 *
 * The supporting result lines are grouped by design: randomized lines (and, for a prognosis or a rate, the cohorts that
 * measured it) start high, other lines low. Single-arm observations form a separate body capped at low, even for
 * rates and prognoses. Each group is graded on its own as a body of evidence, and the claim takes
 * the most certain, as GRADE does when randomized and observational evidence both exist; a claim that rests on
 * premises (a translation, an assumption, or a claim with no lines of its own) may also take its weakest premise,
 * lowered for the assumption that carries it across. Choosing the best route is what makes the tier monotone: a new
 * supporting line can add a route but never removes one, so it never lowers the claim.
 *
 * Within a body, a domain lowers the claim one tier when every line carries a concern in it (a single clean line
 * answers the doubt, as in eliminative argumentation); indirectness lowers it two when every line measured other
 * people or other treatments. Lines are taken once each, so citing a result twice changes nothing. A stated defeater
 * that is open or accepted lowers its domain; a resolved one does not; no domain counts twice. Whatever the route, a
 * claim is never more certain than its weakest graded premise. A claim that something does not exist, or that rests on
 * no graded result (a quoted guideline, a search, an assumption alone), is `untested`: its standing is the search's,
 * the quote's or the modeller's, not a certainty of evidence. Every entry that lowers a claim names its cause in `keys`.
 */
export function gradeClaim(g: ArgumentGraph, claimId: string): ClaimGrade {
  let cache = gradeCache.get(g);
  if (!cache) gradeCache.set(g, (cache = new Map()));
  const hit = cache.get(claimId);
  if (hit) return hit;
  const claim = g.claims.get(claimId);
  if (!claim) throw new Error(`No claim ${claimId}`);
  const grade = computeGrade(g, claim);
  cache.set(claimId, grade);
  return grade;
}

function untested(claim: Claim, independentCohorts: number): ClaimGrade {
  const basis: ClaimGrade["basis"] = claim.kind === "absence" || claim.searches.length ? "search"
    : claim.evidence.some(l => l.quote) ? "quote" : claim.assumption || claim.assumptions?.length ? "assumption" : "premises";
  const why = basis === "search" ? `nothing measured: ${claim.searches.map(s => `${s.registry} found ${s.found}`).join("; ") || "a claim that something does not exist"}`
    : basis === "quote" ? "rests on quoted guideline or label text; certainty of evidence is not graded"
      : basis === "assumption" ? `held as a modelling assumption: ${claim.assumption ?? claim.assumptions!.map(a => `${a.id} (${a.kind})`).join(", ")}` : "rests on ungraded premises";
  return { claim: claim.id, tier: "untested", start: "untested", basis, primaryLines: [], independentCohorts, ledger: [{ domain: "note", steps: 0, reason: why, basis: [], keys: [] }] };
}

function computeGrade(g: ArgumentGraph, claim: Claim): ClaimGrade {
  const independentCohorts = g.independentCohorts(claim);
  // A claim that something does not exist measured nothing: never an efficacy tier, whatever it rests on.
  if (claim.kind === "absence") return untested(claim, independentCohorts);
  const resultLines = claim.evidence.filter(
    l => l.result && g.results.has(l.result) && isReasoningEligibleResult(g.results.get(l.result)?.result),
  );
  const supporting = resultLines.filter(l => l.direction === "supports");
  const premiseGrades = claim.premises.filter(p => g.claims.has(p)).map(p => gradeClaim(g, p));
  const gradedPremises = premiseGrades.filter(p => p.tier !== "untested");

  const candidates: Candidate[] = [];
  const starts = [...new Set(supporting.map(l => lineStart(g, claim, l)))].sort((a, b) => a - b);
  const doubts = starts.length ? g.doubts(claim) : [];
  // A clean single-arm line cannot answer a comparative study's doubts or lift its grade.
  const singles = new Set(supporting.filter(l => singleArm(g, l)));
  for (const s of starts) {
    const lines = supporting.filter(l => lineStart(g, claim, l) === s);
    const comparisons = lines.filter(l => !singles.has(l));
    const uncontrolled = lines.filter(l => singles.has(l));
    if (comparisons.length) candidates.push(gradeBody(g, claim, comparisons, resultLines, s, independentCohorts, doubts));
    if (uncontrolled.length) candidates.push(capSingleArm(gradeBody(g, claim, uncontrolled, resultLines, s, independentCohorts, doubts), claim, uncontrolled));
  }
  if (gradedPremises.length && (supporting.length === 0 || claim.kind === "translation" || claim.assumption !== undefined || claim.assumptions !== undefined)) {
    const route = premiseRoute(g, claim, gradedPremises);
    candidates.push(singles.size && singles.size === supporting.length ? capSingleArm(route, claim, supporting) : route);
  }
  if (!candidates.length) return untested(claim, independentCohorts);

  const best = candidates.reduce((a, b) => (b.index < a.index ? b : a));
  const ledger = [...best.ledger];
  for (const c of candidates) {
    if (c === best) continue;
    ledger.push({ domain: "note", steps: 0, keys: [], basis: c.primary, reason: `${c.basis === "premises" ? "the route through premises" : `the ${c.basis} lines`} reach ${tierAt(c.index)}; the claim takes the most certain route` });
  }
  let index = best.index;
  if (gradedPremises.length) {
    const weakestIndex = Math.max(...gradedPremises.map(p => tierIndex(p.tier)));
    if (weakestIndex > index) {
      const weakest = gradedPremises.filter(p => tierIndex(p.tier) === weakestIndex).map(p => p.claim);
      ledger.push({ domain: "premise", steps: weakestIndex - index, basis: weakest, keys: weakest, reason: `no more certain than its weakest premise (${weakest.join(", ")}: ${tierAt(weakestIndex)})` });
      index = weakestIndex;
    }
  }
  return { claim: claim.id, tier: tierAt(index), start: tierAt(best.start), basis: best.basis, primaryLines: best.primary, independentCohorts: independentCohorts, ledger };
}

/** One body of evidence: the supporting lines of one design level, each result once. */
function gradeBody(g: ArgumentGraph, claim: Claim, lines: EvidenceLine[], resultLines: EvidenceLine[], start: number, independentCohorts: number, doubts: Doubt[]): Candidate {
  const seen = new Set<string>();
  const primary = lines.filter(l => !seen.has(l.result!) && seen.add(l.result!));
  const primaryIds = primary.map(l => l.result!);
  const basis: ClaimGrade["basis"] = primary.some(l => RANDOMIZED.has(l.inference) && lineStart(g, claim, l) === 0) ? "randomized" : start === 0 ? "prognostic-cohort" : "observational";
  const ledger: GradeEntry[] = [{
    domain: "design", steps: 0, basis: primaryIds, keys: [],
    reason: basis === "randomized" ? "randomized evidence starts high"
      : basis === "prognostic-cohort" ? `cohorts measuring a ${claim.kind} start high` : "observational evidence for an effect starts low",
  }];
  const doubtsOn = (rid: string) => doubts.filter(d => d.on.result === rid);
  const taken = new Set<GradeDomain>();

  // Each domain lowers the claim unless a clean line answers the concern, and a clean line answers it only when it is
  // evidence the concern does not apply. It must measure the claim's kind of outcome (a grade 3 harm does not answer an
  // imprecise efficacy ratio), and a concern on a line of another outcome is not the claim's when lines of its own
  // outcome exist. It must count other people than the concerned line (a 3-year rate from the same patients as an
  // imprecise hazard ratio is only unmeasured for imprecision, not precise), unless it is a later cut of the same
  // estimate (more events answer an interim's imprecision) or, for the analysis's limitations, a clean analysis of the
  // claim's own people (a prespecified whole-trial line answers a post-hoc look at the same trial). A crossover-adjusted
  // model answers nothing (`model-based`).
  const gapsPer = primary.map(l => g.lineGaps(claim, l));
  const onContrast = primary.filter((_, i) => !gapsPer[i].some(gap =>
    gap.key === "intervention" || gap.key === "comparator" || gap.key === "regimen"));
  // An endpoint match in another treatment comparison cannot displace evidence on the claim's own comparison.
  const comparable = onContrast.length ? onContrast : primary;
  const family = endpointFamily(claim.outcome?.endpoint);
  const onFamily = family === undefined ? comparable : comparable.filter(l => endpointFamily(g.endpointOf(l.result!)) === family);
  const judged = onFamily.length ? onFamily : comparable;
  const familyBound = onFamily.length > 0 && family !== undefined;
  const laterCut = (later: string, earlier: string) => {
    const seenCut = new Set<string>([earlier]);
    for (let n = g.supersededBy(earlier); n && !seenCut.has(n); n = g.supersededBy(n)) { if (n === later) return true; seenCut.add(n); }
    return false;
  };
  // A copy of a result (same people, kind, endpoint and figures, under another id) is the same estimate as the original.
  const estimateKey = (rid: string) => { const r = g.results.get(rid)?.result as { cohort?: string; kind?: string } | undefined; return r ? `${r.cohort}|${r.kind}|${g.endpointOf(rid)}|${resultEstimateNumbers(r as PaperResult).join(",")}` : rid; };
  const direct = (l: EvidenceLine) => !g.lineGaps(claim, l).some(gp => gp.population && !gp.advisory);
  const onlyImmature = (l: EvidenceLine) => doubtsOn(l.result!).filter(d => IMPRECISION.has(doubtSuffix(d))).every(d => doubtSuffix(d) === "immature");
  // The reason names the lines and the doubts; the domain beside it (risk of bias, imprecision) names the concern.
  const judge = (domain: GradeDomain, pick: (d: Doubt) => boolean) => {
    const concerned = judged.filter(l => doubtsOn(l.result!).some(pick));
    if (!concerned.length) return;
    const clean = judged.filter(l => !concerned.includes(l));
    const answers = (y: EvidenceLine) => !isModelBased(g.results.get(y.result!)?.result)
      && (!familyBound || endpointFamily(g.endpointOf(y.result!)) === family)
      && ((domain === "risk-of-bias" && direct(y)) || concerned.every(x => !g.shareCohort(x.result!, y.result!)
        || (domain === "imprecision" && onlyImmature(x) && replacesReport(g, y.result!, x.result!))
        || concerned.some(z => estimateKey(z.result!) === estimateKey(x.result!) && laterCut(y.result!, z.result!))));
    if (clean.some(answers)) return;
    const all = concerned.flatMap(l => doubtsOn(l.result!).filter(pick));
    ledger.push({
      domain, steps: 1, basis: [...new Set(all.map(d => d.on.result!))], keys: [...new Set(all.map(d => d.key))],
      reason: `${clean.length ? `${concerned.length} of ${judged.length} primary lines, with no independent clean line` : "every primary line"}: ${[...new Set(all.map(d => d.statement))].sort().slice(0, 3).join("; ")}`,
      status: all.some(d => d.status === "open") ? "open" : "residual",
    });
    taken.add(domain);
  };
  judge("risk-of-bias", d => RISK_OF_BIAS.has(doubtSuffix(d)));
  // An interval that crosses 1 but stays inside its non-inferiority margin is reported (advisory) and not imprecise.
  judge("imprecision", d => IMPRECISION.has(doubtSuffix(d)) && !(doubtSuffix(d) === "imprecise" && d.advisory));

  // Indirectness: two steps when every primary line measured other people or other treatments.
  if (gapsPer.every(x => x.length > 0)) {
    const serious = gapsPer.every(x => x.some(gp => gp.population?.kind === "differs" || gp.key === "intervention" || gp.key === "comparator" || gp.key === "regimen"));
    const keys = [...new Set(gapsPer.flat().map(gp => gp.key))].sort();
    const noted = primary.every((l, i) => gapsPer[i].every(gp => l.applicability[gp.key] !== undefined));
    ledger.push({
      domain: "indirectness", steps: serious ? 2 : 1, basis: primaryIds,
      keys: primary.flatMap((l, i) => gapsPer[i].map(gp => `${claim.id}/${l.result}/gap-${gp.key}`)),
      reason: `${serious ? "every primary line measured other people or treatments" : "every primary line departs from the claim"} (${keys.join(", ")})`,
      status: noted ? "residual" : "open",
    });
    taken.add("indirectness");
  }

  // Inconsistency: a disputing line at least as strong as the body of evidence.
  // Release 1 Change 2: an agreeing subgroup of the same trial is kept visible as a note, never charged as inconsistency.
  const allDisputing = resultLines.filter(l => l.direction === "disputes" && lineStart(g, claim, l) <= start);
  const agreeingSubgroups = allDisputing.filter(l => isAgreeingSameTrialSubgroup(g, l, primary));
  const disputing = allDisputing.filter(l => !agreeingSubgroups.includes(l));
  if (agreeingSubgroups.length) {
    ledger.push({
      domain: "note",
      steps: 0,
      basis: agreeingSubgroups.map(l => l.result!),
      keys: agreeingSubgroups.map(l => `${claim.id}/${l.result}/agreeing-subgroup`),
      reason: `${agreeingSubgroups.length} subgroup line(s) from the same trial agree with the whole-trial estimate (shown for transparency, no inconsistency downgrade)`,
      status: "residual",
    });
  }
  if (disputing.length) {
    ledger.push({ domain: "inconsistency", steps: 1, basis: disputing.map(l => l.result!), keys: disputing.map(l => `${claim.id}/${l.result}/disputes`), reason: `${disputing.length} disputing line(s) of the same or stronger design`, status: "residual" });
    taken.add("inconsistency");
  }

  // A result the claim does not name that contradicts it on its own terms (`contradicted`, refutation.ts): the same
  // domain, open until the claim answers it. The domain is lowered once, whether by a line the claim cites or by this.
  const contradicted = doubts.filter(d => doubtSuffix(d) === "contradicted");
  if (contradicted.length) {
    const steps = taken.has("inconsistency") ? 0 : 1;
    ledger.push({
      domain: "inconsistency", steps, basis: contradicted.map(d => d.key.split("/")[1]), keys: contradicted.map(d => d.key),
      reason: `${contradicted.length} result(s) the claim does not name contradict it on the same people, comparison and endpoint${steps ? "" : " (domain already lowered)"}: ${contradicted.map(d => d.key.split("/")[1]).join(", ")}`,
      status: "open",
    });
    taken.add("inconsistency");
  }

  // An effect claim backed solely by untested rate pairs (landmark-rate / reported-percentage with no
  // hypothesis test or difference confidence interval) whose own statement states it was not tested
  // for a difference cannot escape an imprecision downgrade.
  if (
    claim.kind === "effect" &&
    basis === "randomized" &&
    !taken.has("imprecision") &&
    /\bnot tested for a difference\b/i.test(claim.statement) &&
    judged.length > 0 &&
    judged.every(l => {
      const r = g.results.get(l.result!)?.result as
        | { kind?: string; hypothesisTest?: unknown; confidenceInterval?: unknown; difference?: { confidenceInterval?: unknown } }
        | undefined;
      return (
        (r?.kind === "landmark-rate" || r?.kind === "reported-percentage") &&
        !r.hypothesisTest &&
        !r.confidenceInterval &&
        !r.difference?.confidenceInterval
      );
    })
  ) {
    ledger.push({
      domain: "imprecision",
      steps: 1,
      basis: judged.map(l => l.result!),
      keys: judged.map(l => `${claim.id}/${l.result}/untested-comparison`),
      reason: "every primary line is an untested percentage pair not tested for a difference",
      status: "residual",
    });
    taken.add("imprecision");
  }

  addDefeaterEntries(g, claim, ledger, taken);
  // Randomized evidence that is only subgroups of trials is not high, however clean each subgroup is: no whole-trial
  // randomized line stands behind it (ICEMAN, GRADE's subgroup credibility). A cap, not a further step: a claim already
  // lowered for another reason is not lowered again for this.
  if (basis === "randomized" && start === 0 && ledger.reduce((n, e) => n + e.steps, 0) === 0) {
    const capKeys = doubts.filter(d => doubtSuffix(d) === "subgroup-only" && primaryIds.includes(d.on.result!)).map(d => d.key);
    if (capKeys.length && primary.every(l => g.isSubgroupLine(l))) {
      ledger.push({ domain: "risk-of-bias", steps: 1, basis: primaryIds, keys: capKeys, reason: "every randomized line is a subgroup of its trial: capped at moderate", status: "residual" });
    }
  }
  if (independentCohorts === 1) ledger.push({ domain: "note", steps: 0, basis: primaryIds, keys: [], reason: "one independent cohort: consistency across studies cannot be judged" });
  return { index: start + ledger.reduce((n, e) => n + e.steps, 0), start, basis, primary: primaryIds, ledger };
}

/** GRADE lowers indirectness by two tiers at most, however many assumptions a claim is carried by. */
const INDIRECTNESS_CAP = 2;

/**
 * The route through premises: the weakest graded premise, lowered for what carries it across.
 *
 * A claim with typed assumptions (`Claim.assumptions`) takes one indirectness entry per assumption, keyed
 * `<claim>/assumption/<id>`: two steps when a gap it bridges is serious (a population that differs, another
 * intervention, comparator or regimen), else one; two, with status open, when an open defeater aims at it
 * (`assumptionStatus`). The domain is lowered two steps at most. Defeaters aimed at an assumption are counted there and
 * not again by `addDefeaterEntries`. The route is never more certain than citing the premises' supporting lines
 * directly (`directCitationGrade`): wrapping a transfer in a translation must not be a way to grade it up. A claim with
 * the legacy `assumption` sentence keeps its one step.
 */
function premiseRoute(g: ArgumentGraph, claim: Claim, gradedPremises: ClaimGrade[]): Candidate {
  const weakest = gradedPremises.reduce((a, b) => (tierIndex(b.tier) > tierIndex(a.tier) ? b : a));
  const ledger: GradeEntry[] = [{ domain: "premise", steps: 0, keys: [], reason: `rests on premises; the weakest, ${weakest.claim}, is ${weakest.tier}`, basis: gradedPremises.map(p => p.claim) }];
  const taken = new Set<GradeDomain>();
  if (claim.assumptions?.length) {
    let budget = INDIRECTNESS_CAP;
    for (const a of claim.assumptions) {
      const ref = { claim: claim.id, assumption: a.id };
      const gaps = a.from.flatMap(p => g.premiseTransferGaps(claim, p)).filter(x => a.bridges.includes(x.key));
      const serious = gaps.some(x => x.serious);
      const status = g.assumptionStatus(ref);
      const defeaters = g.defeatersOn(claim.id).filter(d => "assumption" in d.target && d.target.assumption === a.id);
      const want = status === "contested" ? 2 : serious ? 2 : 1;
      const steps = Math.min(want, budget);
      budget -= steps;
      ledger.push({
        domain: "indirectness", steps, basis: [claim.id, ...defeaters.filter(d => d.status !== "resolved").map(d => d.id)], keys: [`${claim.id}/assumption/${a.id}`],
        reason: `${status === "contested" ? "contested" : "carried"} by ${a.kind} assumption ${a.id} across ${a.bridges.join(", ")}${serious ? " (other people or treatments)" : ""}: ${a.statement}${steps < want ? " (domain already lowered)" : ""}`,
        status: status === "contested" ? "open" : "residual",
      });
      for (const d of defeaters.filter(x => x.status === "resolved")) {
        ledger.push({ domain: "note", steps: 0, basis: [d.id], keys: [d.id], reason: `defeater ${d.id} on assumption ${a.id} resolved: ${d.resolution?.statement ?? ""}`.trim() });
      }
    }
    taken.add("indirectness");
  } else if (claim.assumption || claim.kind === "translation") {
    ledger.push({ domain: "indirectness", steps: 1, reason: claim.assumption ? `carried across settings by an assumption: ${claim.assumption}` : "borrowed from another setting", basis: [claim.id], keys: [`${claim.id}/assumption`], status: "residual" });
    taken.add("indirectness");
  }
  addDefeaterEntries(g, claim, ledger, taken);
  const start = tierIndex(weakest.tier);
  let index = start + ledger.reduce((n, e) => n + e.steps, 0);
  if (claim.assumptions?.length) {
    const direct = directCitationGrade(g, claim);
    if (direct && direct.tier !== "untested" && tierIndex(direct.tier) > index) {
      const premises = claim.premises.filter(p => (g.claims.get(p)?.evidence ?? []).some(l => l.result && l.direction === "supports"));
      ledger.push({ domain: "premise", steps: tierIndex(direct.tier) - index, basis: premises, keys: premises, reason: `no more certain than citing its premises' lines directly (${direct.tier})` });
      index = tierIndex(direct.tier);
    }
  }
  return { index, start, basis: "premises", primary: [], ledger };
}

/**
 * The grade a claim would have if it cited its premises' supporting result lines as its own, with no premises and no
 * assumption: the floor under a typed translation (`premiseRoute`). Undefined when no premise has a result line.
 */
export function directCitationGrade(g: ArgumentGraph, claim: Claim): ClaimGrade | undefined {
  const seen = new Set<string>();
  const lines = claim.premises.flatMap(p => (g.claims.get(p)?.evidence ?? []).filter(l => l.result && l.direction === "supports" && g.results.has(l.result) && !seen.has(l.result) && seen.add(l.result)));
  if (!lines.length) return undefined;
  const hypothetical: Claim = { ...claim, evidence: lines, premises: [], assumption: undefined, assumptions: undefined };
  return computeGrade(g, hypothetical);
}

/**
 * Stated defeaters, open or accepted, lower the domain they bear on, once per domain. Resolved ones are recorded. A
 * defeater aimed at a typed assumption is counted with that assumption (`premiseRoute`) and not here.
 */
function addDefeaterEntries(g: ArgumentGraph, claim: Claim, ledger: GradeEntry[], taken: Set<GradeDomain>) {
  const defeaters = [...g.defeatersOn(claim.id)].filter(d => !("assumption" in d.target)).sort((a, b) => a.id.localeCompare(b.id));
  for (const d of defeaters) {
    const cls = classifyNote(d, claim);
    const domain: GradeDomain = cls.gradeDomain ?? DEFEATER_DOMAIN[d.kind];
    if (d.status === "resolved") {
      ledger.push({ domain: "note", steps: 0, basis: [d.id], keys: [d.id], reason: `defeater ${d.id} resolved: ${d.resolution?.statement ?? ""}`.trim() });
      continue;
    }
    if (!cls.lowersTargetGrade) {
      ledger.push({
        domain: "note",
        steps: 0,
        basis: [d.id],
        keys: [d.id],
        reason: `[${cls.type}] ${d.id}: ${d.statement}`,
        status: d.status,
      });
      continue;
    }
    const steps = taken.has(domain) ? 0 : 1;
    taken.add(domain);
    ledger.push({ domain, steps, basis: [d.id], keys: [d.id], reason: `${d.kind} defeater ${d.id}: ${d.statement}${steps ? "" : " (domain already lowered)"}`, status: d.status });
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// OPTIONS
// ---------------------------------------------------------------------------------------------------------------------

export type GradedArgument = { claim: string; summary: string; tier: GradeTier; independentCohorts: number; openDoubts: number };

export type ArgumentTransferability =
  | { claim: string; kind: "direct" }
  | { claim: string; kind: "bridged"; assumptions: (AssumptionRef & { status: AssumptionStatus; failsTo: Assumption["failsTo"] })[] }
  | { claim: string; kind: "unbridged"; gaps: (Dimension | "cancer")[]; missingClaim?: true };

export const TOLERABILITY_STANDINGS = [
  "elevated-patient-risk",
  "severe-organ-risk",
  "burden-limiting",
  "manageable",
  "favorable",
  "unmeasured",
] as const;
export type TolerabilityStanding = (typeof TOLERABILITY_STANDINGS)[number];

export const TOLERABILITY_RANK: Record<TolerabilityStanding, number> = {
  "elevated-patient-risk": 0,
  "severe-organ-risk": 1,
  "burden-limiting": 2,
  manageable: 3,
  favorable: 4,
  unmeasured: 5,
};

export type TolerabilityPricedInBenefit = SafetyPricedInBenefit | "not-applicable";

const PRICED_IN_RANK: Record<TolerabilityPricedInBenefit, number> = {
  "not-priced-patient-risk": 0,
  "not-priced-late-or-fatal-vs-surrogate": 1,
  "not-priced-per-protocol": 2,
  "priced-in-itt": 3,
  "not-applicable": 4,
};

export type TolerabilityClaimSummary = {
  claimId: string;
  statement: string;
  summary: string;
  tier: GradeTier;
  category: SafetyProfileCategory;
  standing: Exclude<TolerabilityStanding, "elevated-patient-risk" | "unmeasured">;
  pricedInBenefit: SafetyPricedInBenefit;
  trust: Trust;
  discontinuationRate?: string | null;
  doseReductionRate?: string | null;
  elevatedRiskWhen?: Criterion | null;
  patientRiskMet?: boolean;
  source?: SafetyProfileSource;
};

export type TolerabilityAssessment = {
  standing: TolerabilityStanding;
  pricedInBenefit: TolerabilityPricedInBenefit;
  /** Checked safety claims grouped by clinical category; drives `standing` and benefit separation. */
  claims: {
    favorable: TolerabilityClaimSummary[];
    manageable: TolerabilityClaimSummary[];
    tolerability: TolerabilityClaimSummary[];
    severeHarm: TolerabilityClaimSummary[];
  };
  /** Display-only `quoted` safety profiles; never alter `standing` or benefit `verdict`. */
  quotedClaims: TolerabilityClaimSummary[];
  /** Claim ids whose `checked` `elevatedRiskWhen` criterion positively evaluated to `"met"` for this patient. */
  patientRiskWitnesses: string[];
};

/**
 * Strict Q4 trust gate: ONLY `kind: "safety"` claims with `safetyProfile.trust === "checked"` and empty `lost`
 * separate from benefit contestation and drive `tolerability.standing`. Any other safety claim (including `quoted`,
 * `inferred`, `rejected`, or unclassified) keeps current contesting behaviour.
 */
export function isCheckedSafetyClaim(claim: Claim | undefined): boolean {
  return Boolean(
    claim &&
    claim.kind === "safety" &&
    claim.safetyProfile &&
    claim.safetyProfile.trust === "checked" &&
    claim.safetyProfile.lost.length === 0,
  );
}

function evaluateSafetyElevatedRisk(
  claimId: string,
  profile: SafetyProfile,
  patient: ReturnType<typeof situationToPatient>,
): boolean {
  if (!profile.elevatedRiskWhen || profile.trust !== "checked" || profile.lost.length > 0) return false;
  const syntheticRule: Rule = {
    id: `safety-${claimId}`,
    subject: { kind: "option-limit", id: claimId },
    statedAs: "required",
    criterion: profile.elevatedRiskWhen,
    reach: { kind: "all" },
    source: { kind: "authored-judgement", note: `Safety elevatedRiskWhen for ${claimId}` },
    trust: "checked",
    lost: [],
  };
  return evaluateRule(syntheticRule, patient).verdict === "met";
}

export function assessOptionTolerability(
  g: ArgumentGraph,
  against: readonly GradedArgument[],
  patient: Situation,
  context: EvaluationContext = {},
): TolerabilityAssessment {
  const claims: TolerabilityAssessment["claims"] = {
    favorable: [],
    manageable: [],
    tolerability: [],
    severeHarm: [],
  };
  const quotedClaims: TolerabilityClaimSummary[] = [];
  const patientRiskWitnesses: string[] = [];
  let standing: TolerabilityStanding = "unmeasured";
  let pricedInBenefit: TolerabilityPricedInBenefit = "not-applicable";

  const evalPatient = situationToPatient(patient, g.cancerParents, context.patientFacts, context.atoms, context.priorLines);

  for (const arg of against) {
    const claim = g.claims.get(arg.claim);
    if (!claim || claim.kind !== "safety" || !claim.safetyProfile) continue;
    const profile = claim.safetyProfile;
    const claimStanding = profile.tolerabilityStanding ?? standingForSafetyCategory(profile.category);
    const baseSummary: TolerabilityClaimSummary = {
      claimId: claim.id,
      statement: claim.statement,
      summary: arg.summary,
      tier: arg.tier,
      category: profile.category,
      standing: claimStanding,
      pricedInBenefit: profile.pricedInBenefit,
      trust: profile.trust,
      ...(profile.discontinuationRate !== undefined ? { discontinuationRate: profile.discontinuationRate } : {}),
      ...(profile.doseReductionRate !== undefined ? { doseReductionRate: profile.doseReductionRate } : {}),
      ...(profile.elevatedRiskWhen !== undefined ? { elevatedRiskWhen: profile.elevatedRiskWhen } : {}),
      ...(profile.source ? { source: profile.source } : {}),
    };

    if (profile.trust === "quoted") {
      quotedClaims.push(baseSummary);
      continue;
    }

    if (!isCheckedSafetyClaim(claim)) continue;

    const patientRiskMet = evaluateSafetyElevatedRisk(claim.id, profile, evalPatient);
    const entry: TolerabilityClaimSummary = patientRiskMet ? { ...baseSummary, patientRiskMet: true } : baseSummary;

    if (claimStanding === "favorable") claims.favorable.push(entry);
    else if (claimStanding === "manageable") claims.manageable.push(entry);
    else if (claimStanding === "burden-limiting") claims.tolerability.push(entry);
    else claims.severeHarm.push(entry);

    if (TOLERABILITY_RANK[claimStanding] < TOLERABILITY_RANK[standing]) {
      standing = claimStanding;
    }
    if (PRICED_IN_RANK[profile.pricedInBenefit] < PRICED_IN_RANK[pricedInBenefit]) {
      pricedInBenefit = profile.pricedInBenefit;
    }
    if (patientRiskMet) {
      patientRiskWitnesses.push(claim.id);
      standing = "elevated-patient-risk";
      pricedInBenefit = "not-priced-patient-risk";
    }
  }

  return { standing, pricedInBenefit, claims, quotedClaims, patientRiskWitnesses };
}

export type OptionComparison = {
  id: string;
  label: string;
  applies: boolean;
  eligibility: OptionEvaluation["eligibility"];
  missingDimensions: MissingDimension[];
  eligibilityGaps: DimensionGap[];
  /** Clear, traceable reasons why this option was ruled out when `eligibility === "ineligible"` (empty otherwise). */
  ruledOutReasons: RuledOutReason[];
  for: GradedArgument[];
  against: GradedArgument[];
  /** Advisory only, in the order of the arguments on each side. Never used to score an option. */
  transferability: { for: ArgumentTransferability[]; against: ArgumentTransferability[] };
  /** The most certain argument for and against; `untested` when there is none. */
  strongestFor: GradeTier;
  strongestAgainst: GradeTier;
  /**
   * The most certain argument for that is an effect claim: a comparison of the option with something else. A rate, a
   * prognosis, a harm or a practice says what happens on the option, not that it does better than another; `untested`
   * when no effect claim argues for it.
   */
  strongestComparative: GradeTier;
  /** The most independent cohorts behind any one argument for the option. */
  independentCohorts: number;
  openDefeaters: string[];
  /** Open doubts set aside for this patient/situation because a checked `appliesWhen` rule positively evaluated to `not-met`. */
  setAsideDoubts: SetAsideDoubt[];
  /** Q2 advisory trial entry-rule caveats from failed `checked` rules on linked trials. Never removes the option. */
  trialCaveats: TrialCaveat[];
  /** Q4 orthogonal tolerability and safety standing from `checked` safety profiles (never double-counted into benefit). */
  tolerability: TolerabilityAssessment;
  uncertainties: OptionEvaluation["uncertainties"];
  /**
   * ineligible: something the patient's situation states rules out every branch of `appliesTo`. undetermined: what
   * would decide eligibility is not yet known. contested: an argument against is at least as certain as the best
   * argument for. supported: the best argument for, and the best comparative (effect) argument for, are high or
   * moderate, no stated defeater is open, and no claim it argues from is contradicted by a result the claim does not
   * name: a single-arm response rate is not randomized comparative support. uncertain: anything else.
   */
  /**
   * Benefit evidence verdict (`supported` | `uncertain` | `contested` | `not-supported`), computed via the single
   * core verdict function with outcome-split grades, survival guard, typed notes, and no ungraded-vs-ungraded contest.
   */
  benefitVerdict: BenefitVerdictValue;
  verdict: "ineligible" | "undetermined" | BenefitVerdictValue;
  /** Release 1 Change 1: separate grades for survival, recurrence/progression, response, and function/QoL. */
  outcomeGrades: OptionOutcomeGrades;
  /** Release 1 Change 1: plain-English outcome-split label (always names the outcome; states survival if similar/not known). */
  outcomeLabel: string;
  /** Release 1 Change 1: survival guard firing details when survival in the same comparison was shorter. */
  survivalGuard: SurvivalGuardResult;
  /** Release 1 Change 3: open defeater IDs that actually block support after note-type classification. */
  blockingDefeaters: string[];
  /** Release 1 Change 3: true when any open safety-gap-or-signal note is attached (shows "Harm uncertain" beside label). */
  harmUncertain: boolean;
  /** Release 1 Change 3: open safety-gap-or-signal note IDs. */
  safetyGapNotes: string[];
  /** Release 1 Change 3: open OnCo housekeeping note IDs routed to the correction queue. */
  housekeepingNotes: string[];
  /** Release 1 Change 3: deterministic classification of every open note on this option. */
  noteClassifications: NoteClassification[];
  /**
   * Eligible options compared head to head with this one (`OptionPair`) whose case is stronger on every count: more
   * certain for, no more certain against, no more open. Options no claim compares are never ranked against each other,
   * and an option is never dominated by one whose head-to-head claim favours it (`OptionPair.favours`, `dominates`).
   */
  dominatedBy: string[];
};

/**
 * Whether two options can be weighed against each other at all, for this patient. head-to-head: an effect claim either
 * option cites compares one's interventions with the other's, in people the patient is not excluded from and both
 * options apply to: some one person must lie inside both options' `appliesTo` and inside the claim's population.
 * incomparable: no such claim; any ordering of the two would be a cross-trial comparison, which is not evidence of a
 * difference between treatments. `crossSetting`: the two options are written for different settings of the disease
 * (`SETTING_DIMENSIONS`: adjuvant after resection against first-line unresectable treatment), so no one person chooses
 * between them, and a trial that compared their interventions in one setting does not make them rivals in the other.
 */
export type OptionPair = {
  a: string; b: string; relation: "head-to-head" | "incomparable"; claims: string[]; crossSetting?: true;
  /**
   * No one person lies inside both options' `appliesTo`: on some dimension other than a setting every pair of branches
   * names disjoint values (an adenocarcinoma-only option and a squamous-only one, a fit-patient option and an
   * older-or-comorbid one). Nobody chooses between them, so a trial of their interventions in some other population
   * does not make them rivals.
   */
  disjoint?: true;
  /**
   * The options of the pair a head-to-head claim favours: the claim argues for that option, or against the other one,
   * and not the reverse. An option a claim favours is never dominated by the other option of the pair, however much
   * more certain the other's own case is: BRUIN CLL-322 favoured adding pirtobrutinib to venetoclax with rituximab,
   * so the doublet's longer follow-up cannot rank it above the triplet. Omitted when no claim favours either.
   */
  favours?: string[];
  /**
   * The options of a head-to-head pair that a safety claim comparing the same two interventions favours, read as
   * `favours` reads effect claims (Wave 22D). It never makes a pair head to head and is never among `claims`, which
   * stay comparative effect claims. An option a safety claim favours is not dominated by the other option unless an
   * effect claim favours that other option: ASPEN found less atrial fibrillation with zanubrutinib and less
   * neutropenia with ibrutinib, and no significant difference in response, so neither outranks the other on the
   * certainty of one side effect. Omitted when no safety claim favours either.
   */
  safetyFavours?: string[];
};

/**
 * Dimensions that place a person in a setting or line of the disease: when to treat, not whom. Two options whose every
 * pair of branches names disjoint values on one of these are for different moments of the disease.
 */
export const SETTING_DIMENSIONS: readonly Dimension[] = [
  "phase", "hccSetting", "gbmSetting", "myelomaSetting", "dlbclLine", "cllLine", "prostateDiseaseState", "resectability",
];

/** Whether every branch of one option and every branch of the other name disjoint values on a setting dimension. */
export function crossSetting(a: DecisionOption, b: DecisionOption, cancerParents?: ReadonlyMap<string, string>): boolean {
  const as = optionSituations(a).map(s => normalizeSituation(s, cancerParents)), bs = optionSituations(b).map(s => normalizeSituation(s, cancerParents));
  return as.every(x => bs.every(y => SETTING_DIMENSIONS.some(d => {
    const vx = x[d] as readonly string[] | undefined, vy = y[d] as readonly string[] | undefined;
    return Boolean(vx?.length && vy?.length && !vx.some(v => vy.includes(v)));
  })));
}

const strongest = (args: GradedArgument[]): GradeTier =>
  args.reduce<GradeTier>((best, a) => (tierIndex(a.tier) < tierIndex(best) ? a.tier : best), "untested");

const keySet = (xs: readonly InterventionItem[]) => [...new Set(xs.map(interventionKey))].sort().join("+");

/** Only outright contradictions count here. An unstated patient fact does not exclude the patient. */
function patientGaps(g: ArgumentGraph, situation: Situation, patient: Situation): (Dimension | "cancer")[] {
  const gaps: (Dimension | "cancer")[] = [];
  if (cancerRelation(situation.cancer, patient.cancer, g.cancerParents) === "differs") gaps.push("cancer");
  return gaps.concat(situationDimensions(situation).filter(d => situation[d] && dimensionRelation(situation, patient, d) === "differs"));
}

function speaksFor(g: ArgumentGraph, situation: Situation, patient: Situation): boolean {
  return patientGaps(g, situation, patient).length === 0;
}

function argumentTransferability(g: ArgumentGraph, patient: Situation, claim: string): ArgumentTransferability {
  const c = g.claims.get(claim);
  if (!c) return { claim, kind: "unbridged", gaps: [], missingClaim: true };
  // A bridge ends at the claim's target population. It cannot be used backwards or extended to a third population.
  const gaps = patientGaps(g, c.situation, patient);
  if (gaps.length) return { claim, kind: "unbridged", gaps };
  const assumptions = g.assumptionsUnder(claim).map(({ ref, status, assumption }) => ({ ...ref, status, failsTo: assumption.failsTo }));
  return assumptions.length ? { claim, kind: "bridged", assumptions } : { claim, kind: "direct" };
}

/**
 * The people in both of two situations, as one situation, or undefined when there are none: the narrower of two
 * related cancers, and on each dimension the values both admit (a dimension either leaves open takes the other's).
 * Each side is read normalized, so a restriction one only implies still binds.
 */
export function meetSituations(x: Situation, y: Situation, cancerParents?: ReadonlyMap<string, string>): Situation | undefined {
  const rel = cancerRelation(x.cancer, y.cancer, cancerParents);
  if (rel === "differs") return undefined;
  const nx = normalizeSituation(x, cancerParents), ny = normalizeSituation(y, cancerParents);
  const out: Record<string, unknown> = { cancer: rel === "narrower" ? y.cancer : x.cancer };
  for (const d of situationDimensions(nx, ny)) {
    const vx = nx[d] as readonly string[] | undefined, vy = ny[d] as readonly string[] | undefined;
    if (!vx && !vy) continue;
    const both = !vx ? [...vy!] : !vy ? [...vx] : vx.filter(v => vy.includes(v));
    if (!both.length) return undefined;
    out[d] = both;
  }
  return out as Situation;
}

const freezeSituation = (s: Situation): Situation => {
  for (const v of Object.values(s)) if (Array.isArray(v)) Object.freeze(v);
  return Object.freeze(s);
};
const NO_PARENTS: ReadonlyMap<string, string> = new Map();
const sharedMemo = new WeakMap<ReadonlyMap<string, string>, WeakMap<DecisionOption, WeakMap<DecisionOption, { a: unknown; b: unknown; shared: Situation[] }>>>();

/**
 * The situations a person in both options' `appliesTo` can be in: one per pair of branches that share anyone. Empty
 * when the two options are for disjoint people.
 */
export function sharedSituations(a: DecisionOption, b: DecisionOption, cancerParents?: ReadonlyMap<string, string>): Situation[] {
  // It does not depend on the patient, so it is kept per pair of options and cancer hierarchy. Each call gets its own
  // array of frozen situations, so a caller cannot change a later answer, and the same situation objects come back,
  // so `normalizeSituation`'s cache still hits on them. An option given a new `appliesTo` is read afresh.
  let byParents = sharedMemo.get(cancerParents ?? NO_PARENTS);
  if (!byParents) sharedMemo.set(cancerParents ?? NO_PARENTS, (byParents = new WeakMap()));
  let byA = byParents.get(a);
  if (!byA) byParents.set(a, (byA = new WeakMap()));
  let hit = byA.get(b);
  if (!hit || hit.a !== a.appliesTo || hit.b !== b.appliesTo) {
    hit = {
      a: a.appliesTo, b: b.appliesTo,
      shared: optionSituations(a).flatMap(x => optionSituations(b).flatMap(y => {
        const m = meetSituations(x, y, cancerParents);
        return m ? [freezeSituation(m)] : [];
      })),
    };
    byA.set(b, hit);
  }
  return [...hit.shared];
}

/**
 * The effect claims cited by either option that directly compare one option's interventions with the other's, for this
 * patient, in people both options apply to (`shared`). A claim resting only on `cross-trial` indirect lines (two
 * separate trials sharing a common control, such as FLAURA2 and MARIPOSA against osimertinib, or ALEX and CROWN against
 * crizotinib) is not head-to-head evidence, and neither is a claim whose population shares nobody with `shared`: ESOPEC
 * compared FLOT with CROSS in adenocarcinoma, which does not set FLOT against CROSS for squamous cancer. `kind` "safety"
 * gives the safety claims that compare the two the same way (`OptionPair.safetyFavours`).
 */
function headToHead(g: ArgumentGraph, a: DecisionOption, b: DecisionOption, patient: Situation, shared: readonly Situation[], kind: "effect" | "safety" = "effect"): string[] {
  const ka = keySet(a.intervention), kb = keySet(b.intervention);
  const cited = [...new Set([a, b].flatMap(o => [...o.argumentsFor, ...o.argumentsAgainst].map(x => x.claim)))];
  return cited.filter(id => {
    const c = g.claims.get(id);
    if (!c || c.kind !== kind || !c.intervention.length) return false;
    // The intervention must be one option's before the claim can compare the two: the cheap test goes first.
    const ci = keySet(c.intervention);
    if (!((ka !== "" && ci === ka) || (kb !== "" && ci === kb))) return false;
    if (!speaksFor(g, c.situation, patient)) return false;
    if (!shared.some(s => meetSituations(c.situation, s, g.cancerParents))) return false;
    if (!c.evidence.some(l => l.direction === "supports" && l.result && l.inference !== "cross-trial")) return false;
    const cc = keySet(c.comparator);
    return (ka !== "" && ci === ka && cc === kb) || (kb !== "" && ci === kb && cc === ka);
  });
}

/**
 * The options of a pair that its head-to-head claims favour. A claim favours an option when that option cites it as an
 * argument for, or the other cites it as an argument against, and neither cites it the other way: CLL17, cited for both
 * venetoclax with obinutuzumab and continuous ibrutinib, favours neither.
 */
export function pairFavours(a: DecisionOption, b: DecisionOption, claims: readonly string[]): string[] {
  const has = (args: readonly { claim: string }[], c: string) => args.some(x => x.claim === c);
  const out = new Set<string>();
  for (const c of claims) {
    const forA = has(a.argumentsFor, c) || has(b.argumentsAgainst, c);
    const forB = has(b.argumentsFor, c) || has(a.argumentsAgainst, c);
    if (forA && !forB) out.add(a.id);
    if (forB && !forA) out.add(b.id);
  }
  return [...out].sort();
}

/**
 * Whether `winner`'s case is stronger than `loser`'s on every count (more certain for, no more certain against, no more
 * open), between options a claim compares head to head, and no head-to-head claim on the pair favours `loser`: no
 * effect claim, and no safety claim unless an effect claim favours `winner` (`OptionPair.safetyFavours`). A side effect
 * measured less often with one option is a trade-off, not a reason for the other to outrank it on the certainty of its
 * own case.
 */
const HIGH_RISK_TOLERABILITY = new Set<TolerabilityStanding>(["severe-organ-risk", "elevated-patient-risk"]);

export function dominates(
  winner: Pick<OptionComparison, "id" | "strongestFor" | "strongestAgainst" | "openDefeaters" | "uncertainties"> & { tolerability?: Pick<TolerabilityAssessment, "standing"> },
  loser: Pick<OptionComparison, "id" | "strongestFor" | "strongestAgainst" | "openDefeaters" | "uncertainties"> & { tolerability?: Pick<TolerabilityAssessment, "standing"> },
  pair: Pick<OptionPair, "favours" | "safetyFavours">,
): boolean {
  const favours = pair.favours ?? [];
  const winnerHighRisk = winner.tolerability ? HIGH_RISK_TOLERABILITY.has(winner.tolerability.standing) : false;
  const loserHighRisk = loser.tolerability ? HIGH_RISK_TOLERABILITY.has(loser.tolerability.standing) : false;
  return !favours.includes(loser.id)
    && (favours.includes(winner.id) || !(pair.safetyFavours ?? []).includes(loser.id))
    && (!winnerHighRisk || loserHighRisk || favours.includes(winner.id))
    && tierIndex(winner.strongestFor) < tierIndex(loser.strongestFor)
    && tierIndex(winner.strongestAgainst) >= tierIndex(loser.strongestAgainst)
    && winner.openDefeaters.length <= loser.openDefeaters.length
    && winner.uncertainties.length <= loser.uncertainties.length;
}

/**
 * A decision model's options side by side for one patient, eliminatively: what stands against each option is listed,
 * not netted off. Dominance is in the certainty of the case for an option, never in the size of its benefit, which
 * this module does not estimate, and only between options a claim compares head to head. `ranking` orders eligible
 * options by verdict, then the certainty of the case for them, then the doubts still open; undetermined and
 * ineligible options follow. Eligibility is `evaluateDecision`'s, safety included: an option a stated patient fact
 * contraindicates (a checkpoint inhibitor for a person ineligible for one) is ineligible here too. `context` passes
 * measured atoms and treatment history to it.
 */
/** Pairwise head-to-head vs incomparable relations between a model's options for one patient. */
export function optionPairs(g: ArgumentGraph, model: DecisionModel, patient: Situation): OptionPair[] {
  const pairs: OptionPair[] = [];
  for (let i = 0; i < model.options.length; i++) {
    for (let j = i + 1; j < model.options.length; j++) {
      // Options for different settings of the disease are never rivals: IMbrave050 compared atezolizumab with
      // bevacizumab against surveillance after resection, which does not rank first-line atezolizumab with bevacizumab
      // against adjuvant surveillance for anyone.
      if (crossSetting(model.options[i], model.options[j], g.cancerParents)) {
        pairs.push({ a: model.options[i].id, b: model.options[j].id, relation: "incomparable", claims: [], crossSetting: true });
        continue;
      }
      // Options no one person can be eligible for together are never rivals either: ESOPEC's FLOT against CROSS in
      // adenocarcinoma does not set FLOT, an adenocarcinoma option, against CROSS for squamous cancer.
      const shared = sharedSituations(model.options[i], model.options[j], g.cancerParents);
      if (!shared.length) {
        pairs.push({ a: model.options[i].id, b: model.options[j].id, relation: "incomparable", claims: [], disjoint: true });
        continue;
      }
      const claims = headToHead(g, model.options[i], model.options[j], patient, shared);
      const favours = pairFavours(model.options[i], model.options[j], claims);
      // Safety claims comparing the two weigh only between options an effect claim already compares (Wave 22D).
      const safetyFavours = claims.length ? pairFavours(model.options[i], model.options[j], headToHead(g, model.options[i], model.options[j], patient, shared, "safety")) : [];
      pairs.push({
        a: model.options[i].id, b: model.options[j].id, relation: claims.length ? "head-to-head" : "incomparable", claims,
        ...(favours.length ? { favours } : {}), ...(safetyFavours.length ? { safetyFavours } : {}),
      });
    }
  }
  return pairs;
}

/**
 * Whether a claim the option argues from, or one that claim rests on, is contradicted by a result it does not name
 * (`contradicted`, refutation.ts). It weighs as an open stated defeater does: the option is not supported until the
 * claim answers the result. A contradicted argument against the option is weaker for it and blocks nothing.
 */
function contradictedArgument(g: ArgumentGraph, o: { argumentsFor: { claim: string }[] }): boolean {
  const cited = new Set(o.argumentsFor.flatMap(a => [a.claim, ...g.premisesOf(a.claim)]));
  return [...cited].some(id => { const c = g.claims.get(id); return c !== undefined && g.doubts(c).some(d => doubtSuffix(d) === "contradicted"); });
}

export function compareOptions(g: ArgumentGraph, model: DecisionModel, patient: Situation, context: EvaluationContext = {}): { model: string; options: OptionComparison[]; ranking: string[]; pairs: OptionPair[] } {
  const advisory = (a: GradedArgument) => argumentTransferability(g, patient, a.claim);
  const graded = (args: { claim: string; summary: string; openDoubts: number; independentCohorts: number }[]): GradedArgument[] =>
    args.map(a => ({ claim: a.claim, summary: a.summary, tier: g.claims.has(a.claim) ? gradeClaim(g, a.claim).tier : "untested", independentCohorts: a.independentCohorts, openDoubts: a.openDoubts }));
  const modelOptById = new Map(model.options.map(o => [o.id, o]));
  const defMap = defeatersById(g);
  const options: OptionComparison[] = evaluateDecision(g, model, patient, context).map(o => {
    const forArgs = graded(o.argumentsFor);
    const against = graded(o.argumentsAgainst);
    const tolerability = assessOptionTolerability(g, against, patient, context);
    const againstBenefit = against.filter(a => !isCheckedSafetyClaim(g.claims.get(a.claim)));
    const strongestFor = strongest(forArgs);
    const strongestAgainst = strongest(againstBenefit);
    const strongestComparative = strongest(forArgs.filter(a => g.claims.get(a.claim)?.kind === "effect"));
    const optDef = modelOptById.get(o.id);
    const unified = computeOptionBenefitVerdict({
      graph: g,
      optionInterventions: optDef?.intervention ?? [],
      forArgs,
      againstBenefit,
      strongestFor,
      strongestAgainst,
      strongestComparative,
      openDefeaters: o.openDefeaters,
      contradicted: contradictedArgument(g, o),
      defeatersById: defMap,
    });
    const benefitVerdict = unified.benefitVerdict;
    const verdict: OptionComparison["verdict"] = o.eligibility === "ineligible" ? "ineligible"
      : o.eligibility === "undetermined" ? "undetermined"
        : benefitVerdict;
    return {
      id: o.id, label: o.label, applies: o.applies, eligibility: o.eligibility, missingDimensions: o.missingDimensions, eligibilityGaps: o.eligibilityGaps, ruledOutReasons: o.ruledOutReasons,
      for: forArgs, against, strongestFor, strongestAgainst, strongestComparative,
      transferability: { for: forArgs.map(advisory), against: against.map(advisory) },
      independentCohorts: Math.max(0, ...forArgs.map(a => a.independentCohorts)),
      openDefeaters: o.openDefeaters, setAsideDoubts: o.setAsideDoubts, trialCaveats: o.trialCaveats, tolerability, uncertainties: o.uncertainties,
      benefitVerdict, verdict,
      outcomeGrades: unified.outcomeGrades,
      outcomeLabel: unified.outcomeLabel,
      survivalGuard: unified.survivalGuard,
      blockingDefeaters: unified.blockingDefeaters,
      harmUncertain: unified.harmUncertain,
      safetyGapNotes: unified.safetyGapNotes,
      housekeepingNotes: unified.housekeepingNotes,
      noteClassifications: unified.noteClassifications,
      dominatedBy: [],
    };
  });
  const pairs = optionPairs(g, model, patient);
  const pairOf = (x: string, y: string) => pairs.find(p => p.relation === "head-to-head" && ((p.a === x && p.b === y) || (p.a === y && p.b === x)));
  const eligible = options.filter(o => o.applies);
  for (const b of eligible) {
    b.dominatedBy = eligible.filter(a => {
      const pair = a !== b ? pairOf(a.id, b.id) : undefined;
      return pair !== undefined && dominates(a, b, pair);
    }).map(a => a.id);
  }
  const VERDICT_ORDER = { supported: 0, uncertain: 1, contested: 2, "not-supported": 3, undetermined: 4, ineligible: 5 } as const;
  const ranking = [...options].sort((a, b) =>
    VERDICT_ORDER[a.verdict] - VERDICT_ORDER[b.verdict]
    || tierIndex(a.strongestFor) - tierIndex(b.strongestFor)
    || a.openDefeaters.length - b.openDefeaters.length
    || a.uncertainties.length - b.uncertainties.length
    || a.id.localeCompare(b.id)).map(o => o.id);
  return { model: model.id, options, ranking, pairs };
}

// ---------------------------------------------------------------------------------------------------------------------
// PLANS
// ---------------------------------------------------------------------------------------------------------------------

export type PlanIssue = {
  option: string;
  kind: "unknown-option" | "empty-plan" | "missing-patient" | "duplicate-option" | "ineligible" | "eligibility-undetermined" | "requires-prior" | "requires-prior-class" | "conflict"
    | "open-defeater" | "uncertainty" | "untested-combination" | "combination-safety-evidence"
    | "atomic-criteria" | "requires-prior-line" | "excluded-by-prior-line" | "cross-resistance"
    /** A stated or measured patient fact rules the option out or puts it on hold (an error), or a caution it carries (a warning). */
    | "contraindication" | "safety-warning";
  /** errors make the plan invalid; warnings are doubts the plan carries with it. */
  severity: "error" | "warning";
  detail: string;
};

/**
 * What the graph says about giving two chosen options together or one after the other, when the model declares no
 * conflict between them. untested-combination: an absence claim names an intervention of each (no trial has tested
 * one with or after the other). combination-safety-evidence: a safety claim measured an intervention of each given
 * together. Both are warnings: the open world does not forbid a plan; it says what the plan does not know.
 */
export type CombinationWarning = { kind: "untested-combination" | "combination-safety-evidence"; options: [string, string]; claims: string[]; detail: string };

/**
 * Every corpus drug id the graph names, so a mention of one in prose can be told from a longer id that begins with it.
 * Computed once per graph and read, never changed, by its callers; a graph whose claims or bindings are added to after
 * it was built is computed afresh.
 */
const drugUniverseMemo = new WeakMap<ArgumentGraph, { claims: number; bindings: number; drugs: Set<string> }>();
function drugUniverse(g: ArgumentGraph): Set<string> {
  const hit = drugUniverseMemo.get(g);
  if (hit && hit.claims === g.claims.size && hit.bindings === g.bindings.size) return hit.drugs;
  const drugs = computeDrugUniverse(g);
  drugUniverseMemo.set(g, { claims: g.claims.size, bindings: g.bindings.size, drugs });
  return drugs;
}
function computeDrugUniverse(g: ArgumentGraph): Set<string> {
  const out = new Set<string>();
  for (const c of g.claims.values()) for (const d of interventionDrugs([...c.intervention, ...c.comparator])) out.add(d);
  for (const b of g.bindings.values()) {
    const { intervention, comparator } = armsOf(b);
    for (const d of interventionDrugs([...intervention, ...comparator])) out.add(d);
  }
  return out;
}

/**
 * What an intervention item gives, for matching a safety claim to a plan: a drug by its corpus id (as
 * `interventionDrugs` reads it, whatever qualifier an option adds), any other kind by `interventionKey`
 * (`radiotherapy:whole-breast`), so a drug given with radiotherapy is matched as two drugs are.
 */
const givenKey = (x: InterventionItem): string => (typeof x === "string" ? x : x.kind === "drug" ? x.id : interventionKey(x));

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Whether an absence claim names a drug as given with or before what it says is untested: in its interventions, as a
 * value of its situation (a dimension such as `adjuvantHer2Therapy` whose values are drug ids), or in its statement as
 * a whole word. Not as its comparator: "no trial compared NALIRIFOX against FOLFIRINOX" is about choosing between
 * them, not giving them together. A word-boundary match only, and not for a drug the claim already names inside a
 * longer one: "gemcitabine" in "gemcitabine and nab-paclitaxel" is that combination, when the claim names it, and
 * "trastuzumab" does not match inside "trastuzumab emtansine" when that is a drug of its own.
 */
function namesAsGiven(claim: Claim, drug: string, universe: Set<string>): boolean {
  const own = interventionDrugs(claim.intervention), comparator = interventionDrugs(claim.comparator);
  if (comparator.includes(drug) && !own.includes(drug)) return false;
  if (own.includes(drug)) return true;
  if (situationDimensions(claim.situation).some(d => (claim.situation[d] as readonly string[] | undefined)?.includes(drug))) return true;
  if ([...own, ...comparator].some(x => x.startsWith(`${drug}-`))) return false;
  return nameInProse(drug, universe).test(claim.statement);
}

// One pattern per drug and universe. `drugUniverse` returns a new set when the graph has grown.
const namePatterns = new WeakMap<Set<string>, Map<string, RegExp>>();
function nameInProse(drug: string, universe: Set<string>): RegExp {
  let byDrug = namePatterns.get(universe);
  if (!byDrug) namePatterns.set(universe, byDrug = new Map());
  let pattern = byDrug.get(drug);
  if (!pattern) {
    const longer = [...universe].filter(u => u.startsWith(`${drug}-`)).map(u => u.slice(drug.length + 1).split("-").map(escape).join("[\\s-]+"));
    const tail = longer.length ? `(?![\\s-]+(?:${longer.join("|")})\\b)` : "";
    byDrug.set(drug, pattern = new RegExp(`\\b${drug.split("-").map(escape).join("[\\s-]+")}\\b${tail}`, "i"));
  }
  return pattern;
}

/**
 * What a corpus drug id that names a product made of other drugs gives, by id. An antibody-drug conjugate carries its
 * antibody, a fixed combination carries each of its drugs, and an albumin-bound formulation carries the drug it binds.
 * Written out rather than read from the id: "relatlimab-nivolumab" is made of nivolumab although it does not begin with
 * it, and an id that begins with another is not thereby made of it. Components are followed through other entries
 * (`gemcitabine-nab-paclitaxel` carries `paclitaxel` by way of `nab-paclitaxel`). A drug in no entry carries nothing.
 */
export const DRUG_COMPONENTS: { readonly [drug: string]: readonly string[] } = {
  "trastuzumab-deruxtecan": ["trastuzumab"],
  "trastuzumab-emtansine": ["trastuzumab"],
  // NCI Drug Dictionary, https://www.cancer.gov/publications/dictionaries/cancer-drug/def/trastuzumab-rezetecan
  "trastuzumab-rezetecan": ["trastuzumab"],
  "gemcitabine-nab-paclitaxel": ["gemcitabine", "nab-paclitaxel"],
  "nab-paclitaxel": ["paclitaxel"],
  "relatlimab-nivolumab": ["relatlimab", "nivolumab"],
  // The glioma-setting record of bevacizumab: the same drug, held under its own id for its own evidence.
  "bevacizumab-glioma": ["bevacizumab"],
  // The 7+3 induction regimen is cytarabine with an anthracycline, which may be daunorubicin or idarubicin.
  "cytarabine-7-3": ["cytarabine"],
  // Formulations, branded products and combinations count as exposure to their listed ingredients.
  "pegylated-liposomal-doxorubicin": ["doxorubicin"],
  "liposomal-daunorubicin": ["daunorubicin"],
  "liposomal-irinotecan": ["irinotecan"],
  "sirolimus-albumin-bound": ["sirolimus"],
  "aminolevulinic-acid-gleolan": ["aminolevulinic-acid"],
  "decitabine-cedazuridine": ["decitabine", "cedazuridine"],
  "netupitant-palonosetron": ["netupitant", "palonosetron"],
};

/** Every drug a drug id is made of, nearest first, not the drug itself. Empty for an id the registry does not list. */
export function drugComponents(drug: string): string[] {
  const out: string[] = [];
  const visit = (d: string) => {
    if (!Object.hasOwn(DRUG_COMPONENTS, d)) return;
    for (const c of DRUG_COMPONENTS[d]!) if (c !== drug && !out.includes(c)) { out.push(c); visit(c); }
  };
  visit(drug);
  return out;
}

/**
 * A prerequisite drug satisfied by a drug that carries it: an antibody-drug conjugate or a combination made of the
 * drug (`trastuzumab-emtansine` carries trastuzumab; `relatlimab-nivolumab` carries nivolumab). Satisfied this way, the
 * prerequisite is met in substance but not as the trial defined it, and the plan says so.
 */
export const carries = (given: string, required: string) => given !== required && drugComponents(given).includes(required);

/** What one pass over a graph has already read. Keep it no longer than the graph is left unchanged. */
export type CombinationMemo = { claims?: Claim[]; byCancer: Map<string, Claim[]>; named: Map<Claim, Map<string, boolean>>; given: Map<Claim, string[]> };
export const combinationMemo = (): CombinationMemo => ({ byCancer: new Map(), named: new Map(), given: new Map() });

/**
 * The combination warnings of a plan's steps: what `validatePlan` says about the chosen options together. It depends on
 * no patient, so a caller that reads only these need not evaluate every step.
 */
export function combinationWarningsFor(g: ArgumentGraph, model: DecisionModel, selectedOptionIds: readonly string[], memo: CombinationMemo = combinationMemo()): CombinationWarning[] {
  const combinationWarnings: CombinationWarning[] = [];
  const byId = new Map(model.options.map(o => [o.id, o]));
  const conflict = (a: string, b: string) => Boolean(byId.get(a)?.conflictsWith.includes(b) || byId.get(b)?.conflictsWith.includes(a));
  const chosen = selectedOptionIds.filter((x, i) => byId.has(x) && selectedOptionIds.indexOf(x) === i);
  if (chosen.length >= 2) {
    let claims: Claim[] | undefined;
    for (let i = 0; i < chosen.length; i++) {
      for (let j = i + 1; j < chosen.length; j++) {
        const [a, b] = [chosen[i], chosen[j]];
        if (conflict(a, b)) continue;
        // Only undeclared pairs need this search. Many claims share a cancer, so
        // resolve its relationship once without caching across graph edits.
        claims ??= memo.byCancer.get(model.situation.cancer);
        if (!claims) {
          claims = [];
          const related = new Map<string, boolean>();
          memo.claims ??= [...g.claims.values()].filter(c => c.kind === "absence" || c.kind === "safety");
          for (const c of memo.claims) {
            const cancer = c.situation.cancer;
            if (!related.has(cancer)) related.set(cancer, cancerRelation(model.situation.cancer, cancer, g.cancerParents) !== "differs");
            if (related.get(cancer)) claims.push(c);
          }
          memo.byCancer.set(model.situation.cancer, claims);
        }
        const universe = drugUniverse(g);
        // An absence claim is read for drugs, by name in its prose; a safety claim by what it gave, typed: a drug given
        // with radiotherapy is measured together as surely as two drugs are.
        const da = interventionDrugs(byId.get(a)!.intervention), db = interventionDrugs(byId.get(b)!.intervention);
        const onlyA = da.filter(x => !db.includes(x)), onlyB = db.filter(x => !da.includes(x));
        const ka = byId.get(a)!.intervention.map(givenKey), kb = byId.get(b)!.intervention.map(givenKey);
        const onlyKeyA = ka.filter(x => !kb.includes(x)), onlyKeyB = kb.filter(x => !ka.includes(x));
        const names = (c: Claim, drug: string) => {
          let byDrug = memo.named.get(c);
          if (!byDrug) memo.named.set(c, byDrug = new Map());
          let hit = byDrug.get(drug);
          if (hit === undefined) byDrug.set(drug, hit = namesAsGiven(c, drug, universe));
          return hit;
        };
        const both = (c: Claim) => onlyA.some(x => names(c, x)) && onlyB.some(x => names(c, x));
        const absent = onlyA.length && onlyB.length ? claims.filter(c => c.kind === "absence" && both(c)).map(c => c.id) : [];
        const safety = onlyKeyA.length && onlyKeyB.length
          ? claims.filter(c => {
            if (c.kind !== "safety") return false;
            let given = memo.given.get(c);
            if (!given) memo.given.set(c, given = c.intervention.map(givenKey));
            return given.some(x => onlyKeyA.includes(x)) && given.some(x => onlyKeyB.includes(x));
          }).map(c => c.id)
          : [];
        if (absent.length) combinationWarnings.push({ kind: "untested-combination", options: [a, b], claims: absent, detail: `${a} with or after ${b}: ${absent.join(", ")} records that no trial has tested it` });
        if (safety.length) combinationWarnings.push({ kind: "combination-safety-evidence", options: [a, b], claims: safety, detail: `${a} with ${b}: harms measured together in ${safety.join(", ")}` });
      }
    }
  }
  return combinationWarnings;
}

/**
 * Check a plan: the options chosen, in the order given, for a patient who has already had `priorDrugs`.
 *
 * `patient` is one situation, or one per step: a plan that moves the person from after surgery to the extended
 * adjuvant phase checks each option against where the person will be when it is given. Every option must apply to its
 * step's situation (an undetermined one is a warning naming what is not yet known); every drug an option requires must
 * have been given before it, earlier in the plan or already (a drug that carries it, such as T-DM1 for trastuzumab,
 * satisfies it with a warning); and no two chosen options may exclude each other, whichever of them declares it. Open
 * defeaters, unanswered questions on a chosen option, and what the graph says about combining two options that declare
 * no conflict are carried as warnings: they do not forbid the plan, they are what the plan is choosing to accept.
 */
export function validatePlan(g: ArgumentGraph, model: DecisionModel, patient: Situation | readonly Situation[], selectedOptionIds: string[], priorDrugs: string[] = [], context: SafetyContext = {}): { valid: boolean; issues: PlanIssue[]; combinationWarnings: CombinationWarning[] } {
  // A plan that cannot be read is an error to report, never a crash: it has no steps, no patient, or ids that are not text.
  const ids: string[] = Array.isArray(selectedOptionIds) ? selectedOptionIds.map(x => (typeof x === "string" ? x : String(x))) : [];
  const given0: string[] = Array.isArray(priorDrugs) ? priorDrugs.filter((x): x is string => typeof x === "string") : [];
  const planError = (kind: "empty-plan" | "missing-patient", detail: string) => ({ valid: false, issues: [{ option: "", kind, severity: "error" as const, detail }], combinationWarnings: [] as CombinationWarning[] });
  if (!context || typeof context !== "object") context = {};
  if (!ids.length) return planError("empty-plan", "the plan has no steps: choose at least one option of the decision");
  const rawSteps: unknown[] = Array.isArray(patient) ? [...patient] : [patient];
  const steps = rawSteps.filter((p): p is Situation => typeof p === "object" && p !== null && !Array.isArray(p) && typeof (p as Situation).cancer === "string");
  if (!steps.length || steps.length !== rawSteps.length) return planError("missing-patient", "the plan names no patient situation (a situation needs a cancer) for every step");
  selectedOptionIds = ids;
  priorDrugs = given0;
  const stepPatient = (i: number) => steps[Math.min(i, steps.length - 1)];
  const byId = new Map(model.options.map(o => [o.id, o]));
  // Earlier steps of the plan are prior lines of the later ones, with an outcome nobody knows yet: they meet a rule
  // that asks for any outcome, never one that asks for progression or completion.
  const linesAt = (i: number): EvaluationContext["priorLines"] => {
    const planned = selectedOptionIds.slice(0, i).flatMap(id => interventionDrugs(byId.get(id)?.intervention ?? []).map(drug => ({ drug, outcome: "ongoing" as const })));
    return context.priorLines || planned.length ? [...(context.priorLines ?? []), ...planned] : undefined;
  };
  const issues: PlanIssue[] = [];
  const given = new Set([...priorDrugs, ...(context.priorLines ?? []).flatMap(l => (l.drug ? [l.drug] : []))]);
  const conflict = (a: string, b: string) => Boolean(byId.get(a)?.conflictsWith.includes(b) || byId.get(b)?.conflictsWith.includes(a));
  selectedOptionIds.forEach((id, i) => {
    const opt = byId.get(id);
    // The patient and prior lines can change at every step. Evaluate just the chosen
    // option for this step, keeping the entire decision model available to safety rules.
    const ev = opt && evaluateDecision(g, model, stepPatient(i), { ...context, priorLines: linesAt(i) }, [opt])[0];
    if (!opt || !ev) { issues.push({ option: id, kind: "unknown-option", severity: "error", detail: `${model.id} has no option ${JSON.stringify(id.slice(0, 80))}` }); return; }
    if (selectedOptionIds.indexOf(id) < i) issues.push({ option: id, kind: "duplicate-option", severity: "error", detail: `${id} is chosen twice in the plan; a step names an option once` });
    if (ev.situationEligibility === "ineligible") {
      issues.push({ option: id, kind: "ineligible", severity: "error", detail: `patient is outside every branch of appliesTo: ${ev.eligibilityGaps.map(x => `${x.dimension} (${x.kind})`).join(", ") || "no branch"}` });
    } else if (ev.eligibility === "undetermined" && ev.situationEligibility === "undetermined") {
      const why = assayResolvedPatient(stepPatient(i), context.atoms).notes.filter(n => ev.missingDimensions.includes(n.dimension)).map(n => n.detail);
      issues.push({ option: id, kind: "eligibility-undetermined", severity: "warning", detail: `eligibility turns on ${ev.missingDimensions.join(", ")}, not yet known${why.length ? `: ${why.join("; ")}` : ""}` });
    }
    for (const c of ev.criteria) {
      if (c.eligibility === "applies") continue;
      issues.push({ option: id, kind: c.kind, severity: c.eligibility === "ineligible" ? "error" : "warning", detail: c.detail });
    }
    // Patient-specific safety the evaluation does not decide: measured organ function, toxicity, exposure and history.
    const open = ev.situationEligibility !== "ineligible";
    for (const x of planSafetyIssues(model, opt, stepPatient(i), context, open, g.cancerParents, g)) issues.push({ option: id, ...x });
    for (const req of opt.requiresPrior) {
      if (given.has(req)) continue;
      const via = [...given].filter(x => carries(x, req));
      if (via.length) {
        issues.push({ option: id, kind: "requires-prior-class", severity: "warning", detail: `requires ${req}; given ${via.join(", ")}, which carries ${req} but is not what the evidence for ${id} required` });
      } else {
        issues.push({ option: id, kind: "requires-prior", severity: "error", detail: `requires ${req} before it, not given earlier in the plan or before it` });
      }
    }
    for (const other of selectedOptionIds.slice(i + 1)) {
      if (conflict(id, other)) issues.push({ option: id, kind: "conflict", severity: "error", detail: `${id} and ${other} exclude each other` });
    }
    for (const d of ev.openDefeaters) issues.push({ option: id, kind: "open-defeater", severity: "warning", detail: `open defeater ${d}` });
    for (const u of ev.uncertainties) {
      issues.push({ option: id, kind: "uncertainty", severity: "warning", detail: `${u.claim}${u.ongoingTrials.length ? ` (ongoing: ${u.ongoingTrials.join(", ")})` : ""}` });
    }
    interventionDrugs(opt.intervention).forEach(d => given.add(d));
  });

  const combinationWarnings = combinationWarningsFor(g, model, selectedOptionIds);
  for (const w of combinationWarnings) issues.push({ option: w.options[1], kind: w.kind, severity: "warning", detail: w.detail });
  issues.push(...crossResistance(g, model, selectedOptionIds, [...priorDrugs, ...(context.priorLines ?? []).flatMap(l => (l.drug ? [l.drug] : []))]));
  return { valid: !issues.some(x => x.severity === "error"), issues, combinationWarnings };
}

/**
 * Whether a claim of the graph measured one drug given after another: a claim with results that gives the later drug
 * and names the earlier one in its situation, as treatment already had (a dimension such as `adjuvantHer2Therapy`).
 */
function measuredSequence(g: ArgumentGraph, earlier: string, later: string): string[] {
  return [...g.claims.values()].filter(c => c.kind !== "absence" && c.evidence.some(l => l.result)
    && interventionDrugs(c.intervention).includes(later)
    && situationDimensions(c.situation).some(d => (c.situation[d] as readonly string[] | undefined)?.includes(earlier))).map(c => c.id);
}

/**
 * Cross-resistance by payload: an option whose ADC carries the payload class of one given before it, earlier in the
 * plan or already (T-DXd then sacituzumab govitecan, both topoisomerase I payloads), carries a warning on the later
 * option, unless a claim of the graph measured that sequence. A different payload (T-DM1 then T-DXd) does not.
 */
function crossResistance(g: ArgumentGraph, model: DecisionModel, selected: string[], prior: string[]): PlanIssue[] {
  const byId = new Map(model.options.map(o => [o.id, o]));
  const out: PlanIssue[] = [];
  const before: { source: string; key: string; item: InterventionItem }[] = prior.map(d => ({ source: "prior treatment", key: d, item: d }));
  selected.forEach(id => {
    const opt = byId.get(id);
    if (!opt) return;
    for (const item of opt.intervention) {
      const cls = payloadClassOf(item);
      if (!cls) continue;
      const key = interventionKey(item);
      for (const b of before) {
        if (payloadClassOf(b.item) !== cls) continue;
        const measured = measuredSequence(g, b.key, key);
        if (measured.length) continue;
        out.push({ option: id, kind: "cross-resistance", severity: "warning", detail: `${key} after ${b.key} (${b.source}): both carry a ${cls} payload, and no claim measured this sequence` });
      }
    }
    for (const item of opt.intervention) before.push({ source: id, key: interventionKey(item), item });
  });
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// CROSSOVER
// ---------------------------------------------------------------------------------------------------------------------

export type CrossoverRow = {
  /** The result reporting subsequent therapy by arm. */
  result: string;
  trials: string[];
  percents: number[];
  imbalancePp: number;
  /** Overall-survival claims citing a randomized result of the same provenance, and whether each states the doubt. */
  claims: string[];
  stated: string[];
};

/**
 * Trials whose randomized arms received different treatment after the one compared (`ArgumentGraph.subsequentTherapy
 * Imbalances`: 15 points or more), and every overall-survival claim resting on a randomized result of the same trial
 * and root cohort. Those claims carry an advisory `crossover-imbalance` doubt: the overall-survival comparison is of
 * strategies, not of the drug alone. It is stated when the line has a `crossover-imbalance` note or the claim has a
 * defeater whose basis is the subsequent-therapy result.
 */
export function auditCrossover(g: ArgumentGraph): CrossoverRow[] {
  return g.subsequentTherapyImbalances().map(x => {
    const claims: string[] = [], stated: string[] = [];
    for (const c of g.claims.values()) {
      const ds = g.doubts(c).filter(d => d.key.endsWith("/crossover-imbalance") && d.statement.includes(x.result));
      if (!ds.length) continue;
      claims.push(c.id);
      if (ds.every(d => d.status === "residual")) stated.push(c.id);
    }
    return { result: x.result, trials: trialsOf(g, x.result), percents: x.percents, imbalancePp: x.imbalancePp, claims, stated };
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// COVARIATES
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Clinical concepts a covariate or a prognostic factor is read as. A fragment needs word boundaries: `age` must not
 * match inside `stage`, and `lymph node` must not match inside `lymphovascular`.
 */
const CONCEPTS: [concept: string, pattern: RegExp][] = [
  ["rcb", /\b(?:rcb|residual cancer burden)\b/i],
  ["lvi", /\b(?:lvi|lvsi|lympho-?vascular(?: space)? invasion|vascular invasion)\b/i],
  ["ki-67", /\bki-?67\b/i],
  ["age", /\bage\b/i],
  ["grade", /\b(?:grade|differentiation)\b/i],
  ["stage", /\b(?:stage|t (?:category|stage)|tumou?r size|ct\d?|pt\d?|t\d(?:-\d)?)\b/i],
  ["nodes", /\b(?:nod(?:e|es|al)|lymph nodes?|y?p?n(?:\+|0|\d)?|cn(?:\+|0)?|axillary)\b/i],
  ["pcr", /\b(?:pcr|pathologic(?:al)? complete response)\b/i],
  ["time-to-treatment", /\b(?:delay|time to (?:adjuvant )?(?:chemotherapy|treatment)|days after surgery|weeks? (?:from|after) surgery)\b/i],
];

/** The concepts a free-text covariate or factor names; an unrecognised one is kept as its own lower-cased text. */
export function covariateConcepts(text: string): string[] {
  const hits = CONCEPTS.filter(([, re]) => re.test(text)).map(([c]) => c);
  return hits.length ? hits : [`other:${text.toLowerCase().trim()}`];
}

export type CovariateProfile = {
  claim: string;
  /** What the claim's estimates are about: the exposure, group or per-unit predictor of its cited results. */
  factors: string[];
  /** The same, per cited result, so a double count can be traced to the two results behind it. */
  factorsBy: { result: string; concepts: string[] }[];
  /** Each cited result's model and the concepts it adjusts for (its own factor excluded). */
  adjustedFor: { result: string; concepts: string[] }[];
};

export type CovariateOverlap = {
  /** The two claims; the same claim twice when both results are cited by one claim. */
  claims: [string, string];
  /**
   * double-count: one estimate's factor is already a covariate in a different model behind the other, so multiplying
   * the two counts that factor twice. shared-adjustment: models behind both claims adjust for the same concepts, so
   * their estimates are conditional on the same things and are not independent pieces of information about them.
   */
  kind: "double-count" | "shared-adjustment";
  concepts: string[];
  detail: string;
};

function covariateProfile(g: ArgumentGraph, claim: Claim): CovariateProfile {
  const factorsBy: CovariateProfile["factorsBy"] = [];
  const adjustedFor: CovariateProfile["adjustedFor"] = [];
  for (const l of claim.evidence) {
    const r = l.result ? (g.results.get(l.result)?.result as Record<string, unknown> | undefined) : undefined;
    if (!r) continue;
    const own = [r.perUnit, r.group].filter((x): x is string => typeof x === "string").flatMap(covariateConcepts).filter(c => !c.startsWith("other:"));
    if (own.length) factorsBy.push({ result: l.result!, concepts: [...new Set(own)] });
    const model = r.model as { covariates?: string[] } | undefined;
    const adjustment = (r.comparisonContext as { adjustment?: { covariates?: string[] } } | undefined)?.adjustment;
    const covariates = [...(model?.covariates ?? []), ...(adjustment?.covariates ?? [])];
    if (!covariates.length) continue;
    const concepts = [...new Set(covariates.flatMap(covariateConcepts))].filter(c => !own.includes(c));
    adjustedFor.push({ result: l.result!, concepts });
  }
  return { claim: claim.id, factors: [...new Set(factorsBy.flatMap(f => f.concepts))], factorsBy, adjustedFor };
}

/**
 * Whether two results are estimates from one fitted model: the same publication and the same cohort. Two coefficients
 * of one Cox model (I-SPY2's RCB index and its immunotherapy arm, each adjusted for the other) are a joint estimate,
 * not one model's factor counted again by another.
 */
function sameModel(g: ArgumentGraph, a: string, b: string): boolean {
  if (a === b) return true;
  const ra = g.results.get(a), rb = g.results.get(b);
  if (!ra || !rb || ra.pmid !== rb.pmid) return false;
  return (ra.result as { cohort?: string }).cohort === (rb.result as { cohort?: string }).cohort;
}

/**
 * Which of a set of claims cannot be combined as they stand. A hazard ratio for lymphovascular invasion from a model
 * that adjusts for RCB class already holds RCB's information; multiplying it by an RCB estimate from another model
 * counts RCB twice. Reports every pair of claims with a double count, every claim that cites two such results itself,
 * and every pair whose different models share adjustment covariates. Two estimates from one model are never a double
 * count of each other.
 */
export function covariateOverlaps(g: ArgumentGraph, claimIds: string[]): { profiles: CovariateProfile[]; overlaps: CovariateOverlap[] } {
  const profiles = claimIds.map(id => {
    const c = g.claims.get(id);
    if (!c) throw new Error(`No claim ${id}`);
    return covariateProfile(g, c);
  });
  const overlaps: CovariateOverlap[] = [];
  const doubleCounts = (x: CovariateProfile, y: CovariateProfile) => {
    for (const adj of y.adjustedFor) {
      const hit = [...new Set(x.factorsBy.filter(f => f.result !== adj.result && !sameModel(g, f.result, adj.result)).flatMap(f => f.concepts.filter(c => adj.concepts.includes(c))))];
      if (hit.length) {
        overlaps.push({ claims: [x.claim, y.claim], kind: "double-count", concepts: hit, detail: `${x.claim === y.claim ? "within " + x.claim + ", " : `${x.claim} is about `}${hit.join(", ")}, which ${adj.result} (cited by ${y.claim}) already adjusts for in another model` });
      }
    }
  };
  for (const p of profiles) doubleCounts(p, p);
  for (let i = 0; i < profiles.length; i++) {
    for (let j = i + 1; j < profiles.length; j++) {
      const [a, b] = [profiles[i], profiles[j]];
      doubleCounts(a, b);
      doubleCounts(b, a);
      const shared = new Set<string>();
      for (const ra of a.adjustedFor) for (const rb of b.adjustedFor) {
        if (sameModel(g, ra.result, rb.result)) continue;
        ra.concepts.filter(c => rb.concepts.includes(c)).forEach(c => shared.add(c));
      }
      if (shared.size) overlaps.push({ claims: [a.claim, b.claim], kind: "shared-adjustment", concepts: [...shared], detail: `both claims' models adjust for ${[...shared].join(", ")}` });
    }
  }
  return { profiles, overlaps };
}

/**
 * `covariateOverlaps` for single results rather than claims: each result is read as a claim that cites it alone, so
 * an overlap names the two results (`CovariateOverlap.claims` holds result ids). For composing figures
 * (`composeEstimate`), where the numbers combined are the results', not everything their claims cite.
 */
export function resultCovariateOverlaps(g: ArgumentGraph, resultIds: string[]): CovariateOverlap[] {
  const asClaim = (rid: string) => ({ id: rid, evidence: [{ result: rid, direction: "supports", inference: "prognostic-association", applicability: {} }] }) as unknown as Claim;
  const profiles = resultIds.map(rid => covariateProfile(g, asClaim(rid)));
  const overlaps: CovariateOverlap[] = [];
  for (let i = 0; i < profiles.length; i++) {
    for (let j = 0; j < profiles.length; j++) {
      if (i === j) continue;
      const [x, y] = [profiles[i], profiles[j]];
      for (const adj of y.adjustedFor) {
        const hit = [...new Set(x.factorsBy.filter(f => !sameModel(g, f.result, adj.result)).flatMap(f => f.concepts.filter(c => adj.concepts.includes(c))))];
        if (hit.length) overlaps.push({ claims: [x.claim, y.claim], kind: "double-count", concepts: hit, detail: `${x.claim} is about ${hit.join(", ")}, which ${adj.result} already adjusts for in another model` });
      }
    }
  }
  return overlaps;
}

// ---------------------------------------------------------------------------------------------------------------------
// VALUE OF INFORMATION
// ---------------------------------------------------------------------------------------------------------------------

export type ResolutionTarget = {
  /** `assumption` (opt-in, `whatIfResolved(..., { assumptions: true })`): a contested typed assumption, `<claim>/assumption/<id>`. */
  kind: "defeater" | "ongoing-trial" | "assumption";
  id: string;
  statement: string;
  /** Options, claims (with everything resting on them) and model inputs the item bears on. */
  options: string[];
  claims: string[];
  inputs: string[];
  /** Options whose only open defeater this is, and inputs that would turn traceable if it were resolved. */
  unblocksOptions: string[];
  unblocksInputs: string[];
};

/** Independent of the patient and model. A projection can share these across
 * its decisions for the lifetime of one graph and defeater revision. */
export function resolutionStandings(g: ArgumentGraph) {
  return g.inputs.map(i => ({ input: i, s: g.inputStanding(i) }));
}

type ResolutionIndex = {
  dependents: Map<string, string[]>;
  claimsByResult: Map<string, string[]>;
  defeatersLen: number;
  defeatersById: Map<string, ArgumentGraph["defeaters"][number]>;
};
const resolutionIndexCache = new WeakMap<ArgumentGraph, ResolutionIndex>();

function resolutionIndex(g: ArgumentGraph): ResolutionIndex {
  let idx = resolutionIndexCache.get(g);
  if (!idx) {
    const dependents = new Map<string, string[]>();
    const claimsByResult = new Map<string, string[]>();
    for (const c of g.claims.values()) {
      for (const p of c.premises) {
        const list = dependents.get(p);
        if (list) list.push(c.id);
        else dependents.set(p, [c.id]);
      }
      const seenResults = new Set<string>();
      for (const l of c.evidence) {
        if (!l.result || seenResults.has(l.result)) continue;
        seenResults.add(l.result);
        const list = claimsByResult.get(l.result);
        if (list) list.push(c.id);
        else claimsByResult.set(l.result, [c.id]);
      }
    }
    idx = { dependents, claimsByResult, defeatersLen: -1, defeatersById: new Map() };
    resolutionIndexCache.set(g, idx);
  }
  if (idx.defeatersLen !== g.defeaters.length) {
    const byId = new Map<string, ArgumentGraph["defeaters"][number]>();
    for (const d of g.defeaters) byId.set(d.id, d);
    idx.defeatersById = byId;
    idx.defeatersLen = g.defeaters.length;
  }
  return idx;
}

/**
 * Which open question is worth answering first, for this patient: every open defeater on an option's claims or their
 * premises, and every ongoing trial an option's unanswered questions name, ranked by what an answer would move. The
 * ranking counts; it does not guess which way an answer will go. Options that do not apply to the patient are left out.
 */
export function whatIfResolved(g: ArgumentGraph, model: DecisionModel, patient: Situation, opts: { assumptions?: boolean } = {}, standings = resolutionStandings(g)): ResolutionTarget[] {
  const evaluated = evaluateDecision(g, model, patient);
  const relevant = evaluated.filter(o => o.applies);
  const options = relevant.length ? relevant : evaluated;
  const { dependents, claimsByResult, defeatersById } = resolutionIndex(g);
  const withDependents = (ids: Iterable<string>) => {
    const out = new Set(ids);
    const stack = [...out];
    while (stack.length) for (const d of dependents.get(stack.pop()!) ?? []) if (!out.has(d)) { out.add(d); stack.push(d); }
    return [...out];
  };

  const inputsOnClaims = (claims: Set<string>) => g.inputs.filter((i: ModelInput) => i.claim && claims.has(i.claim)).map(i => i.id);
  const out: ResolutionTarget[] = [];

  const defeaterIds = new Set(options.flatMap(o => o.openDefeaters));
  for (const id of defeaterIds) {
    const d = defeatersById.get(id)!;
    const onClaims = "claim" in d.target
      ? (g.claims.has(d.target.claim) ? [d.target.claim] : [])
      : "result" in d.target
        ? (claimsByResult.get((d.target as { result: string }).result) ?? [])
        : [];
    const claims = new Set(withDependents(onClaims));
    const mention = `defeater ${id}`;
    const inputs = new Set([...inputsOnClaims(claims), ...standings.filter(x => x.s.open.some(o => o.endsWith(mention))).map(x => x.input.id)]);
    out.push({
      kind: "defeater", id, statement: d.statement,
      options: options.filter(o => o.openDefeaters.includes(id)).map(o => o.id),
      claims: [...claims], inputs: [...inputs],
      unblocksOptions: options.filter(o => o.openDefeaters.length === 1 && o.openDefeaters[0] === id).map(o => o.id),
      unblocksInputs: standings.filter(x => x.s.verdict === "contested" && x.s.open.length > 0 && x.s.open.every(o => o.endsWith(mention))).map(x => x.input.id),
    });
  }

  const trials = new Map<string, { claims: Set<string>; options: Set<string> }>();
  for (const o of options) for (const u of o.uncertainties) for (const nct of u.ongoingTrials) {
    const t = trials.get(nct) ?? { claims: new Set(), options: new Set() };
    t.claims.add(u.claim);
    t.options.add(o.id);
    trials.set(nct, t);
  }
  for (const [nct, t] of trials) {
    const claims = new Set(withDependents(t.claims));
    out.push({
      kind: "ongoing-trial", id: nct, statement: `would answer ${[...t.claims].join(", ")}`,
      options: [...t.options], claims: [...claims], inputs: inputsOnClaims(claims),
      unblocksOptions: options.filter(o => t.options.has(o.id) && o.openDefeaters.length === 0 && o.uncertainties.every(u => t.claims.has(u.claim))).map(o => o.id),
      unblocksInputs: [],
    });
  }

  // Contested typed assumptions under the options' claims: testing one would settle the defeaters aimed at it.
  if (opts.assumptions) {
    const optionClaims = (id: string) => {
      const o = model.options.find(x => x.id === id);
      return o ? [...o.argumentsFor.map(a => a.claim), ...o.argumentsAgainst.map(a => a.claim), ...o.uncertainties] : [];
    };
    const seen = new Set<string>();
    for (const o of options) {
      for (const c of optionClaims(o.id)) {
        if (!g.claims.has(c)) continue;
        for (const held of g.assumptionsUnder(c)) {
          const key = `${held.ref.claim}/assumption/${held.ref.assumption}`;
          if (held.status !== "contested" || seen.has(key)) continue;
          seen.add(key);
          const claims = new Set(withDependents([held.ref.claim]));
          const bearing = options.filter(x => optionClaims(x.id).some(id => claims.has(id) || (g.claims.has(id) && g.premisesOf(id).some(p => claims.has(p)))));
          const defeaterIds = new Set(g.defeatersOn(held.ref.claim).filter(d => d.status === "open" && "assumption" in d.target && d.target.assumption === held.ref.assumption).map(d => d.id));
          const composed = g.inputs.filter(i => i.composition && compositionParts(i.composition).some(p => p.via.some(r => r.claim === held.ref.claim && r.assumption === held.ref.assumption))).map(i => i.id);
          out.push({
            kind: "assumption", id: key, statement: held.assumption.statement,
            options: bearing.map(x => x.id), claims: [...claims], inputs: [...new Set([...inputsOnClaims(claims), ...composed])],
            unblocksOptions: bearing.filter(x => x.openDefeaters.length > 0 && x.openDefeaters.every(d => defeaterIds.has(d))).map(x => x.id),
            unblocksInputs: standings.filter(x => x.s.verdict === "contested" && x.s.open.length > 0 && x.s.open.every(line => [...defeaterIds].some(d => line.endsWith(`defeater ${d}`)) || line.includes(`assumption ${held.ref.assumption} contested`))).map(x => x.input.id),
          });
        }
      }
    }
  }

  return out.sort((a, b) =>
    b.unblocksOptions.length - a.unblocksOptions.length
    || b.unblocksInputs.length - a.unblocksInputs.length
    || b.options.length - a.options.length
    || b.claims.length - a.claims.length
    || b.inputs.length - a.inputs.length
    || a.id.localeCompare(b.id));
}


// ---------------------------------------------------------------------------------------------------------------------
// FRESHNESS
// ---------------------------------------------------------------------------------------------------------------------

/** The corpus as the freshness audit reads it: a record by id, and the paper records. */
export type FreshnessCorpus = {
  get(id: string): unknown;
  kind(kind: "paper"): readonly unknown[];
};

export type TrialFreshness = {
  trial: string;
  /** The latest cut the graph cites for this trial: a result that supersedes an earlier one and is not superseded. */
  latest: string;
  latestYear?: number;
  /** The corpus paper record of the latest cut, when the corpus has one. */
  latestPaper?: string;
  /** The earlier cuts the latest one replaces, nearest first. */
  earlier: string[];
  /**
   * stale-figures: the record's `result` prints a figure only an earlier cut reported. missing-head-paper: the record's
   * `keyPapers` does not list the paper of the latest cut (or the corpus has no record of that paper).
   */
  status: "stale-figures" | "missing-head-paper";
  /** On a stale-figures row: every stale figure came from a cut at another fixed landmark than the latest cut's. */
  acrossLandmark?: boolean;
  detail: string;
};

/** The figures a reader would quote from a result: the estimate or each group's rate, median or mean, and a difference. */
export function headlineNumbers(r: PaperResult): number[] {
  const x = r as Record<string, unknown>;
  const out: number[] = [];
  if (typeof x.estimate === "number") out.push(x.estimate);
  for (const gr of (Array.isArray(x.groups) ? x.groups : []) as Record<string, unknown>[]) {
    for (const k of ["percent", "proportion", "median", "mean", "estimatedPercent"]) if (typeof gr?.[k] === "number") out.push(gr[k] as number);
  }
  const diff = x.difference as Record<string, unknown> | undefined;
  if (typeof diff?.percentagePoints === "number") out.push(diff.percentagePoints);
  return out;
}

function numbersIn(text: string): Set<number> {
  const out = new Set<number>();
  for (const m of text.replace(/(\d),(?=\d{3}\b)/g, "$1").matchAll(/\d+(?:\.\d+)?/g)) out.add(Number(m[0]));
  return out;
}

const supersedesOf = (g: ArgumentGraph, rid: string) => (g.results.get(rid)?.result as { supersedes?: unknown } | undefined)?.supersedes as string | undefined;
const cohortOf = (g: ArgumentGraph, rid: string) => (g.results.get(rid)?.result as { cohort?: unknown } | undefined)?.cohort as string | undefined;
const trialsOf = (g: ArgumentGraph, rid: string): string[] => {
  const c = cohortOf(g, rid);
  return c ? [...new Set(g.cohortChain(c).map(x => g.cohorts.get(x)?.trial).filter((t): t is string => Boolean(t)))] : [];
};
/** The latest cut of a result's chain: follow `supersededBy` to its end, stopping on a cycle. */
function headOf(g: ArgumentGraph, rid: string): string {
  const seen = new Set([rid]);
  let cur = rid;
  for (let next = g.supersededBy(cur); next && !seen.has(next); next = g.supersededBy(cur)) { seen.add(next); cur = next; }
  return cur;
}

/**
 * Corpus trial records that trail the latest data cut the argument graph cites, read from their content.
 *
 * A record is reported when its `result` prints a figure that only an earlier cut reported (a figure the latest cut
 * also reports is not evidence of staleness), or when its `keyPapers` does not list the paper of the latest cut. The
 * year a record says it was reported is not read: a record can be old and current, or new and stale. A record that
 * prints no figure at all is not reported for that alone; its papers say where the figures are.
 */
export function auditTrialFreshness(g: ArgumentGraph, corpus: FreshnessCorpus): TrialFreshness[] {
  const paperByPmid = new Map<string, { id: string; year?: number }>();
  for (const p of corpus.kind("paper") as { id: string; pmid?: string; pubmedIndex?: { pmid?: string }; year?: number }[]) {
    const pmid = p.pmid ?? p.pubmedIndex?.pmid;
    if (pmid) paperByPmid.set(pmid, { id: p.id, year: p.year });
  }
  const out: TrialFreshness[] = [];
  const seen = new Set<string>();
  for (const [rid, cited] of g.results) {
    if (typeof supersedesOf(g, rid) !== "string" || g.supersededBy(rid)) continue;
    const trials = trialsOf(g, rid);
    if (!trials.length) continue;
    const earlier: string[] = [];
    for (let e = supersedesOf(g, rid); e && e !== rid && !earlier.includes(e); e = supersedesOf(g, e)) earlier.push(e);
    const latestNumbers = new Set([...headlineNumbers(cited.result)]);
    const same = (a: number, b: number) => Math.abs(a - b) < 1e-9;
    const only = (e: string) => {
      const er = g.results.get(e)?.result;
      return er ? headlineNumbers(er).filter(n => ![...latestNumbers].some(m => same(m, n))) : [];
    };
    const paper = paperByPmid.get(cited.pmid);
    // An earlier cut that read another landmark is another estimate, not an older one of this. Its figures are still
    // reported (a 3-year figure the later paper re-estimated is stale), but the row says when every stale figure came
    // from another landmark, so a reader can tell a re-estimate from a different question.
    const headLandmark = landmarkOf(cited.result);
    const otherLandmark = (e: string) => { const a = landmarkOf(g.results.get(e)?.result); return a !== undefined && headLandmark !== undefined && a !== headLandmark; };
    for (const trial of trials) {
      if (seen.has(`${trial}/${rid}`)) continue;
      seen.add(`${trial}/${rid}`);
      const record = corpus.get(trial) as { kind?: string; result?: string; keyPapers?: string[] } | undefined;
      if (!record || record.kind !== "trial") continue;
      const stated = numbersIn(record.result ?? "");
      const staleCuts = earlier.map(e => ({ e, n: only(e).filter(n => [...stated].some(s => same(s, n))) })).filter(x => x.n.length);
      const base = { trial, latest: rid, latestYear: paper?.year, latestPaper: paper?.id, earlier };
      if (staleCuts.length) {
        const acrossLandmark = staleCuts.every(x => otherLandmark(x.e));
        out.push({ ...base, status: "stale-figures", acrossLandmark, detail: `result prints ${staleCuts.map(x => `${x.n.join(", ")} from ${x.e}`).join("; ")}, not the latest cut ${rid}${acrossLandmark ? ` (every one from another landmark than ${headLandmark})` : ""}` });
      }
      if (!paper || !(record.keyPapers ?? []).includes(paper.id)) {
        out.push({ ...base, status: "missing-head-paper", detail: paper ? `keyPapers does not list ${paper.id}, the paper of ${rid}` : `the corpus has no paper record for PMID ${cited.pmid}, the paper of ${rid}` });
      }
    }
  }
  return out.sort((a, b) => a.trial.localeCompare(b.trial) || a.latest.localeCompare(b.latest) || a.status.localeCompare(b.status));
}

export type SupersessionAudit = {
  /** `supersedes` edges among the graph's results. */
  edges: number;
  /** Results that supersede an earlier cut and are not superseded: the latest cut of each chain. */
  heads: string[];
  /** Chains that return to themselves. */
  cycles: string[][];
  /** Earlier cuts that more than one later result claims to replace. `supersededBy` would keep only one of them. */
  branches: { earlier: string; later: string[] }[];
  /** Edges between results whose cohorts are neither the same nor nested: a later cut of a different population. */
  cohortMismatches: { earlier: string; later: string; detail: string }[];
  /** Lines citing an earlier cut with no `superseded` note saying why the earlier cut is still cited. */
  unnotedCitations: { claim: string; result: string; head: string }[];
  /**
   * Edges whose two results read different fixed landmarks (a 3-year rate followed by a 5-year rate). The landmark is
   * part of the estimand: the later cut adds an estimate and does not replace the earlier one's, so the earlier figure
   * is not stale (`auditTrialFreshness`) and an input carried by it is not out of date (`inputStanding`).
   */
  landmarkMismatches: { earlier: string; later: string; earlierLandmark: string; laterLandmark: string }[];
  /**
   * Edges whose two results were read by different assessors: a primary analysis by blinded independent central review
   * followed by a later cut read by the investigators (CROWN). The later cut changes the estimand as well as the date:
   * it is a later look at a differently measured endpoint, and the earlier reading is not stale for that alone.
   */
  assessorMismatches: { earlier: string; later: string; earlierAssessor: string; laterAssessor: string }[];
};

/**
 * Every `supersedes` edge in the graph, held to what a chain of data cuts must be: acyclic, unbranched (one later cut
 * per earlier one), within one cohort (the same cohort or one nested in the other), and cited honestly (a line still
 * citing an earlier cut says why, in a `superseded` note).
 */
export function auditSupersession(g: ArgumentGraph): SupersessionAudit {
  const later = new Map<string, string[]>();
  let edges = 0;
  for (const rid of g.results.keys()) {
    const e = supersedesOf(g, rid);
    if (typeof e !== "string") continue;
    edges++;
    later.set(e, [...(later.get(e) ?? []), rid]);
  }
  const branches = [...later].filter(([, l]) => l.length > 1).map(([earlier, l]) => ({ earlier, later: [...l].sort() }));
  const cycles: string[][] = [];
  const cycleKeys = new Set<string>();
  for (const start of g.results.keys()) {
    const path = [start];
    for (let next = supersedesOf(g, start); next; next = supersedesOf(g, path[path.length - 1])) {
      const at = path.indexOf(next);
      if (at >= 0) {
        const cycle = path.slice(at);
        const key = [...cycle].sort().join(",");
        if (!cycleKeys.has(key)) { cycleKeys.add(key); cycles.push(cycle); }
        break;
      }
      path.push(next);
    }
  }
  const cohortMismatches: SupersessionAudit["cohortMismatches"] = [];
  for (const [earlier, ls] of later) {
    for (const l of ls) {
      const ce = cohortOf(g, earlier), cl = cohortOf(g, l);
      const nested = ce !== undefined && cl !== undefined && (ce === cl || g.cohortChain(ce).includes(cl) || g.cohortChain(cl).includes(ce));
      if (!nested) cohortMismatches.push({ earlier, later: l, detail: `${earlier} counts ${ce ?? "an unrecorded cohort"}, ${l} counts ${cl ?? "an unrecorded cohort"}` });
    }
  }
  const unnotedCitations: SupersessionAudit["unnotedCitations"] = [];
  for (const c of g.claims.values()) {
    for (const l of c.evidence) {
      if (!l.result || !later.has(l.result) || l.applicability.superseded !== undefined) continue;
      unnotedCitations.push({ claim: c.id, result: l.result, head: headOf(g, l.result) });
    }
  }
  const heads = [...g.results.keys()].filter(r => typeof supersedesOf(g, r) === "string" && !later.has(r)).sort();
  const landmarkMismatches: SupersessionAudit["landmarkMismatches"] = [];
  for (const [earlier, ls] of later) for (const l of ls) {
    const a = landmarkOf(g.results.get(earlier)?.result), b = landmarkOf(g.results.get(l)?.result);
    if (a !== undefined && b !== undefined && a !== b) landmarkMismatches.push({ earlier, later: l, earlierLandmark: a, laterLandmark: b });
  }
  landmarkMismatches.sort((x, y) => x.earlier.localeCompare(y.earlier));
  const assessorMismatches: SupersessionAudit["assessorMismatches"] = [];
  for (const [earlier, ls] of later) for (const l of ls) {
    const a = assessorOf(g.results.get(earlier)?.result), b = assessorOf(g.results.get(l)?.result);
    if (a !== undefined && b !== undefined && a !== b) assessorMismatches.push({ earlier, later: l, earlierAssessor: a, laterAssessor: b });
  }
  assessorMismatches.sort((x, y) => x.earlier.localeCompare(y.earlier));
  return { edges, heads, cycles, branches, cohortMismatches, unnotedCitations, landmarkMismatches, assessorMismatches };
}

export type CrossTrialStaleness = { claim: string; result: string; head: string; trials: string[]; direction: EvidenceLine["direction"] };

/**
 * Claims that weigh several trials against each other and cite one of them at an earlier cut. A claim that sets
 * OlympiA's 2021 overall survival beside monarchE's latest cut compares a trial at an early look with one at a mature
 * one; the chain audit sees only that an earlier cut is cited, not that the comparison is uneven. Reported when the
 * claim's results come from two or more trials, a cited result is superseded, and its latest cut is not cited.
 */
export function auditCrossTrialFreshness(g: ArgumentGraph): CrossTrialStaleness[] {
  const out: CrossTrialStaleness[] = [];
  for (const c of g.claims.values()) {
    const lines = c.evidence.filter(l => l.result && g.results.has(l.result));
    const trials = [...new Set(lines.flatMap(l => trialsOf(g, l.result!)))].sort();
    if (trials.length < 2) continue;
    const cited = new Set(lines.map(l => l.result!));
    for (const l of lines) {
      if (!g.supersededBy(l.result!)) continue;
      const head = headOf(g, l.result!);
      if (cited.has(head)) continue;
      out.push({ claim: c.id, result: l.result!, head, trials, direction: l.direction });
    }
  }
  return out;
}

export type ClosureGap = {
  kind?: "stratum";
  claim: string;
  /** The positive line whose trial holds the stratum. */
  cited: string;
  /** The uncited stratum: same trial, endpoint, measure and arms; its interval includes no effect. */
  stratum: string;
  trials: string[];
  interval: { lower: number; upper: number };
};

type Ratio = { kind?: string; measure?: string; groupBasis?: string; subgroup?: unknown; endpoint?: string; confidenceInterval?: { lower: number; upper: number } };

/**
 * An interaction test a subgroup claim leaves out: the test, under the subgroup line's own root cohort and endpoint,
 * of whether the effect differs across the subgroups. A claim resting on one subgroup's effect, without the test that
 * says whether that subgroup differs from the rest, shows the subgroup and not whether it is different.
 */
export type InteractionClosureGap = {
  kind: "interaction";
  claim: string;
  /** The subgroup line the test belongs to. */
  cited: string;
  /** The uncited interaction test. */
  interaction: string;
  significant: boolean;
};

/**
 * The strata a positive effect claim leaves out. A claim that a drug lowered the hazard, citing a trial's whole
 * population, is closed under its trial only if the trial's published strata whose intervals include no effect are
 * cited too, for or against; otherwise the page shows the benefit and not where it was not seen. Reported for every
 * effect claim with a supporting ratio whose interval lies below 1, and every result of the same trial (by the cohort
 * registry), endpoint, measure and arms that is a subgroup, is the latest cut of its chain, has an interval crossing 1,
 * is typed with a population lying within the positive line's, and is not cited by the claim.
 */
export function citeClosure(g: ArgumentGraph): ClosureGap[];
export function citeClosure(g: ArgumentGraph, options: { interactions: true }): (ClosureGap | InteractionClosureGap)[];
export function citeClosure(g: ArgumentGraph, options: { interactions?: boolean } = {}): (ClosureGap | InteractionClosureGap)[] {
  const strata = strataClosure(g);
  return options.interactions ? [...strata, ...interactionClosure(g)] : strata;
}

/**
 * Uncited interaction tests of every supporting subgroup line of an effect claim, matched by `interactionTestsFor`: the
 * same root cohort, not the same trial page, so ICON7's high-risk line is never paired with a GOG-0218 test.
 */
export function interactionClosure(g: ArgumentGraph): InteractionClosureGap[] {
  const out: InteractionClosureGap[] = [];
  for (const c of g.claims.values()) {
    if (c.kind !== "effect") continue;
    const cited = new Set(c.evidence.flatMap(l => (l.result ? [l.result] : [])));
    const seen = new Set<string>();
    for (const l of c.evidence) {
      if (l.direction !== "supports" || !l.result) continue;
      for (const t of g.interactionTestsFor(l.result)) {
        if (cited.has(t) || seen.has(t)) continue;
        seen.add(t);
        out.push({ kind: "interaction", claim: c.id, cited: l.result, interaction: t, significant: interactionSignificant(g.results.get(t)!.result) });
      }
    }
  }
  return out;
}

function strataClosure(g: ArgumentGraph): ClosureGap[] {
  const byTrial = new Map<string, string[]>();
  for (const rid of g.results.keys()) for (const t of trialsOf(g, rid)) byTrial.set(t, [...(byTrial.get(t) ?? []), rid]);
  const ratio = (rid: string) => g.results.get(rid)?.result as Ratio | undefined;
  const endpointOf = (rid: string) => g.bindings.get(rid)?.endpoint ?? ratio(rid)?.endpoint?.toLowerCase().trim();
  const arms = (rid: string) => {
    const b = g.bindings.get(rid);
    if (!b) return;
    const { intervention, comparator } = armsOf(b);
    return `${intervention.map(interventionKey).sort().join("+")}|${comparator.map(interventionKey).sort().join("+")}`;
  };
  const out: ClosureGap[] = [];
  for (const c of g.claims.values()) {
    if (c.kind !== "effect") continue;
    const cited = new Set(c.evidence.flatMap(l => (l.result ? [l.result] : [])));
    const seen = new Set<string>();
    for (const l of c.evidence) {
      if (l.direction !== "supports" || !l.result) continue;
      const p = ratio(l.result);
      if (p?.kind !== "relative-effect" || !p.confidenceInterval || p.confidenceInterval.upper >= 1) continue;
      const trials = trialsOf(g, l.result);
      for (const s of new Set(trials.flatMap(t => byTrial.get(t) ?? []))) {
        if (cited.has(s) || seen.has(s) || g.supersededBy(s)) continue;
        const r = ratio(s);
        if (r?.kind !== "relative-effect" || r.measure !== p.measure || r.groupBasis !== "assigned-treatment" || !r.subgroup) continue;
        const ci = r.confidenceInterval;
        if (!ci || !(ci.lower < 1 && ci.upper > 1)) continue;
        if (endpointOf(s) !== endpointOf(l.result)) continue;
        const as = arms(s), ap = arms(l.result);
        if (as !== undefined && ap !== undefined && as !== ap) continue;
        // A stratum is a subgroup of the people the positive line counted: its population lies within that line's.
        // A broader or sideways population (the trial's all-comers beside a PD-L1 50% line) is not one of its strata.
        const pop = g.bindings.get(s)?.population, citedPop = g.bindings.get(l.result)?.population;
        if (!pop || !citedPop || !within(pop, citedPop, g.cancerParents)) continue;
        seen.add(s);
        out.push({ claim: c.id, cited: l.result, stratum: s, trials: trials.filter(t => trialsOf(g, s).includes(t)), interval: { lower: ci.lower, upper: ci.upper } });
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// SURROGATES
// ---------------------------------------------------------------------------------------------------------------------

/** Endpoints that are the outcome itself for a person: death from any cause or from the cancer. */
const HARD_ENDPOINTS = new Set(["overall-survival", "breast-cancer-mortality", "prostate-cancer-mortality", "disease-specific-survival"]);

export type SurrogateClosureGap = {
  model: string;
  option: string;
  /** The argument for the option measured on an endpoint short of survival. */
  claim: string;
  endpoint: string;
  /** Survival claims of the graph on the same cancer, treatments and people that the option does not cite. */
  survivalClaims: string[];
};

/**
 * Options argued for on an endpoint short of survival (progression, response, PSA, pCR) when the graph holds a
 * survival claim on the same cancer, the same treatments compared and overlapping people that the option cites neither
 * for nor against. A surrogate stands for survival; when survival was measured, the option shows it.
 *
 * An uncited survival claim is not a gap when the option already shows what it rests on, and only then:
 *
 *   - every result it cites is cited, itself or as a later cut, by a survival claim the option does cite; or
 *   - for each group of eligible people it speaks for, the option cites a survival claim on the same comparison that
 *     speaks for all of that group, drawn from the same studies.
 *
 * A survival claim on another comparison of the trial (ELEVATE-TN against chlorambucil beside the question of adding
 * obinutuzumab to acalabrutinib), on other people (a brain-metastasis subgroup beside people without one) or from
 * another study that shares a corpus page or some patients (ICON7 beside GOG-0218) shows something else, and the gap
 * stays open.
 */
export function surrogateClosure(g: ArgumentGraph, models: readonly DecisionModel[]): SurrogateClosureGap[] {
  const out: SurrogateClosureGap[] = [];
  const resultsOf = (c: Claim) => c.evidence.flatMap(l => l.result ? [l.result] : []);
  const comparisonOf = (c: Claim) => `${keySet(c.intervention)}|${keySet(c.comparator)}`;
  const survival = new Map<string, Claim[]>();
  for (const c of g.claims.values()) {
    if (c.kind !== "effect" || !c.outcome || !HARD_ENDPOINTS.has(c.outcome.endpoint) || !c.evidence.some(l => l.result)) continue;
    const k = comparisonOf(c);
    survival.set(k, [...(survival.get(k) ?? []), c]);
  }
  const coveredResults = (ids: Iterable<string>) => {
    const seen = new Set<string>();
    const stack = [...ids];
    while (stack.length) {
      const id = stack.pop()!;
      if (seen.has(id)) continue;
      seen.add(id);
      const entry = g.results.get(id)?.result;
      const earlier = entry && "supersedes" in entry ? entry.supersedes : undefined;
      if (typeof earlier === "string") stack.push(earlier);
    }
    return seen;
  };
  /**
   * Whether two results come from one study: one paper, one cohort or a cohort inside the other, or one corpus trial
   * under a shared root cohort. A trial page alone is not enough, since one page can hold two trials, and neither is a
   * declared overlap, which says two studies share some patients and not that they are one study.
   */
  const sameStudy = (a: string, b: string) => {
    if (a === b) return true;
    const pa = g.results.get(a)?.pmid, pb = g.results.get(b)?.pmid;
    if (pa && pa === pb) return true;
    const ca = cohortOf(g, a), cb = cohortOf(g, b);
    if (!ca || !cb) return false;
    if (g.cohortChain(ca).includes(cb) || g.cohortChain(cb).includes(ca)) return true;
    const tb = trialsOf(g, b);
    if (!trialsOf(g, a).some(t => tb.includes(t))) return false;
    const rb = g.rootCohorts(cb);
    return g.rootCohorts(ca).some(r => rb.includes(r));
  };
  for (const m of models) for (const o of m.options) {
    const cited = new Set([...o.argumentsFor, ...o.argumentsAgainst].map(a => a.claim));
    const citedHard = [...cited].map(id => g.claims.get(id)).filter((c): c is Claim => Boolean(c?.outcome && HARD_ENDPOINTS.has(c.outcome.endpoint)));
    const shown = coveredResults(citedHard.flatMap(resultsOf));
    const branches = optionSituations(o);
    for (const a of o.argumentsFor) {
      const c = g.claims.get(a.claim);
      if (!c || c.kind !== "effect" || !c.outcome || HARD_ENDPOINTS.has(c.outcome.endpoint) || !c.intervention.length) continue;
      const comparison = comparisonOf(c);
      const candidates = (survival.get(comparison) ?? []).filter(s => !cited.has(s.id)
        && cancerRelation(s.situation.cancer, c.situation.cancer, g.cancerParents) !== "differs" && speaksFor(g, s.situation, c.situation));
      if (!candidates.length) continue;
      // The eligible people the surrogate argument is about, one group per branch of the option.
      const settings = branches.flatMap(b => { const x = meetSituations(b, c.situation, g.cancerParents); return x ? [x] : []; });
      const sameComparison = citedHard.filter(x => comparisonOf(x) === comparison).map(x => ({ situation: x.situation, results: [...coveredResults(resultsOf(x))] }));
      const os = candidates.filter(s => {
        const results = resultsOf(s);
        if (results.every(r => shown.has(r))) return false;
        const people = settings.flatMap(st => { const y = meetSituations(st, s.situation, g.cancerParents); return y ? [y] : []; });
        const showsFor = (y: Situation) => sameComparison.some(x => within(y, x.situation, g.cancerParents)
          && results.every(r => shown.has(r) || x.results.some(q => sameStudy(q, r))));
        return !(people.length && people.every(showsFor));
      }).map(s => s.id);
      if (os.length) out.push({ model: m.id, option: o.id, claim: c.id, endpoint: c.outcome.endpoint, survivalClaims: os.sort() });
    }
  }
  return out;
}
