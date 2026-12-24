import { useEffect, useState, type MouseEvent } from "react";
import { createRoot } from "react-dom/client";
import { ConvexProvider, ConvexReactClient, useAction, usePaginatedQuery, useQuery } from "convex/react";
import { makeFunctionReference, type FunctionReference } from "convex/server";
import { ArrowRight, ChevronDown, Moon, Search, Sun } from "lucide-react";
import "@fontsource-variable/public-sans";
import "@fontsource-variable/source-serif-4";
import "../editorialTokens.css";
import "./style.css";
import { useTheme } from "../useTheme";
import { evals } from "../evalData";
import type { InspectedRunSummary } from "../EvalRunPage";
import { Copier, Reader } from "./Reader";
import {
  Cover,
  Matrix,
  ReportsIndex,
  Story,
  findEditorialReport,
  findEditorialReportByRunKey,
  type EditorialReport,
} from "./Report";
import { RunJudgeSummaryCard } from "./JudgeSummary";
import {
  DEFAULT_RUN_FILTER,
  RUN_FILTERS,
  classifyRun,
  date,
  dev,
  formatSuiteMetric,
  groupOtherSuites,
  holdout,
  parseRunFilter,
  pickExampleRun,
  reportUrl,
  resolveLegacyEvalRedirect,
  runArmSummary,
  runCategoryLabel,
  runUrl,
  type RunFilterId,
} from "./model";

const evalInspectRunResultsRef = makeFunctionReference<"action">(
  "evalInspect:runResults",
) as FunctionReference<"action", "public", { key: string; caseId?: string }, InspectedRunSummary | null>;
const client = new ConvexReactClient(
  import.meta.env.VITE_EVAL_CONVEX_URL || import.meta.env.VITE_CONVEX_URL || "http://127.0.0.1:3210",
);
const cache = new Map<string, Promise<InspectedRunSummary | null>>();

function useReceipt(key: string, caseId?: string) {
  const inspect = useAction(evalInspectRunResultsRef);
  const code = key + "/" + (caseId ?? "");
  const [value, set] = useState<InspectedRunSummary | null | "failed">();
  useEffect(() => {
    let active = true;
    const request = cache.get(code) ?? inspect({ key, caseId });
    cache.set(code, request);
    if (cache.size > 32) cache.delete(cache.keys().next().value!);
    request.then(
      (v) => {
        if (active) set(v);
      },
      () => {
        cache.delete(code);
        if (active) set("failed");
      },
    );
    return () => {
      active = false;
    };
  }, [inspect, code, key, caseId]);
  return value;
}

function buildRunsUrl(type: RunFilterId, model: string, term: string, suiteId = "agent-ablation"): string {
  const next = new URLSearchParams();
  if (suiteId && suiteId !== "agent-ablation") {
    next.set("eval", suiteId);
  } else {
    if (type !== DEFAULT_RUN_FILTER) next.set("type", type);
    if (model) next.set("model", model);
  }
  if (term.trim()) next.set("q", term.trim());
  const qs = next.toString();
  return qs ? "/evals?" + qs : "/evals";
}

