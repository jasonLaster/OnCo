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

export * from "./smartSearchParams";
import {
  EXAMPLE_QUERIES,
  SMART_SEARCH_CSS,
  SMART_SEARCH_PLACEHOLDER,
  filtersToUrlParams,
  sourceBadge,
  type ParseClaimQueryResult,
  type SmartSearchMeta,
  type UrlParams,
} from "./smartSearchParams";

const parseClaimQueryRef = makeFunctionReference<"action", { query: string; words?: boolean }, ParseClaimQueryResult>(
  "aiSearch:parseClaimQuery",
);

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
 * the Ask page. Ask passes `words`, which matches word lists and sends the question to no model. `run` resolves to the parsed result, or null when the text is empty or the action failed.
 */
export function useClaimQueryParser(words = false) {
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
        const parsed = { ...(await parseClaimQuery({ query: trimmed, ...(words && { words }) })), query: trimmed };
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
    [parseClaimQuery, words],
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
