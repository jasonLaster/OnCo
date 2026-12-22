import type { OverviewData } from "../api";

export const OPS_SECTIONS = [
  "overview",
  "workstreams",
  "compute",
  "tokens",
  "feedback",
  "ingest",
  "schema",
  "quality",
  "coverage",
] as const;

export type OpsSection = (typeof OPS_SECTIONS)[number];

export type WindowDays = 7 | 14 | 30 | 90;
export const WINDOW_OPTIONS: readonly WindowDays[] = [7, 14, 30, 90];

export function resolveOpsSection(rawId: string): OpsSection {
  const clean = rawId.trim().toLowerCase().replace(/^\/+|\/+$/g, "").replace(/^ops\/+/, "");
  if (!clean || clean === "overview" || clean === "ops") return "overview";
  if (clean === "workstreams") return "workstreams";
  if (clean === "compute" || clean === "modal" || clean === "modal-compute") return "compute";
  if (clean === "tokens" || clean === "token-usage" || clean === "usage") return "tokens";
  if (clean === "feedback" || clean === "improvements") return "feedback";
  if (clean === "ingest" || clean === "pipeline" || clean === "ingest-pipeline") return "ingest";
  if (clean === "schema" || clean === "dictionary") return "schema";
  if (clean === "quality" || clean === "data-quality" || clean === "audit" || clean === "freshness") return "quality";
  if (clean === "coverage" || clean === "completeness" || clean === "gaps") return "coverage";
  return "overview";
}

export function opsSectionPath(section: OpsSection, params: Record<string, string | undefined> = {}): string {
  const base = section === "overview" ? "/ops" : `/ops/${section}`;
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) query.set(k, v);
  return base + (query.size ? `?${query}` : "");
}

export function parseWindowDays(raw: string | null): WindowDays {
  const n = Number(raw);
  return WINDOW_OPTIONS.includes(n as WindowDays) ? (n as WindowDays) : 14;
}

// ---------------------------------------------------------------------------
// Live Convex ops:dashboard data shapes (curves + daily/summary windows)

export const CURVE_METRICS = [
  ["estUsd", "Modal estimate", "$"],
  ["usdPerJob", "Modal $ per job", "$"],
  ["failedUsd", "Failed jobs", "$"],
  ["failedUsdPct", "Failed share of Modal spend", "%"],
  ["cpuUtilPct", "CPU used vs requested", "%"],
  ["memOverPct", "Jobs over memory request", "%"],
  ["meanWallS", "Mean job wall time", " s"],
  ["tokensPerVerified", "Tokens per verified result", ""],
  ["fullSuiteRuns", "Full-suite runs", ""],
] as const;

export type CurveMetric = (typeof CURVE_METRICS)[number][0];
export type CurvePoint = { start: string } & Record<CurveMetric, number | null>;
export type CurveCheck = {
  key: CurveMetric;
  median24: number | null;
  samples: number;
  status: "ok" | "regressed" | "insufficient";
};

export type CurvesData = {
  generatedAt: string;
  latestJobAt?: string | null;
  check: CurveCheck[];
  hours: CurvePoint[];
  days: CurvePoint[];
  budget: { modalDailyUsd: number };
  feedback: { open: number; items: { id: string; severity: string; area: string; title: string }[] };
};

export type ModalDay = {
  day: string;
  estUsd: number;
  billedUsd: number | null;
  jobs: number;
  failedJobs: number;
  failedUsd: number;
  cpuUtilPct: number;
  memUtilPct: number;
  interruptedRuns: number;
};

export type ModalKind = {
  kind: string;
  jobs: number;
  estUsd: number;
  failedUsd: number;
  cpuUtilPct: number;
  memUtilPct: number;
};

export type BranchClass = { class: string; jobs: number; estUsd: number };

export type TokenDay = {
  day: string;
  provider: string;
  model: string;
  requests: number;
  uncached: number;
  cacheRead: number;
  output: number;
};

export type TaskKind = {
  kind: string;
  tasks: number;
  uncached: number;
  cacheRead: number;
  output: number;
  resultsAdded: number;
  verifiedResults: number;
};

export type FeedbackStatus = "open" | "triaged" | "in_progress" | "done" | "rejected";

export type FeedbackItem = {
  id: string;
  createdAt: string;
  area: string;
  severity: string;
  title: string;
  status: FeedbackStatus;
  expectedSaving: string | null;
  evidenceRef: string | null;
  resolvedBy: string | null;
  measuredEffect: string | null;
};

