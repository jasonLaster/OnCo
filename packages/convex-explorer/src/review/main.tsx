import { useEffect, useState, type MouseEvent } from "react";
import { createRoot } from "react-dom/client";
import { ConvexProvider, ConvexReactClient, useAction, usePaginatedQuery, useQuery } from "convex/react";
import { makeFunctionReference, type FunctionReference } from "convex/server";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import "@fontsource-variable/public-sans";
import "@fontsource-variable/source-serif-4";
import "./style.css";
import { evals } from "../evalData";
import type { InspectedRunSummary } from "../EvalRunPage";
import { Copier, Reader } from "./Reader";
import { Cover, Matrix, Story } from "./Report";
import { holdout, dev, date, runUrl } from "./model";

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

function Archive() {
  const { results, status, loadMore } = usePaginatedQuery(
    evals.history,
    { suite: "agent-ablation" },
    { initialNumItems: 75 },
  );
  const [term, set] = useState("");
  const [model, pick] = useState("");
  const runs = results.filter((r) => !r.exclusion && r.status === "complete" && r.report);
  const filtered = runs.filter(
    (r) =>
      (!model || r.variant === model) &&
      [r.mode, r.variant, r.key, r.at].join(" ").toLowerCase().includes(term.toLowerCase()),
  );
  return (
    <>
      <div className="intro">
        <div className="kicker">Model comparison</div>
        <h1>Evaluation runs</h1>
      </div>
      <div className="filters">
        <input
          aria-label="Search runs"
          value={term}
          placeholder="Search by case set, date or run ID"
          onChange={(e) => set(e.target.value)}
        />
        <select aria-label="Filter by model" value={model} onChange={(e) => pick(e.target.value)}>
          <option value="">All models</option>
          {Array.from(new Set(runs.map((r) => r.variant).filter(Boolean))).map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </div>
      {filtered.map((r) => (
        <a className="run" key={r.key} href={runUrl(r.key)}>
          <strong>{r.mode || "Model comparison"}</strong>
          <span>{r.variant}</span>
          <span>{r.cases} answers</span>
          <time>{date(r.at)}</time>
          <ArrowRight />
        </a>
      ))}
      {status === "CanLoadMore" ? (
        <button onClick={() => loadMore(75)}>Load more</button>
      ) : status !== "Exhausted" ? (
        <Loading />
      ) : !filtered.length ? (
        <p>No matching runs.</p>
      ) : null}
      <p className="note">
        Completed model comparisons with an archived report.{" "}
        <a href="/evals?view=history">
          All suites and interrupted runs <ArrowUpRight size={13} />
        </a>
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
function Study({ path, q, change }: { path: string; q: URLSearchParams; change: (url: string) => void }) {
  const report = path === "/review";

  const key = report ? holdout : path.slice("/review/".length);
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
        {report && !id && <Cover />}
        <Loading />
      </>
    );
  if (!receipt?.cases?.length || (id && !selected?.caseDetail?.arms.length))
    return (
      <div className="intro">
        <h1>{id ? "Case unavailable" : "No public answers available"}</h1>
        <a href={id ? path : "/review/runs"}>Back to {id ? "summary" : "runs"}</a> ·{" "}
        <a href={"/evals/runs/" + encodeURIComponent(key)}>
          Original record <ArrowUpRight size={13} />
        </a>
      </div>
    );
  if (id && selected?.caseDetail)
    return (
      <Reader
        cases={receipt.cases}
        item={selected.caseDetail}
        graphSkill={receipt.graphSkill}
        input={inputs?.find((x) => x.id === id)}
        path={path}
        q={q}
        change={change}
      />
    );
  return (
    <>
      {report ? (
        <Cover />
      ) : (
        <div className="intro">
          <a href="/review/runs">← All runs</a>
          <h1>{detail?.run.mode || receipt.set || "Model comparison"}</h1>
          <p>
            {detail?.run.variant || receipt.model} · {detail && date(detail.run.at)} · {key.slice(0, 8)}
          </p>
          {[holdout, dev].includes(key) && (
            <a href="/review">
              Read report 01 <ArrowRight />
            </a>
          )}
        </div>
      )}
      <Matrix key={key} cases={receipt.cases} path={path} graphSkill={receipt.graphSkill} />
      <a href={report ? runUrl(key) : "/evals/runs/" + key}>
        {report ? (
          <>
            Open the holdout run <ArrowRight />
          </>
        ) : (
          <>
            Original run record <ArrowUpRight />
          </>
        )}
      </a>
      {report && <Story />}
    </>
  );
}
function App() {
  const [url, set] = useState(() => new URL(location.href));
  const path = url.pathname.replace(/\/$/, "");
  const id = url.searchParams.get("case");
  useEffect(() => {
    const back = () => set(new URL(location.href));
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  useEffect(() => {
    document.title =
      (id || (path === "/review" ? "Does the graph change the answer?" : "Evaluation runs")) + " · OnCo";
  }, [path, id]);
  function change(to: string) {
    history.pushState(null, "", to);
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
      !a.pathname.startsWith("/review")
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
          <a href="/evidence" className="brand">
            <i aria-hidden="true" />
            OnCo
          </a>
          <div className="nav-links">
            <a href="/evidence">Claims</a>
            <a href="/evidence/decisions">Decisions</a>
            <a href="/evidence/graph">Graph</a>
            <a href="/entities">Entities</a>
            <a href="/review" aria-current="page">
              Evaluations
            </a>
          </div>
          <Copier key={url.href} value={url.href} title="Copy link" />
        </nav>
      </header>
      <main tabIndex={-1}>
        {!id && (
          <div className="review-subbar">
            <div className="switch" role="navigation" aria-label="Evaluations views">
              <a href="/review" className="switch-link" aria-current={path === "/review" ? "page" : undefined}>
                Report
              </a>
              <a href="/review/runs" className="switch-link" aria-current={path !== "/review" ? "page" : undefined}>
                Runs
              </a>
            </div>
          </div>
        )}
        {path === "/review/runs" ? (
          <Archive />
        ) : (
          <Study key={path + "/" + id} path={path} q={url.searchParams} change={change} />
        )}
      </main>
      <footer>
        OnCo · Evaluations <span>Synthetic cases · Research only</span>
        <a href="/evals">
          Classic Explorer <ArrowUpRight size={14} />
        </a>
      </footer>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <ConvexProvider client={client}>
    <App />
  </ConvexProvider>,
);
