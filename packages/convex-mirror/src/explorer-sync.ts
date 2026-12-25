/**
 * Single-process, in-memory sync & verification CLI for the Convex-only OnCo Explorer. Run it from the repository root
 * on Node through tsx (never Bun for `sync`: the revisions it computes depend on the runtime's zlib, see revision-runtime.ts):
 *
 *   npx tsx packages/convex-mirror/src/explorer-sync.ts sync [--promote-evidence] [--skip-evidence] [--skip-edges] [--all-edges] [--workers N] [--config FILE] [--allow-remote]
 *   npx tsx packages/convex-mirror/src/explorer-sync.ts status [--convex-url URL]
 *   npx tsx packages/convex-mirror/src/explorer-sync.ts verify [--convex-url URL]
 *
 * Zero temp files, zero gzip round-trips, zero subprocess hops: loads `graph()`, `paperResults`, and `argumentData`
 * once in memory and streams idempotent diffs straight to Convex. The default sync needs the matching published
 * edition and writes derived tables only. Evidence promotion is opt-in (`--promote-evidence`) so `edition-cutover.ts`
 * owns the published edition.
 */
import { forgetSyncManifests, openSyncManifest } from "./sync-manifest";
import { recordDownload } from "./shared-cache";
import { buildSchemaCatalog } from "./schema-catalog";
import { loadLocalBackfillProvenance, loadLocalBackfillSidecars } from "./backfill-sync";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { siteAuxObject } from "../../../src/lib/convex-site";
import { parseArgs } from "node:util";
import { convexEdition, readLock } from "../../../src/lib/convex-edition";
import type { ArgumentGraph, AssumptionRef, AssumptionStatus, Claim, ModelInput } from "../../../src/lib/reasoning/argument";
import { STRATEGY_COMPONENTS } from "../../../src/lib/reasoning/intervention";
import { dimensionLabel, dimensionValueLabel } from "../../../src/lib/reasoning/reasoning-labels";
import { compileDecisionReport, type CompiledOptionCard } from "../../../src/lib/reasoning/decision-report-schema";
import { verifyDecisionNarrative } from "../../../src/lib/reasoning/decision-report-verify";
import { canonical } from "../convex/lib/canonical.js";
import { COLLECTIONS } from "../convex/lib/collections.js";
import {
  byteBatches,
  createRpcClient,
  loadConfig,
  mapPool,
  queryPublic,
  REPO_ROOT,
  sha256Hex,
  type RpcClient,
} from "./client";
import { sliceEvidenceBody } from "./edition-cutover";
import { assertRevisionRuntime, describeRuntime, isEntryPoint } from "./revision-runtime";
import { contentResultKeys } from "./result-key";
import { paperResultsV3Reader } from "../../../src/lib/paper-results-v3";
import { buildProtocolSpecs, cohortProtocolToSpec, type CohortProtocolRow, type ProtocolSpec } from "../../../src/lib/reasoning/protocol-spec";
import { protocolSummariesByTrial, resultFacets, trialLookup, type ProtocolSummary, type ResultFacets } from "./explorer-facets";
import { reconcileSkippedEvidence, syncEvidenceRows, type EditionSummary, type EvidenceKind, type EvidenceRow } from "./evidence";

export function resolveSyncEvidenceMode(opts: { skipEvidence?: boolean; promoteEvidence?: boolean }): boolean {
  if (opts.skipEvidence && opts.promoteEvidence) {
    throw new Error("Cannot combine --skip-evidence and --promote-evidence");
  }
  return !opts.promoteEvidence;
}

/** The slice registry row, built by the same function as the edition writer's (edition-cutover.ts). */
export const buildSliceEvidenceBody = sliceEvidenceBody;

/**
 * The registry body for slice `ordinal`, built from the slices as authored. The Explorer corpus also keeps a JSON
 * projection of the slices for its own use; that projection drops undefined-valued keys, so a revision built from it
 * differs from the head the edition writer stored.
 */
export function authoredSliceBody(authored: ReadonlyArray<readonly [string, Record<string, unknown[]>]>, ordinal: number, sliceId: string) {
  if (authored[ordinal]?.[0] !== sliceId) throw Error("Slice order differs from the authored slices: " + sliceId);
  return buildSliceEvidenceBody(authored[ordinal][1]);
}

function readOptionalPaperIds(root = REPO_ROOT): Record<string, { title?: string; year?: number }> {
  const file = path.join(root, "src", "data", "paper-ids.json");
  if (existsSync(file)) {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as {
      ids?: Record<string, { title?: string; year?: number }>;
    };
    return parsed.ids ?? {};
  }
  if (root === REPO_ROOT) {
    try {
      return siteAuxObject<Record<string, { title?: string; year?: number }>>("paper-ids/ids");
    } catch {
      return {};
    }
  }
  return {};
}

const clip = (text: string, max: number) => (text.length > max ? text.slice(0, max - 1) + "…" : text);
const cleanText = (parts: Array<string | number | undefined | null>, max: number) =>
  clip(
    parts
      .filter(p => p !== undefined && p !== null && String(p).trim())
      .map(String)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim(),
    max,
  );

type CollectionName = keyof typeof COLLECTIONS;
const COLLECTION_KEYS = new Set<string>(Object.keys(COLLECTIONS));
const isCollection = (k: string): k is CollectionName => COLLECTION_KEYS.has(k);
const INDEXED_COLLECTIONS = new Set<CollectionName>(["decisions", "claims", "defeaters", "cohorts"]);

const MEMBER_KEY: Record<CollectionName, (m: Record<string, string>) => [key: string, graphId: string]> = {
  claims: m => [m.id, m.id],
  defeaters: m => [m.id, m.id],
  cohorts: m => [m.id, m.id],
  inputs: m => [m.id, m.id],
  decisions: m => [m.id, m.id],
  bindings: m => [m.result, m.result],
  consumers: m => [`${m.tool}#${m.card}`, ""],
};

export type ExplorerDecisionCardDoc = {
  cardKey: string;
  decisionId: string;
  optionId: string;
  sliceId: string;
  label: string;
  shortName: string;
  tier: string;
  tierDisplay: string;
  studyLabel: string;
  comparisonLabel: string;
  searchText: string;
  sha256: string;
  payloadJson: string;
};

/** Build one `explorerDecisionCards` document from a compiled card (additive Q4 benefit + tolerability inside `payloadJson`). */
export function buildExplorerDecisionCardDoc(card: CompiledOptionCard): ExplorerDecisionCardDoc {
  const cardJson = JSON.stringify(card);
  const cardBase = {
    cardKey: card.cardKey,
    decisionId: card.decisionId,
    optionId: card.optionId,
    sliceId: card.sliceId,
    label: card.label,
    shortName: card.shortName,
    tier: card.tier,
    tierDisplay: card.tierDisplay,
    studyLabel: card.studyLabel,
    comparisonLabel: card.comparisonLabel,
    searchText: cleanText(
      [
        card.cardKey,
        card.shortName,
        card.label,
        card.studyLabel,
        card.comparisonLabel,
        card.cardSummary.text,
        ...card.intervention,
        ...card.claims.map(c => c.id),
      ],
      3000,
    ),
    payloadJson: cardJson,
  };
  return { ...cardBase, sha256: sha256Hex(canonical(cardBase)) };
}

export type ExplorerEdge = {
  toId: string;
  toKind: string;
  toName: string;
  toTldr?: string;
  direction: "out" | "in";
  relation: string;
};

export type ExplorerEntityDoc = {
  entityId: string;
  kind: string;
  name: string;
  tldr: string;
  searchText: string;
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
  sha256: string;
  payload: string;
};

type ConflictFields = {
  conflictKind?: "estimate" | "p-value" | "definition" | "analysis-set" | "rounding" | "other";
  conflictAffectsEstimate?: boolean;
};

export type EvidenceIndexDoc = ConflictFields & ResultFacets & {
  /** Hash of the schema v3 facets, so a changed facet is synced when the row body did not change. */
  facetSig?: string;
  kind: string;
  key: string;
  group?: string;
  rev: string;
  title: string;
  subtitle?: string;
  searchText: string;
  hasConflict: boolean;
  conflictNote?: string;
  resultKind?: string;
  entityId?: string;
};

export type ClaimDefeaterSummary = {
  id: string;
  kind: string;
  status: string;
  statement: string;
  appliesWhen?: unknown;
};

export type ClaimPremiseSummary = {
  id: string;
  sliceId: string;
  kind: string;
  statement: string;
  evidenceCount: number;
  searchesCount: number;
  openDefeatersCount: number;
  hasConflict?: boolean;
  isExtrapolated?: boolean;
  extrapolatedFrom?: string;
  applicabilityNotes: string[];
};

export type ClaimDecisionRef = {
  sliceId: string;
  id: string;
  title: string;
};

export type ClaimAssumptionSummary = {
  id: string;
  kind: string;
  statement: string;
  from: string[];
  bridges: string[];
  carries: string;
  failsTo: string;
  status: AssumptionStatus;
  untestedPer?: string | null;
  warrant?: string[];
  parameter?: { value: number; unit: string; basis: string; claim?: string; note?: string } | null;
  sourceSummary?: string | null;
  targetSummary?: string | null;
};

export type ClaimCompositionScenario = {
  label: string;
  valuePercent: number;
  kind: "central" | "assumption-fails" | "ci-lower" | "ci-upper";
  assumption?: AssumptionRef | null;
};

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

export type ClaimEvidenceRef = ConflictFields & {
  resultId: string;
  key: string;
  rev: string;
  pmid?: string;
  paperId?: string;
  paperTitle?: string;
  paperYear?: number;
  hasConflict: boolean;
  direction?: string;
  inference?: string;
  applicability?: Record<string, string>;
  overlapNote?: string;
  quoteLabel?: string;
  quoteUrl?: string;
  quoteCheckedOn?: string;
  quoteText?: string;
};

export type ExplorerClaimDoc = ConflictFields & {
  claimKey: string;
  sliceId: string;
  claimId: string;
  rev: string;
  sha256: string;
  statement: string;
  claimKind: string;
  cancer: string;
  subtypes: string[];
  settings: string[];
  settingAliases?: string[];
  stages: string[];
  rcb: string[];
  drugs: string[];
  interventionDrugs?: string[];
  comparatorDrugs?: string[];
  strategies: string[];
  targets: string[];
  payloads: string[];
  endpoint?: string;
  signal: string;
  isZeroCount: boolean;
  hasConflict: boolean;
  premiseHasConflict: boolean;
  isExtrapolated: boolean;
  extrapolatedFrom?: string;
  hasTypedAssumptions?: boolean;
  hasContestedAssumptions?: boolean;
  gradeTier?: string;
  assumptionsJson?: string;
  compositionsJson?: string;
  rcbDirect: boolean;
  priorityScore: number;
  paperYearSort: number;
  evidenceKey?: string;
  evidenceRev?: string;
  pmid?: string;
  paperId?: string;
  paperTitle?: string;
  paperYear?: number;
  openDefeatersCount: number;
  isSingleArmDesign?: boolean;
  substantiveOpenDefeatersCount?: number;
  defeatersJson?: string;
  evidenceRefsJson?: string;
  premisesJson?: string;
  decisionsJson?: string;
  inDecision: boolean;
  searchText: string;
};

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

export function facetToken(dim: string, value: string): string {
  return "fx" + dim + value.toLowerCase().replace(/[^a-z0-9]+/g, "") + "x";
}

export function computeClaimPriority(d: {
  inDecision?: boolean;
  claimKind: string;
  hasConflict?: boolean;
  premiseHasConflict?: boolean;
  signal?: string;
  isZeroCount?: boolean;
  paperYear?: number;
}): number {
  const yearBonus = d.paperYear ? Math.min(Math.max(d.paperYear - 1990, 0), 50) : 0;
  return (
    (d.inDecision ? 10000 : 0) +
    (d.claimKind === "effect" || d.claimKind === "translation" || d.claimKind === "absence" ? 2000 : 0) +
    (d.hasConflict ? 1000 : d.premiseHasConflict ? 500 : 0) +
    (d.signal === "efficacy" ? 500 : d.signal === "safety" ? 300 : 0) -
    (d.signal === "conduct" ? 1000 : 0) -
    (d.isZeroCount ? 1500 : 0) +
    yearBonus
  );
}

const PAYLOAD_FAMILIES: Array<[RegExp, string, string]> = [
  [/\bDXd\b/i, "dxd", "DXd (TOP1 inhibitor)"],
  [/\bSN-?38\b/i, "sn-38", "SN-38 (TOP1 inhibitor)"],
  [/\bMMAE\b/i, "mmae", "MMAE (auristatin)"],
  [/\bMMAF\b/i, "mmaf", "MMAF (auristatin)"],
  [/\bDM1\b/i, "dm1", "DM1 (maytansinoid)"],
  [/\bDM4\b/i, "dm4", "DM4 (maytansinoid)"],
  [/\bCalicheamicin\b/i, "calicheamicin", "Calicheamicin"],
  [/\bT030\b/i, "t030", "T030 (belotecan TOP1)"],
  [/\bPBD\b|\bSG3199\b/i, "pbd-dimer", "PBD dimer"],
  [/\bExatecan\b/i, "exatecan", "Exatecan"],
  [/\bCamptothecin\b|\bTOP1\b/i, "top1-other", "Other TOP1 inhibitor"],
];

