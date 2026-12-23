import { useState } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import type { ClaimFacets, ClaimRow, Stats } from "../api";
import { count } from "../format";
import { Combobox } from "./Combobox";
import {
  EVIDENCE_PAGE_SIZE,
  FOCUS_MODES,
  buildEvidenceUrl,
  claimOverline,
  claimStanding,
  hasSecondaryFilters,
  optionLabel,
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

function countReadout(
  state: EvidenceQueryState,
  shownCount: number,
  totalMatched: number,
  loading: boolean,
  truncated: boolean,
) {
  if (loading) return "Searching…";
  if (!shownCount) return "0 claims";
  return `${count(state.offset + 1)}–${count(state.offset + shownCount)} of ${count(totalMatched)}${truncated ? "+" : ""}`;
}

function ActiveChips({
  facets,
  state,
  setFilter,
}: {
  facets?: ClaimFacets | null;
  state: EvidenceQueryState;
  setFilter: Update;
}) {
  const chips: { key: string; label: string }[] = [];
  if (state.drug)
    chips.push({
      key: "drug",
      label: `Drug · ${optionLabel(facets?.drugs, state.drug)}`,
    });
  if (state.target)
    chips.push({
      key: "target",
      label: `Target · ${optionLabel(facets?.targets, state.target)}`,
    });
  if (state.endpoint)
    chips.push({
      key: "endpoint",
      label: `Endpoint · ${optionLabel(facets?.endpoints, state.endpoint)}`,
    });
  if (state.subtype)
    chips.push({
      key: "subtype",
      label: `Subtype · ${optionLabel(facets?.subtypes, state.subtype)}`,
    });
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
  {
    key: "cancer",
    label: "Cancer",
    all: "All cancers",
    aria: "Filter by cancer",
    facet: "cancers",
  },
  {
    key: "setting",
    label: "Setting",
    all: "All settings",
    aria: "Filter by setting",
    facet: "settings",
  },
  {
    key: "claimKind",
    label: "Claim kind",
    all: "All kinds",
    aria: "Filter by claim kind",
    facet: "claimKinds",
  },
  {
    key: "drug",
    label: "Drug",
    all: "All drugs",
    aria: "Filter by drug",
    facet: "drugs",
  },
  {
    key: "target",
    label: "Target",
    all: "All targets",
    aria: "Filter by target",
    facet: "targets",
  },
  {
    key: "endpoint",
    label: "Endpoint",
    all: "All endpoints",
    aria: "Filter by endpoint",
    facet: "endpoints",
  },
  {
    key: "subtype",
    label: "Subtype",
    all: "All subtypes",
    aria: "Filter by subtype",
    facet: "subtypes",
  },
] as const;

type Facet = (typeof FACETS)[number];

function FacetCombobox({
  facet: f,
  facets,
  state,
  setFilter,
}: {
  facet: Facet;
  facets?: ClaimFacets | null;
  state: EvidenceQueryState;
  setFilter: Update;
}) {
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
  { value: "priority", label: "Decision-cited first" },
  { value: "newest", label: "Newest study" },
  { value: "relevance", label: "Search relevance" },
];

function SortCombobox({
  state,
  setFilter,
  className,
}: {
  state: EvidenceQueryState;
  setFilter: Update;
  className?: string;
}) {
  return (
    <Combobox
      ariaLabel="Sort claims"
      searchable={false}
      className={className}
      value={state.sort ?? (state.q.trim() ? "relevance" : "priority")}
      options={SORT_OPTIONS}
      onChange={sort => setFilter({ sort })}
    />
  );
}

function FocusButtons({
  state,
  className,
  onFocus,
}: {
  state: EvidenceQueryState;
  className: string;
  onFocus: (id: FocusMode) => void;
}) {
  return (
    <>
      {FOCUS_MODES.map(m => (
        <button
          key={m.id}
          type="button"
          className={className + (state.focus === m.id ? " is-active" : "")}
          aria-pressed={state.focus === m.id}
          onClick={() => onFocus(m.id)}
        >
          {m.label}
        </button>
      ))}
    </>
  );
}

function filterSetter(onUpdate: Update): Update {
  return changes => onUpdate({ ...changes, offset: undefined, claimId: undefined });
}

/** Left pane of the claims workspace: views and every facet filter. */
export function ClaimsSidebar({
  facets,
  totalClaims,
  state,
  onUpdate,
}: {
  facets?: ClaimFacets | null;
  totalClaims?: number;
  state: EvidenceQueryState;
  onUpdate: Update;
}) {
  const setFilter = filterSetter(onUpdate);
  return (
    <>
      <div className="pane-sidebar-head">
        <div className="pane-sidebar-kicker">Evidence ledger</div>
        {totalClaims != null && <div className="pane-sidebar-total">{count(totalClaims)} structured claims</div>}
      </div>
      <div className="ent-sidebar-group">
        <div className="ent-sidebar-group-label">View</div>
        <div className="ent-sidebar-list" role="group" aria-label="Evidence focus">
          <FocusButtons
            state={state}
            className="ent-kind-link"
            onFocus={id => setFilter({ focus: id === "all" ? undefined : id })}
          />
        </div>
      </div>
      <SidebarFacets facets={facets} state={state} setFilter={setFilter} />
      {hasAnyFilter(state) && (
        <button type="button" className="text-action pane-sidebar-clear" onClick={() => onUpdate(CLEARED_FILTERS)}>
          Clear all filters
        </button>
      )}
    </>
  );
}

/** Focus pills and a filter drawer, shown in place of the sidebar on narrow screens. */
export function ClaimsMobileNav({
  facets,
  totalClaims,
  state,
  onUpdate,
}: {
  facets?: ClaimFacets | null;
  totalClaims?: number;
  state: EvidenceQueryState;
  onUpdate: Update;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const setFilter = filterSetter(onUpdate);
  const facetCount = FACETS.filter(f => state[f.key]).length;
  const focusLabel = FOCUS_MODES.find(m => m.id === state.focus)?.label;
  return (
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
        <FocusButtons
          state={state}
          className="ent-mobile-pill"
          onFocus={id => setFilter({ focus: id === "all" ? undefined : id })}
        />
      </div>
      {mobileOpen && (
        <div id="claims-mobile-filters" className="ent-mobile-drawer">
          <SidebarFacets facets={facets} state={state} setFilter={setFilter} />
        </div>
      )}
    </div>
  );
}

/** Sticky head of the claims list pane: title, count, sort, search and active chips. */
export function ClaimsListHead({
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
  onUpdate: Update;
}) {
  const setFilter = filterSetter(onUpdate);
  return (
    <div className="pane-list-head" role="search" aria-label="Filter claims">
      <div className="pane-list-title">
        <h1>Claims</h1>
        <span className="pane-list-count" aria-live="polite">
          {countReadout(state, shownCount, totalMatched, loading, truncated)}
        </span>
        <SortCombobox state={state} setFilter={setFilter} className="pane-list-sort" />
      </div>
      <label className="search-wrap pane-search">
        <Search size={14} aria-hidden="true" />
        <input
          type="search"
          aria-label="Search claims, trials, drugs or biomarkers"
          placeholder="Search claims, trials, drugs…"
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
      <ActiveChips facets={facets} state={state} setFilter={setFilter} />
    </div>
  );
}

function scrollListTop() {
  if (typeof document === "undefined") return;
  const pane = document.querySelector(".app-pane-list");
  if (pane && pane.scrollHeight > pane.clientHeight) pane.scrollTo?.({ top: 0, behavior: "smooth" });
  else window.scrollTo?.({ top: 0, behavior: "smooth" });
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
  onUpdate,
}: Omit<LedgerProps, "stats" | "truncated" | "onSelect"> & {
  onSelect?: (row: ClaimRow) => void;
}) {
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
      <div className="plist" role="list">
        {items.map(row => {
          const standing = claimStanding(row);
          const context = claimOverline(row, facets).slice(0, 2);
          const isSelected = row.key === selectedKey;
          const rowHref = buildEvidenceUrl(currentParams ?? new URLSearchParams(), {
            claim: row.key,
            claimId: undefined,
            tab: undefined,
          });
          return (
            <article key={row.key} role="listitem" className="plist-item" data-claim={row.key}>
              <a
                href={rowHref}
                className={"plist-row" + (isSelected ? " is-selected" : "")}
                aria-current={isSelected ? "true" : undefined}
                data-selected={isSelected ? "true" : undefined}
              >
                <span className="plist-title">{row.statement}</span>
                <span className="plist-meta">
                  <span className={"plist-dot is-" + standing.tone} title={standing.detail} />
                  <span className="plist-standing">{standing.label}</span>
                  {context.length > 0 && <span className="plist-context">{context.join(" · ")}</span>}
                  {row.inDecision && <em className="plist-cue">Decision</em>}
                </span>
              </a>
            </article>
          );
        })}
      </div>

      {(state.offset > 0 || hasMore) && (
        <nav className="pager pane-pager" aria-label="Claims pages">
          <button
            type="button"
            disabled={state.offset <= 0}
            onClick={() => {
              const prev = Math.max(0, state.offset - EVIDENCE_PAGE_SIZE);
              onUpdate({ offset: prev > 0 ? String(prev) : undefined });
              scrollListTop();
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
              scrollListTop();
            }}
          >
            Next <ArrowRight size={15} />
          </button>
        </nav>
      )}
    </>
  );
}
