import {
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useQuery } from "convex/react";
import { makeFunctionReference } from "convex/server";
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Atom,
  BarChart3,
  BookMarked,
  BookOpen,
  Boxes,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  CornerDownLeft,
  Crosshair,
  Dna,
  FileCheck2,
  FileText,
  FlaskConical,
  GitBranch,
  GitFork,
  HelpCircle,
  Hospital,
  Layers,
  Library,
  Lightbulb,
  Map as MapIcon,
  Microscope,
  Pill,
  Scale,
  ScanLine,
  ScrollText,
  Search,
  ShieldAlert,
  ShieldCheck,
  Signpost,
  TrendingUp,
  UserRound,
  Waypoints,
  X,
  type LucideIcon,
} from "lucide-react";
import { api, type ClaimRow, type Entity, type Evidence, type OverviewData, type Stats } from "../api";
import { count } from "../format";
import { ClaimsWalkthrough } from "./ClaimsWalkthrough";
import {
  TECHNICAL_WALKTHROUGH_URL,
  WALKTHROUGH_ENDPOINTS,
  buildEntityGrid,
  buildPipelineRows,
  type EvalSuiteSummary,
} from "./landingModel";
import {
  buildPrefetchEntityIdBatches,
  canonicalConvexQuery,
  highlightQuerySegments,
  isDirectIdentifierQuery,
  rankArgumentGraphResults,
  rankEntityResults,
  type ArgumentIconKind,
  type GraphSearchScope,
  type SearchBadge,
  type SearchBadgeIcon,
} from "./landingSearch";
import { entitiesHref, entityHref, filterClaimsHref } from "./links";
import { useSsrFallback } from "./ssr";

const evalsCatalogQuery = makeFunctionReference<"query", Record<string, never>, EvalSuiteSummary[]>("evals:catalog");

const KIND_ICONS: Record<string, LucideIcon> = {
  cancer: Microscope,
  trial: FlaskConical,
  paper: FileText,
  drug: Pill,
  target: Crosshair,
  biomarker: Dna,
  pathway: Waypoints,
  institution: Hospital,
  company: Building2,
  journal: BookMarked,
  person: UserRound,
  technology: Atom,
  term: BookOpen,
  year: Calendar,
  roadmap: MapIcon,
  collection: Library,
  idea: Lightbulb,
  protocol: ScrollText,
  pairing: GitFork,
  section: Signpost,
  bottleneck: ScanLine,
};

const ARGUMENT_ICONS: Record<ArgumentIconKind, LucideIcon> = {
  decision: Scale,
  "claim-effect": TrendingUp,
  "claim-translation": ArrowLeftRight,
  "claim-safety": ShieldAlert,
  "claim-absence": HelpCircle,
  "claim-prognosis": Activity,
  "claim-practice": ClipboardCheck,
  "claim-rate": BarChart3,
  claim: FileCheck2,
  "evidence-effect": BarChart3,
  "evidence-safety": AlertTriangle,
  "evidence-rate": BarChart3,
  evidence: FlaskConical,
  "facet-cancer": Microscope,
  "facet-drug": Pill,
  "facet-target": Crosshair,
  facet: Layers,
};

const BADGE_ICONS: Record<SearchBadgeIcon, LucideIcon> = {
  check: CheckCircle2,
  conflict: AlertTriangle,
  shield: ShieldCheck,
  branch: GitBranch,
  flask: FlaskConical,
  layers: Layers,
  doc: FileText,
};

const ENTITY_QUICK_LINKS: readonly { label: string; href: string }[] = [
  { label: "Triple-negative breast cancer", href: entityHref("tnbc", "cancer") },
  { label: "CREATE-X", href: entityHref("create-x", "trial") },
  { label: "Trastuzumab deruxtecan", href: entityHref("trastuzumab-deruxtecan", "drug") },
  { label: "TROP2", href: entityHref("trop2", "target") },
];

const GRAPH_QUICK_LINKS: readonly { label: string; href: string }[] = [
  { label: "Residual TNBC capecitabine", href: filterClaimsHref({ q: "capecitabine", cancer: "breast-cancer" }) },
  { label: "In clinical decisions", href: filterClaimsHref({ focus: "decisions" }) },
  { label: "Contested claims", href: filterClaimsHref({ focus: "contested" }) },
  { label: "Translation assumptions", href: filterClaimsHref({ focus: "transfer" }) },
];

function useDebounced(value: string, ms = 110): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

