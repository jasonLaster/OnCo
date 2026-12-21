import { createRoot, hydrateRoot } from "react-dom/client";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import "@fontsource-variable/public-sans";
import "@fontsource-variable/source-serif-4";
import "../editorialTokens.css";
import "./style.css";
import { ErrorBoundary, EvidenceApp } from "./EvidenceApp";
import { readSsrPayloadFromDom, SsrProvider } from "./ssr";

const convexUrl = import.meta.env.VITE_CONVEX_URL || "http://127.0.0.1:3210";
const client = new ConvexReactClient(convexUrl);
const rootEl = document.getElementById("root")!;
const ssrData = readSsrPayloadFromDom();

const tree = (
  <ConvexProvider client={client}>
    <SsrProvider value={ssrData}>
      <ErrorBoundary convexUrl={convexUrl}>
        <EvidenceApp initialUrl={ssrData?.url} />
      </ErrorBoundary>
    </SsrProvider>
  </ConvexProvider>
);

if (ssrData && rootEl.hasChildNodes()) {
  hydrateRoot(rootEl, tree);
} else {
  createRoot(rootEl).render(tree);
}
