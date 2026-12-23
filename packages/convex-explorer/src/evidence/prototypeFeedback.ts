/**
 * Shared types, lazy static-asset loaders, formatters, and zero-write GitHub feedback URL helper
 * for Phase 2 research-prototype surfaces (Claims refutation preview & Paper/Entity backfill).
 *
 * Hard invariants:
 *  - Zero extra Convex reads: fetches only static CDN JSON under `/data/...`.
 *  - Display & feedback only: never alters claim verdicts, grades, filter counts, or Lean/reasoning inputs.
 *  - Feedback links carry zero auth secrets and truncate values/quotes to 300 chars.
 */

export type PrototypeFeedbackTier =
  | "Failed audit bar (8.3% P1) — research preview, feedback wanted"
  | "Audited"
  | "Quoted from paper"
  | "Inferred, no verbatim quote — feedback wanted";

export const REFUTATION_PREVIEW_TIER: PrototypeFeedbackTier =
  "Failed audit bar (8.3% P1) — research preview, feedback wanted";

export const PAPER_BACKFILL_QUOTED_TIER: PrototypeFeedbackTier = "Quoted from paper";
export const PAPER_BACKFILL_AUDITED_TIER: PrototypeFeedbackTier = "Audited";
export const PAPER_BACKFILL_INFERRED_TIER: PrototypeFeedbackTier =
  "Inferred, no verbatim quote — feedback wanted";

export function buildPrototypeFeedbackUrl(opts: {
  category: "Refutation preview" | "Paper backfill";
  subjectLabel: string;
  subjectId: string;
  path: string;
  tier: PrototypeFeedbackTier;
  pmid?: string | null;
  value?: string;
  quote?: string;
}): string {
  const title = `[${opts.category} feedback] ${opts.subjectLabel} · ${opts.path}`;
  const lines = [
    `Subject: \`${opts.subjectId}\``,
    opts.pmid ? `PMID: ${opts.pmid} (https://pubmed.ncbi.nlm.nih.gov/${opts.pmid}/)` : null,
    `Field / path: \`${opts.path}\``,
    `Trust tier: ${opts.tier}`,
    opts.value ? `Displayed value: ${opts.value.slice(0, 300)}` : null,
    opts.quote ? `Source quote: "${opts.quote.slice(0, 300)}"` : null,
    "",
    "What looks wrong or missing?",
    "- ",
  ].filter((l): l is string => l !== null);

  const label = opts.category === "Refutation preview" ? "refutation-preview-feedback" : "paper-backfill-feedback";
  const qs = new URLSearchParams({
    title,
    body: lines.join("\n"),
    labels: label,
  });
  return `https://github.com/jasonLaster/OnCo/issues/new?${qs.toString()}`;
}

/* -------------------------------------------------------------------------- */
/* Refutation search preview (static JSON, lazy-loaded on demand)              */
/* -------------------------------------------------------------------------- */

export type RefutationTier = "scoped" | "insufficient" | "indirect";

export type RefutationPreviewRow = {
  pmid: string;
  tier: RefutationTier;
  gap: string;
};

export type RefutationClaimPreview = {
  negation: string;
  rows: RefutationPreviewRow[];
};

export type RefutationPreviewPayload = {
  version: 1;
  generatedAt: string;
  sourceFile: string;
  auditSummary: {
    auditRound: string;
    seriousCount: number;
    sampleSize: number;
    p1RateLabel: string;
  };
  totalSourceRows: number;
  excludedP1Count: number;
  totalRows: number;
  claimCount: number;
  tierCounts: Record<RefutationTier, number>;
  byClaim: Record<string, RefutationClaimPreview>;
};

let refutationPromise: Promise<RefutationPreviewPayload | null> | null = null;

export function resetRefutationPreviewCache(): void {
  refutationPromise = null;
}

export function loadRefutationPreview(): Promise<RefutationPreviewPayload | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (!refutationPromise) {
    refutationPromise = fetch("/data/refutation-preview.json")
      .then(res => (res.ok ? (res.json() as Promise<RefutationPreviewPayload>) : null))
      .catch(() => null);
  }
  return refutationPromise;
}

/* -------------------------------------------------------------------------- */
/* Paper backfill (sharded static JSON, lazy-loaded per PMID bucket)          */
/* -------------------------------------------------------------------------- */

export type CompactBackfillEntry = {
  t: "a" | "s" | "b";
  f: string;
  id?: string;
  v: unknown;
  q: number;
  a?: 1;
  arm?: string;
  var?: string;
  lvl?: string;
  tbl?: string;
};