function entityIconTone(kind: string): string {
  if (kind === "cancer") return "is-cancer";
  if (kind === "drug") return "is-drug";
  if (kind === "target" || kind === "biomarker" || kind === "pathway") return "is-target";
  if (kind === "trial") return "is-trial";
  if (kind === "paper") return "is-paper";
  if (kind === "technology" || kind === "section") return "is-tech";
  return "is-neutral";
}

function HighlightedTitle({ text, query }: { text: string; query: string }) {
  const segments = useMemo(() => highlightQuerySegments(text, query), [text, query]);
  return (
    <strong className="land-hit-title">
      {segments.map((seg, i) =>
        seg.match ? (
          <mark key={i} className="land-hit-mark">
            {seg.text}
          </mark>
        ) : (
          <span key={i}>{seg.text}</span>
        ),
      )}
    </strong>
  );
}

function HitBadge({ badge }: { badge: SearchBadge }) {
  const BadgeIcon = badge.icon ? BADGE_ICONS[badge.icon] : null;
  return (
    <span className={`land-hit-badge is-${badge.tone}`}>
      {BadgeIcon && <BadgeIcon size={11.5} strokeWidth={2.1} aria-hidden="true" />}
      <span>{badge.label}</span>
    </span>
  );
}

function EntitySearchBox({
  stats,
  onNavigate,
}: {
  stats: Stats | null;
  onNavigate: (to: string) => void;
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const entityCacheRef = useRef<Map<string, Entity>>(new Map());
  const listboxId = useId();

  // Warm client cache with top foundational cancers, drugs, and targets/modalities for 0ms fuzzy matching
  const prefetchBatches = useMemo(() => buildPrefetchEntityIdBatches(stats), [stats]);
  const prefetchedCancers = useQuery(
    api.searchEntities,
    prefetchBatches.cancers.length ? { entityIds: prefetchBatches.cancers } : "skip",
  );
  const prefetchedDrugs = useQuery(
    api.searchEntities,
    prefetchBatches.drugs.length ? { entityIds: prefetchBatches.drugs } : "skip",
  );
  const prefetchedTargets = useQuery(
    api.searchEntities,
    prefetchBatches.targets.length ? { entityIds: prefetchBatches.targets } : "skip",
  );

  const rawQuery = q.trim();
  const deferredQuery = useDeferredValue(rawQuery);
  const debounced = useDebounced(rawQuery, 110);
  const activeQuery = debounced.length >= 2 ? debounced : "";
  const convexQ = activeQuery ? canonicalConvexQuery(activeQuery) : "";
  const isExactId = activeQuery ? isDirectIdentifierQuery(activeQuery) : false;

  // Parallel live Convex searches across general corpus + high-signal foundational kinds
  const liveAll = useQuery(
    api.searchEntities,
    convexQ ? { q: convexQ, limit: 24 } : "skip",
  );
  const liveCancers = useQuery(
    api.searchEntities,
    convexQ && !isExactId ? { q: convexQ, kind: "cancer", limit: 12 } : "skip",
  );
  const liveDrugs = useQuery(
    api.searchEntities,
    convexQ && !isExactId ? { q: convexQ, kind: "drug", limit: 8 } : "skip",
  );
  const liveTargets = useQuery(
    api.searchEntities,
    convexQ && !isExactId ? { q: convexQ, kind: "target", limit: 8 } : "skip",
  );

  // Merge newly received entities into the bounded session cache
  useEffect(() => {
    const cache = entityCacheRef.current;
    const addBatch = (items?: readonly Entity[]) => {
      if (!items) return;
      for (const item of items) {
        cache.set(item.entityId, item);
      }
      if (cache.size > 450) {
        const overflow = cache.size - 450;
        let removed = 0;
        for (const key of cache.keys()) {
          cache.delete(key);
          removed++;
          if (removed >= overflow) break;
        }
      }
    };
    addBatch(prefetchedCancers?.items);
    addBatch(prefetchedDrugs?.items);
    addBatch(prefetchedTargets?.items);
    addBatch(liveAll?.items);
    addBatch(liveCancers?.items);
    addBatch(liveDrugs?.items);
    addBatch(liveTargets?.items);
  }, [prefetchedCancers, prefetchedDrugs, prefetchedTargets, liveAll, liveCancers, liveDrugs, liveTargets]);

  const { hits, livePending } = useMemo(() => {
    if (deferredQuery.length < 1) return { hits: [], livePending: false };

    const candidates: Entity[] = [];
    const liveIds = new Set<string>();
    const pushList = (items: readonly Entity[] | undefined, isLive: boolean) => {
      if (!items) return;
      for (const e of items) {
        candidates.push(e);
        if (isLive) liveIds.add(e.entityId);
      }
    };

    // Live hits first so they take precedence during dedupe, then prefetched & cached entities
    if (deferredQuery.length >= 2) {
      pushList(liveCancers?.items, true);
      pushList(liveTargets?.items, true);
      pushList(liveDrugs?.items, true);
      pushList(liveAll?.items, true);
    }
    pushList(prefetchedCancers?.items, false);
    pushList(prefetchedDrugs?.items, false);
    pushList(prefetchedTargets?.items, false);
    for (const cached of entityCacheRef.current.values()) {
      candidates.push(cached);
    }

    const pending =
      rawQuery.length >= 2 &&
      (rawQuery !== debounced ||
        (Boolean(convexQ) &&
          (liveAll === undefined ||
            (!isExactId && (liveCancers === undefined || liveDrugs === undefined || liveTargets === undefined)))));

    return {
      hits: rankEntityResults(deferredQuery, candidates, { liveEntityIds: liveIds, limit: 8 }),
      livePending: pending,
    };
  }, [
    deferredQuery,
    rawQuery,
    debounced,
    convexQ,
    isExactId,
    liveAll,
    liveCancers,
    liveDrugs,
    liveTargets,
    prefetchedCancers,
    prefetchedDrugs,
    prefetchedTargets,
  ]);

  const seeAllHref = entitiesHref("", { q: rawQuery });
  const footerIndex = hits.length;

  useEffect(() => {
    setActiveIndex(prev => (prev > hits.length ? hits.length : prev));
  }, [hits.length]);

  useEffect(() => {
    if (activeIndex >= 0 && listRef.current) {
      const el = listRef.current.querySelector<HTMLElement>(`[data-opt-index="${activeIndex}"]`);
      el?.scrollIntoView({ block: "nearest" });
    }
  }, [activeIndex]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const navigateToActive = (index: number) => {
    setOpen(false);
    setActiveIndex(-1);
    if (index >= 0 && index < hits.length && hits[index]) {
      onNavigate(hits[index]!.href);
    } else {
      onNavigate(rawQuery ? seeAllHref : entitiesHref());
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (open && activeIndex >= 0) {
      navigateToActive(activeIndex);
      return;
    }
    setOpen(false);
    setActiveIndex(-1);
    onNavigate(rawQuery ? seeAllHref : entitiesHref());
  };

  const onContainerKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        setOpen(false);
        setActiveIndex(-1);
        inputRef.current?.focus();
      }
      return;
    }
    if (rawQuery.length < 1) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(0);
        return;
      }
      setActiveIndex(prev => (prev < footerIndex ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(footerIndex);
        return;
      }
      if (activeIndex <= 0) {
        setActiveIndex(-1);
        inputRef.current?.focus();
      } else {
        setActiveIndex(prev => prev - 1);
      }
    } else if (e.key === "Enter" && open && activeIndex >= 0) {
      e.preventDefault();
      navigateToActive(activeIndex);
    }
  };

  const showMenu = open && rawQuery.length >= 1 && (rawQuery.length >= 2 || hits.length > 0);
  const activeOptionId =
    showMenu && activeIndex >= 0
      ? activeIndex < hits.length
        ? `${listboxId}-opt-${activeIndex}`
        : `${listboxId}-opt-all`
      : undefined;

  return (
    <div className="land-search-block" ref={wrapRef}>
      <div className="land-search-anchor" onKeyDown={onContainerKeyDown}>
        <form className="land-search-form" onSubmit={submit} role="search" aria-label="Search oncology entities">
          <label className="land-search-field">
            <Search size={18} className="land-search-icon" aria-hidden="true" />
            <input
              ref={inputRef}
              type="text"
              inputMode="search"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              data-search-input="true"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={showMenu}
              aria-controls={showMenu ? listboxId : undefined}
              aria-activedescendant={activeOptionId}
              value={q}
              onFocus={() => setOpen(true)}
              onChange={e => {
                setQ(e.target.value);
                setOpen(true);
                setActiveIndex(-1);
              }}
              placeholder="Search cancers, drugs, targets, trials, papers, PMID or NCT…"
              aria-label="Search cancers, drugs, targets, trials, papers, PMID or NCT"
            />
            {q && (
              <button
                type="button"
                className="icon-clear"
                aria-label="Clear entity search"
                onClick={() => {
                  setQ("");
                  setOpen(false);
                  setActiveIndex(-1);
                  inputRef.current?.focus();
                }}
              >
                <X size={15} />
              </button>
            )}
          </label>
          <button type="submit" className="land-search-btn">
            Search <ArrowRight size={15} aria-hidden="true" />
          </button>
        </form>

        {showMenu && (
          <div
            ref={listRef}
            id={listboxId}
            className={"land-dropdown" + (livePending ? " is-syncing" : "")}
            role="listbox"
            aria-label="Matching entities"
          >
            <div className="land-dropdown-progress" aria-hidden="true" />
            {hits.length === 0 && livePending ? (
              <div className="land-dropdown-status">Searching knowledge graph…</div>
            ) : hits.length === 0 ? (
              <div className="land-dropdown-status">No entities matched “{rawQuery}”.</div>
            ) : (
              <>
                <div className="land-dropdown-bar">
                  <span>Knowledge graph matches</span>
                  <span className="land-kbd-hints" aria-hidden="true">
                    <kbd className="land-kbd">↑↓</kbd> navigate
                    <kbd className="land-kbd">↵</kbd> open
                    <kbd className="land-kbd">esc</kbd> close
                  </span>
                </div>
                {hits.map((hit, idx) => {
                  const Icon = KIND_ICONS[hit.kind] ?? Boxes;
                  const isActive = idx === activeIndex;
                  const tone = entityIconTone(hit.kind);
                  return (
                    <a
                      key={hit.entityId}
                      id={`${listboxId}-opt-${idx}`}
                      data-opt-index={idx}
                      role="option"
                      aria-selected={isActive}
                      href={hit.href}
                      className={"land-dropdown-item" + (isActive ? " is-active" : "")}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        setOpen(false);
                        setActiveIndex(-1);
                      }}
                    >
                      <span className="land-dropdown-main">
                        <span className="land-hit-top">
                          <span className={`land-hit-kind ${tone}`}>
                            <Icon size={13} strokeWidth={2.1} aria-hidden="true" />
                            <span>{hit.kindLabel}</span>
                          </span>
                          {hit.badges.slice(0, 2).map(b => (
                            <HitBadge key={b.label} badge={b} />
                          ))}
                          {hit.meta.length > 0 && (
                            <span className="land-hit-meta">{hit.meta.join(" · ")}</span>
                          )}
                        </span>
                        <HighlightedTitle text={hit.title} query={rawQuery} />
                        {hit.description && <small className="land-hit-desc">{hit.description}</small>}
                      </span>
                      <span className="land-dropdown-action" aria-hidden="true">
                        {isActive ? <CornerDownLeft size={14} /> : <ArrowRight size={14} />}
                      </span>
                    </a>
                  );
                })}
              </>
            )}
            <a
              id={`${listboxId}-opt-all`}
              data-opt-index={footerIndex}
              role="option"
              aria-selected={activeIndex === footerIndex}
              href={seeAllHref}
              className={"land-dropdown-all" + (activeIndex === footerIndex ? " is-active" : "")}
              onMouseEnter={() => setActiveIndex(footerIndex)}
              onClick={() => {
                setOpen(false);
                setActiveIndex(-1);
              }}
            >
              <span>See all matches for “{rawQuery}”</span>
              <ArrowRight size={13} aria-hidden="true" />
            </a>
          </div>
        )}
      </div>

      <div className="land-quick-row">
        <span className="land-quick-label">Try:</span>
        {ENTITY_QUICK_LINKS.map(item => (
          <a key={item.href} href={item.href} className="land-chip">
            {item.label}
          </a>
        ))}
      </div>
    </div>
  );
}

