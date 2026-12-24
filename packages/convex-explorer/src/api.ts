import { makeFunctionReference } from "convex/server";

export type Json = string | number | boolean | null | Json[] | Fields;
export type Fields = { [field: string]: Json };
export type Slice = {
  id: string;
  title: string;
  claims: number;
  defeaters: number;
  openDefeaters?: number;
  bindings: number;
  cohorts: number;
  decisions: number;
  inputs: number;
  consumers: number;
};
type Counts = { kind: string; count: number }[];
export type FacetOption = { value: string; label: string; count: number };
export type ClaimFacets = {
  cancers: FacetOption[];
  subtypes: FacetOption[];
  settings: FacetOption[];
  stages: FacetOption[];
  rcb: FacetOption[];
  drugs: FacetOption[];
  targets: FacetOption[];
  payloads: FacetOption[];
  endpoints: FacetOption[];
  claimKinds: FacetOption[];
};
export type DoubtScopeSource =
  | { kind: "registry" | "paper" | "protocol" | "label"; ref: string; path: string; quote: string; quoteSha256: string }
  | { kind: "authored-judgement"; note: string };

export type DoubtScopeAtom =
  | { atom: "dimension"; dimension: string; values: string[] }
  | { atom: "finding"; finding: string; values: string[] }
  | { atom: "number"; quantity: string; unit: string; min?: number; max?: number; minExclusive?: boolean; maxExclusive?: boolean }
  | { atom: "window"; from: string; to: string; unit: string; min?: number; max?: number }
  | { atom: "treatment"; agentOrClass: string; settings?: string[]; outcome?: string; combinedWith?: string; window?: string; count?: { min?: number; max?: number; unit: string } }
  | { atom: "text"; text: string };

export type DoubtScopeCriterion =
  | DoubtScopeAtom
  | { all: DoubtScopeCriterion[] }
  | { any: DoubtScopeCriterion[] }
  | { not: DoubtScopeCriterion }
  | { unless: { rule: DoubtScopeCriterion; except: DoubtScopeCriterion } };

export type DoubtScopeRule = {
  id: string;
  subject: { kind: "trial" | "option-limit" | "doubt"; id: string };
  statedAs: "required" | "excluded" | "permitted";
  criterion: DoubtScopeCriterion;
  reach: { kind: "all" } | { kind: "arm" | "cohort" | "part" | "stated-group"; text: string };
  source: DoubtScopeSource;
  trust: "checked" | "quoted" | "inferred" | "rejected";
  lost: string[];
};

export type SetAsideDoubtRow = {
  id: string;
  kind: string;
  statement: string;
  ruleId: string;
  reason: string;
  witness: { ruleIds: string[]; atoms: DoubtScopeAtom[] };
  source: DoubtScopeSource;
};

export type TrialCaveatRow = {
  ruleId: string;
  trialId: string;
  trialLabel: string;
  statedAs: "required" | "excluded" | "permitted";
  trust: "checked" | "quoted" | "inferred" | "rejected";
  reason: string;
  atoms: DoubtScopeAtom[];
  missing: string[];
  source: DoubtScopeSource;
};

