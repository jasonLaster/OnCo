/**
 * The operations dashboard at /admin/ops/: what the agents building OnCo spend on Modal compute and on model tokens,
 * what that buys in verified results, and the queue of improvements they have filed against the process.
 *
 * The owner asked for it on 15 December 2026, after Modal billed $469.73 over four days against a $10 daily budget.
 * The numbers come from a public Convex query, `ops:dashboard`, read in the browser while the page is open,
 * because a page built from a snapshot shows whatever was true at the last build (the lesson of /admin/ on
 * 2 October 2026, see src/components/ProductQueue.tsx). When that source is not configured or cannot be reached,
 * the page reads `public/ops-dashboard.json`, the snapshot `ops.py snapshot` writes, and says so with its time.
 *
 * Everything here is aggregate by construction: days, kinds of job, classes of branch, models and task kinds. The
 * page is public like every page on a static export (docs/PRODUCT-APPROVAL.md), so nothing that names a machine, a
 * path, a person or an address belongs in the data, and src/lib/ops-dashboard.test.ts checks the snapshot for it.
 *
 * This module is pure (no React) so the tests can load, sort and total without a browser.
 */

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
export type ModalKind = { kind: string; jobs: number; estUsd: number; failedUsd: number; cpuUtilPct: number; memUtilPct: number };
export type BranchClass = { class: string; jobs: number; estUsd: number };
export type TokenDay = { day: string; provider: string; model: string; requests: number; uncached: number; cacheRead: number; output: number };
export type TaskKind = { kind: string; tasks: number; uncached: number; cacheRead: number; output: number; resultsAdded: number; verifiedResults: number };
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

type PoolYield = {
  pools: number;
  pricedPools: number;
  verifiedResults: number | null;
  uncachedPerVerified: number | null;
  modalUsdPerVerified: number | null;
};
export type EffortRow = PoolYield & {
  model: string;
  reasoningEffort: string;
  verifiedPools: number;
  verifiedPerPool: number | null;
  cachedPerVerified: number | null;
  outputPerVerified: number | null;
  passed: number;
  assessed: number;
  firstBatchPct: number | null;
};
export type SinkTrend = PoolYield & {
  wave: string;
  sinkPools: number;
  shares: { readFile: number; digest: number; poolKit: number; other: number } | null;
};
export type EvalRow = {
  suite: string;
  measure: string;
  floor: string | null;
  measured: string | null;
  status: "passing" | "baseline gap" | "ratcheted" | "unavailable";
};
export type Learning = {
  effortBreakdown: EffortRow[];
  sinkTrends: SinkTrend[];
  evalScoreboard: { gapCount: number | null; suites: EvalRow[] };
};

export type OpsDashboard = Partial<Learning> & {
  /** True only on the illustrative test fixture. */
  fixture?: boolean;
  generatedAt: string;
  budget: { modalDailyUsd: number };
  modal: { days: ModalDay[]; byKind: ModalKind[]; byBranchClass: BranchClass[] };
  tokens: { days: TokenDay[]; byTaskKind: TaskKind[] };
  yield: { costPerVerifiedResultUsd: number | null; tokensPerVerifiedResult: number | null };
  feedback: { open: number; byStatus: Record<FeedbackStatus, number>; items: FeedbackItem[] };
};

/** Where the numbers on screen came from. */
export type OpsSource = "loading" | "live" | "snapshot" | "failed";
export type Loaded = {
  data: OpsDashboard | null; source: OpsSource; reason?: string;
  supplement?: { generatedAt: string; sections: (keyof Learning)[] };
};

export const SNAPSHOT_URL = "/ops-dashboard.json";
export const QUERY_PATH = "ops:dashboard";
/** The chart shows this many days at most. */
export const CHART_DAYS = 14;
/** Long enough for a cold Convex query, short enough that a reader is not left looking at a blank page. */
const TIMEOUT_MS = 8000;

