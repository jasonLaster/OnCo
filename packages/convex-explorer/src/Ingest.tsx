import { useEffect, useState, type ReactNode } from "react";
import { makeFunctionReference } from "convex/server";
import { useQuery } from "convex/react";
import {
  FileDown,
  FileText,
  Hourglass,
  Inbox,
  ListChecks,
  MessageSquareWarning,
  ShieldCheck,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { count } from "./format";
import { buildUrl, setParams } from "./router";
import { Heading, SearchBox, Skeleton } from "./ui";

// The ingestion queue: every public article the corpus knows about, and how far each has got.
// These two queries are the only functions this view reads. Both are bounded on the server.
export type QueueStatus = "pending" | "queued" | "in_progress" | "extracted" | "verified" | "skipped";
export type QueueBucket = "research-library" | "corpus-backlog" | "trial-report" | "trial-result" | "extracted";
export type QueueItem = {
  key: string;
  pmid?: string;
  pmcid?: string;
  doi?: string;
  title: string;
  journal?: string;
  year?: number;
  sourceBucket: QueueBucket;
  priority: number;
  status: QueueStatus;
  hasFullText: boolean;
  hasPdf: boolean;
  articleCached: boolean;
  wave?: string;
  pool?: string;
  provider?: string;
  model?: string;
  resultsCount: number;
  claimsCount: number;
  cancerHint?: string;
  updatedAt: number;
};
export type IngestSummary = {
  queue: {
    total: number;
    byStatus: Record<string, number>;
    byBucket: Record<string, number>;
    fullTextReady: number;
    pdfStored: number;
    pendingFullText: number;
    updatedAt: number;
    commit?: string;
  };
  feedback: { open: number; byStatus: Record<string, number> };
  ledger: {
    events: number;
    kinds: Record<string, number>;
    lastAt: string | null;
    waves: { wave: string; pools: number; lastAt: string | null }[];
  };
};
export type ListArgs = {
  q?: string;
  status?: QueueStatus;
  sourceBucket?: QueueBucket;
  onlyFullText?: boolean;
  limit?: number;
  cursor?: string | null;
};
export type ListResult = { items: QueueItem[]; hasMore: boolean; nextCursor: string | null };

const ingest = {
  summary: makeFunctionReference<"query", Record<string, never>, IngestSummary | null>("ingestQueue:summary"),
  list: makeFunctionReference<"query", ListArgs, ListResult>("ingestQueue:list"),
};

const STATUS_FILTERS = [
  ["all", "All"],
  ["pending", "Pending"],
  ["ready", "Full-text ready"],
  ["in_progress", "In progress"],
  ["extracted", "Extracted"],
  ["verified", "Verified"],
] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number][0];
const BUCKET_FILTERS = [
  ["all", "All"],
  ["research-library", "Research library"],
  ["corpus-backlog", "Corpus backlog"],
  ["trial-report", "Trial reports"],
  ["trial-result", "Trial results"],
] as const;
type BucketFilter = (typeof BUCKET_FILTERS)[number][0];

const STATUS_LABEL: Record<QueueStatus, string> = {
  pending: "Pending",
  queued: "Queued",
  in_progress: "In progress",
  extracted: "Extracted",
  verified: "Verified",
  skipped: "Skipped",
};
const BUCKET_LABEL: Record<QueueBucket, string> = {
  "research-library": "Research library",
  "corpus-backlog": "Corpus backlog",
  "trial-report": "Trial report",
  "trial-result": "Trial result",
  extracted: "Extracted",
};

/** The query a set of filters stands for. "Full-text ready" is a pending paper whose full text is stored. */
export function listArgs(f: { q: string; status: StatusFilter; bucket: BucketFilter; fullText: boolean }): ListArgs {
  const q = f.q.trim();
  return {
    limit: 50,
    ...(q && { q }),
    ...(f.status === "ready"
      ? { status: "pending" as const }
      : f.status !== "all" && { status: f.status as QueueStatus }),
    ...(f.bucket !== "all" && { sourceBucket: f.bucket }),
    ...((f.fullText || f.status === "ready") && { onlyFullText: true }),
  };
}