export type ClaimDefeater = {
  id: string;
  kind: string;
  status: string;
  statement: string;
  appliesWhen?: DoubtScopeRule;
};
export type ClaimPremise = {
  id: string;
  sliceId: string;
  kind: string;
  statement: string;
  evidenceCount: number;
  searchesCount: number;
  openDefeatersCount: number;
  hasConflict?: boolean;
  applicabilityNotes: string[];
};
export type ClaimDecision = {
  sliceId: string;
  id: string;
  title: string;
};
export type ClaimEvidenceItem = {
  resultId: string;
  key: string;
  rev: string;
  pmid?: string | null;
  paperId?: string | null;
  paperTitle?: string | null;
  paperYear?: number | null;
  hasConflict: boolean;
  direction?: string;
  inference?: string;
  applicability?: Record<string, string>;
  overlapNote?: string;
  quoteLabel?: string;
  quoteUrl?: string;
  quoteCheckedOn?: string;
  quoteText?: string;
  /** Optional (newer editions): what a source conflict is about, and whether it changes the kept estimate. */
  conflictKind?: string | null;
  conflictAffectsEstimate?: boolean | null;
  body: Fields | null;
};
/** A typed transferability assumption on a claim (docs/TRANSFERABILITY-ASSUMPTIONS.md). Newer editions only. */
export type ClaimAssumptionSummary = {
  id: string;
  /** TRANSFER_KINDS, e.g. "effect-homogeneity", "baseline-exchangeability", "endpoint-equivalence". */
  kind: string;
  statement: string;
  /** Premise claim ids the estimate is carried from. */
  from: string[];
  /** The differences it crosses, as situation dimensions or "endpoint", "timeOrigin" and the like. */
  bridges: string[];
  /** "relative-effect" | "absolute-risk" | "hazard-shape" | "null-effect" | "direction-only". */
  carries: string;
  /** "no-effect" | "smaller-effect" | "source-does-not-apply" | "unknown-direction". */
  failsTo: string;
  status: "contested" | "qualified" | "unchallenged";
  /** The absence claim whose searches found no direct test. */
  untestedPer?: string | null;
  /** Claims that argue the assumption holds. */
  warrant?: string[];
  parameter?: { value: number; unit: string; basis: string; claim?: string; note?: string } | null;
  sourceSummary?: string | null;
  targetSummary?: string | null;
};
export type ClaimCompositionScenario = {
  label: string;
  valuePercent: number;
  kind: "central" | "assumption-fails" | "ci-lower" | "ci-upper";
  assumption?: { claim: string; assumption: string } | null;
};
/** A model input composed from a baseline rate and carried ratios. Conditional: never a measured trial rate. */
export type ClaimCompositionSummary = {
  inputId: string;
  label: string;
  endpoint: string;
  timeOrigin: string;
  landmarkValue: number;
  landmarkUnit: string;
  baselineClaimId: string;
  baselineGroup: string;
  baselinePercent: number;
  centralPercent: number;
  standing: string;
  scenarios: ClaimCompositionScenario[];
};
export type ClaimRow = Row & {
  sliceId: string;
  claimId: string;
  statement: string;
  claimKind: string;
  cancer: string;
  subtypes: string[];
  settings: string[];
  stages: string[];
  rcb: string[];
  drugs: string[];
  strategies: string[];
  targets: string[];
  payloads: string[];
  endpoint: string | null;
  signal: string;
  isZeroCount: boolean;
  hasConflict: boolean;
  premiseHasConflict?: boolean;
  isExtrapolated?: boolean;
  extrapolatedFrom?: string | null;
  rcbDirect?: boolean;
  inDecision: boolean;
  decisions: ClaimDecision[];
  premises: ClaimPremise[];
  evidenceKey: string | null;
  pmid: string | null;
  paperId: string | null;
  paperTitle: string | null;
  paperYear: number | null;
  openDefeatersCount: number;
  defeaters: ClaimDefeater[];
  evidenceItems: ClaimEvidenceItem[];
  evidenceBody?: Fields | null;
  /**
   * Optional fields from newer editions. Each has a client-side fallback, so older data still renders:
   * the design flag and substantive count separate "no control group" from a real open dispute, and the drug roles
   * order intervention before comparator.
   */
  isSingleArmDesign?: boolean | null;
  substantiveOpenDefeatersCount?: number | null;
  interventionDrugs?: string[] | null;
  comparatorDrugs?: string[] | null;
  conflictKind?: string | null;
  conflictAffectsEstimate?: boolean | null;
  /** Optional (newer editions): canonical kernel GRADE tier from `reasoner.gradeClaim` so fallback UI never diverges. */
  gradeTier?: "high" | "moderate" | "low" | "very-low" | "untested" | null;
  /** Optional (newer editions): typed transferability assumptions and the composed estimates the claim holds. */
  hasTypedAssumptions?: boolean | null;
  hasContestedAssumptions?: boolean | null;
  assumptions?: ClaimAssumptionSummary[];
  compositions?: ClaimCompositionSummary[];
};
export type ClaimSort = "priority" | "relevance" | "newest";
export type ClaimSearchArgs = {
  q?: string;
  claimId?: string;
  claimKey?: string;
  paperId?: string;
  pmid?: string;
  pmids?: string[];
  cancer?: string;
  subtype?: string;
  setting?: string;
  stage?: string;
  rcb?: string;
  drug?: string;
  target?: string;
  payload?: string;
  endpoint?: string;
  claimKind?: string;
  sliceId?: string;
  signal?: string;
  hasConflict?: boolean;
  hideZero?: boolean;
  inDecision?: boolean;
  transfer?: "typed" | "contested";
  sort?: ClaimSort;
  offset?: number;
  limit?: number;
};
export type SchemaCatalogSnapshot = {
  generatedAt: string;
  usage: {
    kinds: Record<string, number>;
    statuses: Record<string, number>;
    paperResultKinds: Record<string, number>;
    groupBases: Record<string, number>;
    timeOrigins: Record<string, number>;
    endpoints: Record<string, number>;
    claimKinds: Record<string, number>;
    inferences: Record<string, number>;
    transferKinds: Record<string, number>;
    defeaterKinds: Record<string, number>;
    defeaterStatuses: Record<string, number>;
    situationDimensions: Record<string, number>;
  };
  totals: {
    entities: number;
    paperResults: number;
    claims: number;
    bindings: number;
    cohorts: number;
    defeaters: number;
    decisionModels: number;
    backfillSidecars?: number;
    backfillProvenance?: number;
  };
};
export type Stats = {
  commit: string;
  syncedAt: string;
  editionSeq: number | null;
  editionManifestSha256: string | null;
  editionContentSha256: string | null;
  totalEntities: number;
  totalEdges: number;
  totalEvidenceRows: number;
  totalPaperResults: number;
  totalClaims: number;
  totalDefeaters: number;
  totalOpenDefeaters?: number | null;
  totalBindings: number;
  totalCohorts: number;
  totalDecisionModels: number;
  totalSlices: number;
  totalConflicts: number;
  conflictPapers: number;
  fullTextPapers: number;
  entityCounts: Counts;
  evidenceCounts: Counts;
  slices: Slice[];
  claimFacets?: ClaimFacets | null;
  schemaCatalog?: SchemaCatalogSnapshot | null;
};
export type Edition = {
  seq: number;
  manifestSha256: string;
  contentSha256: string;
  rows: number;
  bytes: number;
  parentSeq: number | null;
};
export type OverviewData = {
  stats: Stats | null;
  tip: { seq: number; inFlight: string | null; published: number | null };
  editions: Edition[];
};
export type Entity = {
  entityId: string;
  kind: string;
  name: string;
  tldr: string;
  pmid?: string;
  doi?: string;
  nctId?: string;
  year?: number;
  status?: string;
  phase?: string;
  paperType?: string;
  journal?: string;
  hasFullText: boolean;
  resultCount: number;
  conflictCount: number;
  edgeCount: number;
  tags: string[];
};
export type Edge = {
  toId: string;
  toKind: string;
  toName: string;
  toTldr?: string;
  direction: "out" | "in";
  relation: string;
};
export type Identity = { kind: string; key: string };
/**
 * Schema v3 facets of one paper result, read from the evidence index (`explorerEvidenceIndex`). Absent for a row the
 * version 3 registries do not describe. `endpointCodeFrom` says who decided the canonical code: "review" (a reviewer) and
 * "label" (version 2 read the label) are decisions; "rule" is an unreviewed label rule and "suggested" awaits a reviewer.
 */