/** Enough of the shape to render without throwing; anything less is treated as a failed read. */
export function isDashboard(v: unknown): v is OpsDashboard {
  const d = v as OpsDashboard | null;
  return !!d && typeof d === "object" && typeof d.generatedAt === "string" && !!d.budget && typeof d.budget.modalDailyUsd === "number" &&
    !!d.modal && Array.isArray(d.modal.days) && Array.isArray(d.modal.byKind) && Array.isArray(d.modal.byBranchClass) &&
    !!d.tokens && Array.isArray(d.tokens.days) && Array.isArray(d.tokens.byTaskKind) && !!d.yield &&
    !!d.feedback && Array.isArray(d.feedback.items) && !!d.feedback.byStatus &&
    (d.effortBreakdown == null || Array.isArray(d.effortBreakdown)) &&
    (d.sinkTrends == null || Array.isArray(d.sinkTrends)) &&
    (d.evalScoreboard == null || Array.isArray(d.evalScoreboard.suites));
}

type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

function withTimeout(f: Fetch, url: string, init: RequestInit = {}): Promise<Response> {
  const ctl = typeof AbortController === "undefined" ? null : new AbortController();
  const timer = ctl ? setTimeout(() => ctl.abort(), TIMEOUT_MS) : null;
  return f(url, { ...init, signal: ctl?.signal }).finally(() => { if (timer) clearTimeout(timer); });
}

/**
 * Reads the live query through Convex's public HTTP API: POST `<deployment>/api/query` with
 * `{ path, args, format: "json" }`. Success is `{ status: "success", value }`; a function error comes back as
 * `{ status: "error", errorMessage }`, with HTTP 560 rather than 200 (convex/browser http_client.js).
 */
export async function readLive(convexUrl: string, f: Fetch = fetch): Promise<OpsDashboard> {
  const url = `${convexUrl.replace(/\/+$/, "")}/api/query`;
  const res = await withTimeout(f, url, {
    method: "POST",
    cache: "no-store",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ path: QUERY_PATH, args: { days: CHART_DAYS }, format: "json" }),
  });
  const body = (await res.json().catch(() => null)) as { status?: string; value?: unknown; errorMessage?: string } | null;
  if (!body || body.status !== "success") throw new Error(body?.errorMessage ?? `HTTP ${res.status}`);
  if (!isDashboard(body.value)) throw new Error("unexpected shape");
  return body.value;
}