function ArgumentGraphSearchBox({
  stats,
  onNavigate,
}: {
  stats: Stats | null;
  onNavigate: (to: string) => void;
}) {
  const [scope, setScope] = useState<GraphSearchScope>("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const claimCacheRef = useRef<Map<string, ClaimRow>>(new Map());
  const evidenceCacheRef = useRef<Map<string, Evidence>>(new Map());
  const listboxId = useId();

  const rawQuery = q.trim();
  const deferredQuery = useDeferredValue(rawQuery);
  const debounced = useDebounced(rawQuery, 110);
  const activeQuery = debounced.length >= 2 ? debounced : "";
  const convexQ = activeQuery ? canonicalConvexQuery(activeQuery) : "";

  const wantsClaims = scope === "all" || scope === "claims";
  const wantsEvidence = scope === "all" || scope === "evidence";

  const searchClaims = useQuery(
    api.searchClaims,
    convexQ && wantsClaims ? { q: convexQ, sort: "priority", limit: 16 } : "skip",
  );
  const searchEvidence = useQuery(
    api.searchEvidence,
    convexQ && wantsEvidence ? { q: convexQ, kind: "paper-result", limit: 14 } : "skip",
  );

  // Cache live claims and evidence rows so refinements & backspacing feel immediate
  useEffect(() => {
    if (searchClaims?.items) {
      const cache = claimCacheRef.current;
      for (const row of searchClaims.items) cache.set(row.key, row);
      if (cache.size > 200) {
        const overflow = cache.size - 200;
        let removed = 0;
        for (const key of cache.keys()) {
          cache.delete(key);
          removed++;
          if (removed >= overflow) break;
        }
      }
    }
  }, [searchClaims]);

  useEffect(() => {
    if (searchEvidence?.items) {
      const cache = evidenceCacheRef.current;
      for (const row of searchEvidence.items) cache.set(`${row.kind}:${row.key}`, row);
      if (cache.size > 160) {
        const overflow = cache.size - 160;
        let removed = 0;
        for (const key of cache.keys()) {
          cache.delete(key);
          removed++;
          if (removed >= overflow) break;
        }
      }
    }
  }, [searchEvidence]);

  const { hits, livePending } = useMemo(() => {
    if (deferredQuery.length < 1) return { hits: [], livePending: false };

    const claimsPool: ClaimRow[] = [];
    const liveClaimKeys = new Set<string>();
    if (deferredQuery.length >= 2 && searchClaims?.items) {
      for (const row of searchClaims.items) {
        claimsPool.push(row);
        liveClaimKeys.add(row.key);
      }
    }
    for (const cached of claimCacheRef.current.values()) {
      claimsPool.push(cached);
    }

    const evidencePool: Evidence[] = [];
    const liveEvidenceKeys = new Set<string>();
    if (deferredQuery.length >= 2 && searchEvidence?.items) {
      for (const row of searchEvidence.items) {
        evidencePool.push(row);
        liveEvidenceKeys.add(`${row.kind}:${row.key}`);
      }
    }
    for (const cached of evidenceCacheRef.current.values()) {
      evidencePool.push(cached);
    }

    const ranked = rankArgumentGraphResults({
      query: deferredQuery,
      scope,
      slices: stats?.slices ?? [],
      facets: stats?.claimFacets ?? null,
      claims: claimsPool,
      evidence: evidencePool,
      liveClaimKeys,
      liveEvidenceKeys,
      limit: 9,
    });

    const pending =
      rawQuery.length >= 2 &&
      ((wantsClaims && (rawQuery !== debounced || (Boolean(convexQ) && searchClaims === undefined))) ||
        (wantsEvidence && (rawQuery !== debounced || (Boolean(convexQ) && searchEvidence === undefined))));

    return { hits: ranked, livePending: pending };
  }, [
    deferredQuery,
    rawQuery,
    debounced,
    convexQ,
    scope,
    stats,
    searchClaims,
    searchEvidence,
    wantsClaims,
    wantsEvidence,
  ]);

  const seeAllHref =
    scope === "decisions"
      ? rawQuery
        ? filterClaimsHref({ q: rawQuery, focus: "decisions" })
        : "/decisions"
      : filterClaimsHref({ q: rawQuery });
  const footerIndex = hits.length;

  useEffect(() => {
    setActiveIndex(prev => (prev > hits.length ? hits.length : prev));
  }, [hits.length]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [scope]);

  useEffect(() => {
    if (activeIndex >= 0 && listRef.current) {
      const el = listRef.current.querySelector<HTMLElement>(`[data-opt-index="${activeIndex}"]`);
      el?.scrollIntoView({ block: "nearest" });
    }
  }, [activeIndex]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const navigateToActive = (index: number) => {
    setOpen(false);
    setActiveIndex(-1);
    if (index >= 0 && index < hits.length && hits[index]) {
      onNavigate(hits[index]!.href);
    } else {
      onNavigate(seeAllHref);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (open && activeIndex >= 0) {
      navigateToActive(activeIndex);
      return;
    }
    setOpen(false);
    setActiveIndex(-1);
    if (scope === "decisions") {
      const topDecision = hits.find(h => h.category === "decision");
      if (topDecision) onNavigate(topDecision.href);
      else onNavigate(rawQuery ? filterClaimsHref({ q: rawQuery, focus: "decisions" }) : "/decisions");
      return;
    }
    onNavigate(rawQuery ? filterClaimsHref({ q: rawQuery }) : "/claims");
  };

  const onContainerKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        setOpen(false);
        setActiveIndex(-1);
        inputRef.current?.focus();
      }
      return;
    }
    if (rawQuery.length < 1) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(0);
        return;
      }
      setActiveIndex(prev => (prev < footerIndex ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(footerIndex);
        return;
      }
      if (activeIndex <= 0) {
        setActiveIndex(-1);
        inputRef.current?.focus();
      } else {
        setActiveIndex(prev => prev - 1);
      }
    } else if (e.key === "Enter" && open && activeIndex >= 0) {
      e.preventDefault();
      navigateToActive(activeIndex);
    }
  };

  const showMenu = open && rawQuery.length >= 1 && (rawQuery.length >= 2 || hits.length > 0);
  const activeOptionId =
    showMenu && activeIndex >= 0
      ? activeIndex < hits.length
        ? `${listboxId}-opt-${activeIndex}`
        : `${listboxId}-opt-all`
      : undefined;

  const placeholder =
    scope === "decisions"
      ? "Search clinical decisions by cancer or treatment setting…"
      : scope === "evidence"
        ? "Search extracted paper results, estimates, or source conflicts…"
        : "Search decisions, claims, evidence, cohorts, endpoints or drugs…";

  return (
    <div className="land-search-block" ref={wrapRef}>
      <div className="land-scope-bar" role="group" aria-label="Argument graph search scope">
        {(
          [
            ["all", "All graph"],
            ["claims", "Claims"],
            ["decisions", "Decisions"],
            ["evidence", "Evidence"],
          ] as const
        ).map(([id, text]) => (
          <button
            key={id}
            type="button"
            aria-pressed={scope === id}
            onClick={() => {
              setScope(id);
              if (rawQuery.length >= 1) setOpen(true);
              inputRef.current?.focus();
            }}
          >
            {text}
          </button>
        ))}
      </div>

      <div className="land-search-anchor" onKeyDown={onContainerKeyDown}>
        <form
          className="land-search-form"
          onSubmit={submit}
          role="search"
          aria-label="Search claims, decisions, and evidence"
        >
          <label className="land-search-field">
            <Search size={18} className="land-search-icon" aria-hidden="true" />
            <input
              ref={inputRef}
              type="text"
              inputMode="search"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              data-search-input="true"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={showMenu}
              aria-controls={showMenu ? listboxId : undefined}
              aria-activedescendant={activeOptionId}
              value={q}
              onFocus={() => setOpen(true)}
              onChange={e => {
                setQ(e.target.value);
                setOpen(true);
                setActiveIndex(-1);
              }}
              placeholder={placeholder}
              aria-label={placeholder}
            />
            {q && (
              <button
                type="button"
                className="icon-clear"
                aria-label="Clear argument graph search"
                onClick={() => {
                  setQ("");
                  setOpen(false);
                  setActiveIndex(-1);
                  inputRef.current?.focus();
                }}
              >
                <X size={15} />
              </button>
            )}
          </label>
          <button type="submit" className="land-search-btn">
            Explore <ArrowRight size={15} aria-hidden="true" />
          </button>
        </form>

        {showMenu && (
          <div
            ref={listRef}
            id={listboxId}
            className={"land-dropdown" + (livePending ? " is-syncing" : "")}
            role="listbox"
            aria-label="Matching argument graph records"
          >
            <div className="land-dropdown-progress" aria-hidden="true" />
            {hits.length === 0 && livePending ? (
              <div className="land-dropdown-status">Searching argument graph…</div>
            ) : hits.length === 0 ? (
              <div className="land-dropdown-status">No argument-graph records matched “{rawQuery}”.</div>
            ) : (
              <>
                <div className="land-dropdown-bar">
                  <span>
                    {scope === "all"
                      ? "Decisions, claims & evidence"
                      : scope === "decisions"
                        ? "Clinical decisions"
                        : scope === "claims"
                          ? "Claims & topics"
                          : "Extracted evidence"}
                  </span>
                  <span className="land-kbd-hints" aria-hidden="true">
                    <kbd className="land-kbd">↑↓</kbd> navigate
                    <kbd className="land-kbd">↵</kbd> open
                    <kbd className="land-kbd">esc</kbd> close
                  </span>
                </div>
                {hits.map((hit, idx) => {
                  const Icon = ARGUMENT_ICONS[hit.iconKind] ?? FileCheck2;
                  const isActive = idx === activeIndex;
                  const iconTone = `is-${hit.tone}`;
                  return (
                    <a
                      key={hit.id}
                      id={`${listboxId}-opt-${idx}`}
                      data-opt-index={idx}
                      role="option"
                      aria-selected={isActive}
                      href={hit.href}
                      className={"land-dropdown-item" + (isActive ? " is-active" : "")}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        setOpen(false);
                        setActiveIndex(-1);
                      }}
                    >
                      <span className="land-dropdown-main">
                        <span className="land-hit-top">
                          <span className={`land-hit-kind ${iconTone}`}>
                            <Icon size={13} strokeWidth={2.1} aria-hidden="true" />
                            <span>{hit.kindLabel}</span>
                          </span>
                          {hit.badges.slice(0, 2).map(b => (
                            <HitBadge key={b.label} badge={b} />
                          ))}
                        </span>
                        <HighlightedTitle text={hit.title} query={rawQuery} />
                        {hit.description && <small className="land-hit-desc">{hit.description}</small>}
                      </span>
                      <span className="land-dropdown-action" aria-hidden="true">
                        {isActive ? <CornerDownLeft size={14} /> : <ArrowRight size={14} />}
                      </span>
                    </a>
                  );
                })}
              </>
            )}
            <a
              id={`${listboxId}-opt-all`}
              data-opt-index={footerIndex}
              role="option"
              aria-selected={activeIndex === footerIndex}
              href={seeAllHref}
              className={"land-dropdown-all" + (activeIndex === footerIndex ? " is-active" : "")}
              onMouseEnter={() => setActiveIndex(footerIndex)}
              onClick={() => {
                setOpen(false);
                setActiveIndex(-1);
              }}
            >
              <span>
                {scope === "decisions"
                  ? `Browse clinical decisions for “${rawQuery}”`
                  : `Search all claims for “${rawQuery}”`}
              </span>
              <ArrowRight size={13} aria-hidden="true" />
            </a>
          </div>
        )}
      </div>

      <div className="land-quick-row">
        <span className="land-quick-label">Jump to:</span>
        {GRAPH_QUICK_LINKS.map(item => (
          <a key={item.href} href={item.href} className="land-chip">
            {item.label}
          </a>
        ))}
      </div>
    </div>
  );
}