export type ResultFacets = {
  endpointCode?: string;
  endpointFamily?: string;
  endpointCodeFrom?: "review" | "label" | "rule" | "suggested";
  hasSubgroup?: boolean;
  subgroupFamily?: string;
  subgroupFormedAt?: string;
  subgroupPrespecified?: boolean;
  subgroupStrata?: string[];
  subgroupTimingAt?: string;
  subgroupTimingInferred?: boolean;
  subgroupFormedAtInferred?: boolean;
  timeOrigin?: string;
  timeOriginInferred?: boolean;
  hasInteractionTest?: boolean;
  interactionTestGap?: boolean;
  interactionTestGapKind?: "unreported" | "no-interaction-test" | "inaccessible" | "figure-only" | "supplement-only";
  subgroupConflict?: boolean;
};
export type Row = Identity & { rev: string; group?: string | null; body: Fields | null; facets?: ResultFacets };
export type HeadRow = Row & { ordinal?: number; seq: number };
export type Evidence = Row & {
  group: string | null;
  title: string;
  subtitle: string | null;
  hasConflict: boolean;
  conflictNote: string | null;
  resultKind: string | null;
  entityId: string | null;
};
export type TrialSpecValue = {
  path: string;
  value: Json;
  fillMethod: "code-copied" | "registry-model";
  quote: string;
  sourceLabel: string;
  sourceUrl: string;
  section?: "inclusion" | "exclusion";
  checkedOn?: string;
  grade: "OK" | "P2";
};
export type TrialSpecGate = {
  id: string;
  authorityKind: string;
  gateStrength: string;
  claimIds: string[];
  resultIds: string[];
  specIds: string[];
  branches: { met: string; unmet: string };
  reversalTriggers: { factKind: string; condition: { kind: string; specId: string; path: string } }[];
};
export type TrialSpecPassage = {
  topic: "schedule" | "cns" | "surgery" | "testing";
  heading: string;
  section?: "inclusion" | "exclusion";
  leadIns: string[];
  text: string;
  sourceLabel: string;
  sourceUrl: string;
  checkedOn: string;
};
export type TrialSpecRecord = {
  specId: string;
  trialId: string;
  nctId?: string | null;
  studyLabel: string;
  authorityKind: string;
  gateStrength: string;
  wave: string;
  codeValueCount: number;
  modelValueCount: number;
  heldValueCount: number;
  rejectedValueCount: number;
  hasGate: boolean;
  sha256: string;
  spec: Fields;
  values: TrialSpecValue[];
  passages?: TrialSpecPassage[];
  gaps: string[];
  gate?: TrialSpecGate;
  summary?: {
    codeCopied: number;
    registryModel: number;
    heldPaperModel: number;
    rejectedOrUngraded: number;
    gateDropped: number;
  };
};
export type EntityDetail = {
  entity: Entity;
  payload: Fields;
  edgesByKind: Record<string, Edge[]>;
  totalEdgesLoaded: number;
  linkedPmids: string[];
  paperResults: HeadRow[];
  trialSpec?: TrialSpecRecord | null;
};
export type HistoryData = Identity & {
  head: {
    status: "live" | "retired";
    rev: string | null;
    seq: number;
    group: string | null;
    ordinal: number | null;
  } | null;
  body: Fields | null;
  revisions: {
    op: "put" | "retire";
    rev: string | null;
    bytes: number;
    createdSeq: number;
    supersededSeq: number | null;
    changeset: string;
    author: string;
  }[];
};
export type Sort = "name" | "results" | "conflicts" | "year" | "edges";
type SearchArgs = { q?: string; kind?: string; limit?: number };
export type EntitySearchArgs = SearchArgs & {
  hasFullText?: boolean;
  hasResults?: boolean;
  onlyConflicts?: boolean;
  phase?: string;
  paperType?: string;
  status?: string;
  tag?: string;
  sort?: Sort;
  cursor?: string;
  entityIds?: string[];
};

