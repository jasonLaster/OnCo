import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { ConvexProvider, ConvexReactClient, useConvexConnectionState, useQuery } from "convex/react";
import {
  Activity,
  BookOpen,
  ChartNoAxesCombined,
  CircleAlert,
  Compass,
  GitFork,
  Layers3,
  LayoutGrid,
  Moon,
  Network,
  Quote,
  Search,
  Sparkles,
  Sun,
  WifiOff,
  Workflow,
} from "lucide-react";
import "./style.css";
import { api } from "./api";
import { buildUrl, isAppPath, migrateLegacyHash, navigate, useRoute, type Page, type Route } from "./router";
import { Empty, Skeleton } from "./ui";
import { Overview } from "./Overview";
import { Catalog } from "./Catalog";
import { EntityPage } from "./Entity";
import { Claims } from "./Claims";
import { Ask } from "./Ask";
import { Slices } from "./Slices";
import { Conflicts } from "./Evidence";
import { Ingest } from "./Ingest";
import { Evals } from "./Evals";
import { Editions, RevisionDrawer } from "./Editions";
import { Design } from "./Design";
import { TrustLegendProvider } from "./evidence/TrustLegend";

const url = import.meta.env.VITE_CONVEX_URL || "http://127.0.0.1:3210";
const evalUrl = import.meta.env.VITE_EVAL_CONVEX_URL || url;
const Ops = lazy(() => import("./Ops"));
const Research = lazy(() => import("./Research"));
const tabs = [
  ["", "Overview", LayoutGrid],
  ["catalog", "Catalog", BookOpen],
  ["claims", "Claims", Quote],
  ["ask", "Ask", Sparkles],
  ["slices", "Slices", GitFork],
  ["research", "Research", Compass],
  ["conflicts", "Conflicts", CircleAlert],
  ["ingest", "Ingest", Workflow],
  ["editions", "Editions", Layers3],
  ["ops", "Ops", Activity],
  ["evals", "Evals", ChartNoAxesCombined],
] as const;

function Header({ page }: { page: Page }) {
  const [dark, setDark] = useState(
    () =>
      localStorage.getItem("theme") === "dark" ||
      (!localStorage.getItem("theme") && matchMedia("(prefers-color-scheme: dark)").matches),
  );
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);
  const isOpsSurface = page === "ops" || page === "admin" || page === "ingest";
  return (
    <header>
      {!isOpsSurface && page !== "ask" && (
        <div
          role="status"
          style={{
            background: "var(--tint)",
            borderBottom: "1px solid var(--border)",
            color: "var(--ink)",
            fontSize: "13px",
            padding: "8px 16px",
            textAlign: "center",
          }}
        >
          Legacy Explorer (deprecated) — use the unified{" "}
          <a href="/claims" style={{ color: "var(--accent)", textDecoration: "underline" }}>
            Claims
          </a>
          ,{" "}
          <a href="/entities" style={{ color: "var(--accent)", textDecoration: "underline" }}>
            Entities
          </a>
          , and{" "}
          <a href="/evals" style={{ color: "var(--accent)", textDecoration: "underline" }}>
            Evals
          </a>{" "}
          reader.
        </div>
      )}
      <div className="shell bar">
        <a className="brand" href="/">
          <Network size={26} />
          OnCo <span>Explorer</span>
        </a>
        <nav>
          {tabs.map(([path, title, Icon]) => (
            <a
              key={path}
              href={buildUrl(path)}
              aria-current={(page === "entity" ? "catalog" : page === "admin" ? "ops" : page) === path ? "page" : undefined}
            >
              <Icon size={16} />
              {title}
            </a>
          ))}
        </nav>
        <div className="actions">
          <a aria-label="Search catalog" href="/catalog" onClick={() => requestAnimationFrame(focusSearch)}>
            <Search size={18} />
          </a>
          <button aria-label={dark ? "Use light mode" : "Use dark mode"} onClick={() => setDark(!dark)}>
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </div>
    </header>
  );
}
function focusSearch() {
  const field = document.querySelector<HTMLInputElement>('input[type="search"]');
  if (!field) return;
  const focus = () => { field.focus(); field.select(); };
  if (!field.getClientRects().length && field.id) {
    const toggle = document.querySelector<HTMLButtonElement>(`button[aria-controls="${CSS.escape(field.id)}"][aria-expanded="false"]`);
    if (toggle) {
      toggle.click();
      requestAnimationFrame(focus);
      return;
    }
  }
  focus();
}
function DataView({ route }: { route: Route }) {
  const isEval = route.page === "evals";
  const isOps = route.page === "ops" || route.page === "admin";
  const activeUrl = isEval ? evalUrl : url;
  const data = useQuery(api.overview, isEval || route.page === "research" || route.page === "design" ? "skip" : {});
  const { isWebSocketConnected: connected } = useConvexConnectionState();
  const [waiting, setWaiting] = useState(false);
  useEffect(() => {
    if (connected) {
      setWaiting(false);
      return;
    }
    const timer = setTimeout(() => setWaiting(true), 2500);
    return () => clearTimeout(timer);
  }, [connected]);
  const { page, id, params } = route;
  const inspect = params.get("inspect"),
    key = params.get("key");
  const stats = data?.stats;
  const pill = (
    <span className={"connection" + (connected ? "" : " offline")}>
      <i />
      {connected ? "Connected to Convex" : "Reconnecting"} · {url}
    </span>
  );
  return (
    <>
      {waiting && !connected && (
        <div role="alert" className="warn line">
          <WifiOff size={18} />
          Disconnected from Convex at {activeUrl}. Retrying automatically.{" "}
          {data ? "Displayed data may be stale." : "Check the backend and VITE_CONVEX_URL."}
        </div>
      )}
      {isOps ? (
        <Suspense fallback={<Skeleton />}><Ops id={id} params={params} overview={data} /></Suspense>
      ) : page === "design" ? (
        <Design />
      ) : page === "research" ? (
        <Suspense fallback={<Skeleton />}><Research id={id} params={params} /></Suspense>
      ) : isEval ? (
        <Evals key={id} id={id} params={params} />
      ) : !data ? (
        !waiting && <Skeleton />
      ) : (
        <>
          {!stats && (
            <div className="panel setup">
              <Network size={32} />
              <h1>Waiting for the first sync</h1>
              {pill}
              <p>To populate the explorer, run this from the repository root with your mirror configured.</p>
              <pre>npx tsx packages/convex-mirror/src/explorer-sync.ts sync</pre>
              <p className="meta">This page updates automatically when the sync finishes.</p>
            </div>
          )}
          {page === "editions" ? (
            <Editions data={data} />
          ) : (
            stats && (
              <>
                {page === "" && <Overview stats={stats} data={data} connection={pill} />}
                {page === "catalog" && <Catalog stats={stats} params={params} />}
                {page === "entity" && <EntityPage key={id} id={id} />}
                {page === "claims" && <Claims stats={stats} params={params} />}
                {page === "ask" && <Ask stats={stats} />}
                {page === "slices" && <Slices stats={stats} id={id} params={params} />}
                {page === "conflicts" && <Conflicts params={params} />}
                {page === "ingest" && <Ingest params={params} />}
              </>
            )
          )}
          {inspect && key && <RevisionDrawer kind={inspect} rowKey={key} />}
        </>
      )}
    </>
  );
}

