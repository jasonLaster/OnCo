import { Component, useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { ConvexProvider, ConvexReactClient, useQuery } from "convex/react";
import "@fontsource-variable/public-sans";
import "@fontsource-variable/source-serif-4";
import "../editorialTokens.css";
import { api } from "../api";
import Ops from "../Ops";
import { buildUrl, migrateLegacyHash, navigate, parseUrl, useRoute } from "../router";
import "./ops.css";

const convexUrl = import.meta.env.VITE_CONVEX_URL || "http://127.0.0.1:3210";

class OpsErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return (
        <div className="ops-wrap" style={{ padding: "48px 0" }}>
          <div className="ops-empty" role="alert">
            <p>Could not load operations data from {convexUrl}.</p>
            <button type="button" className="ops-action-btn" style={{ marginTop: 12 }} onClick={() => location.reload()}>
              Retry
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function OpsRouteApp() {
  const route = useRoute();
  const overview = useQuery(api.overview, {});
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    migrateLegacyHash();
    function onLinkClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target instanceof Element ? e.target.closest("a[href]") : null) as HTMLAnchorElement | null;
      if (!anchor || anchor.target || anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || /^(?:mailto|tel|javascript):/i.test(href)) return;
      const dest = new URL(anchor.href, location.origin);
      if (dest.origin !== location.origin) return;
      const parsed = parseUrl(dest.pathname + dest.search);
      if (parsed.page !== "ops" && parsed.page !== "admin" && parsed.page !== "ingest") return;
      e.preventDefault();
      navigate(dest.pathname + dest.search);
    }
    document.addEventListener("click", onLinkClick);
    return () => document.removeEventListener("click", onLinkClick);
  }, []);

  useEffect(() => {
    if (mounted) window.scrollTo(0, 0);
  }, [route.page, route.id, mounted]);

  const effectiveId = route.page === "ingest" ? "ingest" : route.id;
  return <Ops id={effectiveId} params={route.params} overview={overview} standalone />;
}

const rootEl = document.getElementById("root");
if (rootEl) {
  try {
    const client = new ConvexReactClient(convexUrl);
    createRoot(rootEl).render(
      <ConvexProvider client={client}>
        <OpsErrorBoundary>
          <OpsRouteApp />
        </OpsErrorBoundary>
      </ConvexProvider>,
    );
  } catch {
    createRoot(rootEl).render(
      <div className="ops-wrap" style={{ padding: "48px 0" }}>
        <div className="ops-empty">Invalid Convex address. Check VITE_CONVEX_URL.</div>
      </div>,
    );
  }
}

export { buildUrl };
