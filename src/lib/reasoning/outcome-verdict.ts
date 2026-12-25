import { endpointFamily, type ArgumentGraph, type Claim, type Defeater } from "./argument";
import { interventionKey, type InterventionItem } from "./intervention";
import { classifyNote, type NoteClassification } from "./note-classifier";

export const OUTCOME_BUCKETS = ["survival", "progression", "response", "function"] as const;
export type OutcomeBucket = (typeof OUTCOME_BUCKETS)[number];

export const OUTCOME_BUCKET_LABELS: Record<OutcomeBucket, string> = {
  survival: "Survival",
  progression: "Recurrence or progression",
  response: "Response",
  function: "Function or quality of life",
};

export type OutcomeStatus = "benefit" | "similar" | "worse" | "contested" | "not-known";

export type OutcomeTier = "high" | "moderate" | "low" | "very-low" | "untested";

export type OutcomeLine = {
  bucket: OutcomeBucket;
  label: string;
  status: OutcomeStatus;
  tier: OutcomeTier;
  forClaims: string[];
  againstClaims: string[];
  summary: string;
};

export type OptionOutcomeGrades = Record<OutcomeBucket, OutcomeLine>;

export type SurvivalGuardResult = {
  triggered: boolean;
  claimId?: string;
  resultId?: string;
  estimate?: number;
  lower?: number;
  upper?: number;
  tier?: OutcomeTier;
  reason?: string;
};

export type BenefitVerdictValue = "supported" | "uncertain" | "contested" | "not-supported";

export type UnifiedOptionVerdict = {
  benefitVerdict: BenefitVerdictValue;
  outcomeGrades: OptionOutcomeGrades;
  outcomeLabel: string;
  survivalGuard: SurvivalGuardResult;
  blockingDefeaters: string[];
  harmUncertain: boolean;
  safetyGapNotes: string[];
  housekeepingNotes: string[];
  noteClassifications: NoteClassification[];
};

const TIERS: readonly OutcomeTier[] = ["high", "moderate", "low", "very-low", "untested"];
const ti = (t: OutcomeTier): number => {
  const i = TIERS.indexOf(t);
  return i === -1 ? 4 : i;
};

const RATIO_MEASURES = new Set(["hazard-ratio", "odds-ratio", "risk-ratio", "relative-risk", "rate-ratio"]);
const SURVIVAL_GUARD_ENDPOINTS = new Set([
  "overall-survival",
  "breast-cancer-mortality",
  "prostate-cancer-mortality",
  "disease-specific-survival",
]);

/**
 * Determine outcome bucket strictly from the endpoint itself (never from inconsistent hand labels).
 * Falls back to bound result endpoints when `claim.outcome?.endpoint` is absent.
 */
export function outcomeBucketOf(g: ArgumentGraph, claim: Claim | undefined): OutcomeBucket | undefined {
  if (!claim) return undefined;
  const rawEndpoint =
    claim.outcome?.endpoint ??
    claim.evidence.map(l => (l.result ? g.endpointOf(l.result) : undefined)).find(Boolean);
  const fam = endpointFamily(rawEndpoint);
  if (fam === "death") return "survival";
  if (fam === "event") return "progression";
  if (fam === "response") return "response";
  if (fam === "function") return "function";
  return undefined;
}

const keySet = (xs: readonly InterventionItem[]) => [...new Set(xs.map(interventionKey))].sort().join("+");

/**
 * Survival guard (Release 1 Change 1):
 * If overall/disease-specific survival in the same comparison is worse and its confidence interval
 * excludes or touches no difference (e.g. ARIEL4 rucaparib: HR 1.3, 1.0–1.7), the option CANNOT
 * be "supported" — it must be "not-supported" ("Not supported: survival was shorter").
 */
