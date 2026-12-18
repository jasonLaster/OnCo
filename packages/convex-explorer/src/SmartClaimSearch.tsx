/**
 * Natural-language claim search bar.
 *
 * The reader types a phrase ("adjuvant TNBC pembrolizumab safety"); the Convex
 * action `aiSearch:parseClaimQuery` turns it into structured filters, which
 * are handed to `onApplyFilters` as URL search params so the Claims list
 * updates live and every applied filter shows up as an editable pill.
 *
 * Wiring (done by the host, not here):
 *   <SmartClaimSearch onApplyFilters={(params, meta) => setParams(params)} />
 * `params` holds every filter key, `undefined` where the new search clears an
 * old filter, so passing it straight to `setParams` replaces the filter set.
 *
 * Class names (all prefixed `smart-search`, styled by SMART_SEARCH_CSS below,
 * which is injected once through a hoisted <style>; move it into style.css
 * and drop the <style> element if you prefer a single stylesheet):
 *   .smart-search            wrapper
 *   .smart-search-bar        the input row (icon, input, button)
 *   .smart-search-icon       sparkle icon
 *   .smart-search-input      text input
 *   .smart-search-submit     "Apply filters" button
 *   .smart-search-spinner    loading spinner inside the button
 *   .smart-search-examples   row of example chips
 *   .smart-search-chip       one example chip
 *   .smart-search-result     confirmation banner (role="status")
 *   .smart-search-result-text  explanation sentence
 *   .smart-search-badge      "AI Gateway · model" / "Local parser"
 *   .smart-search-dismiss    Dismiss button
 *   .smart-search-error      failure message (role="alert")
 */
import { useAction } from "convex/react";
import { makeFunctionReference } from "convex/server";
import { useCallback, useState, type FormEvent } from "react";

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

const parseClaimQueryRef = makeFunctionReference<"action", { query: string }, ParseClaimQueryResult>(
  "aiSearch:parseClaimQuery",
);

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

function SparkleIcon() {
  return (
    <svg
      className="smart-search-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8L11 3z" />
      <path d="M19 15l.7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15z" />
    </svg>
  );
}

export type ParsedQuery = ParseClaimQueryResult & { query: string };

/**
 * The one call to `aiSearch:parseClaimQuery`, shared by the search bar, the Claims toolbar's Interpret button and
 * the Ask page. `run` resolves to the parsed result, or null when the text is empty or the action failed.
 */
export function useClaimQueryParser() {
  const parseClaimQuery = useAction(parseClaimQueryRef);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ParsedQuery | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = useCallback(
    async (text: string): Promise<ParsedQuery | null> => {
      const trimmed = text.trim();
      if (!trimmed) return null;
      setLoading(true);
      setError(null);
      try {
        const parsed = { ...(await parseClaimQuery({ query: trimmed })), query: trimmed };
        setResult(parsed);
        return parsed;
      } catch {
        setResult(null);
        setError("Couldn't interpret that search. Use the filter menu instead, or try again.");
        return null;
      } finally {
        setLoading(false);
      }
    },
    [parseClaimQuery],
  );
  const reset = useCallback(() => {
    setResult(null);
    setError(null);
  }, []);
  return { run, loading, result, error, reset };
}

export function SmartClaimSearch({
  onApplyFilters,
  disabled = false,
  initialQuery = "",
}: {
  onApplyFilters: (params: UrlParams, meta: SmartSearchMeta) => void;
  disabled?: boolean;
  initialQuery?: string;
}) {
  const parser = useClaimQueryParser();
  const { loading, result, error } = parser;
  const [query, setQuery] = useState(initialQuery);

  const run = async (text: string) => {
    if (loading || disabled) return;
    const parsed = await parser.run(text);
    if (parsed)
      onApplyFilters(filtersToUrlParams(parsed.filters), {
        query: parsed.query,
        explanation: parsed.explanation,
        mode: parsed.mode,
        model: parsed.model,
      });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(query);
  };

  return (
    <section className="smart-search" aria-label="Natural-language claim search">
      <style href="smart-claim-search" precedence="default">
        {SMART_SEARCH_CSS}
      </style>
      <form className="smart-search-bar" onSubmit={submit}>
        <SparkleIcon />
        <input
          className="smart-search-input"
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder={SMART_SEARCH_PLACEHOLDER}
          aria-label="Describe the claims you want to find"
          disabled={disabled}
          maxLength={500}
        />
        <button className="smart-search-submit" type="submit" disabled={disabled || loading || !query.trim()}>
          {loading && <span className="smart-search-spinner" aria-hidden="true" />}
          {loading ? "Applying…" : "Apply filters"}
        </button>
      </form>
      {!result && !error && (
        <div className="smart-search-examples">
          {EXAMPLE_QUERIES.map(example => (
            <button
              key={example}
              type="button"
              className="smart-search-chip"
              disabled={disabled || loading}
              onClick={() => {
                setQuery(example);
                void run(example);
              }}
            >
              {example}
            </button>
          ))}
        </div>
      )}
      {result && (
        <div className="smart-search-result" role="status">
          <span className="smart-search-result-text">{result.explanation}</span>
          <span className="smart-search-badge" title={result.warning}>
            {sourceBadge(result)}
          </span>
          <button className="smart-search-dismiss" type="button" onClick={parser.reset}>
            Dismiss
          </button>
        </div>
      )}
      {error && (
        <p className="smart-search-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
