import { useEffect, useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { ArrowLeft, ArrowRight, Search, Sparkles, X } from "lucide-react";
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

interface FlagshipNarrativeMeta {
  decisionId: string;
  sliceId: string;
  shortLabel: string;
  archetype: string;
  questionTitle: string;
  optionCount: number;
  comparabilityLabel: string;
}

const FLAGSHIP_NARRATIVES: readonly FlagshipNarrativeMeta[] = [
  {
    decisionId: "tnbc-residual-adjuvant-decision",
    sliceId: "tnbc-residual",
    shortLabel: "TNBC",
    archetype: "Cross-era gaps",
    questionTitle: "What treatment after surgery for triple-negative breast cancer?",
    optionCount: 8,
    comparabilityLabel: "No ranking",
  },
  {
    decisionId: "myeloma-treatment-decision",
    sliceId: "myeloma-treatment",
    shortLabel: "Myeloma",
    archetype: "Multi-moment",
    questionTitle: "Which first-line or BCMA-directed relapse option fits multiple myeloma?",
    optionCount: 13,
    comparabilityLabel: "No ranking",
  },
  {
    decisionId: "her2-residual-adjuvant-decision",
    sliceId: "her2-residual",
    shortLabel: "HER2+",
    archetype: "Direct H2H",
    questionTitle: "Which adjuvant therapy fits residual invasive HER2-positive breast cancer?",
    optionCount: 4,
    comparabilityLabel: "Mixed H2H",
  },
  {
    decisionId: "prostate-localised-decision",
    sliceId: "prostate-localised",
    shortLabel: "Prostate",
    archetype: "QoL trade-offs",
    questionTitle: "Active monitoring, surgery, or radiotherapy for localised prostate cancer?",
    optionCount: 7,
    comparabilityLabel: "Mixed H2H",
  },
  {
    decisionId: "nsclc-early-local-decision",
    sliceId: "nsclc-early-local",
    shortLabel: "NSCLC",
    archetype: "Guideline",
    questionTitle: "Surgery, SABR, or chemoradiotherapy aimed at curing early or locally advanced NSCLC?",
    optionCount: 8,
    comparabilityLabel: "Guideline",
  },
];

const FLAGSHIP_BY_SLICE = new Map(FLAGSHIP_NARRATIVES.map(f => [f.sliceId, f]));

function matchesDecision(row: Row, sliceId: string, target: string): boolean {
  if (!target) return false;
  return (
    row.key === target ||
    row.key === `${sliceId}/${target}` ||
    row.key.endsWith(`/${target}`) ||
    text(row.body?.id) === target
  );
}

function FlagshipPager({
  list,
  activeSliceId,
  position,
}: {
  list: readonly FlagshipNarrativeMeta[];
  activeSliceId: string;
  position: "top" | "bottom";
}) {
  if (list.length < 2) return null;
  const idx = list.findIndex(d => d.sliceId === activeSliceId);
  if (idx < 0) return null;
  const prev = idx > 0 ? list[idx - 1] : null;
  const next = idx < list.length - 1 ? list[idx + 1] : null;

  return (
    <nav
      className={"narr-pager" + (position === "bottom" ? " is-bottom" : "")}
      aria-label="Flagship decision narratives"
    >
      <div className="narr-pager-meta">
        <span className="authored-pill">
          <Sparkles size={11} /> Flagship {idx + 1} of {list.length}
        </span>
        {position === "top" && (
          <div className="narr-steps">
            {list.map((entry, i) => {
              const isCurrent = entry.sliceId === activeSliceId;
              return (
                <a
                  key={entry.decisionId}
                  href={decisionHref(entry.sliceId, entry.decisionId)}
                  className="narr-step"
                  aria-current={isCurrent ? "page" : undefined}
                  title={entry.questionTitle}
                >
                  {i + 1} · {entry.shortLabel}
                </a>
              );
            })}
          </div>
        )}
      </div>

      <div className="narr-nav-links">
        {prev && (
          <a href={decisionHref(prev.sliceId, prev.decisionId)} className="narr-nav-btn">
            <ArrowLeft size={13} /> {prev.shortLabel}
          </a>
        )}
        {next && (
          <a href={decisionHref(next.sliceId, next.decisionId)} className="narr-nav-btn">
            Next: {next.shortLabel} <ArrowRight size={13} />
          </a>
        )}
      </div>
    </nav>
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
  const sliceIdSet = useMemo(() => new Set(slices.map(s => s.id)), [slices]);
  const authoredList = useMemo(
    () => FLAGSHIP_NARRATIVES.filter(f => sliceIdSet.has(f.sliceId)),
    [sliceIdSet],
  );
  const authoredSliceSet = useMemo(() => new Set(authoredList.map(d => d.sliceId)), [authoredList]);
  const isActiveAuthored = Boolean(activeSlice && authoredSliceSet.has(activeSlice.id));

  const [railTab, setRailTab] = useState<"authored" | "all">(() =>
    traceClaimId || (activeSlice && !authoredSliceSet.has(activeSlice.id))
      ? "all"
      : authoredList.length > 0
        ? "authored"
        : "all",
  );
  const [filter, setFilter] = useState("");
  const [viewMode, setViewMode] = useState<"report" | "evidence" | "model">(traceClaimId ? "model" : "report");
  const [selectedOptionByDec, setSelectedOptionByDec] = useState<Record<string, string | null>>({});

  useEffect(() => {
    if (activeSlice && !authoredSliceSet.has(activeSlice.id) && railTab === "authored") {
      setRailTab("all");
    }
  }, [activeSlice, authoredSliceSet, railTab]);

  const visibleSlices = slices.filter(s =>
    (s.title + " " + s.id).toLowerCase().includes(filter.trim().toLowerCase()),
  );

  const rows = decisionRows ?? [];
  const activeFlagship = activeSlice ? FLAGSHIP_BY_SLICE.get(activeSlice.id) : undefined;
  const effectiveDecisionId =
    decisionId || (railTab === "authored" && activeFlagship && !traceClaimId ? activeFlagship.decisionId : "");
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
              {authoredList.length > 0
                ? `${authoredList.length} authored narratives · ${count(slices.length)} total slices`
                : `${count(slices.length)} slices with structured decision models`}
            </p>
          </div>

          {authoredList.length > 0 && (
            <div className="rail-tabs" role="group" aria-label="Decision list filter">
              <button
                type="button"
                className="rail-tab"
                aria-pressed={railTab === "authored"}
                onClick={() => setRailTab("authored")}
              >
                <Sparkles size={12} /> Authored ({authoredList.length})
              </button>
              <button
                type="button"
                className="rail-tab"
                aria-pressed={railTab === "all"}
                onClick={() => setRailTab("all")}
              >
                All slices ({slices.length})
              </button>
            </div>
          )}

          {railTab === "all" && (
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
          )}

          {railTab === "authored" ? (
            <div className="ledger is-compact" role="list">
              {authoredList.map((d, i) => {
                const isSelected = activeSlice?.id === d.sliceId;
                return (
                  <article
                    key={d.decisionId}
                    role="listitem"
                    className={"lrow" + (isSelected ? " is-selected" : "")}
                  >
                    <a
                      href={decisionHref(d.sliceId, d.decisionId)}
                      className="lrow-trigger"
                      aria-current={isSelected ? "true" : undefined}
                    >
                      <div className="lrow-main">
                        <div className="lrow-overline">
                          <span className="authored-pill">
                            <Sparkles size={10} /> {i + 1} · {d.shortLabel}
                          </span>
                          <span className="archetype-pill">{d.archetype}</span>
                        </div>
                        <h2 className="lrow-statement">{d.questionTitle}</h2>
                        <div className="lrow-provenance">
                          <span className="lrow-study">
                            {d.optionCount} options · {d.comparabilityLabel} · {d.sliceId}
                          </span>
                        </div>
                      </div>
                    </a>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="ledger is-compact" role="list">
              {visibleSlices.map(s => {
                const isSelected = activeSlice?.id === s.id;
                const hasAuthored = authoredSliceSet.has(s.id);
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
                          {hasAuthored && (
                            <span className="authored-pill">
                              <Sparkles size={10} /> Authored
                            </span>
                          )}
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
              {!visibleSlices.length && <p className="note">No matching clinical slices.</p>}
            </div>
          )}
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
                    {authoredList.length > 0 && (
                      <optgroup label={`Authored narratives (${authoredList.length})`}>
                        {authoredList.map(d => (
                          <option key={"a:" + d.sliceId} value={d.sliceId}>
                            ★ {d.shortLabel}: {d.questionTitle}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label={`All clinical slices (${slices.length})`}>
                      {slices.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.title} ({s.decisions} {s.decisions === 1 ? "decision" : "decisions"})
                        </option>
                      ))}
                    </optgroup>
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

              {isActiveAuthored && !traceClaimId && (
                <FlagshipPager list={authoredList} activeSliceId={activeSlice.id} position="top" />
              )}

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

              {rows.length > 1 && railTab === "all" && (
                <div className="dossier-tabs" style={{ position: "static", marginTop: 14 }}>
                  <div className="switch" role="group" aria-label="Decision models in this slice">
                    <a
                      className="switch-link"
                      aria-current={!selectedRow ? "page" : undefined}
                      href={decisionHref(activeSlice.id, undefined, traceClaimId || undefined)}
                    >
                      All ({rows.length})
                    </a>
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
                          {parsed.title.length > 36 ? parsed.title.slice(0, 34) + "…" : parsed.title}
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
                    {isActiveAuthored && !traceClaimId && (
                      <FlagshipPager list={authoredList} activeSliceId={activeSlice.id} position="bottom" />
                    )}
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

  const flagshipForSlice = activeSlice ? FLAGSHIP_BY_SLICE.get(activeSlice.id) : undefined;
  const reportArgs = decisionId
    ? { decisionId }
    : flagshipForSlice
      ? { decisionId: flagshipForSlice.decisionId }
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
