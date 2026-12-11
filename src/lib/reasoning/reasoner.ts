import type { PaperResult } from "@/lib/paper-result";
import type { ArgumentGraph, Claim, Defeater, Doubt, EvidenceLine, ModelInput } from "./argument";
import { evaluateDecision, type DecisionModel, type OptionEvaluation } from "./decision";
import type { DimensionGap, Situation } from "./situation";

/**
 * THE SEMI-FORMAL REASONER.
 *
 * Reads over an argument graph the way a methodologist would, and writes down every step. Nothing here puts a number
 * on belief: a claim's certainty is a tier reached by stated downgrades from a stated starting point (GRADE), an option
 * is compared by the certainty of its arguments and the doubts left standing against it (eliminative argumentation),
 * and the value of resolving a doubt is the count of options, claims and model inputs it would move.
 *
 *   gradeClaim           GRADE-style certainty tier for one claim, with an itemized ledger of every downgrade.
 *   compareOptions       a decision model's options side by side for one patient: eligibility, certainty, doubts.
 *   validatePlan         a chosen set of options checked against eligibility, prerequisites and exclusions.
 *   covariateOverlaps    estimates that cannot be combined because one model already adjusts for the other's factor.
 *   whatIfResolved       open defeaters and ongoing trials ranked by what resolving each would move.
 *   auditTrialFreshness  corpus trial records that do not state the latest data cut the graph cites.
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
  /** open: unanswered; residual: accepted and stated by the author. A stated limitation still lowers certainty. */
  status?: "open" | "residual";
};

export type ClaimGrade = {
  claim: string;
  tier: GradeTier;
  /** Where grading started: randomized evidence and prognostic cohorts start high, other observational evidence low. */
  start: GradeTier;
  basis: "randomized" | "observational" | "prognostic-cohort" | "premises" | "quote" | "search" | "assumption";
  /** The supporting lines of the best design: the body of evidence the domains are judged on. */
  primaryLines: string[];
  independentCohorts: number;
  ledger: GradeEntry[];
};

const RANDOMIZED = new Set<EvidenceLine["inference"]>(["randomized-comparison", "randomized-subgroup"]);
const PROGNOSTIC_KINDS = new Set<Claim["kind"]>(["prognosis", "rate"]);
const COHORT_INFERENCES = new Set<EvidenceLine["inference"]>(["prognostic-association", "rate-description", "single-arm", "observational-comparison"]);
const tierIndex = (t: GradeTier): number => (t === "untested" ? GRADE_TIERS.length : GRADE_TIERS.indexOf(t));
const tierAt = (i: number): GradeTier => GRADE_TIERS[Math.min(GRADE_TIERS.length - 1, Math.max(0, i))];

/**
 * Where GRADE starts a line. Randomized comparisons start high. For a prognosis or a rate, a cohort that measured it is
 * the right design and starts high too (GRADE for prognosis, Iorio 2015); for an effect, the same cohort starts low.
 * A cross-trial comparison or a surrogate starts low for any claim.
 */
function lineStart(claim: Claim, line: EvidenceLine): number {
  if (RANDOMIZED.has(line.inference)) return 0;
  if (PROGNOSTIC_KINDS.has(claim.kind) && COHORT_INFERENCES.has(line.inference)) return 0;
  return 2;
}

const doubtSuffix = (d: Doubt) => d.key.split("/").slice(2).join("/");
const RISK_OF_BIAS = new Set(["subgroup", "post-randomization", "analysis"]);
const IMPRECISION = new Set(["imprecise", "immature"]);
const DEFEATER_DOMAIN: Record<Defeater["kind"], GradeDomain> = { undermining: "risk-of-bias", rebutting: "inconsistency", undercutting: "indirectness" };

const gradeCache = new WeakMap<ArgumentGraph, Map<string, ClaimGrade>>();