// ----------------------------------------------------------------------------------------------------------------

function Kpi({
  icon: Icon,
  value,
  title,
  note,
  tone,
}: {
  icon: LucideIcon;
  value: number;
  title: string;
  note?: string;
  tone?: "accent" | "blue" | "amber";
}) {
  return (
    <div className={"ing-kpi" + (tone ? " " + tone : "")}>
      <Icon size={18} aria-hidden="true" />
      <strong>{count(value)}</strong>
      <span>{title}</span>
      {note && <small>{note}</small>}
    </div>
  );
}

export function Funnel({ data }: { data: IngestSummary }) {
  const { queue: q, feedback, ledger } = data;
  const by = (status: string) => q.byStatus[status] ?? 0;
  const wave = ledger.waves[0];
  return (
    <section aria-label="Ingest funnel">
      <div className="panel ing-kpis">
        <Kpi icon={Inbox} value={by("pending")} title="Pending" note={`of ${count(q.total)} papers`} />
        <Kpi
          icon={FileText}
          value={q.pendingFullText}
          title="Full-text ready"
          note={`${count(q.fullTextReady)} cached in all`}
          tone="accent"
        />
        <Kpi
          icon={Hourglass}
          value={by("in_progress")}
          title="In progress"
          note={by("queued") ? `${count(by("queued"))} queued` : undefined}
          tone="blue"
        />
        <Kpi icon={ListChecks} value={by("extracted")} title="Extracted" />
        <Kpi icon={ShieldCheck} value={by("verified")} title="Verified" tone="accent" />
        <Kpi icon={FileDown} value={q.pdfStored} title="Raw PDFs stored" tone="blue" />
        <Kpi
          icon={MessageSquareWarning}
          value={feedback.open}
          title="Open worker feedback"
          tone={feedback.open ? "amber" : undefined}
        />
      </div>
      <p className="ing-flow meta">
        <Workflow size={14} aria-hidden="true" />
        {wave ? (
          <>
            Latest wave <b>{wave.wave}</b> · {count(wave.pools)} {wave.pools === 1 ? "pool" : "pools"}
            {wave.lastAt && <> · {wave.lastAt.slice(0, 16).replace("T", " ")} UTC</>}
          </>
        ) : (
          "No ingestion wave in the recent ledger"
        )}
        <span>
          Queue synced {new Date(q.updatedAt).toISOString().slice(0, 16).replace("T", " ")} UTC
          {q.commit && <> · {q.commit.slice(0, 7)}</>}
        </span>
      </p>
    </section>
  );
}

function Pills<T extends string>({
  name,
  options,
  value,
  onChange,
}: {
  name: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="ing-pills" role="group" aria-label={name}>
      {options.map(([id, text]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>
          {text}
        </button>
      ))}
    </div>
  );
}

function priorityTier(priority: number) {
  return priority >= 75 ? "hi" : priority >= 40 ? "mid" : "lo";
}

function Links({ item }: { item: QueueItem }) {
  const pmid = item.pmid && /^\d{1,10}$/.test(item.pmid) ? item.pmid : undefined;
  const pmcid = item.pmcid && /^PMC\d{1,10}$/.test(item.pmcid) ? item.pmcid : undefined;
  const doi = item.doi && /^10\.\d{4,9}\/\S+$/.test(item.doi) ? item.doi : undefined;
  const open = { target: "_blank", rel: "noopener noreferrer" };
  return (
    <span className="ing-links">
      {pmid && (
        <a href={`https://pubmed.ncbi.nlm.nih.gov/${pmid}/`} {...open}>
          PMID ↗
        </a>
      )}
      {pmcid && (
        <a href={`https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`} {...open}>
          PMC ↗
        </a>
      )}
      {doi && (
        <a href={"https://doi.org/" + encodeURI(doi)} {...open}>
          DOI ↗
        </a>
      )}
    </span>
  );
}

