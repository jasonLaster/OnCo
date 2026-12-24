import { createHash } from "node:crypto";
import { z } from "zod";
import type { ArgumentGraph, Claim, EvidenceLine, SafetyProfile } from "./argument";
import type { Rule } from "./criterion";
import type { DecisionModel } from "./decision";
import type { CompileConfig } from "./decision-compiler";
import { assessOptionFragility, type OptionEvidenceFoundation } from "./fragility";
import { projectClaim, projectModelOverview, type ArgumentProjection, type OptionProjection } from "./projection";
import type { GradeTier, OptionComparison, OptionPair, SetAsideDoubt, TolerabilityAssessment, TrialCaveat } from "./reasoner";
import { cancerAncestors, type Situation } from "./situation";

const kebabId = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "ids must be kebab-case");

export const CitedParagraphSchema = z.strictObject({
  text: z.string().min(20),
  /** Claim ids in the model's slice/graph backing every factual statement in `text`. */
  claims: z.array(kebabId).min(1),
});
export type CitedParagraph = z.infer<typeof CitedParagraphSchema>;

export const ReportOptionGroupSchema = z.strictObject({
  id: kebabId,
  label: z.string().min(2).max(90),
  summary: z.string().min(10).max(240).optional(),
  options: z.array(kebabId).min(1),
});
export type ReportOptionGroup = z.infer<typeof ReportOptionGroupSchema>;

export const AuthoredOptionNarrativeSchema = z.strictObject({
  shortName: z.string().min(2).max(80),
  studyLabel: z.string().min(2).max(80),
  comparisonLabel: z.string().min(2).max(80),
  cardSummary: CitedParagraphSchema,
  detailNarrative: CitedParagraphSchema,
  watchFor: CitedParagraphSchema.optional(),
});
export type AuthoredOptionNarrative = z.infer<typeof AuthoredOptionNarrativeSchema>;