/**
 * A deterministic GRADE-style certainty tier for one claim, with the ledger that reached it.
 *
 * The body of evidence is the claim's supporting result lines of the best design. A domain lowers the claim one tier
 * when every one of those lines carries a concern in it (a single clean line answers the doubt, as in eliminative
 * argumentation); indirectness lowers it two when every line measured other people or other treatments. A stated
 * defeater that is open or accepted lowers its domain; a resolved one does not. No domain counts twice. A translation
 * claim is no more certain than its weakest premise, and one tier less for the assumption that carries it across.
 * Claims resting on no graded result (a quoted guideline, a search, an assumption) are `untested`: their standing is
 * the quote's, the search's or the modeller's, not a certainty of evidence.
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

function computeGrade(g: ArgumentGraph, claim: Claim): ClaimGrade {
  const ledger: GradeEntry[] = [];
  const standing = g.standing(claim.id);
  const resultLines = claim.evidence.filter(l => l.result && g.results.has(l.result));
  const supporting = resultLines.filter(l => l.direction === "supports");
  const premiseGrades = claim.premises.filter(p => g.claims.has(p)).map(p => gradeClaim(g, p));
  const gradedPremises = premiseGrades.filter(p => p.tier !== "untested");

  if (supporting.length === 0) {
    if (gradedPremises.length && (claim.kind === "translation" || claim.premises.length)) {
      const weakest = gradedPremises.reduce((a, b) => (tierIndex(b.tier) > tierIndex(a.tier) ? b : a));
      ledger.push({ domain: "premise", steps: 0, reason: `rests on premises; the weakest, ${weakest.claim}, is ${weakest.tier}`, basis: gradedPremises.map(p => p.claim) });
      const taken = new Set<GradeDomain>();
      if (claim.assumption || claim.kind === "translation") {
        ledger.push({ domain: "indirectness", steps: 1, reason: claim.assumption ? `carried across settings by an assumption: ${claim.assumption}` : "borrowed from another setting", basis: [claim.id], status: "residual" });
        taken.add("indirectness");
      }
      addDefeaterEntries(g, claim, ledger, taken);
      const index = tierIndex(weakest.tier) + ledger.reduce((n, e) => n + e.steps, 0);
      return { claim: claim.id, tier: tierAt(index), start: weakest.tier, basis: "premises", primaryLines: [], independentCohorts: standing.independentCohorts, ledger };
    }
    const basis: ClaimGrade["basis"] = claim.kind === "absence" || claim.searches.length ? "search"
      : claim.evidence.some(l => l.quote) ? "quote" : claim.assumption ? "assumption" : "premises";
    const why = basis === "search" ? `nothing measured: ${claim.searches.map(s => `${s.registry} found ${s.found}`).join("; ")}`
      : basis === "quote" ? "rests on quoted guideline or label text; certainty of evidence is not graded"
        : basis === "assumption" ? `held as a modelling assumption: ${claim.assumption}` : "rests on ungraded premises";
    ledger.push({ domain: "note", steps: 0, reason: why, basis: [] });
    return { claim: claim.id, tier: "untested", start: "untested", basis, primaryLines: [], independentCohorts: standing.independentCohorts, ledger };
  }

  const start = Math.min(...supporting.map(l => lineStart(claim, l)));
  const primary = supporting.filter(l => lineStart(claim, l) === start);
  const primaryIds = primary.map(l => l.result!);
  const basis: ClaimGrade["basis"] = primary.some(l => RANDOMIZED.has(l.inference)) ? "randomized"
    : start === 0 ? "prognostic-cohort" : "observational";
  ledger.push({
    domain: "design", steps: 0, basis: primaryIds,
    reason: basis === "randomized" ? "randomized evidence starts high"
      : basis === "prognostic-cohort" ? `cohorts measuring a ${claim.kind} start high` : "observational evidence for an effect starts low",
  });

  const doubts = g.doubts(claim);
  const doubtsOn = (rid: string) => doubts.filter(d => d.on.result === rid);
  const domainSteps = new Map<GradeDomain, number>();

  // Each domain lowers the claim only when every primary line carries a concern in it.
  const judge = (domain: GradeDomain, pick: (d: Doubt) => boolean, label: string) => {
    const per = primary.map(l => doubtsOn(l.result!).filter(pick));
    if (!per.every(x => x.length > 0)) return;
    const all = per.flat();
    ledger.push({
      domain, steps: 1, basis: [...new Set(all.map(d => d.on.result!))],
      reason: `${label} on every primary line: ${[...new Set(all.map(d => d.statement))].slice(0, 3).join("; ")}`,
      status: all.some(d => d.status === "open") ? "open" : "residual",
    });
    domainSteps.set(domain, 1);
  };
  judge("risk-of-bias", d => RISK_OF_BIAS.has(doubtSuffix(d)), "limitations of the analysis");
  judge("imprecision", d => IMPRECISION.has(doubtSuffix(d)), "imprecision or immaturity");

  // Indirectness: two steps when every primary line measured other people or other treatments.
  const gapsPer = primary.map(l => g.lineGaps(claim, l));
  if (gapsPer.every(x => x.length > 0)) {
    const serious = gapsPer.every(x => x.some(gp => gp.population?.kind === "differs" || gp.key === "intervention" || gp.key === "comparator" || gp.key === "regimen"));
    const keys = [...new Set(gapsPer.flat().map(gp => gp.key))];
    const noted = primary.every((l, i) => gapsPer[i].every(gp => l.applicability[gp.key] !== undefined));
    ledger.push({
      domain: "indirectness", steps: serious ? 2 : 1, basis: primaryIds,
      reason: `${serious ? "every primary line measured other people or treatments" : "every primary line departs from the claim"} (${keys.join(", ")})`,
      status: noted ? "residual" : "open",
    });
    domainSteps.set("indirectness", serious ? 2 : 1);
  }

  // Inconsistency: a disputing line at least as strong as the body of evidence.
  const disputing = resultLines.filter(l => l.direction === "disputes" && lineStart(claim, l) <= start);
  if (disputing.length) {
    ledger.push({ domain: "inconsistency", steps: 1, basis: disputing.map(l => l.result!), reason: `${disputing.length} disputing line(s) of the same or stronger design`, status: "residual" });
    domainSteps.set("inconsistency", 1);
  }

  addDefeaterEntries(g, claim, ledger, new Set(domainSteps.keys()));
  if (standing.independentCohorts === 1) {
    ledger.push({ domain: "note", steps: 0, basis: primaryIds, reason: "one independent cohort: consistency across studies cannot be judged" });
  }
  const weakPremise = premiseGrades.filter(p => p.tier !== "untested" && tierIndex(p.tier) > start);
  for (const p of weakPremise) ledger.push({ domain: "note", steps: 0, basis: [p.claim], reason: `premise ${p.claim} is ${p.tier}; the claim's own evidence is graded on its own` });

  let index = start + ledger.reduce((n, e) => n + e.steps, 0);
  if (claim.kind === "translation" && gradedPremises.length) {
    const weakest = Math.max(...gradedPremises.map(p => tierIndex(p.tier)));
    if (weakest > index) {
      ledger.push({ domain: "premise", steps: weakest - index, basis: gradedPremises.map(p => p.claim), reason: "a translation is no more certain than its weakest premise" });
      index = weakest;
    }
  }
  return { claim: claim.id, tier: tierAt(index), start: tierAt(start), basis, primaryLines: primaryIds, independentCohorts: standing.independentCohorts, ledger };
}

/** Stated defeaters, open or accepted, lower the domain they bear on, once per domain. Resolved ones are recorded. */
function addDefeaterEntries(g: ArgumentGraph, claim: Claim, ledger: GradeEntry[], taken: Set<GradeDomain>) {
  for (const d of g.defeatersOn(claim.id)) {
    const domain = DEFEATER_DOMAIN[d.kind];
    if (d.status === "resolved") {
      ledger.push({ domain: "note", steps: 0, basis: [d.id], reason: `defeater ${d.id} resolved: ${d.resolution?.statement ?? ""}`.trim() });
      continue;
    }
    const steps = taken.has(domain) ? 0 : 1;
    taken.add(domain);
    ledger.push({ domain, steps, basis: [d.id], reason: `${d.kind} defeater ${d.id}: ${d.statement}${steps ? "" : " (domain already lowered)"}`, status: d.status });
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// OPTIONS
// ---------------------------------------------------------------------------------------------------------------------

export type GradedArgument = { claim: string; summary: string; tier: GradeTier; independentCohorts: number; openDoubts: number };

export type OptionComparison = {
  id: string;
  label: string;
  applies: boolean;
  eligibilityGaps: DimensionGap[];
  for: GradedArgument[];
  against: GradedArgument[];
  /** The most certain argument for and against; `untested` when there is none. */
  strongestFor: GradeTier;
  strongestAgainst: GradeTier;
  /** The most independent cohorts behind any one argument for the option. */
  independentCohorts: number;
  openDefeaters: string[];
  uncertainties: OptionEvaluation["uncertainties"];
  /**
   * ineligible: the patient is in no branch of `appliesTo`. contested: an argument against is at least as certain as
   * the best argument for. supported: the best argument for is high or moderate and no stated defeater is open.
   * uncertain: anything else.
   */
  verdict: "ineligible" | "contested" | "supported" | "uncertain";
  /** Eligible options whose case is stronger on every count: more certain for, no more certain against, no more open. */
  dominatedBy: string[];
};

const strongest = (args: GradedArgument[]): GradeTier =>
  args.reduce<GradeTier>((best, a) => (tierIndex(a.tier) < tierIndex(best) ? a.tier : best), "untested");

/**
 * A decision model's options side by side for one patient, eliminatively: what stands against each option is listed,
 * not netted off. Dominance is in the certainty of the case for an option, never in the size of its benefit, which
 * this module does not estimate. `ranking` orders eligible options by verdict, then the certainty of the case for
 * them, then the doubts still open; ineligible options follow.
 */
export function compareOptions(g: ArgumentGraph, model: DecisionModel, patient: Situation): { model: string; options: OptionComparison[]; ranking: string[] } {
  const graded = (args: { claim: string; summary: string; openDoubts: number; independentCohorts: number }[]): GradedArgument[] =>
    args.map(a => ({ claim: a.claim, summary: a.summary, tier: g.claims.has(a.claim) ? gradeClaim(g, a.claim).tier : "untested", independentCohorts: a.independentCohorts, openDoubts: a.openDoubts }));
  const options: OptionComparison[] = evaluateDecision(g, model, patient).map(o => {
    const forArgs = graded(o.argumentsFor);
    const against = graded(o.argumentsAgainst);
    const strongestFor = strongest(forArgs);
    const strongestAgainst = strongest(against);
    const verdict: OptionComparison["verdict"] = !o.applies ? "ineligible"
      : against.length && tierIndex(strongestAgainst) <= tierIndex(strongestFor) ? "contested"
        : tierIndex(strongestFor) <= 1 && o.openDefeaters.length === 0 ? "supported" : "uncertain";
    return {
      id: o.id, label: o.label, applies: o.applies, eligibilityGaps: o.eligibilityGaps,
      for: forArgs, against, strongestFor, strongestAgainst,
      independentCohorts: Math.max(0, ...forArgs.map(a => a.independentCohorts)),
      openDefeaters: o.openDefeaters, uncertainties: o.uncertainties, verdict, dominatedBy: [],
    };
  });
  const eligible = options.filter(o => o.applies);
  for (const b of eligible) {
    b.dominatedBy = eligible.filter(a => a !== b
      && tierIndex(a.strongestFor) < tierIndex(b.strongestFor)
      && tierIndex(a.strongestAgainst) >= tierIndex(b.strongestAgainst)
      && a.openDefeaters.length <= b.openDefeaters.length
      && a.uncertainties.length <= b.uncertainties.length).map(a => a.id);
  }
  const VERDICT_ORDER = { supported: 0, uncertain: 1, contested: 2, ineligible: 3 } as const;
  const ranking = [...options].sort((a, b) =>
    VERDICT_ORDER[a.verdict] - VERDICT_ORDER[b.verdict]
    || tierIndex(a.strongestFor) - tierIndex(b.strongestFor)
    || a.openDefeaters.length - b.openDefeaters.length
    || a.uncertainties.length - b.uncertainties.length
    || a.id.localeCompare(b.id)).map(o => o.id);
  return { model: model.id, options, ranking };
}

export type PlanIssue = {
  option: string;
  kind: "unknown-option" | "ineligible" | "requires-prior" | "conflict" | "open-defeater" | "uncertainty";
  /** errors make the plan invalid; warnings are doubts the plan carries with it. */
  severity: "error" | "warning";
  detail: string;
};

/**
 * Check a plan: the options chosen, in the order given, for a patient who has already had `priorDrugs`. Every option
 * must apply to the patient, every drug an option requires must have been given before it (earlier in the plan or
 * already), and no two chosen options may exclude each other. Open defeaters and unanswered questions on a chosen
 * option are carried as warnings: they do not forbid the plan, they are what the plan is choosing to accept.
 */
export function validatePlan(g: ArgumentGraph, model: DecisionModel, patient: Situation, selectedOptionIds: string[], priorDrugs: string[] = []): { valid: boolean; issues: PlanIssue[] } {
  const evaluated = new Map(evaluateDecision(g, model, patient).map(o => [o.id, o]));
  const byId = new Map(model.options.map(o => [o.id, o]));
  const issues: PlanIssue[] = [];
  const given = new Set(priorDrugs);
  selectedOptionIds.forEach((id, i) => {
    const opt = byId.get(id);
    const ev = evaluated.get(id);
    if (!opt || !ev) { issues.push({ option: id, kind: "unknown-option", severity: "error", detail: `${model.id} has no option ${id}` }); return; }
    if (!ev.applies) {
      issues.push({ option: id, kind: "ineligible", severity: "error", detail: `patient is outside every branch of appliesTo: ${ev.eligibilityGaps.map(x => `${x.dimension} (${x.kind})`).join(", ") || "no branch"}` });
    }
    const missing = opt.requiresPrior.filter(d => !given.has(d));
    if (missing.length) issues.push({ option: id, kind: "requires-prior", severity: "error", detail: `requires ${missing.join(", ")} before it, not given earlier in the plan or before it` });
    for (const other of selectedOptionIds.slice(i + 1)) {
      const o2 = byId.get(other);
      if (opt.conflictsWith.includes(other) || o2?.conflictsWith.includes(id)) {
        issues.push({ option: id, kind: "conflict", severity: "error", detail: `${id} and ${other} exclude each other` });
      }
    }
    for (const d of ev.openDefeaters) issues.push({ option: id, kind: "open-defeater", severity: "warning", detail: `open defeater ${d}` });
    for (const u of ev.uncertainties) {
      issues.push({ option: id, kind: "uncertainty", severity: "warning", detail: `${u.claim}${u.ongoingTrials.length ? ` (ongoing: ${u.ongoingTrials.join(", ")})` : ""}` });
    }
    opt.intervention.forEach(d => given.add(d));
  });
  return { valid: !issues.some(x => x.severity === "error"), issues };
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
  /** Each cited result's model and the concepts it adjusts for (its own factor excluded). */
  adjustedFor: { result: string; concepts: string[] }[];
};

export type CovariateOverlap = {
  claims: [string, string];
  /**
   * double-count: one claim's factor is already a covariate in a model behind the other, so multiplying their
   * estimates counts that factor twice. shared-adjustment: both claims' models adjust for the same concepts, so
   * their estimates are conditional on the same things and are not independent pieces of information about them.
   */
  kind: "double-count" | "shared-adjustment";
  concepts: string[];
  detail: string;
};

function covariateProfile(g: ArgumentGraph, claim: Claim): CovariateProfile {
  const factors = new Set<string>();
  const adjustedFor: CovariateProfile["adjustedFor"] = [];
  for (const l of claim.evidence) {
    const r = l.result ? (g.results.get(l.result)?.result as Record<string, unknown> | undefined) : undefined;
    if (!r) continue;
    const own = [r.perUnit, r.group].filter((x): x is string => typeof x === "string").flatMap(covariateConcepts).filter(c => !c.startsWith("other:"));
    own.forEach(c => factors.add(c));
    const model = r.model as { covariates?: string[] } | undefined;
    const adjustment = (r.comparisonContext as { adjustment?: { covariates?: string[] } } | undefined)?.adjustment;
    const covariates = [...(model?.covariates ?? []), ...(adjustment?.covariates ?? [])];
    if (!covariates.length) continue;
    const concepts = [...new Set(covariates.flatMap(covariateConcepts))].filter(c => !own.includes(c));
    adjustedFor.push({ result: l.result!, concepts });
  }
  return { claim: claim.id, factors: [...factors], adjustedFor };
}

/**
 * Which of a set of claims cannot be combined as they stand. A hazard ratio for lymphovascular invasion from a model
 * that adjusts for RCB class already holds RCB's information; multiplying it by an RCB estimate from another claim
 * counts RCB twice. Reports every pair with a double count, and every pair whose models share adjustment covariates.
 */
export function covariateOverlaps(g: ArgumentGraph, claimIds: string[]): { profiles: CovariateProfile[]; overlaps: CovariateOverlap[] } {
  const profiles = claimIds.map(id => {
    const c = g.claims.get(id);
    if (!c) throw new Error(`No claim ${id}`);
    return covariateProfile(g, c);
  });
  const overlaps: CovariateOverlap[] = [];
  for (let i = 0; i < profiles.length; i++) {
    for (let j = i + 1; j < profiles.length; j++) {
      const [a, b] = [profiles[i], profiles[j]];
      for (const [x, y] of [[a, b], [b, a]] as const) {
        for (const adj of y.adjustedFor) {
          const hit = x.factors.filter(f => adj.concepts.includes(f));
          if (hit.length) {
            overlaps.push({ claims: [x.claim, y.claim], kind: "double-count", concepts: hit, detail: `${x.claim} is about ${hit.join(", ")}, which ${adj.result} (cited by ${y.claim}) already adjusts for` });
          }
        }
      }
      const conceptsOf = (p: CovariateProfile) => new Set(p.adjustedFor.flatMap(r => r.concepts));
      const ca = conceptsOf(a), cb = conceptsOf(b);
      const shared = [...ca].filter(c => cb.has(c));
      if (shared.length) overlaps.push({ claims: [a.claim, b.claim], kind: "shared-adjustment", concepts: shared, detail: `both claims' models adjust for ${shared.join(", ")}` });
    }
  }
  return { profiles, overlaps };
}

// ---------------------------------------------------------------------------------------------------------------------
// VALUE OF INFORMATION
// ---------------------------------------------------------------------------------------------------------------------

export type ResolutionTarget = {
  kind: "defeater" | "ongoing-trial";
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

/**
 * Which open question is worth answering first, for this patient: every open defeater on an option's claims or their
 * premises, and every ongoing trial an option's unanswered questions name, ranked by what an answer would move. The
 * ranking counts; it does not guess which way an answer will go. Options that do not apply to the patient are left out.
 */
export function whatIfResolved(g: ArgumentGraph, model: DecisionModel, patient: Situation): ResolutionTarget[] {
  const evaluated = evaluateDecision(g, model, patient);
  const relevant = evaluated.filter(o => o.applies);
  const options = relevant.length ? relevant : evaluated;
  const dependents = new Map<string, string[]>();
  for (const c of g.claims.values()) for (const p of c.premises) dependents.set(p, [...(dependents.get(p) ?? []), c.id]);
  const withDependents = (ids: Iterable<string>) => {
    const out = new Set(ids);
    const stack = [...out];
    while (stack.length) for (const d of dependents.get(stack.pop()!) ?? []) if (!out.has(d)) { out.add(d); stack.push(d); }
    return [...out];
  };
  const standings = g.inputs.map(i => ({ input: i, s: g.inputStanding(i) }));
  const inputsOnClaims = (claims: Set<string>) => g.inputs.filter((i: ModelInput) => i.claim && claims.has(i.claim)).map(i => i.id);
  const out: ResolutionTarget[] = [];

  const defeaterIds = new Set(options.flatMap(o => o.openDefeaters));
  for (const id of defeaterIds) {
    const d = g.defeaters.find(x => x.id === id)!;
    const onClaims = [...g.claims.keys()].filter(c => g.defeatersOn(c).some(x => x.id === id));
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

  return out.sort((a, b) =>
    b.unblocksOptions.length - a.unblocksOptions.length
    || b.unblocksInputs.length - a.unblocksInputs.length
    || b.options.length - a.options.length
    || b.claims.length - a.claims.length
    || b.inputs.length - a.inputs.length
    || a.id.localeCompare(b.id));
}

// ---------------------------------------------------------------------------------------------------------------------
// TRIAL FRESHNESS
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
  /** The earlier cuts the latest one replaces, nearest first. */
  earlier: string[];
  /** stale: the record states an earlier cut's figures and not the latest. silent: it states neither. */
  status: "stale" | "silent";
  detail: string;
};

/** The figures a reader would quote from a result: the estimate or each group's rate, median or mean, and a difference. */
function headlineNumbers(r: PaperResult): number[] {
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

/**
 * Corpus trial records whose `result`, `outcomes` or `summary` do not state the latest data cut the argument graph
 * cites for that trial. A cut is the latest when it supersedes an earlier result and nothing supersedes it. A record
 * that still prints an earlier cut's figures is stale; one that prints neither is silent about the cut. The check
 * reads figures, not words: a record that says "updated in 2025" without the 2025 numbers is still reported.
 */
export function auditTrialFreshness(g: ArgumentGraph, corpus: FreshnessCorpus): TrialFreshness[] {
  const yearByPmid = new Map<string, number>();
  for (const p of corpus.kind("paper") as { pmid?: string; pubmedIndex?: { pmid?: string }; year?: number }[]) {
    const pmid = p.pmid ?? p.pubmedIndex?.pmid;
    if (pmid && typeof p.year === "number") yearByPmid.set(pmid, p.year);
  }
  const out: TrialFreshness[] = [];
  const seen = new Set<string>();
  for (const [rid, cited] of g.results) {
    const r = cited.result as Record<string, unknown>;
    if (typeof r.supersedes !== "string" || g.supersededBy(rid)) continue;
    const cohort = typeof r.cohort === "string" ? r.cohort : undefined;
    if (!cohort) continue;
    const trials = [...new Set(g.cohortChain(cohort).map(c => g.cohorts.get(c)?.trial).filter((t): t is string => Boolean(t)))];
    const earlier: string[] = [];
    for (let e: string | undefined = r.supersedes; e && !earlier.includes(e); e = (g.results.get(e)?.result as Record<string, unknown> | undefined)?.supersedes as string | undefined) earlier.push(e);
    const latestNumbers = headlineNumbers(cited.result);
    if (!latestNumbers.length) continue;
    for (const trial of trials) {
      if (seen.has(`${trial}/${rid}`)) continue;
      seen.add(`${trial}/${rid}`);
      const record = corpus.get(trial) as { kind?: string; result?: string; summary?: string; outcomes?: unknown[] } | undefined;
      if (!record || record.kind !== "trial") continue;
      const outcomes = JSON.stringify(record.outcomes ?? [], (k, v) => (k === "source" ? undefined : v));
      const stated = numbersIn(`${record.result ?? ""} ${record.summary ?? ""} ${outcomes}`);
      const has = (n: number) => [...stated].some(s => Math.abs(s - n) < 1e-9);
      if (latestNumbers.some(has)) continue;
      const earlierStated = earlier.filter(e => {
        const er = g.results.get(e)?.result;
        return er ? headlineNumbers(er).some(has) : false;
      });
      out.push({
        trial, latest: rid, latestYear: yearByPmid.get(cited.pmid), earlier,
        status: earlierStated.length ? "stale" : "silent",
        detail: earlierStated.length
          ? `states ${earlierStated.join(", ")} but not ${rid} (${latestNumbers.join(", ")})`
          : `states no figure of ${rid} (${latestNumbers.join(", ")}) or of the cuts it replaces`,
      });
    }
  }
  return out.sort((a, b) => a.trial.localeCompare(b.trial) || a.latest.localeCompare(b.latest));
}
