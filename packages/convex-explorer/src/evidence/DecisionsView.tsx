import { useEffect, useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { ArrowLeft, ArrowRight, Search, X } from "lucide-react";
import { api, type ClaimRow, type DecisionReportRow, type Row, type Slice, type Stats } from "../api";
import { humanize } from "../claimView";
import { count, text } from "../format";
import { extractDecisionCitations } from "../sliceGraph";
import { DecisionCard, parseDecisionModel } from "./Cards";
import { DecisionReport } from "./DecisionReport";
import { buildClientDecisionReport } from "./decisionReportModel";
import { scoreFuzzyMatch } from "./landingSearch";
import { claimHref, decisionHref, graphHref } from "./links";
import { useSsrFallback } from "./ssr";
import { AppPanes } from "./AppPanes";

export interface DecisionsViewProps {
  stats: Stats;
  sliceId: string;
  decisionId: string;
  traceClaimId: string;
  compareParam?: string;
  initialQ?: string;
  onQueryChange?: (q: string) => void;
  onCompareChange?: (compare: string | undefined) => void;
}

const PRIMARY_DECISION_BY_SLICE: Record<string, string> = {
  "tnbc-residual": "tnbc-residual-adjuvant-decision",
  "myeloma-treatment": "myeloma-treatment-decision",
  "her2-residual": "her2-residual-adjuvant-decision",
  "prostate-localised": "prostate-localised-decision",
  "nsclc-early-local": "nsclc-early-local-decision",
};

function matchesDecision(row: Row, sliceId: string, target: string): boolean {
  if (!target) return false;
  return (
    row.key === target ||
    row.key === `${sliceId}/${target}` ||
    row.key.endsWith(`/${target}`) ||
    text(row.body?.id) === target
  );
}

type DecisionShow = "all" | "several" | "single";
type DecisionOrder = "decisions" | "claims" | "open" | "title";

const DECISION_ORDERS: { id: DecisionOrder; label: string }[] = [
  { id: "decisions", label: "Most decisions" },
  { id: "claims", label: "Most claims" },
  { id: "open", label: "Most open objections" },
  { id: "title", label: "Title A–Z" },
];

export function sortDecisionSlices(slices: Slice[], order: DecisionOrder): Slice[] {
  if (order === "decisions") return slices;
  const sorted = [...slices];
  if (order === "claims") sorted.sort((a, b) => b.claims - a.claims || a.id.localeCompare(b.id));
  else if (order === "open")
    sorted.sort((a, b) => (b.openDefeaters ?? 0) - (a.openDefeaters ?? 0) || a.id.localeCompare(b.id));
  else sorted.sort((a, b) => a.title.localeCompare(b.title));
  return sorted;
}

export function DecisionsContent({
  slices,
  activeSlice,
  decisionRows,
  sliceClaims,
  serverReport,
  loading,
  decisionId,
  traceClaimId,
  compareParam = "",
  initialQ = "",
  onQueryChange,
  onCompareChange,
  hasDetail = false,
}: {
  slices: Slice[];
  activeSlice: Slice | undefined;
  decisionRows: Row[] | undefined;
  sliceClaims?: ClaimRow[];
  serverReport?: DecisionReportRow | null;
  loading: boolean;
  decisionId: string;
  traceClaimId: string;
  compareParam?: string;
  initialQ?: string;
  onQueryChange?: (q: string) => void;
  onCompareChange?: (compare: string | undefined) => void;
  /** A slice was named in the URL: on narrow screens the report replaces the list. */
  hasDetail?: boolean;
}) {
  const totalDecisions = useMemo(() => slices.reduce((n, s) => n + s.decisions, 0), [slices]);
  const [filter, setFilter] = useState(initialQ);
  useEffect(() => {
    setFilter(initialQ);
  }, [initialQ]);
  const updateFilter = (next: string) => {
    setFilter(next);
    onQueryChange?.(next);
  };
  const [show, setShow] = useState<DecisionShow>("all");
  const [order, setOrder] = useState<DecisionOrder>("decisions");
  const [viewMode, setViewMode] = useState<"report" | "evidence" | "model">(traceClaimId ? "model" : "report");
  const [selectedOptionByDec, setSelectedOptionByDec] = useState<Record<string, string | null>>({});

  const trimmedFilter = filter.trim();
  const visibleSlices = useMemo(() => {
    const filtered = slices.filter(s => {
      if (show === "several" && s.decisions <= 1) return false;
      if (show === "single" && s.decisions !== 1) return false;
      if (!trimmedFilter) return true;
      return (
        scoreFuzzyMatch(trimmedFilter, {
          title: s.title,
          id: s.id,
          aliases: [humanize(s.id)],
        }) > 0
      );
    });
    return sortDecisionSlices(filtered, order);
  }, [slices, show, trimmedFilter, order]);
  const severalCount = slices.filter(s => s.decisions > 1).length;

  const rows = decisionRows ?? [];
  const defaultDecisionId = activeSlice ? PRIMARY_DECISION_BY_SLICE[activeSlice.id] : undefined;
  const firstRowId = rows[0] ? parseDecisionModel(rows[0])?.id || "" : "";
  const effectiveDecisionId =
    decisionId || (!traceClaimId ? defaultDecisionId || (rows.length > 1 ? firstRowId : "") : "");
  const selectedRow =
    effectiveDecisionId && activeSlice
      ? rows.find(r => matchesDecision(r, activeSlice.id, effectiveDecisionId))
      : undefined;
  const shownRows = selectedRow ? [selectedRow] : rows;
  const citations = traceClaimId ? extractDecisionCitations(shownRows, traceClaimId) : [];
  const totalTraceMatches = citations.reduce((n, c) => n + c.matches.length, 0);

  const reports = useMemo(() => {
    if (!activeSlice) return [];
    const claims = sliceClaims ?? [];
    const built = shownRows
      .map(row => {
        const parsed = parseDecisionModel(row);
        if (serverReport && parsed && serverReport.decisionId === parsed.id) {
          return { row, report: serverReport };
        }
        return {
          row,
          report: buildClientDecisionReport(row, activeSlice.id, claims),
        };
      })
      .filter((x): x is { row: Row; report: DecisionReportRow } => Boolean(x.report));
    if (!built.length && serverReport && serverReport.sliceId === activeSlice.id) {
      return [
        {
          row: {
            kind: "decision-model",
            key: serverReport.decisionId,
            rev: "",
            seq: 0,
            body: {},
          } as Row,
          report: serverReport,
        },
      ];
    }
    return built;
  }, [shownRows, activeSlice, sliceClaims, serverReport]);

  const effectiveMode = traceClaimId ? "model" : viewMode;
  const primaryReport = reports[0]?.report;
  const graphTargetHref = primaryReport
    ? `/graph?node=${encodeURIComponent(`decision:${activeSlice?.id}/${primaryReport.decisionId}`)}`
    : activeSlice
      ? graphHref(activeSlice.id, traceClaimId || undefined)
      : "/graph";

  const sidebar = (
    <>
      <div className="pane-sidebar-head">
        <div className="pane-sidebar-kicker">Clinical decisions</div>
        <div className="pane-sidebar-total">
          {count(slices.length)} reports · {count(totalDecisions)} decisions
        </div>
      </div>
      <div className="ent-sidebar-group">
        <div className="ent-sidebar-group-label">Show</div>
        <div className="ent-sidebar-list" role="group" aria-label="Show decisions">
          {(
            [
              ["all", "All reports", slices.length],
              ["several", "Several decisions", severalCount],
              ["single", "One decision", slices.length - severalCount],
            ] as const
          ).map(([id, text, n]) => (
            <button
              key={id}
              type="button"
              className={"ent-kind-link" + (show === id ? " is-active" : "")}
              aria-pressed={show === id}
              onClick={() => setShow(id)}
            >
              <span className="ent-kind-name">{text}</span>
              <span className="ent-kind-count">{count(n)}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="ent-sidebar-group">
        <div className="ent-sidebar-group-label">Sort</div>
        <div className="ent-sidebar-list" role="group" aria-label="Sort decisions">
          {DECISION_ORDERS.map(o => (
            <button
              key={o.id}
              type="button"
              className={"ent-kind-link" + (order === o.id ? " is-active" : "")}
              aria-pressed={order === o.id}
              onClick={() => setOrder(o.id)}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
    </>
  );

  const list = (
    <>
      <div className="pane-list-head" role="search" aria-label="Filter clinical decisions">
        <div className="pane-list-title">
          <h1>Decisions</h1>
          <span className="pane-list-count" aria-live="polite">
            {visibleSlices.length === slices.length
              ? count(slices.length)
              : `${count(visibleSlices.length)} of ${count(slices.length)}`}
          </span>
        </div>
        <label className="search-wrap pane-search">
          <Search size={14} aria-hidden="true" />
          <input
            type="search"
            aria-label="Filter clinical decisions"
            placeholder="Find a clinical decision…"
            value={filter}
            onChange={e => updateFilter(e.target.value)}
          />
          {filter ? (
            <button type="button" className="icon-clear" aria-label="Clear filter" onClick={() => updateFilter("")}>
              <X size={13} />
            </button>
          ) : (
            <kbd className="ent-kbd" aria-hidden="true">
              /
            </kbd>
          )}
        </label>
      </div>
      <div className="plist" role="list">
        {visibleSlices.map(s => {
          const isSelected = activeSlice?.id === s.id;
          const open = s.openDefeaters ?? 0;
          return (
            <article key={s.id} role="listitem" className="plist-item">
              <a
                href={decisionHref(s.id, undefined, undefined, trimmedFilter || undefined)}
                className={"plist-row" + (isSelected ? " is-selected" : "")}
                aria-current={isSelected ? "true" : undefined}
              >
                <span className="plist-title">{s.title}</span>
                <span className="plist-meta">
                  <span className={"plist-dot is-" + (open > 0 ? "contested" : "supported")} />
                  <span className="plist-standing">
                    {s.decisions} {s.decisions === 1 ? "decision" : "decisions"}
                  </span>
                  <span className="plist-context">
                    {count(s.claims)} claims
                    {open ? ` · ${count(open)} open` : ""}
                  </span>
                </span>
              </a>
            </article>
          );
        })}
        {!visibleSlices.length && (
          <div className="empty" role="status">
            <p>
              No clinical decisions match
              {trimmedFilter ? ` “${trimmedFilter}”` : " these filters"}.
            </p>
            {(trimmedFilter || show !== "all") && (
              <button
                type="button"
                className="text-action"
                onClick={() => {
                  updateFilter("");
                  setShow("all");
                }}
              >
                Reset filters
              </button>
            )}
          </div>
        )}
      </div>
    </>
  );

  return (
    <AppPanes
      sidebarLabel="Decision filters"
      listLabel="Clinical decisions"
      detailLabel="Decision model detail"
      hasDetail={hasDetail}
      detailKey={activeSlice?.id}
      sidebar={sidebar}
      list={list}
      detail={
        <>
          {!activeSlice ? (
            <div className="empty">No decision models available.</div>
          ) : (
            <>
              <div className="dossier-bar">
                <div className="dossier-bar-left">
                  <a
                    href={decisionHref("", undefined, undefined, trimmedFilter || undefined)}
                    className="back-btn pane-back"
                  >
                    <ArrowLeft size={15} /> Decisions
                  </a>
                  <strong className="dossier-bar-title">{activeSlice.title}</strong>
                  <span className="count-readout">
                    {activeSlice.decisions} {activeSlice.decisions === 1 ? "decision" : "decisions"}
                  </span>
                </div>
                <div className="dossier-bar-right">
                  {!traceClaimId && (
                    <div className="switch" role="group" aria-label="Decision view format">
                      <button
                        type="button"
                        aria-pressed={effectiveMode === "report"}
                        onClick={() => setViewMode("report")}
                      >
                        Report
                      </button>
                      <button
                        type="button"
                        aria-pressed={effectiveMode === "evidence"}
                        onClick={() => setViewMode("evidence")}
                      >
                        Evidence
                      </button>
                      <button
                        type="button"
                        aria-pressed={effectiveMode === "model"}
                        onClick={() => setViewMode("model")}
                      >
                        Model
                      </button>
                    </div>
                  )}
                  <a className="u-link" href={graphTargetHref}>
                    Open in Graph <ArrowRight size={13} />
                  </a>
                </div>
              </div>

              {traceClaimId && (
                <div className="trace-strip">
                  <div>
                    <span className="dir-tag">Tracing claim</span> <code>{traceClaimId}</code>{" "}
                    <span className="count-readout">
                      · {totalTraceMatches} {totalTraceMatches === 1 ? "option citation" : "option citations"}{" "}
                      highlighted below
                    </span>
                  </div>
                  <div className="dossier-bar-right">
                    <a
                      className="u-link"
                      href={claimHref({
                        claimId: traceClaimId,
                        sliceId: activeSlice.id,
                      })}
                    >
                      Claim dossier <ArrowRight size={13} />
                    </a>
                    <a className="u-link" href={graphHref(activeSlice.id, traceClaimId)}>
                      Trace in graph <ArrowRight size={13} />
                    </a>
                    <a
                      className="u-link"
                      href={decisionHref(activeSlice.id, decisionId || undefined, undefined, trimmedFilter || undefined)}
                    >
                      Clear
                    </a>
                  </div>
                </div>
              )}

              {rows.length > 1 && (
                <div className="dossier-tabs is-decisions-tabs" style={{ position: "static", marginTop: 12 }}>
                  <div className="switch" role="group" aria-label="Decision models in this slice">
                    {rows.map(r => {
                      const parsed = parseDecisionModel(r);
                      if (!parsed) return null;
                      return (
                        <a
                          key={r.key}
                          className="switch-link"
                          aria-current={selectedRow?.key === r.key ? "page" : undefined}
                          href={decisionHref(
                            activeSlice.id,
                            parsed.id,
                            traceClaimId || undefined,
                            trimmedFilter || undefined,
                          )}
                        >
                          {parsed.title}
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="dossier-body" style={{ paddingTop: 14 }}>
                {loading && !reports.length ? (
                  <div className="loading" role="status">
                    Reading decision models…
                  </div>
                ) : !shownRows.length && !reports.length ? (
                  <div className="empty">No decision models recorded in this slice.</div>
                ) : (effectiveMode === "report" || effectiveMode === "evidence") && reports.length > 0 ? (
                  <div className="u-stack">
                    {reports.map(({ row, report }) => (
                      <div
                        key={row.key}
                        style={{
                          paddingBottom: 24,
                          borderBottom: reports.length > 1 ? "1px solid var(--hair)" : undefined,
                        }}
                      >
                        <DecisionReport
                          report={report}
                          mode={effectiveMode === "evidence" ? "evidence" : "report"}
                          compareParam={compareParam}
                          onCompareChange={onCompareChange}
                          selectedOptionId={selectedOptionByDec[report.decisionId] ?? null}
                          onSelectOption={optId =>
                            setSelectedOptionByDec(prev => ({
                              ...prev,
                              [report.decisionId]: optId,
                            }))
                          }
                          onBackToReport={() =>
                            setSelectedOptionByDec(prev => ({
                              ...prev,
                              [report.decisionId]: null,
                            }))
                          }
                          claimLinkHref={cid => `/graph?node=${encodeURIComponent(`claim:${activeSlice.id}/${cid}`)}`}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="u-stack">
                    {shownRows.map(row => (
                      <DecisionCard
                        key={row.key}
                        row={row}
                        sliceId={activeSlice.id}
                        highlightClaimId={traceClaimId || undefined}
                      />
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </>
      }
    />
  );
}

export function DecisionsView({
  stats,
  sliceId,
  decisionId,
  traceClaimId,
  compareParam = "",
  initialQ = "",
  onQueryChange,
  onCompareChange,
}: DecisionsViewProps) {
  const slices = [...stats.slices]
    .filter(s => s.decisions > 0)
    .sort((a, b) => b.decisions - a.decisions || b.claims - a.claims || a.id.localeCompare(b.id));

  // Default `/decisions` landing to the first flagship authored narrative (TNBC residual) when no sliceId is given
  const defaultSlice = slices.find(s => s.id === "tnbc-residual") ?? slices[0];
  const activeSlice = (sliceId ? slices.find(s => s.id === sliceId) : undefined) ?? defaultSlice;

  const sliceArgs = activeSlice ? { sliceId: activeSlice.id, kind: "decision-model", limit: 150 } : ("skip" as const);
  const liveData = useQuery(api.getSlice, sliceArgs);
  const data = useSsrFallback(liveData, "getSlice", sliceArgs);
  const decisionRows = data?.sections["decision-model"];

  const claimsArgs = activeSlice
    ? { sliceId: activeSlice.id, sort: "priority" as const, limit: 80 }
    : ("skip" as const);
  const liveClaims = useQuery(api.searchClaims, claimsArgs);
  const claimsData = useSsrFallback(liveClaims, "searchClaims", claimsArgs);

  const defaultDecisionForSlice = activeSlice ? PRIMARY_DECISION_BY_SLICE[activeSlice.id] : undefined;
  const reportArgs = decisionId
    ? { decisionId }
    : defaultDecisionForSlice
      ? { decisionId: defaultDecisionForSlice }
      : activeSlice
        ? { sliceId: activeSlice.id }
        : ("skip" as const);
  const liveServerReport = useQuery(api.getDecisionReport, reportArgs);
  const serverReport = useSsrFallback(liveServerReport, "getDecisionReport", reportArgs);

  return (
    <DecisionsContent
      slices={slices}
      activeSlice={activeSlice}
      decisionRows={decisionRows}
      sliceClaims={claimsData?.items}
      serverReport={serverReport}
      loading={Boolean(activeSlice) && data === undefined && serverReport === undefined}
      decisionId={decisionId}
      traceClaimId={traceClaimId}
      compareParam={compareParam}
      initialQ={initialQ}
      onQueryChange={onQueryChange}
      onCompareChange={onCompareChange}
      hasDetail={Boolean(sliceId)}
    />
  );
}
