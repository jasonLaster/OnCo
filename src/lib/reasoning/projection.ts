import type { ArgumentGraph, Claim, Defeater, SafetyProfile } from "./argument";
import { trusted, type Rule } from "./criterion";
import type { DecisionModel } from "./decision";
import { interventionDrugs, interventionKey } from "./intervention";
import { resolutionStandings, whatIfResolved } from "./reasoner";
import type { GradeDomain, GradeEntry, GradeTier, GradedArgument, OptionComparison, OptionPair, ResolutionTarget, SetAsideDoubt, TolerabilityAssessment, TrialCaveat } from "./reasoner";
import type { ClaimKindName, DefeaterKindName, GradeDomainName, ReasoningTier } from "./reasoning-labels";
import { REASONING_TIERS } from "./reasoning-labels";
import { describeSituation, situationBranches, type Situation } from "./situation";
import { resolveCohortTrialIds } from "./trial-eligibility";
import { trialsOfResult } from "./trial-outcomes";

/**
 * THE CLAIM PROJECTION KERNEL: what a reader is shown about one claim or one decision model, computed in one place.
 *
 * Four surfaces print the argument graph: the reasoning API (/reasoning/ and the WebMCP tools, api-export.ts), the
 * evidence-standing section of a record page (entity-views.ts), the compiled decision aids and Ask. Each used to grade
 * the claim, filter its ledger to the steps that lowered it, collect its open defeaters, its ongoing trials, its cited
 * papers and its superseded cuts for itself, and two of them disagreed on what "open defeaters" meant. Here each of those
 * is computed once per claim per graph, with the two readings of "open defeaters" named apart, and the surfaces pick
 * the fields they print. Nothing here grades anything itself: the tier and the ledger are the reasoner's.
 *
 * Projections are cached per graph. A graph handed in by a probe (an edited copy) gets its own cache, and a graph whose
 * defeater list has grown since a claim was projected is projected again, as `ArgumentGraph.defeatersOn` re-indexes.
 */

// The labels file is browser-safe and cannot import the engine's types; these fail the typecheck when the two drift.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const sameTiers: Same<GradeTier, ReasoningTier> = true;
const sameDomains: Same<GradeDomain, GradeDomainName> = true;
const sameKinds: Same<Claim["kind"], ClaimKindName> = true;
const sameDefeaters: Same<Defeater["kind"], DefeaterKindName> = true;
void [sameTiers, sameDomains, sameKinds, sameDefeaters];

export type TierCounts = Record<GradeTier, number>;
export const emptyTierCounts = (): TierCounts => Object.fromEntries(REASONING_TIERS.map(t => [t, 0])) as TierCounts;

/** One ledger entry as a reader sees it: no `basis` or `causes` keys, which are for the engine. */
export type LedgerStep = { domain: GradeEntry["domain"]; steps: number; reason: string; status?: GradeEntry["status"] };

export type DefeaterRef = { id: string; kind: Defeater["kind"]; statement: string };

/** Each earlier cut a claim cites whose latest cut it does not cite. */
export type SupersededCut = { earlier: string; latest: string };

export type ClaimProjection = {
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
  /** Every ledger entry of the grade. */
  ledger: LedgerStep[];
  /** The entries that lowered the claim: `steps > 0`. */
  downgrades: LedgerStep[];
  /** Open defeaters aimed at this claim, or at a result it cites. */
  openDefeaters: DefeaterRef[];
  /** Open defeater ids on this claim or on any claim it rests on, transitively: what an answer would have to settle. */
  openDefeatersWithPremises: string[];
  /** Doubts on the claim and its premises, stated defeaters and the engine's own, by status. */
  openDoubts: number;
  acceptedDoubts: number;
  /** Registry ids of trials still running that a search for this claim found. */
  ongoingTrials: string[];
  /** Corpus trial ids the claim's cited results belong to, sorted. */
  trials: string[];
  /** Drug ids of the intervention the claim is about. */
  drugs: string[];
  /** PubMed ids of the cited results, in citation order. */
  citedPmids: string[];
  premises: string[];
  /** The earlier cuts it cites whose latest it does not; empty when none. */
  supersededByCuts: SupersededCut[];
  /** True when every supporting result is such an earlier cut: the claim rests only on replaced figures. */
  supersededOnly: boolean;
  /** Optional Q4 safety profile when present on a `kind: "safety"` claim. */
  safetyProfile?: SafetyProfile;
};