export type ArticleTable = {
  type: "table";
  id: string;
  label?: string;
  caption?: string;
  headers: string[][];
  rows: string[][];
  spans?: Record<string, { colSpan: number; rowSpan: number }>;
  foot?: string;
};
export type Article = {
  pmid: string;
  pmcid: string;
  doi: string;
  title: string;
  journal: string;
  authors: string;
  year: string;
  pubType: string;
  isOpenAccess: boolean;
  sourceKind: "pmc-fulltext" | "abstract-only" | "metadata-only";
  truncated?: boolean;
  pdfUrl?: string | null;
  pdfBytes?: number | null;
  pdfStatus?: "stored" | "unavailable" | "non-oa" | "error" | null;
  externalUrls: { pubmed?: string; pmc?: string; doi?: string };
  abstract: { id: string; heading?: string; text: string }[];
  sections: {
    id: string;
    heading: string;
    level: number;
    blocks: (ArticleTable | { type: "paragraph"; id: string; text: string })[];
  }[];
};

export type DecisionReportParagraph = {
  text: string;
  claims: string[];
};

export type DecisionReportGroup = {
  id: string;
  label: string;
  summary?: string;
  options: string[];
};

export type DecisionSituationAnswer = {
  value: string;
  label: string;
  hint?: string;
  set?: Record<string, string[]>;
  cancer?: string;
  drugs?: string[];
  priorUnknown?: boolean;
};

