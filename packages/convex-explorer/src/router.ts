import { useSyncExternalStore } from "react";

const pages = ["", "catalog", "entity", "claims", "slices", "conflicts", "ingest", "editions"] as const;
export type Page = (typeof pages)[number];
export type Route = { page: Page; id: string; params: URLSearchParams };
type Params = Record<string, string | undefined>;

export function buildHash(page: Page, id = "", params: Params = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) query.set(key, value);
  return "#/" + page + (id ? "/" + encodeURIComponent(id) : "") + (query.size ? "?" + query : "");
}

export function parseHash(hash: string): Route {
  const [path = "", query] = hash.replace(/^#\/?/, "").split(/\?(.*)/);
  const [name, ...rest] = path.split("/");
  const page = pages.find(item => item === name) ?? "";
  const raw = page === "entity" || page === "slices" ? rest.join("/") : "";
  let id = raw;
  try {
    id = decodeURIComponent(raw);
  } catch {
    /* Treat malformed escapes literally. */
  }
  return { page, id, params: new URLSearchParams(query) };
}

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}
export function useRoute() {
  const hash = useSyncExternalStore(subscribe, () => location.hash);
  return parseHash(hash);
}

// Keep filters in the address without inserting one history entry per keystroke.
export function setParams(changes: Params) {
  const { page, id, params } = parseHash(location.hash);
  history.replaceState(null, "", buildHash(page, id, { ...Object.fromEntries(params), ...changes }));
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}
