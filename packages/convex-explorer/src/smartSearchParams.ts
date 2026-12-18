/**
 * The pure half of the natural-language search: the parser's result type, its mapping onto the Claims page's URL
 * params, and the bar's copy and styles. It imports nothing from Convex, so its tests also run under the
 * repository's root Vitest install, which does not include this package's dependencies.
 */
export type ClaimSortChoice = "priority" | "newest" | "relevance";

export type ParsedClaimFilters = {
  cancer?: string;
  subtype?: string;
  setting?: string;
  stage?: string;
  rcb?: string;
  drug?: string;
  target?: string;
  payload?: string;
  endpoint?: string;
  claimKind?: string;
  signal?: string;
  onlyDecisions?: boolean;
  onlyConflicts?: boolean;
  hideZero?: boolean;
  sort?: ClaimSortChoice;
  q?: string;
};

export type ParseClaimQueryResult = {
  filters: ParsedClaimFilters;
  explanation: string;
  appliedCount: number;
  mode: "ai-gateway" | "fallback";
  model: string | null;
  warning?: string;
};

export type SmartSearchMeta = {
  query: string;
  explanation: string;
  mode: "ai-gateway" | "fallback";
  model: string | null;
};

export type UrlParams = Record<string, string | undefined>;


const FACET_PARAMS = [
  "cancer",
  "subtype",
  "setting",
  "stage",
  "rcb",
  "drug",
  "target",
  "payload",
  "endpoint",
  "claimKind",
] as const;
const SORTS: readonly string[] = ["priority", "newest", "relevance"];

/**
 * Convert the action's filters into the Claims page's URL search params.
 * Every key the search owns is present: a value to set it, `undefined` to
 * clear it, so a new search replaces the old filters instead of stacking on
 * them. Pagination and the open claim are always reset.
 * (The Claims page reads `inDecision` and `conflict`.)
 */
export function filtersToUrlParams(filters: ParsedClaimFilters | null | undefined): UrlParams {
  const f = filters ?? {};
  const out: UrlParams = {};
  for (const key of FACET_PARAMS) {
    const value = f[key];
    out[key] = typeof value === "string" && value.trim() ? value.trim() : undefined;
  }
  out.signal = typeof f.signal === "string" && f.signal.trim() ? f.signal.trim() : undefined;
  out.inDecision = f.onlyDecisions ? "1" : undefined;
  out.conflict = f.onlyConflicts ? "1" : undefined;
  out.hasConflict = undefined;
  out.hideZero = f.hideZero ? "1" : undefined;
  out.sort = typeof f.sort === "string" && SORTS.includes(f.sort) ? f.sort : undefined;
  out.q = typeof f.q === "string" && f.q.trim() ? f.q.trim() : undefined;
  out.offset = undefined;
  out.claimKey = undefined;
  out.claimId = undefined;
  return out;
}

/** Badge text for the confirmation banner. */
export function sourceBadge(result: Pick<ParseClaimQueryResult, "mode" | "model">): string {
  return result.mode === "ai-gateway" && result.model ? `AI Gateway · ${result.model}` : "Local parser";
}

export const EXAMPLE_QUERIES: readonly string[] = [
  "adjuvant TNBC capecitabine survival",
  "HER2+ metastatic T-DXd safety conflicts",
  "stage III NSCLC durvalumab decision claims",
  "BRCA olaparib toxicity",
];

export const SMART_SEARCH_PLACEHOLDER =
  "Describe what you're looking for — e.g. 'adjuvant TNBC pembrolizumab safety with RCB-II' or 'conflicting NSCLC osimertinib OS claims'";

export const SMART_SEARCH_CSS = `
.smart-search { display: grid; gap: 8px; margin: 0 0 12px; }
.smart-search-bar { display: flex; align-items: center; gap: 8px; padding: 4px 4px 4px 12px; background: var(--paper); border: 1px solid var(--border); border-radius: 10px; }
.smart-search-bar:focus-within { border-color: var(--accent); box-shadow: 0 0 0 3px var(--wash); }
.smart-search-icon { flex: none; width: 16px; height: 16px; color: var(--accent); }
.smart-search-input { flex: 1; min-width: 0; padding: 7px 0; font: inherit; color: var(--ink); background: transparent; border: 0; outline: 0; }
.smart-search-input::placeholder { color: var(--muted); }
.smart-search .smart-search-submit { display: inline-flex; align-items: center; gap: 6px; flex: none; padding: 6px 12px; font: inherit; font-weight: 600; color: #fff; background: var(--accent); border: 0; border-radius: 7px; cursor: pointer; }
:root[data-theme="dark"] .smart-search .smart-search-submit { color: #06201d; }
.smart-search .smart-search-submit:disabled { opacity: 0.55; cursor: default; }
.smart-search-spinner { width: 12px; height: 12px; border: 2px solid currentColor; border-right-color: transparent; border-radius: 50%; animation: smart-search-spin 0.7s linear infinite; }
@keyframes smart-search-spin { to { transform: rotate(360deg); } }
.smart-search-examples { display: flex; flex-wrap: wrap; gap: 6px; }
.smart-search .smart-search-chip { padding: 2px 10px; font: inherit; font-size: 12px; color: var(--muted); background: transparent; border: 1px solid var(--border); border-radius: 999px; cursor: pointer; }
.smart-search .smart-search-chip:hover:not(:disabled) { color: var(--ink); border-color: var(--accent); background: var(--wash); }
.smart-search .smart-search-chip:disabled { opacity: 0.55; cursor: default; }
.smart-search-result { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; padding: 8px 12px; background: var(--wash); border: 1px solid var(--border); border-radius: 8px; }
.smart-search-result-text { flex: 1 1 240px; min-width: 0; }
.smart-search-badge { padding: 1px 8px; font-size: 11px; color: var(--muted); background: var(--paper); border: 1px solid var(--border); border-radius: 999px; white-space: nowrap; }
.smart-search .smart-search-dismiss { padding: 2px 8px; font: inherit; font-size: 12px; color: var(--muted); background: transparent; border: 0; border-radius: 6px; cursor: pointer; }
.smart-search .smart-search-dismiss:hover { color: var(--ink); background: var(--paper); }
.smart-search-error { margin: 0; padding: 8px 12px; color: var(--amber); background: var(--warning); border: 1px solid var(--gold); border-radius: 8px; }
`;
