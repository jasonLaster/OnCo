import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  FlaskConical,
  GitBranch,
  Landmark,
  Lightbulb,
  Link2,
  ListChecks,
  Loader2,
  Map as MapIcon,
  Newspaper,
  Pill,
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
  displayEntityTags,
  formatTagLabel,
  kindDirectoryConfig,
  kindLabel,
  kindMeta,
  paperTypeDisplay,
  phaseDisplay,
  statusTone,
  type EntitiesQueryState,
  type QuickSliceOption,
} from "./entityModel";
import { entitiesHref, entityHref, filterClaimsHref } from "./links";
import { useSsrFallback } from "./ssr";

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
      effectiveKind,
      activeSort,
      payloadArgs: { entityIds: PAYLOAD_FAMILY_TERMS.map(p => p.termId), kind: "term", limit: 30 },
      listArgs: "skip" as const,
    };
  }
  return {
    isPayloads: false as const,
    effectiveKind,
    activeSort,
    payloadArgs: "skip" as const,
    listArgs: {
      q: state.q.trim() || undefined,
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

export function EntityDirectoryRow({ entity: e, showKind }: { entity: Entity; showKind: boolean }) {
  const hasConflicts = e.conflictCount > 0;
  const hasResults = e.resultCount > 0;
  const evidenceKind = isEvidenceKind(e.kind);
  const cleanTags = displayEntityTags(e.tags, e.kind, evidenceKind ? 2 : 3);
  const sTone = statusTone(e.status);

  const metaParts: string[] = [];
  if (e.journal) metaParts.push(e.journal);
  if (e.year && e.kind !== "year") metaParts.push(String(e.year));
  if (e.nctId) metaParts.push(e.nctId);
  else if (e.pmid) metaParts.push(`PMID ${e.pmid}`);

  const highConnectivity = !evidenceKind && e.edgeCount >= 30;
  const hasOverline = Boolean(
    showKind || e.phase || e.paperType || e.status || metaParts.length > 0 || e.hasFullText || hasConflicts,
  );

  return (
    <article role="listitem" className="lrow ent-row" data-entity={e.entityId}>
      <a href={entityHref(e.entityId, e.kind)} className="lrow-trigger ent-row-trigger">
        <div className="lrow-main">
          {hasOverline && (
            <div className="lrow-overline ent-row-overline">
              {showKind && (
                <span className="ent-badge ent-badge-kind">
                  <KindIcon kind={e.kind} size={11} />
                  {kindLabel(e.kind)}
                </span>
              )}
              {e.phase && <span className="ent-badge ent-badge-phase">{phaseDisplay(e.phase)}</span>}
              {e.paperType && <span className="ent-badge ent-badge-type">{paperTypeDisplay(e.paperType)}</span>}
              {e.status && (
                <span className={`ent-badge ent-badge-status is-${sTone}`}>{label(e.status)}</span>
              )}
              {metaParts.length > 0 && <span className="ent-meta-text">{metaParts.join(" · ")}</span>}
              {e.hasFullText && <em className="cue-decision">Full text</em>}
              {hasConflicts && (
                <em className="cue-conflict">
                  {count(e.conflictCount)} {e.conflictCount === 1 ? "conflict" : "conflicts"}
                </em>
              )}
            </div>
          )}

          <h2 className="lrow-statement ent-row-title">{e.name}</h2>

          {e.tldr && (
            <div className="lrow-provenance ent-row-tldr">
              <span className="lrow-study">{e.tldr}</span>
            </div>
          )}

          {cleanTags.length > 0 && (
            <div className="ent-row-tags">
              {cleanTags.map(t => (
                <span key={t} className="ent-tag-pill">
                  {formatTagLabel(t)}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="lrow-standing ent-row-standing">
          {evidenceKind ? (
            hasResults ? (
              <>
                <span className={"status-mark " + (hasConflicts ? "is-contested" : "is-supported")}>
                  <i aria-hidden="true" />
                  {count(e.resultCount)} {e.resultCount === 1 ? "result" : "results"}
                </span>
                <small>
                  {count(e.edgeCount)} {e.edgeCount === 1 ? "connection" : "connections"}
                </small>
              </>
            ) : (
              <>
                <span className="status-mark is-neutral">
                  <i aria-hidden="true" />
                  {count(e.edgeCount)} {e.edgeCount === 1 ? "connection" : "connections"}
                </span>
                <small>No extracted results</small>
              </>
            )
          ) : (
            <>
              <span className={"status-mark " + (highConnectivity ? "is-supported" : "is-neutral")}>
                <i aria-hidden="true" />
                {count(e.edgeCount)} {e.edgeCount === 1 ? "connection" : "connections"}
              </span>
              <small className="ent-id-mono">{e.kind === "year" && e.year ? `Year ${e.year}` : e.entityId}</small>
            </>
          )}
        </div>

        <ArrowRight className="lrow-arrow" size={16} aria-hidden="true" />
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
}: {
  stats: Stats | null;
  payloadTerms: Entity[];
  loading: boolean;
}) {
  const [filter, setFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");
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

  const q = filter.trim().toLowerCase();
  const visible = rows.filter(r => {
    if (!matchesPayloadClass(r.payloadClass, classFilter)) return false;
    if (!q) return true;
    return [r.label, r.payloadClass, r.term?.tldr ?? "", r.exampleDrugs.join(" ")].join(" ").toLowerCase().includes(q);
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
              aria-label="Filter ADC payloads"
              placeholder="Filter payloads by name, class, or ADC…"
              value={filter}
              onChange={e => setFilter(e.target.value)}
            />
            {filter && (
              <button
                type="button"
                className="icon-clear"
                aria-label="Clear payload filter"
                onClick={() => setFilter("")}
              >
                <X size={14} />
              </button>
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
          No matching payload families.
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

const MOBILE_QUICK_KINDS = ["trial", "paper", "drug", "cancer", "target", "biomarker", "institution", "payloads"] as const;

export function EntityKindSidebar({
  stats,
  activeKind,
  mobileOpen,
  onToggleMobile,
  onSelectKind,
}: {
  stats: Stats | null;
  activeKind: string;
  mobileOpen: boolean;
  onToggleMobile: () => void;
  onSelectKind: () => void;
}) {
  const countMap = new Map((stats?.entityCounts ?? []).map(c => [c.kind, c.count]));
  const payloadFamilyCount = new Set([
    ...PAYLOAD_FAMILY_TERMS.map(p => p.familyId),
    ...(stats?.claimFacets?.payloads ?? []).map(p => p.value),
  ]).size;

  const countFor = (k: string): number | undefined => {
    if (k === "payloads") return payloadFamilyCount;
    return countMap.get(k);
  };

  const activeCount = activeKind ? countFor(activeKind) : stats?.totalEntities;

  return (
    <>
      {/* Mobile compact kind switcher + collapsible all-kinds drawer */}
      <div className="ent-mobile-nav">
        <div className="ent-mobile-bar">
          <div className="ent-mobile-current">
            <KindIcon kind={activeKind || "trial"} size={16} />
            <strong>{activeKind ? kindLabel(activeKind, true) : "All 21 kinds"}</strong>
            {activeCount != null && <span className="ent-mobile-count">{count(activeCount)}</span>}
          </div>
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
        </div>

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

        {mobileOpen && (
          <nav id="ent-mobile-drawer" className="ent-mobile-drawer" aria-label="All 21 entity kinds and ADC Payloads">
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

      {/* Desktop sticky left sidebar listing all 21 kinds + ADC Payloads */}
      <aside className="ent-sidebar" aria-label="Entity kinds">
        <div className="ent-sidebar-head">
          <div className="ent-sidebar-kicker">Entity Directory</div>
          <div className="ent-sidebar-total">
            {stats ? `${count(stats.totalEntities)} records · 21 kinds` : "21 structured kinds"}
          </div>
        </div>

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
      </aside>
    </>
  );
}

export interface EntitiesDirectoryProps {
  stats: Stats | null;
  activeKind: string;
  state: EntitiesQueryState;
  onNavigate: (dest: string, replace?: boolean) => void;
}

interface InfiniteScrollState {
  key: string;
  extraItems: Entity[];
  pendingCursor: string | null;
  tailCursor: string | null;
  tailDone: boolean;
}

export function EntitiesDirectory({ stats, activeKind, state, onNavigate }: EntitiesDirectoryProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const countMap = useMemo(() => new Map((stats?.entityCounts ?? []).map(c => [c.kind, c.count])), [stats]);
  const hasSearch = Boolean(state.q.trim());
  const { isPayloads, effectiveKind, activeSort, payloadArgs, listArgs } = entityDirectoryQueryArgs(
    activeKind,
    state,
  );
  const config = kindDirectoryConfig(effectiveKind);

  const queryKey = useMemo(() => JSON.stringify(listArgs), [listArgs]);
  const [scrollState, setScrollState] = useState<InfiniteScrollState>(() => ({
    key: queryKey,
    extraItems: [],
    pendingCursor: null,
    tailCursor: null,
    tailDone: false,
  }));

  useEffect(() => {
    setScrollState(prev =>
      prev.key === queryKey
        ? prev
        : {
            key: queryKey,
            extraItems: [],
            pendingCursor: null,
            tailCursor: null,
            tailDone: false,
          },
    );
  }, [queryKey]);

  const livePayloadData = useQuery(api.searchEntities, payloadArgs);
  const payloadData = useSsrFallback(livePayloadData, "searchEntities", payloadArgs);

  const liveFirstPage = useQuery(api.searchEntities, listArgs);
  const firstPage = useSsrFallback(liveFirstPage, "searchEntities", listArgs);

  const activePendingCursor = scrollState.key === queryKey ? scrollState.pendingCursor : null;
  const nextPageArgs =
    listArgs !== "skip" && activePendingCursor
      ? { ...listArgs, cursor: activePendingCursor }
      : ("skip" as const);
  const nextPageData = useQuery(api.searchEntities, nextPageArgs);

  useEffect(() => {
    if (!activePendingCursor || !nextPageData) return;
    setScrollState(prev => {
      if (prev.key !== queryKey || prev.pendingCursor !== activePendingCursor) return prev;
      const seen = new Set<string>([
        ...(firstPage?.items ?? []).map(x => x.entityId),
        ...prev.extraItems.map(x => x.entityId),
      ]);
      const appended = nextPageData.items.filter(x => !seen.has(x.entityId));
      const nextCursor =
        !nextPageData.isDone && nextPageData.continueCursor && nextPageData.continueCursor !== activePendingCursor
          ? nextPageData.continueCursor
          : null;
      return {
        key: queryKey,
        extraItems: appended.length ? [...prev.extraItems, ...appended] : prev.extraItems,
        pendingCursor: null,
        tailCursor: nextCursor,
        tailDone: !nextCursor,
      };
    });
  }, [activePendingCursor, nextPageData, queryKey, firstPage]);

  const items = useMemo(() => {
    const base = firstPage?.items ?? [];
    if (scrollState.key !== queryKey || !scrollState.extraItems.length) return base;
    const seen = new Set(base.map(x => x.entityId));
    const merged = [...base];
    for (const item of scrollState.extraItems) {
      if (!seen.has(item.entityId)) {
        seen.add(item.entityId);
        merged.push(item);
      }
    }
    return merged;
  }, [firstPage, scrollState, queryKey]);

  const hasProgressed = scrollState.key === queryKey && (scrollState.extraItems.length > 0 || scrollState.tailDone);
  const effectiveContinueCursor = hasProgressed
    ? scrollState.tailDone
      ? null
      : scrollState.tailCursor
    : firstPage?.isDone
      ? null
      : (firstPage?.continueCursor ?? null);

  const canLoadMore = !isPayloads && firstPage?.mode === "browse" && Boolean(effectiveContinueCursor);
  const isLoadingMore = Boolean(activePendingCursor);

  const triggerLoadMore = useCallback(() => {
    if (!canLoadMore || isLoadingMore || !effectiveContinueCursor) return;
    setScrollState(prev => ({
      ...(prev.key === queryKey
        ? prev
        : {
            key: queryKey,
            extraItems: [],
            tailCursor: null,
            tailDone: false,
          }),
      pendingCursor: effectiveContinueCursor,
    }));
  }, [canLoadMore, isLoadingMore, effectiveContinueCursor, queryKey]);

  useEffect(() => {
    if (!canLoadMore || isLoadingMore || typeof IntersectionObserver === "undefined") return;
    const node = sentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          triggerLoadMore();
        }
      },
      { rootMargin: "360px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [canLoadMore, isLoadingMore, triggerLoadMore]);

  const activeMeta = effectiveKind && !isPayloads ? kindMeta(effectiveKind) : undefined;
  const activeKindTotal = effectiveKind && !isPayloads ? countMap.get(effectiveKind) : stats?.totalEntities;

  const updateDirectory = (
    changes: Partial<{
      kind: string;
      q: string;
      sort: string;
      full: string;
      results: string;
      conflicts: string;
      phase: string;
      paperType: string;
      status: string;
      tag: string;
      cursor: string;
    }>,
    replace = false,
  ) => {
    const nextKind = changes.kind !== undefined ? changes.kind : activeKind;
    const kindChanged = changes.kind !== undefined && changes.kind !== activeKind;

    const dest = entitiesHref(nextKind, {
      q: "q" in changes ? changes.q : state.q || undefined,
      sort: "sort" in changes ? changes.sort : kindChanged ? undefined : state.sort,
      full: "full" in changes ? changes.full : kindChanged ? undefined : state.fullText ? "1" : undefined,
      results: "results" in changes ? changes.results : kindChanged ? undefined : state.hasResults ? "1" : undefined,
      conflicts:
        "conflicts" in changes ? changes.conflicts : kindChanged ? undefined : state.conflicts ? "1" : undefined,
      phase: "phase" in changes ? changes.phase : kindChanged ? undefined : state.phase || undefined,
      paperType: "paperType" in changes ? changes.paperType : kindChanged ? undefined : state.paperType || undefined,
      status: "status" in changes ? changes.status : kindChanged ? undefined : state.status || undefined,
      tag: "tag" in changes ? changes.tag : kindChanged ? undefined : state.tag || undefined,
      cursor: "cursor" in changes ? changes.cursor : undefined,
    });
    onNavigate(dest, replace);
  };

  const resetAllFilters = () =>
    updateDirectory({
      q: undefined,
      full: undefined,
      results: undefined,
      conflicts: undefined,
      phase: undefined,
      paperType: undefined,
      status: undefined,
      tag: undefined,
      cursor: undefined,
    });

  const hasFilters = Boolean(
    state.q.trim() ||
      state.fullText ||
      state.hasResults ||
      state.conflicts ||
      state.phase ||
      state.paperType ||
      state.status ||
      state.tag,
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
  const showTagSelect =
    (effectiveKind === "drug" || effectiveKind === "technology") && config.tagOptions.length > 0;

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

  return (
    <div className="workspace-wrap">
      <div className="ent-shell">
        <EntityKindSidebar
          stats={stats}
          activeKind={effectiveKind}
          mobileOpen={mobileMenuOpen}
          onToggleMobile={() => setMobileMenuOpen(o => !o)}
          onSelectKind={() => setMobileMenuOpen(false)}
        />

        <section className="ent-main" aria-label={effectiveKind ? `${kindLabel(effectiveKind, true)} directory` : "Entity directory"}>
          {isPayloads ? (
            <PayloadsLensView
              stats={stats}
              payloadTerms={payloadData?.items ?? []}
              loading={payloadData === undefined}
            />
          ) : (
            <>
              <div className="ent-blurb-bar">
                <p>
                  {activeMeta?.blurb ??
                    "Search across all 21 entity kinds by name, acronym, PMID, NCT ID, or entity ID. Every record links to extracted results and ledger claims."}
                </p>
              </div>

              <section className="ent-sticky-head" aria-label="Filter and sort entities">
                <div className="ent-head-top">
                  <div className="ent-head-title-wrap">
                    <KindIcon kind={effectiveKind || "trial"} size={20} className="ent-head-icon" />
                    <h1>{activeMeta ? activeMeta.plural : "All 21 entity kinds"}</h1>
                    <span className="ent-head-count" aria-live="polite">
                      {firstPage === undefined
                        ? "Loading…"
                        : hasSearch
                          ? `${count(items.length)} ${items.length === 1 ? "match" : "matches"}`
                          : activeKindTotal != null && !hasFilters
                            ? `${count(items.length)} of ${count(activeKindTotal)}`
                            : `${count(items.length)} loaded${canLoadMore ? "+" : ""}`}
                    </span>
                  </div>

                  <div className="ent-head-right">
                    {hasFilters && (
                      <button type="button" className="text-action" onClick={resetAllFilters}>
                        Clear
                      </button>
                    )}
                    <label className="ent-sort-wrap">
                      <span className="sr-only">Sort entities</span>
                      <select
                        aria-label="Sort entities"
                        className="ent-select"
                        value={hasSearch && !state.sort ? "" : activeSort}
                        onChange={e => updateDirectory({ sort: e.target.value || undefined, cursor: undefined })}
                      >
                        {hasSearch && <option value="">Sort · Relevance</option>}
                        {config.sortOptions.map(opt => (
                          <option key={opt.value} value={opt.value}>
                            Sort · {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>

                <div className="ent-head-controls">
                  <label className="search-wrap">
                    <Search size={15} aria-hidden="true" />
                    <input
                      type="search"
                      aria-label={`Search ${activeMeta ? activeMeta.plural.toLowerCase() : "entities"}`}
                      placeholder={config.searchPlaceholder}
                      value={state.q}
                      onChange={e => updateDirectory({ q: e.target.value || undefined, cursor: undefined }, true)}
                    />
                    {state.q ? (
                      <button
                        type="button"
                        className="icon-clear"
                        aria-label="Clear search"
                        onClick={() => updateDirectory({ q: undefined, cursor: undefined }, true)}
                      >
                        <X size={14} />
                      </button>
                    ) : (
                      <kbd className="ent-kbd" aria-hidden="true">
                        /
                      </kbd>
                    )}
                  </label>

                  {showStatusSelect && (
                    <select
                      aria-label="Filter by outcome or status"
                      className="ent-select"
                      value={state.status}
                      onChange={e => updateDirectory({ status: e.target.value || undefined, cursor: undefined })}
                    >
                      <option value="">All outcomes &amp; statuses</option>
                      {config.statusOptions.map(o => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  )}

                  {showTagSelect && (
                    <select
                      aria-label="Filter by category"
                      className="ent-select"
                      value={state.tag}
                      onChange={e => updateDirectory({ tag: e.target.value || undefined, cursor: undefined })}
                    >
                      <option value="">All categories</option>
                      {config.tagOptions.map(o => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  )}

                  {hasSearch && effectiveKind && (
                    <button
                      type="button"
                      className="ent-cross-search-btn"
                      onClick={() => updateDirectory({ kind: "", cursor: undefined })}
                    >
                      Search all 21 kinds
                    </button>
                  )}
                </div>

                {(config.quickSlices.length > 0 || config.showResultToggles) && (
                  <div className="ent-facet-bar">
                    {config.quickSlices.length > 0 && (
                      <div className="ent-slice-strip" role="group" aria-label={config.sliceLabel ?? "Quick slices"}>
                        {config.sliceLabel && <span className="ent-slice-label">{config.sliceLabel}</span>}
                        <button
                          type="button"
                          className={"ent-slice-pill" + (!hasActivePrimarySlice ? " is-active" : "")}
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
                              className={"ent-slice-pill" + (active ? " is-active" : "")}
                              aria-pressed={active}
                              onClick={() => toggleSlice(slice)}
                            >
                              {slice.label}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {config.showResultToggles && (
                      <div className="ent-toggle-group" role="group" aria-label="Evidence coverage filters">
                        <button
                          type="button"
                          className={"ent-toggle-chip" + (state.hasResults ? " is-active" : "")}
                          aria-pressed={state.hasResults}
                          onClick={() =>
                            updateDirectory({ results: state.hasResults ? undefined : "1", cursor: undefined })
                          }
                        >
                          Has results
                        </button>
                        <button
                          type="button"
                          className={"ent-toggle-chip" + (state.fullText ? " is-active" : "")}
                          aria-pressed={state.fullText}
                          onClick={() =>
                            updateDirectory({ full: state.fullText ? undefined : "1", cursor: undefined })
                          }
                        >
                          Full text
                        </button>
                        <button
                          type="button"
                          className={"ent-toggle-chip is-rust" + (state.conflicts ? " is-active" : "")}
                          aria-pressed={state.conflicts}
                          onClick={() =>
                            updateDirectory({ conflicts: state.conflicts ? undefined : "1", cursor: undefined })
                          }
                        >
                          Conflicts
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {activeChips.length > 1 && (
                  <div className="ent-active-chips" aria-label="Active filters">
                    {activeChips.map(chip => (
                      <button key={chip.key} type="button" className="chip" onClick={chip.onClear}>
                        {chip.text}
                        <X size={12} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )}

                <div className="lhead ent-list-head" aria-hidden="true">
                  <strong>{config.columns[0]}</strong>
                  <span>{config.columns[1]}</span>
                </div>
              </section>

              {firstPage === undefined ? (
                <div className="loading" role="status">
                  Reading {effectiveKind ? kindLabel(effectiveKind, true).toLowerCase() : "entities"}…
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
                  <div className="ledger ent-ledger" role="list">
                    {items.map(e => (
                      <EntityDirectoryRow key={e.entityId} entity={e} showKind={!effectiveKind} />
                    ))}
                  </div>

                  <div ref={sentinelRef} className="ent-scroll-footer" aria-live="polite">
                    {isLoadingMore ? (
                      <div className="ent-scroll-status" role="status">
                        <Loader2 size={15} className="ent-spin" aria-hidden="true" />
                        Loading more {effectiveKind ? kindLabel(effectiveKind, true).toLowerCase() : "records"}…
                      </div>
                    ) : canLoadMore ? (
                      <button type="button" className="ent-load-more-btn" onClick={triggerLoadMore}>
                        Load more {effectiveKind ? kindLabel(effectiveKind, true).toLowerCase() : "records"}
                        <span className="ent-load-more-meta">
                          {count(items.length)}
                          {activeKindTotal != null && !hasFilters ? ` of ${count(activeKindTotal)}` : ""} loaded
                        </span>
                      </button>
                    ) : (
                      <div className="ent-scroll-done">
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
                      </div>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