export const DecisionReportNarrativeSchema = z.strictObject({
  decisionId: kebabId,
  questionTitle: z.string().min(10).max(160),
  lede: CitedParagraphSchema,
  optionGroups: z.array(ReportOptionGroupSchema).optional(),
  comparabilityHeadline: z.string().min(10).max(180),
  comparabilityNarrative: CitedParagraphSchema,
  options: z.record(kebabId, AuthoredOptionNarrativeSchema).optional(),
  visitPrompt: z.string().min(15).max(320),
  reviewedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export type DecisionReportNarrative = z.infer<typeof DecisionReportNarrativeSchema>;

export type TierDisplayKind = "high" | "moderate" | "low" | "very-low" | "guideline" | "untested";

export interface SituationFilterAnswer {
  value: string;
  label: string;
  hint?: string;
  set?: Record<string, string[]>;
  cancer?: string;
  drugs?: string[];
  priorUnknown?: boolean;
}

export interface SituationFilterQuestion {
  id: string;
  label: string;
  hint?: string;
  unknownValue?: string;
  options: SituationFilterAnswer[];
}

export interface ComparatorEntry {
  optionId: string;
  leftLabel: string;
  rightLabel: string;
  studyLabel: string;
  mode: "head-to-head" | "controlled" | "single-arm" | "guideline";
  peerOptionIds: string[];
  claimIds: string[];
}

export interface CompiledCardClaim {
  id: string;
  role: "for" | "against" | "uncertain";
  summary: string;
  statement: string;
  kind: Claim["kind"];
  tier: GradeTier;
  tierDisplay: TierDisplayKind;
  downgrades: { domain: string; steps: number; reason: string }[];
  openDoubts: number;
  citedPmids: string[];
  ongoingTrials: string[];
  /** Optional Q4 tolerability and safety profile on `kind: "safety"` claims. */
  safetyProfile?: SafetyProfile;
}

export interface CompiledCardQuote {
  text: string;
  sourceLabel: string;
  sourceUrl: string;
  claimId: string;
  role: "for" | "against";
}

export interface CompiledOptionCard {
  cardKey: string;
  decisionId: string;
  optionId: string;
  sliceId: string;
  label: string;
  shortName: string;
  studyLabel: string;
  comparisonLabel: string;
  comparisonMode: ComparatorEntry["mode"];
  tier: GradeTier;
  tierDisplay: TierDisplayKind;
  tierRule: "outcome-split" | "strongest-argument-for";
  /** Unified benefit verdict (computed via single core verdict function with survival guard and note typing). */
  benefitVerdict?: OptionComparison["verdict"];
  /** Release 1 Change 1: separate grades for survival, recurrence/progression, response, and function/QoL. */
  outcomeGrades?: OptionComparison["outcomeGrades"];
  /** Release 1 Change 1: plain-English outcome-split label (always names the outcome; states survival if similar/not known). */
  outcomeLabel?: string;
  /** Release 1 Change 1: survival guard firing details when survival in the same comparison was shorter. */
  survivalGuard?: OptionComparison["survivalGuard"];
  /** Release 1 Change 3: true when an open safety-gap-or-signal note is attached (shows "Harm uncertain" beside label). */
  harmUncertain?: boolean;
  /** Q4 orthogonal tolerability and safety standing compiled into the card payload (zero extra reads). */
  tolerability?: TolerabilityAssessment;
  /** Leave-one-study-out evidence foundation for supported options (study count, size N, certainty, and critical finding). */
  evidenceFoundation?: OptionEvidenceFoundation;
  cardSummary: CitedParagraph;
  detailNarrative: CitedParagraph;
  watchFor?: CitedParagraph;
  branches: Situation[];
  appliesTo: string[];
  intervention: string[];
  requiresPrior: string[];
  conflictsWith: string[];
  claims: CompiledCardClaim[];
  openDefeaters: { id: string; kind: string; statement: string; appliesWhen?: Rule }[];
  setAsideDoubts?: SetAsideDoubt[];
  trialRules?: Rule[];
  trialCaveats?: TrialCaveat[];
  papers: { pmid: string; url: string }[];
  trials: { nctId: string; url: string }[];
  quotes: CompiledCardQuote[];
  hasAuthoredNarrative: boolean;
}

export interface CompiledDecisionReport {
  decisionId: string;
  sliceId: string;
  cancer: string;
  title: string;
  questionTitle: string;
  situation: Situation;
  situationText: string;
  cancerParents: Record<string, string>;
  narrativeStatus: "authored" | "compiled";
  reviewedOn?: string;
  evidenceDigest: string;
  lede: CitedParagraph;
  comparabilityMode: "head-to-head" | "mixed" | "incomparable" | "guideline";
  comparabilityHeadline: string;
  comparabilityNarrative: CitedParagraph;
  comparators: ComparatorEntry[];
  pairs: OptionPair[];
  headToHeadCount: number;
  incomparableCount: number;
  optionGroups: ReportOptionGroup[];
  questions: SituationFilterQuestion[];
  visitPrompt: string;
  toolQuestions: string[];
  notes: string[];
  keyClaimIds: string[];
  optionCount: number;
  cards: CompiledOptionCard[];
}

const pubmedUrl = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
const trialUrl = (nct: string) => `https://clinicaltrials.gov/study/${nct}`;

function humanizeSlug(raw: string): string {
  const s = raw.replace(/[-_]+/g, " ").trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : raw;
}

function tierDisplayForClaim(graph: ArgumentGraph, claimId: string, tier: GradeTier): TierDisplayKind {
  if (tier !== "untested") return tier;
  const c = graph.claims.get(claimId);
  if (c && c.evidence.some(l => Boolean(l.quote))) return "guideline";
  return "untested";
}

function tierDisplayForOption(graph: ArgumentGraph, opt: OptionProjection): TierDisplayKind {
  if (opt.strongestFor !== "untested") return opt.strongestFor;
  const allForQuotes =
    opt.argumentsFor.length > 0 &&
    opt.argumentsFor.every(a => {
      const c = graph.claims.get(a.claim);
      return Boolean(c && c.evidence.some(l => Boolean(l.quote)));
    });
  return allForQuotes ? "guideline" : "untested";
}

/** Compute a deterministic SHA-256 digest over cited claims' statements, GRADE tiers, and open defeaters. */
export function computeEvidenceDigest(graph: ArgumentGraph, claimIds: readonly string[]): string {
  const unique = [...new Set(claimIds)].sort();
  const h = createHash("sha256");
  for (const id of unique) {
    if (!graph.claims.has(id)) {
      h.update(`missing:${id}\n`);
      continue;
    }
    const p = projectClaim(graph, id);
    h.update(
      JSON.stringify([
        p.id,
        p.tier,
        p.statement,
        p.openDefeaters.map(d => d.id).sort(),
        p.supersededOnly,
      ]) + "\n",
    );
  }
  return h.digest("hex").slice(0, 16);
}

function primaryStudyAndComparator(
  graph: ArgumentGraph,
  opt: OptionProjection,
  h2hPeers: { peerLabel: string; peerId: string; claimIds: string[] }[],
): { studyLabel: string; comparisonLabel: string; mode: ComparatorEntry["mode"] } {
  if (h2hPeers.length > 0) {
    const peer = h2hPeers[0]!;
    const trialName = findTrialName(graph, [...peer.claimIds, ...opt.argumentsFor.map(a => a.claim)]);
    return {
      studyLabel: trialName || "Direct randomized trial",
      comparisonLabel: `vs ${shortOptionLabel(peer.peerLabel)}`,
      mode: "head-to-head",
    };
  }

  let hasRandomized = false;
  let hasSingleArm = false;
  let hasQuoteOnly = false;
  let refGroup = "";
  let quoteSource = "";
  let trialName = "";

  for (const arg of opt.argumentsFor) {
    const claim = graph.claims.get(arg.claim);
    if (!claim) continue;
    for (const line of claim.evidence) {
      if (line.direction !== "supports") continue;
      if (line.quote && !quoteSource) {
        quoteSource = line.quote.label.split(",")[0]?.trim() || line.quote.label;
      }
      if (!line.result) continue;
      const entry = graph.results.get(line.result);
      const res = entry?.result as Record<string, unknown> | undefined;
      if (!res) continue;
      if (!trialName) {
        const tn = typeof res.trialName === "string" ? res.trialName : typeof res.study === "string" ? res.study : "";
        if (tn) trialName = tn;
      }
      const groupBasis = typeof res.groupBasis === "string" ? res.groupBasis : "";
      if (line.inference === "single-arm" || groupBasis === "single-group") {
        hasSingleArm = true;
      } else if (line.inference === "randomized-comparison" || line.inference === "randomized-subgroup") {
        hasRandomized = true;
        if (!refGroup && typeof res.referenceGroup === "string" && res.referenceGroup.trim()) {
          refGroup = res.referenceGroup.trim();
        }
      }
    }
  }

  if (!trialName) {
    trialName = findTrialName(graph, opt.argumentsFor.map(a => a.claim));
  }

  if (!hasRandomized && !hasSingleArm && quoteSource) hasQuoteOnly = true;

  if (hasRandomized) {
    const comp = refGroup ? `vs ${clipLabel(refGroup, 34)}` : "vs standard / control";
    return { studyLabel: trialName || "Randomized trial", comparisonLabel: comp, mode: "controlled" };
  }
  if (hasSingleArm) {
    return { studyLabel: trialName || "Single-arm cohort", comparisonLabel: "No control arm", mode: "single-arm" };
  }
  if (hasQuoteOnly) {
    return {
      studyLabel: clipLabel(quoteSource, 40) || "Clinical guideline",
      comparisonLabel: "Guideline pathway",
      mode: "guideline",
    };
  }
  return {
    studyLabel: trialName || "Observational / bridged evidence",
    comparisonLabel: "No direct RCT comparator",
    mode: "single-arm",
  };
}

function findTrialName(graph: ArgumentGraph, claimIds: readonly string[]): string {
  for (const cid of claimIds) {
    const c = graph.claims.get(cid);
    if (!c) continue;
    const p = projectClaim(graph, cid);
    if (p.trials.length > 0) {
      return p.trials[0]!
        .split("-")
        .map(w => (/^(nct\d+|\d+|[ivx]+)$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
        .join("-");
    }
    for (const l of c.evidence) {
      if (l.result) {
        const r = graph.results.get(l.result)?.result as Record<string, unknown> | undefined;
        const tn = typeof r?.trialName === "string" ? r.trialName : typeof r?.study === "string" ? r.study : "";
        if (tn) return tn;
      }
    }
  }
  return "";
}

function clipLabel(raw: string, max: number): string {
  const clean = raw.replace(/\s+/g, " ").trim();
  return clean.length > max ? clean.slice(0, max - 1).trimEnd() + "…" : clean;
}

function shortOptionLabel(label: string): string {
  const clean = label.replace(/\s*\([^)]*\)\s*$/g, "").trim();
  return clipLabel(clean || label, 48);
}

function extractQuotes(graph: ArgumentGraph, opt: OptionProjection): CompiledCardQuote[] {
  const quotes: CompiledCardQuote[] = [];
  const seen = new Set<string>();
  const pairs: [string, "for" | "against"][] = [
    ...opt.argumentsFor.map(a => [a.claim, "for"] as [string, "for"]),
    ...opt.argumentsAgainst.map(a => [a.claim, "against"] as [string, "against"]),
  ];
  for (const [claimId, role] of pairs) {
    const claim = graph.claims.get(claimId);
    if (!claim) continue;
    const line = pickQuotableLine(graph, claim);
    if (!line) continue;
    if (seen.has(line.text)) continue;
    seen.add(line.text);
    quotes.push({ ...line, claimId, role });
    if (quotes.length >= 4) break;
  }
  return quotes;
}

function pickQuotableLine(
  graph: ArgumentGraph,
  claim: Claim,
): { text: string; sourceLabel: string; sourceUrl: string } | null {
  const rank = (l: EvidenceLine) => (l.direction === "supports" ? 0 : 2) + (l.quote ? 0 : 1);
  const sorted = [...claim.evidence].sort((a, b) => rank(a) - rank(b));
  for (const line of sorted) {
    if (line.quote && line.quote.text.trim().length > 20) {
      return {
        text: line.quote.text.trim(),
        sourceLabel: line.quote.label,
        sourceUrl: line.quote.url,
      };
    }
    if (line.result) {
      const cited = graph.results.get(line.result);
      const src = cited?.result.source;
      if (cited && src?.text && src.text.trim().length > 20 && src.text.length <= 650) {
        const loc = src.location ? `, ${src.location}` : src.section === "abstract" ? ", abstract" : "";
        const url = src.url && /^https:\/\//.test(src.url) ? src.url : pubmedUrl(cited.pmid);
        return {
          text: src.text.trim(),
          sourceLabel: `PubMed ${cited.pmid}${loc}`,
          sourceUrl: url,
        };
      }
    }
  }
  return null;
}

function decisionCancerParents(model: DecisionModel): Record<string, string> {
  const out: Record<string, string> = {};
  const cancers = new Set<string>([
    model.situation.cancer,
    ...model.options.flatMap(o => (Array.isArray(o.appliesTo) ? o.appliesTo : [o.appliesTo]).map(s => s.cancer)),
  ]);
  for (const c of cancers) {
    const chain = cancerAncestors(c);
    for (let i = 0; i < chain.length - 1; i++) {
      out[chain[i]!] = chain[i + 1]!;
    }
  }
  return out;
}

function defaultComparability(
  model: DecisionModel,
  cards: CompiledOptionCard[],
  pairs: OptionPair[],
): {
  mode: CompiledDecisionReport["comparabilityMode"];
  headline: string;
  narrative: CitedParagraph;
} {
  const h2h = pairs.filter(p => p.relation === "head-to-head");
  const incomp = pairs.filter(p => p.relation === "incomparable");
  const allGuideline = cards.length > 0 && cards.every(c => c.comparisonMode === "guideline");
  const allClaimIds = [...new Set(cards.flatMap(c => c.claims.map(x => x.id)))];
  const fallbackClaims = allClaimIds.slice(0, Math.min(4, allClaimIds.length));

  if (allGuideline) {
    return {
      mode: "guideline",
      headline: "Options follow guideline pathways and individual clinical suitability rather than a single ranking.",
      narrative: {
        text: `The ${cards.length} options in this decision reflect published clinical guideline criteria and patient-specific assessment gates rather than head-to-head trial rankings. Filter by clinical situation to see which pathway applies.`,
        claims: fallbackClaims.length ? fallbackClaims : ["untested"],
      },
    };
  }

  if (h2h.length > 0 && incomp.length === 0) {
    const h2hClaims = [...new Set(h2h.flatMap(p => p.claims))];
    return {
      mode: "head-to-head",
      headline: `Direct randomized comparisons exist across ${h2h.length} option ${h2h.length === 1 ? "pair" : "pairs"}.`,
      narrative: {
        text: `Unlike cross-trial choices, direct randomized evidence compares these options head to head. Review the GRADE certainty, follow-up maturity, and adverse-event trade-offs on each compiled option card below.`,
        claims: h2hClaims.length ? h2hClaims : fallbackClaims,
      },
    };
  }

  if (h2h.length > 0) {
    const h2hClaims = [...new Set(h2h.flatMap(p => p.claims))];
    const absenceClaims = cards.flatMap(c => c.claims.filter(x => x.role === "uncertain").map(x => x.id));
    return {
      mode: "mixed",
      headline: `Direct comparisons exist for ${h2h.length} ${h2h.length === 1 ? "pair" : "pairs"}; other options cannot be directly ranked.`,
      narrative: {
        text: `Some options in "${model.title}" have direct randomized comparisons, while other options were studied in separate trials or different patient groups. Filter by clinical situation to narrow to the eligible options and inspect which pairs were compared directly.`,
        claims: [...new Set([...h2hClaims, ...absenceClaims])].slice(0, 6),
      },
    };
  }

  const absenceClaims = [...new Set(cards.flatMap(c => c.claims.filter(x => x.role === "uncertain").map(x => x.id)))];
  const singleArmCount = cards.filter(c => c.comparisonMode === "single-arm").length;
  return {
    mode: "incomparable",
    headline: "No reported randomized trial directly compares these options head to head.",
    narrative: {
      text: `The ${cards.length} options in this model come from separate studies${singleArmCount > 0 ? ` (including ${singleArmCount} without a randomized control arm)` : ""} with differing populations, comparators, or settings. Because cross-trial comparisons cannot establish a winner, each option card below shows what its own study actually compared.`,
      claims: absenceClaims.length ? absenceClaims.slice(0, 6) : fallbackClaims,
    },
  };
}

function buildCompiledCard(
  graph: ArgumentGraph,
  model: DecisionModel,
  sliceId: string,
  opt: OptionProjection,
  pairs: OptionPair[],
  optionLabels: Map<string, string>,
  authored?: AuthoredOptionNarrative,
): CompiledOptionCard {
  const h2hPeers = pairs
    .filter(p => p.relation === "head-to-head" && (p.a === opt.id || p.b === opt.id))
    .map(p => {
      const peerId = p.a === opt.id ? p.b : p.a;
      return { peerId, peerLabel: optionLabels.get(peerId) ?? humanizeSlug(peerId), claimIds: p.claims };
    });

  const inferred = primaryStudyAndComparator(graph, opt, h2hPeers);
  const tierDisplay = tierDisplayForOption(graph, opt);

  const mapArg = (a: ArgumentProjection, role: "for" | "against"): CompiledCardClaim => {
    const proj = graph.claims.has(a.claim) ? projectClaim(graph, a.claim) : undefined;
    return {
      id: a.claim,
      role,
      summary: a.summary,
      statement: a.statement || proj?.statement || a.summary,
      kind: proj?.kind ?? "effect",
      tier: a.tier,
      tierDisplay: tierDisplayForClaim(graph, a.claim, a.tier),
      downgrades: a.downgrades.map(d => ({ domain: d.domain, steps: d.steps, reason: d.reason })),
      openDoubts: a.openDoubts,
      citedPmids: proj?.citedPmids ?? [],
      ongoingTrials: proj?.ongoingTrials ?? [],
      ...(proj?.safetyProfile ? { safetyProfile: proj.safetyProfile } : {}),
    };
  };

  const claims: CompiledCardClaim[] = [
    ...opt.argumentsFor.map(a => mapArg(a, "for")),
    ...opt.argumentsAgainst.map(a => mapArg(a, "against")),
    ...opt.uncertainties.map(u => {
      const proj = graph.claims.has(u.claim) ? projectClaim(graph, u.claim) : undefined;
      return {
        id: u.claim,
        role: "uncertain" as const,
        summary: u.statement || proj?.statement || humanizeSlug(u.claim),
        statement: u.statement || proj?.statement || humanizeSlug(u.claim),
        kind: proj?.kind ?? ("absence" as const),
        tier: "untested" as const,
        tierDisplay: "untested" as const,
        downgrades: [],
        openDoubts: proj?.openDoubts ?? 0,
        citedPmids: proj?.citedPmids ?? [],
        ongoingTrials: u.ongoingTrials,
      };
    }),
  ];

  const pmids = new Set<string>();
  const ncts = new Set<string>();
  for (const c of claims) {
    for (const p of c.citedPmids) pmids.add(p);
    for (const n of c.ongoingTrials) ncts.add(n);
  }

  const forText = opt.argumentsFor.map(a => a.summary).slice(0, 2).join(" ");
  const againstText = opt.argumentsAgainst.map(a => a.summary).slice(0, 1).join(" ");
  const compiledSummaryText = [forText, againstText].filter(Boolean).join(" ") || opt.label;
  const compiledDetailText = [
    opt.argumentsFor.map(a => a.summary).join(" "),
    opt.argumentsAgainst.length ? `Trade-offs and caveats: ${opt.argumentsAgainst.map(a => a.summary).join(" ")}` : "",
    opt.requiresPrior.length ? `Requires prior ${opt.requiresPrior.map(humanizeSlug).join(" and ")}.` : "",
  ]
    .filter(Boolean)
    .join(" ");

  const allClaimIds = claims.map(c => c.id);
  const forClaimIds = opt.argumentsFor.map(a => a.claim);
  const againstClaimIds = opt.argumentsAgainst.map(a => a.claim);
  const modelOption = model.options.find(o => o.id === opt.id);
  const effectiveVerdict = opt.benefitVerdict ?? opt.verdict;
  const evidenceFoundation =
    modelOption && effectiveVerdict === "supported"
      ? assessOptionFragility(graph, model, modelOption) ?? undefined
      : undefined;

  return {
    cardKey: `${model.id}/${opt.id}`,
    decisionId: model.id,
    optionId: opt.id,
    sliceId,
    label: opt.label,
    shortName: authored?.shortName ?? shortOptionLabel(opt.label),
    studyLabel: authored?.studyLabel ?? inferred.studyLabel,
    comparisonLabel: authored?.comparisonLabel ?? inferred.comparisonLabel,
    comparisonMode: inferred.mode,
    tier: opt.strongestFor,
    tierDisplay,
    tierRule: "strongest-argument-for",
    benefitVerdict: effectiveVerdict,
    // Narrow rollback (24 Dec, AUDIT-R1 stop rule): omit outcomeGrades and non-survival-guard outcomeLabel
    // until computeOptionOutcomeGrades checks direction, significance, and non-inferiority.
    ...(opt.survivalGuard?.triggered && opt.outcomeLabel ? { outcomeLabel: opt.outcomeLabel } : {}),
    ...(opt.survivalGuard?.triggered ? { survivalGuard: opt.survivalGuard } : {}),
    ...(opt.harmUncertain ? { harmUncertain: true } : {}),
    ...(opt.tolerability ? { tolerability: opt.tolerability } : {}),
    ...(evidenceFoundation ? { evidenceFoundation } : {}),
    cardSummary: authored?.cardSummary ?? {
      text: clipLabel(compiledSummaryText, 240),
      claims: (forClaimIds.length ? forClaimIds : allClaimIds).slice(0, 4),
    },
    detailNarrative: authored?.detailNarrative ?? {
      text: compiledDetailText || opt.label,
      claims: allClaimIds.slice(0, 6),
    },
    ...(authored?.watchFor
      ? { watchFor: authored.watchFor }
      : againstClaimIds.length
        ? {
            watchFor: {
              text: opt.argumentsAgainst.map(a => a.summary).slice(0, 2).join(" "),
              claims: againstClaimIds.slice(0, 3),
            },
          }
        : {}),
    branches: opt.branches,
    appliesTo: opt.appliesTo,
    intervention: opt.intervention,
    requiresPrior: opt.requiresPrior,
    conflictsWith: opt.conflictsWith,
    claims,
    openDefeaters: opt.openDefeaters,
    ...(opt.setAsideDoubts?.length ? { setAsideDoubts: opt.setAsideDoubts } : {}),
    ...(opt.trialRules?.length ? { trialRules: opt.trialRules } : {}),
    ...(opt.trialCaveats?.length ? { trialCaveats: opt.trialCaveats } : {}),
    papers: [...pmids].sort().map(pmid => ({ pmid, url: pubmedUrl(pmid) })),
    trials: [...ncts].sort().map(nctId => ({ nctId, url: trialUrl(nctId) })),
    quotes: extractQuotes(graph, opt),
    hasAuthoredNarrative: Boolean(authored),
  };
}

/**
 * Compile any `DecisionModel` into a complete `CompiledDecisionReport` + `CompiledOptionCard[]`.
 * Works deterministically for all 77 models on day one; when an authored `DecisionReportNarrative`
 * is provided, its verified framing, option groups, and plain-language summaries override the baseline.
 */
export function compileDecisionReport(
  graph: ArgumentGraph,
  model: DecisionModel,
  sliceId: string,
  config?: CompileConfig,
  narrative?: DecisionReportNarrative,
): CompiledDecisionReport {
  const overview = projectModelOverview(graph, model);
  const optionLabels = new Map(overview.options.map(o => [o.id, o.label]));

  const cards = overview.options.map(opt =>
    buildCompiledCard(graph, model, sliceId, opt, overview.pairs, optionLabels, narrative?.options?.[opt.id]),
  );

  const comp = defaultComparability(model, cards, overview.pairs);
  const comparators: ComparatorEntry[] = cards.map(card => {
    const h2hPairs = overview.pairs.filter(
      p => p.relation === "head-to-head" && (p.a === card.optionId || p.b === card.optionId),
    );
    return {
      optionId: card.optionId,
      leftLabel: card.shortName,
      rightLabel: card.comparisonLabel,
      studyLabel: card.studyLabel,
      mode: card.comparisonMode,
      peerOptionIds: h2hPairs.map(p => (p.a === card.optionId ? p.b : p.a)),
      claimIds: h2hPairs.length ? [...new Set(h2hPairs.flatMap(p => p.claims))] : card.claims.slice(0, 2).map(c => c.id),
    };
  });

  const questions: SituationFilterQuestion[] = (config?.questions ?? []).map(q => ({
    id: q.id,
    label: q.label,
    ...(q.hint ? { hint: q.hint } : {}),
    ...(q.unknownValue ? { unknownValue: q.unknownValue } : {}),
    options: q.options.map(o => ({
      value: o.value,
      label: o.label,
      ...(o.hint ? { hint: o.hint } : {}),
      ...(o.set
        ? { set: Object.fromEntries(Object.entries(o.set).map(([k, v]) => [k, [...(v ?? [])]])) }
        : {}),
      ...(o.cancer ? { cancer: o.cancer } : {}),
      ...(o.drugs ? { drugs: [...o.drugs] } : {}),
      ...(o.priorUnknown ? { priorUnknown: true } : {}),
    })),
  }));

  const optionGroups: ReportOptionGroup[] = narrative?.optionGroups?.length
    ? narrative.optionGroups
    : [{ id: "all-options", label: "Modelled options", options: cards.map(c => c.optionId) }];

  const keyClaimIds = [
    ...new Set([
      ...(narrative?.comparabilityNarrative.claims ?? comp.narrative.claims),
      ...(narrative?.lede.claims ?? []),
      ...cards.flatMap(c => c.claims.filter(x => x.role === "uncertain").map(x => x.id)),
    ]),
  ].filter(id => graph.claims.has(id));

  const allCitedClaims = overview.citedClaims;
  const lede: CitedParagraph = narrative?.lede ?? {
    text:
      config?.lede ||
      `Structured evidence summary for ${overview.title.toLowerCase()} (${overview.options.length} modelled options, ${allCitedClaims.length} cited claims).`,
    claims: allCitedClaims.slice(0, Math.min(4, allCitedClaims.length)),
  };

  const toolQuestions = config?.toolQuestions ?? [];
  const visitPrompt =
    narrative?.visitPrompt ??
    toolQuestions[0] ??
    `Which of these options fit my clinical history, test results, and treatment goals, and what trade-offs matter most right now?`;

  return {
    decisionId: model.id,
    sliceId,
    cancer: overview.cancer,
    title: overview.title,
    questionTitle: narrative?.questionTitle ?? config?.title ?? overview.title,
    situation: overview.situation,
    situationText: overview.situationText,
    cancerParents: decisionCancerParents(model),
    narrativeStatus: narrative ? "authored" : "compiled",
    ...(narrative?.reviewedOn ? { reviewedOn: narrative.reviewedOn } : {}),
    evidenceDigest: computeEvidenceDigest(graph, allCitedClaims),
    lede,
    comparabilityMode: comp.mode,
    comparabilityHeadline: narrative?.comparabilityHeadline ?? comp.headline,
    comparabilityNarrative: narrative?.comparabilityNarrative ?? comp.narrative,
    comparators,
    pairs: overview.pairs,
    headToHeadCount: overview.pairs.filter(p => p.relation === "head-to-head").length,
    incomparableCount: overview.pairs.filter(p => p.relation === "incomparable").length,
    optionGroups,
    questions,
    visitPrompt,
    toolQuestions,
    notes: config?.notes ?? [],
    keyClaimIds,
    optionCount: cards.length,
    cards,
  };
}