export function detectWorseSurvival(
  g: ArgumentGraph,
  optionInterventions: readonly InterventionItem[],
  againstBenefit: readonly { claim: string; tier: OutcomeTier }[],
  forArgs: readonly { claim: string; tier: OutcomeTier }[] = [],
): SurvivalGuardResult {
  const optKeys = new Set(optionInterventions.map(interventionKey));
  const optKeyStr = keySet(optionInterventions);

  // Collect cohorts where a FOR overall-survival randomized comparison established longer overall survival
  // (e.g. CheckMate 9DW: OS HR 0.79 overall despite a 6-month crossing-curves early-mortality slice).
  const longerOsResults: string[] = [];
  for (const fa of forArgs) {
    const fc = g.claims.get(fa.claim);
    if (!fc || fc.kind !== "effect" || !fc.outcome?.endpoint || !SURVIVAL_GUARD_ENDPOINTS.has(fc.outcome.endpoint)) continue;
    for (const fl of fc.evidence) {
      if (fl.direction !== "supports" || fl.inference !== "randomized-comparison" || !fl.result) continue;
      const fr = g.results.get(fl.result)?.result as
        | { kind?: string; measure?: string; estimate?: number; confidenceInterval?: { lower?: number; upper?: number } }
        | undefined;
      if (
        fr &&
        fr.kind === "relative-effect" &&
        fr.measure &&
        RATIO_MEASURES.has(fr.measure) &&
        typeof fr.estimate === "number" &&
        fr.estimate < 1 &&
        fr.confidenceInterval &&
        typeof fr.confidenceInterval.upper === "number" &&
        fr.confidenceInterval.upper < 1
      ) {
        longerOsResults.push(fl.result);
      }
    }
  }

  for (const arg of againstBenefit) {
    const claim = g.claims.get(arg.claim);
    if (!claim || claim.kind !== "effect") continue;
    const ep = claim.outcome?.endpoint;
    if (!ep || !SURVIVAL_GUARD_ENDPOINTS.has(ep)) continue;
    // A directly contradicted survival-harm claim (another trial on the same people and comparison found the
    // opposite direction) does not establish unambiguously shorter survival; leave it to normal tier comparison.
    if (g.doubts(claim).some(d => d.key.endsWith("/contradicted"))) continue;

    // Exclude inverted observational claims where the comparator (not the intervention) is this option
    // (e.g. acc-berruti-os-italy has intervention="No adjuvant treatment", comparator="Adjuvant mitotane").
    if (optKeys.size > 0 && claim.intervention.length > 0) {
      const ci = keySet(claim.intervention);
      const cc = keySet(claim.comparator);
      const interventionMatches =
        ci === optKeyStr || claim.intervention.some(item => optKeys.has(interventionKey(item)));
      const comparatorMatchesOnly =
        !interventionMatches &&
        (cc === optKeyStr || claim.comparator.some(item => optKeys.has(interventionKey(item))));
      if (comparatorMatchesOnly) continue;
    }

    for (const line of claim.evidence) {
      if (line.direction !== "supports" || !line.result) continue;
      if (line.inference !== "randomized-comparison" && line.inference !== "randomized-subgroup") continue;
      const r = g.results.get(line.result)?.result as
        | {
            kind?: string;
            measure?: string;
            estimate?: number;
            confidenceInterval?: { lower?: number; upper?: number };
          }
        | undefined;
      if (
        !r ||
        r.kind !== "relative-effect" ||
        !r.measure ||
        !RATIO_MEASURES.has(r.measure) ||
        typeof r.estimate !== "number" ||
        !r.confidenceInterval ||
        typeof r.confidenceInterval.lower !== "number" ||
        typeof r.confidenceInterval.upper !== "number"
      ) {
        continue;
      }
      if (r.estimate > 1 && r.confidenceInterval.lower >= 1) {
        // Do not fire "survival was shorter" for a crossing-curves early-mortality slice of a trial
        // whose overall-survival comparison in the same cohort established longer overall survival.
        const isEarlySliceOfLongerOs =
          longerOsResults.some(rid => g.shareCohort(rid, line.result!)) &&
          (/\bearly\b|first\s+\d+\s+months|crossing/i.test(claim.statement) || /-early\b/i.test(claim.id));
        if (isEarlySliceOfLongerOs) continue;
        return {
          triggered: true,
          claimId: claim.id,
          resultId: line.result,
          estimate: r.estimate,
          lower: r.confidenceInterval.lower,
          upper: r.confidenceInterval.upper,
          tier: arg.tier,
          reason: `Survival was shorter in the same comparison (${r.measure} ${r.estimate}, CI ${r.confidenceInterval.lower}–${r.confidenceInterval.upper})`,
        };
      }
    }
  }
  return { triggered: false };
}

function tierWord(t: OutcomeTier): string {
  return t === "very-low" ? "very low" : t === "untested" ? "unmeasured" : t;
}

function bestTierOf(args: readonly { tier: OutcomeTier }[]): OutcomeTier {
  return args.reduce<OutcomeTier>((best, a) => (ti(a.tier) < ti(best) ? a.tier : best), "untested");
}

/**
 * Compute per-outcome grades across the 4 clinical outcome buckets:
 * survival, recurrence or progression, response, and function or quality of life.
 */
