import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery } from "convex/react";
import {
  Activity,
  ArrowRight,
  Atom,
  BookOpen,
  Building2,
  Calendar,
  ChevronDown,
  Compass,
  Cpu,
  Crosshair,
  Database,
  Dna,
  FileText,
  Filter,
  FlaskConical,
  GitBranch,
  Landmark,
  Layers,
  Lightbulb,
  Link2,
  ListChecks,
  Map as MapIcon,
  Newspaper,
  Pill,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { api, type Entity, type Sort, type Stats } from "../api";
import { count, label } from "../format";
import {
  ENTITY_SIDEBAR_GROUPS,
  PAYLOAD_FAMILY_TERMS,
  countActiveEntityFilters,
  formatTagLabel,
  kindDirectoryConfig,
  kindLabel,
  kindMeta,
  paperTypeDisplay,
  phaseDisplay,
  resolveEntitiesSidebarTab,
  type EntitiesQueryState,
  type QuickSliceOption,
  type SidebarTab,
} from "./entityModel";
import { entitiesHref, entityHref, filterClaimsHref } from "./links";
import { canonicalConvexQuery, normalizeSearchText } from "./landingSearch";
import { useSsrFallback } from "./ssr";
import { AppPanes, PaneEmpty } from "./AppPanes";
import {
  TrialSpecSafetyList,
  UnifiedTrialFilters,
  buildTrialSpecChips,
  useTrialSpecsIndex,
} from "./TrialSpecsExplorer";
import {
  TRIAL_SPEC_ONLY_PARAM_KEYS,
  filterAndCountTrialSpecs,
  hasProtocolSpecFilter,
  parseTrialSpecsParams,
  trialSpecParamsToRecord,
  type TrialSpecIndexPayload,
} from "./trialSpecsModel";
import { InfiniteListFooter, useInfiniteList } from "./useInfiniteList";
import { EntityDossier } from "./EntityDossier";

export const DIRECTORY_PAGE_SIZE = 40;

const KIND_ICONS: Record<string, LucideIcon> = {
  trial: FlaskConical,
  drug: Pill,
  cancer: Activity,
  protocol: ListChecks,
  pairing: Link2,
  payloads: Atom,
  target: Crosshair,
  biomarker: Dna,
  pathway: GitBranch,
  technology: Cpu,
  paper: FileText,
  journal: Newspaper,
  collection: Database,
  term: BookOpen,
  institution: Landmark,
  company: Building2,
  person: Users,
  section: Compass,
  roadmap: MapIcon,
  bottleneck: ShieldAlert,
  idea: Lightbulb,
  year: Calendar,
};

export function KindIcon({ kind, size = 15, className }: { kind: string; size?: number; className?: string }) {
  const Icon = KIND_ICONS[kind] ?? Database;
  return <Icon size={size} className={className} aria-hidden="true" />;
}

export function entityDirectoryQueryArgs(activeKind: string, state: EntitiesQueryState) {
  const isPayloads = activeKind === "payloads";
  const hasSearch = Boolean(state.q.trim());
  const effectiveKind = isPayloads ? "payloads" : activeKind || (hasSearch ? "" : "trial");
  const config = kindDirectoryConfig(effectiveKind);
  const activeSort: Sort = state.sort ?? config.defaultSort;

  if (isPayloads) {
    return {
      isPayloads: true as const,
      trialSpecMode: false as const,
      effectiveKind,
      activeSort,
      payloadArgs: {
        entityIds: PAYLOAD_FAMILY_TERMS.map(p => p.termId),
        kind: "term",
        limit: 30,
      },
      listArgs: "skip" as const,
    };
  }
  const trialSpecMode = effectiveKind === "trial" && Boolean(state.trialSpec && hasProtocolSpecFilter(state.trialSpec));
  if (trialSpecMode) {
    return {
      isPayloads: false as const,
      trialSpecMode: true as const,
      effectiveKind,
      activeSort,
      payloadArgs: "skip" as const,
      listArgs: "skip" as const,
    };
  }
  const canonicalQ = hasSearch ? canonicalConvexQuery(state.q) : "";
  return {
    isPayloads: false as const,
    trialSpecMode: false as const,
    effectiveKind,
    activeSort,
    payloadArgs: "skip" as const,
    listArgs: {
      q: canonicalQ || undefined,
      kind: effectiveKind || undefined,
      hasFullText: state.fullText ? true : undefined,
      hasResults: state.hasResults ? true : undefined,
      onlyConflicts: state.conflicts ? true : undefined,
      phase: effectiveKind === "trial" && state.phase ? state.phase : undefined,
      paperType: effectiveKind === "paper" && state.paperType ? state.paperType : undefined,
      status: state.status || undefined,
      tag: state.tag || undefined,
      sort: hasSearch && !state.sort ? undefined : activeSort,
      cursor: !hasSearch && state.cursor ? state.cursor : undefined,
      limit: DIRECTORY_PAGE_SIZE,
    },
  };
}

function isEvidenceKind(kind: string): boolean {
  return kind === "trial" || kind === "paper";
}

/** List-pane query params, carried into entity links so the list survives opening a record. */
export function entityListParams(state: EntitiesQueryState): Record<string, string | undefined> {
  return {
    q: state.q || undefined,
    sort: state.sort,
    full: state.fullText ? "1" : undefined,
    results: state.hasResults ? "1" : undefined,
    conflicts: state.conflicts ? "1" : undefined,
    phase: state.phase || undefined,
    paperType: state.paperType || undefined,
    status: state.status || undefined,
    tag: state.tag || undefined,
    class: state.payloadClass || undefined,
    ...(state.trialSpec ? trialSpecParamsToRecord(state.trialSpec) : {}),
    sidebar: state.sidebar,
  };
}

/** One line of name, one line of context: the simple list row shared with claims and decisions. */
export function EntityDirectoryRow({
  entity: e,
  showKind,
  href,
  selected = false,
}: {
  entity: Entity;
  showKind: boolean;
  href?: string;
  selected?: boolean;
}) {
  const hasConflicts = e.conflictCount > 0;
  const evidenceKind = isEvidenceKind(e.kind);
  const metric =
    evidenceKind && e.resultCount > 0
      ? `${count(e.resultCount)} ${e.resultCount === 1 ? "result" : "results"}`
      : `${count(e.edgeCount)} ${e.edgeCount === 1 ? "connection" : "connections"}`;
  const tone = hasConflicts
    ? "contested"
    : (evidenceKind && e.resultCount > 0) || (!evidenceKind && e.edgeCount >= 30)
      ? "supported"
      : "neutral";

  const context: string[] = [];
  if (showKind) context.push(kindLabel(e.kind));
  if (e.phase) context.push(phaseDisplay(e.phase));
  if (e.paperType) context.push(paperTypeDisplay(e.paperType));
  if (e.status) context.push(label(e.status));
  if (e.journal) context.push(e.journal);
  if (e.year && e.kind !== "year") context.push(String(e.year));
  if (e.nctId) context.push(e.nctId);
  else if (e.pmid) context.push(`PMID ${e.pmid}`);

  return (
    <article role="listitem" className="plist-item" data-entity={e.entityId}>
      <a
        href={href ?? entityHref(e.entityId, e.kind)}
        className={"plist-row" + (selected ? " is-selected" : "")}
        aria-current={selected ? "true" : undefined}
        title={e.tldr || undefined}
      >
        <span className="plist-title">
          {showKind && <KindIcon kind={e.kind} size={13} className="plist-kind" />}
          {e.name}
        </span>
        <span className="plist-meta">
          <span className={"plist-dot is-" + tone} />
          <span className="plist-standing">{metric}</span>
          {hasConflicts && (
            <span className="plist-conflict">
              {count(e.conflictCount)} {e.conflictCount === 1 ? "conflict" : "conflicts"}
            </span>
          )}
          {context.length > 0 && <span className="plist-context">{context.join(" · ")}</span>}
        </span>
      </a>
    </article>
  );
}

const PAYLOAD_CLASS_FILTERS = [
  { id: "", label: "All classes" },
  { id: "top1", label: "Topoisomerase-I" },
  { id: "tubulin", label: "Tubulin inhibitors" },
  { id: "dna", label: "DNA-damaging" },
] as const;

function matchesPayloadClass(payloadClass: string, filterId: string): boolean {
  if (!filterId) return true;
  const s = payloadClass.toLowerCase();
  if (filterId === "top1") return s.includes("topoisomerase");
  if (filterId === "tubulin") return s.includes("tubulin");
  if (filterId === "dna") return s.includes("dna");
  return true;
}

/** Curated ADC Payloads cross-kind lens combining `claimFacets.payloads` + live payload `term` entities. */
export function PayloadsLensView({
  stats,
  payloadTerms,
  loading,
  classFilter: controlledClassFilter,
  onClassChange,
}: {
  stats: Stats | null;
  payloadTerms: Entity[];
  loading: boolean;
  classFilter?: string;
  onClassChange?: (next: string) => void;
}) {
  const [filter, setFilter] = useState("");
  const [localClassFilter, setLocalClassFilter] = useState("");
  const classFilter = controlledClassFilter !== undefined ? controlledClassFilter : localClassFilter;
  const setClassFilter = (next: string) => {
    if (onClassChange) onClassChange(next);
    else setLocalClassFilter(next);
  };
  const facetCounts = new Map((stats?.claimFacets?.payloads ?? []).map(p => [p.value, p]));
  const termById = new Map(payloadTerms.map(t => [t.entityId, t]));

  const rows = PAYLOAD_FAMILY_TERMS.map(p => {
    const term = termById.get(p.termId);
    const facet = facetCounts.get(p.familyId);
    return {
      ...p,
      term,
      claimCount: facet?.count ?? 0,
    };
  });

  // Also include any dynamic payload families present in `claimFacets.payloads` beyond our core list.
  const known = new Set(PAYLOAD_FAMILY_TERMS.map(p => p.familyId));
  for (const f of stats?.claimFacets?.payloads ?? []) {
    if (known.has(f.value)) continue;
    rows.push({
      familyId: f.value,
      termId: f.value,
      label: f.label,
      payloadClass: "ADC payload family",
      exampleDrugs: [],
      term: termById.get(f.value),
      claimCount: f.count,
    });
  }

  const qNorm = normalizeSearchText(filter);
  const visible = rows.filter(r => {
    if (!matchesPayloadClass(r.payloadClass, classFilter)) return false;
    if (!qNorm) return true;
    const hay = normalizeSearchText([r.label, r.payloadClass, r.term?.tldr ?? "", r.exampleDrugs.join(" ")].join(" "));
    return hay.includes(qNorm);
  });

  const hasFilter = Boolean(filter.trim() || classFilter);

  return (
    <div className="payloads-lens">
      <div className="ent-blurb-bar">
        <p>
          ADC payloads link three live Convex sources: normalized claim families, glossary chemistry records (with
          scoped membrane, transporter and DAR observations), and conjugate drug records.
        </p>
      </div>

      <section className="ent-sticky-head" aria-label="Filter ADC payloads">
        <div className="ent-head-top">
          <div className="ent-head-title-wrap">
            <KindIcon kind="payloads" size={20} className="ent-head-icon" />
            <h1>ADC payloads &amp; chemistry</h1>
            <span className="ent-head-count">
              {count(visible.length)} {visible.length === 1 ? "family" : "families"}
            </span>
          </div>
          {hasFilter && (
            <button
              type="button"
              className="text-action"
              onClick={() => {
                setFilter("");
                setClassFilter("");
              }}
            >
              Clear
            </button>
          )}
        </div>

        <div className="ent-head-controls">
          <label className="search-wrap">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              data-search-input="true"
              aria-label="Filter ADC payloads"
              placeholder="Filter payloads by name, class, or ADC…"
              value={filter}
              onChange={e => setFilter(e.target.value)}
            />
            {filter ? (
              <button
                type="button"
                className="icon-clear"
                aria-label="Clear payload filter"
                onClick={() => setFilter("")}
              >
                <X size={14} />
              </button>
            ) : (
              <kbd className="ent-kbd" aria-hidden="true">
                /
              </kbd>
            )}
          </label>
        </div>

        <div className="ent-slice-strip" role="group" aria-label="Payload mechanism classes">
          <span className="ent-slice-label">Mechanism</span>
          {PAYLOAD_CLASS_FILTERS.map(opt => {
            const active = classFilter === opt.id;
            return (
              <button
                key={opt.id || "all"}
                type="button"
                className={"ent-slice-pill" + (active ? " is-active" : "")}
                aria-pressed={active}
                onClick={() => setClassFilter(opt.id)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="lhead ent-list-head ent-payload-head" aria-hidden="true">
          <strong>Payload family &amp; chemistry profile</strong>
          <span>Ledger claims</span>
        </div>
      </section>

      {loading && !payloadTerms.length ? (
        <div className="loading" role="status">
          Loading payload profiles…
        </div>
      ) : !visible.length ? (
        <div className="empty" role="status">
          <p>
            No payload families match
            {filter.trim() ? ` “${filter.trim()}”` : " these filters"}.
          </p>
          {hasFilter && (
            <button
              type="button"
              className="text-action"
              onClick={() => {
                setFilter("");
                setClassFilter("");
              }}
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="ledger ent-ledger" role="list">
          {visible.map(r => (
            <article key={r.familyId} role="listitem" className="lrow">
              <div className="payload-row-body">
                <div className="lrow-main">
                  <div className="lrow-overline ent-row-overline">
                    <span className="ent-badge ent-badge-type">{r.payloadClass}</span>
                    {r.term && <em className="cue-decision">{count(r.term.edgeCount)} linked records</em>}
                  </div>
                  <h2 className="lrow-statement ent-row-title">
                    {r.term ? (
                      <a href={entityHref(r.term.entityId, "term")} className="entity-inline-title">
                        {r.label}
                      </a>
                    ) : (
                      r.label
                    )}
                  </h2>
                  {r.term?.tldr && (
                    <div className="lrow-provenance ent-row-tldr">
                      <span className="lrow-study">{r.term.tldr}</span>
                    </div>
                  )}
                  <div className="payload-row-links">
                    {r.term && (
                      <a className="u-link" href={entityHref(r.term.entityId, "term")}>
                        Chemistry profile <ArrowRight size={13} />
                      </a>
                    )}
                    {r.exampleDrugs.slice(0, 4).map(drugId => (
                      <a key={drugId} className="entity-mini-pill" href={entityHref(drugId, "drug")}>
                        {label(drugId)}
                      </a>
                    ))}
                  </div>
                </div>

                <div className="lrow-standing ent-row-standing">
                  {r.claimCount > 0 ? (
                    <a className="u-link" href={filterClaimsHref({ payload: r.familyId })}>
                      {count(r.claimCount)} {r.claimCount === 1 ? "claim" : "claims"} <ArrowRight size={13} />
                    </a>
                  ) : (
                    <span className="status-mark is-neutral">
                      <i aria-hidden="true" />
                      Reference term
                    </span>
                  )}
                  <small className="ent-id-mono">{r.familyId}</small>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

const MOBILE_QUICK_KINDS = [
  "trial",
  "paper",
  "drug",
  "cancer",
  "target",
  "biomarker",
  "institution",
  "payloads",
] as const;

function useKindCounts(stats: Stats | null) {
  const countMap = new Map((stats?.entityCounts ?? []).map(c => [c.kind, c.count]));
  const payloadFamilyCount = new Set([
    ...PAYLOAD_FAMILY_TERMS.map(p => p.familyId),
    ...(stats?.claimFacets?.payloads ?? []).map(p => p.value),
  ]).size;
  return (k: string): number | undefined => (k === "payloads" ? payloadFamilyCount : countMap.get(k));
}

/** Kind switcher and drawer shown in place of the sidebar on narrow screens. */
export function EntityKindMobileNav({
  stats,
  activeKind,
  mobileOpen,
  onToggleMobile,
  onSelectKind,
  filters,
  sidebarTab,
  onSidebarTabChange,
  activeFilterCount = 0,
  kindSubtitle,
  showQuickStrip = true,
}: {
  stats: Stats | null;
  activeKind: string;
  mobileOpen: boolean;
  onToggleMobile: () => void;
  onSelectKind: () => void;
  filters?: ReactNode;
  sidebarTab?: SidebarTab;
  onSidebarTabChange?: (tab: SidebarTab) => void;
  activeFilterCount?: number;
  kindSubtitle?: string;
  showQuickStrip?: boolean;
}) {
  const countFor = useKindCounts(stats);
  const activeCount = activeKind ? countFor(activeKind) : stats?.totalEntities;
  const [localTab, setLocalTab] = useState<SidebarTab>(filters ? "filters" : "types");
  const currentTab: SidebarTab = sidebarTab ?? localTab;
  const setTab = (next: SidebarTab) => {
    if (onSidebarTabChange) onSidebarTabChange(next);
    else setLocalTab(next);
  };

  const openOrToggleTab = (target: SidebarTab) => {
    if (mobileOpen && currentTab === target) {
      onToggleMobile();
    } else {
      setTab(target);
      if (!mobileOpen) onToggleMobile();
    }
  };

  return (
    <>
      {/* Mobile compact kind switcher + tabbed filters/types drawer */}
      <div className="ent-mobile-nav">
        <div className="ent-mobile-bar">
          <div className="ent-mobile-current">
            <KindIcon kind={activeKind || "trial"} size={16} />
            <strong>{activeKind ? kindLabel(activeKind, true) : "All 21 kinds"}</strong>
            {kindSubtitle ? (
              <span className="ent-mobile-count">{kindSubtitle}</span>
            ) : (
              activeCount != null && <span className="ent-mobile-count">{count(activeCount)}</span>
            )}
          </div>
          {filters !== undefined ? (
            <div className="ent-mobile-actions">
              <button
                type="button"
                className={
                  "ent-mobile-toggle" +
                  (mobileOpen && currentTab === "filters" ? " is-open" : "") +
                  (activeFilterCount > 0 ? " has-active" : "")
                }
                aria-expanded={mobileOpen && currentTab === "filters"}
                aria-controls="ent-mobile-drawer"
                onClick={() => openOrToggleTab("filters")}
              >
                <Filter size={13} aria-hidden="true" />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="ent-tab-badge" aria-label={`${activeFilterCount} active`}>
                    {activeFilterCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                className={"ent-mobile-toggle" + (mobileOpen && currentTab === "types" ? " is-open" : "")}
                aria-expanded={mobileOpen && currentTab === "types"}
                aria-controls="ent-mobile-drawer"
                onClick={() => openOrToggleTab("types")}
              >
                <Layers size={13} aria-hidden="true" />
                <span>Types</span>
                <ChevronDown size={13} className="ent-mobile-chev" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className={"ent-mobile-toggle" + (mobileOpen ? " is-open" : "")}
              aria-expanded={mobileOpen}
              aria-controls="ent-mobile-drawer"
              onClick={onToggleMobile}
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
              All kinds
              <ChevronDown size={14} className="ent-mobile-chev" aria-hidden="true" />
            </button>
          )}
        </div>

        {showQuickStrip && (
          <div className="ent-mobile-strip" role="navigation" aria-label="Quick entity kinds">
            {MOBILE_QUICK_KINDS.map(k => {
              const active = activeKind === k;
              const n = countFor(k);
              return (
                <a
                  key={k}
                  href={entitiesHref(k)}
                  className={"ent-mobile-pill" + (active ? " is-active" : "")}
                  aria-current={active ? "page" : undefined}
                  onClick={onSelectKind}
                >
                  <KindIcon kind={k} size={13} />
                  <span>{k === "payloads" ? "Payloads" : kindLabel(k, true)}</span>
                  {n != null && <small>{count(n)}</small>}
                </a>
              );
            })}
          </div>
        )}

        {mobileOpen && (
          <div id="ent-mobile-drawer" className="ent-mobile-drawer">
            {filters !== undefined && currentTab === "filters" ? (
              <div className="ent-mobile-filters">{filters}</div>
            ) : (
              <nav aria-label="All 21 entity kinds and ADC Payloads">
                {ENTITY_SIDEBAR_GROUPS.map(group => (
                  <div key={group.id} className="ent-drawer-group">
                    <div className="ent-sidebar-group-label">{group.label}</div>
                    <div className="ent-drawer-grid">
                      {group.kinds.map(k => {
                        const active = activeKind === k;
                        const n = countFor(k);
                        return (
                          <a
                            key={k}
                            href={entitiesHref(k)}
                            className={"ent-kind-link" + (active ? " is-active" : "")}
                            aria-current={active ? "page" : undefined}
                            onClick={onSelectKind}
                          >
                            <KindIcon kind={k} size={14} className="ent-kind-icon" />
                            <span className="ent-kind-name">{kindLabel(k, true)}</span>
                            {n != null && <span className="ent-kind-count">{count(n)}</span>}
                          </a>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </nav>
            )}
          </div>
        )}
      </div>
    </>
  );
}

/** Sidebar pane of the entities workspace: tabbed between active-type filters and all entity types. */
export function EntityKindNav({
  stats,
  activeKind,
  filters,
  sidebarTab,
  onSidebarTabChange,
  activeFilterCount = 0,
  kindSubtitle,
}: {
  stats: Stats | null;
  activeKind: string;
  /** Filters for the active kind, shown in the Filters tab. */
  filters?: ReactNode;
  /** Controlled active tab ("filters" | "types"). */
  sidebarTab?: SidebarTab;
  onSidebarTabChange?: (tab: SidebarTab) => void;
  /** Number of active structured filters for the badge on the Filters tab. */
  activeFilterCount?: number;
  /** Optional subtitle beside the active kind (e.g. "Protocol specs" on /trials). */
  kindSubtitle?: string;
}) {
  const countFor = useKindCounts(stats);
  const [localTab, setLocalTab] = useState<SidebarTab>(filters !== undefined ? "filters" : "types");
  const hasTabs = filters !== undefined;
  const currentTab: SidebarTab = hasTabs ? (sidebarTab ?? localTab) : "types";
  const selectTab = (next: SidebarTab) => {
    if (onSidebarTabChange) onSidebarTabChange(next);
    else setLocalTab(next);
  };

  const activeCount = activeKind ? countFor(activeKind) : stats?.totalEntities;

  const kindListNav = (
    <nav className="ent-sidebar-nav" aria-label="Browse by entity kind">
      {ENTITY_SIDEBAR_GROUPS.map(group => (
        <div key={group.id} className="ent-sidebar-group">
          <div className="ent-sidebar-group-label">{group.label}</div>
          <div className="ent-sidebar-list">
            {group.kinds.map(k => {
              const active = activeKind === k;
              const n = countFor(k);
              return (
                <a
                  key={k}
                  href={entitiesHref(k)}
                  className={"ent-kind-link" + (active ? " is-active" : "") + (k === "payloads" ? " is-lens" : "")}
                  aria-current={active ? "page" : undefined}
                >
                  <KindIcon kind={k} size={15} className="ent-kind-icon" />
                  <span className="ent-kind-name">{kindLabel(k, true)}</span>
                  {n != null && <span className="ent-kind-count">{count(n)}</span>}
                </a>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <>
      <div className="pane-sidebar-head">
        <div className="pane-sidebar-kicker">Entities</div>
        <div className="pane-sidebar-current">
          <KindIcon kind={activeKind || "trial"} size={14} className="ent-kind-icon" />
          <strong>{activeKind ? kindLabel(activeKind, true) : "All entities"}</strong>
          {kindSubtitle ? (
            <span className="pane-sidebar-sub">{kindSubtitle}</span>
          ) : (
            activeCount != null && <span className="pane-sidebar-sub">{count(activeCount)}</span>
          )}
        </div>
        <div className="pane-sidebar-total">
          {stats ? `${count(stats.totalEntities)} records · 21 kinds` : "21 structured kinds"}
        </div>
      </div>

      {hasTabs ? (
        <>
          <div
            className="ent-sidebar-tabs"
            role="tablist"
            aria-label="Sidebar view"
            onKeyDown={e => {
              if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                e.preventDefault();
                selectTab(currentTab === "filters" ? "types" : "filters");
              }
            }}
          >
            <button
              id="ent-tab-filters"
              type="button"
              role="tab"
              aria-selected={currentTab === "filters"}
              aria-controls="ent-panel-filters"
              tabIndex={currentTab === "filters" ? 0 : -1}
              className={"ent-sidebar-tab" + (currentTab === "filters" ? " is-active" : "")}
              onClick={() => selectTab("filters")}
            >
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="ent-tab-badge" aria-label={`${activeFilterCount} active`}>
                  {activeFilterCount}
                </span>
              )}
            </button>
            <button
              id="ent-tab-types"
              type="button"
              role="tab"
              aria-selected={currentTab === "types"}
              aria-controls="ent-panel-types"
              tabIndex={currentTab === "types" ? 0 : -1}
              className={"ent-sidebar-tab" + (currentTab === "types" ? " is-active" : "")}
              onClick={() => selectTab("types")}
            >
              <span>Entity types</span>
            </button>
          </div>

          <div
            id="ent-panel-filters"
            role="tabpanel"
            aria-labelledby="ent-tab-filters"
            className="ent-sidebar-panel"
            hidden={currentTab !== "filters"}
          >
            {filters}
          </div>

          <div
            id="ent-panel-types"
            role="tabpanel"
            aria-labelledby="ent-tab-types"
            className="ent-sidebar-panel"
            hidden={currentTab !== "types"}
          >
            {kindListNav}
          </div>
        </>
      ) : (
        kindListNav
      )}
    </>
  );
}

export function EntityKindSidebar(props: {
  stats: Stats | null;
  activeKind: string;
  mobileOpen: boolean;
  onToggleMobile: () => void;
  onSelectKind: () => void;
}) {
  return (
    <>
      <EntityKindMobileNav {...props} />
      <EntityKindNav stats={props.stats} activeKind={props.activeKind} />
    </>
  );
}

export interface EntitiesDirectoryProps {
  stats: Stats | null;
  activeKind: string;
  /** The open record, shown in the detail pane. */
  entityId?: string;
  state: EntitiesQueryState;
  onNavigate: (dest: string, replace?: boolean) => void;
  /** Optional preloaded static trial-specs index (for SSR / tests). */
  initialTrialSpecsIndex?: TrialSpecIndexPayload | null;
}

type EntityPage = { items: Entity[]; mode: string; continueCursor?: string | null; isDone?: boolean };

const entityItems = (page: EntityPage) => page.items;
const entityKey = (entity: Entity) => entity.entityId;
const entityCursor = (page: EntityPage) => (page.mode === "browse" && !page.isDone ? page.continueCursor || null : null);

export function EntitiesDirectory({
  stats,
  activeKind,
  entityId = "",
  state,
  onNavigate,
  initialTrialSpecsIndex,
}: EntitiesDirectoryProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [draftQ, setDraftQ] = useState(state.q);
  const [trialSpecVisibleCount, setTrialSpecVisibleCount] = useState(50);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setDraftQ(state.q);
  }, [state.q]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const countMap = useMemo(() => new Map((stats?.entityCounts ?? []).map(c => [c.kind, c.count])), [stats]);
  const hasSearch = Boolean(state.q.trim());
  const { isPayloads, trialSpecMode, effectiveKind, activeSort, payloadArgs, listArgs } = entityDirectoryQueryArgs(
    activeKind,
    state,
  );
  const config = kindDirectoryConfig(effectiveKind);

  const isTrialKind = effectiveKind === "trial";
  const { index: trialSpecsIndex, error: trialSpecsError } = useTrialSpecsIndex(isTrialKind, initialTrialSpecsIndex);
  const trialSpecState = useMemo(() => {
    const base = state.trialSpec ?? parseTrialSpecsParams(new URLSearchParams());
    return {
      ...base,
      q: state.q,
      phase: state.phase,
      status: state.status,
    };
  }, [state.trialSpec, state.q, state.phase, state.status]);
  const trialSpecResult = useMemo(() => {
    if (!isTrialKind || !trialSpecsIndex) return null;
    return filterAndCountTrialSpecs(trialSpecsIndex.entries, trialSpecState, trialSpecsIndex.cancerLabels);
  }, [isTrialKind, trialSpecsIndex, trialSpecState]);

  const trialSpecFilterKey = JSON.stringify(trialSpecState);
  useEffect(() => {
    setTrialSpecVisibleCount(50);
  }, [trialSpecFilterKey]);

  const livePayloadData = useQuery(api.searchEntities, payloadArgs);
  const payloadData = useSsrFallback(livePayloadData, "searchEntities", payloadArgs);

  const liveFirstPage = useQuery(api.searchEntities, listArgs);
  const firstPage = useSsrFallback(liveFirstPage, "searchEntities", listArgs);

  const useNextPage = (cursor: string | null) =>
    useQuery(api.searchEntities, listArgs !== "skip" && cursor ? { ...listArgs, cursor } : "skip");
  const more = useInfiniteList<EntityPage, Entity>({
    queryKey: listArgs === "skip" || isPayloads ? null : JSON.stringify(listArgs),
    firstPage,
    itemsOf: entityItems,
    keyOf: entityKey,
    nextCursor: entityCursor,
    useNextPage,
  });
  const { items } = more;

  const activeMeta = effectiveKind && !isPayloads ? kindMeta(effectiveKind) : undefined;
  const activeKindTotal = effectiveKind && !isPayloads ? countMap.get(effectiveKind) : stats?.totalEntities;

  const updateDirectory = (
    changes: Record<string, string | undefined> & {
      kind?: string;
      sidebar?: SidebarTab;
    },
    replace = false,
  ) => {
    const nextKind = changes.kind !== undefined ? changes.kind : activeKind;
    const kindChanged = changes.kind !== undefined && changes.kind !== activeKind;

    const currentSpecParams = state.trialSpec ? trialSpecParamsToRecord(state.trialSpec) : {};
    const nextSpecParams: Record<string, string | undefined> = {};
    let setsProtocolSpecParam = false;
    for (const key of TRIAL_SPEC_ONLY_PARAM_KEYS) {
      const val = key in changes ? changes[key] : kindChanged ? undefined : currentSpecParams[key];
      nextSpecParams[key] = val;
      if (key in changes && val) setsProtocolSpecParam = true;
    }

    const params: Record<string, string | undefined> = {
      q: "q" in changes ? changes.q : state.q || undefined,
      sort: "sort" in changes ? changes.sort : kindChanged ? undefined : state.sort,
      full:
        "full" in changes
          ? changes.full
          : kindChanged || setsProtocolSpecParam
            ? undefined
            : state.fullText
              ? "1"
              : undefined,
      results:
        "results" in changes
          ? changes.results
          : kindChanged || setsProtocolSpecParam
            ? undefined
            : state.hasResults
              ? "1"
              : undefined,
      conflicts:
        "conflicts" in changes
          ? changes.conflicts
          : kindChanged || setsProtocolSpecParam
            ? undefined
            : state.conflicts
              ? "1"
              : undefined,
      phase: "phase" in changes ? changes.phase : kindChanged ? undefined : state.phase || undefined,
      paperType: "paperType" in changes ? changes.paperType : kindChanged ? undefined : state.paperType || undefined,
      status: "status" in changes ? changes.status : kindChanged ? undefined : state.status || undefined,
      tag: "tag" in changes ? changes.tag : kindChanged ? undefined : state.tag || undefined,
      class: "class" in changes ? changes.class : kindChanged ? undefined : state.payloadClass || undefined,
      ...nextSpecParams,
      sidebar: "sidebar" in changes ? changes.sidebar : kindChanged ? undefined : state.sidebar,
      cursor: "cursor" in changes ? changes.cursor : undefined,
    };
    const dest =
      entityId && !kindChanged
        ? entityHref(entityId, activeKind || undefined, {
            ...params,
            cursor: undefined,
            tab: state.tab || undefined,
          })
        : entitiesHref(nextKind, params);
    onNavigate(dest, replace);
  };

  const resetAllFilters = () => {
    const clearSpec: Record<string, undefined> = {};
    for (const k of TRIAL_SPEC_ONLY_PARAM_KEYS) clearSpec[k] = undefined;
    updateDirectory({
      q: undefined,
      full: undefined,
      results: undefined,
      conflicts: undefined,
      phase: undefined,
      paperType: undefined,
      status: undefined,
      tag: undefined,
      class: undefined,
      ...clearSpec,
      cursor: undefined,
    });
  };

  const toggleTrialEvidence = (key: "results" | "full" | "conflicts") => {
    const isCurrentlyOn =
      (key === "results" && state.hasResults) ||
      (key === "full" && state.fullText) ||
      (key === "conflicts" && state.conflicts);
    const clearSpec: Record<string, undefined> = {};
    if (!isCurrentlyOn) {
      for (const k of TRIAL_SPEC_ONLY_PARAM_KEYS) clearSpec[k] = undefined;
    }
    updateDirectory({
      ...clearSpec,
      [key]: isCurrentlyOn ? undefined : "1",
      cursor: undefined,
    });
  };

  const activeFilterCount = countActiveEntityFilters(state, effectiveKind);

  const hasFilters = Boolean(
    state.q.trim() ||
    activeFilterCount > 0,
  );

  const isSliceActive = (slice: QuickSliceOption): boolean => {
    if (slice.facet === "phase") return state.phase === slice.value;
    if (slice.facet === "paperType") return state.paperType === slice.value;
    if (slice.facet === "status") return state.status === slice.value;
    return state.tag === slice.value;
  };

  const hasActivePrimarySlice = config.quickSlices.some(isSliceActive);

  const toggleSlice = (slice: QuickSliceOption) => {
    const active = isSliceActive(slice);
    const val = active ? undefined : slice.value;
    if (slice.facet === "phase") updateDirectory({ phase: val, cursor: undefined });
    else if (slice.facet === "paperType") updateDirectory({ paperType: val, cursor: undefined });
    else if (slice.facet === "status") updateDirectory({ status: val, cursor: undefined });
    else updateDirectory({ tag: val, cursor: undefined });
  };

  const clearPrimarySlice = () => {
    const first = config.quickSlices[0];
    if (!first) return;
    if (first.facet === "phase") updateDirectory({ phase: undefined, cursor: undefined });
    else if (first.facet === "paperType") updateDirectory({ paperType: undefined, cursor: undefined });
    else if (first.facet === "status") updateDirectory({ status: undefined, cursor: undefined });
    else updateDirectory({ tag: undefined, cursor: undefined });
  };

  // Secondary selects: Trials get Outcome/Status dropdown; Drugs & Technologies get Domain Focus (tag) dropdown.
  const showStatusSelect = effectiveKind === "trial" && config.statusOptions.length > 0;
  const showTagSelect = (effectiveKind === "drug" || effectiveKind === "technology") && config.tagOptions.length > 0;

  const activeChips: { key: string; text: string; onClear: () => void }[] = [];
  if (state.phase) {
    activeChips.push({
      key: "phase",
      text: phaseDisplay(state.phase),
      onClear: () => updateDirectory({ phase: undefined, cursor: undefined }),
    });
  }
  if (state.paperType) {
    activeChips.push({
      key: "paperType",
      text: paperTypeDisplay(state.paperType),
      onClear: () => updateDirectory({ paperType: undefined, cursor: undefined }),
    });
  }
  if (state.status) {
    activeChips.push({
      key: "status",
      text: `Status: ${label(state.status)}`,
      onClear: () => updateDirectory({ status: undefined, cursor: undefined }),
    });
  }
  if (state.tag) {
    activeChips.push({
      key: "tag",
      text: formatTagLabel(state.tag),
      onClear: () => updateDirectory({ tag: undefined, cursor: undefined }),
    });
  }
  if (state.hasResults) {
    activeChips.push({
      key: "results",
      text: "Has results",
      onClear: () => updateDirectory({ results: undefined, cursor: undefined }),
    });
  }
  if (state.fullText) {
    activeChips.push({
      key: "full",
      text: "Full text",
      onClear: () => updateDirectory({ full: undefined, cursor: undefined }),
    });
  }
  if (state.conflicts) {
    activeChips.push({
      key: "conflicts",
      text: "Conflicts only",
      onClear: () => updateDirectory({ conflicts: undefined, cursor: undefined }),
    });
  }
  if (isTrialKind) {
    activeChips.push(
      ...buildTrialSpecChips(trialSpecState, trialSpecsIndex?.cancerLabels ?? {}, changes =>
        updateDirectory({ ...changes, cursor: undefined }),
      ),
    );
  }

  const kindName = effectiveKind ? kindLabel(effectiveKind, true).toLowerCase() : "records";
  const listParams = entityListParams(state);
  const countText = trialSpecMode
    ? trialSpecResult && trialSpecsIndex
      ? `${count(trialSpecResult.items.length)} of ${count(trialSpecsIndex.totalTrialsInCorpus)}`
      : "Loading…"
    : firstPage === undefined
      ? "Loading…"
      : hasSearch
        ? `${count(items.length)} ${items.length === 1 ? "match" : "matches"}`
        : activeKindTotal != null && !hasFilters
          ? `${count(items.length)} of ${count(activeKindTotal)}`
          : `${count(items.length)}${more.canLoadMore ? "+" : ""}`;

  const hasKindFilters =
    isPayloads || config.quickSlices.length > 0 || config.showResultToggles || showStatusSelect || showTagSelect;

  const sidebarTab = resolveEntitiesSidebarTab(state.sidebar, {
    hasFiltersPanel: hasKindFilters,
    activeFilterCount,
    explicitKind: Boolean(activeKind),
  });

  const handleSidebarTabChange = (next: SidebarTab) => {
    const defaultTab = resolveEntitiesSidebarTab(undefined, {
      hasFiltersPanel: hasKindFilters,
      activeFilterCount,
      explicitKind: Boolean(activeKind),
    });
    updateDirectory({ sidebar: next === defaultTab ? undefined : next }, false);
  };

  const kindFiltersTitle = effectiveKind ? `${kindLabel(effectiveKind, true)} filters` : "Entity filters";

  const kindFilters = isTrialKind ? (
    <UnifiedTrialFilters
      specState={trialSpecState}
      evidence={{
        hasResults: state.hasResults,
        fullText: state.fullText,
        conflicts: state.conflicts,
      }}
      index={trialSpecsIndex}
      result={trialSpecResult}
      specMode={trialSpecMode}
      activeFilterCount={activeFilterCount}
      onUpdateSpec={changes => updateDirectory({ ...changes, cursor: undefined }, true)}
      onToggleEvidence={toggleTrialEvidence}
      onReset={resetAllFilters}
    />
  ) : (
    <div className="pane-sidebar-filters" aria-label={`Filter ${kindName}`} role="group">
      <div className="ent-filters-head">
        <h2>{kindFiltersTitle}</h2>
        {activeFilterCount > 0 && (
          <button type="button" className="text-action ts-reset-btn" onClick={resetAllFilters}>
            <RotateCcw size={12} aria-hidden="true" />
            Reset ({activeFilterCount})
          </button>
        )}
      </div>

      {isPayloads ? (
        <div className="ent-sidebar-group">
          <div className="ent-sidebar-group-label">Mechanism</div>
          <div className="ent-sidebar-list" role="group" aria-label="Payload mechanism classes">
            {PAYLOAD_CLASS_FILTERS.map(opt => {
              const active = state.payloadClass === opt.id;
              return (
                <button
                  key={opt.id || "all"}
                  type="button"
                  className={"ent-kind-link" + (active ? " is-active" : "")}
                  aria-pressed={active}
                  onClick={() => updateDirectory({ class: opt.id || undefined, cursor: undefined })}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      ) : hasKindFilters ? (
        <>
          {config.quickSlices.length > 0 && (
            <div className="ent-sidebar-group">
              <div className="ent-sidebar-group-label">{config.sliceLabel ?? "Quick slices"}</div>
              <div className="ent-sidebar-list" role="group" aria-label={config.sliceLabel ?? "Quick slices"}>
                <button
                  type="button"
                  className={"ent-kind-link" + (!hasActivePrimarySlice ? " is-active" : "")}
                  aria-pressed={!hasActivePrimarySlice}
                  onClick={clearPrimarySlice}
                >
                  All
                </button>
                {config.quickSlices.map(slice => {
                  const active = isSliceActive(slice);
                  return (
                    <button
                      key={`${slice.facet}:${slice.value}`}
                      type="button"
                      className={"ent-kind-link" + (active ? " is-active" : "")}
                      aria-pressed={active}
                      onClick={() => toggleSlice(slice)}
                    >
                      {slice.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {showStatusSelect && (
            <label className="ent-sidebar-group claims-facet">
              <span className="ent-sidebar-group-label">Outcome or status</span>
              <select
                aria-label="Filter by outcome or status"
                className={"ent-select" + (state.status ? " is-active" : "")}
                value={state.status}
                onChange={e =>
                  updateDirectory({
                    status: e.target.value || undefined,
                    cursor: undefined,
                  })
                }
              >
                <option value="">All outcomes &amp; statuses</option>
                {config.statusOptions.map(o => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          {showTagSelect && (
            <label className="ent-sidebar-group claims-facet">
              <span className="ent-sidebar-group-label">Category</span>
              <select
                aria-label="Filter by category"
                className={"ent-select" + (state.tag ? " is-active" : "")}
                value={state.tag}
                onChange={e =>
                  updateDirectory({
                    tag: e.target.value || undefined,
                    cursor: undefined,
                  })
                }
              >
                <option value="">All categories</option>
                {config.tagOptions.map(o => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          {config.showResultToggles && (
            <div className="ent-sidebar-group">
              <div className="ent-sidebar-group-label">Evidence</div>
              <div className="ent-sidebar-list" role="group" aria-label="Evidence coverage filters">
                <button
                  type="button"
                  className={"ent-kind-link" + (state.hasResults ? " is-active" : "")}
                  aria-pressed={state.hasResults}
                  onClick={() =>
                    updateDirectory({
                      results: state.hasResults ? undefined : "1",
                      cursor: undefined,
                    })
                  }
                >
                  Has results
                </button>
                <button
                  type="button"
                  className={"ent-kind-link" + (state.fullText ? " is-active" : "")}
                  aria-pressed={state.fullText}
                  onClick={() =>
                    updateDirectory({
                      full: state.fullText ? undefined : "1",
                      cursor: undefined,
                    })
                  }
                >
                  Full text
                </button>
                <button
                  type="button"
                  className={"ent-kind-link" + (state.conflicts ? " is-active" : "")}
                  aria-pressed={state.conflicts}
                  onClick={() =>
                    updateDirectory({
                      conflicts: state.conflicts ? undefined : "1",
                      cursor: undefined,
                    })
                  }
                >
                  Conflicts
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="ent-filters-empty">
          <p>
            No structured filters for {kindName}. Use the search box or sort menu above the list to narrow {kindName}.
          </p>
          <button type="button" className="text-action" onClick={() => handleSidebarTabChange("types")}>
            Browse entity types
          </button>
        </div>
      )}
    </div>
  );

  const sidebar = (
    <EntityKindNav
      stats={stats}
      activeKind={effectiveKind}
      filters={kindFilters}
      sidebarTab={sidebarTab}
      onSidebarTabChange={handleSidebarTabChange}
      activeFilterCount={activeFilterCount}
    />
  );

  const list = isPayloads ? (
    <PayloadsLensView
      stats={stats}
      payloadTerms={payloadData?.items ?? []}
      loading={payloadData === undefined}
      classFilter={state.payloadClass}
      onClassChange={next => updateDirectory({ class: next || undefined, cursor: undefined })}
    />
  ) : (
    <>
      <div className="pane-list-head" role="search" aria-label="Filter and sort entities">
        <div className="pane-list-title">
          <KindIcon kind={effectiveKind || "trial"} size={16} className="ent-head-icon" />
          <h1>{activeMeta ? activeMeta.plural : "All entities"}</h1>
          <span className="pane-list-count" aria-live="polite">
            {countText}
          </span>
          {!trialSpecMode && (
            <select
              aria-label="Sort entities"
              className="pane-list-sort"
              value={hasSearch && !state.sort ? "" : activeSort}
              onChange={e =>
                updateDirectory({
                  sort: e.target.value || undefined,
                  cursor: undefined,
                })
              }
            >
              {hasSearch && <option value="">Relevance</option>}
              {config.sortOptions.map(opt => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          )}
        </div>
        <label className="search-wrap pane-search">
          <Search size={14} aria-hidden="true" />
          <input
            type="search"
            data-search-input="true"
            aria-label={`Search ${activeMeta ? activeMeta.plural.toLowerCase() : "entities"}`}
            placeholder={config.searchPlaceholder}
            value={draftQ}
            onChange={e => {
              const next = e.target.value;
              setDraftQ(next);
              if (debounceRef.current) clearTimeout(debounceRef.current);
              if (!next.trim()) {
                updateDirectory({ q: undefined, cursor: undefined }, true);
                return;
              }
              debounceRef.current = setTimeout(() => {
                updateDirectory({ q: next || undefined, cursor: undefined }, true);
              }, 180);
            }}
            onKeyDown={e => {
              if (e.key === "Enter") {
                if (debounceRef.current) clearTimeout(debounceRef.current);
                updateDirectory({ q: draftQ || undefined, cursor: undefined }, true);
              }
            }}
          />
          {draftQ ? (
            <button
              type="button"
              className="icon-clear"
              aria-label="Clear search"
              onClick={() => {
                if (debounceRef.current) clearTimeout(debounceRef.current);
                setDraftQ("");
                updateDirectory({ q: undefined, cursor: undefined }, true);
              }}
            >
              <X size={14} />
            </button>
          ) : (
            <kbd className="ent-kbd" aria-hidden="true">
              /
            </kbd>
          )}
        </label>
        {hasSearch && effectiveKind && !trialSpecMode && (
          <button
            type="button"
            className="text-action pane-cross-search"
            onClick={() => updateDirectory({ kind: "", cursor: undefined })}
          >
            Search all 21 kinds
          </button>
        )}
        {activeChips.length > 0 && (
          <div className="active-strip" aria-label="Active filters">
            {activeChips.map(chip => (
              <button key={chip.key} type="button" className="chip" onClick={chip.onClear}>
                {chip.text}
                <X size={12} aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>

      {trialSpecMode ? (
        trialSpecsError ? (
          <div className="empty" role="alert">
            <p>Could not load the trial specs index ({trialSpecsError}).</p>
          </div>
        ) : !trialSpecsIndex || !trialSpecResult ? (
          <div className="loading" role="status">
            Loading audited trial protocol specs…
          </div>
        ) : (
          <TrialSpecSafetyList
            index={trialSpecsIndex}
            result={trialSpecResult}
            state={trialSpecState}
            selectedId={entityId || undefined}
            visibleCount={trialSpecVisibleCount}
            onLoadMore={() => setTrialSpecVisibleCount(n => n + 50)}
            onUpdate={changes => updateDirectory({ ...changes, cursor: undefined }, true)}
            onReset={resetAllFilters}
            rowHref={entry => entityHref(entry.id, "trial", listParams)}
          />
        )
      ) : firstPage === undefined ? (
        <div className="loading" role="status">
          Reading {kindName}…
        </div>
      ) : !items.length ? (
        <div className="empty" role="status">
          <p>
            No matching records.{" "}
            {/^NCT\d+$/i.test(state.q.trim())
              ? "Some registry IDs appear only inside trial details — try searching by trial name or acronym."
              : "Try clearing a filter or broadening your search."}
          </p>
          {hasFilters && (
            <button type="button" className="text-action" onClick={resetAllFilters}>
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="plist" role="list">
            {items.map(e => (
              <EntityDirectoryRow
                key={e.entityId}
                entity={e}
                showKind={!effectiveKind}
                href={entityHref(e.entityId, e.kind, listParams)}
                selected={e.entityId === entityId}
              />
            ))}
          </div>

          <InfiniteListFooter
            more={more}
            noun={kindName}
            loaded={`${count(items.length)}${activeKindTotal != null && !hasFilters ? ` of ${count(activeKindTotal)}` : ""} loaded`}
            done={
              <>
                Showing all {count(items.length)}{" "}
                {hasSearch
                  ? items.length === 1
                    ? "search match"
                    : "search matches"
                  : effectiveKind
                    ? kindLabel(effectiveKind, items.length !== 1).toLowerCase()
                    : "records"}
                {activeKindTotal != null && !hasFilters && items.length < activeKindTotal
                  ? ` (of ${count(activeKindTotal)} total)`
                  : ""}
              </>
            }
          />
        </>
      )}
    </>
  );

  return (
    <AppPanes
      sidebarLabel="Entity kinds and filters"
      listLabel={effectiveKind ? `${kindLabel(effectiveKind, true)} directory` : "Entity directory"}
      detailLabel="Selected entity"
      hasDetail={Boolean(entityId)}
      detailKey={entityId}
      sidebar={sidebar}
      mobileNav={
        <EntityKindMobileNav
          stats={stats}
          activeKind={effectiveKind}
          mobileOpen={mobileMenuOpen}
          onToggleMobile={() => setMobileMenuOpen(o => !o)}
          onSelectKind={() => setMobileMenuOpen(false)}
          filters={kindFilters}
          sidebarTab={sidebarTab}
          onSidebarTabChange={handleSidebarTabChange}
          activeFilterCount={activeFilterCount}
        />
      }
      list={list}
      detail={
        isPayloads ? undefined : entityId ? (
          <EntityDossier
            entityId={entityId}
            routeKind={activeKind}
            stats={stats}
            tab={state.tab}
            selectedPmid={state.pmid}
            listParams={listParams}
            onNavigate={onNavigate}
          />
        ) : (
          <PaneEmpty title={`Select ${effectiveKind ? `a ${kindLabel(effectiveKind).toLowerCase()}` : "a record"}`}>
            {activeMeta?.blurb ??
              "Search across all 21 entity kinds by name, acronym, PMID, NCT ID or entity ID. Every record links to extracted results and ledger claims."}
          </PaneEmpty>
        )
      }
    />
  );
}