function Archive({ q, replace }: { q: URLSearchParams; replace: (url: string) => void }) {
  const catalog = useQuery(evals.catalog, {});
  const suiteGroups = groupOtherSuites(catalog);
  const requestedSuite = q.get("eval")?.trim() || "";
  const activeSuiteMeta = requestedSuite ? catalog?.find((s) => s.id === requestedSuite) : undefined;
  const activeSuite = activeSuiteMeta ? activeSuiteMeta.id : "agent-ablation";
  const isAgentSuite = activeSuite === "agent-ablation";

  const { results, status, loadMore } = usePaginatedQuery(
    evals.history,
    { suite: activeSuite },
    { initialNumItems: 75 },
  );
  // Load remaining pages up to 250 items for agent comparisons so sidebar counts reflect the full archive.
  useEffect(() => {
    if (isAgentSuite && status === "CanLoadMore" && results.length < 250) {
      loadMore(100);
    }
  }, [isAgentSuite, status, results.length, loadMore]);

  const runType = parseRunFilter(q.get("type"));
  const model = isAgentSuite ? q.get("model") || "" : "";
  const [term, setTerm] = useState(() => q.get("q") || "");

  useEffect(() => {
    const urlTerm = q.get("q") || "";
    if (urlTerm !== term) setTerm(urlTerm);
  }, [q]);

  const runs = isAgentSuite
    ? results.filter((r) => !r.exclusion && r.status === "complete" && r.report)
    : results.filter((r) => !r.exclusion);

  const counts = new Map<RunFilterId, number>();
  counts.set("all", runs.length);
  if (isAgentSuite) {
    for (const r of runs) {
      const cat = classifyRun(r);
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
  }

  const byType = !isAgentSuite || runType === "all" ? runs : runs.filter((r) => classifyRun(r) === runType);

  const modelCounts = new Map<string, number>();
  if (isAgentSuite) {
    for (const r of byType) {
      if (r.variant) modelCounts.set(r.variant, (modelCounts.get(r.variant) ?? 0) + 1);
    }
    // Keep any model currently selected in URL visible even if 0 matches in this category.
    if (model && !modelCounts.has(model)) modelCounts.set(model, 0);
  }
  const models = [...modelCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

  const activeFilter = RUN_FILTERS.find((f) => f.id === runType) ?? RUN_FILTERS[0]!;

  const filtered = byType.filter((r) => {
    if (model && r.variant !== model) return false;
    const needle = term.trim().toLowerCase();
    if (!needle) return true;
    const cat = isAgentSuite ? runCategoryLabel(classifyRun(r)) : activeSuiteMeta?.name ?? activeSuite;
    const haystack = [r.mode, r.variant, r.key, r.at, r.commit, r.reference, cat].join(" ").toLowerCase();
    return haystack.includes(needle);
  });

  function updateFilters(nextType: RunFilterId, nextModel: string, nextTerm: string, nextSuite = activeSuite) {
    setTerm(nextTerm);
    replace(buildRunsUrl(nextType, nextModel, nextTerm, nextSuite));
  }

  const hasNonDefault = !isAgentSuite || runType !== DEFAULT_RUN_FILTER || Boolean(model) || Boolean(term.trim());

  return (
    <div className="runs-layout">
      <aside className="runs-sidebar" aria-label="Evaluation filters">
        <div className="runs-nav-group">
          <div className="runs-nav-heading">Clinical evals</div>
          <ul className="runs-nav-list">
            {RUN_FILTERS.map((f) => {
              const c = counts.get(f.id) ?? 0;
              const active = isAgentSuite && f.id === runType;
              return (
                <li key={f.id}>
                  <button
                    type="button"
                    className={"runs-nav-btn" + (active ? " is-active" : "")}
                    aria-current={active ? "true" : undefined}
                    onClick={() => updateFilters(f.id, model, term, "agent-ablation")}
                  >
                    <span>{f.label}</span>
                    {isAgentSuite && <b>{c}</b>}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {isAgentSuite && models.length > 0 && (
          <div className="runs-nav-group">
            <div className="runs-nav-heading">Models</div>
            <ul className="runs-nav-list">
              <li>
                <button
                  type="button"
                  className={"runs-nav-btn" + (!model ? " is-active" : "")}
                  aria-current={!model ? "true" : undefined}
                  onClick={() => updateFilters(runType, "", term, "agent-ablation")}
                >
                  <span>All models</span>
                  <b>{byType.length}</b>
                </button>
              </li>
              {models.map(([name, c]) => {
                const active = model === name;
                return (
                  <li key={name}>
                    <button
                      type="button"
                      className={"runs-nav-btn" + (active ? " is-active" : "")}
                      aria-current={active ? "true" : undefined}
                      onClick={() => updateFilters(runType, active ? "" : name, term, "agent-ablation")}
                    >
                      <span>{name}</span>
                      <b>{c}</b>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {suiteGroups.length > 0 && (
          <div className="runs-nav-group">
            <div className="runs-nav-heading">Other suites</div>
            <div className="runs-families">
              {suiteGroups.map((group) => {
                const containsActive = group.suites.some((s) => s.id === activeSuite);
                return (
                  <details key={group.family} className="runs-family" open={containsActive}>
                    <summary>
                      <span>{group.family}</span>
                      <span className="runs-family-meta">
                        <b>{group.suites.length}</b>
                        <ChevronDown size={14} aria-hidden="true" />
                      </span>
                    </summary>
                    <ul className="runs-nav-list">
                      {group.suites.map((s) => {
                        const active = activeSuite === s.id;
                        return (
                          <li key={s.id}>
                            <button
                              type="button"
                              className={"runs-nav-btn" + (active ? " is-active" : "")}
                              aria-current={active ? "true" : undefined}
                              onClick={() => updateFilters(runType, "", "", s.id)}
                            >
                              <span>{s.name}</span>
                              <b>{s.count}</b>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                );
              })}
            </div>
          </div>
        )}
      </aside>

      <div className="runs-main">
        <div className="runs-head">
          <div className="kicker">
            Evaluations <span>/</span> {isAgentSuite ? activeFilter.label : activeSuiteMeta?.family ?? "Suite"}
          </div>
          <h1>{isAgentSuite ? activeFilter.label : activeSuiteMeta?.name ?? activeSuite}</h1>
          <p>{isAgentSuite ? activeFilter.description : activeSuiteMeta?.description ?? "Archived suite runs."}</p>
          {isAgentSuite && (
            <p className="runs-explainer">
              Each run grades how accurately AI models answer real clinical oncology cases using OnCo’s linked evidence
              graph compared to papers alone, entity lookup, or no tools.
            </p>
          )}
        </div>

        <div className="runs-mobile-filters" role="group" aria-label="Clinical eval categories">
          {RUN_FILTERS.map((f) => {
            const c = counts.get(f.id) ?? 0;
            const active = isAgentSuite && f.id === runType;
            return (
              <button
                key={f.id}
                type="button"
                className={"runs-mobile-pill" + (active ? " is-active" : "")}
                aria-pressed={active}
                onClick={() => updateFilters(f.id, model, term, "agent-ablation")}
              >
                {f.label}
                {isAgentSuite && <span>{c}</span>}
              </button>
            );
          })}
        </div>

        <div className="runs-toolbar">
          <label className="runs-search">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              aria-label="Search runs"
              value={term}
              placeholder={
                isAgentSuite
                  ? "Search by case set, model, date or run ID…"
                  : "Search by mode, commit, date or run ID…"
              }
              onChange={(e) => updateFilters(runType, model, e.target.value, activeSuite)}
            />
          </label>
          {hasNonDefault && (
            <button
              type="button"
              className="filter-reset"
              onClick={() => updateFilters(DEFAULT_RUN_FILTER, "", "", "agent-ablation")}
            >
              Reset
            </button>
          )}
        </div>

        <div className="run-list">
          {isAgentSuite
            ? filtered.map((r) => {
                const cat = classifyRun(r);
                const badges = runArmSummary(r);
                const linkedReport = findEditorialReportByRunKey(r.key);
                return (
                  <a className="run" key={r.key} href={runUrl(r.key)}>
                    <div className="run-main">
                      <div className="run-title-row">
                        <strong>{r.mode || "Model comparison"}</strong>
                        {runType === "all" && (
                          <span className={"run-badge run-badge-" + cat}>{runCategoryLabel(cat)}</span>
                        )}
                        {linkedReport && (
                          <span className="run-report-tag">Report {linkedReport.number}</span>
                        )}
                      </div>
                      {badges.length > 0 && (
                        <div className="run-scores">
                          {badges.map((b) => (
                            <span key={b.arm} className={b.highlight ? "score-chip highlight" : "score-chip"}>
                              {b.label} <b>{b.score}</b>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <span className="run-model">{r.variant}</span>
                    <span className="run-count">{r.cases} answers</span>
                    <time>{date(r.at)}</time>
                    <ArrowRight size={16} aria-hidden="true" />
                  </a>
                );
              })
            : filtered.map((r) => {
                const ok = r.exit === 0 && (r.misses ?? 0) === 0;
                const metrics = (r.metrics ?? []).slice(0, 4);
                return (
                  <div className="run run-suite-row" key={r.key}>
                    <div className="run-main">
                      <div className="run-title-row">
                        <strong>{r.mode || r.variant || activeSuiteMeta?.name || activeSuite}</strong>
                        <span className={"run-status-pill" + (ok ? " is-pass" : " is-warn")}>
                          {ok ? "Pass" : r.misses ? `${r.misses} misses` : `Exit ${r.exit ?? "?"}`}
                        </span>
                      </div>
                      {metrics.length > 0 && (
                        <div className="run-scores">
                          {metrics.map((m) => (
                            <span key={m.name} className="score-chip">
                              {m.name} <b>{formatSuiteMetric(m)}</b>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <span className="run-model">{r.variant || r.source || "—"}</span>
                    <span className="run-count">{r.cases ? `${r.cases} cases` : r.commit ? r.commit.slice(0, 7) : "—"}</span>
                    <time>{date(r.at)}</time>
                    <span aria-hidden="true" />
                  </div>
                );
              })}
        </div>

        {status === "CanLoadMore" ? (
          <button className="load-more" onClick={() => loadMore(100)}>
            Load more
          </button>
        ) : status !== "Exhausted" ? (
          <Loading />
        ) : !filtered.length ? (
          <p className="note">
            No matching runs in <b>{isAgentSuite ? activeFilter.label : activeSuiteMeta?.name ?? activeSuite}</b>.{" "}
            {isAgentSuite && runType !== "all" && (
              <button type="button" onClick={() => updateFilters("all", model, term, "agent-ablation")}>
                Show all agent runs
              </button>
            )}
          </p>
        ) : null}
        <p className="note">
          Showing {filtered.length} of {runs.length}{" "}
          {isAgentSuite ? "completed runs with archived reports" : "archived runs"}.
        </p>
      </div>
    </div>
  );
}

function Loading() {
  return (
    <div className="loading" role="status">
      Reading the archive…
    </div>
  );
}

function Study({
  report,
  runKey,
  path,
  q,
  change,
}: {
  report?: EditorialReport;
  runKey?: string;
  path: string;
  q: URLSearchParams;
  change: (url: string) => void;
}) {
  const key = runKey ?? (report ? report.runKey : path.slice("/evals/".length));
  const id = q.get("case") || undefined;
  const receipt = useReceipt(key);
  const selected = useReceipt(key, id);
  const detail = useQuery(evals.detail, { key, page: 0 });
  // Both featured receipts predate public input previews. Checked every rubric label
  // against commit b57b4087f. Never substitute a newer rubric on another run.
  const version =
    key === holdout || key === dev
      ? "77a86db6bc49189dd8648b223b6bcf8b9ada1934b02f8bd7a1b2caf7f2796532"
      : detail?.run.inputs;
  const inputs = useQuery(evals.inputs, id && version ? { suite: "agent-ablation", version } : "skip");

  if (receipt === "failed" || selected === "failed")
    return (
      <p role="alert">
        Couldn’t read this run. <button onClick={() => location.reload()}>Retry</button>
      </p>
    );
  if (receipt === undefined || selected === undefined)
    return (
      <>
        {report && !id && <Cover report={report} />}
        <Loading />
      </>
    );
  if (!receipt?.cases?.length || (id && !selected?.caseDetail?.arms.length))
    return (
      <div className="intro">
        <h1>{id ? "Case unavailable" : "No public answers available"}</h1>
        <a href={id ? path : "/evals/runs"}>Back to {id ? "summary" : "runs"}</a>
      </div>
    );
  if (id && selected?.caseDetail)
    return (
      <Reader
        cases={receipt.cases}
        item={selected.caseDetail}
        graphSkill={receipt.graphSkill}
        input={inputs?.find((x) => x.id === id)}
        runKey={key}
        path={path}
        q={q}
        backLabel={report ? `Report ${report.number}` : "All cases"}
        change={change}
      />
    );

  const linkedReport = report ? undefined : findEditorialReportByRunKey(key);
  const runCategory = detail?.run ? classifyRun(detail.run) : undefined;

  return (
    <>
      {report ? (
        <Cover report={report} />
      ) : (
        <div className="intro">
          <div className="run-detail-crumbs">
            <a href="/evals">← All runs</a>
            {runCategory && (
              <span className={"run-badge run-badge-" + runCategory}>{runCategoryLabel(runCategory)}</span>
            )}
          </div>
          <h1>{detail?.run.mode || receipt.set || "Model comparison"}</h1>
          <p>
            {detail?.run.variant || receipt.model} · {detail && date(detail.run.at)} · {key.slice(0, 8)}
          </p>
          {linkedReport && (
            <a href={reportUrl(linkedReport.slug)}>
              Read Report {linkedReport.number} <ArrowRight />
            </a>
          )}
        </div>
      )}
      {!report && (
        <RunJudgeSummaryCard key={key + "-judge"} cases={receipt.cases} path={path} graphSkill={receipt.graphSkill} />
      )}
      <Matrix key={key} cases={receipt.cases} path={path} graphSkill={receipt.graphSkill} />
      {report && (
        <>
          <div className="report-run-link">
            <a href={runUrl(key)}>
              {report.runLinkLabel} <ArrowRight />
            </a>
          </div>
          <RunJudgeSummaryCard key={key + "-report-judge"} cases={receipt.cases} path={path} graphSkill={receipt.graphSkill} />
          <Story report={report} />
        </>
      )}
    </>
  );
}

function Examples({ q, change }: { q: URLSearchParams; change: (url: string) => void }) {
  const history = useQuery(evals.history, { suite: "agent-ablation", paginationOpts: { numItems: 60, cursor: null } });
  const run = history && pickExampleRun(history.page);
  if (history === undefined) return <Loading />;
  if (!run)
    return (
      <div className="intro">
        <h1>No finished chart run yet</h1>
        <a href="/evals">Browse all runs</a>
      </div>
    );
  return (
    <>
      <div className="intro">
        <div className="kicker">Worked examples</div>
        <h1>How an agent uses OnCo on a patient chart</h1>
        <p>
          Synthetic charts, the question each patient asked, the exact prompt, every tool set’s answer and every tool
          call behind the OnCo graph answer. This page always shows the latest finished run, including its misses. To
          give your own agent the same tools, see <a href="/#getting-started">Getting started</a>.
        </p>
        <p>
          Latest run: {run.mode} · {date(run.at)} · <a href={runUrl(run.key)}>full run</a>
        </p>
      </div>
      <Study key={run.key + "/" + q.get("case")} runKey={run.key} path="/evals/examples" q={q} change={change} />
    </>
  );
}

function App() {
  const [dark, toggleDark] = useTheme();
  const [url, set] = useState(() => {
    const redirected = resolveLegacyEvalRedirect(location.href);
    if (redirected) {
      history.replaceState(null, "", redirected);
      return new URL(redirected, location.origin);
    }
    return new URL(location.href);
  });
  const path = url.pathname.replace(/\/$/, "");
  const id = url.searchParams.get("case");
  const isRunsArchive = path === "/evals" || path === "/evals/runs";
  const isReportsIndex = path === "/evals/reports";
  const isExamples = path === "/evals/examples";
  const reportSlug = path.startsWith("/evals/reports/") ? path.slice("/evals/reports/".length) : undefined;
  const activeReport = reportSlug ? findEditorialReport(reportSlug) : undefined;

  useEffect(() => {
    const back = () => {
      const redirected = resolveLegacyEvalRedirect(location.href);
      if (redirected) {
        history.replaceState(null, "", redirected);
        set(new URL(redirected, location.origin));
      } else {
        set(new URL(location.href));
      }
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);

  useEffect(() => {
    const title = id
      ? id
      : isRunsArchive
        ? "Evaluation runs"
        : isReportsIndex
          ? "Evaluation reports"
          : activeReport
            ? activeReport.title
            : "Evaluation run";
    document.title = title + " · OnCo";
  }, [path, id, isRunsArchive, isReportsIndex, activeReport]);

  function change(to: string) {
    history.pushState(null, "", to);
    set(new URL(location.href));
  }

  function replace(to: string) {
    history.replaceState(null, "", to);
    set(new URL(location.href));
  }

  function navigate(e: MouseEvent) {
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
      !a.pathname.startsWith("/evals")
    )
      return;
    e.preventDefault();
    change(a.href);
    window.scrollTo(0, 0);
    document.querySelector("main")?.focus({ preventScroll: true });
  }

  return (
    <div onClick={navigate}>
      <header>
        <nav>
          <a href="/" className="brand">
            <i aria-hidden="true" />
            OnCo
          </a>
          <div className="nav-links">
            <a href="/entities">Entities</a>
            <span className="nav-sep" aria-hidden="true">·</span>
            <a href="/claims">Claims</a>
            <a href="/decisions">Decisions</a>
            <span className="nav-sep" aria-hidden="true">·</span>
            <a href="/graph">Graph</a>
            <a href="/evals" aria-current="page">
              Evals
            </a>
            <a href="/ops">Ops</a>
            <span className="nav-sep" aria-hidden="true">·</span>
            <a href="/blog">Blog</a>
          </div>
          <div className="nav-actions">
            <a
              href="https://github.com/jasonLaster/OnCo"
              target="_blank"
              rel="noopener noreferrer"
              className="nav-icon-link"
              aria-label="OnCo on GitHub"
              title="OnCo on GitHub"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.2-3.4-1.2-.4-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5a3.9 3.9 0 0 1 1-2.7 3.6 3.6 0 0 1 .1-2.7s.8-.3 2.8 1a9.5 9.5 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1a3.6 3.6 0 0 1 .1 2.7 3.9 3.9 0 0 1 1 2.7c0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9v2.8c0 .3.2.6.7.5A10 10 0 0 0 12 2Z" />
              </svg>
            </a>
            <button
              type="button"
              className="theme-btn"
              aria-label={dark ? "Use light mode" : "Use dark mode"}
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
              onClick={toggleDark}
            >
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <Copier key={url.href} value={url.href} title="Copy link" />
          </div>
        </nav>
      </header>
      <main tabIndex={-1}>
        {isRunsArchive ? (
          <Archive q={url.searchParams} replace={replace} />
        ) : isExamples ? (
          <Examples q={url.searchParams} change={change} />
        ) : isReportsIndex ? (
          <ReportsIndex />
        ) : reportSlug && !activeReport ? (
          <div className="intro">
            <div className="kicker">Evaluations / Reports</div>
            <h1>Report not found</h1>
            <p>No published evaluation report matches “{reportSlug}”.</p>
            <a href="/evals">← Back to runs</a>
          </div>
        ) : (
          <Study key={path + "/" + id} report={activeReport} path={path} q={url.searchParams} change={change} />
        )}
      </main>
      <footer>
        OnCo · Evals <span>Synthetic cases · Research only</span>
      </footer>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <ConvexProvider client={client}>
    <App />
  </ConvexProvider>,
);