export type PaperBackfillRecord = {
  pmid: string;
  pmcid?: string;
  model?: string;
  quotes: string[];
  quoted: CompactBackfillEntry[];
  inferred: CompactBackfillEntry[];
};

export type PaperBackfillIndexPayload = {
  version: 1;
  generatedAt: string;
  shardCount: 100;
  paperCount: number;
  totalQuoted: number;
  totalInferred: number;
  totalEntries: number;
  auditedQuotedCount: number;
  fieldCounts: Record<string, { quoted: number; inferred: number }>;
  papers: Record<string, [number, number]>;
};

export function pmidBucket(pmid: string): string {
  const digits = pmid.replace(/\D/g, "");
  if (!digits) return "00";
  const n = Number(digits.slice(-2)) % 100;
  return String(n).padStart(2, "0");
}

let backfillIndexPromise: Promise<PaperBackfillIndexPayload | null> | null = null;
const backfillShardCache = new Map<string, Promise<Record<string, PaperBackfillRecord> | null>>();

export function resetPaperBackfillCache(): void {
  backfillIndexPromise = null;
  backfillShardCache.clear();
}

export function loadPaperBackfillIndex(): Promise<PaperBackfillIndexPayload | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (!backfillIndexPromise) {
    backfillIndexPromise = fetch("/data/paper-backfill/index.json")
      .then(res => (res.ok ? (res.json() as Promise<PaperBackfillIndexPayload>) : null))
      .catch(() => null);
  }
  return backfillIndexPromise;
}

export async function loadPaperBackfillForPmid(pmid: string): Promise<PaperBackfillRecord | null> {
  const clean = pmid.trim();
  if (!clean || typeof window === "undefined") return null;
  const idx = await loadPaperBackfillIndex();
  if (!idx || !idx.papers[clean]) return null;

  const bucket = pmidBucket(clean);
  let shardPromise = backfillShardCache.get(bucket);
  if (!shardPromise) {
    shardPromise = fetch(`/data/paper-backfill/b-${bucket}.json`)
      .then(res => (res.ok ? (res.json() as Promise<Record<string, PaperBackfillRecord>>) : null))
      .catch(() => null);
    backfillShardCache.set(bucket, shardPromise);
  }
  const shard = await shardPromise;
  return shard?.[clean] ?? null;
}

export const BACKFILL_FIELD_LABELS: Record<string, string> = {
  baseline: "Baseline table (Table 1)",
  dataCut: "Data cutoff",
  followUp: "Follow-up duration",
  maturity: "Analysis maturity",
  analysisSet: "Analysis set",
  timeOrigin: "Time origin",
  "timing.at": "Subgroup assessment timing",
  "timing.formedAt": "When subgroup was formed",
  prespecified: "Prespecified subgroup",
  multiplicity: "Multiplicity adjustment",
  stratificationFactor: "Stratification factor",
};

export function backfillFieldLabel(field: string): string {
  return BACKFILL_FIELD_LABELS[field] ?? field;
}

export function formatBackfillValue(field: string, value: unknown): string {
  if (value === null || value === undefined) return "Not stated";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) {
    return value.map(v => formatBackfillValue(field, v)).join(", ");
  }
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if (field === "followUp") {
      const stat = typeof obj.statistic === "string" ? obj.statistic : "";
      const time = obj.time && typeof obj.time === "object" ? (obj.time as Record<string, unknown>) : null;
      const tVal = time && typeof time.value === "number" ? time.value : undefined;
      const tScale = time && typeof time.scale === "string" ? time.scale : "";
      const parts = [stat, tVal !== undefined ? `${tVal} ${tScale}`.trim() : ""].filter(Boolean);
      if (parts.length) return parts.join(" ");
    }
    if (field === "maturity") {
      const parts: string[] = [];
      if (typeof obj.eventsObserved === "number") parts.push(`${obj.eventsObserved} events observed`);
      if (typeof obj.eventsPlanned === "number") parts.push(`${obj.eventsPlanned} planned`);
      if (typeof obj.maturityPercent === "number") parts.push(`${obj.maturityPercent}% mature`);
      if (obj.final === true) parts.push("final analysis");
      if (obj.interim === true) parts.push("interim analysis");
      if (typeof obj.note === "string" && obj.note.trim()) parts.push(obj.note.trim());
      if (parts.length) return parts.join(" · ");
    }
    return Object.entries(obj)
      .filter(([, v]) => v !== undefined && v !== null)
      .map(([k, v]) => `${k}: ${formatBackfillValue(k, v)}`)
      .join(" · ");
  }
  return String(value);
}
