import { Component, useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { ConvexProvider, ConvexReactClient, useQuery } from "convex/react";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import "@fontsource-variable/public-sans";
import "@fontsource-variable/source-serif-4";
import "./style.css";
import { api, type ClaimRow } from "../api";
import { count } from "../format";
import { DecisionsView } from "./DecisionsView";
import { GRAPH_SECTIONS, GraphView, type GraphSection } from "./GraphView";
import { Inspector } from "./Inspector";
import { FilterBar, LedgerList } from "./Ledger";
import {
  buildEvidencePath,
  buildEvidenceUrl,
  parseEvidenceParams,
  parseEvidencePath,
  searchArgsFromState,
  type InspectorTab,
} from "./model";

const convexUrl = import.meta.env.VITE_CONVEX_URL || "http://127.0.0.1:3210";
const client = new ConvexReactClient(convexUrl);
const VALID_GRAPH_SECTIONS = new Set<string>(GRAPH_SECTIONS.map(s => s.id));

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

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return (
        <div className="shell empty" role="alert">
          <p>Couldn’t load evidence from {convexUrl}.</p>
          <button type="button" className="text-action" onClick={() => location.reload()}>
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function EvidenceApp() {
  const [url, setUrl] = useState(() => new URL(location.href));
  const route = parseEvidencePath(url.pathname);
  const state = parseEvidenceParams(url.searchParams);

  useEffect(() => {
    const onPop = () => setUrl(new URL(location.href));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const go = (dest: string, replace = false) => {
    if (replace) history.replaceState(null, "", dest);
    else history.pushState(null, "", dest);
    setUrl(new URL(location.href));
    if (!replace) window.scrollTo(0, 0);
  };

  const update = (changes: Record<string, string | undefined>, replace = false) => {
    const dest = buildEvidenceUrl(url.searchParams, changes);
    if (replace) history.replaceState(null, "", dest);
    else history.pushState(null, "", dest);
    setUrl(new URL(location.href));
  };

  const overview = useQuery(api.overview, {});
  const stats = overview?.stats ?? null;
  const facets = stats?.claimFacets ?? null;

  const isClaims = route.view === "claims";
  const listArgs = searchArgsFromState(state);
  const listData = useQuery(api.searchClaims, isClaims ? listArgs : "skip");
  const items = listData?.items ?? [];

  const inList = state.claim
    ? items.find(r => r.key === state.claim)
    : state.claimId
      ? items.find(r => r.claimId === state.claimId)
      : undefined;

  const needsDirectLookup = Boolean(isClaims && (state.claim || state.claimId) && listData && !inList);
  const directData = useQuery(
    api.searchClaims,
    needsDirectLookup
      ? {
          claimKey: state.claim || undefined,
          claimId: !state.claim && state.claimId ? state.claimId : undefined,
          limit: 1,
        }
      : "skip",
  );
  const selectedRow: ClaimRow | undefined = isClaims ? (inList ?? directData?.items?.[0]) : undefined;

  const selectedIndex = selectedRow ? items.findIndex(r => r.key === selectedRow.key) : -1;
  const selectRow = (row: ClaimRow) =>
    update({ claim: row.key, claimId: undefined, tab: undefined });

  const stepTo = (nextIndex: number) => {
    const next = items[nextIndex];
    if (next) selectRow(next);
  };

  useEffect(() => {
    if (route.view === "decisions") {
      document.title = "Clinical Decisions · OnCo Evidence";
    } else if (route.view === "graph") {
      document.title = "Reasoning Graph · OnCo Evidence";
    } else {
      document.title = selectedRow
        ? `${selectedRow.statement.slice(0, 64)} · OnCo Evidence`
        : "Claims & Evidence · OnCo";
    }
  }, [route.view, selectedRow]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inField =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (e.key === "/" && !inField && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const search = document.querySelector<HTMLInputElement>('input[type="search"]');
        if (search) {
          e.preventDefault();
          search.focus();
          search.select();
        }
        return;
      }
      if (!isClaims || inField || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape" && (state.claim || state.claimId)) {
        update({ claim: undefined, claimId: undefined, tab: undefined, mode: undefined });
      } else if (e.key === "j" && selectedIndex >= 0 && selectedIndex < items.length - 1) {
        stepTo(selectedIndex + 1);
      } else if (e.key === "k" && selectedIndex > 0) {
        stepTo(selectedIndex - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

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
      !a.pathname.startsWith("/evidence")
    )
      return;
    e.preventDefault();
    go(a.pathname + a.search);
  };

  const openClaimById = (cId: string, sliceId?: string) =>
    go(buildEvidencePath("claims", "", { claimId: cId, sliceId: sliceId || undefined }));
  const openClaimDossier = (claimKey: string) =>
    go(buildEvidencePath("claims", "", { claim: claimKey }));
  const openDecision = (sliceId: string, decisionId: string, claimId?: string) =>
    go(buildEvidencePath("decisions", sliceId, { decision: decisionId || undefined, claim: claimId || undefined }));
  const openGraph = (sliceId: string, claimId?: string) =>
    go(buildEvidencePath("graph", sliceId, { claim: claimId || undefined }));

  const inspecting = Boolean(selectedRow);
  const showFullDossier = isClaims && inspecting && state.full;
  const showSplit = isClaims && inspecting && !state.full;
  const wideBar = showSplit || route.view === "decisions" || route.view === "graph";

  const graphSectionRaw = url.searchParams.get("section") ?? "graph";
  const graphSection: GraphSection = VALID_GRAPH_SECTIONS.has(graphSectionRaw)
    ? (graphSectionRaw as GraphSection)
    : "graph";

  const inspectorNode = selectedRow && (
    <Inspector
      row={selectedRow}
      facets={facets}
      tab={state.tab}
      full={state.full}
      position={
        selectedIndex >= 0
          ? {
              index: selectedIndex,
              total: items.length,
              onPrev: selectedIndex > 0 ? () => stepTo(selectedIndex - 1) : undefined,
              onNext: selectedIndex < items.length - 1 ? () => stepTo(selectedIndex + 1) : undefined,
            }
          : undefined
      }
      onClose={() => update({ claim: undefined, claimId: undefined, tab: undefined, mode: undefined })}
      onToggleFull={() => update({ mode: state.full ? undefined : "full" })}
      onTabChange={(nextTab: InspectorTab) => update({ tab: nextTab === "evidence" ? undefined : nextTab }, true)}
      onFilter={changes => update(changes)}
      onOpenClaimId={id => update({ claim: undefined, claimId: id, tab: undefined })}
      onOpenDecision={(sId, dId, cId) => openDecision(sId, dId, cId)}
      onOpenGraph={(sId, cId) => openGraph(sId, cId)}
    />
  );

  return (
    <div onClick={onNavClick}>
      <header>
        <nav className={"bar" + (wideBar ? " is-wide" : "")} aria-label="Primary">
          <a href="/evidence" className="brand">
            <i aria-hidden="true" />
            OnCo
          </a>
          <div className="nav-links">
            <a href="/evidence" aria-current={route.view === "claims" ? "page" : undefined}>
              Claims
            </a>
            <a href="/evidence/decisions" aria-current={route.view === "decisions" ? "page" : undefined}>
              Decisions
            </a>
            <a href="/evidence/graph" aria-current={route.view === "graph" ? "page" : undefined}>
              Graph
            </a>
            <a href="/review">Evaluations</a>
          </div>
          <Copier value={url.href} />
        </nav>
      </header>

      <main tabIndex={-1}>
        {route.view === "decisions" ? (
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
              onSelectSlice={sId => go(buildEvidencePath("decisions", sId))}
              onSelectDecision={(sId, dId) =>
                go(buildEvidencePath("decisions", sId, { decision: dId, claim: url.searchParams.get("claim") || undefined }))
              }
              onClearTrace={() =>
                go(buildEvidencePath("decisions", route.sliceId, { decision: url.searchParams.get("decision") || undefined }))
              }
              onOpenClaim={(cId, sId) => openClaimById(cId, sId)}
              onOpenGraph={(cId, sId) => openGraph(sId, cId || undefined)}
            />
          )
        ) : route.view === "graph" ? (
          !stats ? (
            <div className="shell loading" role="status">
              Reading reasoning graph…
            </div>
          ) : (
            <GraphView
              stats={stats}
              sliceId={route.sliceId}
              claimId={url.searchParams.get("claim") ?? ""}
              section={graphSection}
              onSelectSlice={sId => go(buildEvidencePath("graph", sId))}
              onSelectSection={sec =>
                go(
                  buildEvidencePath("graph", route.sliceId, {
                    claim: url.searchParams.get("claim") || undefined,
                    section: sec === "graph" ? undefined : sec,
                  }),
                )
              }
              onFocusClaim={(sId, cId) => go(buildEvidencePath("graph", sId, { claim: cId }))}
              onOpenDossier={openClaimDossier}
              onOpenClaimById={(cId, sId) => openClaimById(cId, sId)}
              onOpenDecision={openDecision}
              onFilterSliceClaims={sId => go(buildEvidencePath("claims", "", { sliceId: sId }))}
            />
          )
        ) : showFullDossier ? (
          inspectorNode
        ) : showSplit ? (
          <div className="workspace-wrap">
            <div className="workspace">
              <section className="ledger-rail" aria-label="Claims list">
                <FilterBar
                  facets={facets}
                  state={state}
                  totalMatched={listData?.totalMatched ?? items.length}
                  shownCount={items.length}
                  loading={!listData}
                  truncated={Boolean(listData?.truncated)}
                  compact
                  onUpdate={changes => update(changes, true)}
                />
                <LedgerList
                  items={items}
                  facets={facets}
                  loading={!listData}
                  totalMatched={listData?.totalMatched ?? items.length}
                  hasMore={Boolean(listData?.hasMore)}
                  state={state}
                  selectedKey={selectedRow?.key}
                  compact
                  onUpdate={changes => update(changes)}
                  onSelect={selectRow}
                />
              </section>
              <aside className="inspector-pane" aria-label="Selected claim">
                {inspectorNode}
              </aside>
            </div>
          </div>
        ) : (
          <div className="shell">
            <section className="intro">
              <div className="kicker">
                Evidence ledger
                {stats && (
                  <>
                    <span>/</span>
                    {count(stats.totalClaims)} structured claims
                  </>
                )}
              </div>
              <h1>Claims and the evidence behind them</h1>
              <p>
                Select any claim to inspect its primary clinical estimate, verbatim source passage, and open
                objections.
              </p>
            </section>

            <FilterBar
              facets={facets}
              state={state}
              totalMatched={listData?.totalMatched ?? items.length}
              shownCount={items.length}
              loading={!listData}
              truncated={Boolean(listData?.truncated)}
              onUpdate={changes => update(changes, true)}
            />

            {(state.claim || state.claimId) && directData !== undefined && !selectedRow && (
              <div className="empty" role="status">
                <p>
                  Claim <code>{state.claim || state.claimId}</code> was not found in the live index.
                </p>
                <button
                  type="button"
                  className="text-action"
                  onClick={() => update({ claim: undefined, claimId: undefined })}
                >
                  Return to all claims
                </button>
              </div>
            )}

            <LedgerList
              items={items}
              facets={facets}
              loading={!listData}
              totalMatched={listData?.totalMatched ?? items.length}
              hasMore={Boolean(listData?.hasMore)}
              state={state}
              selectedKey={selectedRow?.key}
              onUpdate={changes => update(changes)}
              onSelect={selectRow}
            />
          </div>
        )}
      </main>

      <footer>
        OnCo · Evidence <span>Cited clinical claims &amp; decisions · Research only</span>
        <a href={route.view === "graph" || route.view === "decisions" ? "/slices" : "/claims"}>
          Classic Explorer <ArrowUpRight size={14} />
        </a>
      </footer>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <ConvexProvider client={client}>
    <ErrorBoundary>
      <EvidenceApp />
    </ErrorBoundary>
  </ConvexProvider>,
);