function Ready({ on, icon: Icon, name }: { on: boolean; icon: LucideIcon; name: string }) {
  return (
    <span className={"ing-ready" + (on ? " on" : "")} title={`${name}: ${on ? "stored" : "not stored"}`}>
      <Icon size={16} aria-hidden="true" />
      <span className="sr-only">{`${name}: ${on ? "stored" : "not stored"}`}</span>
    </span>
  );
}

export function QueueRowView({ item }: { item: QueueItem }) {
  const done = item.status === "extracted" || item.status === "verified";
  const provenance = [item.wave, item.pool && "pool " + item.pool, [item.provider, item.model].filter(Boolean).join(" · ")].filter(
    Boolean,
  );
  return (
    <tr>
      <td>
        <span className={"ing-prio " + priorityTier(item.priority)} title="Higher is ingested sooner">
          {item.priority}
        </span>
      </td>
      <td className="ing-paper">
        <strong>{item.title}</strong>
        <span className="meta">
          {[item.journal, item.year, item.cancerHint].filter(Boolean).join(" · ") || "Journal and year not resolved yet"}
        </span>
        <Links item={item} />
      </td>
      <td>
        <span className={"ing-pill bucket " + item.sourceBucket}>{BUCKET_LABEL[item.sourceBucket]}</span>
      </td>
      <td>
        <span className="ing-readiness">
          <Ready on={item.hasFullText} icon={FileText} name="Full text" />
          <Ready on={item.hasPdf} icon={FileDown} name="Raw PDF" />
        </span>
      </td>
      <td>
        <span className={"ing-pill status " + item.status}>{STATUS_LABEL[item.status]}</span>
      </td>
      <td className="meta">
        {provenance.length ? provenance.map(text => <span key={text}>{text}</span>) : <span>—</span>}
      </td>
      <td className="ing-results">
        <span>
          {count(item.resultsCount)} results · {count(item.claimsCount)} claims
        </span>
        {done && item.pmid && <a href={buildUrl("claims", "", { q: item.pmid })}>Inspect results</a>}
      </td>
    </tr>
  );
}

const COLUMNS = ["Priority", "Paper", "Source", "Ready", "Status", "Provenance", "Results"];

function Page({
  args,
  last,
  first,
  onMore,
}: {
  args: ListArgs;
  last: boolean;
  first: boolean;
  onMore: (cursor: string) => void;
}) {
  const page = useQuery(ingest.list, args);
  return (
    <tbody>
      {page === undefined && (
        <tr>
          <td colSpan={COLUMNS.length} className="ing-note" role="status">
            Loading…
          </td>
        </tr>
      )}
      {page?.items.map(item => <QueueRowView key={item.key} item={item} />)}
      {page && first && !page.items.length && (
        <tr>
          <td colSpan={COLUMNS.length} className="ing-note">
            {page.hasMore ? "Nothing in this stretch of the queue. " : "No papers match these filters."}
          </td>
        </tr>
      )}
      {page && last && page.hasMore && page.nextCursor && (
        <tr>
          <td colSpan={COLUMNS.length} className="ing-more">
            <button type="button" onClick={() => onMore(page.nextCursor!)}>
              Load more
            </button>
          </td>
        </tr>
      )}
    </tbody>
  );
}