export type SummaryData = {
  generatedAt: string;
  budget: { modalDailyUsd: number };
  modal: { days: ModalDay[]; byKind: ModalKind[]; byBranchClass: BranchClass[] };
  tokens: { days: TokenDay[]; byTaskKind: TaskKind[] };
  yield: { costPerVerifiedResultUsd: number | null; tokensPerVerifiedResult: number | null };
  feedback: { open: number; byStatus: Record<string, number>; items: FeedbackItem[] };
};

// ---------------------------------------------------------------------------
// Time & number formatting

const TIME_ZONE = "America/Los_Angeles";
const CLOCK_FMT = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit" });
const DATE_FMT = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  weekday: "short",
  day: "numeric",
  month: "short",
});
const DAY_KEY_FMT = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const HOUR_MS = 3_600_000;

export const ptDayLabel = (ms: number) => DATE_FMT.format(ms).replace(",", "");
export const ptHourLabel = (ms: number) => CLOCK_FMT.format(ms) + " PT";
export const ptDayKey = (ms: number) => DAY_KEY_FMT.format(ms);

export function shortDay(day: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(day);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]}` : day;
}

export function whenPt(iso: string | null | undefined, nowMs?: number): string {
  if (!iso) return "unavailable";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return iso;
  if (nowMs !== undefined && ptDayKey(ms) === ptDayKey(nowMs)) return ptHourLabel(ms);
  return `${ptDayLabel(ms)} · ${ptHourLabel(ms)}`;
}

export function formatCurveValue(n: number | undefined | null, unit: string): string {
  if (n == null || !Number.isFinite(n)) return "—";
  if (unit === "$") return "$" + n.toFixed(n > 0 && n < 0.1 ? 4 : 2);
  return n.toLocaleString("en-US", { maximumFractionDigits: 1 }) + unit;
}

export function usd(n: number | null | undefined, digits = 2): string {
  if (n == null || !Number.isFinite(n)) return "unavailable";
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

export function usdSmall(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "unavailable";
  return n >= 0.1 ? usd(n) : `$${n.toLocaleString("en-US", { maximumSignificantDigits: 2 })}`;
}

export function pct(share: number | null | undefined, digits = 1): string {
  if (share == null || !Number.isFinite(share)) return "unavailable";
  return `${(share * 100).toFixed(digits)}%`;
}

export function formatTokens(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "unavailable";
  if (n >= 1e9) return `${(n / 1e9).toLocaleString("en-US", { maximumFractionDigits: 2 })}B`;
  if (n >= 1e6) return `${(n / 1e6).toLocaleString("en-US", { maximumFractionDigits: 1 })}M`;
  if (n >= 1e4) return `${(n / 1e3).toLocaleString("en-US", { maximumFractionDigits: 1 })}k`;
  return n.toLocaleString("en-US", { maximumFractionDigits: 0 });
}

export function computePeriods(data: CurvesData) {
  const now = Date.parse(data.generatedAt);
  const start = Math.floor(now / HOUR_MS) * HOUR_MS;
  const today = Date.parse(ptDayKey(now));
  const hours = Array.from({ length: 25 }, (_, i) => {
    const ms = start - (24 - i) * HOUR_MS;
    return { label: ptDayLabel(ms) + " " + ptHourLabel(ms), point: data.hours.find(p => Date.parse(p.start) === ms) };
  });
  const days = Array.from({ length: 14 }, (_, i) => {
    const noon = today + (12 - (13 - i) * 24) * HOUR_MS;
    return { label: ptDayLabel(noon), point: data.days.find(p => p.start === ptDayKey(noon)) };
  });
  return { hours, days, now, start };
}

// ---------------------------------------------------------------------------
// Compute, token, and feedback aggregations

export const dayCost = (d: ModalDay) => d.billedUsd ?? d.estUsd;

export type ModalHeadline = {
  days: ModalDay[];
  latest: ModalDay | null;
  latestCost: number;
  latestBilled: boolean;
  budget: number;
  daysOver: number;
  estTotal: number;
  billedTotal: number | null;
  billedDays: number;
  failedUsd: number;
  failedShare: number | null;
  failedJobs: number;
  jobs: number;
  interrupted: number;
  untracedBilledDays: number;
};

export function modalHeadline(data: SummaryData): ModalHeadline {
  const days = [...data.modal.days].sort((a, b) => a.day.localeCompare(b.day));
  const latest = days.at(-1) ?? null;
  const billed = days.filter(d => d.billedUsd !== null);
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  const estTotal = sum(days.map(d => d.estUsd));
  const failedUsd = sum(days.map(d => d.failedUsd));
  return {
    days,
    latest,
    latestCost: latest ? dayCost(latest) : 0,
    latestBilled: Boolean(latest && latest.billedUsd !== null),
    budget: data.budget.modalDailyUsd,
    daysOver: days.filter(d => dayCost(d) > data.budget.modalDailyUsd).length,
    estTotal,
    billedTotal: billed.length ? sum(billed.map(d => d.billedUsd as number)) : null,
    billedDays: billed.length,
    failedUsd,
    failedShare: estTotal > 0 ? failedUsd / estTotal : null,
    failedJobs: sum(days.map(d => d.failedJobs)),
    jobs: sum(days.map(d => d.jobs)),
    interrupted: sum(days.map(d => d.interruptedRuns)),
    untracedBilledDays: days.filter(d => d.jobs === 0 && (d.billedUsd ?? 0) > 0).length,
  };
}

export type ModelTotal = {
  provider: string;
  model: string;
  requests: number;
  uncached: number;
  cacheRead: number;
  output: number;
  total: number;
  cacheHitShare: number | null;
};

export function tokensByModel(data: SummaryData): ModelTotal[] {
  const map = new Map<string, ModelTotal>();
  for (const t of data.tokens.days) {
    const key = `${t.provider}\u0000${t.model}`;
    const row = map.get(key) ?? {
      provider: t.provider,
      model: t.model,
      requests: 0,
      uncached: 0,
      cacheRead: 0,
      output: 0,
      total: 0,
      cacheHitShare: null,
    };
    row.requests += t.requests;
    row.uncached += t.uncached;
    row.cacheRead += t.cacheRead;
    row.output += t.output;
    row.total = row.uncached + row.cacheRead + row.output;
    const inputTotal = row.uncached + row.cacheRead;
    row.cacheHitShare = inputTotal > 0 ? row.cacheRead / inputTotal : null;
    map.set(key, row);
  }
  return [...map.values()].sort((a, b) => b.total - a.total);
}

export type DailyTokenTotal = {
  day: string;
  requests: number;
  uncached: number;
  cacheRead: number;
  output: number;
  total: number;
};

export function tokensByDay(data: SummaryData): DailyTokenTotal[] {
  const map = new Map<string, DailyTokenTotal>();
  for (const t of data.tokens.days) {
    const row = map.get(t.day) ?? { day: t.day, requests: 0, uncached: 0, cacheRead: 0, output: 0, total: 0 };
    row.requests += t.requests;
    row.uncached += t.uncached;
    row.cacheRead += t.cacheRead;
    row.output += t.output;
    row.total = row.uncached + row.cacheRead + row.output;
    map.set(t.day, row);
  }
  return [...map.values()].sort((a, b) => a.day.localeCompare(b.day));
}

export function tokenTotals(data: SummaryData) {
  let requests = 0;
  let uncached = 0;
  let cacheRead = 0;
  let output = 0;
  for (const t of data.tokens.days) {
    requests += t.requests;
    uncached += t.uncached;
    cacheRead += t.cacheRead;
    output += t.output;
  }
  let tasks = 0;
  let resultsAdded = 0;
  let verifiedResults = 0;
  for (const k of data.tokens.byTaskKind) {
    tasks += k.tasks;
    resultsAdded += k.resultsAdded;
    verifiedResults += k.verifiedResults;
  }
  const total = uncached + cacheRead + output;
  const inputTotal = uncached + cacheRead;
  return {
    requests,
    uncached,
    cacheRead,
    output,
    total,
    cacheHitShare: inputTotal > 0 ? cacheRead / inputTotal : null,
    tasks,
    resultsAdded,
    verifiedResults,
    verifyShare: resultsAdded > 0 ? verifiedResults / resultsAdded : null,
  };
}

export const FEEDBACK_STATUS_ORDER: readonly FeedbackStatus[] = ["open", "triaged", "in_progress", "done", "rejected"];
export const FEEDBACK_STATUS_LABEL: Record<FeedbackStatus, string> = {
  open: "Open",
  triaged: "Triaged",
  in_progress: "In progress",
  done: "Done",
  rejected: "Rejected",
};
export const FEEDBACK_AREAS = ["modal", "tokens", "brief", "tooling", "data", "gate", "other"] as const;
export const FEEDBACK_SEVERITIES = ["high", "medium", "low"] as const;

export function sortFeedback(items: FeedbackItem[]): FeedbackItem[] {
  const rank = (s: FeedbackStatus) => {
    const idx = FEEDBACK_STATUS_ORDER.indexOf(s);
    return idx < 0 ? FEEDBACK_STATUS_ORDER.length : idx;
  };
  return [...items].sort((a, b) => rank(a.status) - rank(b.status) || b.createdAt.localeCompare(a.createdAt));
}

export function filterFeedback(
  items: FeedbackItem[],
  filters: { status: string; area: string; severity: string; q: string },
): FeedbackItem[] {
  const needle = filters.q.trim().toLowerCase();
  return sortFeedback(items).filter(item => {
    if (filters.status !== "all" && item.status !== filters.status) return false;
    if (filters.area !== "all" && item.area !== filters.area) return false;
    if (filters.severity !== "all" && item.severity !== filters.severity) return false;
    if (needle) {
      const hay = [
        item.title,
        item.area,
        item.severity,
        item.status,
        item.expectedSaving ?? "",
        item.measuredEffect ?? "",
        item.evidenceRef ?? "",
        item.resolvedBy ?? "",
        item.id,
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });
}

export function tallyBy(items: FeedbackItem[], key: "area" | "severity"): { label: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item[key], (counts.get(item[key]) ?? 0) + 1);
  return [...counts.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
}

// ---------------------------------------------------------------------------
// Schema, Data Quality, and Coverage metadata & deep-links

export const ENTITY_SCHEMA_DESC: Record<string, string> = {
  trial: "Clinical trials with phase, NCT id, design, cohorts, and reported outcomes.",
  paper: "Primary peer-reviewed publications and conference papers linked to results.",
  term: "Clinical, biological, statistical, and regulatory glossary terms.",
  institution: "Hospitals, cancer centres, universities, and research networks.",
  company: "Biotech, pharmaceutical, diagnostics, and device developers.",
  drug: "Approved and investigational cancer medicines, biologics, and cell therapies.",
  target: "Molecular targets, surface antigens, kinases, and genetic drivers.",
  person: "Investigators, clinicians, and researchers linked to landmark studies.",
  idea: "Research hypotheses, therapeutic concepts, and proposed fixes.",
  technology: "Diagnostic, therapeutic, imaging, and manufacturing platforms.",
  cancer: "Cancer types and molecular subtypes with standard of care and history.",
  journal: "Scientific and medical journals where oncology evidence is published.",
  protocol: "Step-by-step clinical care protocols with cited evidence and variants.",
  collection: "Public databases, registries, and open oncology data resources.",
  year: "Chronological landmark records mapping oncology progress by year.",
  pathway: "Biological signalling circuits linked to targets and drugs.",
  biomarker: "Predictive, prognostic, and diagnostic assays and clinical cut-offs.",
  pairing: "Drug combinations and treatment sequences with clinical rationale.",
  bottleneck: "Structural constraints slowing oncology progress and trial delivery.",
  roadmap: "Multi-year development trajectories for modality and technology families.",
  section: "Top-level thematic fronts organizing the oncology reference map.",
};

export const EVIDENCE_SCHEMA_DESC: Record<string, string> = {
  "paper-result": "Individual numeric or qualitative estimates extracted with verbatim source spans.",
  claim: "Structured clinical statements grounded in paper results, searches, and assumptions.",
  binding: "Links between a claim and its supporting or contradicting paper-result evidence lines.",
  defeater: "Explicit doubts, trial limits, or counter-evidence attached to claims (open or resolved).",
  cohort: "Enrolled study arms, subgroups, and eligibility envelopes referenced by results.",
  "model-input": "Quantitative inputs and composed estimates feeding clinical decision models.",
  consumer: "Downstream pages, tools, or aids consuming a compiled clinical slice.",
  "decision-model": "Structured clinical choice models comparing options against evidence and safety gates.",
  slice: "Named clinical domains grouping claims, cohorts, defeaters, and decision models.",
  "cohort-protocol": "Canonical trial protocol envelopes defining arm design and follow-up.",
};

export type ReferenceLink = {
  title: string;
  href: string;
  tag: string;
  description: string;
};

export const STATIC_SCHEMA_LINKS: readonly ReferenceLink[] = [
  {
    title: "Data dictionary (/schema/)",
    href: "https://onco.cc/schema/",
    tag: "onco.cc",
    description: "Every entity kind generated directly from Zod schemas with field types, defaults, and examples.",
  },
  {
    title: "Machine-readable JSON Schema",
    href: "https://onco.cc/api/v1/schema.json",
    tag: "JSON API",
    description: "Published JSON Schema covering all entity kinds and shared status enums.",
  },
  {
    title: "Open API overview (/api/)",
    href: "https://onco.cc/api/",
    tag: "onco.cc",
    description: "Static API endpoints for catalogue entities, graded claims, lineage, and Ask indexes.",
  },
];

export const STATIC_QUALITY_LINKS: readonly ReferenceLink[] = [
  {
    title: "Automated audit (/audit/)",
    href: "https://onco.cc/audit/",
    tag: "Build + weekly",
    description: "Contradictions, unsourced claims, duplicate hygiene, openFDA/ClinicalTrials.gov mismatches, and broken URLs.",
  },
  {
    title: "Re-check dates & freshness (/freshness/)",
    href: "https://onco.cc/freshness/",
    tag: "SLA gate",
    description: "Review-track freshness SLAs, overdue records, and content-based trial supersession chains.",
  },
  {
    title: "Feed status & incidents (/status/)",
    href: "https://onco.cc/status/",
    tag: "Schedules",
    description: "Scheduled GitHub workflow cadence, snapshot staleness, and the public incident log.",
  },
  {
    title: "Corrections log (/corrections/)",
    href: "https://onco.cc/corrections/",
    tag: "Audit trail",
    description: "Every confirmed factual correction, what changed, and how it was verified.",
  },
];

export const STATIC_COVERAGE_LINKS: readonly ReferenceLink[] = [
  {
    title: "Field completeness (/completeness/)",
    href: "https://onco.cc/completeness/",
    tag: "World denominators",
    description: "OnCo counts measured against FDA-approved drugs, NCI centres, OECI members, MEDLINE journals, and ClinicalTrials.gov.",
  },
  {
    title: "Gaps to fill (/gaps/)",
    href: "https://onco.cc/gaps/",
    tag: "Actionable backlog",
    description: "Thin cancer pages, unlinked targets, products without trials, weakly connected records, and sized first fixes.",
  },
  {
    title: "Open data sources (/data-sources/)",
    href: "https://onco.cc/data-sources/",
    tag: "Provenance",
    description: "Inventory of upstream public registries, licences, and refresh cadence behind the corpus.",
  },
];

export function sliceOpenRate(open: number | undefined, total: number): number | null {
  if (open == null || total <= 0) return null;
  return open / total;
}

export function corpusIntegritySummary(overview: OverviewData | undefined) {
  const stats = overview?.stats ?? null;
  const tip = overview?.tip ?? null;
  if (!stats || !tip) return null;
  const paperCount = stats.entityCounts.find(c => c.kind === "paper")?.count ?? 0;
  const fullTextPct = paperCount > 0 ? stats.fullTextPapers / paperCount : null;
  const conflictRate = stats.totalPaperResults > 0 ? stats.totalConflicts / stats.totalPaperResults : null;
  const openDefeaterRate =
    stats.totalOpenDefeaters != null && stats.totalDefeaters > 0
      ? stats.totalOpenDefeaters / stats.totalDefeaters
      : null;
  const slicesWithDecisions = stats.slices.filter(s => s.decisions > 0).length;
  const editionMatchesPublished = tip.published !== null && stats.editionSeq === tip.published;
  const avgEdges = stats.totalEntities > 0 ? stats.totalEdges / stats.totalEntities : 0;
  return {
    stats,
    tip,
    paperCount,
    fullTextPct,
    conflictRate,
    openDefeaterRate,
    slicesWithDecisions,
    editionMatchesPublished,
    avgEdges,
  };
}

/** `opsConvex:dashboard` on the mirror: database I/O against the spending limit, this billing period. */
export type ConvexSpend = {
  today: string; periodStart: string; periodEnd: string; limitUsd: number; includedGb: number; usdPerGb: number; limitGb: number;
  reading: { collectedAt: string; ioGb: number } | null; gbPerHour: number | null; sampledHours: number; safeGbPerHour: number | null;
  usedGb: number | null; usedUsd: number | null; projectedUsd: number | null; hoursLeft: number | null; overPace: boolean;
  days: { day: string; source: string; downloads: number; bytes: number }[];
  collectedAt: string | null; stale: boolean; readBytes: number;
  snapshot: {
    ci: boolean;
    window: { from: string; to: string; executions: number } | null;
    functions: { name: string; calls: number; cached: number; ioBytes: number; returnBytes: number }[];
    insights: { name: string; kind: string; count: number }[];
  } | null;
};
