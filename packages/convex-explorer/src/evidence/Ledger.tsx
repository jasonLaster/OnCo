import { useState } from "react";
import { ArrowLeft, ArrowRight, Search, SlidersHorizontal, X } from "lucide-react";
import type { ClaimFacets, ClaimRow, Stats } from "../api";
import { count } from "../format";
import {
  EVIDENCE_PAGE_SIZE,
  FOCUS_MODES,
  activeExtraFilterCount,
  buildEvidenceUrl,
  claimOverline,
  claimStanding,
  hasSecondaryFilters,
  headlineFigure,
  optionLabel,
  primaryStudyCaption,
  type EvidenceQueryState,
  type FocusMode,
} from "./model";

export interface LedgerProps {
  stats: Stats | null;
  facets?: ClaimFacets | null;
  items: ClaimRow[];
  loading: boolean;
  totalMatched: number;
  hasMore: boolean;
  truncated: boolean;
  state: EvidenceQueryState;
  currentParams?: URLSearchParams;
  selectedKey?: string;
  compact?: boolean;
  onUpdate: (changes: Record<string, string | undefined>) => void;
  onSelect: (row: ClaimRow) => void;
}

export function FilterBar({
  facets,
  state,
  totalMatched,
  shownCount,
  loading,
  truncated,
  compact = false,
  onUpdate,
}: {
  facets?: ClaimFacets | null;
  state: EvidenceQueryState;
  totalMatched: number;
  shownCount: number;
  loading: boolean;
  truncated: boolean;
  compact?: boolean;
  onUpdate: (changes: Record<string, string | undefined>) => void;
}) {
  const extraCount = activeExtraFilterCount(state);
  const [moreOpen, setMoreOpen] = useState(() => hasSecondaryFilters(state));

  const setFilter = (changes: Record<string, string | undefined>) =>
    onUpdate({ ...changes, offset: undefined, claimId: undefined });

  const clearAll = () =>
    onUpdate({
      q: undefined,
      cancer: undefined,
      setting: undefined,
      claimKind: undefined,
      focus: undefined,
      drug: undefined,
      target: undefined,
      endpoint: undefined,
      subtype: undefined,
      stage: undefined,
      sliceId: undefined,
      sort: undefined,
      offset: undefined,
      claimId: undefined,
    });

  const hasAny =
    Boolean(state.q.trim() || state.cancer || state.setting || state.claimKind || state.focus !== "all") ||
    hasSecondaryFilters(state);

  const pageStart = shownCount > 0 ? state.offset + 1 : 0;
  const pageEnd = state.offset + shownCount;

  const activeChips: { key: string; label: string; clear: () => void }[] = [];
  if (state.drug)
    activeChips.push({
      key: "drug",
      label: `Drug · ${optionLabel(facets?.drugs, state.drug)}`,
      clear: () => setFilter({ drug: undefined }),
    });
  if (state.target)
    activeChips.push({
      key: "target",
      label: `Target · ${optionLabel(facets?.targets, state.target)}`,
      clear: () => setFilter({ target: undefined }),
    });
  if (state.endpoint)
    activeChips.push({
      key: "endpoint",
      label: `Endpoint · ${optionLabel(facets?.endpoints, state.endpoint)}`,
      clear: () => setFilter({ endpoint: undefined }),
    });
  if (state.subtype)
    activeChips.push({
      key: "subtype",
      label: `Subtype · ${optionLabel(facets?.subtypes, state.subtype)}`,
      clear: () => setFilter({ subtype: undefined }),
    });
  if (state.stage)
    activeChips.push({
      key: "stage",
      label: `Stage · ${state.stage}`,
      clear: () => setFilter({ stage: undefined }),
    });
  if (state.sliceId)
    activeChips.push({
      key: "sliceId",
      label: `Slice · ${state.sliceId}`,
      clear: () => setFilter({ sliceId: undefined }),
    });

  return (
    <section className={"controls" + (compact ? " is-compact" : "")} aria-label="Filter claims">
      <div className="filters">
        <label className="search-wrap">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            aria-label="Search claims, trials, drugs or biomarkers"
            placeholder="Search claims, trials, drugs or biomarkers…"
            value={state.q}
            onChange={e => setFilter({ q: e.target.value })}
          />
          {state.q && (
            <button
              type="button"
              className="icon-clear"
              aria-label="Clear search"
              onClick={() => setFilter({ q: undefined })}
            >
              <X size={14} />
            </button>
          )}
        </label>
        <select
          aria-label="Filter by cancer"
          value={state.cancer}
          onChange={e => setFilter({ cancer: e.target.value || undefined })}
        >
          <option value="">All cancers</option>
          {(facets?.cancers ?? []).map(o => (
            <option key={o.value} value={o.value}>
              {o.label} ({count(o.count)})
            </option>
          ))}
        </select>
        {!compact && (
          <>
            <select
              aria-label="Filter by setting"
              value={state.setting}
              onChange={e => setFilter({ setting: e.target.value || undefined })}
            >
              <option value="">All settings</option>
              {(facets?.settings ?? []).map(o => (
                <option key={o.value} value={o.value}>
                  {o.label} ({count(o.count)})
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by claim kind"
              value={state.claimKind}
              onChange={e => setFilter({ claimKind: e.target.value || undefined })}
            >
              <option value="">All kinds</option>
              {(facets?.claimKinds ?? []).map(o => (
                <option key={o.value} value={o.value}>
                  {o.label} ({count(o.count)})
                </option>
              ))}
            </select>
          </>
        )}
      </div>

      <div className="tools">
        <div className="switch" role="group" aria-label="Evidence focus">
          {FOCUS_MODES.map((m: { id: FocusMode; label: string }) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={state.focus === m.id}
              onClick={() => setFilter({ focus: m.id === "all" ? undefined : m.id })}
            >
              {m.label}
            </button>
          ))}
        </div>
        <div className="tools-right">
          <button
            type="button"
            className={"more-toggle" + (moreOpen || extraCount > 0 ? " is-active" : "")}
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen(v => !v)}
          >
            <SlidersHorizontal size={14} />
            More{extraCount > 0 ? ` · ${extraCount}` : ""}
          </button>
          {hasAny && (
            <button type="button" className="text-action" onClick={clearAll}>
              Clear
            </button>
          )}
          <span className="count-readout">
            {loading
              ? "Searching…"
              : shownCount > 0
                ? `${count(pageStart)}–${count(pageEnd)} of ${count(totalMatched)}${truncated ? "+" : ""}`
                : "0 claims"}
          </span>
        </div>
      </div>

      {moreOpen && (
        <div className="extra-filters">
          {compact && (
            <>
              <select
                aria-label="Filter by setting"
                value={state.setting}
                onChange={e => setFilter({ setting: e.target.value || undefined })}
              >
                <option value="">All settings</option>
                {(facets?.settings ?? []).map(o => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter by claim kind"
                value={state.claimKind}
                onChange={e => setFilter({ claimKind: e.target.value || undefined })}
              >
                <option value="">All kinds</option>
                {(facets?.claimKinds ?? []).map(o => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </>
          )}
          <select
            aria-label="Filter by drug"
            value={state.drug}
            onChange={e => setFilter({ drug: e.target.value || undefined })}
          >
            <option value="">All drugs</option>
            {(facets?.drugs ?? []).map(o => (
              <option key={o.value} value={o.value}>
                {o.label} ({count(o.count)})
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by target"
            value={state.target}
            onChange={e => setFilter({ target: e.target.value || undefined })}
          >
            <option value="">All targets</option>
            {(facets?.targets ?? []).map(o => (
              <option key={o.value} value={o.value}>
                {o.label} ({count(o.count)})
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by endpoint"
            value={state.endpoint}
            onChange={e => setFilter({ endpoint: e.target.value || undefined })}
          >
            <option value="">All endpoints</option>
            {(facets?.endpoints ?? []).map(o => (
              <option key={o.value} value={o.value}>
                {o.label} ({count(o.count)})
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by subtype"
            value={state.subtype}
            onChange={e => setFilter({ subtype: e.target.value || undefined })}
          >
            <option value="">All subtypes</option>
            {(facets?.subtypes ?? []).map(o => (
              <option key={o.value} value={o.value}>
                {o.label} ({count(o.count)})
              </option>
            ))}
          </select>
          <select
            aria-label="Sort claims"
            value={state.sort ?? (state.q.trim() ? "relevance" : "priority")}
            onChange={e => setFilter({ sort: e.target.value })}
          >
            <option value="priority">Sort · Decision-cited first</option>
            <option value="newest">Sort · Newest study</option>
            <option value="relevance">Sort · Search relevance</option>
          </select>
        </div>
      )}

      {activeChips.length > 0 && (
        <div className="active-strip" aria-label="Active secondary filters">
          {activeChips.map(c => (
            <button key={c.key} type="button" className="chip" onClick={c.clear}>
              {c.label}
              <X size={12} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

export function LedgerList({
  items,
  facets,
  loading,
  totalMatched,
  hasMore,
  state,
  currentParams,
  selectedKey,
  compact = false,
  onUpdate,
}: Omit<LedgerProps, "stats" | "truncated" | "onSelect"> & { onSelect?: (row: ClaimRow) => void }) {
  if (loading) {
    return (
      <div className="loading" role="status">
        Reading the claims ledger…
      </div>
    );
  }
  if (!items.length) {
    return (
      <div className="empty" role="status">
        <p>No claims match these filters.</p>
        <button
          type="button"
          className="text-action"
          onClick={() =>
            onUpdate({
              q: undefined,
              cancer: undefined,
              setting: undefined,
              claimKind: undefined,
              focus: undefined,
              drug: undefined,
              target: undefined,
              endpoint: undefined,
              subtype: undefined,
              stage: undefined,
              sliceId: undefined,
              offset: undefined,
              claimId: undefined,
            })
          }
        >
          Reset all filters
        </button>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(totalMatched / EVIDENCE_PAGE_SIZE));
  const currentPage = Math.floor(state.offset / EVIDENCE_PAGE_SIZE) + 1;

  return (
    <>
      <div className={"ledger" + (compact ? " is-compact" : "")} role="list">
        {!compact && (
          <div className="lhead" aria-hidden="true">
            <strong>Claim &amp; primary evidence</strong>
            <span>Standing</span>
          </div>
        )}
        {items.map(row => {
          const standing = claimStanding(row);
          const overline = claimOverline(row, facets);
          const figure = headlineFigure(row);
          const study = primaryStudyCaption(row);
          const isSelected = row.key === selectedKey;
          const rowHref = buildEvidenceUrl(currentParams ?? new URLSearchParams(), {
            claim: row.key,
            claimId: undefined,
            tab: undefined,
          });
          return (
            <article
              key={row.key}
              role="listitem"
              className={"lrow" + (isSelected ? " is-selected" : "")}
              data-claim={row.key}
            >
              <a
                href={rowHref}
                className="lrow-trigger"
                aria-current={isSelected ? "true" : undefined}
              >
                <div className="lrow-main">
                  <div className="lrow-overline">
                    <span>{overline.join(" · ")}</span>
                    {row.inDecision && <em className="cue-decision">Decision</em>}
                  </div>
                  <h2 className="lrow-statement">{row.statement}</h2>
                  {(figure || study) && (
                    <div className="lrow-provenance">
                      {figure && <strong className="lrow-figure">{figure}</strong>}
                      {study && <span className="lrow-study">{study}</span>}
                    </div>
                  )}
                </div>

                <div className="lrow-standing">
                  <span className={"status-mark is-" + standing.tone}>
                    <i aria-hidden="true" />
                    {standing.label}
                  </span>
                  {!compact && <small>{standing.detail}</small>}
                </div>

                {!compact && <ArrowRight className="lrow-arrow" size={16} aria-hidden="true" />}
              </a>
            </article>
          );
        })}
      </div>

      {(state.offset > 0 || hasMore) && (
        <nav className="pager" aria-label="Claims pages">
          <button
            type="button"
            disabled={state.offset <= 0}
            onClick={() => {
              const prev = Math.max(0, state.offset - EVIDENCE_PAGE_SIZE);
              onUpdate({ offset: prev > 0 ? String(prev) : undefined });
              window.scrollTo?.({ top: 0, behavior: "smooth" });
            }}
          >
            <ArrowLeft size={15} /> Previous
          </button>
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={!hasMore}
            onClick={() => {
              onUpdate({ offset: String(state.offset + EVIDENCE_PAGE_SIZE) });
              window.scrollTo?.({ top: 0, behavior: "smooth" });
            }}
          >
            Next <ArrowRight size={15} />
          </button>
        </nav>
      )}
    </>
  );
}
