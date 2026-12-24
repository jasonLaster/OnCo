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
import { GettingStarted } from "./GettingStarted";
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
  rankArgumentGraphResults,
  rankEntityResults,
  type ArgumentIconKind,
  type GraphSearchScope,
  type SearchBadge,
  type SearchBadgeIcon,
} from "./landingSearch";
import { decisionHref, entitiesHref, entityHref, filterClaimsHref } from "./links";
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

function useDebounced(value: string, ms = 180): string {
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
  const [interacted, setInteracted] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const entityCacheRef = useRef<Map<string, Entity>>(new Map());
  const listboxId = useId();

  // Defer warming the client cache until the user focuses or types in the search box,
  // consolidated into a single bounded 30-ID batch (zero Convex reads on initial `/` load).
  const prefetchEntityIds = useMemo(() => {
    const batches = buildPrefetchEntityIdBatches(stats);
    const merged: string[] = [];
    const seen = new Set<string>();
    const take = (ids: readonly string[], cap: number) => {
      for (const id of ids) {
        if (merged.length >= 30 || cap <= 0) break;
        if (seen.has(id)) continue;
        seen.add(id);
        merged.push(id);
        cap--;
      }
    };
    take(batches.cancers, 12);
    take(batches.drugs, 10);
    take(batches.targets, 8);
    return merged;
  }, [stats]);
  const prefetchedEntities = useQuery(
    api.searchEntities,
    interacted && prefetchEntityIds.length ? { entityIds: prefetchEntityIds } : "skip",
  );

  const rawQuery = q.trim();
  const deferredQuery = useDeferredValue(rawQuery);
  const debounced = useDebounced(rawQuery, 180);
  const activeQuery = debounced.length >= 2 ? debounced : "";
  const convexQ = activeQuery ? canonicalConvexQuery(activeQuery) : "";

  // Single consolidated live Convex search across all entity kinds (cancers, drugs, targets, trials, papers)
  const liveAll = useQuery(
    api.searchEntities,
    convexQ ? { q: convexQ, limit: 30 } : "skip",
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
    addBatch(prefetchedEntities?.items);
    addBatch(liveAll?.items);
  }, [prefetchedEntities, liveAll]);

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
      pushList(liveAll?.items, true);
    }
    pushList(prefetchedEntities?.items, false);
    for (const cached of entityCacheRef.current.values()) {
      candidates.push(cached);
    }

    const pending =
      rawQuery.length >= 2 &&
      (rawQuery !== debounced || (Boolean(convexQ) && liveAll === undefined));

    return {
      hits: rankEntityResults(deferredQuery, candidates, { liveEntityIds: liveIds, limit: 8 }),
      livePending: pending,
    };
  }, [
    deferredQuery,
    rawQuery,
    debounced,
    convexQ,
    liveAll,
    prefetchedEntities,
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
              onFocus={() => {
                setInteracted(true);
                setOpen(true);
              }}
              onChange={e => {
                setInteracted(true);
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
              <div className="land-dropdown-status">
                No entities matched “{rawQuery}”. Try a trial acronym, drug generic name, NCT ID, or PMID.
              </div>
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
  const debounced = useDebounced(rawQuery, 180);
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

  const { hits, livePending, evidenceIncomplete } = useMemo(() => {
    if (deferredQuery.length < 1) return { hits: [], livePending: false, evidenceIncomplete: false };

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

    // The evidence search read only part of its index when it says so; a short or empty list is then not "no match".
    return { hits: ranked, livePending: pending, evidenceIncomplete: Boolean(searchEvidence?.incomplete) };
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
        ? decisionHref("", undefined, undefined, rawQuery)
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
              <div className="land-dropdown-status">
                No argument-graph records matched “{rawQuery}”.
                {evidenceIncomplete && " The evidence search read only part of its index; narrow the search to be sure."}
              </div>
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
                {evidenceIncomplete && (
                  <div className="land-dropdown-status">
                    The evidence search read only part of its index, so these may not be every match; narrow the search to be sure.
                  </div>
                )}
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
  const problemCounts = useMemo(() => {
    if (!stats) return null;
    const translation =
      stats.claimFacets?.claimKinds?.find(k => k.value === "translation")?.count ?? 0;
    const direct = Math.max(0, stats.totalClaims - translation);
    const papers = stats.entityCounts?.find(c => c.kind === "paper")?.count ?? 0;
    const results = stats.totalPaperResults ?? 0;
    if (direct === 0 || papers === 0) return null;
    return { direct, translation, papers, results };
  }, [stats]);

  return (
    <div className="landing">
      {/* Section 1: Hero + Entity Search + 21-Kind Corpus Grid */}
      <section className="land-hero" aria-labelledby="land-hero-title">
        <div className="land-hero-bg" aria-hidden="true">
          <svg
            className="land-hero-motif"
            viewBox="0 0 680 340"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Subtle curved graph links */}
            <path
              d="M90 238 C 190 238, 225 148, 336 148 C 435 148, 470 86, 588 86"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeOpacity="0.22"
            />
            <path
              d="M148 92 C 235 92, 260 148, 336 148 C 420 148, 468 214, 566 214"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeOpacity="0.18"
            />
            <path
              d="M210 290 C 278 290, 290 148, 336 148"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="4 5"
              strokeOpacity="0.22"
            />
            <path
              d="M336 148 C 402 148, 428 156, 514 156 C 562 156, 594 128, 636 128"
              stroke="currentColor"
              strokeWidth="1"
              strokeOpacity="0.16"
            />
            <path
              d="M446 42 C 492 42, 526 86, 588 86"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="3 4"
              strokeOpacity="0.18"
            />
            {/* Delicate forest-plot interval hairlines */}
            <g stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.1">
              <line x1="468" y1="262" x2="612" y2="262" />
              <line x1="468" y1="258" x2="468" y2="266" />
              <line x1="612" y1="258" x2="612" y2="266" />
              <line x1="504" y1="286" x2="634" y2="286" />
              <line x1="504" y1="282" x2="504" y2="290" />
              <line x1="634" y1="282" x2="634" y2="290" />
              <line x1="556" y1="244" x2="556" y2="306" strokeDasharray="2 3" strokeOpacity="0.22" />
            </g>
            {/* Central and satellite graph nodes */}
            <circle cx="336" cy="148" r="22" stroke="currentColor" strokeOpacity="0.12" strokeWidth="1" />
            <circle cx="336" cy="148" r="7" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.4" />
            <circle cx="588" cy="86" r="14" stroke="currentColor" strokeOpacity="0.12" strokeWidth="1" />
            <circle cx="588" cy="86" r="4.5" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeOpacity="0.42" strokeWidth="1.2" />
            <circle cx="566" cy="214" r="4.5" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeOpacity="0.34" strokeWidth="1.2" />
            <circle cx="514" cy="156" r="3.5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeOpacity="0.34" strokeWidth="1.1" />
            <circle cx="148" cy="92" r="3.5" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.1" />
            <circle cx="90" cy="238" r="3.5" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeOpacity="0.26" strokeWidth="1.1" />
            <circle cx="210" cy="290" r="3" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeOpacity="0.26" strokeWidth="1" />
            <circle cx="446" cy="42" r="3" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1" />
            <circle cx="636" cy="128" r="3" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1" />
            <rect x="525" y="259" width="6" height="6" rx="1" fill="currentColor" fillOpacity="0.28" />
            <rect x="564" y="283" width="6" height="6" rx="1" fill="currentColor" fillOpacity="0.22" />
          </svg>
        </div>

        <div className="shell">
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

          <div className="land-paths" role="navigation" aria-label="Start exploring">
            <a href="/entities/trials" className="land-path-card">
              <span className="land-path-icon" aria-hidden="true">
                <FlaskConical size={18} />
              </span>
              <span className="land-path-body">
                <strong>Browse treatments &amp; trials</strong>
                <span>
                  Filter clinical trials by cancer, phase, and eligibility criteria, or look up drugs.
                </span>
              </span>
              <span className="land-path-meta">
                {stats?.entityCounts?.find(c => c.kind === "trial")?.count
                  ? `${count(stats.entityCounts.find(c => c.kind === "trial")!.count)} trials`
                  : "Trials & drugs"}
                <ArrowRight size={14} aria-hidden="true" />
              </span>
            </a>

            <a href="/decisions" className="land-path-card">
              <span className="land-path-icon" aria-hidden="true">
                <Scale size={18} />
              </span>
              <span className="land-path-body">
                <strong>Explore clinical decisions</strong>
                <span>
                  Compare treatment options side by side with trial caveats, doubts, and safety ratings.
                </span>
              </span>
              <span className="land-path-meta">
                {stats?.slices
                  ? `${count(stats.slices.filter(s => s.decisions > 0).length)} reports`
                  : "Decision reports"}
                <ArrowRight size={14} aria-hidden="true" />
              </span>
            </a>

            <a href="/claims" className="land-path-card">
              <span className="land-path-icon" aria-hidden="true">
                <FileCheck2 size={18} />
              </span>
              <span className="land-path-body">
                <strong>Search evidence</strong>
                <span>
                  Inspect source-verified clinical claims, verbatim trial quotes, and open objections.
                </span>
              </span>
              <span className="land-path-meta">
                {stats?.totalClaims ? `${count(stats.totalClaims)} claims` : "Claims ledger"}
                <ArrowRight size={14} aria-hidden="true" />
              </span>
            </a>
          </div>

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
              {problemCounts ? (
                <>
                  OnCo has built{" "}
                  <strong>{count(problemCounts.direct)} direct claims</strong>
                  {problemCounts.translation > 0 && (
                    <>
                      {" "}and{" "}
                      <strong>{count(problemCounts.translation)} translation claims</strong>
                    </>
                  )}
                  {problemCounts.results > 0 ? (
                    <>
                      {" "}from <strong>{count(problemCounts.results)} extracted results</strong>{" "}
                      across <strong>{count(problemCounts.papers)} published papers</strong>
                    </>
                  ) : (
                    <>
                      {" "}across <strong>{count(problemCounts.papers)} published papers</strong>
                    </>
                  )}
                  , so that regardless of which situation you are in, there is a set of claims
                  relevant to you based on everything knowable in oncology. Every step is written
                  down: who was studied, which outcomes were measured, and what has to be assumed to
                  carry the results over to you.
                </>
              ) : (
                <>
                  OnCo compiles direct claims and translation claims across the published oncology
                  literature, so that regardless of which situation you are in, there is a set of
                  claims relevant to you based on everything knowable in oncology. Every step is
                  written down: who was studied, which outcomes were measured, and what has to be
                  assumed to carry the results over to you.
                </>
              )}
            </p>
            <div className="land-engine-ctas">
              <a href={TECHNICAL_WALKTHROUGH_URL} className="land-cta-primary">
                View technical walkthrough <ArrowRight size={15} aria-hidden="true" />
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

      <GettingStarted />
    </div>
  );
}
