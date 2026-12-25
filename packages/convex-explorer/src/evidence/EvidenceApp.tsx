import { Component, useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { useQuery } from "convex/react";
import { Check, Copy, MessageSquareWarning, Moon, Sun } from "lucide-react";
import { api, type ClaimRow, type ClaimSearchArgs } from "../api";
import { AtlasGraphView } from "./AtlasGraph";
import { DecisionsView } from "./DecisionsView";
import { DocsPage } from "./DocsPage";
import { BlogPage } from "./BlogPage";
import { findBlogPost } from "./blogData";
import { findDocPage } from "./docsData";
import { EntitiesDirectory } from "./EntitiesDirectory";
import { TrialSpecsExplorer } from "./TrialSpecsExplorer";
import { kindLabel, parseEntitiesParams } from "./entityModel";
import { Inspector } from "./Inspector";
import { LandingPage } from "./LandingPage";
import { ClaimsListHead, ClaimsMobileNav, ClaimsSidebar, LedgerList } from "./Ledger";
import { AppPanes, PaneEmpty } from "./AppPanes";
import { useInfiniteList, useListScrollMemory } from "./useInfiniteList";
import { SiteFooter } from "./SiteFooter";
import { ReaderFeedbackProvider, useReaderFeedback, type ReaderFeedbackDraft } from "./ReaderFeedback";
import { TrustLegendProvider } from "./TrustLegend";
import {
  buildEvidenceUrl,
  parseEvidenceParams,
  parseEvidencePath,
  searchArgsFromState,
  type InspectorTab,
} from "./model";
import { decisionHref } from "./links";
import { useSsrFallback } from "./ssr";
import { useTheme } from "../useTheme";

function Copier({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="copy-btn"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          /* Clipboard unavailable. */
        }
      }}
    >
      {copied ? <Check size={15} /> : <Copy size={15} />}
      {copied ? "Copied" : "Copy link"}
    </button>
  );
}

function HeaderFeedbackButton({ draft }: { draft: ReaderFeedbackDraft }) {
  const { openFeedback } = useReaderFeedback();
  return (
    <button
      type="button"
      className="feedback-bar-btn"
      data-testid="header-feedback-btn"
      aria-label="Give feedback"
      title="Report an issue or give feedback"
      onClick={() => openFeedback(draft)}
    >
      <MessageSquareWarning size={15} aria-hidden="true" />
      <span className="feedback-bar-label">Give feedback</span>
    </button>
  );
}

type ClaimPage = { items: ClaimRow[]; offset: number; hasMore: boolean; totalMatched: number; truncated: boolean };

const claimItems = (page: ClaimPage) => page.items;
const claimKeyOf = (row: ClaimRow) => row.key;
const claimCursor = (page: ClaimPage) =>
  page.hasMore && page.items.length ? String(page.offset + page.items.length) : null;

