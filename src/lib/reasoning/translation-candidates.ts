import { translationHotspotSkips } from "@/data/reasoning/translation-hotspot-skips";
import { translationPairSkips } from "@/data/reasoning/translation-pair-skips";
import type { ArgumentGraph, Claim, Endpoint } from "./argument";
import type { DecisionModel, DecisionOption } from "./decision";
import {
  resolveCohortEnvelope,
  type EnvelopeCriterion,
  type EnvelopeGraph,
  type ReadEnvelope,
} from "./enrolment-envelope";
import { interventionKey } from "./intervention";
import {
  cancerRelation,
  DIMENSION_NAMES,
  situationBranches,
  type Dimension,
  type Situation,
} from "./situation";

/**
 * TRANSLATION CANDIDATE DISCOVERY.
 *
 * Pure, zero-IO analyzer over an `ArgumentGraph`, its `DecisionModel`s, and an attached `EnvelopeGraph`
 * (including Wave 15/16+ protocol envelopes). Finds concrete, clinically grounded translation claims that
 * can be authored from premises already in the graph:
 *
 *   1. Unbridged absence claims      absence claims with no downstream translation claim (even if ongoingTrials exist)
 *   2. Competing decision options    co-eligible options in the same model with no head-to-head RCT or translation bridge
 *   3. Enrolment-envelope hotspots   flagship decision-linked RCT claims whose protocol excluded ECOG 2, age >=70,
 *                                    active brain metastases, CrCl 30-59, or reduced LVEF with no translation bridge
 *   4. Anchored indirect pairs       two randomised HR claims sharing an explicit comparator in one cancer & endpoint
 *                                    with no direct head-to-head claim or translation bridge, plus the empty-comparator backlog
 */

export type UnbridgedAbsenceCandidate = {
  slice: string;
  claimId: string;
  cancer: string;
  statement: string;
  intervention: string[];
  comparator: string[];
  hasOngoingTrials: boolean;
  ongoingTrials: string[];
  decisionModels: string[];
  candidatePremises: string[];
};

export type CompetingOptionPairCandidate = {
  slice: string;
  modelId: string;
  cancer: string;
  optionA: string;
  optionB: string;
  labelA: string;
  labelB: string;
  interventionA: string[];
  interventionB: string[];
  leadPremisesA: string[];
  leadPremisesB: string[];
  sharedAbsenceIds: string[];
  /**
   * Why a translation claim cannot or need not be authored for this pair, or null when it is open.
   * "process-option": an option is a conversation or review step, not a treatment (label starts with
   *   Review, Discuss, Active surveillance, Stop ...), so there is nothing to translate between.
   * "no-lead-evidence": an option has no effect or rate claim to carry over; the gap is missing
   *   evidence (ingestion), not a missing bridge.
   */
  triage: PairTriage | null;
  skipReason?: string;
};

export type PairTriage = "process-option" | "no-lead-evidence" | "written-skip";

function skipKey(slice: string, a: string, b: string): string {
  return JSON.stringify([slice, ...[a, b].sort()]);
}

const writtenSkips = new Map(
  translationPairSkips.map(({ slice, optionA, optionB, reason }) => [skipKey(slice, optionA, optionB), reason]),
);

/** Option labels that name a process step instead of an intervention. Anchored at the start so a
 * drug "following" another therapy is not caught. */
const PROCESS_OPTION_LABEL =
  /^(review|discuss|consider|clinical follow|active surveillance|surveillance|observation|no |stop|do not|ask |check |plan |offer |talk |explain |refer|monitor|keep )/i;
export const isProcessOptionLabel = (label: string): boolean => PROCESS_OPTION_LABEL.test(label.trim());

export type EnvelopeExclusionAxis = {
  criterion: EnvelopeCriterion;
  dimension: Dimension;
  targetValues: readonly string[];
  label: string;
  protocolBound: string;
  enrolledNote?: string;
};

export type EnvelopeHotspotCandidate = {
  slice: string;
  cancer: string;
  premiseClaimId: string;
  cohortId: string;
  trial?: string;
  intervention: string[];
  endpoint?: Endpoint;
  modelIds: string[];
  optionIds: string[];
  criterion: EnvelopeCriterion;
  dimension: Dimension;
  targetValues: readonly string[];
  label: string;
  protocolBound: string;
  enrolledNote?: string;
  sourcesCount: number;
  /**
   * "no-axis-quote": none of the envelope's quoted protocol sources names this exclusion (for example a
   * CNS flag whose only wording is "metastatic disease" or "M0"), so a translation claim would have to stretch
   * a quote. "written-skip" records a reviewer’s reason. Null means the hotspot remains open.
   */
  triage: HotspotTriage | null;
  skipReason?: string;
};