class QueryBoundary extends Component<{ children: ReactNode; address: string }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <Empty>
          <h2>Couldn’t load this view</h2>
          <p>Check that the explorer queries are available at {this.props.address}.</p>
          <button onClick={() => location.reload()}>Retry</button>
        </Empty>
      );
    return this.props.children;
  }
}

function App({ client, evalClient }: { client: ConvexReactClient; evalClient: ConvexReactClient }) {
  const route = useRoute();
  useEffect(() => {
    migrateLegacyHash();
    function onLinkClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target instanceof Element ? e.target.closest("a[href]") : null) as HTMLAnchorElement | null;
      if (!anchor || anchor.target || anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || /^(?:mailto|tel|javascript):/i.test(href)) return;
      const dest = new URL(anchor.href, location.origin);
      const firstSegment = dest.pathname.replace(/^\/+/, "").split("/")[0] ?? "";
      const staysInShell = ["research", "ops", "admin", "ingest", "editions", "ask", "design"].includes(firstSegment);
      if (dest.origin !== location.origin || !isAppPath(dest.pathname) || !staysInShell) return;
      e.preventDefault();
      navigate(dest.pathname + dest.search);
      if (dest.hash) location.hash = dest.hash;
    }
    document.addEventListener("click", onLinkClick);
    return () => document.removeEventListener("click", onLinkClick);
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
    if (route.page === "catalog") focusSearch();
    function shortcut(e: KeyboardEvent) {
      if (
        e.key !== "/" ||
        e.metaKey ||
        e.altKey ||
        e.ctrlKey ||
        document.querySelector("dialog[open]") ||
        (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable]"))
      )
        return;
      e.preventDefault();
      if (document.querySelector('input[type="search"]')) focusSearch();
      else navigate(buildUrl("catalog"));
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [route.page, route.id]);
  return (
    <TrustLegendProvider>
      <Header page={route.page} />
      <main className="shell">
        <ConvexProvider client={route.page === "evals" ? evalClient : client}>
          <QueryBoundary key={route.page} address={route.page === "evals" ? evalUrl : url}>
            <DataView key={route.page === "evals" ? "evals" : "explorer"} route={route} />
          </QueryBoundary>
        </ConvexProvider>
      </main>
    </TrustLegendProvider>
  );
}
const root = createRoot(document.getElementById("root")!);
try {
  const client = new ConvexReactClient(url);
  const evalClient = evalUrl === url ? client : new ConvexReactClient(evalUrl);
  root.render(<App client={client} evalClient={evalClient} />);
} catch {
  root.render(<Empty>Invalid Convex address. Check VITE_CONVEX_URL and restart Vite.</Empty>);
}