type GraphCache = {
  defeaters: number;
  claims: Map<string, ClaimProjection>;
  /** By model object, not id: a probe's edited copy of a model is a different object with the same id. */
  models: Map<DecisionModel, ModelOverview>;
  questions: Map<DecisionModel, ResolutionTarget[]>;
  standings?: ReturnType<typeof resolutionStandings>;
};
const caches = new WeakMap<ArgumentGraph, GraphCache>();

function cacheOf(g: ArgumentGraph): GraphCache {
  let c = caches.get(g);
  if (!c || c.defeaters !== g.defeaters.length) caches.set(g, (c = { defeaters: g.defeaters.length, claims: new Map(), models: new Map(), questions: new Map() }));
  return c;
}

const uniq = <T>(xs: Iterable<T>): T[] => [...new Set(xs)];

export const ledgerStep = (e: GradeEntry): LedgerStep => ({ domain: e.domain, steps: e.steps, reason: e.reason, ...(e.status ? { status: e.status } : {}) });

/** The latest cut of a result's chain, stopping on a cycle. */
export function latestCut(g: ArgumentGraph, resultId: string): string {
  const seen = new Set([resultId]);
  let cur = resultId;
  for (let next = g.supersededBy(cur); next && !seen.has(next); next = g.supersededBy(cur)) { seen.add(next); cur = next; }
  return cur;
}

/** The earlier cuts a claim cites whose latest cut it does not, and whether those are all its support rests on. */
export function supersededCutsOf(g: ArgumentGraph, c: Claim): { supersededByCuts: SupersededCut[]; supersededOnly: boolean } {
  const cited = new Set(c.evidence.flatMap(l => (l.result ? [l.result] : [])));
  const rows = new Map<string, SupersededCut>();
  for (const l of c.evidence) {
    if (!l.result || !g.supersededBy(l.result)) continue;
    const latest = latestCut(g, l.result);
    if (!cited.has(latest)) rows.set(l.result, { earlier: l.result, latest });
  }
  if (!rows.size) return { supersededByCuts: [], supersededOnly: false };
  const supporting = uniq(c.evidence.filter(l => l.direction === "supports" && l.result && g.results.has(l.result)).map(l => l.result!));
  return {
    supersededByCuts: [...rows.values()].sort((a, b) => a.earlier.localeCompare(b.earlier)),
    supersededOnly: supporting.length > 0 && supporting.every(rid => rows.has(rid)),
  };
}

/** Everything a surface prints about one claim. Throws on an id the graph does not hold, as `gradeClaim` does. */
export function projectClaim(g: ArgumentGraph, claimId: string): ClaimProjection {
  const cache = cacheOf(g);
  const hit = cache.claims.get(claimId);
  if (hit) return hit;
  const c = g.claims.get(claimId);
  if (!c) throw new Error(`No claim ${claimId}`);
  const grade = g.gradeClaim(claimId);
  const standing = g.standing(claimId);
  const ledger = grade.ledger.map(ledgerStep);
  const p: ClaimProjection = {
    id: c.id, kind: c.kind, statement: c.statement, cancer: c.situation.cancer, endpoint: c.outcome?.endpoint,
    tier: grade.tier, start: grade.start, independentCohorts: grade.independentCohorts,
    ledger, downgrades: ledger.filter(e => e.steps > 0),
    openDefeaters: g.defeatersOn(c.id).filter(d => d.status === "open").map(d => ({ id: d.id, kind: d.kind, statement: d.statement })),
    openDefeatersWithPremises: uniq([c.id, ...g.premisesOf(c.id)].flatMap(x => g.defeatersOn(x).filter(d => d.status === "open").map(d => d.id))),
    openDoubts: standing.own.open + standing.inherited.open,
    acceptedDoubts: standing.own.residual + standing.inherited.residual,
    ongoingTrials: uniq(c.searches.flatMap(s => s.ongoingTrials ?? [])),
    trials: uniq(c.evidence.flatMap(l => (l.result ? trialsOfResult(g, l.result) : []))).sort(),
    drugs: interventionDrugs(c.intervention),
    citedPmids: uniq(c.evidence.flatMap(l => (l.result && g.results.get(l.result) ? [g.results.get(l.result)!.pmid] : []))),
    premises: c.premises,
    ...supersededCutsOf(g, c),
    ...(c.safetyProfile ? { safetyProfile: c.safetyProfile } : {}),
  };
  cache.claims.set(claimId, p);
  return p;
}