export function computeOptionOutcomeGrades(
  g: ArgumentGraph,
  forArgs: readonly { claim: string; tier: OutcomeTier }[],
  againstBenefit: readonly { claim: string; tier: OutcomeTier }[],
  survivalGuard: SurvivalGuardResult,
  hasSurvivalNotShownNote: boolean,
): OptionOutcomeGrades {
  const out = {} as OptionOutcomeGrades;

  for (const bucket of OUTCOME_BUCKETS) {
    const fArgs = forArgs.filter(a => outcomeBucketOf(g, g.claims.get(a.claim)) === bucket);
    const aArgs = againstBenefit.filter(a => outcomeBucketOf(g, g.claims.get(a.claim)) === bucket);
    const bestF = bestTierOf(fArgs);
    const bestA = bestTierOf(aArgs);

    let status: OutcomeStatus = "not-known";
    let tier: OutcomeTier = "untested";
    let summary = "Not known";

    if (bucket === "survival" && survivalGuard.triggered) {
      status = "worse";
      tier = survivalGuard.tier ?? bestA;
      summary = `Shorter (${tierWord(tier)})`;
    } else if (bestF !== "untested") {
      if (bestA !== "untested" && ti(bestA) <= ti(bestF)) {
        status = "contested";
        tier = bestF;
        summary = `Contested (${tierWord(bestF)} vs ${tierWord(bestA)})`;
      } else {
        status = "benefit";
        tier = bestF;
        summary = tierWord(bestF).charAt(0).toUpperCase() + tierWord(bestF).slice(1);
      }
    } else if (bestA !== "untested") {
      status = bucket === "survival" ? "similar" : "worse";
      tier = bestA;
      summary =
        bucket === "survival"
          ? `Similar / no gain shown (${tierWord(bestA)})`
          : `Unfavourable / no gain (${tierWord(bestA)})`;
    } else if (bucket === "survival" && hasSurvivalNotShownNote) {
      status = "not-known";
      tier = "untested";
      summary = "Not known (not established by surrogate endpoint)";
    }

    out[bucket] = {
      bucket,
      label: OUTCOME_BUCKET_LABELS[bucket],
      status,
      tier,
      forClaims: fArgs.map(a => a.claim),
      againstClaims: aArgs.map(a => a.claim),
      summary,
    };
  }

  return out;
}

/**
 * Format the plain-English outcome-split label for an option.
 * Guarantees 100% of "supported" labels name the outcome(s) and explicitly state survival status
 * whenever survival is similar or not known.
 */
export function formatOutcomeLabel(
  benefitVerdict: BenefitVerdictValue,
  grades: OptionOutcomeGrades,
  survivalGuard: SurvivalGuardResult,
  harmUncertain: boolean,
): string {
  if (benefitVerdict === "not-supported" && survivalGuard.triggered) {
    return "Not supported: survival was shorter";
  }

  const parts: string[] = [];
  if (benefitVerdict === "supported") {
    if (grades.survival.status === "benefit" && ti(grades.survival.tier) <= 1) {
      parts.push(`Longer survival (${tierWord(grades.survival.tier)})`);
    }
    if (grades.progression.status === "benefit" && ti(grades.progression.tier) <= 1) {
      parts.push(`Delays progression or recurrence (${tierWord(grades.progression.tier)})`);
    }
    if (grades.response.status === "benefit" && ti(grades.response.tier) <= 1) {
      parts.push(`Higher response (${tierWord(grades.response.tier)})`);
    }
    if (grades.function.status === "benefit" && ti(grades.function.tier) <= 1) {
      parts.push(`Improves function or quality of life (${tierWord(grades.function.tier)})`);
    }
    // Fallback if a supported comparative effect claim sits on an unbucketed endpoint (e.g. care/detection)
    if (!parts.length) {
      parts.push("Supported for studied clinical outcome");
    }
    // If survival was NOT a supported benefit, explicitly state survival status on the label
    if (!(grades.survival.status === "benefit" && ti(grades.survival.tier) <= 1)) {
      if (grades.survival.status === "benefit") {
        parts.push(`Survival: ${tierWord(grades.survival.tier)} certainty`);
      } else if (grades.survival.status === "similar") {
        parts.push(`Survival: similar (${tierWord(grades.survival.tier)})`);
      } else if (grades.survival.status === "contested") {
        parts.push("Survival: contested");
      } else {
        parts.push("Survival: not known");
      }
    }
  } else if (benefitVerdict === "contested") {
    const contestedBuckets = OUTCOME_BUCKETS.filter(b => grades[b].status === "contested").map(
      b => OUTCOME_BUCKET_LABELS[b].toLowerCase(),
    );
    parts.push(
      contestedBuckets.length
        ? `Contested on ${contestedBuckets.join(", ")}`
        : "Contested across outcomes",
    );
  } else {
    // uncertain
    const bestBucket = OUTCOME_BUCKETS.find(b => grades[b].status === "benefit");
    if (bestBucket) {
      parts.push(
        `Uncertain (${OUTCOME_BUCKET_LABELS[bestBucket].toLowerCase()}: ${tierWord(grades[bestBucket].tier)})`,
      );
      if (bestBucket !== "survival") {
        parts.push(
          grades.survival.status === "similar"
            ? "Survival: similar"
            : grades.survival.status === "not-known"
              ? "Survival: not known"
              : `Survival: ${grades.survival.summary.toLowerCase()}`,
        );
      }
    } else {
      parts.push("Uncertain. Survival: not known");
    }
  }

  let label = parts.join(". ") + ".";
  if (harmUncertain) label += " Harm uncertain.";
  return label;
}

