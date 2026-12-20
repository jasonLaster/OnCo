import { createContext, useContext } from "react";

/**
 * Deterministic key for a Convex query call so SSR-prefetched data matches exact component args
 * and never leaks stale data when client-side navigation changes filters or entity IDs.
 */
export function ssrQueryKey(name: string, args: unknown): string {
  if (!args || typeof args !== "object") return `${name}:{}`;
  const clean: Record<string, unknown> = {};
  for (const k of Object.keys(args as Record<string, unknown>).sort()) {
    const v = (args as Record<string, unknown>)[k];
    if (v !== undefined) clean[k] = v;
  }
  return `${name}:${JSON.stringify(clean)}`;
}

export interface SsrPayload {
  /** Full canonical URL rendered on the server so client hydration matches `Copier` & initial state. */
  url?: string;
  /** Map of `ssrQueryKey(queryName, args)` -> resolved Convex query value (including `null` for 404). */
  queries: Record<string, unknown>;
}

const SsrContext = createContext<SsrPayload | null>(null);

export const SsrProvider = SsrContext.Provider;

/**
 * Returns live reactive Convex data once subscribed; during SSR and initial client hydration
 * returns the exact server-prefetched value for `(name, args)` so first paint has zero loading flash.
 */
export function useSsrFallback<T>(
  live: T | undefined,
  name: string,
  args: Record<string, unknown> | "skip",
): T | undefined {
  const ssr = useContext(SsrContext);
  if (live !== undefined || args === "skip" || !ssr) return live;
  const key = ssrQueryKey(name, args);
  return Object.prototype.hasOwnProperty.call(ssr.queries, key) ? (ssr.queries[key] as T) : undefined;
}

export function readSsrPayloadFromDom(): SsrPayload | null {
  if (typeof document === "undefined") return null;
  const el = document.getElementById("__ONCO_SSR__");
  if (!el?.textContent) return null;
  try {
    const parsed = JSON.parse(el.textContent) as SsrPayload;
    if (parsed && typeof parsed === "object" && parsed.queries && typeof parsed.queries === "object") {
      return parsed;
    }
  } catch {
    /* Ignore malformed SSR payload and fall back to live client rendering. */
  }
  return null;
}