export type HotspotTriage = "no-axis-quote" | "written-skip";

const writtenHotspotSkips = new Map(
  translationHotspotSkips.map(({ premiseClaimId, criterion, reason }) => [`${premiseClaimId}|${criterion}`, reason]),
);

const AXIS_QUOTE: Record<EnvelopeCriterion, RegExp> = {
  ecog: /ECOG|performance (status|score)|Zubrod|WHO\b|Karnofsky|\bPS\b/i,
  age: /\bage[ds]?\b|\byears?\b|elderly|older|\bover\s+\d|\d\s*(-|to)\s*\d+\s*y/i,
  cns: /brain|\bCNS\b|central nervous|intracranial|leptomening|cerebral|\bLMD\b/i,
  renal: /creatinine|CrCl|renal|kidney|\bGFR\b|clearance/i,
  cardiac: /LVEF|ejection fraction|cardiac|cardio|heart|myocard/i,
};

/** True when at least one quoted protocol source names the exclusion axis. */
export const envelopeSourceNamesAxis = (
  criterion: EnvelopeCriterion,
  sources: readonly { readonly text: string }[],
): boolean => sources.some(src => AXIS_QUOTE[criterion].test(src.text));

export type AnchoredIndirectCandidate = {
  slice: string;
  cancer: string;
  endpoint: Endpoint;
  anchor: string[];
  claimA: string;
  claimB: string;
  interventionA: string[];
  interventionB: string[];
  trialA?: string;
  trialB?: string;
};

export type SliceTranslationSummary = {
  slice: string;
  cancers: string[];
  decisionCount: number;
  optionCount: number;
  directClaims: number;
  translationClaims: number;
  absenceClaims: number;
  unbridgedAbsences: number;
  competingOptionPairs: number;
  envelopeHotspots: number;
  anchoredIndirectPairs: number;
  emptyComparatorRandomizedHrs: number;
  priorityScore: number;
};

export type TranslationDiscoveryReport = {
  summary: {
    totalClaims: number;
    directClaims: number;
    translationClaims: number;
    typedTranslationClaims: number;
    absenceClaims: number;
    totalSlices: number;
    slicesWithTranslations: number;
    slicesWithoutTranslations: number;
    unbridgedAbsences: number;
    unbridgedAbsencesWithOngoing: number;
    competingOptionPairs: number;
    /** Pairs with no triage reason: the ones a translation claim can close. */
    competingOptionPairsOpen: number;
    competingOptionPairsWrittenSkip: number;
    competingOptionPairsClosedByClaim: number;
    competingOptionPairsProcessOption: number;
    competingOptionPairsNoLeadEvidence: number;
    envelopeHotspots: number;
    /** Hotspots with a source naming the axis and no written skip. */
    envelopeHotspotsOpen: number;
    envelopeHotspotsWrittenSkip: number;
    envelopeHotspotsNoAxisQuote: number;
    envelopeHotspotsByCriterion: Record<EnvelopeCriterion, number>;
    anchoredIndirectPairs: number;
    emptyComparatorRandomizedHrs: number;
  };
  slices: SliceTranslationSummary[];
  unbridgedAbsences: UnbridgedAbsenceCandidate[];
  competingOptionPairs: CompetingOptionPairCandidate[];
  envelopeHotspots: EnvelopeHotspotCandidate[];
  anchoredIndirectPairs: AnchoredIndirectCandidate[];
};

export type DiscoveryOptions = {
  /** EnvelopeGraph with Wave 15/16+ protocol envelopes attached. Defaults to `g`. */
  envelopeGraph?: EnvelopeGraph;
  /** Optional map from claimId -> slice name (e.g. from `namedSlices`). */
  sliceByClaim?: ReadonlyMap<string, string>;
  /** Optional map from modelId -> slice name (e.g. from `reasoningSlices`). */
  sliceByModel?: ReadonlyMap<string, string>;
  /** Restrict discovery to a single slice name. */
  slice?: string;
};

const interventionKeys = (items: readonly Claim["intervention"][number][]): string[] =>
  [...new Set(items.map(interventionKey))].sort();

const keySig = (keys: readonly string[]) => keys.join("+");