export async function readSnapshot(f: Fetch = fetch): Promise<OpsDashboard> {
  const res = await withTimeout(f, SNAPSHOT_URL, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const v = (await res.json()) as unknown;
  if (!isDashboard(v)) throw new Error("unexpected shape");
  return v;
}

/** Live first when a source is configured, then the snapshot, then a plain failure the page can say out loud. */
export async function loadOps(convexUrl: string | undefined, f: Fetch = fetch): Promise<Loaded> {
  let reason = "the live source is not connected yet";
  if (convexUrl) {
    try {
      const data = await readLive(convexUrl, f);
      const loaded: Loaded = { data, source: "live" };
      const keys: (keyof Learning)[] = ["effortBreakdown", "sinkTrends", "evalScoreboard"];
      if (keys.some(k => data[k] == null)) {
        // Never replace live feedback, spend or an explicitly empty live section.
        const snapshot = await readSnapshot(f).catch(() => null);
        if (snapshot && !snapshot.fixture) {
          const sections = keys.filter(k => data[k] == null && snapshot[k] != null);
          for (const k of sections) Object.assign(data, { [k]: snapshot[k] });
          if (sections.length) loaded.supplement = { generatedAt: snapshot.generatedAt, sections };
        }
      }
      return loaded;
    } catch {
      reason = "the live source could not be reached";
    }
  }
  try {
    return { data: await readSnapshot(f), source: "snapshot", reason };
  } catch {
    return { data: null, source: "failed", reason };
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Totals the page leads with.

export const byDay = (a: { day: string }, b: { day: string }) => a.day.localeCompare(b.day);

/** The last `CHART_DAYS` days, oldest first. */
export function chartDays(d: OpsDashboard): ModalDay[] {
  return [...d.modal.days].sort(byDay).slice(-CHART_DAYS);
}

/**
 * What a day cost: the bill where Modal has issued one, the estimate from traced jobs otherwise. The bill is the
 * truth; the estimate is what the agents' own traces can see, and the gap between the two is worth showing.
 */
export const dayCost = (d: ModalDay) => d.billedUsd ?? d.estUsd;

export type Headline = {
  latest: ModalDay | null;
  latestCost: number;
  latestBilled: boolean;
  budget: number;
  daysOver: number;
  days: number;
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

export function headline(d: OpsDashboard): Headline {
  const days = chartDays(d);
  const latest = days.at(-1) ?? null;
  const billed = days.filter((x) => x.billedUsd !== null);
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  const estTotal = sum(days.map((x) => x.estUsd));
  const failedUsd = sum(days.map((x) => x.failedUsd));
  return {
    latest,
    latestCost: latest ? dayCost(latest) : 0,
    latestBilled: !!latest && latest.billedUsd !== null,
    budget: d.budget.modalDailyUsd,
    daysOver: days.filter((x) => dayCost(x) > d.budget.modalDailyUsd).length,
    days: days.length,
    estTotal,
    billedTotal: billed.length ? sum(billed.map((x) => x.billedUsd as number)) : null,
    billedDays: billed.length,
    failedUsd,
    failedShare: estTotal > 0 ? failedUsd / estTotal : null,
    failedJobs: sum(days.map((x) => x.failedJobs)),
    jobs: sum(days.map((x) => x.jobs)),
    interrupted: sum(days.map((x) => x.interruptedRuns)),
    untracedBilledDays: days.filter((x) => x.jobs === 0 && (x.billedUsd ?? 0) > 0).length,
  };
}

export type ModelTotal = { provider: string; model: string; requests: number; uncached: number; cacheRead: number; output: number };

/** Token use per provider and model across the window, heaviest first. */
export function tokensByModel(d: OpsDashboard): ModelTotal[] {
  const m = new Map<string, ModelTotal>();
  for (const t of d.tokens.days) {
    const k = `${t.provider}\u0000${t.model}`;
    const a = m.get(k) ?? { provider: t.provider, model: t.model, requests: 0, uncached: 0, cacheRead: 0, output: 0 };
    a.requests += t.requests; a.uncached += t.uncached; a.cacheRead += t.cacheRead; a.output += t.output;
    m.set(k, a);
  }
  return [...m.values()].sort((a, b) => b.uncached + b.cacheRead + b.output - (a.uncached + a.cacheRead + a.output));
}

export const STATUS_ORDER: FeedbackStatus[] = ["open", "triaged", "in_progress", "done", "rejected"];
export const STATUS_LABEL: Record<FeedbackStatus, string> = { open: "Open", triaged: "Triaged", in_progress: "In progress", done: "Done", rejected: "Rejected" };

/** Open work first, then by how far along it is; newest first within each status. */
export function sortFeedback(items: FeedbackItem[]): FeedbackItem[] {
  const rank = (s: FeedbackStatus) => { const i = STATUS_ORDER.indexOf(s); return i < 0 ? STATUS_ORDER.length : i; };
  return [...items].sort((a, b) => rank(a.status) - rank(b.status) || b.createdAt.localeCompare(a.createdAt));
}

// ---------------------------------------------------------------------------------------------------------------
// Formatting. en-GB throughout, like the rest of the site.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-11" as "11 Dec", without going through a time zone that could move it a day. */
export function shortDay(day: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(day);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]}` : day;
}

/** An ISO time as "16 Dec 2026, 03:47 UTC". */
export function whenUtc(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}, ${m[4]}:${m[5]} UTC` : iso;
}

export function usd(n: number | null, digits = 2): string {
  if (n === null || !Number.isFinite(n)) return "not known";
  return `$${n.toLocaleString("en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

/** Below a cent, enough digits to be non-zero. */
export function usdSmall(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return "not known";
  return n >= 0.1 ? usd(n) : `$${n.toLocaleString("en-GB", { maximumSignificantDigits: 2 })}`;
}

export function pct(share: number | null, digits = 0): string {
  return share === null || !Number.isFinite(share) ? "not known" : `${(share * 100).toFixed(digits)}%`;
}

/** Token counts at the scale they are read: 945, 27.3 thousand, 1,277 million. */
export function tokens(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return "not known";
  if (n >= 1e9) return `${(n / 1e9).toLocaleString("en-GB", { maximumFractionDigits: 2 })} billion`;
  if (n >= 1e6) return `${(n / 1e6).toLocaleString("en-GB", { maximumFractionDigits: 1 })} million`;
  if (n >= 1e4) return `${(n / 1e3).toLocaleString("en-GB", { maximumFractionDigits: 1 })} thousand`;
  return n.toLocaleString("en-GB", { maximumFractionDigits: 0 });
}

export const count = (n: number) => n.toLocaleString("en-GB");