// One subscription per page keeps every page reactive and each read bounded; a filter change starts over.
function Pages({ args }: { args: ListArgs }) {
  const [cursors, setCursors] = useState<(string | null)[]>([null]);
  return (
    <div className="ing-table panel">
      <table>
        <thead>
          <tr>
            {COLUMNS.map(name => (
              <th key={name} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        {cursors.map((cursor, i) => (
          <Page
            key={cursor ?? "first"}
            args={{ ...args, cursor }}
            first={i === 0}
            last={i === cursors.length - 1}
            onMore={next => setCursors(all => [...all, next])}
          />
        ))}
      </table>
    </div>
  );
}

function useDebounced<T>(value: T, ms: number) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

export function Setup({ children }: { children?: ReactNode }) {
  return (
    <div className="panel setup">
      <Inbox size={32} />
      <h1>The ingestion queue is empty</h1>
      <p>To fill it, run this from the repository root with your mirror configured.</p>
      <pre>bun run packages/convex-mirror/src/ingest-queue-sync.ts</pre>
      <p className="meta">This page updates automatically when the upload finishes.</p>
      {children}
    </div>
  );
}

export function PipelineOverview({
  data,
  activeBucket,
  onSelectBucket,
}: {
  data: IngestSummary;
  activeBucket: BucketFilter;
  onSelectBucket: (bucket: BucketFilter) => void;
}) {
  const { queue: q, ledger } = data;
  const buckets = Object.entries(q.byBucket)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);
  const maxBucket = Math.max(1, ...buckets.map(([, n]) => n));
  const ledgerKinds = Object.entries(ledger.kinds).sort((a, b) => b[1] - a[1]);
  return (
    <div className="ing-overview">
      <div className="panel ing-panel">
        <div className="ing-panel-head">
          <h2>Queue by source bucket</h2>
          <span className="meta">{count(q.total)} total papers</span>
        </div>
        <div className="ing-buckets">
          {buckets.map(([name, n]) => {
            const filterable = BUCKET_FILTERS.some(([id]) => id === name);
            const active = activeBucket === name;
            return (
              <div key={name} className="ing-bucket-row">
                {filterable ? (
                  <button
                    type="button"
                    className="text"
                    aria-pressed={active}
                    onClick={() => onSelectBucket(active ? "all" : (name as BucketFilter))}
                  >
                    {BUCKET_LABEL[name as QueueBucket] ?? name}
                  </button>
                ) : (
                  <span className="meta">{BUCKET_LABEL[name as QueueBucket] ?? name}</span>
                )}
                <span className="ing-bar-rail" aria-hidden="true">
                  <i style={{ width: `${Math.max(3, (100 * n) / maxBucket)}%` }} />
                </span>
                <strong>{count(n)}</strong>
              </div>
            );
          })}
        </div>
      </div>

      <div className="panel ing-panel">
        <div className="ing-panel-head">
          <h2>Recent ingestion waves</h2>
          <span className="meta">{count(ledger.events)} recent ledger events</span>
        </div>
        {ledger.waves.length > 0 ? (
          <ul className="ing-waves">
            {ledger.waves.map(w => (
              <li key={w.wave}>
                <strong>{w.wave}</strong>
                <span>
                  {count(w.pools)} {w.pools === 1 ? "pool" : "pools"}
                </span>
                <span className="meta">{w.lastAt ? w.lastAt.slice(0, 16).replace("T", " ") + " UTC" : "—"}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="meta">No recent waves in the ledger.</p>
        )}
        {ledgerKinds.length > 0 && (
          <div className="ing-event-mix">
            {ledgerKinds.map(([kind, n]) => (
              <span key={kind} className="ing-pill">
                {kind}: {count(n)}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function Ingest({ params, embedded = false }: { params?: URLSearchParams; embedded?: boolean } = {}) {
  const data = useQuery(ingest.summary, {});
  const urlQ = params?.get("q") ?? "";
  const rawStatus = params?.get("status") ?? "all";
  const status: StatusFilter = STATUS_FILTERS.some(([v]) => v === rawStatus) ? (rawStatus as StatusFilter) : "all";
  const rawBucket = params?.get("bucket") ?? "all";
  const bucket: BucketFilter = BUCKET_FILTERS.some(([v]) => v === rawBucket) ? (rawBucket as BucketFilter) : "all";
  const fullText = params?.get("fulltext") === "1" || params?.get("fulltext") === "true";
  const [q, setQ] = useState(urlQ);
  useEffect(() => {
    setQ(urlQ);
  }, [urlQ]);
  const term = useDebounced(q, 250);
  useEffect(() => {
    if (params && term !== urlQ) setParams({ q: term || undefined });
  }, [term, urlQ, params]);
  const args = listArgs({ q: term, status, bucket, fullText });
  return (
    <div className="ingest">
      <style>{INGEST_CSS}</style>
      {!embedded && (
        <Heading aside={<a href="/ops">Admin &amp; Ops →</a>}>Ingest flow</Heading>
      )}
      {data === undefined ? (
        <Skeleton />
      ) : data === null ? (
        <Setup />
      ) : (
        <>
          <Funnel data={data} />
          {embedded ? (
            <details className="ops-disclosure" style={{ marginBottom: 18 }}>
              <summary>
                <span>Source buckets &amp; recent ingestion waves</span>
                <span className="ops-disclosure-hint">
                  {count(Object.keys(data.queue.byBucket).length)} buckets · {count(data.ledger.waves.length)} recent waves
                </span>
              </summary>
              <div className="ops-disclosure-body">
                <PipelineOverview
                  data={data}
                  activeBucket={bucket}
                  onSelectBucket={next => setParams({ bucket: next === "all" ? undefined : next })}
                />
              </div>
            </details>
          ) : (
            <PipelineOverview
              data={data}
              activeBucket={bucket}
              onSelectBucket={next => setParams({ bucket: next === "all" ? undefined : next })}
            />
          )}
          <div className="ing-filters">
            <SearchBox value={q} onChange={setQ} placeholder="PMID, DOI, title, journal, pool, wave…" />
            <div className="ing-rows">
              <Pills
                name="Status"
                options={STATUS_FILTERS}
                value={status}
                onChange={next => setParams({ status: next === "all" ? undefined : next })}
              />
              <Pills
                name="Source"
                options={BUCKET_FILTERS}
                value={bucket}
                onChange={next => setParams({ bucket: next === "all" ? undefined : next })}
              />
              <label className="ing-toggle">
                <input
                  type="checkbox"
                  checked={fullText || status === "ready"}
                  disabled={status === "ready"}
                  onChange={e => setParams({ fulltext: e.target.checked ? "1" : undefined })}
                />
                Full-text only
              </label>
            </div>
          </div>
          <Pages key={JSON.stringify(args)} args={args} />
        </>
      )}
    </div>
  );
}

export const INGEST_CSS = `
.ingest .ing-kpis{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));padding:19px 0;margin-bottom:10px}
.ingest .ing-kpi{display:grid;justify-items:start;align-content:start;gap:2px;padding:0 clamp(12px,1.5vw,23px);color:var(--muted);font-size:13px;line-height:1.45}
.ingest .ing-kpi+.ing-kpi{border-left:1px solid var(--border)}
.ingest .ing-kpi svg{color:var(--muted)}
.ingest .ing-kpi.accent svg{color:var(--accent)}
.ingest .ing-kpi.blue svg{color:var(--blue)}
.ingest .ing-kpi.amber svg,.ingest .ing-kpi.amber strong{color:var(--amber)}
.ingest .ing-kpi strong{font-size:clamp(21px,2vw,29px);margin-top:6px;letter-spacing:-.04em;color:var(--ink)}
.ingest .ing-kpi small{font-size:11px;color:var(--muted)}
.ingest .ing-flow{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;margin:0 0 22px}
.ingest .ing-flow span{margin-left:auto}
.ingest .ing-filters{display:grid;gap:12px;margin-bottom:16px}
.ingest .ing-rows{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px}
.ingest .ing-pills{display:inline-flex;flex-wrap:wrap;gap:6px}
.ingest .ing-pills button{border-radius:20px;padding:5px 12px;font-size:12.5px;color:var(--muted)}
.ingest .ing-pills button[aria-pressed="true"]{background:var(--wash);border-color:var(--accent);color:var(--accent)}
.ingest .ing-toggle{font-size:13px;color:var(--muted);cursor:pointer}
.ingest .ing-table{overflow-x:auto}
.ingest table{width:100%;min-width:940px;border-collapse:collapse;font-size:13px}
.ingest th{position:sticky;top:0;text-align:left;font-size:11px;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);font-weight:600;padding:11px 14px;border-bottom:1px solid var(--border);background:var(--paper)}
.ingest td{padding:12px 14px;vertical-align:top;border-bottom:1px solid var(--border)}
.ingest tbody:last-of-type tr:last-child td{border-bottom:0}
.ingest tr:hover td{background:var(--bg)}
.ingest .ing-paper{max-width:480px}
.ingest .ing-paper strong{display:block;font-weight:600;line-height:1.4;margin-bottom:3px}
.ingest .ing-paper .meta{display:block}
.ingest .ing-links{display:inline-flex;gap:12px;margin-top:5px;font-size:12px}
.ingest td.meta span,.ingest .ing-results span{display:block}
.ingest .ing-results a{font-size:12px}
.ingest .ing-prio{display:inline-block;min-width:38px;text-align:center;padding:2px 8px;border-radius:5px;font-weight:700;font-size:12px;background:var(--rail);color:var(--muted)}
.ingest .ing-prio.hi{background:var(--wash);color:var(--accent)}
.ingest .ing-prio.mid{background:var(--tint);color:var(--blue)}
.ingest .ing-pill{display:inline-block;padding:3px 9px;border-radius:20px;font-size:12px;font-weight:600;white-space:nowrap;background:var(--rail);color:var(--muted)}
.ingest .ing-pill.research-library,.ingest .ing-pill.verified{background:var(--wash);color:var(--accent)}
.ingest .ing-pill.trial-report,.ingest .ing-pill.trial-result,.ingest .ing-pill.in_progress,.ingest .ing-pill.queued,.ingest .ing-pill.extracted{background:var(--tint);color:var(--blue)}
.ingest .ing-pill.skipped{background:var(--warning);color:var(--amber)}
.ingest .ing-readiness{display:inline-flex;gap:10px}
.ingest .ing-ready{color:var(--muted);opacity:.55;display:inline-flex}
.ingest .ing-ready.on{color:var(--accent);opacity:1}
.ingest .sr-only,.ingest .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.ingest .ing-note{text-align:center;color:var(--muted);padding:26px}
.ingest .ing-more{text-align:center;padding:14px}
.ingest .ing-overview{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:18px}
.ingest .ing-panel{padding:16px 18px;display:grid;gap:12px;align-content:start}
.ingest .ing-panel-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px}
.ingest .ing-panel-head h2{font-size:15px}
.ingest .ing-buckets{display:grid;gap:8px}
.ingest .ing-bucket-row{display:grid;grid-template-columns:130px 1fr auto;align-items:center;gap:10px;font-size:13px}
.ingest .ing-bucket-row button{justify-content:flex-start}
.ingest .ing-bar-rail{display:block;height:8px;border-radius:999px;background:var(--tint);overflow:hidden}
.ingest .ing-bar-rail i{display:block;height:100%;border-radius:999px;background:var(--accent)}
.ingest .ing-waves{list-style:none;margin:0;padding:0;display:grid;gap:7px;font-size:13px}
.ingest .ing-waves li{display:grid;grid-template-columns:1fr auto auto;align-items:center;gap:10px;padding:6px 10px;border-radius:7px;background:var(--bg)}
.ingest .ing-event-mix{display:flex;flex-wrap:wrap;gap:6px}
@media (max-width:1120px){.ingest .ing-kpis{grid-template-columns:repeat(4,minmax(0,1fr));row-gap:22px}.ingest .ing-kpi:nth-child(5){border-left:0}.ingest .ing-overview{grid-template-columns:1fr}}
@media (max-width:580px){.ingest .ing-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.ingest .ing-kpi:nth-child(odd){border-left:0}.ingest .ing-flow span{margin-left:0}}
`;