/** True when two single situations share at least one possible patient (compatible cancer + non-disjoint dimensions). */
export function situationsCanOverlap(
  a: Situation,
  b: Situation,
  cancerParents?: ReadonlyMap<string, string>,
): boolean {
  if (cancerRelation(a.cancer, b.cancer, cancerParents) === "differs") return false;
  for (const dim of DIMENSION_NAMES) {
    const va = a[dim] as readonly string[] | undefined;
    const vb = b[dim] as readonly string[] | undefined;
    if (va?.length && vb?.length && !va.some(x => vb.includes(x))) return false;
  }
  return true;
}

/** True when any branch of `optionA` can co-apply with any branch of `optionB`. */
export function optionsCanCoapply(
  a: DecisionOption,
  b: DecisionOption,
  cancerParents?: ReadonlyMap<string, string>,
): boolean {
  for (const ba of situationBranches(a.appliesTo)) {
    for (const bb of situationBranches(b.appliesTo)) {
      if (situationsCanOverlap(ba, bb, cancerParents)) return true;
    }
  }
  return false;
}

/** Extract protocol exclusion axes from a resolved envelope that exclude major real-world patient groups. */
export function excludedEnvelopeAxes(env: ReadEnvelope): EnvelopeExclusionAxis[] {
  const out: EnvelopeExclusionAxis[] = [];

  if (env.ecogMax !== undefined && env.ecogMax <= 1) {
    const enrolledNote =
      env.enrolled?.ecog2Percent !== undefined ? `${env.enrolled.ecog2Percent}% enrolled ECOG 2` : undefined;
    out.push({
      criterion: "ecog",
      dimension: "performanceStatus",
      targetValues: ["2"],
      label: `ECOG performance status 2 (protocol capped at ECOG 0–${env.ecogMax})`,
      protocolBound: `ecogMax <= ${env.ecogMax}`,
      ...(enrolledNote ? { enrolledNote } : {}),
    });
  }

  if (env.ageMax !== undefined && env.ageMax < 75) {
    const enrolledNote =
      env.enrolled?.age75PlusPercent !== undefined
        ? `${env.enrolled.age75PlusPercent}% enrolled aged >=75`
        : env.enrolled?.medianAge !== undefined
          ? `median age ${env.enrolled.medianAge}`
          : undefined;
    out.push({
      criterion: "age",
      dimension: "ageBand",
      targetValues: ["70-or-older"],
      label: `Older adults aged 70+ (protocol capped at age ${env.ageMax})`,
      protocolBound: `ageMax <= ${env.ageMax}`,
      ...(enrolledNote ? { enrolledNote } : {}),
    });
  }

  if (env.cns === "excluded" || env.cns === "treated-stable-only") {
    const enrolledNote =
      env.enrolled?.cnsPercent !== undefined ? `${env.enrolled.cnsPercent}% enrolled with CNS metastases` : undefined;
    out.push({
      criterion: "cns",
      dimension: "cnsMetastasisStatus",
      targetValues: ["active-untreated", "active-progressing"],
      label:
        env.cns === "excluded"
          ? "Active or untreated brain metastases (protocol excluded all brain metastases)"
          : "Active or progressing brain metastases (protocol admitted treated/stable CNS disease only)",
      protocolBound: `cns: ${env.cns}`,
      ...(enrolledNote ? { enrolledNote } : {}),
    });
  }

  if (env.renalMinCrCl !== undefined && env.renalMinCrCl >= 50) {
    const op = env.renalMinCrClExclusive ? ">" : ">=";
    out.push({
      criterion: "renal",
      dimension: "renalFunction",
      targetValues: ["crcl-30-to-59"],
      label: `Moderate renal impairment CrCl 30–59 mL/min (protocol required CrCl ${op} ${env.renalMinCrCl} mL/min)`,
      protocolBound: `CrCl ${op} ${env.renalMinCrCl} mL/min`,
    });
  }

  if (env.lvefMin !== undefined && env.lvefMin >= 50) {
    const op = env.lvefMinExclusive ? ">" : ">=";
    out.push({
      criterion: "cardiac",
      dimension: "cardiacFunction",
      targetValues: ["lvef-reduced"],
      label: `Reduced left ventricular ejection fraction (protocol required LVEF ${op} ${env.lvefMin}%)`,
      protocolBound: `LVEF ${op} ${env.lvefMin}%`,
    });
  }

  return out;
}

/** Check whether a premise claim's own situation already restricts the target dimension to overlap with `targetValues`. */
function situationAlreadyTargets(situation: Situation, dimension: Dimension, targetValues: readonly string[]): boolean {
  const vals = situation[dimension] as readonly string[] | undefined;
  return Boolean(vals?.length && vals.some(v => targetValues.includes(v)));
}

