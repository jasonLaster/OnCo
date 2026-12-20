import { useState } from "react";
import { useQuery } from "convex/react";
import { ArrowRight, Search, X } from "lucide-react";
import { api, type Row, type Slice, type Stats } from "../api";
import { count, text } from "../format";
import { extractDecisionCitations } from "../sliceGraph";
import { DecisionCard, parseDecisionModel } from "./Cards";

export interface DecisionsViewProps {
  stats: Stats;
  sliceId: string;
  decisionId: string;
  traceClaimId: string;
  onSelectSlice: (sliceId: string) => void;
  onSelectDecision: (sliceId: string, decisionId?: string) => void;
  onClearTrace: () => void;
  onOpenClaim: (claimId: string, sliceId: string) => void;
  onOpenGraph: (claimId: string, sliceId: string) => void;
}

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
  loading,
  decisionId,
  traceClaimId,
  onSelectSlice,
  onSelectDecision,
  onClearTrace,
  onOpenClaim,
  onOpenGraph,
}: {
  slices: Slice[];
  activeSlice: Slice | undefined;
  decisionRows: Row[] | undefined;
  loading: boolean;
  decisionId: string;
  traceClaimId: string;
  onSelectSlice: (sliceId: string) => void;
  onSelectDecision: (sliceId: string, decisionId?: string) => void;
  onClearTrace: () => void;
  onOpenClaim: (claimId: string, sliceId: string) => void;
  onOpenGraph: (claimId: string, sliceId: string) => void;
}) {
  const [filter, setFilter] = useState("");
  const visibleSlices = slices.filter(s =>
    (s.title + " " + s.id).toLowerCase().includes(filter.trim().toLowerCase()),
  );

  const rows = decisionRows ?? [];
  const selectedRow = decisionId && activeSlice ? rows.find(r => matchesDecision(r, activeSlice.id, decisionId)) : undefined;
  const shownRows = selectedRow ? [selectedRow] : rows;
  const citations = traceClaimId ? extractDecisionCitations(shownRows, traceClaimId) : [];
  const totalTraceMatches = citations.reduce((n, c) => n + c.matches.length, 0);

  return (
    <div className="workspace-wrap">
      <div className="workspace is-decisions">
        <aside className="ledger-rail" aria-label="Decision slices">
          <div className="rail-head">
            <div className="kicker">Clinical decisions</div>
            <p className="rail-sub">
              {count(slices.length)} slices with structured decision models
            </p>
          </div>
          <div className="controls is-compact">
            <div className="filters">
              <label className="search-wrap">
                <Search size={15} aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Filter clinical slices"
                  placeholder="Find a clinical slice…"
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
                  <button
                    type="button"
                    className="lrow-trigger"
                    aria-current={isSelected ? "true" : undefined}
                    onClick={() => onSelectSlice(s.id)}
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
                  </button>
                </article>
              );
            })}
            {!visibleSlices.length && <p className="note">No matching clinical slices.</p>}
          </div>
        </aside>

        <section className="inspector-pane" aria-label="Decision model detail">
          {!activeSlice ? (
            <div className="empty">No decision models available.</div>
          ) : (
            <>
              <div className="mobile-slice-picker">
                <label>
                  <span className="kicker">Clinical slice ({count(slices.length)})</span>
                  <select
                    aria-label="Choose clinical slice"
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
                  <button
                    type="button"
                    className="text-action"
                    onClick={() => onOpenGraph(traceClaimId || "", activeSlice.id)}
                  >
                    Open slice graph <ArrowRight size={13} />
                  </button>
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
                    <button
                      type="button"
                      className="text-action"
                      onClick={() => onOpenClaim(traceClaimId, activeSlice.id)}
                    >
                      Claim dossier
                    </button>
                    <button
                      type="button"
                      className="text-action"
                      onClick={() => onOpenGraph(traceClaimId, activeSlice.id)}
                    >
                      Trace in graph
                    </button>
                    <button type="button" className="text-action" onClick={onClearTrace}>
                      Clear
                    </button>
                  </div>
                </div>
              )}

              {rows.length > 1 && (
                <div className="dossier-tabs" style={{ position: "static", marginTop: 14 }}>
                  <div className="switch" role="group" aria-label="Decision models in this slice">
                    <button
                      type="button"
                      aria-pressed={!selectedRow}
                      onClick={() => onSelectDecision(activeSlice.id, undefined)}
                    >
                      All ({rows.length})
                    </button>
                    {rows.map(r => {
                      const parsed = parseDecisionModel(r);
                      if (!parsed) return null;
                      return (
                        <button
                          key={r.key}
                          type="button"
                          aria-pressed={selectedRow?.key === r.key}
                          onClick={() => onSelectDecision(activeSlice.id, parsed.id)}
                        >
                          {parsed.title.length > 36 ? parsed.title.slice(0, 34) + "…" : parsed.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="dossier-body" style={{ paddingTop: 20 }}>
                {loading ? (
                  <div className="loading" role="status">
                    Reading decision models…
                  </div>
                ) : !shownRows.length ? (
                  <div className="empty">No decision models recorded in this slice.</div>
                ) : (
                  <div className="u-stack">
                    {shownRows.map(row => (
                      <DecisionCard
                        key={row.key}
                        row={row}
                        sliceId={activeSlice.id}
                        highlightClaimId={traceClaimId || undefined}
                        onOpenClaim={onOpenClaim}
                        onOpenGraph={onOpenGraph}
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
  onSelectDecision,
  onClearTrace,
  onOpenClaim,
  onOpenGraph,
}: DecisionsViewProps) {
  const slices = [...stats.slices]
    .filter(s => s.decisions > 0)
    .sort((a, b) => b.decisions - a.decisions || b.claims - a.claims || a.id.localeCompare(b.id));
  const activeSlice = (sliceId ? slices.find(s => s.id === sliceId) : undefined) ?? slices[0];
  const data = useQuery(
    api.getSlice,
    activeSlice ? { sliceId: activeSlice.id, kind: "decision-model", limit: 150 } : "skip",
  );
  const decisionRows = data?.sections["decision-model"];

  return (
    <DecisionsContent
      slices={slices}
      activeSlice={activeSlice}
      decisionRows={decisionRows}
      loading={Boolean(activeSlice) && data === undefined}
      decisionId={decisionId}
      traceClaimId={traceClaimId}
      onSelectSlice={onSelectSlice}
      onSelectDecision={onSelectDecision}
      onClearTrace={onClearTrace}
      onOpenClaim={onOpenClaim}
      onOpenGraph={onOpenGraph}
    />
  );
}