export function normalizePayloadFamily(rawPayload: string): { id: string; label: string } | null {
  const s = rawPayload.trim();
  if (!s) return null;
  for (const [re, id, label] of PAYLOAD_FAMILIES) {
    if (re.test(s)) return { id, label };
  }
  const head = s.split(/[ (,]/)[0]?.trim();
  if (!head) return null;
  const id = head.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return id ? { id, label: head } : null;
}

const SUBTYPE_LABELS: Record<string, string> = {
  "triple-negative": "Triple-negative (TNBC)",
  "hr-positive-her2-negative": "HR+ / HER2-",
  "her2-positive": "HER2+",
  "egfr-sensitizing": "EGFR sensitizing",
  "egfr-exon20-insertion": "EGFR exon 20 insertion",
  "kras-g12c": "KRAS G12C",
  "alk-rearranged": "ALK rearranged",
  "ret-rearranged": "RET rearranged",
  "ros1-rearranged": "ROS1 rearranged",
  "braf-v600e": "BRAF V600E",
  "met-exon14-skipping": "MET exon 14 skipping",
  "her2-mutant": "HER2 mutant",
  "no-egfr-alk": "No EGFR / ALK",
  "ras-wild-type": "RAS wild-type",
  "ras-other-mutant": "RAS other mutant",
  "ntrk-fusion": "NTRK fusion",
  ntrk: "NTRK fusion",
  mcrpc: "mCRPC",
  mhspc: "mHSPC",
  nmcrpc: "nmCRPC",
  squamous: "Squamous",
  adenocarcinoma: "Adenocarcinoma",
};

const SETTING_LABELS: Record<string, string> = {
  metastatic: "Metastatic (all)",
  "metastatic-first-line": "Metastatic · First-line",
  "metastatic-later-line": "Metastatic · Later-line",
  "metastatic-maintenance": "Metastatic · Maintenance",
  adjuvant: "Adjuvant (all)",
  "adjuvant-after-primary-surgery": "Adjuvant (post-surgery)",
  neoadjuvant: "Neoadjuvant",
  "post-neoadjuvant": "Post-neoadjuvant",
  "extended-adjuvant": "Extended adjuvant",
  "locally-advanced": "Locally advanced",
  resectable: "Resectable",
  borderline: "Borderline resectable",
  "first-line": "First-line",
  "later-line": "Later-line",
  maintenance: "Maintenance",
  "relapsed-refractory": "Relapsed / refractory",
  "newly-diagnosed": "Newly diagnosed",
  "primary-prevention": "Primary prevention",
};

const RCB_LABELS: Record<string, string> = {
  "rcb-any": "Any RCB / residual disease",
  "rcb-i": "RCB-I",
  "rcb-ii": "RCB-II",
  "rcb-iii": "RCB-III",
  "residual-class-not-stated": "Residual (class not stated)",
  pcr: "pCR (pathologic complete response)",
};

const ENDPOINT_LABELS: Record<string, string> = {
  "overall-survival": "Overall survival (OS)",
  "progression-free-survival": "Progression-free survival (PFS)",
  "objective-response": "Objective response (ORR)",
  "adverse-event": "Adverse event / toxicity",
  "event-free-survival": "Event-free survival (EFS)",
  "disease-free-survival": "Disease-free survival (DFS)",
  "invasive-disease-free-survival": "Invasive DFS (iDFS)",
  "distant-disease-free-survival": "Distant DFS (DDFS)",
  "recurrence-free-survival": "Recurrence-free survival (RFS)",
  "pathologic-complete-response": "Pathologic complete response (pCR)",
  "complete-response": "Complete response (CR)",
  "ctdna-detection": "ctDNA detection",
  "quality-of-life": "Quality of life",
};

function humanizeSlug(slug: string): string {
  return slug
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((w, i) => {
      const lower = w.toLowerCase();
      if (lower === "brca") return "BRCA";
      if (lower === "tnbc") return "TNBC";
      if (lower === "her2") return "HER2";
      if (lower === "pdl1") return "PD-L1";
      if (lower === "rcb") return "RCB";
      if (lower === "pcr") return "pCR";
      if (lower === "ctdna") return "ctDNA";
      if (lower === "io") return "IO";
      return i === 0 ? lower.charAt(0).toUpperCase() + lower.slice(1) : lower;
    })
    .join(" ");
}

function asStrings(value: unknown): string[] {
  if (typeof value === "string") return value.trim() && value !== "undefined" ? [value.trim()] : [];
  if (Array.isArray(value)) {
    return value
      .filter((v): v is string => typeof v === "string" && Boolean(v.trim()) && v !== "undefined")
      .map(v => v.trim());
  }
  return [];
}

function extractArm(value: unknown, drugInfo: (id: string) => unknown, strategies: Set<string>): string[] {
  const drugs = new Set<string>();
  const addDrug = (id: string) => {
    if (drugInfo(id)) drugs.add(id);
  };
  for (const item of Array.isArray(value) ? value : [value]) {
    if (typeof item === "string") {
      addDrug(item.trim());
      continue;
    }
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    for (const id of asStrings(obj.drug ?? obj.drugs)) addDrug(id);
    const id = typeof obj.id === "string" ? obj.id.trim() : "";
    if (obj.kind === "drug" || (!obj.kind && drugInfo(id))) {
      addDrug(id);
      continue; // Qualifiers describe administration, not another treatment.
    }
    if (obj.kind === "strategy") {
      for (const component of STRATEGY_COMPONENTS[id] ?? []) addDrug(component);
    }
    // Study registration isn't a therapeutic strategy.
    if (!id || id.endsWith("-registration")) continue;
    const qualifier = typeof obj.qualifier === "string" ? obj.qualifier.trim() : "";
    const label = /^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(qualifier) ? humanizeSlug(qualifier) : qualifier;
    strategies.add([humanizeSlug(id), label].filter(Boolean).join(" · "));
  }
  return [...drugs];
}

const SETTING_ALIASES: Record<string, string[]> = {
  "metastatic-first-line": ["metastatic", "first-line"],
  "metastatic-later-line": ["metastatic", "later-line"],
  "metastatic-maintenance": ["metastatic", "maintenance"],
  "metastatic-progressive": ["metastatic"],
  "metastatic-at-diagnosis": ["metastatic"],
  "adjuvant-after-primary-surgery": ["adjuvant"],
  "extended-adjuvant": ["adjuvant"],
  "post-neoadjuvant": ["adjuvant"],
  "maintenance-without-progression": ["maintenance"],
  "unresectable-first-line": ["first-line"],
  "advanced-first-line": ["first-line"],
  "symptomatic-first-line": ["first-line"],
};

function settingFilters(doc: Pick<ExplorerClaimDoc, "settings" | "settingAliases">) {
  return doc.settingAliases ? [...doc.settings, ...doc.settingAliases] : doc.settings;
}

// A slice is a fallback context. Some treatment slices also host screening, prevention and basket studies.
function sliceSetting(sliceId: string, cancer: string): string | undefined {
  if (["early-detection", "prevention", "basket-trial", "supportive-care"].includes(cancer)) return;
  if (sliceId.startsWith("metastatic-")) return "metastatic";
  if (sliceId.endsWith("-first")) return "first-line";
  if (sliceId.endsWith("-residual")) return "post-neoadjuvant";
  if (sliceId === "ovarian-recurrent" && !cancer.includes("ovarian")) return;
  return /-(adjuvant|neoadjuvant|resected|maintenance|recurrent|survivorship|localised)$/.exec(sliceId)?.[1];
}

function clinicalFacets(sliceId: string, cancer: string, sit: Record<string, unknown>) {
  const settings = new Set<string>();
  const stages = new Set<string>();
  for (const [key, raw] of Object.entries(sit)) {
    const figo = /^cervicalFigo(\d+)$/.exec(key);
    const isStage = key === "stage" || key.endsWith("Stage") || figo;
    const isSetting = key === "phase" || key === "setting" || key.endsWith("Setting") ||
      ["resectability", "mclLine", "cllLine", "dlbclLine", "sclcTreatmentPoint", "analExtent", "ksExtent"].includes(key);
    if (!isStage && !isSetting) continue;
    for (const value of asStrings(raw)) {
      if (value === "other" || value === "unknown") continue;
      if (isStage || (key === "tgctSetting" && value.startsWith("stage-"))) {
        const stage = value.replace(/^stage[- ]/i, "").replace(/-node-positive$/, "").toUpperCase();
        stages.add(figo ? `FIGO ${figo[1]} ${stage}` : stage);
      } else if (value === "resected-ii-iii") {
        stages.add("II-III");
        settings.add("resected");
      } else {
        settings.add(value);
      }
    }
  }
  const sclc = /^(limited|extensive)-stage-sclc$/.exec(cancer);
  if (sclc) stages.add(sclc[1]);
  if (cancer.startsWith("stage-iii-") || (sliceId === "nsclc-stage3" && !stages.size)) stages.add("III");
  // Never infer initial clinical stage IV from treatment for a metastatic recurrence.
  const state = asStrings(sit.prostateDiseaseState);
  if (state.includes("mcrpc") || state.includes("mhspc") || cancer.startsWith("metastatic-") || cancer.endsWith("-metastatic")) {
    settings.add("metastatic");
  }
  if (state.includes("nmcrpc")) settings.add("non-metastatic");
  if (!settings.size) {
    const fallback = sliceSetting(sliceId, cancer);
    if (fallback) settings.add(fallback);
  }
  const aliases = new Set([...settings].flatMap(s => SETTING_ALIASES[s] ?? []));
  for (const alias of aliases) settings.delete(alias);
  return { settings: [...settings].sort(), settingAliases: [...aliases].sort(), stages: [...stages].sort() };
}

// Use explicit indication language only for erdafitinib. Its graph target is FGFR2 even for FGFR3-only labels.
function indicationTargets(id: string, targets: string[], sit: Record<string, unknown>, statement: string) {
  if (id !== "erdafitinib") return targets;
  const terms = [statement, ...asStrings(sit.driverAlteration), ...asStrings(sit.biomarker), ...asStrings(sit.target)];
  const specifies = (gene: string) => terms.some(t => new RegExp(`\\b${gene}\\b`, "i").test(t)) ||
    asStrings(sit[gene + "Alteration"]).some(v => !["none", "other", "unknown"].includes(v));
  if (!specifies("fgfr3")) return targets;
  return [...targets.filter(t => t !== "fgfr2" || specifies("fgfr2")), "fgfr3"];
}

// Classify the curator's description of the discrepancy. The conflicting quotation
// often contains several unrelated numbers. Only a disputed result or its interval
// directly flags the estimate. A false flag does not adjudicate either source.
export function classifySourceConflict(note: string): Required<ConflictFields> {
  const n = note.toLowerCase();
  let conflictKind: Required<ConflictFields>["conflictKind"] = "other";
  const disputedEstimate = /\bdifferent (?:adjusted |unadjusted )?(?:hazard ratio|estimate|median|hr|confidence interval)\b/.test(n);
  const rounding = /\b(?:rounds?|rounding|rounded|decimal places?|precision)\b/.test(n) &&
    !/\b(?:not|cannot|beyond|more than) (?:be explained by )?rounding\b/.test(n);
  const pValue = /\bp[- ]?values?\b|\bp\s*[<=>≤≥]|\b(?:significance|significant|log[- ]rank test|probability bound)\b/.test(n);
  const definition = /\b(?:definitions?|defines?|defined|thresholds?|cut[- ]?offs?|boundary|covariates?|event type|units?|increment|standardised|standardized|crude rates?|pearson|spearman|unadjusted|reciprocal|time origin|time point|response-confirmation)\b/.test(n) ||
    /\b(?:days or more|at or below|prose describes grade|count of tests|screening events|tests cannot be interchanged)\b/.test(n) ||
    (/\brecurrence\b/.test(n) && /\bdeath\b/.test(n));
  const analysisSet = /\b(?:denominators?|analysis[- ](?:sets?|populations?)|analy[sz]ed population|intention[- ]to[- ]treat|itt|evaluable|per[- ]protocol|eligible|eligibility|baseline data|sample sizes?|group sizes?|cohort sizes?|same patients|matched subset|full cohort|randomi[sz]ed participants|those who started treatment)\b/.test(n) ||
    /\bgroup has \d+ here and \d+\b/.test(n);
  const numericResult = /\b(?:estimates?|hazard ratios?|odds ratios?|risk ratios?|hr|ci|intervals?|confidence limits?|(?:lower|upper) (?:limits?|bounds?)|medians?|means?|percentages?|rates?|counts?|totals?|fractions?|survival|responses?|standard deviations?|minimum|maximum)\b/.test(n) ||
    /\d%|\b\d+ events\b/.test(n);

  // A mixed discrepancy can change the estimate even when the note also mentions a P value.
  if (disputedEstimate && !rounding) conflictKind = "estimate";
  else if (rounding) conflictKind = "rounding";
  else if (pValue && !/\balso (?:differ|disagree)\b/.test(n)) conflictKind = "p-value";
  else if (definition) conflictKind = "definition";
  else if (analysisSet) conflictKind = "analysis-set";
  else if (numericResult) conflictKind = "estimate";
  return { conflictKind, conflictAffectsEstimate: conflictKind === "estimate" };
}

const PURE_DESIGN_STATEMENT_PATTERNS: readonly RegExp[] = [
  /^(?:(?:there (?:is|was)|(?:this|the) (?:study|trial|cohort|design|estimate|analysis|series) (?:has|had|is|was)) )?(?:no (?:(?:concurrent|randomi[sz]ed|internal|parallel|matched|untreated|direct|separate) )*(?:control|comparison|comparator)(?: (?:group|arm))?|without (?:a |an )?(?:(?:concurrent|randomi[sz]ed|internal|parallel|matched|untreated|direct|separate) )*(?:control|comparison|comparator)(?: (?:group|arm))?)[.!]?$/i,
  /^(?:(?:this|the|a|an) )?(?:study|trial|cohort|design|estimate|analysis|series) (?:(?:has|had) no|(?:lacks?|lacked)(?: a| an)?|with no|without(?: a| an)?) (?:(?:concurrent|randomi[sz]ed|internal|parallel|matched|untreated|direct|separate) )*(?:control|comparison|comparator)(?: (?:group|arm))?[.!]?$/i,
  /^(?:(?:this|the) (?:study|trial|cohort|design|estimate|analysis|series) (?:is|was) )?(?:(?:a|an) )?(?:(?:open[- ]label|non[- ]randomi[sz]ed|phase (?:[12]|i{1,2}|1\/2|i\/ii)|uncontrolled|single[- ]arm) )*(?:single[- ]arm|uncontrolled)(?: (?:study|trial|cohort|design|analysis|series))?(?: (?:with no|without(?: a| an)?) (?:(?:concurrent|randomi[sz]ed|internal|parallel|matched|untreated|direct|separate) )*(?:control|comparison|comparator)(?: (?:group|arm))?)?[.!]?$/i,
];

/**
 * True only when an open undercutting defeater's entire statement is purely a single-arm / no-control-group
 * design note. Strictly aligned with `isDesignDefeater` in `packages/convex-explorer/src/claimView.ts` so
 * undermining defeaters and multi-sentence bundled objections are never demoted.
 */
export function designWarning(d: Pick<ClaimDefeaterSummary, "kind" | "statement"> & { status?: string }): boolean {
  if (d.status !== undefined && d.status !== "open") return false;
  if (d.kind !== "undercutting" && d.kind !== "uncontrolled" && d.kind !== "single-arm") return false;
  const statement = d.statement.trim().replace(/\s+/g, " ");
  if (!statement) return false;
  return PURE_DESIGN_STATEMENT_PATTERNS.some(re => re.test(statement));
}

function uniqueApplicability(raw: unknown) {
  const notes = new Map<string, string>();
  if (raw && typeof raw === "object") {
    for (const [key, value] of Object.entries(raw)) {
      if (typeof value !== "string" || !value.trim()) continue;
      const text = value.trim();
      // Cancer carries extrapolation semantics even when another dimension repeats the note.
      if (key === "cancer" || !notes.has(text)) notes.set(text, key);
    }
  }
  return Object.fromEntries([...notes].map(([text, key]) => [key, text])) as Record<string, string>;
}

type RawEvidence = Record<string, unknown> & { applicability: Record<string, string> };

// Do this before clipping, without modifying the canonical claim body or its revision.
// Separate excerpts of a single numbered guideline recommendation share a source card.
// Preserve every distinct passage and never combine different directions or contexts.
function claimEvidence(raw: unknown): RawEvidence[] {
  if (!Array.isArray(raw)) return [];
  const rows: RawEvidence[] = [];
  const seen = new Set<string>();
  const recommendations = new Map<string, { text: string }>();
  for (const ev of raw) {
    if (!ev || typeof ev !== "object") continue;
    const row = { ...ev, applicability: uniqueApplicability(ev.applicability) };
    const identity = canonical(row);
    if (seen.has(identity)) continue;
    seen.add(identity);
    const quote = row.quote;
    if (row.inference === "guideline" && quote?.url && typeof quote.text === "string" &&
        /\brecommendation \d+\b/i.test(quote.label)) {
      const key = canonical({ ...row, quote: { ...quote, text: "" } });
      const prior = recommendations.get(key);
      if (prior) {
        prior.text += "\n\n" + quote.text;
        continue;
      }
      row.quote = { ...quote };
      recommendations.set(key, row.quote);
    }
    rows.push(row);
  }
  return rows;
}

const CONDUCT_ENDPOINTS = new Set(["treatment-received", "treatment-discontinuation"]);

export type ClaimEvidenceMeta = ConflictFields & {
  key: string;
  rev: string;
  pmid: string;
  paperId?: string;
  paperTitle?: string;
  paperYear?: number;
  hasConflict: boolean;
  isZeroCount: boolean;
  isSafetyResult?: boolean;
};

const summaryLabels: Record<string, Record<string, string>> = {
  receptorStatus: SUBTYPE_LABELS, phase: SETTING_LABELS, pathologicResponse: RCB_LABELS, endpoint: ENDPOINT_LABELS,
};

function situationSummary(claim: Claim, bridges: string[]): string {
  const { cancer, ...situation } = claim.situation;
  // Put the differences first so they remain visible even on a long, tightly restricted population.
  const fields: Record<string, unknown> = { ...situation, ...claim.outcome };
  let summary = humanizeSlug(cancer);
  for (const key of new Set([...bridges, ...Object.keys(situation)])) {
    const values = asStrings(fields[key]).map(v => summaryLabels[key]?.[v] ?? dimensionValueLabel(key, v));
    if (!values.length) continue;
    const part = ` · ${dimensionLabel(key)} — ${values.join(" / ")}`;
    if (bridges.includes(key) || summary.length + part.length <= 180) summary += part;
  }
  return clip(summary, 240);
}

const percent = (value: number) => Number(value.toFixed(1));

function compositionSummary(g: ArgumentGraph, input: ModelInput): ClaimCompositionSummary | undefined {
  if (!input.composition) return;
  const { baseline, estimand } = input.composition;
  const estimate = g.composeEstimate(input);
  // The Explorer contract requires point estimates. Never turn a refusal, range or unknown into a number.
  if (!estimate.valid || estimate.baseline === undefined || estimate.central === undefined) return;
  const centralPercent = percent(estimate.central);
  const scenarios: ClaimCompositionScenario[] = [{ label: "Central estimate", kind: "central", valuePercent: centralPercent }];
  for (const s of estimate.scenarios) {
    if (s.value === undefined) continue;
    scenarios.push({
      label: s.note,
      kind: s.kind === "fails-to" ? "assumption-fails" : s.kind,
      valuePercent: percent(s.value),
      ...(s.assumption ? { assumption: s.assumption } : {}),
    });
  }
  return {
    inputId: input.id, label: input.label, endpoint: estimand.endpoint, timeOrigin: estimand.timeOrigin,
    landmarkValue: estimand.landmark.value, landmarkUnit: estimand.landmark.unit,
    baselineClaimId: baseline.claim, baselineGroup: baseline.group, baselinePercent: percent(estimate.baseline),
    centralPercent, standing: g.inputStanding(input).verdict, scenarios,
  };
}

/** Build typed assumption and worked-composition indices from the live argument graph. */
export async function buildTransferabilityIndex() {
  const { argumentGraph } = await import("../../../src/data/reasoning/index");
  const { gradeClaim } = await import("../../../src/lib/reasoning/reasoner");
  const g = argumentGraph();
  const assumptions = new Map<string, ClaimAssumptionSummary[]>();
  const gradeTiers = new Map<string, string>();
  for (const c of g.claims.values()) {
    gradeTiers.set(c.id, gradeClaim(g, c.id).tier);
    if (!c.assumptions?.length) continue;
    assumptions.set(c.id, c.assumptions.map(a => {
      const sources = a.from.flatMap(id => {
        const premise = g.claims.get(id);
        return premise ? [situationSummary(premise, a.bridges)] : [];
      });
      return {
        ...a,
        status: g.assumptionStatus({ claim: c.id, assumption: a.id }),
        sourceSummary: clip([...new Set(sources)].join(" | "), 360) || null,
        targetSummary: situationSummary(c, a.bridges),
        untestedPer: a.untestedPer ?? null, warrant: a.warrant ?? [], parameter: a.parameter ?? null,
      };
    }));
  }
  const compositions = new Map<string, ClaimCompositionSummary[]>();
  for (const input of g.inputs) {
    if (!input.composition) continue;
    const summary = compositionSummary(g, input);
    if (!summary) continue;
    const { baseline, modifiers } = input.composition;
    const owners = new Set([input.claim, baseline.claim, ...[baseline, ...modifiers].flatMap(m => m.via.map(ref => ref.claim))]);
    for (const id of owners) if (id) compositions.set(id, [...(compositions.get(id) ?? []), summary]);
  }
  return { assumptions, compositions, gradeTiers };
}

function bridgeLabel(assumptions: ClaimAssumptionSummary[] | undefined) {
  if (assumptions?.length) return "Bridges " + [...new Set(assumptions.flatMap(a => a.bridges))].join(", ");
}

/** Pure helper: extract all structured clinical, therapeutic & proof-chain facets from a claim record. */
export function buildClaimFacetDoc(
  sliceId: string,
  claimId: string,
  rev: string,
  claim: Record<string, unknown>,
  lookups: {
    drugInfo: (id: string) => { name: string; targets: string[]; payload?: string } | undefined;
    entityName: (id: string) => string | undefined;
    evidenceMeta?: (resultId: string) => ClaimEvidenceMeta | undefined;
    defeatersForClaim?: (claimId: string, resultIds: readonly string[]) => ClaimDefeaterSummary[];
    premiseSummary?: (premiseId: string) => ClaimPremiseSummary | undefined;
    decisionsForClaim?: (claimId: string) => ClaimDecisionRef[];
    transferability?: Awaited<ReturnType<typeof buildTransferabilityIndex>>;
  },
): ExplorerClaimDoc {
  const sit = (claim.situation && typeof claim.situation === "object" ? claim.situation : {}) as Record<string, unknown>;
  const cancerId = asStrings(sit.cancer)[0] ?? "";
  const polyp = sliceId === "gallbladder-polyp" ||
    (["gallbladder", "gallbladder-cancer"].includes(cancerId) && Object.keys(sit).some(k => k.startsWith("polyp")));
  const cancer = polyp ? "gallbladder-polyp" : cancerId;
  const statement = clip(String(claim.statement ?? claim.title ?? claimId), 1000);
  const claimKind = typeof claim.kind === "string" ? claim.kind : "other";
  const outcome = (claim.outcome && typeof claim.outcome === "object" ? claim.outcome : {}) as Record<string, unknown>;
  const endpoint = typeof outcome.endpoint === "string" && outcome.endpoint.trim() ? outcome.endpoint.trim() : undefined;

  const subtypeSet = new Set<string>();
  for (const field of [
    "receptorStatus",
    "driverAlteration",
    "prostateDiseaseState",
    "oesophagealHistology",
    "allLineage",
    "ovarianGrade",
    "histology",
    "molecularSubtype",
    "biomarker",
  ] as const) {
    for (const v of asStrings(sit[field])) subtypeSet.add(v);
  }
  for (const v of asStrings(sit.rasStatus)) {
    subtypeSet.add(v === "wild-type" ? "ras-wild-type" : v === "other-mutant" ? "ras-other-mutant" : v);
  }

  const { settings, settingAliases, stages } = clinicalFacets(sliceId, cancer, sit);

  const rcbSet = new Set<string>();
  for (const pr of asStrings(sit.pathologicResponse)) {
    rcbSet.add(pr);
    if (pr.startsWith("rcb-") || pr === "residual-class-not-stated") rcbSet.add("rcb-any");
  }
  if (endpoint === "pathologic-complete-response") rcbSet.add("pcr");

  const strategySet = new Set<string>();
  const interventionDrugs = extractArm(claim.intervention, lookups.drugInfo, strategySet);
  const comparatorDrugs = extractArm(claim.comparator, lookups.drugInfo, strategySet);
  const drugs = [...new Set([...interventionDrugs, ...comparatorDrugs])];
  const strategies = [...strategySet];
  const targetSet = new Set<string>();
  const payloadSet = new Set<string>();
  const extraSearchTerms: string[] = [];

  for (const id of drugs) {
    const info = lookups.drugInfo(id);
    if (info) {
      extraSearchTerms.push(info.name);
      for (const t of indicationTargets(id, info.targets, sit, statement)) {
        targetSet.add(t);
        const tName = lookups.entityName(t);
        if (tName) extraSearchTerms.push(tName);
      }
      if (info.payload) {
        const fam = normalizePayloadFamily(info.payload);
        if (fam) {
          payloadSet.add(fam.id);
          extraSearchTerms.push(fam.label);
        }
      }
    }
  }

  const subtypes = [...subtypeSet].sort();
  const rcb = [...rcbSet].sort();
  const targets = [...targetSet].sort();
  const payloads = [...payloadSet].sort();

  const evList = claimEvidence(claim.evidence);
  let primaryEv: ClaimEvidenceMeta | undefined;
  let conflict: ConflictFields | undefined;
  const assumptions = lookups.transferability?.assumptions.get(claimId);
  if (Array.isArray(claim.assumptions) && claim.assumptions.length && !assumptions?.length) {
    throw new Error(`Missing transferability summaries for typed claim ${claimId}`);
  }
  const compositions = lookups.transferability?.compositions.get(claimId);
  let extrapolatedFrom = bridgeLabel(assumptions);
  let isExtrapolated = Boolean(extrapolatedFrom);
  const resultEvMetas: ClaimEvidenceMeta[] = [];
  const evidenceRefs: ClaimEvidenceRef[] = [];
  for (const ev of evList) {
    const notes = ev.applicability;
    const applicability = Object.keys(notes).length ? notes : undefined;
    if (applicability?.cancer && !isExtrapolated) {
      isExtrapolated = true;
      extrapolatedFrom = clip(applicability.cancer.trim(), 120);
    } else if (ev?.inference === "cross-trial" && !isExtrapolated) {
      isExtrapolated = true;
      extrapolatedFrom = "Cross-trial extrapolation";
    }
    const rid = typeof ev?.result === "string" ? ev.result : undefined;
    if (rid) {
      const meta = lookups.evidenceMeta?.(rid);
      if (meta) {
        if (!primaryEv) primaryEv = meta;
        const classification = meta.hasConflict ? {
          conflictKind: meta.conflictKind ?? "other",
          conflictAffectsEstimate: meta.conflictAffectsEstimate ?? false,
        } : undefined;
        // Prefer a direct estimate discrepancy over a secondary conflict on another result.
        if (classification && (!conflict || (!conflict.conflictAffectsEstimate && classification.conflictAffectsEstimate))) {
          conflict = classification;
        }
        resultEvMetas.push(meta);
        evidenceRefs.push({
          resultId: rid,
          key: meta.key,
          rev: meta.rev,
          pmid: meta.pmid,
          ...(meta.paperId ? { paperId: meta.paperId } : {}),
          ...(meta.paperTitle ? { paperTitle: meta.paperTitle } : {}),
          ...(meta.paperYear ? { paperYear: meta.paperYear } : {}),
          hasConflict: meta.hasConflict,
          ...classification,
          ...(typeof ev.direction === "string" ? { direction: ev.direction } : {}),
          ...(typeof ev.inference === "string" ? { inference: ev.inference } : {}),
          ...(applicability ? { applicability } : {}),
          ...(typeof ev.overlapNote === "string" && ev.overlapNote.trim() ? { overlapNote: clip(ev.overlapNote, 400) } : {}),
        });
      }
      continue;
    }
    const qObj = ev?.quote && typeof ev.quote === "object" ? (ev.quote as Record<string, unknown>) : undefined;
    if (qObj && typeof qObj.text === "string" && qObj.text.trim()) {
      evidenceRefs.push({
        resultId: "",
        key: "",
        rev: "",
        hasConflict: false,
        quoteLabel: typeof qObj.label === "string" ? clip(qObj.label.trim(), 180) : "Quoted source",
        ...(typeof qObj.url === "string" && qObj.url.trim() ? { quoteUrl: qObj.url.trim() } : {}),
        ...(typeof qObj.checkedOn === "string" && qObj.checkedOn.trim() ? { quoteCheckedOn: qObj.checkedOn.trim() } : {}),
        quoteText: qObj.text,
        ...(typeof ev.direction === "string" ? { direction: ev.direction } : {}),
        ...(typeof ev.inference === "string" ? { inference: ev.inference } : {}),
        ...(applicability ? { applicability } : {}),
        ...(typeof ev.overlapNote === "string" && ev.overlapNote.trim() ? { overlapNote: clip(ev.overlapNote, 400) } : {}),
      });
    }
  }

  const premiseIds = Array.isArray(claim.premises)
    ? claim.premises.filter((p): p is string => typeof p === "string")
    : [];
  const premises: ClaimPremiseSummary[] = [];
  for (const pid of premiseIds) {
    const sum = lookups.premiseSummary?.(pid);
    if (sum) premises.push(sum);
  }
  const premiseHasConflict = premises.some(p => Boolean(p.hasConflict));
  if (!isExtrapolated) {
    const extPremise = premises.find(p => p.isExtrapolated);
    if (extPremise) {
      isExtrapolated = true;
      extrapolatedFrom = extPremise.extrapolatedFrom || "Extrapolated from premise";
    } else if (claimKind === "translation") {
      const assumptionText = typeof claim.assumption === "string" ? claim.assumption : "";
      if (
        /\b(?:extrapolat|borrowed from|cross-trial|no patient (?:received|had) pembrolizumab|after neoadjuvant pembrolizumab|holds after|assumes a similar)\b/i.test(
          statement + " " + assumptionText,
        )
      ) {
        isExtrapolated = true;
        extrapolatedFrom = "Cross-trial / era extrapolation";
      }
    }
  }

  const decisions = lookups.decisionsForClaim?.(claimId) ?? [];
  const inDecision = decisions.length > 0;

  const citedResultIds = evidenceRefs.map(r => r.resultId).filter(Boolean);
  const defeaters = lookups.defeatersForClaim?.(claimId, citedResultIds) ?? [];
  const open = defeaters.filter(d => d.status === "open");
  const openDefeatersCount = open.length;
  const substantiveOpenDefeatersCount = open.filter(d => !designWarning(d)).length;
  const hasComparison = evList.some(ev =>
    ["randomized-comparison", "randomized-subgroup", "observational-comparison", "cross-trial", "guideline"].includes(String(ev.inference)),
  );
  const isSingleArmDesign = !hasComparison && (evList.some(ev => ev.inference === "single-arm") || defeaters.some(designWarning));
  const nonAbsencePremises = premises.filter(p => p.kind !== "absence");
  const isSafetyTranslation =
    claimKind === "translation" &&
    nonAbsencePremises.length > 0 &&
    nonAbsencePremises.every(p => p.kind === "safety");
  const isToxicityDiscontinuation =
    endpoint === "treatment-discontinuation" &&
    (claimKind === "safety" ||
      /\b(?:adverse|toxicit|immune|irae|hand-foot|neutropenia|pneumonitis|colitis|side effect|intoleran)\b/i.test(
        statement,
      ));
  const signal =
    claimKind === "safety" ||
    endpoint === "adverse-event" ||
    isSafetyTranslation ||
    isToxicityDiscontinuation ||
    (resultEvMetas.length > 0 && resultEvMetas.every(m => Boolean(m.isSafetyResult)))
      ? "safety"
      : endpoint && CONDUCT_ENDPOINTS.has(endpoint)
        ? "conduct"
        : "efficacy";
  const isZeroCount = resultEvMetas.length > 0 && resultEvMetas.every(m => m.isZeroCount);
  const specificRcb = rcb.filter(v => v !== "rcb-any" && v !== "residual-class-not-stated");
  const rcbDirect = specificRcb.length > 0 && specificRcb.length <= 2;
  const paperYearSort = primaryEv?.paperYear ?? 0;
  const priorityScore = computeClaimPriority({
    inDecision,
    claimKind,
    hasConflict: Boolean(conflict),
    premiseHasConflict,
    signal,
    isZeroCount,
    paperYear: primaryEv?.paperYear,
  });

  const facetTokens = [
    ...subtypes.map(v => facetToken("subtype", v)),
    ...settingFilters({ settings, settingAliases }).map(v => facetToken("setting", v)),
    ...stages.map(v => facetToken("stage", v)),
    ...rcb.map(v => facetToken("rcb", v)),
    ...drugs.map(v => facetToken("drug", v)),
    ...targets.map(v => facetToken("target", v)),
    ...payloads.map(v => facetToken("payload", v)),
    ...(signal !== "conduct" ? [facetToken("sig", "clinical")] : []),
    ...(!isZeroCount ? [facetToken("nz", "1")] : []),
    ...(inDecision ? [facetToken("dec", "1")] : []),
  ];

  // Put facet tokens FIRST so clipping never drops a structured filter token
  const tokensPrefix = facetTokens.join(" ");
  const freeText = cleanText(
    [
      statement,
      sliceId,
      claimId,
      cancer,
      lookups.entityName(cancer),
      endpoint,
      primaryEv?.pmid,
      primaryEv?.paperTitle,
      ...decisions.map(d => d.title),
      ...premises.map(p => p.id),
      ...subtypes,
      ...settings,
      ...drugs,
      ...strategies,
      ...targets,
      ...payloads,
      ...extraSearchTerms,
    ],
    1800,
  );
  const searchText = tokensPrefix ? `${tokensPrefix} ${freeText}` : freeText;

  const gradeTier = lookups.transferability?.gradeTiers?.get(claimId);
  const hasContestedAssumptions = Boolean(assumptions?.some(a => a.status === "contested"));
  const base = {
    claimKey: `${sliceId}/${claimId}`,
    sliceId,
    claimId,
    rev,
    statement,
    claimKind,
    cancer,
    subtypes,
    settings,
    ...(settingAliases.length ? { settingAliases } : {}),
    stages,
    rcb,
    drugs,
    interventionDrugs,
    comparatorDrugs,
    strategies,
    targets,
    payloads,
    ...(endpoint ? { endpoint } : {}),
    signal,
    isZeroCount,
    hasConflict: Boolean(conflict),
    ...conflict,
    premiseHasConflict,
    isExtrapolated,
    ...(extrapolatedFrom ? { extrapolatedFrom } : {}),
    ...(assumptions?.length
      ? {
          hasTypedAssumptions: true,
          ...(hasContestedAssumptions ? { hasContestedAssumptions: true } : {}),
          assumptionsJson: JSON.stringify(assumptions),
        }
      : {}),
    ...(compositions?.length ? { compositionsJson: JSON.stringify(compositions) } : {}),
    ...(gradeTier ? { gradeTier } : {}),
    rcbDirect,
    priorityScore,
    paperYearSort,
    ...(primaryEv
      ? {
          evidenceKey: primaryEv.key,
          evidenceRev: primaryEv.rev,
          pmid: primaryEv.pmid,
          ...(primaryEv.paperId ? { paperId: primaryEv.paperId } : {}),
          ...(primaryEv.paperTitle ? { paperTitle: primaryEv.paperTitle } : {}),
          ...(primaryEv.paperYear ? { paperYear: primaryEv.paperYear } : {}),
        }
      : {}),
    openDefeatersCount,
    isSingleArmDesign,
    substantiveOpenDefeatersCount,
    ...(defeaters.length > 0 ? { defeatersJson: JSON.stringify(defeaters.slice(0, 20)) } : {}),
    ...(evidenceRefs.length > 0 ? { evidenceRefsJson: JSON.stringify(evidenceRefs) } : {}),
    ...(premises.length > 0 ? { premisesJson: JSON.stringify(premises.slice(0, 12)) } : {}),
    ...(decisions.length > 0 ? { decisionsJson: JSON.stringify(decisions.slice(0, 12)) } : {}),
    inDecision,
    searchText,
  };
  return { ...base, sha256: sha256Hex(canonical(base)) };
}

/** Pure helper: detect zero-event paper-result rows across observed-proportion and reported-percentage kinds. */
export function isZeroCountResultRow(row: Record<string, unknown>): boolean {
  const groupsArr = Array.isArray(row.groups) ? (row.groups as Array<Record<string, unknown>>) : [];
  if (groupsArr.length === 0) return false;
  if (row.kind === "observed-proportion") return groupsArr.every(gr => gr.numerator === 0);
  if (row.kind === "reported-percentage") {
    return groupsArr.every(gr => gr.percent === 0 && (gr.numerator === undefined || gr.numerator === 0));
  }
  return false;
}

/** Pure helper: detect safety-endpoint paper-result rows without confusing tumour histologic grade with CTCAE grade. */
export function isSafetyResultRow(row: Record<string, unknown>): boolean {
  const rKind = typeof row.kind === "string" ? row.kind : "";
  return row.endpointType === "safety" || rKind === "adverse-event-table";
}

/** Pure helper: extract NCT identifier across Trial.nct / nctId / registryId fields. */
export function extractNctId(raw: Record<string, unknown>): string | undefined {
  if (raw.kind !== "trial") return undefined;
  for (const field of ["nct", "nctId", "registryId"] as const) {
    const val = raw[field];
    if (typeof val === "string" && val.trim()) return val.trim().toUpperCase();
  }
  return undefined;
}

/**
 * The PMID a paper entity is keyed by. Prefer the top-level `pmid`; fall back to the verified
 * `pubmedIndex.pmid` so a paper recorded with only the PubMed index block (Hodi 2010, PMID 20525992,
 * in Edition 45) still owns its results instead of showing zero in the catalogue.
 */
export function paperPmid(raw: { pmid?: unknown; pubmedIndex?: unknown }): string | undefined {
  for (const v of [raw.pmid, (raw.pubmedIndex as { pmid?: unknown } | null | undefined)?.pmid]) {
    if (typeof v === "string" && v.trim()) return v.trim();
    if (typeof v === "number" && Number.isInteger(v) && v > 0) return String(v);
  }
  return undefined;
}

/** Pure helper: build a single `explorerEntities` document with `reportedResults` stripped & deterministic `sha256`. */
export function buildEntityDoc(
  raw: Record<string, unknown>,
  metrics: { hasFullText: boolean; resultCount: number; conflictCount: number; edgeCount: number },
): ExplorerEntityDoc {
  const payloadObj = { ...raw };
  delete payloadObj.reportedResults;
  const payload = JSON.stringify(payloadObj);

  const entityId = String(raw.id);
  const kind = String(raw.kind);
  const name = String(raw.name ?? entityId);
  const tldr = clip(String(raw.tldr ?? ""), 1200);
  const pmid = kind === "paper" ? paperPmid(raw) : undefined;
  const doi = kind === "paper" && typeof raw.doi === "string" && raw.doi ? raw.doi : undefined;
  const nctId = extractNctId(raw);

  const aliases = [
    ...(Array.isArray(raw.aliases) ? (raw.aliases as string[]) : []),
    ...(Array.isArray(raw.aka) ? (raw.aka as string[]) : []),
  ];
  const tags = Array.isArray(raw.tags) ? (raw.tags as string[]).slice(0, 40) : [];

  const searchText = cleanText(
    [
      entityId,
      name,
      ...aliases,
      tldr,
      pmid,
      doi,
      nctId,
      typeof raw.journal === "string" ? raw.journal : undefined,
      typeof raw.authors === "string" ? raw.authors : undefined,
      typeof raw.acronym === "string" ? raw.acronym : undefined,
      typeof raw.phase === "string" ? raw.phase : undefined,
      typeof raw.status === "string" ? raw.status : undefined,
      ...tags,
      typeof raw.summary === "string" ? clip(raw.summary, 1800) : undefined,
    ],
    4500,
  );

  const doc: Record<string, unknown> = {
    entityId,
    kind,
    name,
    tldr,
    searchText,
    hasFullText: metrics.hasFullText,
    resultCount: metrics.resultCount,
    conflictCount: metrics.conflictCount,
    edgeCount: metrics.edgeCount,
    tags,
    payload,
  };
  if (pmid) doc.pmid = pmid;
  if (doi) doc.doi = doi;
  if (nctId) doc.nctId = nctId;
  if (typeof raw.year === "number" && Number.isFinite(raw.year)) doc.year = raw.year;
  if (typeof raw.status === "string" && raw.status) doc.status = raw.status;
  if (typeof raw.phase === "string" && raw.phase) doc.phase = raw.phase;
  if (typeof raw.paperType === "string" && raw.paperType) doc.paperType = raw.paperType;
  if (typeof raw.journal === "string" && raw.journal) doc.journal = raw.journal;

  doc.sha256 = sha256Hex(canonical(doc));
  return doc as ExplorerEntityDoc;
}

/** Pure helper: deduplicate, sort, and cap outgoing + incoming entity edges. */
export function buildEdgesForEntity(
  selfId: string,
  outgoingPairs: Array<[string, string]>,
  incomingEntities: Array<{ id: string; kind: string; name: string; tldr?: string }>,
  lookup: (id: string) => { id: string; kind: string; name: string; tldr?: string } | undefined,
  maxEdges = 350,
): { capped: ExplorerEdge[]; totalCount: number } {
  const seen = new Set<string>();
  const edges: ExplorerEdge[] = [];

  for (const [toId, via] of outgoingPairs) {
    if (toId === selfId) continue;
    const target = lookup(toId);
    if (!target) continue;
    const dedupeKey = `out|${target.id}|${via}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    edges.push({
      toId: target.id,
      toKind: target.kind,
      toName: target.name,
      ...(target.tldr ? { toTldr: clip(target.tldr, 220) } : {}),
      direction: "out",
      relation: via,
    });
  }

  for (const src of incomingEntities) {
    if (src.id === selfId) continue;
    const dedupeKey = `in|${src.id}|backlink`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    edges.push({
      toId: src.id,
      toKind: src.kind,
      toName: src.name,
      ...(src.tldr ? { toTldr: clip(src.tldr, 220) } : {}),
      direction: "in",
      relation: "referenced-by",
    });
  }

  edges.sort((a, b) => a.toKind.localeCompare(b.toKind) || a.toName.localeCompare(b.toName));
  return { capped: edges.slice(0, maxEdges), totalCount: edges.length };
}

// A routing hint only. Convex tokenization and prefix matching may differ, and
// claims can change between syncs. The query verifies saturation from live rows.
export function commonClaimWords(docs: Pick<ExplorerClaimDoc, "searchText">[]) {
  const counts = new Map<string, number>();
  for (const { searchText } of docs) {
    const words = new Set(searchText.toLowerCase().match(/[a-z0-9]+/g));
    for (const word of words) {
      if (!/^fx[a-z0-9]+x$/.test(word)) counts.set(word, (counts.get(word) ?? 0) + 1);
    }
  }
  return [...counts].filter(([, count]) => count >= 1024).map(([word]) => word).sort();
}

/** Load the full OnCo corpus once in memory and build canonical evidence rows + catalog + edges + evidence index + stats. */
export async function buildCorpusInMemory() {
  const t0 = performance.now();
  // Load argument graph first so pool-registered papers attach to paperResults.
  const reasoning = await import("../../../src/data/reasoning/index");
  const { paperResults } = await import("../../../src/data/paper-results");
  const { graph, outgoing } = await import("../../../src/lib/graph");

  const viaJson = <T>(value: T): T => JSON.parse(JSON.stringify(value));
  const g = graph();
  const rawPaperResults = viaJson(paperResults) as Record<string, Array<Record<string, unknown>>>;
  const paperIdsRaw = readOptionalPaperIds();
  const slices = viaJson(reasoning.namedSlices) as Array<[string, Record<string, unknown[]>]>;
  // The slice revision records the authored field order, undefined-valued keys included, as the edition writer does.
  // `slices` above is the JSON projection, which drops them, so it must not feed the revision.
  const authoredSlices: ReadonlyArray<readonly [string, Record<string, unknown[]>]> = reasoning.namedSlices as unknown as ReadonlyArray<readonly [string, Record<string, unknown[]>]>;
  const rawProtocols =
    (reasoning as { cohortProtocols?: unknown[] }).cohortProtocols ??
    convexEdition()?.graph.cohortProtocols ??
    [];
  const protocols = viaJson(rawProtocols) as Array<Record<string, unknown>>;

  // Schema v3 ProtocolSpec summaries for trial pages: the authored pilot specs and every legacy envelope row (Wave 15 and
  // 16 captures, cohort protocols, inline cohort envelopes), each placed on the corpus trial that its own links verify
  // (explorer-facets.ts `resolveSpecTrial`). A spec that fails its own schema is left out and counted, never patched.
  const { protocolSpecsPilot } = await import("../../../src/data/reasoning/protocol-specs-pilot");
  const { enrolmentEnvelopesWave15 } = await import("../../../src/data/reasoning/enrolment-envelopes-wave15");
  const { enrolmentEnvelopesWave16 } = await import("../../../src/data/reasoning/enrolment-envelopes-wave16");
  const { PRIOR_THERAPY_EXCLUSIONS } = await import("../../../src/lib/reasoning/enrolment-envelope");
  const argGraphForSpecs = reasoning.argumentGraph();
  const protocolSpecs: ProtocolSpec[] = [...protocolSpecsPilot];
  let protocolSpecsSkipped = 0;
  const validProtocols: CohortProtocolRow[] = [];
  for (const row of protocols) {
    try {
      cohortProtocolToSpec(row as unknown as CohortProtocolRow);
      validProtocols.push(row as unknown as CohortProtocolRow);
    } catch {
      protocolSpecsSkipped++;
    }
  }
  protocolSpecs.push(
    ...buildProtocolSpecs({
      wave15: enrolmentEnvelopesWave15,
      wave16: enrolmentEnvelopesWave16,
      cohortProtocols: validProtocols,
      priorTherapyExclusions: PRIOR_THERAPY_EXCLUSIONS,
      cohorts: argGraphForSpecs.cohorts.values(),
    }).specs,
  );
  const specTrials = trialLookup({
    trials: g.entities.flatMap(e =>
      e.kind === "trial" ? [{ id: e.id, nct: extractNctId(e as unknown as Record<string, unknown>) }] : [],
    ),
    papers: g.entities.flatMap(e =>
      e.kind === "paper" ? [{ pmid: paperPmid(e), trials: (e as { trials?: string[] }).trials }] : [],
    ),
    cohorts: argGraphForSpecs.cohorts.values(),
  });
  const protocolSummaries: Map<string, ProtocolSummary[]> = protocolSummariesByTrial(protocolSpecs, specTrials);
  const v3Reader = paperResultsV3Reader(new Set<string>());
  let facetPapers = 0;
  let facetPapersSkipped = 0;
  let facetRows = 0;
  const commit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: REPO_ROOT, encoding: "utf8" }).trim();

  // Map PMID -> entityId + result/conflict/fullText counters
  const pmidToEntityId = new Map<string, string>();
  for (const e of g.entities) {
    const pm = e.kind === "paper" ? paperPmid(e) : undefined;
    if (pm) pmidToEntityId.set(pm, e.id);
  }

  const pmidResultCount = new Map<string, number>();
  const pmidConflictCount = new Map<string, number>();
  const pmidHasFullText = new Map<string, boolean>();

  for (const [pmid, rows] of Object.entries(rawPaperResults)) {
    pmidResultCount.set(pmid, rows.length);
    let conflicts = 0;
    let fullText = false;
    for (const r of rows) {
      if (r.sourceConflict) conflicts++;
      const loc = (r.source as { location?: string } | undefined)?.location ?? "";
      if (loc && !/^abstract\b/i.test(loc)) fullText = true;
    }
    pmidConflictCount.set(pmid, conflicts);
    pmidHasFullText.set(pmid, fullText);
  }

  // 1. Entities & Edges
  const entities: ExplorerEntityDoc[] = [];
  const edgeGroups: Array<{ fromId: string; edges: ExplorerEdge[] }> = [];
  const entityCounts: Record<string, number> = {};
  let totalEdges = 0;
  let fullTextPapers = 0;

  for (const e of g.entities) {
    entityCounts[e.kind] = (entityCounts[e.kind] ?? 0) + 1;
    const incomingList: Array<{ id: string; kind: string; name: string; tldr?: string }> = [];
    for (const [, list] of g.incoming(e.id)) {
      for (const src of list) incomingList.push(src);
    }
    const { capped, totalCount } = buildEdgesForEntity(
      e.id,
      outgoing(e).map(([to, via]) => [to, String(via)]),
      incomingList,
      id => g.get(id),
    );
    totalEdges += capped.length;
    edgeGroups.push({ fromId: e.id, edges: capped });

    const pmid = e.kind === "paper" ? paperPmid(e) : undefined;
    let resultCount = 0;
    let conflictCount = 0;
    let hasFullText = false;

    if (pmid) {
      resultCount = pmidResultCount.get(pmid) ?? 0;
      conflictCount = pmidConflictCount.get(pmid) ?? 0;
      hasFullText = pmidHasFullText.get(pmid) ?? false;
      if (hasFullText) fullTextPapers++;
    } else if (e.kind === "trial") {
      const linkedPapers = new Set<string>();
      for (const edge of capped) if (edge.toKind === "paper") linkedPapers.add(edge.toId);
      for (const pid of linkedPapers) {
        const p = g.get(pid);
        const pm = p?.kind === "paper" ? paperPmid(p) : undefined;
        if (pm) {
          resultCount += pmidResultCount.get(pm) ?? 0;
          conflictCount += pmidConflictCount.get(pm) ?? 0;
          if (pmidHasFullText.get(pm)) hasFullText = true;
        }
      }
    }

    const summaries = e.kind === "trial" ? protocolSummaries.get(e.id) : undefined;
    entities.push(
      buildEntityDoc(summaries ? { ...(e as unknown as Record<string, unknown>), protocolSummaries: summaries } : (e as unknown as Record<string, unknown>), {
        hasFullText,
        resultCount,
        conflictCount,
        edgeCount: totalCount,
      }),
    );
  }

  // 2. Canonical Evidence Graph rows (`heads`/`bodies`) + Searchable Evidence Index (`explorerEvidenceIndex`)
  const evidenceRows: EvidenceRow[] = [];
  const evidenceIndex: EvidenceIndexDoc[] = [];
  const evidenceCounts: Record<string, number> = {};
  let totalConflicts = 0;
  let totalOpenDefeaters = 0;
  const conflictPaperSet = new Set<string>();

  const incEvidence = (k: string) => {
    evidenceCounts[k] = (evidenceCounts[k] ?? 0) + 1;
  };

  const resultMetaById = new Map<string, ClaimEvidenceMeta>();

  for (const [pmid, rows] of Object.entries(rawPaperResults)) {
    const entityId = pmidToEntityId.get(pmid);
    const paperEntity = entityId ? g.get(entityId) : undefined;
    const pidFallback = paperIdsRaw[pmid];
    const paperTitle = paperEntity?.name
      ? clip(paperEntity.name, 260)
      : pidFallback?.title
        ? clip(pidFallback.title, 260)
        : undefined;
    const paperYear =
      paperEntity && typeof (paperEntity as unknown as Record<string, unknown>).year === "number"
        ? ((paperEntity as unknown as Record<string, unknown>).year as number)
        : typeof pidFallback?.year === "number"
          ? pidFallback.year
          : undefined;
    // The version 3 document of this paper, for per-row facets. Its results keep the stored order, so a different count
    // means the registries describe some other list of rows: no facets then, rather than facets on the wrong row.
    let v3doc: ReturnType<typeof v3Reader.get>;
    try {
      v3doc = v3Reader.get(pmid);
    } catch {
      v3doc = undefined;
    }
    if (v3doc && v3doc.results.length !== rows.length) v3doc = undefined;
    const v3Filled = v3doc ? v3Reader.filled(pmid) : undefined;
    if (v3doc) facetPapers++;
    else facetPapersSkipped++;
    // A named row is `<pmid>/<id>`. An unnamed one is keyed by its content (result-key.ts), not its position, so adding
    // or removing a result no longer renames every unnamed row after it. `ordinal` still records paper order.
    const resultKeys = contentResultKeys(pmid, rows);
    rows.forEach((row, ordinal) => {
      incEvidence("paper-result");
      const id = typeof row.id === "string" && row.id ? row.id : undefined;
      const key = resultKeys[ordinal];
      const body = canonical(row);
      const rev = sha256Hex(body);
      const evRow: EvidenceRow = {
        kind: "paper-result",
        key,
        op: "put",
        ordinal,
        group: pmid,
        rev,
        json: JSON.stringify(row),
      };
      if (id) evRow.graphId = id;
      evidenceRows.push(evRow);

      const conflict = row.sourceConflict as { note?: string; text?: string } | undefined;
      const classification = conflict?.note ? classifySourceConflict(conflict.note) : undefined;
      const hasConflict = Boolean(classification);
      if (hasConflict) {
        totalConflicts++;
        conflictPaperSet.add(pmid);
      }
      const isZeroCount = isZeroCountResultRow(row);
      const endpoint = typeof row.endpoint === "string" ? row.endpoint : "";
      const population = typeof row.population === "string" ? row.population : "";
      const rKind = typeof row.kind === "string" ? row.kind : "";
      const isSafetyResult = isSafetyResultRow(row);
      if (id) {
        resultMetaById.set(id, {
          key,
          rev,
          pmid,
          paperId: entityId,
          paperTitle,
          paperYear,
          hasConflict,
          ...classification,
          isZeroCount,
          isSafetyResult,
        });
      }
      const src = row.source as { text?: string; location?: string } | undefined;
      const srcText = typeof src?.text === "string" ? src.text : "";
      const srcLoc = typeof src?.location === "string" ? src.location : "";

      const entry: EvidenceIndexDoc = {
        kind: "paper-result",
        key,
        group: pmid,
        rev,
        title: clip(endpoint || `${rKind} (${pmid})`, 240),
        searchText: cleanText(
          [pmid, id, rKind, endpoint, population, srcLoc, clip(srcText, 900), conflict?.note],
          2200,
        ),
        hasConflict,
        ...classification,
      };
      const subtitle = clip([population, srcLoc, rKind].filter(Boolean).join(" · "), 260);
      if (subtitle) entry.subtitle = subtitle;
      if (conflict?.note) entry.conflictNote = clip(conflict.note, 500);
      if (rKind) entry.resultKind = rKind;
      if (entityId) entry.entityId = entityId;
      const facets = v3doc ? resultFacets(v3doc, ordinal, hasConflict, v3Filled) : undefined;
      if (facets) {
        facetRows++;
        Object.assign(entry, facets, { facetSig: sha256Hex(canonical(facets)).slice(0, 16) });
      }
      evidenceIndex.push(entry);
    });
  }

  const sliceSummaries: Array<Record<string, unknown>> = [];
  const claimDocs: ExplorerClaimDoc[] = [];

  const drugLookupMap = new Map<string, { name: string; targets: string[]; payload?: string }>();
  for (const e of g.entities) {
    if (e.kind === "drug") {
      const rec = e as unknown as Record<string, unknown>;
      drugLookupMap.set(e.id, {
        name: e.name,
        targets: Array.isArray(rec.targets) ? rec.targets.filter((t): t is string => typeof t === "string") : [],
        payload: typeof rec.payload === "string" ? rec.payload : undefined,
      });
    }
  }
  const claimLookups = {
    drugInfo: (id: string) => drugLookupMap.get(id),
    entityName: (id: string) => g.get(id)?.name,
    transferability: await buildTransferabilityIndex(),
  };

  const facetCounts = {
    cancers: new Map<string, number>(),
    subtypes: new Map<string, number>(),
    settings: new Map<string, number>(),
    stages: new Map<string, number>(),
    rcb: new Map<string, number>(),
    drugs: new Map<string, number>(),
    targets: new Map<string, number>(),
    payloads: new Map<string, number>(),
    endpoints: new Map<string, number>(),
    claimKinds: new Map<string, number>(),
  };
  const payloadLabelMap = new Map<string, string>();
  const bump = (map: Map<string, number>, val: string) => {
    if (!val) return;
    map.set(val, (map.get(val) ?? 0) + 1);
  };

  // Pre-index all claims, result-level defeaters, and decision-model references across all slices.
  const globalPremiseIndex = new Map<string, ClaimPremiseSummary>();
  const globalDecisionsByClaim = new Map<string, ClaimDecisionRef[]>();
  const globalDefeatersByResult = new Map<string, ClaimDefeaterSummary[]>();
  for (const [, cols] of slices) {
    if (!Array.isArray(cols.defeaters)) continue;
    for (const rawDef of cols.defeaters) {
      const d = rawDef as Record<string, unknown>;
      const target = d.target as { result?: string } | undefined;
      const targetResult = typeof target?.result === "string" ? target.result : undefined;
      if (!targetResult) continue;
      const list = globalDefeatersByResult.get(targetResult) ?? [];
      const entry: ClaimDefeaterSummary = {
        id: String(d.id ?? ""),
        kind: String(d.kind ?? "undercutting"),
        status: String(d.status ?? "open"),
        statement: clip(String(d.statement ?? ""), 1200),
        ...(d.appliesWhen ? { appliesWhen: d.appliesWhen } : {}),
      };
      if (!list.some(x => x.id === entry.id)) {
        list.push(entry);
        globalDefeatersByResult.set(targetResult, list);
      }
    }
  }
  const collectClaimIds = (obj: unknown, out: Set<string>) => {
    if (!obj || typeof obj !== "object") return;
    if (Array.isArray(obj)) {
      for (const x of obj) collectClaimIds(x, out);
      return;
    }
    const rec = obj as Record<string, unknown>;
    if (typeof rec.claim === "string") out.add(rec.claim);
    for (const [k, v] of Object.entries(rec)) {
      if ((k === "claims" || k === "uncertainties") && Array.isArray(v)) {
        for (const id of v) if (typeof id === "string") out.add(id);
      } else {
        collectClaimIds(v, out);
      }
    }
  };
  for (const [sid, cols] of slices) {
    const openByClaim = new Map<string, number>();
    if (Array.isArray(cols.defeaters)) {
      for (const rawDef of cols.defeaters) {
        const d = rawDef as Record<string, unknown>;
        const target = (d.target as { claim?: string } | undefined)?.claim;
        if (target && d.status === "open") openByClaim.set(target, (openByClaim.get(target) ?? 0) + 1);
      }
    }
    if (Array.isArray(cols.claims)) {
      for (const rawC of cols.claims) {
        const c = rawC as Record<string, unknown>;
        const cid = typeof c.id === "string" ? c.id : "";
        if (!cid) continue;
        const evArr = claimEvidence(c.evidence);
        const noteSet = new Map<string, string>();
        let premiseConflict = false;
        let premiseExtrapolatedFrom = bridgeLabel(claimLookups.transferability.assumptions.get(cid));
        let premiseExtrapolated = Boolean(premiseExtrapolatedFrom);
        let resultOpenDefs = 0;
        const seenResDefIds = new Set<string>();
        for (const ev of evArr) {
          if (typeof ev.result === "string") {
            if (resultMetaById.get(ev.result)?.hasConflict) premiseConflict = true;
            for (const rd of globalDefeatersByResult.get(ev.result) ?? []) {
              if (rd.status === "open" && !seenResDefIds.has(rd.id)) {
                seenResDefIds.add(rd.id);
                resultOpenDefs++;
              }
            }
          }
          if (ev.inference === "cross-trial" && !premiseExtrapolated) {
            premiseExtrapolated = true;
            premiseExtrapolatedFrom = "Cross-trial extrapolation";
          }
          const app = ev.applicability;
          if (app.cancer && !premiseExtrapolated) {
            premiseExtrapolated = true;
            premiseExtrapolatedFrom = clip(app.cancer.trim(), 120);
          }
          for (const [ak, av] of Object.entries(app)) {
            if (noteSet.size < 12 && !noteSet.has(av)) {
              noteSet.set(av, `${humanizeSlug(ak)}: ${clip(av, 220)}`);
            }
          }
        }
        globalPremiseIndex.set(cid, {
          id: cid,
          sliceId: sid,
          kind: typeof c.kind === "string" ? c.kind : "claim",
          statement: clip(String(c.statement ?? cid), 800),
          evidenceCount: evArr.length,
          searchesCount: Array.isArray(c.searches) ? c.searches.length : 0,
          openDefeatersCount: (openByClaim.get(cid) ?? 0) + resultOpenDefs,
          hasConflict: premiseConflict,
          ...(premiseExtrapolated ? { isExtrapolated: true, extrapolatedFrom: premiseExtrapolatedFrom } : {}),
          applicabilityNotes: [...noteSet.values()],
        });
      }
    }
    if (Array.isArray(cols.decisions)) {
      for (const rawDec of cols.decisions) {
        const dec = rawDec as Record<string, unknown>;
        const did = typeof dec.id === "string" ? dec.id : "";
        const dtitle = typeof dec.title === "string" ? dec.title : did;
        const refs = new Set<string>();
        collectClaimIds(dec, refs);
        for (const cid of refs) {
          const list = globalDecisionsByClaim.get(cid) ?? [];
          if (!list.some(x => x.sliceId === sid && x.id === did)) {
            list.push({ sliceId: sid, id: did, title: clip(dtitle, 120) });
            globalDecisionsByClaim.set(cid, list);
          }
        }
      }
    }
  }

  slices.forEach(([sliceId, collections], sliceOrdinal) => {
    incEvidence("slice");
    const sliceValue = authoredSliceBody(authoredSlices, sliceOrdinal, sliceId);
    const sliceRev = sha256Hex(canonical(sliceValue));
    evidenceRows.push({
      kind: "slice",
      key: sliceId,
      op: "put",
      ordinal: sliceOrdinal,
      rev: sliceRev,
      json: JSON.stringify(sliceValue),
    });

    const defeatersByClaim = new Map<string, ClaimDefeaterSummary[]>();
    if (Array.isArray(collections.defeaters)) {
      for (const rawDef of collections.defeaters) {
        const d = rawDef as Record<string, unknown>;
        const target = d.target as { claim?: string } | undefined;
        const targetClaim = typeof target?.claim === "string" ? target.claim : undefined;
        if (!targetClaim) continue;
        const list = defeatersByClaim.get(targetClaim) ?? [];
        list.push({
          id: String(d.id ?? ""),
          kind: String(d.kind ?? "undercutting"),
          status: String(d.status ?? "open"),
          statement: clip(String(d.statement ?? ""), 1200),
          ...(d.appliesWhen ? { appliesWhen: d.appliesWhen } : {}),
        });
        defeatersByClaim.set(targetClaim, list);
      }
    }
    const sliceClaimLookups = {
      ...claimLookups,
      evidenceMeta: (resultId: string) => resultMetaById.get(resultId),
      defeatersForClaim: (claimId: string, resultIds: readonly string[]) => {
        const out: ClaimDefeaterSummary[] = [];
        const seen = new Set<string>();
        for (const d of defeatersByClaim.get(claimId) ?? []) {
          if (!seen.has(d.id)) {
            seen.add(d.id);
            out.push(d);
          }
        }
        for (const rid of resultIds) {
          for (const d of globalDefeatersByResult.get(rid) ?? []) {
            if (!seen.has(d.id)) {
              seen.add(d.id);
              out.push(d);
            }
          }
        }
        return out;
      },
      premiseSummary: (premiseId: string) => globalPremiseIndex.get(premiseId),
      decisionsForClaim: (claimId: string) => globalDecisionsByClaim.get(claimId) ?? [],
    };

    const counts: Record<string, number> = {};
    let openDefeaters = 0;
    let firstDecisionTitle = "";

    for (const [collectionName, members] of Object.entries(collections)) {
      if (!isCollection(collectionName) || !Array.isArray(members)) continue;
      const convexKind = COLLECTIONS[collectionName] as EvidenceKind;
      counts[convexKind] = members.length;

      members.forEach((rawMember, place) => {
        incEvidence(convexKind);
        const m = rawMember as Record<string, unknown>;
        const [k, graphId] = MEMBER_KEY[collectionName](m as Record<string, string>);
        if (!k || k.includes("undefined")) {
          throw new Error(`Member of ${sliceId}.${collectionName} missing key at ${place}`);
        }
        const key = `${sliceId}/${k}`;
        const rev = sha256Hex(canonical(m));
        const evRow: EvidenceRow = {
          kind: convexKind,
          key,
          op: "put",
          ordinal: place,
          group: sliceId,
          rev,
          json: JSON.stringify(m),
        };
        if (graphId) evRow.graphId = graphId;
        evidenceRows.push(evRow);

        if (collectionName === "defeaters" && m.status === "open") {
          openDefeaters++;
          totalOpenDefeaters++;
        }

        if (collectionName === "claims") {
          const cdoc = buildClaimFacetDoc(sliceId, k, rev, m, sliceClaimLookups);
          claimDocs.push(cdoc);
          bump(facetCounts.cancers, cdoc.cancer);
          bump(facetCounts.claimKinds, cdoc.claimKind);
          if (cdoc.endpoint) bump(facetCounts.endpoints, cdoc.endpoint);
          for (const v of cdoc.subtypes) bump(facetCounts.subtypes, v);
          for (const v of settingFilters(cdoc)) bump(facetCounts.settings, v);
          for (const v of cdoc.stages) bump(facetCounts.stages, v);
          for (const v of cdoc.rcb) bump(facetCounts.rcb, v);
          for (const v of cdoc.drugs) {
            bump(facetCounts.drugs, v);
            const rawPay = drugLookupMap.get(v)?.payload;
            if (rawPay) {
              const fam = normalizePayloadFamily(rawPay);
              if (fam && !payloadLabelMap.has(fam.id)) payloadLabelMap.set(fam.id, fam.label);
            }
          }
          for (const v of cdoc.targets) bump(facetCounts.targets, v);
          for (const v of cdoc.payloads) bump(facetCounts.payloads, v);
        }

        if (!INDEXED_COLLECTIONS.has(collectionName)) return;
        const title = clip(String(m.title ?? m.statement ?? m.label ?? m.name ?? m.id ?? k), 240);
        if (collectionName === "decisions" && !firstDecisionTitle && typeof m.title === "string") {
          firstDecisionTitle = m.title;
        }
        const subtitle = clip(
          [
            sliceId,
            typeof m.kind === "string" ? m.kind : undefined,
            typeof m.status === "string" ? m.status : undefined,
            typeof m.polarity === "string" ? m.polarity : undefined,
            typeof m.design === "string" ? m.design : undefined,
          ]
            .filter(Boolean)
            .join(" · "),
          240,
        );
        const entry: EvidenceIndexDoc = {
          kind: convexKind,
          key,
          group: sliceId,
          rev,
          title,
          searchText: cleanText(
            [
              sliceId,
              k,
              convexKind,
              title,
              typeof m.summary === "string" ? clip(m.summary, 600) : undefined,
              typeof m.mechanism === "string" ? m.mechanism : undefined,
              typeof m.population === "string" ? m.population : undefined,
              typeof m.intervention === "string" ? m.intervention : undefined,
              typeof m.comparator === "string" ? m.comparator : undefined,
              typeof m.outcome === "string" ? m.outcome : undefined,
            ],
            2000,
          ),
          hasConflict: false,
        };
        if (subtitle) entry.subtitle = subtitle;
        evidenceIndex.push(entry);
      });
    }

    sliceSummaries.push({
      id: sliceId,
      title: firstDecisionTitle || sliceId,
      claims: counts.claim ?? 0,
      defeaters: counts.defeater ?? 0,
      openDefeaters,
      bindings: counts.binding ?? 0,
      cohorts: counts.cohort ?? 0,
      decisions: counts["decision-model"] ?? 0,
      inputs: counts["model-input"] ?? 0,
      consumers: counts.consumer ?? 0,
    });

    evidenceIndex.push({
      kind: "slice",
      key: sliceId,
      group: sliceId,
      rev: sliceRev,
      title: firstDecisionTitle || sliceId,
      subtitle: `${counts.claim ?? 0} claims · ${openDefeaters} open / ${counts.defeater ?? 0} defeaters · ${counts["decision-model"] ?? 0} models`,
      searchText: cleanText([sliceId, firstDecisionTitle], 500),
      hasConflict: false,
    });
  });

  protocols.forEach((row, ordinal) => {
    incEvidence("cohort-protocol");
    const trial = String(row.trial);
    const firstCohort = String((row.cohorts as string[])[0]);
    const rev = sha256Hex(canonical(row));
    evidenceRows.push({
      kind: "cohort-protocol",
      key: `${trial}/${firstCohort}`,
      op: "put",
      ordinal,
      rev,
      json: JSON.stringify(row),
    });
  });

  sliceSummaries.sort((a, b) => Number(b.claims) - Number(a.claims) || String(a.id).localeCompare(String(b.id)));
  const totalEvidenceRows = Object.values(evidenceCounts).reduce((a, b) => a + b, 0);

  const toOptions = (
    map: Map<string, number>,
    labelOf: (v: string) => string,
    max = 200,
    customOrder?: readonly string[],
  ): FacetOption[] => {
    const entries = [...map.entries()];
    if (customOrder) {
      const rank = new Map(customOrder.map((v, i) => [v, i]));
      entries.sort((a, b) => (rank.get(a[0]) ?? 999) - (rank.get(b[0]) ?? 999) || b[1] - a[1]);
    } else {
      entries.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    }
    return entries.slice(0, max).map(([value, count]) => ({ value, label: labelOf(value), count }));
  };

  const claimFacets: ClaimFacets = {
    cancers: toOptions(facetCounts.cancers, v => g.get(v)?.name ?? humanizeSlug(v), 250),
    subtypes: toOptions(facetCounts.subtypes, v => SUBTYPE_LABELS[v] ?? humanizeSlug(v), 120),
    settings: toOptions(facetCounts.settings, v => SETTING_LABELS[v] ?? humanizeSlug(v), facetCounts.settings.size, [
      "metastatic",
      "metastatic-first-line",
      "metastatic-later-line",
      "metastatic-maintenance",
      "adjuvant",
      "neoadjuvant",
      "post-neoadjuvant",
      "locally-advanced",
      "resectable",
      "relapsed-refractory",
      "newly-diagnosed",
      "first-line",
      "later-line",
      "maintenance",
    ]),
    stages: toOptions(facetCounts.stages, v => {
      if (v === "limited" || v === "extensive") return `${humanizeSlug(v)} stage`;
      return v.startsWith("FIGO ") ? v : `Stage ${v}`;
    }, facetCounts.stages.size, ["I", "II", "III", "IV"]),
    rcb: toOptions(facetCounts.rcb, v => RCB_LABELS[v] ?? humanizeSlug(v), 15, [
      "rcb-any",
      "rcb-i",
      "rcb-ii",
      "rcb-iii",
      "residual-class-not-stated",
      "pcr",
    ]),
    drugs: toOptions(facetCounts.drugs, v => g.get(v)?.name ?? humanizeSlug(v), 500),
    targets: toOptions(facetCounts.targets, v => g.get(v)?.name ?? humanizeSlug(v), 250),
    payloads: toOptions(facetCounts.payloads, v => payloadLabelMap.get(v) ?? humanizeSlug(v), 30),
    endpoints: toOptions(facetCounts.endpoints, v => ENDPOINT_LABELS[v] ?? humanizeSlug(v), 150),
    claimKinds: toOptions(facetCounts.claimKinds, v => humanizeSlug(v), 20),
  };

  // Precompute O(1) B-tree seek checkpoints (every 400 claims) across both priority and newest sorts,
  // exact global counts, single-cancer facet inference maps, and per-cancer partitions for large facets.
  const CP_STEP = 400;
  const cmpPriorityDesc = (a: ExplorerClaimDoc, b: ExplorerClaimDoc) =>
    b.priorityScore - a.priorityScore || (a.claimKey < b.claimKey ? 1 : a.claimKey > b.claimKey ? -1 : 0);
  const cmpNewestDesc = (a: ExplorerClaimDoc, b: ExplorerClaimDoc) =>
    b.paperYearSort - a.paperYearSort ||
    b.priorityScore - a.priorityScore ||
    (a.claimKey < b.claimKey ? 1 : a.claimKey > b.claimKey ? -1 : 0);
  const pickPrioCps = (list: ExplorerClaimDoc[], step = CP_STEP) => {
    const out: Array<[number, string]> = [];
    for (let i = 0; i < list.length; i += step) out.push([list[i].priorityScore, list[i].claimKey]);
    return out;
  };
  const pickNewestCps = (list: ExplorerClaimDoc[], step = CP_STEP) => {
    const out: Array<[number, number, string]> = [];
    for (let i = 0; i < list.length; i += step) {
      out.push([list[i].paperYearSort, list[i].priorityScore, list[i].claimKey]);
    }
    return out;
  };
  const byPrioAll = [...claimDocs].sort(cmpPriorityDesc);
  const byNewestAll = [...claimDocs].sort(cmpNewestDesc);
  const safetyPrio = byPrioAll.filter(c => c.signal === "safety");
  const efficacyPrio = byPrioAll.filter(c => c.signal === "efficacy");
  const conductPrio = byPrioAll.filter(c => c.signal === "conduct");
  const clinicalPrio = byPrioAll.filter(c => c.signal !== "conduct");
  const decisionFalsePrio = byPrioAll.filter(c => !c.inDecision);
  const conflictFalsePrio = byPrioAll.filter(c => !c.hasConflict);
  const nonZeroPrio = byPrioAll.filter(c => !c.isZeroCount);

  const safetyNewest = byNewestAll.filter(c => c.signal === "safety");
  const efficacyNewest = byNewestAll.filter(c => c.signal === "efficacy");
  const clinicalNewest = byNewestAll.filter(c => c.signal !== "conduct");
  const decisionFalseNewest = byNewestAll.filter(c => !c.inDecision);
  const conflictFalseNewest = byNewestAll.filter(c => !c.hasConflict);
  const nonZeroNewest = byNewestAll.filter(c => !c.isZeroCount);

  const kindGroupsPrio = new Map<string, ExplorerClaimDoc[]>();
  const kindGroupsNewest = new Map<string, ExplorerClaimDoc[]>();
  const endpointGroupsPrio = new Map<string, ExplorerClaimDoc[]>();
  const endpointGroupsNewest = new Map<string, ExplorerClaimDoc[]>();
  for (const c of byPrioAll) {
    let kl = kindGroupsPrio.get(c.claimKind);
    if (!kl) {
      kl = [];
      kindGroupsPrio.set(c.claimKind, kl);
    }
    kl.push(c);
    if (c.endpoint) {
      let el = endpointGroupsPrio.get(c.endpoint);
      if (!el) {
        el = [];
        endpointGroupsPrio.set(c.endpoint, el);
      }
      el.push(c);
    }
  }
  for (const c of byNewestAll) {
    let kl = kindGroupsNewest.get(c.claimKind);
    if (!kl) {
      kl = [];
      kindGroupsNewest.set(c.claimKind, kl);
    }
    kl.push(c);
    if (c.endpoint) {
      let el = endpointGroupsNewest.get(c.endpoint);
      if (!el) {
        el = [];
        endpointGroupsNewest.set(c.endpoint, el);
      }
      el.push(c);
    }
  }
  const kindTotals: Record<string, number> = {};
  const kindPriority: Record<string, Array<[number, string]>> = {};
  const kindNewest: Record<string, Array<[number, number, string]>> = {};
  for (const [k, list] of kindGroupsPrio) {
    kindTotals[k] = list.length;
    kindPriority[k] = pickPrioCps(list);
    kindNewest[k] = pickNewestCps(kindGroupsNewest.get(k) ?? []);
  }
  const endpointTotals: Record<string, number> = {};
  const endpointPriority: Record<string, Array<[number, string]>> = {};
  const endpointNewest: Record<string, Array<[number, number, string]>> = {};
  for (const [ep, list] of endpointGroupsPrio) {
    endpointTotals[ep] = list.length;
    endpointPriority[ep] = pickPrioCps(list);
    endpointNewest[ep] = pickNewestCps(endpointGroupsNewest.get(ep) ?? []);
  }

  // Compound checkpoints (both priority & newest) for high-volume 2-filter global combinations
  // (kind+endpoint, kind+signal, endpoint+signal, signal+inDecision=false)
  const kindEndpointPrio = new Map<string, ExplorerClaimDoc[]>();
  const kindEndpointNew = new Map<string, ExplorerClaimDoc[]>();
  const kindSignalPrio = new Map<string, ExplorerClaimDoc[]>();
  const kindSignalNew = new Map<string, ExplorerClaimDoc[]>();
  const endpointSignalPrio = new Map<string, ExplorerClaimDoc[]>();
  const endpointSignalNew = new Map<string, ExplorerClaimDoc[]>();
  const signalDecFalsePrio = new Map<string, ExplorerClaimDoc[]>();
  const signalDecFalseNewest = new Map<string, ExplorerClaimDoc[]>();
  const pushMap = (m: Map<string, ExplorerClaimDoc[]>, k: string, c: ExplorerClaimDoc) => {
    let list = m.get(k);
    if (!list) {
      list = [];
      m.set(k, list);
    }
    list.push(c);
  };
  for (const c of byPrioAll) {
    if (c.endpoint) {
      pushMap(kindEndpointPrio, `${c.claimKind}|${c.endpoint}`, c);
      pushMap(endpointSignalPrio, `${c.endpoint}|${c.signal}`, c);
    }
    pushMap(kindSignalPrio, `${c.claimKind}|${c.signal}`, c);
    if (!c.inDecision && (c.signal === "safety" || c.signal === "efficacy")) {
      pushMap(signalDecFalsePrio, c.signal, c);
    }
  }
  for (const c of byNewestAll) {
    if (c.endpoint) {
      pushMap(kindEndpointNew, `${c.claimKind}|${c.endpoint}`, c);
      pushMap(endpointSignalNew, `${c.endpoint}|${c.signal}`, c);
    }
    pushMap(kindSignalNew, `${c.claimKind}|${c.signal}`, c);
    if (!c.inDecision && (c.signal === "safety" || c.signal === "efficacy")) {
      pushMap(signalDecFalseNewest, c.signal, c);
    }
  }
  const kindEndpointTotals: Record<string, number> = {};
  const kindEndpointPriority: Record<string, Array<[number, string]>> = {};
  const kindEndpointNewest: Record<string, Array<[number, number, string]>> = {};
  for (const [k, list] of kindEndpointPrio) {
    if (list.length > 400) {
      kindEndpointTotals[k] = list.length;
      kindEndpointPriority[k] = pickPrioCps(list);
      kindEndpointNewest[k] = pickNewestCps(kindEndpointNew.get(k) ?? []);
    }
  }
  const kindSignalTotals: Record<string, number> = {};
  const kindSignalPriority: Record<string, Array<[number, string]>> = {};
  const kindSignalNewest: Record<string, Array<[number, number, string]>> = {};
  for (const [k, list] of kindSignalPrio) {
    if (list.length > 400) {
      kindSignalTotals[k] = list.length;
      kindSignalPriority[k] = pickPrioCps(list);
      kindSignalNewest[k] = pickNewestCps(kindSignalNew.get(k) ?? []);
    }
  }
  const endpointSignalTotals: Record<string, number> = {};
  const endpointSignalPriority: Record<string, Array<[number, string]>> = {};
  const endpointSignalNewest: Record<string, Array<[number, number, string]>> = {};
  for (const [k, list] of endpointSignalPrio) {
    if (list.length > 400) {
      endpointSignalTotals[k] = list.length;
      endpointSignalPriority[k] = pickPrioCps(list);
      endpointSignalNewest[k] = pickNewestCps(endpointSignalNew.get(k) ?? []);
    }
  }
  const signalDecFalseTotals: Record<string, number> = {};
  const signalDecFalsePriority: Record<string, Array<[number, string]>> = {};
  const signalDecFalseNewestMap: Record<string, Array<[number, number, string]>> = {};
  for (const [sig, list] of signalDecFalsePrio) {
    signalDecFalseTotals[sig] = list.length;
    signalDecFalsePriority[sig] = pickPrioCps(list);
    signalDecFalseNewestMap[sig] = pickNewestCps(signalDecFalseNewest.get(sig) ?? []);
  }

  // Redundancy metadata so redundant predicates (e.g. adverse-event + clinical, safety+adverse-event+safety)
  // reuse exact precomputed checkpoints instead of dropping to a capped fallback scan.
  const endpointHasConduct: Record<string, boolean> = {};
  const kindHasConduct = new Set<string>();
  const kindEndpointSignals = new Map<string, Set<string>>();
  for (const c of claimDocs) {
    if (c.signal === "conduct") {
      kindHasConduct.add(c.claimKind);
      if (c.endpoint) endpointHasConduct[c.endpoint] = true;
    }
    if (c.endpoint) {
      const ke = `${c.claimKind}|${c.endpoint}`;
      let s = kindEndpointSignals.get(ke);
      if (!s) {
        s = new Set();
        kindEndpointSignals.set(ke, s);
      }
      s.add(c.signal);
    }
  }
  const kindPureClinical: Record<string, boolean> = {};
  for (const k of kindGroupsPrio.keys()) {
    if (!kindHasConduct.has(k)) kindPureClinical[k] = true;
  }
  const kindEndpointPureSignal: Record<string, string> = {};
  for (const [ke, s] of kindEndpointSignals) {
    if (s.size === 1) kindEndpointPureSignal[ke] = [...s][0];
  }

  // Broad settings exceed the partitioned search limit. First-line is sparser than
  // metastatic, so a 400-match seek can exceed the query's 3,500-document scan cap.
  const settingTotals: Record<string, number> = {};
  const settingSteps: Record<string, number> = {};
  const settingPriority: Record<string, Array<[number, string]>> = {};
  const settingNewest: Record<string, Array<[number, number, string]>> = {};
  for (const [value, count] of facetCounts.settings) {
    if (value !== "metastatic" && count <= 3600) continue;
    const step = value === "metastatic" ? CP_STEP : 80;
    const matches = (c: ExplorerClaimDoc) => settingFilters(c).includes(value);
    settingTotals[value] = count;
    settingSteps[value] = step;
    settingPriority[value] = pickPrioCps(byPrioAll.filter(matches), step);
    settingNewest[value] = pickNewestCps(byNewestAll.filter(matches), step);
  }

  // Non-zero (hideZero=true) checkpoints for high-volume (> 3,000 rows) single and 2-filter indexed populations.
  const nonZeroTotals: Record<string, number> = {};
  const nonZeroPrioMap: Record<string, Array<[number, string]>> = {};
  const nonZeroNewestMap: Record<string, Array<[number, number, string]>> = {};
  const registerNonZero = (key: string, prioList: ExplorerClaimDoc[], newestList: ExplorerClaimDoc[]) => {
    if (prioList.length <= 3000) return;
    const nzP = prioList.filter(c => !c.isZeroCount);
    const nzN = newestList.filter(c => !c.isZeroCount);
    nonZeroTotals[key] = nzP.length;
    nonZeroPrioMap[key] = pickPrioCps(nzP);
    nonZeroNewestMap[key] = pickNewestCps(nzN);
  };
  registerNonZero("sig:safety", safetyPrio, safetyNewest);
  registerNonZero("sig:efficacy", efficacyPrio, efficacyNewest);
  for (const [k, list] of kindGroupsPrio) registerNonZero(`kind:${k}`, list, kindGroupsNewest.get(k) ?? []);
  for (const [ep, list] of endpointGroupsPrio) registerNonZero(`ep:${ep}`, list, endpointGroupsNewest.get(ep) ?? []);
  for (const [ke, list] of kindEndpointPrio) registerNonZero(`ke:${ke}`, list, kindEndpointNew.get(ke) ?? []);
  for (const [ks, list] of kindSignalPrio) registerNonZero(`ks:${ks}`, list, kindSignalNew.get(ks) ?? []);
  for (const [es, list] of endpointSignalPrio) registerNonZero(`es:${es}`, list, endpointSignalNew.get(es) ?? []);

  // Track which cancers contain each facet value (including "" if any claim lacks a cancer) to enable safe
  // single-cancer auto-routing and per-cancer partitioned search for large multi-cancer facets (900 < count <= 3600).
  const facetDims: Array<readonly [string, (c: ExplorerClaimDoc) => string[]]> = [
    ["subtype", c => c.subtypes],
    ["rcb", c => c.rcb],
    ["drug", c => c.drugs],
    ["target", c => c.targets],
    ["payload", c => c.payloads],
    ["stage", c => c.stages],
    ["setting", settingFilters],
  ];
  const singleCancer: Record<string, Record<string, string>> = {};
  const facetCountsMap: Record<string, Record<string, number>> = {};
  const facetCancers: Record<string, string[]> = {};
  for (const [dim, getter] of facetDims) {
    const cancersByVal = new Map<string, Set<string>>();
    const countByVal = new Map<string, number>();
    for (const c of claimDocs) {
      const cancerKey = c.cancer ?? "";
      for (const v of getter(c)) {
        countByVal.set(v, (countByVal.get(v) ?? 0) + 1);
        let s = cancersByVal.get(v);
        if (!s) {
          s = new Set();
          cancersByVal.set(v, s);
        }
        s.add(cancerKey);
      }
    }
    const dimCounts: Record<string, number> = {};
    const dimSingle: Record<string, string> = {};
    for (const [v, cnt] of countByVal) {
      dimCounts[v] = cnt;
      const cSet = cancersByVal.get(v);
      if (dim !== "setting" && cSet && cSet.size === 1) {
        const onlyCancer = [...cSet][0];
        if (onlyCancer) dimSingle[v] = onlyCancer;
      }
      if (cnt > 900 && cnt <= 3600 && cSet && cSet.size > 1) {
        facetCancers[`${dim}:${v}`] = [...cSet].sort();
      }
    }
    facetCountsMap[dim] = dimCounts;
    if (dim !== "setting") singleCancer[dim] = dimSingle;
  }

  const claimCheckpoints = {
    step: CP_STEP,
    totals: {
      all: byPrioAll.length,
      signal: {
        efficacy: efficacyPrio.length,
        safety: safetyPrio.length,
        conduct: conductPrio.length,
        clinical: clinicalPrio.length,
      },
      inDecision: { true: byPrioAll.length - decisionFalsePrio.length, false: decisionFalsePrio.length },
      transfer: {
        typed: byPrioAll.filter(c => Boolean(c.hasTypedAssumptions)).length,
        contested: byPrioAll.filter(c => Boolean(c.hasContestedAssumptions)).length,
      },
      hasConflict: { true: byPrioAll.length - conflictFalsePrio.length, false: conflictFalsePrio.length },
      nonZero: nonZeroPrio.length,
      claimKind: kindTotals,
      endpoint: endpointTotals,
      kindEndpoint: kindEndpointTotals,
      kindSignal: kindSignalTotals,
      endpointSignal: endpointSignalTotals,
      signalDecFalse: signalDecFalseTotals,
      setting: settingTotals,
      nonZeroMap: nonZeroTotals,
    },
    endpointHasConduct,
    kindPureClinical,
    kindEndpointPureSignal,
    subtypeToCancer: singleCancer.subtype ?? {},
    singleCancer,
    facetCounts: facetCountsMap,
    commonWords: commonClaimWords(claimDocs),
    facetCancers,
    priority: pickPrioCps(byPrioAll),
    newest: pickNewestCps(byNewestAll),
    signalSafety: pickPrioCps(safetyPrio),
    signalEfficacy: pickPrioCps(efficacyPrio),
    signalClinical: pickPrioCps(clinicalPrio),
    inDecisionFalse: pickPrioCps(decisionFalsePrio),
    hasConflictFalse: pickPrioCps(conflictFalsePrio),
    nonZero: pickPrioCps(nonZeroPrio),
    newestSignalSafety: pickNewestCps(safetyNewest),
    newestSignalEfficacy: pickNewestCps(efficacyNewest),
    newestSignalClinical: pickNewestCps(clinicalNewest),
    newestInDecisionFalse: pickNewestCps(decisionFalseNewest),
    newestHasConflictFalse: pickNewestCps(conflictFalseNewest),
    newestNonZero: pickNewestCps(nonZeroNewest),
    kindPriority,
    kindNewest,
    endpointPriority,
    endpointNewest,
    kindEndpointPriority,
    kindEndpointNewest,
    kindSignalPriority,
    kindSignalNewest,
    endpointSignalPriority,
    endpointSignalNewest,
    signalDecFalsePriority,
    signalDecFalseNewest: signalDecFalseNewestMap,
    settingSteps,
    settingPriority,
    settingNewest,
    nonZeroPrioMap,
    nonZeroNewestMap,
  };

  // 4c. Precomputed Decision Reports & Compiled Option Cards (all 77 models + 837 cards)
  const { DECISION_REPORT_NARRATIVES } = await import("../../../src/data/reasoning/reports");
  const { compiledToolConfig, COMPILED_MODEL_IDS } = await import("../../../src/lib/compiled-decision-tools");
  const argGraph = reasoning.argumentGraph();
  const modelToSlice = new Map<string, string>();
  for (const [sId, data] of reasoning.namedSlices) {
    for (const d of data.decisions ?? []) modelToSlice.set(d.id, sId);
  }
  const configForModel = (modelId: string) => {
    const direct = compiledToolConfig(modelId);
    if (direct) return direct;
    for (const id of COMPILED_MODEL_IDS) {
      const cfg = compiledToolConfig(id);
      if (cfg?.models?.includes(modelId)) return cfg;
    }
    return undefined;
  };

  type ExplorerDecisionDoc = {
    decisionId: string;
    sliceId: string;
    cancer: string;
    title: string;
    questionTitle: string;
    narrativeStatus: string;
    comparabilityMode: string;
    optionCount: number;
    headToHeadCount: number;
    incomparableCount: number;
    evidenceDigest: string;
    searchText: string;
    sha256: string;
    payloadJson: string;
  };
  type ExplorerDecisionCardDoc = {
    cardKey: string;
    decisionId: string;
    optionId: string;
    sliceId: string;
    label: string;
    shortName: string;
    tier: string;
    tierDisplay: string;
    studyLabel: string;
    comparisonLabel: string;
    searchText: string;
    sha256: string;
    payloadJson: string;
  };

  const decisionDocs: ExplorerDecisionDoc[] = [];
  const decisionCardDocs: ExplorerDecisionCardDoc[] = [];

  for (const model of reasoning.decisionModels) {
    const sId = modelToSlice.get(model.id) ?? "unassigned";
    const narrative = DECISION_REPORT_NARRATIVES[model.id];
    if (narrative) {
      const issues = verifyDecisionNarrative(argGraph, model, narrative);
      if (issues.length > 0) {
        throw new Error(`Decision report narrative verification failed for ${model.id}: ${JSON.stringify(issues)}`);
      }
    }
    const compiled = compileDecisionReport(argGraph, model, sId, configForModel(model.id), narrative);
    const { cards, ...reportMeta } = compiled;
    const reportPayload = {
      ...reportMeta,
      cardOrder: cards.map(c => c.optionId),
    };
    const payloadJson = JSON.stringify(reportPayload);
    const decDocBase = {
      decisionId: compiled.decisionId,
      sliceId: compiled.sliceId,
      cancer: compiled.cancer,
      title: compiled.title,
      questionTitle: compiled.questionTitle,
      narrativeStatus: compiled.narrativeStatus,
      comparabilityMode: compiled.comparabilityMode,
      optionCount: compiled.optionCount,
      headToHeadCount: compiled.headToHeadCount,
      incomparableCount: compiled.incomparableCount,
      evidenceDigest: compiled.evidenceDigest,
      searchText: cleanText(
        [
          compiled.decisionId,
          compiled.sliceId,
          compiled.cancer,
          compiled.title,
          compiled.questionTitle,
          compiled.situationText,
          ...cards.map(c => `${c.shortName} ${c.studyLabel}`),
        ],
        3500,
      ),
      payloadJson,
    };
    decisionDocs.push({ ...decDocBase, sha256: sha256Hex(canonical(decDocBase)) });

    for (const card of cards) {
      decisionCardDocs.push(buildExplorerDecisionCardDoc(card));
    }
  }

  const stats: Record<string, unknown> = {
    commit,
    syncedAt: new Date().toISOString(),
    totalEntities: g.entities.length,
    totalEdges,
    totalEvidenceRows,
    totalPaperResults: evidenceCounts["paper-result"] ?? 0,
    totalClaims: reasoning.argumentData.claims.length,
    totalDefeaters: reasoning.argumentData.defeaters.length,
    totalOpenDefeaters,
    totalBindings: reasoning.argumentData.bindings.length,
    totalCohorts: reasoning.argumentData.cohorts.length,
    totalDecisionModels: reasoning.decisionModels.length,
    totalSlices: slices.length,
    totalConflicts,
    conflictPapers: conflictPaperSet.size,
    fullTextPapers,
    entityCountsJson: JSON.stringify(
      Object.entries(entityCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([kind, count]) => ({ kind, count })),
    ),
    evidenceCountsJson: JSON.stringify(
      Object.entries(evidenceCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([kind, count]) => ({ kind, count })),
    ),
    slicesJson: JSON.stringify(sliceSummaries),
    claimFacetsJson: JSON.stringify(claimFacets),
    claimCheckpointsJson: JSON.stringify(claimCheckpoints),
    schemaCatalogJson: JSON.stringify(
      buildSchemaCatalog({
        entities: entities.map(e => ({ kind: e.kind, status: e.status })),
        paperResults: Object.values(paperResults).flat() as Array<{ kind?: string; groupBasis?: string; timeOrigin?: string }>,
        claims: reasoning.argumentData.claims,
        bindings: reasoning.argumentData.bindings,
        cohorts: reasoning.argumentData.cohorts,
        defeaters: reasoning.argumentData.defeaters,
        decisionModels: reasoning.decisionModels,
        backfillSidecars: loadLocalBackfillSidecars().length,
        backfillProvenance: loadLocalBackfillProvenance().length,
      }),
    ),
  };

  console.log(
    `[corpus] v3 facets: ${facetRows} rows over ${facetPapers} papers (${facetPapersSkipped} papers without a matching v3 document); ` +
      `protocol summaries: ${[...protocolSummaries.values()].reduce((n, l) => n + l.length, 0)} on ${protocolSummaries.size} trials (${protocolSpecsSkipped} specs skipped)`,
  );

  return {
    loadMs: Math.round(performance.now() - t0),
    commit,
    entities,
    edgeGroups,
    evidenceRows,
    evidenceIndex,
    claimDocs,
    decisionDocs,
    decisionCardDocs,
    stats,
  };
}

async function fetchAllPages<T>(client: RpcClient, op: string, numItems = 1500): Promise<T[]> {
  const rows: T[] = [];
  let cursor: string | null = null;
  while (true) {
    const args: Record<string, unknown> = { numItems };
    if (cursor !== null) args.cursor = cursor;
    const page = await client<{ rows: T[]; isDone: boolean; continueCursor: string }>(op, args);
    rows.push(...page.rows);
    if (page.isDone) return rows;
    cursor = page.continueCursor;
  }
}

async function cmdSync(opts: {
  config?: string;
  allowRemote: boolean;
  skipEvidence: boolean;
  skipEdges: boolean;
  allEdges: boolean;
  workers: number;
}) {
  assertRevisionRuntime("sync");
  const started = performance.now();
  const cfg = loadConfig(opts.config);
  const mirror = createRpcClient(cfg.site, cfg.token, "/mirror", { allowRemote: opts.allowRemote });
  const evidenceClient = createRpcClient(cfg.site, cfg.token, "/evidence", { allowRemote: opts.allowRemote });

  // The deployment's last sync stamp decides whether this machine's record of it is still good.
  const { value: overview } = await queryPublic<{ stats: { syncedAt?: string } | null }>(cfg.convexUrl, "explorer:overview");
  const manifest = openSyncManifest(cfg.site, overview.stats?.syncedAt ?? null);
  console.log(`[sync] existing hashes: ${manifest.trusted ? "from this machine's last sync" : "read from the deployment"}`);

  console.log("[sync] loading full OnCo graph + evidence corpus in memory...");
  const corpus = await buildCorpusInMemory();
  console.log(
    `[sync] loaded in ${corpus.loadMs}ms: ${corpus.entities.length} entities, ` +
      `${corpus.evidenceRows.length} evidence rows, ${corpus.evidenceIndex.length} index rows (commit ${corpus.commit.slice(0, 9)})`,
  );

  // 1. Canonical Evidence Graph
  let evidenceSummary: Record<string, unknown>;
  if (!opts.skipEvidence) {
    evidenceSummary = await syncEvidenceRows(evidenceClient, corpus.evidenceRows, corpus.commit, opts.workers);
  } else {
    // The heads are left alone, so the index must describe exactly the documents that are live (evidence.ts). Refused
    // before any write when it cannot, and the live index entries stay as they are.
    const lock = readLock(REPO_ROOT);
    const reconciled = await reconcileSkippedEvidence(evidenceClient, corpus.evidenceIndex, {
      seq: lock.seq,
      manifestSha256: lock.manifestSha256,
      contentSha256: lock.contentSha256,
    });
    corpus.evidenceIndex = reconciled.index;
    console.log(`[evidence] skipped; ${reconciled.aliased} index rows follow their live legacy head keys`);
    evidenceSummary = {
      skipped: true,
      indexRowsOnLegacyKeys: reconciled.aliased,
      published: reconciled.published,
      tip: reconciled.tip,
    };
  }

  // 2. Catalog Entities (incremental by sha256)
  const tEnt = performance.now();
  const existingRows = await manifest.rows("entities", () => fetchAllPages<{ entityId: string; sha256: string }>(mirror, "explorerEntityHashes", 1000));
  const existingEntities = new Map(existingRows.map(r => [r.entityId, r.sha256]));
  const desiredIds = new Set(corpus.entities.map(e => e.entityId));
  const toUpsert = corpus.entities.filter(e => existingEntities.get(e.entityId) !== e.sha256);
  const staleIds = [...existingEntities.keys()].filter(id => !desiredIds.has(id)).sort();
  const changedIds = new Set(toUpsert.map(e => e.entityId));

  console.log(
    `[catalog] entities: ${corpus.entities.length} total, ${toUpsert.length} to upsert, ` +
      `${staleIds.length} stale (${existingEntities.size} already in Convex)`,
  );
  let entInserted = 0;
  let entUpdated = 0;
  const entBatches = byteBatches(toUpsert, 35, 1_100_000);
  await mapPool(entBatches, opts.workers, async batch => {
    const res = await mirror<{ inserted: number; updated: number }>("explorerUpsertEntities", { entries: batch });
    entInserted += res.inserted;
    entUpdated += res.updated;
  });

  let entPruned = 0;
  for (const batch of byteBatches(staleIds, 100, 200_000)) {
    const res = await mirror<{ deleted: number }>("explorerPruneEntities", { entityIds: batch });
    entPruned += res.deleted;
  }
  console.log(
    `[catalog] entities synced in ${((performance.now() - tEnt) / 1000).toFixed(1)}s ` +
      `(inserted=${entInserted}, updated=${entUpdated}, pruned=${entPruned})`,
  );

  // 3. Edges (changed entities or initial sync / --all-edges)
  let edgesWritten = 0;
  if (!opts.skipEdges) {
    const tEdge = performance.now();
    const needAll = opts.allEdges || existingEntities.size === 0;
    const edgeTargets = corpus.edgeGroups.filter(g => needAll || changedIds.has(g.fromId));
    console.log(`[catalog] edges: syncing ${edgeTargets.length} entity neighborhoods...`);
    const edgeBatches = byteBatches(edgeTargets, 15, 700_000);
    await mapPool(edgeBatches, opts.workers, async batch => {
      const res = await mirror<{ inserted: number }>("explorerReplaceEdges", { items: batch });
      edgesWritten += res.inserted;
    });
    console.log(`[catalog] edges synced in ${((performance.now() - tEdge) / 1000).toFixed(1)}s (inserted=${edgesWritten})`);
  }

  // 4. Searchable Evidence Index (incremental by rev)
  const tIdx = performance.now();
  const existingIdxRows = await manifest.rows("evidenceIndex", () => fetchAllPages<Pick<EvidenceIndexDoc, "kind" | "key" | "rev" | "facetSig"> & ConflictFields>(
    mirror,
    "explorerEvidenceRevs",
    2500,
  ));
  const existingIdx = new Map(existingIdxRows.map(r => [`${r.kind}\0${r.key}`, r]));
  const desiredIdxKeys = new Set(corpus.evidenceIndex.map(r => `${r.kind}\0${r.key}`));
  // Derived classification can change independently of the canonical evidence body.
  const idxToUpsert = corpus.evidenceIndex.filter(r => {
    const old = existingIdx.get(`${r.kind}\0${r.key}`);
    return !old || old.rev !== r.rev || old.conflictKind !== r.conflictKind ||
      old.conflictAffectsEstimate !== r.conflictAffectsEstimate || old.facetSig !== r.facetSig;
  });
  const idxStale = [...existingIdx.keys()]
    .filter(k => !desiredIdxKeys.has(k))
    .sort()
    .map(k => {
      const [kind, key] = k.split("\0");
      return { kind, key };
    });

  console.log(
    `[catalog] evidence index: ${corpus.evidenceIndex.length} total, ${idxToUpsert.length} to upsert, ${idxStale.length} stale`,
  );
  let idxInserted = 0;
  let idxUpdated = 0;
  const idxBatches = byteBatches(idxToUpsert, 140, 750_000);
  await mapPool(idxBatches, opts.workers, async batch => {
    const res = await mirror<{ inserted: number; updated: number }>("explorerUpsertEvidence", { entries: batch });
    idxInserted += res.inserted;
    idxUpdated += res.updated;
  });

  let idxPruned = 0;
  for (const batch of byteBatches(idxStale, 150, 200_000)) {
    const res = await mirror<{ deleted: number }>("explorerPruneEvidence", { items: batch });
    idxPruned += res.deleted;
  }
  console.log(
    `[catalog] evidence index synced in ${((performance.now() - tIdx) / 1000).toFixed(1)}s ` +
      `(inserted=${idxInserted}, updated=${idxUpdated}, pruned=${idxPruned})`,
  );

  // 4b. Faceted Claims Index (incremental by sha256)
  const tClaims = performance.now();
  const existingClaimRows = await manifest.rows("claims", () => fetchAllPages<{ claimKey: string; sha256: string }>(
    mirror,
    "explorerClaimHashes",
    2500,
  ));
  const existingClaims = new Map(existingClaimRows.map(r => [r.claimKey, r.sha256]));
  const desiredClaimKeys = new Set(corpus.claimDocs.map(c => c.claimKey));
  const claimsToUpsert = corpus.claimDocs.filter(c => existingClaims.get(c.claimKey) !== c.sha256);
  const claimsStale = [...existingClaims.keys()].filter(k => !desiredClaimKeys.has(k)).sort();

  console.log(
    `[catalog] claims index: ${corpus.claimDocs.length} total, ${claimsToUpsert.length} to upsert, ${claimsStale.length} stale`,
  );
  let claimsInserted = 0;
  let claimsUpdated = 0;
  const claimBatches = byteBatches(claimsToUpsert, 140, 750_000);
  await mapPool(claimBatches, opts.workers, async batch => {
    const res = await mirror<{ inserted: number; updated: number }>("explorerUpsertClaims", { entries: batch });
    claimsInserted += res.inserted;
    claimsUpdated += res.updated;
  });

  let claimsPruned = 0;
  for (const batch of byteBatches(claimsStale, 150, 200_000)) {
    const res = await mirror<{ deleted: number }>("explorerPruneClaims", { claimKeys: batch });
    claimsPruned += res.deleted;
  }
  console.log(
    `[catalog] claims index synced in ${((performance.now() - tClaims) / 1000).toFixed(1)}s ` +
      `(inserted=${claimsInserted}, updated=${claimsUpdated}, pruned=${claimsPruned})`,
  );

  // 4c. Precomputed Decision Reports & Compiled Option Cards (incremental by sha256)
  const tDec = performance.now();
  const existingDecRows = await manifest.rows("decisions", () => fetchAllPages<{ decisionId: string; sha256: string }>(
    mirror,
    "explorerDecisionHashes",
    500,
  ));
  const existingDecs = new Map(existingDecRows.map(r => [r.decisionId, r.sha256]));
  const desiredDecIds = new Set(corpus.decisionDocs.map(d => d.decisionId));
  const decsToUpsert = corpus.decisionDocs.filter(d => existingDecs.get(d.decisionId) !== d.sha256);
  const decsStale = [...existingDecs.keys()].filter(k => !desiredDecIds.has(k)).sort();

  let decsInserted = 0;
  let decsUpdated = 0;
  for (const batch of byteBatches(decsToUpsert, 30, 750_000)) {
    const res = await mirror<{ inserted: number; updated: number }>("explorerUpsertDecisions", { entries: batch });
    decsInserted += res.inserted;
    decsUpdated += res.updated;
  }
  let decsPruned = 0;
  for (const batch of byteBatches(decsStale, 100, 200_000)) {
    const res = await mirror<{ deleted: number }>("explorerPruneDecisions", { decisionIds: batch });
    decsPruned += res.deleted;
  }

  const existingCardRows = await manifest.rows("cards", () => fetchAllPages<{ cardKey: string; sha256: string }>(
    mirror,
    "explorerDecisionCardHashes",
    1000,
  ));
  const existingCards = new Map(existingCardRows.map(r => [r.cardKey, r.sha256]));
  const desiredCardKeys = new Set(corpus.decisionCardDocs.map(c => c.cardKey));
  const cardsToUpsert = corpus.decisionCardDocs.filter(c => existingCards.get(c.cardKey) !== c.sha256);
  const cardsStale = [...existingCards.keys()].filter(k => !desiredCardKeys.has(k)).sort();

  let cardsInserted = 0;
  let cardsUpdated = 0;
  await mapPool(byteBatches(cardsToUpsert, 60, 750_000), opts.workers, async batch => {
    const res = await mirror<{ inserted: number; updated: number }>("explorerUpsertDecisionCards", { entries: batch });
    cardsInserted += res.inserted;
    cardsUpdated += res.updated;
  });
  let cardsPruned = 0;
  for (const batch of byteBatches(cardsStale, 150, 200_000)) {
    const res = await mirror<{ deleted: number }>("explorerPruneDecisionCards", { cardKeys: batch });
    cardsPruned += res.deleted;
  }
  console.log(
    `[catalog] decision reports synced in ${((performance.now() - tDec) / 1000).toFixed(1)}s ` +
      `(decisions=${corpus.decisionDocs.length} [ins=${decsInserted}, upd=${decsUpdated}, pruned=${decsPruned}], ` +
      `cards=${corpus.decisionCardDocs.length} [ins=${cardsInserted}, upd=${cardsUpdated}, pruned=${cardsPruned}])`,
  );

  // 5. Atomic Stats Update
  const pub = evidenceSummary.published as EditionSummary | null | undefined;
  const statsPayload = { ...corpus.stats };
  if (pub) {
    statsPayload.editionSeq = pub.seq;
    statsPayload.editionManifestSha256 = pub.manifestSha256;
    statsPayload.editionContentSha256 = pub.contentSha256;
  }
  await mirror("explorerSetStats", statsPayload);
  if (!manifest.trusted) {
    // Listing the hashes read every live document, about the size of the documents just synced.
    const docs = [corpus.entities, corpus.evidenceIndex, corpus.claimDocs, corpus.decisionDocs, corpus.decisionCardDocs].flat();
    const bytes = docs.reduce((n, doc) => n + Buffer.byteLength(JSON.stringify(doc)), 0);
    console.log(`[sync] listing hashes read about ${(bytes / 1e6).toFixed(0)} MB`);
    recordDownload({ dataset: "explorer-sync", sha: corpus.commit, bytes, rows: docs.length });
  }
  manifest.save(String(statsPayload.syncedAt), {
    entities: corpus.entities.map(({ entityId, sha256 }) => ({ entityId, sha256 })),
    evidenceIndex: corpus.evidenceIndex.map(({ kind, key, rev, conflictKind, conflictAffectsEstimate, facetSig }) =>
      ({ kind, key, rev, conflictKind, conflictAffectsEstimate, facetSig })),
    claims: corpus.claimDocs.map(({ claimKey, sha256 }) => ({ claimKey, sha256 })),
    decisions: corpus.decisionDocs.map(({ decisionId, sha256 }) => ({ decisionId, sha256 })),
    cards: corpus.decisionCardDocs.map(({ cardKey, sha256 }) => ({ cardKey, sha256 })),
  });

  const receipt = {
    ok: true,
    runtime: describeRuntime(),
    loadMs: corpus.loadMs,
    seconds: Number(((performance.now() - started) / 1000).toFixed(2)),
    commit: corpus.commit,
    edition: pub ?? null,
    entities: { total: corpus.entities.length, inserted: entInserted, updated: entUpdated, pruned: entPruned },
    edgesWritten,
    evidenceIndex: { total: corpus.evidenceIndex.length, inserted: idxInserted, updated: idxUpdated, pruned: idxPruned },
    claimsIndex: {
      total: corpus.claimDocs.length,
      inserted: claimsInserted,
      updated: claimsUpdated,
      pruned: claimsPruned,
    },
    evidenceGraph: {
      totalRows: evidenceSummary.totalRows ?? null,
      writtenRows: evidenceSummary.writtenRows ?? 0,
      skipped: Boolean(evidenceSummary.skipped),
      tip: evidenceSummary.tip ?? null,
    },
  };
  console.log(JSON.stringify(receipt, null, 2));
}

async function loadDecisionReportDocs() {
  const t0 = performance.now();
  const reasoning = await import("../../../src/data/reasoning");
  const { DECISION_REPORT_NARRATIVES } = await import("../../../src/data/reasoning/reports");
  const { compiledToolConfig, COMPILED_MODEL_IDS } = await import("../../../src/lib/compiled-decision-tools");
  const argGraph = reasoning.argumentGraph();
  const modelToSlice = new Map<string, string>();
  for (const [sId, data] of reasoning.namedSlices) {
    for (const d of data.decisions ?? []) modelToSlice.set(d.id, sId);
  }
  const configForModel = (modelId: string) => {
    const direct = compiledToolConfig(modelId);
    if (direct) return direct;
    for (const id of COMPILED_MODEL_IDS) {
      const cfg = compiledToolConfig(id);
      if (cfg?.models?.includes(modelId)) return cfg;
    }
    return undefined;
  };

  type ExplorerDecisionDoc = {
    decisionId: string;
    sliceId: string;
    cancer: string;
    title: string;
    questionTitle: string;
    narrativeStatus: string;
    comparabilityMode: string;
    optionCount: number;
    headToHeadCount: number;
    incomparableCount: number;
    evidenceDigest: string;
    searchText: string;
    sha256: string;
    payloadJson: string;
  };
  type ExplorerDecisionCardDoc = {
    cardKey: string;
    decisionId: string;
    optionId: string;
    sliceId: string;
    label: string;
    shortName: string;
    tier: string;
    tierDisplay: string;
    studyLabel: string;
    comparisonLabel: string;
    searchText: string;
    sha256: string;
    payloadJson: string;
  };

  const decisionDocs: ExplorerDecisionDoc[] = [];
  const decisionCardDocs: ExplorerDecisionCardDoc[] = [];

  for (const model of reasoning.decisionModels) {
    const sId = modelToSlice.get(model.id) ?? "unassigned";
    const narrative = DECISION_REPORT_NARRATIVES[model.id];
    if (narrative) {
      const issues = verifyDecisionNarrative(argGraph, model, narrative);
      if (issues.length > 0) {
        throw new Error(`Decision report narrative verification failed for ${model.id}: ${JSON.stringify(issues)}`);
      }
    }
    const compiled = compileDecisionReport(argGraph, model, sId, configForModel(model.id), narrative);
    const { cards, ...reportMeta } = compiled;
    const reportPayload = {
      ...reportMeta,
      cardOrder: cards.map(c => c.optionId),
    };
    const payloadJson = JSON.stringify(reportPayload);
    const decDocBase = {
      decisionId: compiled.decisionId,
      sliceId: compiled.sliceId,
      cancer: compiled.cancer,
      title: compiled.title,
      questionTitle: compiled.questionTitle,
      narrativeStatus: compiled.narrativeStatus,
      comparabilityMode: compiled.comparabilityMode,
      optionCount: compiled.optionCount,
      headToHeadCount: compiled.headToHeadCount,
      incomparableCount: compiled.incomparableCount,
      evidenceDigest: compiled.evidenceDigest,
      searchText: cleanText(
        [
          compiled.decisionId,
          compiled.sliceId,
          compiled.cancer,
          compiled.title,
          compiled.questionTitle,
          compiled.situationText,
          ...cards.map(c => `${c.shortName} ${c.studyLabel}`),
        ],
        3500,
      ),
      payloadJson,
    };
    decisionDocs.push({ ...decDocBase, sha256: sha256Hex(canonical(decDocBase)) });

    for (const card of cards) {
      decisionCardDocs.push(buildExplorerDecisionCardDoc(card));
    }
  }

  return {
    loadMs: Math.round(performance.now() - t0),
    decisionDocs,
    decisionCardDocs,
  };
}

async function runConvexCliFn<T>(fnName: string, args: Record<string, unknown>, prod: boolean): Promise<T> {
  const mirrorDir = path.resolve(import.meta.dir, "..");
  const cliBin = path.join(mirrorDir, "node_modules", ".bin", "convex");
  const cliArgs = ["run", fnName, JSON.stringify(args)];
  if (prod) cliArgs.push("--prod");
  const proc = Bun.spawnSync([cliBin, ...cliArgs], {
    cwd: mirrorDir,
    env: process.env,
    stdout: "pipe",
    stderr: "pipe",
  });
  const out = proc.stdout.toString("utf8").trim();
  if (proc.exitCode !== 0) {
    throw new Error(`convex run ${fnName} failed (${proc.exitCode}): ${proc.stderr.toString("utf8") || out}`);
  }
  return new Function(`return (${out})`)() as T;
}

async function cmdSyncDecisions(opts: {
  config?: string;
  allowRemote: boolean;
  workers: number;
  viaConvexCli?: boolean;
  prod?: boolean;
}) {
  const started = performance.now();
  const { loadMs, decisionDocs, decisionCardDocs } = await loadDecisionReportDocs();

  let mirror: RpcClient;
  let targetLabel: string;
  if (opts.viaConvexCli) {
    const fnMap: Record<string, string> = {
      explorerDecisionHashes: "explorer:decisionHashes",
      explorerUpsertDecisions: "explorer:upsertDecisions",
      explorerPruneDecisions: "explorer:pruneDecisions",
      explorerDecisionCardHashes: "explorer:decisionCardHashes",
      explorerUpsertDecisionCards: "explorer:upsertDecisionCards",
      explorerPruneDecisionCards: "explorer:pruneDecisionCards",
    };
    targetLabel = opts.prod ? `convex-cli (${process.env.CONVEX_DEPLOYMENT || "prod"})` : "convex-cli (dev)";
    mirror = (async <T>(op: string, args: Record<string, unknown> = {}): Promise<T> => {
      const fn = fnMap[op];
      if (!fn) throw new Error(`Unsupported CLI op: ${op}`);
      return runConvexCliFn<T>(fn, args, Boolean(opts.prod));
    }) as RpcClient;
  } else {
    const cfg = loadConfig(opts.config);
    targetLabel = cfg.site;
    mirror = createRpcClient(cfg.site, cfg.token, "/mirror", { allowRemote: opts.allowRemote });
  }

  // This command changes decision tables without stamping syncedAt, so the full sync must read them again.
  forgetSyncManifests();

  const maxBatchBytes = opts.viaConvexCli ? 120_000 : 750_000;
  const maxDecCount = opts.viaConvexCli ? 10 : 30;
  const maxCardCount = opts.viaConvexCli ? 25 : 60;

  const existingDecRows = await fetchAllPages<{ decisionId: string; sha256: string }>(
    mirror,
    "explorerDecisionHashes",
    500,
  );
  const existingDecs = new Map(existingDecRows.map(r => [r.decisionId, r.sha256]));
  const desiredDecIds = new Set(decisionDocs.map(d => d.decisionId));
  const decsToUpsert = decisionDocs.filter(d => existingDecs.get(d.decisionId) !== d.sha256);
  const decsStale = [...existingDecs.keys()].filter(k => !desiredDecIds.has(k)).sort();

  let decsInserted = 0;
  let decsUpdated = 0;
  for (const batch of byteBatches(decsToUpsert, maxDecCount, maxBatchBytes)) {
    const res = await mirror<{ inserted: number; updated: number }>("explorerUpsertDecisions", { entries: batch });
    decsInserted += res.inserted;
    decsUpdated += res.updated;
  }
  let decsPruned = 0;
  for (const batch of byteBatches(decsStale, 100, maxBatchBytes)) {
    const res = await mirror<{ deleted: number }>("explorerPruneDecisions", { decisionIds: batch });
    decsPruned += res.deleted;
  }

  const existingCardRows = await fetchAllPages<{ cardKey: string; sha256: string }>(
    mirror,
    "explorerDecisionCardHashes",
    1000,
  );
  const existingCards = new Map(existingCardRows.map(r => [r.cardKey, r.sha256]));
  const desiredCardKeys = new Set(decisionCardDocs.map(c => c.cardKey));
  const cardsToUpsert = decisionCardDocs.filter(c => existingCards.get(c.cardKey) !== c.sha256);
  const cardsStale = [...existingCards.keys()].filter(k => !desiredCardKeys.has(k)).sort();

  let cardsInserted = 0;
  let cardsUpdated = 0;
  await mapPool(byteBatches(cardsToUpsert, maxCardCount, maxBatchBytes), opts.workers, async batch => {
    const res = await mirror<{ inserted: number; updated: number }>("explorerUpsertDecisionCards", { entries: batch });
    cardsInserted += res.inserted;
    cardsUpdated += res.updated;
  });
  let cardsPruned = 0;
  for (const batch of byteBatches(cardsStale, 150, maxBatchBytes)) {
    const res = await mirror<{ deleted: number }>("explorerPruneDecisionCards", { cardKeys: batch });
    cardsPruned += res.deleted;
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        target: targetLabel,
        loadMs,
        seconds: Number(((performance.now() - started) / 1000).toFixed(2)),
        decisions: { total: decisionDocs.length, authored: decisionDocs.filter(d => d.narrativeStatus === "authored").length, inserted: decsInserted, updated: decsUpdated, pruned: decsPruned },
        cards: { total: decisionCardDocs.length, inserted: cardsInserted, updated: cardsUpdated, pruned: cardsPruned },
      },
      null,
      2,
    ),
  );
}

async function cmdStatus(opts: { config?: string; convexUrl?: string }) {
  const cfg = loadConfig(opts.config, opts.convexUrl);
  const { value, ms } = await queryPublic<{
    tip: unknown;
    editions: unknown[];
    stats: Record<string, unknown> | null;
  }>(cfg.convexUrl, "explorer:overview");
  const s = value.stats ?? {};
  console.log(
    JSON.stringify(
      {
        convexUrl: cfg.convexUrl,
        latencyMs: Number(ms.toFixed(1)),
        tip: value.tip,
        editions: value.editions.length,
        commit: s.commit ?? null,
        syncedAt: s.syncedAt ?? null,
        totalEntities: s.totalEntities ?? 0,
        totalEdges: s.totalEdges ?? 0,
        totalEvidenceRows: s.totalEvidenceRows ?? 0,
        totalPaperResults: s.totalPaperResults ?? 0,
        totalClaims: s.totalClaims ?? 0,
        totalDefeaters: s.totalDefeaters ?? 0,
        totalOpenDefeaters: s.totalOpenDefeaters ?? null,
        totalConflicts: s.totalConflicts ?? 0,
        totalSlices: s.totalSlices ?? 0,
      },
      null,
      2,
    ),
  );
}

async function cmdVerify(opts: { config?: string; convexUrl?: string }) {
  const cfg = loadConfig(opts.config, opts.convexUrl);
  const checks: Array<{ name: string; ms: number; ok: boolean; detail: string }> = [];

  const ov = await queryPublic<{ stats: Record<string, unknown> | null; editions: unknown[]; tip: { published: number | null } }>(
    cfg.convexUrl,
    "explorer:overview",
  );
  const stats = ov.value.stats;
  checks.push({
    name: "explorer:overview",
    ms: Number(ov.ms.toFixed(1)),
    ok: Boolean(stats && Number(stats.totalEntities) > 25000 && Number(stats.totalEvidenceRows) > 140000),
    detail: `entities=${stats?.totalEntities}, evidence=${stats?.totalEvidenceRows}, openDefeaters=${stats?.totalOpenDefeaters}, publishedSeq=${ov.value.tip.published}`,
  });

  const sDrug = await queryPublic<{ items: Array<{ entityId: string }> }>(cfg.convexUrl, "explorer:searchEntities", {
    q: "pembrolizumab",
    limit: 5,
  });
  checks.push({
    name: "explorer:searchEntities(drug)",
    ms: Number(sDrug.ms.toFixed(1)),
    ok: sDrug.value.items.some(i => i.entityId === "pembrolizumab"),
    detail: `top=${sDrug.value.items[0]?.entityId ?? "none"} (${sDrug.value.items.length} hits)`,
  });

  const sNct = await queryPublic<{ items: Array<{ entityId: string; nctId?: string }> }>(
    cfg.convexUrl,
    "explorer:searchEntities",
    { q: "NCT01336634", limit: 3 },
  );
  checks.push({
    name: "explorer:searchEntities(NCT)",
    ms: Number(sNct.ms.toFixed(1)),
    ok: sNct.value.items.some(i => i.nctId === "NCT01336634"),
    detail: `top=${sNct.value.items[0]?.entityId ?? "none"} nct=${sNct.value.items[0]?.nctId ?? "none"}`,
  });

  const ent = await queryPublic<{ entity: { name: string }; paperResults: unknown[]; totalEdgesLoaded: number } | null>(
    cfg.convexUrl,
    "explorer:getEntity",
    { entityId: "27283860" },
  );
  checks.push({
    name: "explorer:getEntity(PMID)",
    ms: Number(ent.ms.toFixed(1)),
    ok: Boolean(ent.value && ent.value.paperResults.length >= 50),
    detail: `results=${ent.value?.paperResults.length ?? 0}, edges=${ent.value?.totalEdgesLoaded ?? 0}`,
  });

  const conf = await queryPublic<{ items: Array<{ key: string; hasConflict: boolean }> }>(
    cfg.convexUrl,
    "explorer:searchEvidence",
    { hasConflict: true, limit: 5 },
  );
  checks.push({
    name: "explorer:searchEvidence(conflicts)",
    ms: Number(conf.ms.toFixed(1)),
    ok: conf.value.items.length === 5 && conf.value.items.every(i => i.hasConflict),
    detail: `hits=${conf.value.items.length}, first=${conf.value.items[0]?.key ?? "none"}`,
  });

  const slice = await queryPublic<{ sections: Record<string, unknown[]> }>(cfg.convexUrl, "explorer:getSlice", {
    sliceId: "metastatic-nsclc",
    limit: 10,
  });
  checks.push({
    name: "explorer:getSlice(metastatic-nsclc)",
    ms: Number(slice.ms.toFixed(1)),
    ok: (slice.value.sections.claim?.length ?? 0) > 0 && (slice.value.sections["decision-model"]?.length ?? 0) > 0,
    detail: `claims=${slice.value.sections.claim?.length ?? 0}, models=${slice.value.sections["decision-model"]?.length ?? 0}`,
  });

  const claimsFilter = await queryPublic<{ items: Array<{ key: string; cancer: string; subtypes: string[]; rcb: string[] }> }>(
    cfg.convexUrl,
    "explorer:searchClaims",
    { cancer: "breast-cancer", subtype: "triple-negative", setting: "post-neoadjuvant", rcb: "rcb-ii", limit: 10 },
  );
  checks.push({
    name: "explorer:searchClaims(breast+TNBC+post-neoadj+RCB-II)",
    ms: Number(claimsFilter.ms.toFixed(1)),
    ok:
      claimsFilter.value.items.length > 0 &&
      claimsFilter.value.items.every(
        i => i.cancer === "breast-cancer" && i.subtypes.includes("triple-negative") && i.rcb.includes("rcb-ii"),
      ),
    detail: `hits=${claimsFilter.value.items.length}, first=${claimsFilter.value.items[0]?.key ?? "none"}`,
  });

  const payloadFilter = await queryPublic<{ items: Array<{ key: string; payloads: string[]; targets: string[] }> }>(
    cfg.convexUrl,
    "explorer:searchClaims",
    { cancer: "breast-cancer", payload: "dxd", target: "her2", limit: 10 },
  );
  checks.push({
    name: "explorer:searchClaims(breast+DXd+HER2)",
    ms: Number(payloadFilter.ms.toFixed(1)),
    ok:
      payloadFilter.value.items.length > 0 &&
      payloadFilter.value.items.every(i => i.payloads.includes("dxd") && i.targets.includes("her2")),
    detail: `hits=${payloadFilter.value.items.length}, first=${payloadFilter.value.items[0]?.key ?? "none"}`,
  });

  // No fixed fallback: result keys are content keys now, so a hard-coded `@0` row would not exist.
  const sampleKey = conf.value.items[0]?.key ?? "";
  const rev = await queryPublic<{ head: { seq: number } | null; revisions: unknown[]; body: unknown }>(
    cfg.convexUrl,
    "explorer:getRevisionHistory",
    { kind: "paper-result", key: sampleKey },
  );
  checks.push({
    name: "explorer:getRevisionHistory",
    ms: Number(rev.ms.toFixed(1)),
    ok: Boolean(rev.value.head && rev.value.revisions.length >= 1 && rev.value.body),
    detail: `seq=${rev.value.head?.seq ?? "none"}, revisions=${rev.value.revisions.length}`,
  });

  const failed = checks.filter(c => !c.ok);
  console.log(JSON.stringify({ ok: failed.length === 0, convexUrl: cfg.convexUrl, checks }, null, 2));
  if (failed.length > 0) process.exit(1);
}

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      config: { type: "string" },
      "convex-url": { type: "string" },
      "allow-remote": { type: "boolean", default: false },
      "skip-evidence": { type: "boolean" },
      "promote-evidence": { type: "boolean", default: false },
      "skip-edges": { type: "boolean", default: false },
      "all-edges": { type: "boolean", default: false },
      "via-convex-cli": { type: "boolean", default: false },
      prod: { type: "boolean", default: false },
      workers: { type: "string", default: "4" },
    },
  });

  const cmd = positionals[0];
  if (cmd === "sync") {
    await cmdSync({
      config: values.config,
      allowRemote: Boolean(values["allow-remote"]),
      skipEvidence: resolveSyncEvidenceMode({
        skipEvidence: values["skip-evidence"],
        promoteEvidence: values["promote-evidence"],
      }),
      skipEdges: Boolean(values["skip-edges"]),
      allEdges: Boolean(values["all-edges"]),
      workers: Math.max(1, Number(values.workers) || 4),
    });
  } else if (cmd === "sync-decisions") {
    await cmdSyncDecisions({
      config: values.config,
      allowRemote: Boolean(values["allow-remote"]),
      workers: Math.max(1, Number(values.workers) || 4),
      viaConvexCli: Boolean(values["via-convex-cli"]),
      prod: Boolean(values.prod),
    });
  } else if (cmd === "status") {
    await cmdStatus({ config: values.config, convexUrl: values["convex-url"] });
  } else if (cmd === "verify") {
    await cmdVerify({ config: values.config, convexUrl: values["convex-url"] });
  } else {
    console.error("Usage: npx tsx packages/convex-mirror/src/explorer-sync.ts <sync|status|verify> [options]");
    process.exit(2);
  }
}

// Not `import.meta.main` alone: it is undefined on Node 20, which would skip the command and exit 0.
if (isEntryPoint(import.meta)) {
  await main();
}
