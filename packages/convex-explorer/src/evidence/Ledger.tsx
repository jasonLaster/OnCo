import { useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import type { ClaimFacets, ClaimRow, Stats } from "../api";
import { count } from "../format";
import { Combobox } from "./Combobox";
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

type Update = (changes: Record<string, string | undefined>) => void;

const CLEARED_FILTERS: Record<string, undefined> = {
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
};

function hasAnyFilter(state: EvidenceQueryState): boolean {
  return (
    Boolean(state.q.trim() || state.cancer || state.setting || state.claimKind || state.focus !== "all") ||
    hasSecondaryFilters(state)
  );
}

function countReadout(state: EvidenceQueryState, shownCount: number, totalMatched: number, loading: boolean, truncated: boolean) {
  if (loading) return "Searching…";
  if (!shownCount) return "0 claims";
  return `${count(state.offset + 1)}–${count(state.offset + shownCount)} of ${count(totalMatched)}${truncated ? "+" : ""}`;
}

function ActiveChips({ facets, state, setFilter }: { facets?: ClaimFacets | null; state: EvidenceQueryState; setFilter: Update }) {
  const chips: { key: string; label: string }[] = [];
  if (state.drug) chips.push({ key: "drug", label: `Drug · ${optionLabel(facets?.drugs, state.drug)}` });
  if (state.target) chips.push({ key: "target", label: `Target · ${optionLabel(facets?.targets, state.target)}` });
  if (state.endpoint) chips.push({ key: "endpoint", label: `Endpoint · ${optionLabel(facets?.endpoints, state.endpoint)}` });
  if (state.subtype) chips.push({ key: "subtype", label: `Subtype · ${optionLabel(facets?.subtypes, state.subtype)}` });
  if (state.stage) chips.push({ key: "stage", label: `Stage · ${state.stage}` });
  if (state.sliceId) chips.push({ key: "sliceId", label: `Slice · ${state.sliceId}` });
  if (!chips.length) return null;
  return (
    <div className="active-strip" aria-label="Active secondary filters">
      {chips.map(c => (
        <button key={c.key} type="button" className="chip" onClick={() => setFilter({ [c.key]: undefined })}>
          {c.label}
          <X size={12} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

const FACETS = [
  { key: "cancer", label: "Cancer", all: "All cancers", aria: "Filter by cancer", facet: "cancers" },
  { key: "setting", label: "Setting", all: "All settings", aria: "Filter by setting", facet: "settings" },
  { key: "claimKind", label: "Claim kind", all: "All kinds", aria: "Filter by claim kind", facet: "claimKinds" },
  { key: "drug", label: "Drug", all: "All drugs", aria: "Filter by drug", facet: "drugs" },
  { key: "target", label: "Target", all: "All targets", aria: "Filter by target", facet: "targets" },
  { key: "endpoint", label: "Endpoint", all: "All endpoints", aria: "Filter by endpoint", facet: "endpoints" },
  { key: "subtype", label: "Subtype", all: "All subtypes", aria: "Filter by subtype", facet: "subtypes" },
] as const;

type Facet = (typeof FACETS)[number];

function FacetCombobox({ facet: f, facets, state, setFilter }: { facet: Facet; facets?: ClaimFacets | null; state: EvidenceQueryState; setFilter: Update }) {
  return (
    <Combobox
      ariaLabel={f.aria}
      allLabel={f.all}
      className={state[f.key] ? "is-active" : ""}
      value={state[f.key]}
      options={facets?.[f.facet] ?? []}
      onChange={value => setFilter({ [f.key]: value || undefined })}
    />
  );
}

function SidebarFacets(props: { facets?: ClaimFacets | null; state: EvidenceQueryState; setFilter: Update }) {
  return (
    <>
      {FACETS.map(f => (
        <div key={f.key} className="ent-sidebar-group claims-facet">
          <div className="ent-sidebar-group-label">{f.label}</div>
          <FacetCombobox facet={f} {...props} />
        </div>
      ))}
    </>
  );
}

const SORT_OPTIONS = [
  { value: "priority", label: "Sort · Decision-cited first" },
  { value: "newest", label: "Sort · Newest study" },
  { value: "relevance", label: "Sort · Search relevance" },
];

function SortCombobox({ state, setFilter }: { state: EvidenceQueryState; setFilter: Update }) {
  return (
    <Combobox
      ariaLabel="Sort claims"
      searchable={false}
      value={state.sort ?? (state.q.trim() ? "relevance" : "priority")}
      options={SORT_OPTIONS}
      onChange={sort => setFilter({ sort })}
    />
  );
}

/** Claims list laid out like the entities directory: filters in the left sidebar, a drawer on phones. */
export function ClaimsDirectory({
  facets,
  totalClaims,
  state,
  totalMatched,
  shownCount,
  loading,
  truncated,
  onUpdate,
  children,
}: {
  facets?: ClaimFacets | null;
  totalClaims?: number;
  state: EvidenceQueryState;
  totalMatched: number;
  shownCount: number;
  loading: boolean;
  truncated: boolean;
  onUpdate: Update;
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const setFilter: Update = changes => onUpdate({ ...changes, offset: undefined, claimId: undefined });
  const setFocus = (id: FocusMode) => setFilter({ focus: id === "all" ? undefined : id });
  const facetCount = FACETS.filter(f => state[f.key]).length;
  const focusLabel = FOCUS_MODES.find(m => m.id === state.focus)?.label;

  return (
    <div className="workspace-wrap">
      <div className="ent-shell">
        <div className="ent-mobile-nav">
          <div className="ent-mobile-bar">
            <div className="ent-mobile-current">
              <strong>{state.focus === "all" ? "All claims" : focusLabel}</strong>
              {totalClaims != null && state.focus === "all" && (
                <span className="ent-mobile-count">{count(totalClaims)}</span>
              )}
            </div>
            <button
              type="button"
              className={"ent-mobile-toggle" + (mobileOpen ? " is-open" : "")}
              aria-expanded={mobileOpen}
              aria-controls="claims-mobile-filters"
              onClick={() => setMobileOpen(o => !o)}
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
              Filters{facetCount > 0 ? ` · ${facetCount}` : ""}
              <ChevronDown size={14} className="ent-mobile-chev" aria-hidden="true" />
            </button>
          </div>
          <div className="ent-mobile-strip" role="group" aria-label="Evidence focus">
            {FOCUS_MODES.map(m => (
              <button
                key={m.id}
                type="button"
                className={"ent-mobile-pill" + (state.focus === m.id ? " is-active" : "")}
                aria-pressed={state.focus === m.id}
                onClick={() => setFocus(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
          {mobileOpen && (
            <div id="claims-mobile-filters" className="ent-mobile-drawer">
              <SidebarFacets facets={facets} state={state} setFilter={setFilter} />
            </div>
          )}
        </div>

        <aside className="ent-sidebar" aria-label="Claim filters">
          <div className="ent-sidebar-head">
            <div className="ent-sidebar-kicker">Evidence ledger</div>
            {totalClaims != null && <div className="ent-sidebar-total">{count(totalClaims)} structured claims</div>}
          </div>
          <div className="ent-sidebar-group">
            <div className="ent-sidebar-group-label">View</div>
            <div className="ent-sidebar-list" role="group" aria-label="Evidence focus">
              {FOCUS_MODES.map(m => (
                <button
                  key={m.id}
                  type="button"
                  className={"ent-kind-link" + (state.focus === m.id ? " is-active" : "")}
                  aria-pressed={state.focus === m.id}
                  onClick={() => setFocus(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          <SidebarFacets facets={facets} state={state} setFilter={setFilter} />
        </aside>

        <section className="ent-main claims-main" aria-label="Claims ledger">
          <div className="ent-blurb-bar">
            <p>
              Claims and the evidence behind them. Select any claim to inspect its primary clinical estimate,
              verbatim source passage, and open objections.
            </p>
          </div>
          <section className="ent-sticky-head" aria-label="Filter claims">
            <div className="ent-head-top">
              <div className="ent-head-title-wrap">
                <h1>Claims</h1>
                <span className="ent-head-count" aria-live="polite">
                  {countReadout(state, shownCount, totalMatched, loading, truncated)}
                </span>
              </div>
              <div className="ent-head-right">
                {hasAnyFilter(state) && (
                  <button type="button" className="text-action" onClick={() => onUpdate(CLEARED_FILTERS)}>
                    Clear
                  </button>
                )}
                <SortCombobox state={state} setFilter={setFilter} />
              </div>
            </div>
            <div className="ent-head-controls">
              <label className="search-wrap">
                <Search size={15} aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Search claims, trials, drugs or biomarkers"
                  placeholder="Search claims, trials, drugs or biomarkers…"
                  value={state.q}
                  onChange={e => setFilter({ q: e.target.value })}
                />
                {state.q && (
                  <button type="button" className="icon-clear" aria-label="Clear search" onClick={() => setFilter({ q: undefined })}>
                    <X size={14} />
                  </button>
                )}
              </label>
            </div>
            <ActiveChips facets={facets} state={state} setFilter={setFilter} />
          </section>
          {children}
        </section>
      </div>
    </div>
  );
}

/** Stacked controls for the narrow claims rail beside an open claim. */
export function FilterBar({
  facets,
  state,
  totalMatched,
  shownCount,
  loading,
  truncated,
  onUpdate,
}: {
  facets?: ClaimFacets | null;
  state: EvidenceQueryState;
  totalMatched: number;
  shownCount: number;
  loading: boolean;
  truncated: boolean;
  onUpdate: (changes: Record<string, string | undefined>) => void;
}) {
  const extraCount = activeExtraFilterCount(state);
  const [moreOpen, setMoreOpen] = useState(() => hasSecondaryFilters(state));

  const setFilter = (changes: Record<string, string | undefined>) =>
    onUpdate({ ...changes, offset: undefined, claimId: undefined });

  return (
    <section className="controls is-compact" aria-label="Filter claims">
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
        <FacetCombobox facet={FACETS[0]} facets={facets} state={state} setFilter={setFilter} />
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
          {hasAnyFilter(state) && (
            <button type="button" className="text-action" onClick={() => onUpdate(CLEARED_FILTERS)}>
              Clear
            </button>
          )}
          <span className="count-readout">
            {countReadout(state, shownCount, totalMatched, loading, truncated)}
          </span>
        </div>
      </div>

      {moreOpen && (
        <div className="extra-filters">
          {FACETS.slice(1).map(f => (
            <FacetCombobox key={f.key} facet={f} facets={facets} state={state} setFilter={setFilter} />
          ))}
          <SortCombobox state={state} setFilter={setFilter} />
        </div>
      )}

      <ActiveChips facets={facets} state={state} setFilter={setFilter} />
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