/**
 * Single unified option benefit verdict function (Release 1 Changes 1, 3, and 4).
 * Used identically by `compareOptions`, `compareOptionsForBoard`, compiled decision cards, and Explorer.
 */
export function computeOptionBenefitVerdict(params: {
  graph: ArgumentGraph;
  optionInterventions: readonly InterventionItem[];
  forArgs: readonly { claim: string; tier: OutcomeTier }[];
  againstBenefit: readonly { claim: string; tier: OutcomeTier }[];
  strongestFor: OutcomeTier;
  strongestAgainst: OutcomeTier;
  strongestComparative: OutcomeTier;
  openDefeaters: readonly string[];
  contradicted: boolean;
  /** Map of open defeater id -> Defeater record (from graph). */
  defeatersById: ReadonlyMap<string, Defeater>;
}): UnifiedOptionVerdict {
  const {
    graph,
    optionInterventions,
    forArgs,
    againstBenefit,
    strongestFor,
    strongestAgainst,
    strongestComparative,
    openDefeaters,
    contradicted,
    defeatersById,
  } = params;

  const forClaimScope = new Set(forArgs.flatMap(a => [a.claim, ...graph.premisesOf(a.claim)]));
  const noteClassifications: NoteClassification[] = [];
  const blockingDefeaters: string[] = [];
  const safetyGapNotes: string[] = [];
  const housekeepingNotes: string[] = [];
  let hasSurvivalNotShownNote = false;

  for (const did of openDefeaters) {
    const def = defeatersById.get(did);
    if (!def) {
      blockingDefeaters.push(did);
      continue;
    }
    const targetClaimId = "claim" in def.target ? def.target.claim : undefined;
    const targetClaim = targetClaimId ? graph.claims.get(targetClaimId) : undefined;
    const cls = classifyNote(def, targetClaim);
    noteClassifications.push(cls);

    if (cls.type === "survival-not-shown") hasSurvivalNotShownNote = true;
    if (cls.flagsHarmUncertain) safetyGapNotes.push(did);
    if (cls.housekeeping) housekeepingNotes.push(did);

    if (cls.blocksWhenOpen === "always") {
      blockingDefeaters.push(did);
    } else if (
      cls.blocksWhenOpen === "on-for" &&
      (!targetClaimId || forClaimScope.has(targetClaimId))
    ) {
      blockingDefeaters.push(did);
    }
    // population-scope with appliesWhen already set-aside when not-met; when open without appliesWhen
    // it sets scope rather than blocking within-scope support.
  }

  const survivalGuard = detectWorseSurvival(graph, optionInterventions, againstBenefit, forArgs);
  const outcomeGrades = computeOptionOutcomeGrades(
    graph,
    forArgs,
    againstBenefit,
    survivalGuard,
    hasSurvivalNotShownNote,
  );
  const harmUncertain = safetyGapNotes.length > 0;

  // Change 1 (Survival guard) + Change 4 (No contest between ungraded items):
  // Two ungraded items (`untested` vs `untested`) NEVER produce "contested".
  let benefitVerdict: BenefitVerdictValue;
  if (survivalGuard.triggered) {
    benefitVerdict = "not-supported";
  } else if (
    againstBenefit.length > 0 &&
    strongestAgainst !== "untested" &&
    ti(strongestAgainst) <= ti(strongestFor)
  ) {
    benefitVerdict = "contested";
  } else if (
    ti(strongestFor) <= 1 &&
    ti(strongestComparative) <= 1 &&
    blockingDefeaters.length === 0 &&
    !contradicted
  ) {
    benefitVerdict = "supported";
  } else {
    benefitVerdict = "uncertain";
  }

  const outcomeLabel = formatOutcomeLabel(benefitVerdict, outcomeGrades, survivalGuard, harmUncertain);

  return {
    benefitVerdict,
    outcomeGrades,
    outcomeLabel,
    survivalGuard,
    blockingDefeaters,
    harmUncertain,
    safetyGapNotes,
    housekeepingNotes,
    noteClassifications,
  };
}