export function LandingPage({
  overview,
  onNavigate,
}: {
  overview: OverviewData | undefined;
  onNavigate: (to: string) => void;
}) {
  const stats = overview?.stats ?? null;
  const liveEvals = useQuery(evalsCatalogQuery, {});
  const evalCatalog = useSsrFallback(liveEvals, "evals:catalog", {});

  const entityGrid = useMemo(() => buildEntityGrid(stats), [stats]);
  const pipelineRows = useMemo(
    () => buildPipelineRows(stats, null, evalCatalog),
    [stats, evalCatalog],
  );

  const publishedSeq = overview?.tip.published ?? stats?.editionSeq ?? null;

  return (
    <div className="landing">
      {/* Section 1: Hero + Entity Search + 21-Kind Corpus Grid */}
      <section className="land-hero" aria-labelledby="land-hero-title">
        <div className="shell">
          <div className="land-hero-top">
            <div className="kicker">
              OnCo
              {publishedSeq != null && (
                <>
                  <span>/</span>
                  Edition #{publishedSeq}
                </>
              )}
              {stats && (
                <>
                  <span>/</span>
                  {count(stats.totalEntities)} records · {count(stats.totalEdges)} links
                </>
              )}
            </div>
            <a
              href="https://github.com/judegomila/OnCo"
              target="_blank"
              rel="noopener noreferrer"
              className="land-hero-github"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.2-3.4-1.2-.4-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5a3.9 3.9 0 0 1 1-2.7 3.6 3.6 0 0 1 .1-2.7s.8-.3 2.8 1a9.5 9.5 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1a3.6 3.6 0 0 1 .1 2.7 3.9 3.9 0 0 1 1 2.7c0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9v2.8c0 .3.2.6.7.5A10 10 0 0 0 12 2Z" />
              </svg>
              <span>GitHub</span>
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          </div>

          <div className="land-hero-copy">
            <h1 id="land-hero-title" className="land-display">
              Total information dominance <em>on cancer</em>
            </h1>
            <p className="land-lede">
              Every cancer, drug, target, trial, and paper in one linked graph, compiled into
              source-verified claims. Built to answer what works, for whom, and where the evidence
              stops.
            </p>
          </div>

          <EntitySearchBox stats={stats} onNavigate={onNavigate} />

          {entityGrid.length > 0 && (
            <ul className="kind-grid" aria-label="Records by entity kind">
              {entityGrid.map(item => {
                const Icon = KIND_ICONS[item.kind] ?? Boxes;
                return (
                  <li key={item.kind}>
                    <a href={item.href} className="kind-tile">
                      <span className="kind-tile-icon" aria-hidden="true">
                        <Icon size={18} />
                      </span>
                      <span className="kind-tile-text">
                        <strong>{count(item.count)}</strong>
                        <span>{item.label}</span>
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Section 2: Claims Engine + Argument Graph Search + Interactive Walkthrough */}
      <section className="land-section land-engine" aria-labelledby="land-engine-title">
        <div className="shell">
          <div className="land-section-head">
            <div className="kicker">Problem statement</div>
            <h2 id="land-engine-title">There is rarely a trial for exactly your situation.</h2>
            <p className="land-lede">
              OnCo builds claims around your situation by translating the closest published trials.
              It writes down every step: who was studied, which outcomes were measured, and what has
              to be assumed to carry the results over to you.
            </p>
            <div className="land-engine-ctas">
              <a
                href={TECHNICAL_WALKTHROUGH_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="land-cta-primary"
              >
                View technical walkthrough <ArrowUpRight size={15} aria-hidden="true" />
              </a>
              <a href={WALKTHROUGH_ENDPOINTS.os.graphHref} className="land-cta-secondary">
                Open interactive graph <ArrowRight size={15} aria-hidden="true" />
              </a>
            </div>
          </div>

          <ArgumentGraphSearchBox stats={stats} onNavigate={onNavigate} />

          <ClaimsWalkthrough />
        </div>
      </section>

      {/* Section 3: User-focused Pipeline Roll-up Table ("From papers to decisions.") */}
      <section className="land-section land-pipeline" aria-labelledby="land-pipeline-title">
        <div className="shell">
          <div className="land-section-head">
            <div className="kicker">What you can inspect</div>
            <h2 id="land-pipeline-title">From papers to decisions.</h2>
            <p className="land-lede">
              Trace any clinical claim back to the trial that produced it, see where studies
              disagree, and check how the evidence holds up on sample patient charts.
            </p>
          </div>

          <div className="pipeline-wrap">
            <table className="pipeline-table">
              <thead>
                <tr>
                  <th scope="col">Layer</th>
                  <th scope="col">What you get</th>
                  <th scope="col">Coverage</th>
                  <th scope="col">Explore</th>
                </tr>
              </thead>
              <tbody>
                {pipelineRows.map(row => (
                  <tr key={row.id} data-stage={row.id}>
                    <th scope="row" className="pl-stage">
                      <span className="pl-step">0{row.step}</span>
                      <strong>{row.title}</strong>
                      <span className="pl-sub">{row.subtitle}</span>
                    </th>
                    <td className="pl-desc">
                      <p>{row.summary}</p>
                      {row.chips && row.chips.length > 0 && (
                        <div className="pl-chips">
                          {row.chips.map(chip =>
                            chip.href ? (
                              <a key={chip.label} href={chip.href} className="pl-chip is-link">
                                <span>{chip.label}</span>
                                {chip.value && <strong>{chip.value}</strong>}
                              </a>
                            ) : (
                              <span key={chip.label} className="pl-chip">
                                {chip.value && <strong>{chip.value}</strong>}
                                <span>{chip.label}</span>
                              </span>
                            ),
                          )}
                        </div>
                      )}
                    </td>
                    <td className="pl-counts">
                      {row.metrics.length > 0 ? (
                        <ul className="pl-metric-list">
                          {row.metrics.map((m, i) => (
                            <li key={i}>
                              <strong>{m.value}</strong>
                              <span>{m.label}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className="pl-loading">Live from Convex…</span>
                      )}
                    </td>
                    <td className="pl-links">
                      <ul>
                        {row.links.map(link => (
                          <li key={link.href + link.label}>
                            <a href={link.href}>
                              {link.label} <ArrowRight size={13} aria-hidden="true" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {stats && (
            <div className="land-provenance">
              <span>
                Live Convex read model ·{" "}
                {publishedSeq != null ? `Published edition #${publishedSeq}` : "Synced"} ·{" "}
                <code>{stats.commit.slice(0, 9)}</code>
              </span>
              <a href="/editions">
                Edition audit trail <ArrowRight size={13} aria-hidden="true" />
              </a>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