// ---------------------------------------------------------------------------------------------------------------------
// DECISION MODELS
// ---------------------------------------------------------------------------------------------------------------------

/** One graded argument for or against an option, with the claim's own sentence and the steps that lowered it. */
export type ArgumentProjection = {
  claim: string;
  summary: string;
  statement: string;
  tier: GradeTier;
  downgrades: LedgerStep[];
  openDoubts: number;
  independentCohorts: number;
};

export type OptionProjection = {
  id: string;
  label: string;
  /** The option's eligibility branches, typed, and one line describing each. */
  branches: Situation[];
  appliesTo: string[];
  intervention: string[];
  drugs: string[];
  requiresPrior: string[];
  conflictsWith: string[];
  eligibility: OptionComparison["eligibility"];
  missingDimensions: string[];
  benefitVerdict?: OptionComparison["benefitVerdict"];
  verdict: OptionComparison["verdict"];
  outcomeGrades?: OptionComparison["outcomeGrades"];
  outcomeLabel?: string;
  survivalGuard?: OptionComparison["survivalGuard"];
  harmUncertain?: boolean;
  safetyGapNotes?: string[];
  housekeepingNotes?: string[];
  strongestFor: GradeTier;
  strongestAgainst: GradeTier;
  independentCohorts: number;
  argumentsFor: ArgumentProjection[];
  argumentsAgainst: ArgumentProjection[];
  uncertainties: OptionComparison["uncertainties"];
  openDefeaters: { id: string; kind: string; statement: string; appliesWhen?: Rule }[];
  setAsideDoubts?: SetAsideDoubt[];
  /** Checked trial entry rules on linked supporting trials for client-side Q2 caveat evaluation. */
  trialRules?: Rule[];
  /** Q2 advisory trial entry-rule caveats pre-evaluated at the model situation. */
  trialCaveats?: TrialCaveat[];
  /** Q4 orthogonal tolerability and safety assessment when safety profiles are present. */
  tolerability?: TolerabilityAssessment;
  dominatedBy: string[];
};

export type ModelOverview = {
  id: string;
  title: string;
  cancer: string;
  situation: Situation;
  situationText: string;
  /** Options as the engine compared them at the model's own situation, never a person's. */
  options: OptionProjection[];
  ranking: string[];
  pairs: OptionPair[];
  /** Tiers of every argument for and against, counted once per appearance. */
  tiers: TierCounts;
  /** Claims the options cite for, against or as unanswered questions, in first-cited order. */
  citedClaims: string[];
  drugs: string[];
};

/** What a model's options cite and offer, read from the model alone: no grading. */
export function modelCitations(m: DecisionModel): { claims: string[]; drugs: string[] } {
  return {
    claims: uniq(m.options.flatMap(o => [...o.argumentsFor, ...o.argumentsAgainst].map(a => a.claim).concat(o.uncertainties))),
    drugs: uniq(m.options.flatMap(o => interventionDrugs(o.intervention))),
  };
}

function projectArgument(g: ArgumentGraph, a: GradedArgument): ArgumentProjection {
  const c = g.claims.has(a.claim) ? projectClaim(g, a.claim) : undefined;
  return {
    claim: a.claim, summary: a.summary, statement: c?.statement ?? "", tier: a.tier,
    downgrades: c?.downgrades ?? [], openDoubts: a.openDoubts, independentCohorts: a.independentCohorts,
  };
}