export type DecisionSituationQuestion = {
  id: string;
  label: string;
  hint?: string;
  unknownValue?: string;
  options: DecisionSituationAnswer[];
};

export type DecisionComparatorEntry = {
  optionId: string;
  leftLabel: string;
  rightLabel: string;
  studyLabel: string;
  mode: "head-to-head" | "controlled" | "single-arm" | "guideline";
  peerOptionIds: string[];
  claimIds: string[];
};

export type SafetyProfileCategory =
  | "favorable-comparable"
  | "uncomfortable-manageable"
  | "burden-limiting"
  | "severe-organ-risk";

export type SafetyPricedInBenefit =
  | "priced-in-itt"
  | "not-priced-per-protocol"
  | "not-priced-late-or-fatal-vs-surrogate"
  | "not-priced-patient-risk";

export type TolerabilityStanding =
  | "elevated-patient-risk"
  | "severe-organ-risk"
  | "burden-limiting"
  | "manageable"
  | "favorable"
  | "unmeasured";

export type TolerabilityPricedInBenefit = SafetyPricedInBenefit | "not-applicable";

export type SafetyProfileSourceRow = {
  ref: string;
  url?: string;
  quote: string;
  quoteSha256: string;
};

export type SafetyProfileRow = {
  category: SafetyProfileCategory;
  tolerabilityStanding?: Exclude<TolerabilityStanding, "elevated-patient-risk" | "unmeasured">;
  pricedInBenefit: SafetyPricedInBenefit;
  discontinuationRate?: string | null;
  doseReductionRate?: string | null;
  elevatedRiskWhen?: DoubtScopeCriterion | null;
  trust: "checked" | "quoted" | "inferred" | "rejected";
  lost?: string[];
  source?: SafetyProfileSourceRow;
};

export type TolerabilityClaimSummaryRow = {
  claimId: string;
  statement: string;
  summary: string;
  tier: string;
  category: SafetyProfileCategory;
  standing: Exclude<TolerabilityStanding, "elevated-patient-risk" | "unmeasured">;
  pricedInBenefit: SafetyPricedInBenefit;
  trust: "checked" | "quoted" | "inferred" | "rejected";
  discontinuationRate?: string | null;
  doseReductionRate?: string | null;
  elevatedRiskWhen?: DoubtScopeCriterion | null;
  patientRiskMet?: boolean;
  source?: SafetyProfileSourceRow;
};

export type TolerabilityAssessmentRow = {
  standing: TolerabilityStanding;
  pricedInBenefit: TolerabilityPricedInBenefit;
  claims: {
    favorable: TolerabilityClaimSummaryRow[];
    manageable: TolerabilityClaimSummaryRow[];
    tolerability: TolerabilityClaimSummaryRow[];
    severeHarm: TolerabilityClaimSummaryRow[];
  };
  quotedClaims: TolerabilityClaimSummaryRow[];
  patientRiskWitnesses: string[];
};