/**
 * Scan an `ArgumentGraph`, `DecisionModel` list, and `EnvelopeGraph` to discover high-value translation claim
 * candidates across all four systematic families.
 */
export function discoverTranslationCandidates(
  g: ArgumentGraph,
  models: readonly DecisionModel[],
  options: DiscoveryOptions = {},
): TranslationDiscoveryReport {
  const envGraph = options.envelopeGraph ?? g;
  const sliceFilter = options.slice;

  const claims = [...g.claims.values()];
  const claimSlice = (c: Claim): string => options.sliceByClaim?.get(c.id) ?? c.situation.cancer;
  const modelSlice = (m: DecisionModel): string => {
    const mapped = options.sliceByModel?.get(m.id);
    if (mapped) return mapped;
    for (const o of m.options) {
      for (const a of o.argumentsFor) {
        const s = options.sliceByClaim?.get(a.claim);
        if (s) return s;
      }
    }
    return m.situation.cancer;
  };

  const inScopeSlice = (s: string) => !sliceFilter || s === sliceFilter;
  const scopedClaims = claims.filter(c => inScopeSlice(claimSlice(c)));
  const scopedModels = models.filter(m => inScopeSlice(modelSlice(m)));

  const translations = claims.filter(c => c.kind === "translation");
  const scopedTranslations = scopedClaims.filter(c => c.kind === "translation");
  const absences = scopedClaims.filter(c => c.kind === "absence");

  // Index which absence claims are already referenced by any translation claim (premises or assumption.untestedPer).
  const bridgedAbsenceIds = new Set<string>();
  for (const t of translations) {
    for (const p of t.premises) bridgedAbsenceIds.add(p);
    for (const a of t.assumptions ?? []) {
      if (a.untestedPer) bridgedAbsenceIds.add(a.untestedPer);
    }
  }

  // Index which decision models reference each claim (in argumentsFor, argumentsAgainst, or uncertainties).
  const claimToModels = new Map<string, Set<string>>();
  const claimToOptions = new Map<string, Set<string>>();
  const recordRef = (cid: string, mid: string, oid: string) => {
    let ms = claimToModels.get(cid);
    if (!ms) claimToModels.set(cid, (ms = new Set()));
    ms.add(mid);
    let os = claimToOptions.get(cid);
    if (!os) claimToOptions.set(cid, (os = new Set()));
    os.add(`${mid}/${oid}`);
  };
  for (const m of models) {
    for (const o of m.options) {
      for (const a of o.argumentsFor) recordRef(a.claim, m.id, o.id);
      for (const a of o.argumentsAgainst) recordRef(a.claim, m.id, o.id);
      for (const u of o.uncertainties) recordRef(u, m.id, o.id);
    }
  }

  // Group direct efficacy/rate/safety claims by slice for candidate premise lookup.
  const directBySlice = new Map<string, Claim[]>();
  for (const c of scopedClaims) {
    if (c.kind === "absence" || c.kind === "translation") continue;
    const s = claimSlice(c);
    const list = directBySlice.get(s) ?? [];
    list.push(c);
    directBySlice.set(s, list);
  }

  // ---------------------------------------------------------------------------
  // Family 1A: Unbridged absence claims
  // ---------------------------------------------------------------------------
  const unbridgedAbsences: UnbridgedAbsenceCandidate[] = [];
  for (const a of absences) {
    if (bridgedAbsenceIds.has(a.id)) continue;
    const s = claimSlice(a);
    const inv = interventionKeys(a.intervention);
    const cmp = interventionKeys(a.comparator);
    const allDrugs = new Set([...inv, ...cmp]);
    const ongoingTrials = [...new Set(a.searches.flatMap(sr => sr.ongoingTrials ?? []))];
    const pool = directBySlice.get(s) ?? [];
    const candidatePremises = pool
      .filter(c => {
        if (c.kind !== "effect" && c.kind !== "rate" && c.kind !== "safety") return false;
        if (allDrugs.size === 0) return c.situation.cancer === a.situation.cancer;
        const cDrugs = [...interventionKeys(c.intervention), ...interventionKeys(c.comparator)];
        return cDrugs.some(d => allDrugs.has(d));
      })
      .sort((x, y) => {
        const xm = claimToModels.has(x.id) ? 1 : 0;
        const ym = claimToModels.has(y.id) ? 1 : 0;
        if (xm !== ym) return ym - xm;
        if (x.kind === "effect" && y.kind !== "effect") return -1;
        if (y.kind === "effect" && x.kind !== "effect") return 1;
        return x.id.localeCompare(y.id);
      })
      .slice(0, 6)
      .map(c => c.id);

    unbridgedAbsences.push({
      slice: s,
      claimId: a.id,
      cancer: a.situation.cancer,
      statement: a.statement,
      intervention: inv,
      comparator: cmp,
      hasOngoingTrials: ongoingTrials.length > 0,
      ongoingTrials,
      decisionModels: [...(claimToModels.get(a.id) ?? [])].sort(),
      candidatePremises,
    });
  }

  // ---------------------------------------------------------------------------
  // Family 1B: Competing co-eligible decision options without head-to-head or translation
  // ---------------------------------------------------------------------------
  // Pre-index direct randomized head-to-head contrasts & existing translation premise sets.
  const directPairKeys = new Set<string>();
  const pairKey = (cancer: string, a: string, b: string) =>
    a < b ? `${cancer}|${a}|${b}` : `${cancer}|${b}|${a}`;

  for (const c of claims) {
    if (c.kind !== "effect" || !c.intervention.length || !c.comparator.length) continue;
    const isRand = c.evidence.some(
      l => l.direction === "supports" && (l.inference === "randomized-comparison" || l.inference === "randomized-subgroup"),
    );
    if (!isRand) continue;
    const ik = keySig(interventionKeys(c.intervention));
    const ck = keySig(interventionKeys(c.comparator));
    if (ik && ck && ik !== ck) directPairKeys.add(pairKey(c.situation.cancer, ik, ck));
  }

  const translationCoversPair = (
    cancer: string,
    intA: string,
    intB: string,
    claimsA: ReadonlySet<string>,
    claimsB: ReadonlySet<string>,
  ): boolean => {
    for (const t of translations) {
      if (cancerRelation(cancer, t.situation.cancer, g.cancerParents) === "differs") continue;
      const prem = new Set(t.premises);
      const hitsA = [...claimsA].some(id => prem.has(id));
      const hitsB = [...claimsB].some(id => prem.has(id));
      if (hitsA && hitsB) return true;
      const ti = keySig(interventionKeys(t.intervention));
      const tc = keySig(interventionKeys(t.comparator));
      if ((ti === intA && tc === intB) || (ti === intB && tc === intA)) return true;
    }
    return false;
  };

  const competingOptionPairs: CompetingOptionPairCandidate[] = [];
  let competingOptionPairsClosedByClaim = 0;
  for (const m of scopedModels) {
    const s = modelSlice(m);
    const opts = m.options.filter(o => o.intervention.length > 0 && o.argumentsFor.length > 0);
    for (let i = 0; i < opts.length; i++) {
      for (let j = i + 1; j < opts.length; j++) {
        const oa = opts[i]!;
        const ob = opts[j]!;
        const invA = interventionKeys(oa.intervention);
        const invB = interventionKeys(ob.intervention);
        const sigA = keySig(invA);
        const sigB = keySig(invB);
        if (!sigA || !sigB || sigA === sigB) continue;
        if (!optionsCanCoapply(oa, ob, g.cancerParents)) continue;
        if (directPairKeys.has(pairKey(m.situation.cancer, sigA, sigB))) continue;

        const claimsA = new Set(oa.argumentsFor.map(a => a.claim));
        const claimsB = new Set(ob.argumentsFor.map(a => a.claim));
        // Also check if either option directly cites a comparative claim whose arms match the other option.
        const directBetween = [...claimsA, ...claimsB].some(cid => {
          const cl = g.claims.get(cid);
          if (!cl || cl.kind !== "effect") return false;
          const ci = keySig(interventionKeys(cl.intervention));
          const cc = keySig(interventionKeys(cl.comparator));
          return (ci === sigA && cc === sigB) || (ci === sigB && cc === sigA);
        });
        if (directBetween) continue;
        // The same drugs may appear at different decision points. Honour the pair review first.
        const skipReason = writtenSkips.get(skipKey(s, oa.id, ob.id));
        if (!skipReason && translationCoversPair(m.situation.cancer, sigA, sigB, claimsA, claimsB)) {
          competingOptionPairsClosedByClaim++;
          continue;
        }

        const sharedAbsenceIds = [...new Set([...oa.uncertainties, ...ob.uncertainties])].filter(uid => {
          const u = g.claims.get(uid);
          if (!u || u.kind !== "absence") return false;
          return oa.uncertainties.includes(uid) && ob.uncertainties.includes(uid);
        });

        const leadOf = (o: DecisionOption) =>
          o.argumentsFor
            .map(a => g.claims.get(a.claim))
            .filter((c): c is Claim => Boolean(c && (c.kind === "effect" || c.kind === "rate")))
            .slice(0, 3)
            .map(c => c.id);

        const leadA = leadOf(oa);
        const leadB = leadOf(ob);
        const triage: PairTriage | null = skipReason ? "written-skip" :
          isProcessOptionLabel(oa.label) || isProcessOptionLabel(ob.label)
            ? "process-option"
            : !leadA.length || !leadB.length
              ? "no-lead-evidence"
              : null;
        competingOptionPairs.push({
          slice: s,
          modelId: m.id,
          cancer: m.situation.cancer,
          optionA: oa.id,
          optionB: ob.id,
          labelA: oa.label,
          labelB: ob.label,
          interventionA: invA,
          interventionB: invB,
          leadPremisesA: leadA,
          leadPremisesB: leadB,
          sharedAbsenceIds,
          triage,
          ...(skipReason ? { skipReason } : {}),
        });
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Family 2: Enrolment-envelope exclusion hotspots on decision-linked efficacy claims
  // ---------------------------------------------------------------------------
  // Index existing translation bridges by (premiseId, bridgedDimension) to avoid duplicating already-covered axes.
  const bridgedPremiseDimension = new Set<string>();
  for (const t of translations) {
    for (const a of t.assumptions ?? []) {
      for (const p of a.from) {
        for (const b of a.bridges) bridgedPremiseDimension.add(`${p}|${b}`);
      }
    }
  }

  const envelopeHotspots: EnvelopeHotspotCandidate[] = [];
  const seenHotspot = new Set<string>();
  const decisionForClaimIds = new Set<string>();
  for (const m of scopedModels) {
    for (const o of m.options) {
      for (const a of o.argumentsFor) decisionForClaimIds.add(a.claim);
    }
  }

  for (const cid of decisionForClaimIds) {
    const c = g.claims.get(cid);
    if (!c || (c.kind !== "effect" && c.kind !== "rate")) continue;
    const s = claimSlice(c);
    if (!inScopeSlice(s)) continue;

    // Resolve each supporting result's cohort envelope (preferring the first cohort with a resolved envelope).
    let chosenCohort: string | undefined;
    let chosenEnv: ReadEnvelope | undefined;
    for (const l of c.evidence) {
      if (l.direction !== "supports" || !l.result) continue;
      const cited = g.results.get(l.result);
      const cohortId =
        cited?.result && typeof cited.result === "object" && "cohort" in cited.result
          ? (cited.result as { cohort?: string }).cohort
          : undefined;
      if (!cohortId) continue;
      const resolved = resolveCohortEnvelope(envGraph, cohortId);
      if (resolved.envelope) {
        chosenCohort = cohortId;
        chosenEnv = resolved.envelope;
        break;
      }
    }
    if (!chosenCohort || !chosenEnv) continue;
    const cohortRec = envGraph.cohorts.get(chosenCohort);

    for (const axis of excludedEnvelopeAxes(chosenEnv)) {
      if (situationAlreadyTargets(c.situation, axis.dimension, axis.targetValues)) continue;
      if (bridgedPremiseDimension.has(`${c.id}|${axis.dimension}`)) continue;
      const dedupeKey = `${c.id}|${axis.criterion}`;
      if (seenHotspot.has(dedupeKey)) continue;
      seenHotspot.add(dedupeKey);
      const namesAxis = envelopeSourceNamesAxis(axis.criterion, chosenEnv.sources);
      const skipReason = namesAxis ? writtenHotspotSkips.get(dedupeKey) : undefined;

      envelopeHotspots.push({
        slice: s,
        cancer: c.situation.cancer,
        premiseClaimId: c.id,
        cohortId: chosenCohort,
        ...(cohortRec?.trial ? { trial: cohortRec.trial } : {}),
        intervention: interventionKeys(c.intervention),
        ...(c.outcome?.endpoint ? { endpoint: c.outcome.endpoint } : {}),
        modelIds: [...(claimToModels.get(c.id) ?? [])].sort(),
        optionIds: [...(claimToOptions.get(c.id) ?? [])].sort(),
        criterion: axis.criterion,
        dimension: axis.dimension,
        targetValues: axis.targetValues,
        label: axis.label,
        protocolBound: axis.protocolBound,
        ...(axis.enrolledNote ? { enrolledNote: axis.enrolledNote } : {}),
        sourcesCount: chosenEnv.sources.length,
        triage: !namesAxis ? "no-axis-quote" : skipReason ? "written-skip" : null,
        ...(skipReason ? { skipReason } : {}),
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Family 3: Anchored indirect comparison pairs + empty-comparator randomized HR backlog
  // ---------------------------------------------------------------------------
  type AnchoredLeg = {
    slice: string;
    cancer: string;
    endpoint: Endpoint;
    anchor: string[];
    anchorSig: string;
    intervention: string[];
    interventionSig: string;
    claimId: string;
    trial?: string;
    inDecision: boolean;
  };
  const legsByAnchor = new Map<string, AnchoredLeg[]>();
  const emptyComparatorBySlice = new Map<string, number>();
  let totalEmptyComparator = 0;

  for (const c of scopedClaims) {
    if (c.kind !== "effect") continue;
    const s = claimSlice(c);
    for (const l of c.evidence) {
      if (l.direction !== "supports" || l.inference !== "randomized-comparison" || !l.result) continue;
      const cited = g.results.get(l.result);
      const r = cited?.result as { kind?: string; measure?: string; subgroup?: unknown; cohort?: string } | undefined;
      if (!r || r.kind !== "relative-effect" || r.measure !== "hazard-ratio" || r.subgroup) continue;
      const b = g.bindings.get(l.result);
      if (!b) continue;
      const inv = interventionKeys(b.intervention);
      const cmp = interventionKeys(b.comparator);
      if (!inv.length) continue;
      if (!cmp.length) {
        totalEmptyComparator++;
        emptyComparatorBySlice.set(s, (emptyComparatorBySlice.get(s) ?? 0) + 1);
        continue;
      }
      const invSig = keySig(inv);
      const cmpSig = keySig(cmp);
      if (invSig === cmpSig) continue;
      const cohort = r.cohort ? g.cohorts.get(r.cohort) : undefined;
      const bucketKey = `${c.situation.cancer}|${b.endpoint}|${cmpSig}`;
      const list = legsByAnchor.get(bucketKey) ?? [];
      list.push({
        slice: s,
        cancer: c.situation.cancer,
        endpoint: b.endpoint,
        anchor: cmp,
        anchorSig: cmpSig,
        intervention: inv,
        interventionSig: invSig,
        claimId: c.id,
        ...(cohort?.trial ? { trial: cohort.trial } : {}),
        inDecision: claimToModels.has(c.id),
      });
      legsByAnchor.set(bucketKey, list);
      break;
    }
  }

  const anchoredIndirectPairs: AnchoredIndirectCandidate[] = [];
  const seenAnchored = new Set<string>();
  for (const legs of legsByAnchor.values()) {
    // Keep one representative leg per distinct intervention (preferring decision-linked claims).
    const byInt = new Map<string, AnchoredLeg>();
    for (const leg of legs) {
      const prev = byInt.get(leg.interventionSig);
      if (!prev || (!prev.inDecision && leg.inDecision)) byInt.set(leg.interventionSig, leg);
    }
    const reps = [...byInt.values()].sort((a, b) => a.interventionSig.localeCompare(b.interventionSig));
    for (let i = 0; i < reps.length; i++) {
      for (let j = i + 1; j < reps.length; j++) {
        const a = reps[i]!;
        const b = reps[j]!;
        if (a.trial && b.trial && a.trial === b.trial) continue;
        if (directPairKeys.has(pairKey(a.cancer, a.interventionSig, b.interventionSig))) continue;
        if (
          translationCoversPair(
            a.cancer,
            a.interventionSig,
            b.interventionSig,
            new Set([a.claimId]),
            new Set([b.claimId]),
          )
        ) {
          continue;
        }
        const ak = `${a.cancer}|${a.endpoint}|${a.anchorSig}|${a.interventionSig}|${b.interventionSig}`;
        if (seenAnchored.has(ak)) continue;
        seenAnchored.add(ak);
        anchoredIndirectPairs.push({
          slice: a.slice,
          cancer: a.cancer,
          endpoint: a.endpoint,
          anchor: a.anchor,
          claimA: a.claimId,
          claimB: b.claimId,
          interventionA: a.intervention,
          interventionB: b.intervention,
          ...(a.trial ? { trialA: a.trial } : {}),
          ...(b.trial ? { trialB: b.trial } : {}),
        });
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Per-slice roll-up & priority ranking
  // ---------------------------------------------------------------------------
  const allSliceNames = new Set<string>();
  for (const c of scopedClaims) allSliceNames.add(claimSlice(c));
  for (const m of scopedModels) allSliceNames.add(modelSlice(m));

  const sliceSummaries: SliceTranslationSummary[] = [...allSliceNames].map(slice => {
    const sClaims = scopedClaims.filter(c => claimSlice(c) === slice);
    const sModels = scopedModels.filter(m => modelSlice(m) === slice);
    const sTrans = sClaims.filter(c => c.kind === "translation").length;
    const sAbs = sClaims.filter(c => c.kind === "absence").length;
    const sDirect = sClaims.length - sTrans;
    const sUnbridged = unbridgedAbsences.filter(x => x.slice === slice).length;
    const sPairs = competingOptionPairs.filter(x => x.slice === slice && !x.triage).length;
    const sEnv = envelopeHotspots.filter(x => x.slice === slice && !x.triage).length;
    const sAnch = anchoredIndirectPairs.filter(x => x.slice === slice).length;
    const sEmptyCmp = emptyComparatorBySlice.get(slice) ?? 0;
    const optionCount = sModels.reduce((n, m) => n + m.options.length, 0);
    const zeroBonus = sTrans === 0 && sModels.length > 0 ? 25 : 0;
    const priorityScore = zeroBonus + sUnbridged * 8 + sPairs * 5 + Math.min(sEnv, 20) * 2 + sAnch * 4;
    return {
      slice,
      cancers: [...new Set([...sClaims.map(c => c.situation.cancer), ...sModels.map(m => m.situation.cancer)])].sort(),
      decisionCount: sModels.length,
      optionCount,
      directClaims: sDirect,
      translationClaims: sTrans,
      absenceClaims: sAbs,
      unbridgedAbsences: sUnbridged,
      competingOptionPairs: sPairs,
      envelopeHotspots: sEnv,
      anchoredIndirectPairs: sAnch,
      emptyComparatorRandomizedHrs: sEmptyCmp,
      priorityScore,
    };
  });
  sliceSummaries.sort((a, b) => b.priorityScore - a.priorityScore || a.slice.localeCompare(b.slice));

  const envelopeHotspotsByCriterion: Record<EnvelopeCriterion, number> = {
    ecog: 0,
    age: 0,
    cns: 0,
    renal: 0,
    cardiac: 0,
  };
  for (const h of envelopeHotspots) envelopeHotspotsByCriterion[h.criterion]++;

  const slicesWithTranslations = sliceSummaries.filter(s => s.translationClaims > 0).length;

  return {
    summary: {
      totalClaims: scopedClaims.length,
      directClaims: scopedClaims.length - scopedTranslations.length,
      translationClaims: scopedTranslations.length,
      typedTranslationClaims: scopedTranslations.filter(c => (c.assumptions?.length ?? 0) > 0).length,
      absenceClaims: absences.length,
      totalSlices: sliceSummaries.length,
      slicesWithTranslations,
      slicesWithoutTranslations: sliceSummaries.length - slicesWithTranslations,
      unbridgedAbsences: unbridgedAbsences.length,
      unbridgedAbsencesWithOngoing: unbridgedAbsences.filter(x => x.hasOngoingTrials).length,
      competingOptionPairs: competingOptionPairs.length,
      competingOptionPairsClosedByClaim,
      competingOptionPairsWrittenSkip: competingOptionPairs.filter(x => x.triage === "written-skip").length,
      competingOptionPairsOpen: competingOptionPairs.filter(x => !x.triage).length,
      competingOptionPairsProcessOption: competingOptionPairs.filter(x => x.triage === "process-option").length,
      competingOptionPairsNoLeadEvidence: competingOptionPairs.filter(x => x.triage === "no-lead-evidence").length,
      envelopeHotspots: envelopeHotspots.length,
      envelopeHotspotsOpen: envelopeHotspots.filter(h => h.triage === null).length,
      envelopeHotspotsWrittenSkip: envelopeHotspots.filter(h => h.triage === "written-skip").length,
      envelopeHotspotsNoAxisQuote: envelopeHotspots.filter(h => h.triage === "no-axis-quote").length,
      envelopeHotspotsByCriterion,
      anchoredIndirectPairs: anchoredIndirectPairs.length,
      emptyComparatorRandomizedHrs: totalEmptyComparator,
    },
    slices: sliceSummaries,
    unbridgedAbsences,
    competingOptionPairs,
    envelopeHotspots,
    anchoredIndirectPairs,
  };
}
