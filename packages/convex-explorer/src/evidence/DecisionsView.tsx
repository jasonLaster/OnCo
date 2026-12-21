import { useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { ArrowRight, Search, X } from "lucide-react";
import {
  api,
  type ClaimRow,
  type DecisionReportRow,
  type Row,
  type Slice,
  type Stats,
} from "../api";
import { count, text } from "../format";
import { extractDecisionCitations } from "../sliceGraph";
import { DecisionCard, parseDecisionModel } from "./Cards";
import { DecisionReport } from "./DecisionReport";
import { buildClientDecisionReport } from "./decisionReportModel";
import { claimHref, decisionHref, graphHref } from "./links";
import { useSsrFallback } from "./ssr";

export interface DecisionsViewProps {
  stats: Stats;
  sliceId: string;
  decisionId: string;
  traceClaimId: string;
  onSelectSlice: (sliceId: string) => void;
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

export function DecisionsContent({
  slices,
  activeSlice,
  decisionRows,
  sliceClaims,
  serverReport,
  loading,
  decisionId,
  traceClaimId,
  onSelectSlice,
}: {
  slices: Slice[];
  activeSlice: Slice | undefined;
  decisionRows: Row[] | undefined;
  sliceClaims?: ClaimRow[];
  serverReport?: DecisionReportRow | null;
  loading: boolean;
  decisionId: string;
  traceClaimId: string;
  onSelectSlice: (sliceId: string) => void;
}) {
  const totalDecisions = useMemo(() => slices.reduce((n, s) => n + s.decisions, 0), [slices]);
  const [filter, setFilter] = useState("");
  const [viewMode, setViewMode] = useState<"report" | "evidence" | "model">(traceClaimId ? "model" : "report");
  const [selectedOptionByDec, setSelectedOptionByDec] = useState<Record<string, string | null>>({});

  const visibleSlices = slices.filter(s =>
    (s.title + " " + s.id).toLowerCase().includes(filter.trim().toLowerCase()),
  );

  const rows = decisionRows ?? [];
  const defaultDecisionId = activeSlice ? PRIMARY_DECISION_BY_SLICE[activeSlice.id] : undefined;
  const firstRowId = rows[0] ? parseDecisionModel(rows[0])?.id || "" : "";
  const effectiveDecisionId =
    decisionId ||
    (!traceClaimId
      ? (defaultDecisionId || (rows.length > 1 ? firstRowId : ""))
      : "");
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
          row: { kind: "decision-model", key: serverReport.decisionId, rev: "", seq: 0, body: {} } as Row,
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

  return (
    <div className="workspace-wrap">
      <div className="workspace is-decisions">
        <aside className="ledger-rail" aria-label="Decision narratives and slices">
          <div className="rail-head">
            <div className="kicker">Clinical decisions</div>
            <p className="rail-sub">
              {count(totalDecisions)} clinical decision reports
            </p>
          </div>

          <div className="controls is-compact">
            <div className="filters">
              <label className="search-wrap">
                <Search size={15} aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Filter clinical decisions"
                  placeholder="Find a clinical decision…"
                  value={filter}
                  onChange={e => setFilter(e.target.value)}
                />
                {filter && (
                  <button type="button" className="icon-clear" aria-label="Clear filter" onClick={() => setFilter("")}>
                    <X size={13} />
                  </button>
                )}
              </label>
            </div>
          </div>

          <div className="ledger is-compact" role="list">
            {visibleSlices.map(s => {
              const isSelected = activeSlice?.id === s.id;
              return (
                <article
                  key={s.id}
                  role="listitem"
                  className={"lrow" + (isSelected ? " is-selected" : "")}
                >
                  <a
                    href={decisionHref(s.id)}
                    className="lrow-trigger"
                    aria-current={isSelected ? "true" : undefined}
                  >
                    <div className="lrow-main">
                      <div className="lrow-overline">
                        <span>{s.id}</span>
                      </div>
                      <h2 className="lrow-statement">{s.title}</h2>
                      <div className="lrow-provenance">
                        <span className="lrow-study">
                          {s.decisions} {s.decisions === 1 ? "decision" : "decisions"} · {s.claims} claims
                          {s.openDefeaters ? ` · ${s.openDefeaters} open` : ""}
                        </span>
                      </div>
                    </div>
                  </a>
                </article>
              );
            })}
            {!visibleSlices.length && <p className="note">No matching clinical decisions.</p>}
          </div>
        </aside>

        <section className="inspector-pane" aria-label="Decision model detail">
          {!activeSlice ? (
            <div className="empty">No decision models available.</div>
          ) : (
            <>
              <div className="mobile-slice-picker">
                <label>
                  <span className="kicker">Clinical decisions ({count(slices.length)})</span>
                  <select
                    aria-label="Choose clinical decision"
                    value={activeSlice.id}
                    onChange={e => onSelectSlice(e.target.value)}
                  >
                    {slices.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.title} ({s.decisions} {s.decisions === 1 ? "decision" : "decisions"})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="dossier-bar">
                <div className="dossier-bar-left">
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
                    <span className="dir-tag">Tracing claim</span>{" "}
                    <code>{traceClaimId}</code>{" "}
                    <span className="count-readout">
                      · {totalTraceMatches} {totalTraceMatches === 1 ? "option citation" : "option citations"} highlighted below
                    </span>
                  </div>
                  <div className="dossier-bar-right">
                    <a className="u-link" href={claimHref({ claimId: traceClaimId, sliceId: activeSlice.id })}>
                      Claim dossier <ArrowRight size={13} />
                    </a>
                    <a className="u-link" href={graphHref(activeSlice.id, traceClaimId)}>
                      Trace in graph <ArrowRight size={13} />
                    </a>
                    <a className="u-link" href={decisionHref(activeSlice.id, decisionId || undefined)}>
                      Clear
                    </a>
                  </div>
                </div>
              )}

              {rows.length > 1 && (
                <div className="dossier-tabs" style={{ position: "static", marginTop: 14 }}>
                  <div className="switch" role="group" aria-label="Decision models in this slice">
                    {rows.map(r => {
                      const parsed = parseDecisionModel(r);
                      if (!parsed) return null;
                      return (
                        <a
                          key={r.key}
                          className="switch-link"
                          aria-current={selectedRow?.key === r.key ? "page" : undefined}
                          href={decisionHref(activeSlice.id, parsed.id, traceClaimId || undefined)}
                        >
                          {parsed.title.length > 42 ? parsed.title.slice(0, 40) + "…" : parsed.title}
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="dossier-body" style={{ paddingTop: 20 }}>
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
                          selectedOptionId={selectedOptionByDec[report.decisionId] ?? null}
                          onSelectOption={optId =>
                            setSelectedOptionByDec(prev => ({ ...prev, [report.decisionId]: optId }))
                          }
                          onBackToReport={() =>
                            setSelectedOptionByDec(prev => ({ ...prev, [report.decisionId]: null }))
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
        </section>
      </div>
    </div>
  );
}

export function DecisionsView({
  stats,
  sliceId,
  decisionId,
  traceClaimId,
  onSelectSlice,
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

  const claimsArgs = activeSlice ? { sliceId: activeSlice.id, sort: "priority" as const, limit: 80 } : ("skip" as const);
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
      onSelectSlice={onSelectSlice}
    />
  );
}
