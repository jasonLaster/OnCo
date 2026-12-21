import { useEffect, useState, type MouseEvent } from "react";
import { createRoot } from "react-dom/client";
import { ConvexProvider, ConvexReactClient, useAction, usePaginatedQuery, useQuery } from "convex/react";
import { makeFunctionReference, type FunctionReference } from "convex/server";
import { ArrowRight, Moon, Sun } from "lucide-react";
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
  holdout,
  parseRunFilter,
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

function buildRunsUrl(type: RunFilterId, model: string, term: string): string {
  const next = new URLSearchParams();
  if (type !== DEFAULT_RUN_FILTER) next.set("type", type);
  if (model) next.set("model", model);
  if (term.trim()) next.set("q", term.trim());
  const qs = next.toString();
  return qs ? "/evals/runs?" + qs : "/evals/runs";
}

function Archive({ q, replace }: { q: URLSearchParams; replace: (url: string) => void }) {
  const { results, status, loadMore } = usePaginatedQuery(
    evals.history,
    { suite: "agent-ablation" },
    { initialNumItems: 75 },
  );
  // Load remaining pages up to 250 items so category counts reflect the full archive.
  useEffect(() => {
    if (status === "CanLoadMore" && results.length < 250) {
      loadMore(100);
    }
  }, [status, results.length, loadMore]);

  const runType = parseRunFilter(q.get("type"));
  const model = q.get("model") || "";
  const [term, setTerm] = useState(() => q.get("q") || "");

  useEffect(() => {
    const urlTerm = q.get("q") || "";
    if (urlTerm !== term) setTerm(urlTerm);
  }, [q]);

  const runs = results.filter((r) => !r.exclusion && r.status === "complete" && r.report);

  const counts = new Map<RunFilterId, number>();
  counts.set("all", runs.length);
  for (const r of runs) {
    const cat = classifyRun(r);
    counts.set(cat, (counts.get(cat) ?? 0) + 1);
  }

  const byType = runType === "all" ? runs : runs.filter((r) => classifyRun(r) === runType);
  const models = Array.from(new Set(runs.map((r) => r.variant).filter((v): v is string => !!v)));
  const activeFilter = RUN_FILTERS.find((f) => f.id === runType) ?? RUN_FILTERS[0]!;

  const filtered = byType.filter((r) => {
    if (model && r.variant !== model) return false;
    const cat = classifyRun(r);
    const haystack = [r.mode, r.variant, r.key, r.at, runCategoryLabel(cat)].join(" ").toLowerCase();
    return haystack.includes(term.trim().toLowerCase());
  });

  function updateFilters(nextType: RunFilterId, nextModel: string, nextTerm: string) {
    setTerm(nextTerm);
    replace(buildRunsUrl(nextType, nextModel, nextTerm));
  }

  return (
    <>
      <div className="intro">
        <div className="kicker">
          Evaluations <span>/</span> Runs archive
        </div>
        <h1>Evaluation runs</h1>
        <p>{activeFilter.description}</p>
      </div>

      <div className="run-type-bar" role="group" aria-label="Filter by run type">
        {RUN_FILTERS.map((f) => {
          const count = counts.get(f.id) ?? 0;
          const active = f.id === runType;
          return (
            <button
              key={f.id}
              type="button"
              className="type-pill"
              aria-pressed={active}
              onClick={() => updateFilters(f.id, model, term)}
            >
              <span>{f.label}</span>
              <b>{count}</b>
            </button>
          );
        })}
      </div>

      <div className="filters">
        <input
          aria-label="Search runs"
          value={term}
          placeholder="Search by case set, model, date or run ID"
          onChange={(e) => updateFilters(runType, model, e.target.value)}
        />
        <select
          aria-label="Filter by model"
          value={model}
          onChange={(e) => updateFilters(runType, e.target.value, term)}
        >
          <option value="">All models</option>
          {models.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
        {(runType !== DEFAULT_RUN_FILTER || model || term) && (
          <button
            type="button"
            className="filter-reset"
            onClick={() => updateFilters(DEFAULT_RUN_FILTER, "", "")}
          >
            Reset
          </button>
        )}
      </div>

      <div className="run-list">
        {filtered.map((r) => {
          const cat = classifyRun(r);
          const badges = runArmSummary(r);
          return (
            <a className="run" key={r.key} href={runUrl(r.key)}>
              <div className="run-main">
                <div className="run-title-row">
                  <strong>{r.mode || "Model comparison"}</strong>
                  <span className={"run-badge run-badge-" + cat}>{runCategoryLabel(cat)}</span>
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
              <ArrowRight />
            </a>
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
          No matching runs in <b>{activeFilter.label}</b>.{" "}
          {runType !== "all" && (
            <button type="button" onClick={() => updateFilters("all", model, term)}>
              Show all run types
            </button>
          )}
        </p>
      ) : null}
      <p className="note">
        Showing {filtered.length} of {runs.length} completed runs with archived reports.
      </p>
    </>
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
  path,
  q,
  change,
}: {
  report?: EditorialReport;
  path: string;
  q: URLSearchParams;
  change: (url: string) => void;
}) {
  const key = report ? report.runKey : path.slice("/evals/".length);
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
            <a href="/evals/runs">← All runs</a>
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
  const isReportsIndex = path === "/evals" || path === "/evals/reports";
  const reportSlug = path.startsWith("/evals/reports/") ? path.slice("/evals/reports/".length) : undefined;
  const activeReport = reportSlug ? findEditorialReport(reportSlug) : undefined;
  const isReportView = isReportsIndex || !!reportSlug;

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
      : isReportsIndex
        ? "Evaluation reports"
        : activeReport
          ? activeReport.title
          : path === "/evals/runs"
            ? "Evaluation runs"
            : "Evaluation run";
    document.title = title + " · OnCo";
  }, [path, id, isReportsIndex, activeReport]);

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
            <a href="/claims">Claims</a>
            <a href="/decisions">Decisions</a>
            <a href="/graph">Graph</a>
            <a href="/entities">Entities</a>
            <a href="/evals" aria-current="page">
              Evals
            </a>
            <a href="/ops">Ops</a>
          </div>
          <div className="bar-actions">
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
        {!id && (
          <div className="review-subbar">
            <div className="switch" role="navigation" aria-label="Evaluations views">
              <a href="/evals" className="switch-link" aria-current={isReportView ? "page" : undefined}>
                Reports
              </a>
              <a href="/evals/runs" className="switch-link" aria-current={!isReportView ? "page" : undefined}>
                Runs
              </a>
            </div>
          </div>
        )}
        {isReportsIndex ? (
          <ReportsIndex />
        ) : path === "/evals/runs" ? (
          <Archive q={url.searchParams} replace={replace} />
        ) : reportSlug && !activeReport ? (
          <div className="intro">
            <div className="kicker">Evaluations / Reports</div>
            <h1>Report not found</h1>
            <p>No published evaluation report matches “{reportSlug}”.</p>
            <a href="/evals">← Back to reports</a>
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