export type BenefitVerdict = "ineligible" | "undetermined" | "contested" | "supported" | "uncertain" | "not-supported";

export type OutcomeBucketRow = "survival" | "progression" | "response" | "function";
export type OutcomeStatusRow = "benefit" | "similar" | "worse" | "contested" | "not-known";
export type OutcomeLineRow = {
  bucket: OutcomeBucketRow;
  label: string;
  status: OutcomeStatusRow;
  tier: "high" | "moderate" | "low" | "very-low" | "untested";
  forClaims: string[];
  againstClaims: string[];
  summary: string;
};
export type OptionOutcomeGradesRow = Record<OutcomeBucketRow, OutcomeLineRow>;
export type SurvivalGuardRow = {
  triggered: boolean;
  claimId?: string;
  resultId?: string;
  estimate?: number;
  lower?: number;
  upper?: number;
  tier?: string;
  reason?: string;
};

export type EvidenceFoundationKind = "single-study" | "joint-studies" | "multi-study";

export type StudySupportSummaryRow = {
  studyId: string;
  studyLabel: string;
  randomized: boolean;
  sampleSize: number | null;
  certainty: string;
  primaryClaimId: string;
  primaryClaimSummary: string;
  primaryEndpoint: string | null;
  resultIds: string[];
  verdictWithout: BenefitVerdict;
  critical: boolean;
};

export type OptionEvidenceFoundationRow = {
  kind: EvidenceFoundationKind;
  label: string;
  studyCount: number;
  criticalStudies: StudySupportSummaryRow[];
  studies: StudySupportSummaryRow[];
  primaryStudy: StudySupportSummaryRow;
  whatWouldChange: string;
};

export type DecisionCardClaim = {
  id: string;
  role: "for" | "against" | "uncertain";
  summary: string;
  statement: string;
  kind: string;
  tier: string;
  tierDisplay: "high" | "moderate" | "low" | "very-low" | "guideline" | "untested";
  downgrades: { domain: string; steps: number; reason: string }[];
  openDoubts: number;
  citedPmids: string[];
  ongoingTrials: string[];
  safetyProfile?: SafetyProfileRow;
};

export type DecisionCardQuote = {
  text: string;
  sourceLabel: string;
  sourceUrl: string;
  claimId: string;
  role: "for" | "against";
};

export type DecisionCardRow = {
  cardKey: string;
  decisionId: string;
  optionId: string;
  sliceId: string;
  label: string;
  shortName: string;
  studyLabel: string;
  comparisonLabel: string;
  comparisonMode: DecisionComparatorEntry["mode"];
  tier: string;
  tierDisplay: DecisionCardClaim["tierDisplay"];
  tierRule: string;
  benefitVerdict?: BenefitVerdict;
  outcomeGrades?: OptionOutcomeGradesRow;
  outcomeLabel?: string;
  survivalGuard?: SurvivalGuardRow;
  harmUncertain?: boolean;
  tolerability?: TolerabilityAssessmentRow;
  evidenceFoundation?: OptionEvidenceFoundationRow;
  cardSummary: DecisionReportParagraph;
  detailNarrative: DecisionReportParagraph;
  watchFor?: DecisionReportParagraph;
  branches: Record<string, string | string[]>[];
  appliesTo: string[];
  intervention: string[];
  requiresPrior: string[];
  conflictsWith: string[];
  claims: DecisionCardClaim[];
  openDefeaters: { id: string; kind: string; statement: string; appliesWhen?: DoubtScopeRule }[];
  setAsideDoubts?: SetAsideDoubtRow[];
  trialRules?: DoubtScopeRule[];
  trialCaveats?: TrialCaveatRow[];
  papers: { pmid: string; url: string }[];
  trials: { nctId: string; url: string }[];
  quotes: DecisionCardQuote[];
  hasAuthoredNarrative: boolean;
};

