import { useSyncExternalStore } from "react";

const pages = ["", "catalog", "entity", "claims", "ask", "slices", "research", "conflicts", "ingest", "editions", "ops", "admin", "evals", "design"] as const;
export type Page = (typeof pages)[number];
export type Route = { page: Page; id: string; params: URLSearchParams };
type Params = Record<string, string | undefined>;
const NAV_EVENT = "onco:navigate";

export function buildUrl(page: Page, id = "", params: Params = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) query.set(key, value);
  const encodedId = id
    ? (page === "evals" && (id === "reports" || id.startsWith("reports/") || id.startsWith("runs/"))) ||
      page === "ops" ||
      page === "admin"
      ? id.split("/").map(encodeURIComponent).join("/")
      : encodeURIComponent(id)
    : "";
  const path = "/" + (page ? page + (encodedId ? "/" + encodedId : "") : "");
  return path + (query.size ? "?" + query : "");
}

export const buildHash = buildUrl;

/** Ask with a question filled in. It sits after the #, which browsers do not send to a server, so it reaches no access log. */
export const askUrl = (question = "") => buildUrl("ask") + (question.trim() ? "#" + new URLSearchParams({ q: question.trim() }) : "");

export function parseUrl(input: string): Route {
  let raw = input.trim();
  if (/^https?:\/\//i.test(raw)) {
    try {
      const parsed = new URL(raw);
      raw = parsed.hash.startsWith("#/") ? parsed.hash : parsed.pathname + parsed.search;
    } catch {
      /* Fall back to raw parsing. */
    }
  }
  const [path = "", query = ""] = raw.replace(/^#\/?|^\/+/, "").split(/\?(.*)/);
  const [name = "", ...rest] = path.split("/");
  const page = pages.find(item => item === name) ?? "";
  const encodedId =
    page === "entity" || page === "slices" || page === "evals" || page === "research" || page === "ops" || page === "admin"
      ? rest.join("/")
      : "";
  let id = encodedId;
  try {
    id = decodeURIComponent(encodedId);
  } catch {
    /* Treat malformed escapes literally. */
  }
  return { page, id, params: new URLSearchParams(query) };
}

export const parseHash = parseUrl;

function currentLocationString() {
  if (location.hash.startsWith("#/")) return location.hash;
  return location.pathname + location.search;
}

export function migrateLegacyHash() {
  if (!location.hash.startsWith("#/")) return;
  const route = parseUrl(location.hash);
  const clean = buildUrl(route.page, route.id, Object.fromEntries(route.params));
  history.replaceState(null, "", clean);
}

export function isAppPath(pathname: string): boolean {
  const [first = ""] = pathname.replace(/^\/+/, "").split("/");
  return pages.includes(first as Page);
}

export function navigate(to: string, replace = false) {
  const route = parseUrl(to);
  const next = buildUrl(route.page, route.id, Object.fromEntries(route.params));
  if (location.pathname + location.search === next && !location.hash) return;
  if (replace) history.replaceState(null, "", next);
  else history.pushState(null, "", next);
  window.dispatchEvent(new Event(NAV_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener("hashchange", onChange);
  window.addEventListener(NAV_EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener(NAV_EVENT, onChange);
  };
}

export function useRoute() {
  const snapshot = useSyncExternalStore(subscribe, currentLocationString);
  return parseUrl(snapshot);
}

// Keep filters in the address without inserting one history entry per keystroke.
export function setParams(changes: Params) {
  const { page, id, params } = parseUrl(currentLocationString());
  const next = buildUrl(page, id, { ...Object.fromEntries(params), ...changes });
  history.replaceState(null, "", next);
  window.dispatchEvent(new Event(NAV_EVENT));
}