/** A decision model compared at its own situation: options with their graded arguments, ranking and pairs. */
export function projectModelOverview(g: ArgumentGraph, m: DecisionModel): ModelOverview {
  const cache = cacheOf(g);
  const hit = cache.models.get(m);
  if (hit) return hit;
  const cmp = g.compareOptions(m, m.situation);
  const byId = new Map(m.options.map(o => [o.id, o]));
  const tiers = emptyTierCounts();
  const defeaters = new Map<string, Defeater>();
  for (const d of g.defeaters) if (!defeaters.has(d.id)) defeaters.set(d.id, d);
  const options: OptionProjection[] = cmp.options.map(o => {
    const src = byId.get(o.id)!;
    const branches = situationBranches(src.appliesTo);
    const argumentsFor = o.for.map(a => projectArgument(g, a));
    const argumentsAgainst = o.against.map(a => projectArgument(g, a));
    for (const a of [...argumentsFor, ...argumentsAgainst]) tiers[a.tier]++;
    const trialRules: Rule[] = [];
    if (g.trialRules.size > 0) {
      const linkedTrialSet = new Set<string>();
      for (const a of argumentsFor) {
        const claim = g.claims.get(a.claim);
        if (!claim) continue;
        for (const t of projectClaim(g, a.claim).trials) linkedTrialSet.add(t);
        for (const line of claim.evidence) {
          if (!line.result) continue;
          const cohort = (g.results.get(line.result)?.result as { cohort?: string } | undefined)?.cohort;
          if (!cohort) continue;
          const chain = g.cohortChain(cohort);
          for (const cId of chain) {
            const tId = g.cohorts.get(cId)?.trial;
            if (tId) {
              for (const resolvedId of resolveCohortTrialIds(chain, tId)) linkedTrialSet.add(resolvedId);
            }
          }
        }
      }
      const linkedTrials = [...linkedTrialSet].sort();
      const seenRuleIds = new Set<string>();
      for (const trialId of linkedTrials) {
        for (const r of g.trialRulesFor(trialId)) {
          if (!trusted(r) || seenRuleIds.has(r.id)) continue;
          seenRuleIds.add(r.id);
          trialRules.push(r);
        }
      }
    }
    return {
      id: o.id, label: o.label, branches, appliesTo: branches.map(b => describeSituation(b)),
      intervention: src.intervention.map(interventionKey), drugs: interventionDrugs(src.intervention),
      requiresPrior: src.requiresPrior, conflictsWith: src.conflictsWith,
      eligibility: o.eligibility, missingDimensions: o.missingDimensions, benefitVerdict: o.benefitVerdict, verdict: o.verdict,
      outcomeGrades: o.outcomeGrades, outcomeLabel: o.outcomeLabel,
      ...(o.survivalGuard.triggered ? { survivalGuard: o.survivalGuard } : {}),
      ...(o.harmUncertain ? { harmUncertain: true } : {}),
      ...(o.safetyGapNotes.length ? { safetyGapNotes: o.safetyGapNotes } : {}),
      ...(o.housekeepingNotes.length ? { housekeepingNotes: o.housekeepingNotes } : {}),
      strongestFor: o.strongestFor, strongestAgainst: o.strongestAgainst, independentCohorts: o.independentCohorts,
      argumentsFor, argumentsAgainst, uncertainties: o.uncertainties,
      openDefeaters: o.openDefeaters.map(id => {
        const d = defeaters.get(id);
        return { id, kind: d?.kind ?? "", statement: d?.statement ?? "", ...(d?.appliesWhen ? { appliesWhen: d.appliesWhen } : {}) };
      }),
      ...(o.setAsideDoubts.length ? { setAsideDoubts: o.setAsideDoubts } : {}),
      ...(trialRules.length ? { trialRules } : {}),
      ...(o.trialCaveats.length ? { trialCaveats: o.trialCaveats } : {}),
      ...(o.tolerability.standing !== "unmeasured" || o.tolerability.quotedClaims.length ? { tolerability: o.tolerability } : {}),
      dominatedBy: o.dominatedBy,
    };
  });
  const cited = modelCitations(m);
  const overview: ModelOverview = {
    id: m.id, title: m.title, cancer: m.situation.cancer, situation: m.situation, situationText: describeSituation(m.situation),
    options, ranking: cmp.ranking, pairs: cmp.pairs, tiers, citedClaims: cited.claims, drugs: cited.drugs,
  };
  cache.models.set(m, overview);
  return overview;
}

/**
 * The open defeaters and registered trials of a model whose answer would move an option, claim or input, at the
 * model's own situation (`ArgumentGraph.whatIfResolved`). The slowest call a surface makes; cached per graph and model,
 * so the reasoning API and the cancer pages share one run.
 */
export function modelOpenQuestions(g: ArgumentGraph, m: DecisionModel): ResolutionTarget[] {
  const cache = cacheOf(g);
  let r = cache.questions.get(m);
  if (!r) {
    cache.standings ??= resolutionStandings(g);
    r = whatIfResolved(g, m, m.situation, {}, cache.standings);
    cache.questions.set(m, r);
  }
  return r;
}