export type DecisionReportRow = {
  decisionId: string;
  sliceId: string;
  cancer: string;
  title: string;
  questionTitle: string;
  situation: Record<string, string | string[]>;
  situationText: string;
  cancerParents: Record<string, string>;
  narrativeStatus: "authored" | "compiled";
  reviewedOn?: string;
  evidenceDigest?: string;
  lede: DecisionReportParagraph;
  comparabilityMode: "head-to-head" | "mixed" | "incomparable" | "guideline";
  comparabilityHeadline: string;
  comparabilityNarrative: DecisionReportParagraph;
  comparators: DecisionComparatorEntry[];
  headToHeadCount: number;
  incomparableCount: number;
  optionGroups: DecisionReportGroup[];
  questions: DecisionSituationQuestion[];
  visitPrompt: string;
  toolQuestions: string[];
  notes: string[];
  keyClaimIds: string[];
  optionCount: number;
  cards: DecisionCardRow[];
};

export type ReaderFeedbackCategory =
  | "wrong-figure"
  | "missing-source"
  | "eligibility-edge-case"
  | "confusing-wording"
  | "other";

export type SubmitFeedbackArgs = {
  category: ReaderFeedbackCategory;
  note: string;
  clientKey?: string;
  website?: string;
  pageUrl?: string;
  surface?: string;
  recordKind?: string;
  recordId?: string;
  recordLabel?: string;
  nctId?: string;
  pmid?: string;
  fieldPath?: string;
  trustTier?: string;
  displayedValue?: string;
  quote?: string;
};

export type SubmitFeedbackResult =
  | { ok: true; accepted: boolean; id?: string }
  | { ok: false; code: "validation" | "rate_limited"; error: string; retryAfterSec?: number };

export const api = {
  getArticle: makeFunctionReference<"action", { pmid?: string; pmcid?: string; url?: string }, Article | null>(
    "articles:getArticle",
  ),
  submitFeedback: makeFunctionReference<"mutation", SubmitFeedbackArgs, SubmitFeedbackResult>(
    "explorer:submitFeedback",
  ),
  overview: makeFunctionReference<"query", Record<string, never>, OverviewData>("explorer:overview"),
  searchEntities: makeFunctionReference<
    "query",
    EntitySearchArgs,
    { items: Entity[]; mode: "browse" | "search" | "ids"; continueCursor?: string | null; isDone?: boolean }
  >("explorer:searchEntities"),
  getEntity: makeFunctionReference<"query", { entityId: string }, EntityDetail | null>("explorer:getEntity"),
  getTrialSpec: makeFunctionReference<"query", { trialId?: string; nctId?: string }, TrialSpecRecord | null>(
    "explorer:getTrialSpec",
  ),
  getPaperResults: makeFunctionReference<
    "query",
    { pmid: string; onlyConflicts?: boolean; limit?: number },
    { pmid: string; paper: Entity | null; rows: HeadRow[] }
  >("explorer:getPaperResults"),
  searchEvidence: makeFunctionReference<
    "query",
    SearchArgs & { group?: string; hasConflict?: boolean },
    { items: Evidence[]; incomplete?: boolean }
  >("explorer:searchEvidence"),
  searchClaims: makeFunctionReference<
    "query",
    ClaimSearchArgs,
    {
      items: ClaimRow[];
      totalMatched: number;
      offset: number;
      hasMore: boolean;
      truncated: boolean;
      truncationReason?: "scan" | "search" | null;
    }
  >("explorer:searchClaims"),
  getSlice: makeFunctionReference<
    "query",
    { sliceId: string; kind?: string; limit?: number },
    { sliceId: string; sections: Record<string, HeadRow[]> }
  >("explorer:getSlice"),
  getDecisionReport: makeFunctionReference<
    "query",
    { decisionId?: string; sliceId?: string },
    DecisionReportRow | null
  >("explorer:getDecisionReport"),
  getRevisionHistory: makeFunctionReference<"query", Identity, HistoryData>("explorer:getRevisionHistory"),
};