export class ErrorBoundary extends Component<{ children: ReactNode; convexUrl?: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return (
        <div className="shell empty" role="alert">
          <p>
            Couldn’t load evidence
            {this.props.convexUrl ? ` from ${this.props.convexUrl}` : ""}.
          </p>
          <button type="button" className="text-action" onClick={() => location.reload()}>
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function EvidenceApp({ initialUrl }: { initialUrl?: string } = {}) {
  const [url, setUrl] = useState(
    () => new URL(initialUrl ?? (typeof location !== "undefined" ? location.href : "https://onco.jlast.io/claims")),
  );
  const [dark, toggleDark] = useTheme();
  const route = parseEvidencePath(url.pathname);
  const state = parseEvidenceParams(url.searchParams);

  useEffect(() => {
    const clean = location.pathname.replace(/\/+$/, "");
    if (clean === "/ask" || clean.startsWith("/ask/")) {
      history.replaceState(null, "", "/#getting-started");
      setUrl(new URL(location.href));
      requestAnimationFrame(() => document.getElementById("getting-started")?.scrollIntoView());
    }
    const onPop = () => setUrl(new URL(location.href));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const go = (dest: string, replace = false) => {
    if (replace) history.replaceState(null, "", dest);
    else history.pushState(null, "", dest);
    const nextUrl = new URL(location.href);
    setUrl(nextUrl);
    if (!replace && !nextUrl.hash) window.scrollTo(0, 0);
  };

  const update = (changes: Record<string, string | undefined>, replace = false) => {
    const dest = buildEvidenceUrl(url.searchParams, changes);
    if (replace) history.replaceState(null, "", dest);
    else history.pushState(null, "", dest);
    setUrl(new URL(location.href));
  };

  const isTrials = route.view === "trials";
  const liveOverview = useQuery(api.overview, isTrials ? "skip" : {});
  const overview = useSsrFallback(liveOverview, "overview", isTrials ? "skip" : {});
  const stats = overview?.stats ?? null;
  const facets = stats?.claimFacets ?? null;

  const isClaims = route.view === "claims";
  const listArgs = searchArgsFromState(state);
  const liveListData = useQuery(api.searchClaims, isClaims ? listArgs : "skip");
  const listData = useSsrFallback(liveListData, "searchClaims", isClaims ? listArgs : "skip");
  const useNextPage = (cursor: string | null) =>
    useQuery(api.searchClaims, cursor ? ({ ...listArgs, offset: Number(cursor) } satisfies ClaimSearchArgs) : "skip");
  const listKey = isClaims ? JSON.stringify(listArgs) : null;
  const more = useInfiniteList<ClaimPage, ClaimRow>({
    queryKey: listKey,
    firstPage: listData,
    itemsOf: claimItems,
    keyOf: claimKeyOf,
    nextCursor: claimCursor,
    useNextPage,
  });
  const { items } = more;
  const totalMatched = more.lastPage?.totalMatched ?? items.length;
  const truncated = Boolean(more.lastPage?.truncated);
  useListScrollMemory("Claims list", listKey);

  const inList = state.claim
    ? items.find(r => r.key === state.claim)
    : state.claimId
      ? items.find(r => r.claimId === state.claimId)
      : undefined;

  const needsDirectLookup = Boolean(isClaims && (state.claim || state.claimId) && listData && !inList);
  const directArgs = needsDirectLookup
    ? {
        claimKey: state.claim || undefined,
        claimId: !state.claim && state.claimId ? state.claimId : undefined,
        limit: 1,
      }
    : ("skip" as const);
  const liveDirectData = useQuery(api.searchClaims, directArgs);
  const directData = useSsrFallback(liveDirectData, "searchClaims", directArgs);
  const selectedRow: ClaimRow | undefined = isClaims ? (inList ?? directData?.items?.[0]) : undefined;

  const selectedIndex = selectedRow ? items.findIndex(r => r.key === selectedRow.key) : -1;
  // Stepping with j/k or the arrows reaches the end of what is loaded before the list's foot comes into view.
  const nearLoadedEnd = selectedIndex >= 0 && selectedIndex >= items.length - 3;
  const { loadMore } = more;
  useEffect(() => {
    if (nearLoadedEnd) loadMore();
  }, [nearLoadedEnd, loadMore]);

  const selectRow = (row: ClaimRow) => update({ claim: row.key, claimId: undefined, tab: undefined });

  const stepTo = (nextIndex: number) => {
    const next = items[nextIndex];
    if (next) selectRow(next);
  };

  useEffect(() => {
    if (route.view === "home") {
      document.title = "OnCo · Total information dominance on cancer";
    } else if (route.view === "docs") {
      const doc = route.docSlug ? findDocPage(route.docSlug) : undefined;
      document.title = doc
        ? `${doc.title} · OnCo Docs`
        : route.docSlug
          ? "Doc not found · OnCo Docs"
          : "Claims engine docs · OnCo";
    } else if (route.view === "blog") {
      const post = route.blogSlug ? findBlogPost(route.blogSlug) : undefined;
      document.title = post
        ? `${post.title} · OnCo Blog`
        : route.blogSlug
          ? "Post not found · OnCo Blog"
          : "Blog · OnCo";
    } else if (route.view === "decisions") {
      document.title = "Clinical Decisions · OnCo Evidence";
    } else if (route.view === "graph") {
      document.title = "Reasoning Graph · OnCo Evidence";
    } else if (route.view === "trials") {
      document.title = route.trialId
        ? `${route.trialId} · Trials · OnCo Entities`
        : "Trials · OnCo Entities";
    } else if (route.view === "entities") {
      if (!route.entityId) {
        document.title = route.entityKind ? `${kindLabel(route.entityKind, true)} · OnCo Entities` : "Entities · OnCo";
      }
    } else {
      document.title = selectedRow
        ? `${selectedRow.statement.slice(0, 64)} · OnCo Evidence`
        : "Claims & Evidence · OnCo";
    }
  }, [route.view, route.entityKind, route.entityId, route.docSlug, route.blogSlug, selectedRow]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inField =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          // An open filter menu keeps its own keys, Escape included.
          Boolean(target.closest?.(".combo-content")) ||
          target.isContentEditable);
      if (e.key === "/" && !inField && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const candidates = document.querySelectorAll<HTMLInputElement>(
          'input[data-search-input="true"], input[type="search"]',
        );
        const search = Array.from(candidates).find(el => !el.closest("[hidden]") && el.offsetParent !== null) ?? candidates[0];
        if (search) {
          e.preventDefault();
          search.focus();
          search.select();
        }
        return;
      }
      if (!isClaims || inField || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape" && (state.claim || state.claimId)) {
        update({
          claim: undefined,
          claimId: undefined,
          tab: undefined,
          mode: undefined,
        });
      } else if (e.key === "j" && selectedIndex >= 0 && selectedIndex < items.length - 1) {
        stepTo(selectedIndex + 1);
      } else if (e.key === "k" && selectedIndex > 0) {
        stepTo(selectedIndex - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const isSpaPath = (pathname: string) =>
    pathname === "/" ||
    pathname === "/docs" ||
    pathname.startsWith("/docs/") ||
    pathname === "/claims" ||
    pathname.startsWith("/claims/") ||
    pathname === "/decisions" ||
    pathname.startsWith("/decisions/") ||
    pathname === "/graph" ||
    pathname.startsWith("/graph/") ||
    pathname === "/entities" ||
    pathname.startsWith("/entities/") ||
    pathname === "/trials" ||
    pathname.startsWith("/trials/") ||
    pathname === "/blog" ||
    pathname.startsWith("/blog/");

  const onNavClick = (e: MouseEvent) => {
    const a = (e.target as Element).closest("a");
    if (
      !a ||
      e.button ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      e.shiftKey ||
      a.target ||
      a.origin !== location.origin ||
      !isSpaPath(a.pathname)
    )
      return;
    if (a.pathname === url.pathname && a.search === url.search && a.hash) {
      return;
    }
    e.preventDefault();
    go(a.pathname + a.search + a.hash);
  };

  const inspecting = Boolean(selectedRow);
  const showFullDossier = isClaims && inspecting && state.full;
  // Claims, entities, trials and decisions share the full-width three-pane application layout.
  const appLayout =
    (isClaims && !showFullDossier) ||
    route.view === "decisions" ||
    route.view === "entities" ||
    route.view === "trials";
  const wideBar = appLayout || route.view === "graph";
  const entitiesState = parseEntitiesParams(url.searchParams);

  const backToLedgerHref = buildEvidenceUrl(url.searchParams, {
    claim: undefined,
    claimId: undefined,
    tab: undefined,
    mode: undefined,
  });

  const inspectorNode = selectedRow && (
    <Inspector
      row={selectedRow}
      facets={facets}
      tab={state.tab}
      full={state.full}
      backHref={backToLedgerHref}
      position={
        selectedIndex >= 0
          ? {
              index: state.offset + selectedIndex,
              total: truncated ? state.offset + items.length : totalMatched,
              prevHref:
                selectedIndex > 0
                  ? buildEvidenceUrl(url.searchParams, {
                      claim: items[selectedIndex - 1]!.key,
                      claimId: undefined,
                      tab: undefined,
                    })
                  : undefined,
              nextHref:
                selectedIndex < items.length - 1
                  ? buildEvidenceUrl(url.searchParams, {
                      claim: items[selectedIndex + 1]!.key,
                      claimId: undefined,
                      tab: undefined,
                    })
                  : undefined,
            }
          : undefined
      }
      onToggleFull={() => update({ mode: state.full ? undefined : "full" })}
      onTabChange={(nextTab: InspectorTab) => update({ tab: nextTab === "evidence" ? undefined : nextTab }, true)}
    />
  );

  const headerFeedbackDraft: ReaderFeedbackDraft = {
    surface: route.view,
    pageUrl: `${url.pathname}${url.search}`,
    ...(route.view === "trials" && route.trialId
      ? { recordKind: "Trial", recordId: route.trialId, defaultCategory: "eligibility-edge-case" as const }
      : route.view === "entities" && route.entityId
        ? { recordKind: route.entityKind || "Entity", recordId: route.entityId }
        : route.view === "claims" && selectedRow
          ? { recordKind: "Claim", recordId: selectedRow.claimId, recordLabel: selectedRow.statement.slice(0, 140) }
          : route.view === "decisions" && (url.searchParams.get("decision") || route.sliceId)
            ? { recordKind: "Decision", recordId: url.searchParams.get("decision") || route.sliceId || undefined }
            : { defaultCategory: "other" as const }),
  };

  return (
    <TrustLegendProvider>
      <ReaderFeedbackProvider>
        <div onClick={onNavClick} className={appLayout ? "is-app-layout" : undefined}>
      <header>
        <nav className={"bar" + (appLayout ? " is-app" : wideBar ? " is-wide" : "")} aria-label="Primary">
          <a href="/" className="brand">
            <i aria-hidden="true" />
            OnCo
          </a>
          <div className="nav-links">
            <a href="/entities" aria-current={route.view === "entities" || route.view === "trials" ? "page" : undefined}>
              Entities
            </a>
            <span className="nav-sep" aria-hidden="true">
              ·
            </span>
            <a href="/claims" aria-current={route.view === "claims" ? "page" : undefined}>
              Claims
            </a>
            <a href="/decisions" aria-current={route.view === "decisions" ? "page" : undefined}>
              Decisions
            </a>
            <span className="nav-sep" aria-hidden="true">
              ·
            </span>
            <a href="/graph" aria-current={route.view === "graph" ? "page" : undefined}>
              Graph
            </a>
            <a href="/evals">Evals</a>
            <a href="/ops">Ops</a>
            <span className="nav-sep" aria-hidden="true">
              ·
            </span>
            <a href="/blog" aria-current={route.view === "blog" ? "page" : undefined}>
              Blog
            </a>
          </div>
          <div className="bar-actions">
            <a
              href="https://github.com/jasonLaster/OnCo"
              target="_blank"
              rel="noopener noreferrer"
              className="theme-btn"
              aria-label="OnCo on GitHub"
              title="OnCo on GitHub"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.2-3.4-1.2-.4-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5a3.9 3.9 0 0 1 1-2.7 3.6 3.6 0 0 1 .1-2.7s.8-.3 2.8 1a9.5 9.5 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1a3.6 3.6 0 0 1 .1 2.7 3.9 3.9 0 0 1 1 2.7c0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9v2.8c0 .3.2.6.7.5A10 10 0 0 0 12 2Z" />
              </svg>
            </a>
            <button
              type="button"
              className="theme-btn"
              aria-label={dark ? "Use light mode" : "Use dark mode"}
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
              onClick={toggleDark}
            >
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <HeaderFeedbackButton draft={headerFeedbackDraft} />
            <Copier value={url.href} />
          </div>
        </nav>
      </header>

      <main tabIndex={-1}>
        {route.view === "home" ? (
          <LandingPage overview={overview} onNavigate={go} />
        ) : route.view === "blog" ? (
          <BlogPage slug={route.blogSlug ?? ""} />
        ) : route.view === "docs" ? (
          <DocsPage slug={route.docSlug ?? ""} hash={url.hash} schemaCatalog={stats?.schemaCatalog ?? null} />
        ) : route.view === "trials" ? (
          <TrialSpecsExplorer trialId={route.trialId || undefined} params={url.searchParams} onNavigate={go} />
        ) : route.view === "entities" ? (
          <EntitiesDirectory
            stats={stats}
            activeKind={route.entityKind ?? ""}
            entityId={route.entityId}
            state={entitiesState}
            onNavigate={go}
          />
        ) : route.view === "decisions" ? (
          !stats ? (
            <div className="shell loading" role="status">
              Reading clinical decisions…
            </div>
          ) : (
            <DecisionsView
              stats={stats}
              sliceId={route.sliceId}
              decisionId={url.searchParams.get("decision") ?? ""}
              traceClaimId={url.searchParams.get("claim") ?? ""}
              compareParam={url.searchParams.get("compare") ?? ""}
              initialQ={url.searchParams.get("q") ?? ""}
              onQueryChange={q =>
                go(
                  decisionHref(
                    route.sliceId,
                    url.searchParams.get("decision") || undefined,
                    url.searchParams.get("claim") || undefined,
                    q.trim() || undefined,
                    url.searchParams.get("compare") || undefined,
                  ),
                  true,
                )
              }
              onCompareChange={compare => {
                const nextParams = new URLSearchParams(url.searchParams);
                if (compare) nextParams.set("compare", compare);
                else nextParams.delete("compare");
                const qs = nextParams.toString();
                go(`${url.pathname}${qs ? `?${qs}` : ""}`, true);
              }}
            />
          )
        ) : route.view === "graph" ? (
          !stats ? (
            <div className="shell loading" role="status">
              Reading reasoning graph…
            </div>
          ) : (
            <AtlasGraphView stats={stats} routeSliceId={route.sliceId} params={url.searchParams} onNavigate={go} />
          )
        ) : showFullDossier ? (
          inspectorNode
        ) : (
          <AppPanes
            sidebarLabel="Claim filters"
            listLabel="Claims list"
            detailLabel="Selected claim"
            hasDetail={Boolean(state.claim || state.claimId)}
            detailKey={state.claim || state.claimId}
            sidebar={
              <ClaimsSidebar
                facets={facets}
                totalClaims={stats?.totalClaims}
                state={state}
                onUpdate={changes => update(changes, true)}
              />
            }
            mobileNav={
              <ClaimsMobileNav
                facets={facets}
                totalClaims={stats?.totalClaims}
                state={state}
                onUpdate={changes => update(changes, true)}
              />
            }
            list={
              <>
                <ClaimsListHead
                  facets={facets}
                  state={state}
                  totalMatched={totalMatched}
                  shownCount={items.length}
                  loading={!listData}
                  truncated={truncated}
                  onUpdate={changes => update(changes, true)}
                />
                <LedgerList
                  items={items}
                  facets={facets}
                  loading={!listData}
                  totalMatched={totalMatched}
                  truncated={truncated}
                  more={more}
                  state={state}
                  currentParams={url.searchParams}
                  selectedKey={selectedRow?.key}
                  onUpdate={changes => update(changes)}
                />
              </>
            }
            detail={
              inspectorNode ||
              ((state.claim || state.claimId) && directData !== undefined ? (
                <PaneEmpty title="Claim not found">
                  <code>{state.claim || state.claimId}</code> is not in the live index.{" "}
                  <a href={backToLedgerHref}>Return to all claims</a>
                </PaneEmpty>
              ) : state.claim || state.claimId ? (
                <div className="loading" role="status">
                  Reading claim…
                </div>
              ) : (
                <PaneEmpty title="Select a claim">
                  Each claim opens here with its primary clinical estimate, the verbatim source passage and any open
                  objections. Use <kbd>j</kbd> and <kbd>k</kbd> to move through the list.
                </PaneEmpty>
              ))
            }
          />
        )}
      </main>

      {route.view !== "graph" && !appLayout && <SiteFooter />}
      </div>
      </ReaderFeedbackProvider>
    </TrustLegendProvider>
  );
}
