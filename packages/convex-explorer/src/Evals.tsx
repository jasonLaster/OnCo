import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { usePaginatedQuery, useQuery } from "convex/react";
import {
  ArrowDown, ArrowLeft, ArrowLeftRight, ArrowUpRight, Bot, CheckCircle2, ChevronDown, ChevronRight, Columns2,
  CircleAlert, CircleDashed, Clock3, Database, FileCode2, FileText, History, Layers3, ListFilter,
  ListChecks, LockKeyhole, MessageCircleQuestion, Network, Search, ShieldCheck, TriangleAlert, X, type LucideIcon,
} from "lucide-react";
import { buildUrl, navigate, setParams } from "./router";
import { Empty, SearchBox, Skeleton } from "./ui";
import {
  attention, cases, compareCases, date, delta, evals, filterCases, fraction, gateMiss, latestRun, number, sample, source, status, trend, value,
  chartWindow, evalName, filterInputs, historyFilter, matchesEval, modelName, modelTitle, modelPair, modelSuite, sources, studyPeer,
  briefTopics, complexTopics, chartTopics, judgmentTopics, pathwayTopics, planTopics, transferTopics, compatibleRuns, coreRun, decisionPair, decisionRun, decisionTopics, evidenceGrade, evidenceOpus, evidenceRun, evidenceSet, evidenceTools, evidenceTopic, evidenceTopics, researchTopics, unlimited, hasCorpusGrade, isOpus, modelTools as tools, opusRun, scenarioGrade, scenarioTopic, scoreScope, taskPrefix, toolAudit,
  type Detail, type EvalCase, type EvalInput, type FileCheck, type Metric, type Run, type Suite,
} from "./evalData";
import { criteria, ModelSets, ScenarioPrompt, ScenarioTable, toolOutcomes } from "./DecisionResults";
import { EvidenceScores } from "./EvidenceResults";
import { EvalReports } from "./EvalReports";
import { EvalRunPage } from "./EvalRunPage";
import "./evals.css";

type Params = Record<string, string | undefined>;
const url = (id = "", params: Params = {}) => buildUrl("evals", id, params);
const shortLabel = (run: Run) => {
  const label = run.at.includes("T") ? run.at.slice(5, 10) + " · " + run.at.slice(11, 19) + " UTC"
    : run.source === "study" && run.variant ? run.variant.split(" · ")[0] : run.at;
  return (decisionRun(run) || coreRun(run) || evidenceRun(run) ? modelName(run) + " · " : "") + label + " · " + run.key.slice(0, 5);
};
const listingParams = (params: URLSearchParams) => Object.fromEntries(
  ["q", "order", "family", "status", "view", "suite", "source", "through"].map(k => [k, params.get(k) ?? undefined]),
);
const modelContext = (suite?: string, params?: URLSearchParams) => suite === modelSuite && params ?
  { set: params.get("set") ?? undefined, budget: params.get("budget") ?? undefined, topic: params.get("topic") ?? undefined, grade: params.get("grade") ?? undefined } : {};

export function runUrl(run: Run, compare?: string, params?: URLSearchParams) {
  const context: Params = params ? listingParams(params) : {};
  const decision = decisionRun(run);
  const evidence = evidenceRun(run);
  const grade = evidence ? evidenceGrade(params?.get("grade") ?? null, run) || undefined : decision ? params?.get("grade") === "strict" ? "strict" : undefined :
    run.suite === modelSuite && params?.get("grade") === "task" ? "task" : undefined;
  return url(context.suite === run.suite && !context.view ? "" : run.suite, {
    ...context, run: run.key, compare, grade, set: evidence ? evidenceSet(run) : decision ? "decisions" : undefined,
    budget: unlimited(run) ? "unlimited" : undefined,
    topic: (decision || evidence) && (!params?.has("set") || params.get("set") === (decision ? "decisions" : evidenceSet(run))) ? params?.get("topic") ?? undefined : undefined,
  });
}
const icons: Record<string, LucideIcon> = {
  Ask: MessageCircleQuestion, Agents: Bot, Evidence: Database, Reasoning: Network,
  Safety: ShieldCheck, Search, Operations: ListFilter, Coverage: Layers3,
};
const badges: Record<string, LucideIcon> = {
  excluded: CircleDashed, error: CircleAlert, pass: CheckCircle2, fail: TriangleAlert, live: Clock3, empty: CircleDashed,
};
function Badge({ run }: { run?: Run }) {
  const s = status(run), Icon = badges[s.kind];
  return <span className={"ev-badge is-" + s.kind}>{Icon && <Icon size={14} />}{s.text}</span>;
}
function Result({ m }: { m?: Metric }) {
  return m ? <span className="ev-result"><strong>{value(m)}</strong><span>{metricName(m.name)}</span></span> : <span className="meta">No score</span>;
}
export function HistoryScore({ run }: { run: Run }) {
  const graph = run.metrics.find(m => m.name === "full-graph");
  const guided = run.metrics.find(m => m.name === "guided-graph");
  const first = run.metrics[0];
  return <span>
    {evidenceRun(run) && graph && guided ? <>
      <span>Graph <strong>{value(graph)}</strong></span>
      <span>With skill <strong>{value(guided)}</strong></span>
    </> : <>
      <strong>{first ? value(first) : "—"}</strong>
      {run.suite === modelSuite && first && " " + metricName(first.name)}
    </>}
    <Badge run={run} />
  </span>;
}
function countText(n: number, singular: string, plural = singular + "s") {
  return number(n) + " " + (n === 1 ? singular : plural);
}
function SourceMark({ run }: { run: Run }) {
  return <span className="ev-origin">{source(run)}{run.variant && " · " + (coreRun(run) || decisionRun(run) || evidenceRun(run) ? modelTitle(run) : run.variant)}</span>;
}
export function MiniTrend({ suite, run = latestRun(suite) }: { suite: Suite; run?: Run }) {
  const primary = run?.metrics[0];
  if (run && !run.exclusion && sample(run)) return <span className="ev-sample">Sample only</span>;
  if (!primary || suite.recent.length < 2) return <span className="meta">—</span>;
  const values = trend(suite.recent, primary, run);
  const label = values.map(v => v.metric ? value(v.metric) : "unscored").join(", ");
  return (
    <span className="ev-spark" role="img" aria-label={primary.name + " from oldest to newest, " + label}>
      {values.map(({ run, height, metric }) => (
        <span key={run.key} title={date(run.at) + " · " + (metric ? value(metric) : "No score")}>
          {height !== undefined && <i className={attention(run) ? "is-fail" : ""} style={{ height: height * 100 + "%" }} />}
        </span>
      ))}
    </span>
  );
}
function SuiteRow({ suite, href, run }: { suite: Suite; href: string; run?: Run }) {
  return (
    <a className="ev-suite-row" href={href}>
      <span className="ev-name">
        <strong>{evalName(suite)}{suite.restricted && <LockKeyhole aria-label="Aggregate only" size={13} />}</strong>
        <small>{suite.id === modelSuite ? "No tools, simple RAG, entities, graph and graph with guidance" :
          suite.family + " · " + countText(suite.count, "record")}</small>
      </span>
      <Result m={run?.metrics[0]} />
      <span className="ev-spark-slot"><MiniTrend suite={suite} run={run} /></span>
      <span><Badge run={run} /></span>
      <span className="ev-when">{run && <><time dateTime={run.at}>{date(run.at, false)}</time><SourceMark run={run} /></>}</span>
      <ChevronRight className="ev-chevron" size={17} />
    </a>
  );
}
export function Directory({ catalog, params }: { catalog: Suite[]; params: URLSearchParams }) {
  const filter = params.get("family") ?? "", q = params.get("q") ?? "", sort = params.get("order") ?? "recent";
  const flag = params.get("status") ?? "";
  const byFamily = new Map<string, number>();
  for (const s of catalog) byFamily.set(s.family, 1 + (byFamily.get(s.family) ?? 0));
  const choices = ["", ...Array.from(byFamily.keys()).sort()];
  const urgent = catalog.filter(s => attention(latestRun(s))).length;
  const matches = catalog.map(suite => ({ suite, run: latestRun(suite, flag === "excluded") })).filter(({ suite: s, run }) => {
    if (filter && s.family !== filter) return false;
    if (flag === "attention" ? !attention(run) : (flag && status(run).kind !== flag)) return false;
    return matchesEval(s, q);
  }).sort((a, b) => {
    const name = a.suite.name.localeCompare(b.suite.name, "en", { numeric: true });
    if (sort === "name") return name;
    if (sort === "volume") return b.suite.count - a.suite.count || name;
    return (b.run?.at ?? "").localeCompare(a.run?.at ?? "") || name;
  });
  const reset = () => setParams({ family: undefined, status: undefined, q: undefined, order: undefined });
  return (
    <div className="ev-directory">
      <aside className="ev-families">
        <h2>Families</h2>
        <div className="ev-filters">
          {choices.map(name => {
            const Icon = icons[name] ?? Layers3;
            return <button key={name} aria-pressed={filter === name} onClick={() => setParams({ family: name })}>
              <Icon size={17} />{name || "All suites"}<span>{name ? byFamily.get(name) : catalog.length}</span>
            </button>;
          })}
        </div>
        <button className="ev-attention" aria-pressed={flag === "attention"}
          onClick={() => setParams({ status: flag === "attention" ? undefined : "attention", family: undefined })}>
          <TriangleAlert size={16} />Needs attention<span>{urgent}</span>
        </button>
        <p>Based on the latest recorded gate, nonzero exit or interruption in each suite.</p>
      </aside>
      <section className="ev-results" aria-label="Evaluation suites">
        <div className="ev-toolbar">
          <SearchBox value={q} onChange={q => setParams({ q })} placeholder="Find an evaluation" />
          <select aria-label="Filter status" value={flag} onChange={e => setParams({ status: e.target.value })}>
            <option value="">All statuses</option><option value="attention">Needs attention</option>
            <option value="pass">Gate passed</option><option value="fail">Failed checks</option>
            <option value="measured">Measured</option><option value="error">Errors or interruptions</option>
            <option value="live">Running</option><option value="excluded">Recent exclusions</option><option value="empty">No scores</option>
          </select>
          <select aria-label="Sort suites" value={sort} onChange={e => setParams({ order: e.target.value })}>
            <option value="recent">Latest first</option><option value="name">Name A–Z</option><option value="volume">Most records</option>
          </select>
        </div>
        {matches.length === 0 ? <Empty><h2>No matching suites</h2><button onClick={reset}>Clear filters</button></Empty> : (
          <div className="ev-panel ev-suites">
            <div className="ev-suite-row ev-columns">
              <span aria-live="polite">{countText(matches.length, "suite")}</span><span>{flag === "excluded" ? "Excluded result" : "Latest result"}</span>
              <span className="ev-spark-slot" title="Oldest on the left. Missing bars have no comparable score.">Last 12</span>
              <span>Status</span><span>Recorded</span>
            </div>
            {matches.map(({ suite, run }) => <SuiteRow key={suite.id} suite={suite} run={run} href={url(suite.id, Object.fromEntries(params))} />)}
          </div>
        )}
        <p className="ev-caption">{flag === "excluded"
          ? "Showing the latest exclusion in each suite’s last 12 records. Open run history for older exclusions."
          : "Bars show each suite’s latest measurements, oldest first. Rates use a 0–100% scale. Counts start at zero. Blank bars mark exclusions, missing scores or samples with a different scope."}</p>
      </section>
    </div>
  );
}

function More({ state, onClick }: { state: string; onClick: () => void }) {
  if (state === "Exhausted") return null;
  return (
    <button className="ev-more" disabled={state !== "CanLoadMore"} onClick={onClick}>
      {state === "CanLoadMore" ? "Load older records" : "Loading…"} <ChevronDown size={15} />
    </button>
  );
}
const shortcuts = [modelSuite, "benchmark-ask", "v18", "trace-lineage"];

// The same suite ID drives the directory, the indexed run query and the test query.
// Never filter just the first page of a history.
export function EvalTypeFilter({ catalog, selected, tests = false }: {
  catalog: Suite[]; selected?: string; tests?: boolean;
}) {
  const options = catalog.filter(s => !tests || s.testCount || s.id === selected);
  const families = [...new Set(options.map(s => s.family))].sort();
  const menu = useRef<HTMLSelectElement>(null);
  function choose(suite?: string) {
    // A shortcut disappears when selected. Keep focus in the filter control.
    menu.current?.focus({ preventScroll: true });
    setParams({
      suite, run: undefined, compare: undefined, case: undefined, p: undefined, outcome: undefined,
      status: undefined, q: undefined, family: undefined, grade: undefined, set: undefined, topic: undefined, budget: undefined,
    });
  }
  return (
    <div className="ev-type-filter" role="group" aria-label="Evaluation type">
      <select ref={menu} aria-label="Filter by eval type" value={selected ?? ""} onChange={e => choose(e.target.value)}>
        <option value="">All eval types</option>
        {families.map(family => (
          <optgroup label={family} key={family}>
            {options.filter(s => s.family === family)
              .sort((a, b) => evalName(a).localeCompare(evalName(b), "en", { numeric: true }))
              .map(s => <option value={s.id} key={s.id}>{evalName(s)}</option>)}
          </optgroup>
        ))}
      </select>
      {selected && <button className="ev-clear-type" onClick={() => choose()}><X size={15} />Clear type</button>}
      {shortcuts.map(id => {
        const s = options.find(item => item.id === id);
        if (!s || id === selected) return null;
        const Icon = id === modelSuite ? Columns2 : icons[s.family] ?? Layers3;
        return <button key={id} onClick={() => choose(id)}>
          <Icon size={16} />{evalName(s)}
        </button>;
      })}
    </div>
  );
}

export function HistoryFilters({ filters, tests = false }: {
  filters: ReturnType<typeof historyFilter>; tests?: boolean;
}) {
  return (
    <div className="ev-toolbar ev-history-filters">
      <select aria-label="Filter by source" value={filters.source ?? ""} onChange={e => setParams({ source: e.target.value })}>
        <option value="">All sources</option>
        {Object.entries(sources).filter(([k]) => !tests || ["command", "modal", "github"].includes(k)).map(([id, name]) =>
          <option value={id} key={id}>{name}</option>)}
      </select>
      <label>Through <input type="date" aria-label="Through date (UTC)" value={filters.through ?? ""}
        onChange={e => setParams({ through: e.target.value })} /></label>
      {(filters.source || filters.through) &&
        <button onClick={() => setParams({ suite: undefined, source: undefined, through: undefined })}><X size={14} />Clear filters</button>}
    </div>
  );
}

function RunHistory({ catalog, params }: { catalog: Suite[]; params: URLSearchParams }) {
  const filters = historyFilter(params);
  const { results, status, loadMore } = usePaginatedQuery(evals.history, filters, { initialNumItems: 30 });
  const names = new Map(catalog.map(s => [s.id, evalName(s)]));
  return (
    <section className="ev-archive">
      <HistoryFilters filters={filters} />
      <p className="ev-caption">Snapshots and study summaries can describe the same work as a recorded run.</p>
      {status === "LoadingFirstPage" ? <Skeleton /> : !results.length ? <Empty>No records match these filters.</Empty> : (
        <div className="ev-panel">
          <div className="ev-log-row ev-columns"><span>Recorded</span><span>Evaluation</span><span>Result</span><span>Status</span><span>Revision</span></div>
          {results.map(r => (
            <a key={r.key} className="ev-log-row" href={r.suite === modelSuite ? url("runs/" + r.key) : url(r.suite, { run: r.key, view: "history", ...filters })}>
              <span className="ev-name"><time dateTime={r.at}>{date(r.at)}</time><SourceMark run={r} /></span>
              <span className="ev-name"><strong>{names.get(r.suite) ?? r.suite}</strong><small>{scoreScope(r) ?? "—"}</small></span>
              <Result m={r.metrics[0]} />
              <span><Badge run={r} /></span>
              <code title={r.commit}>{r.commit?.slice(0, 9) ?? "—"}{r.dirty && " +"}</code><ChevronRight className="ev-chevron" size={17} />
            </a>
          ))}
          <More state={status} onClick={() => loadMore(30)} />
        </div>
      )}
    </section>
  );
}

function Note({ children }: { children: ReactNode }) {
  return <div className="ev-note"><CircleAlert size={16} /><span>{children}</span></div>;
}
function Gate({ m }: { m: Metric }) {
  if (m.target === undefined) return <span className="ev-muted">—</span>;
  return (
    <span className={gateMiss(m) ? "ev-under" : ""}>
      {m.lower ? "≤ " : "≥ "}{value(m, m.target)}
    </span>
  );
}
function Rate({ m }: { m: Metric }) {
  const amount = fraction(m);
  return <span className="ev-rate"><strong>{value(m)}</strong>{amount !== undefined &&
    <span className="ev-line" aria-hidden="true"><i style={{ width: Math.max(0, Math.min(amount, 1)) * 100 + "%" }} /></span>}
  </span>;
}

export function Measurements({ run, baseline, params }: { run: Run; baseline?: Run; params?: URLSearchParams }) {
  if (run.exclusion) return <Note><strong>Excluded from comparisons. </strong>{run.exclusion.reason}</Note>;
  if (!run.metrics.length) return <Note>{run.status === "running" ? "This run is in progress." : "No measurements survived this run. Its status and exit code are recorded separately."}</Note>;
  const hasTarget = run.metrics.some(m => m.target !== undefined);
  const extra = baseline?.metrics.filter(old => !run.metrics.some(m => m.name === old.name && m.unit === old.unit)) ?? [];
  return (
    <>
      {baseline && (
        <div className="ev-comparing">
          <span>Comparing with <a href={runUrl(baseline, undefined, params)}>{baseline.variant || date(baseline.at)}</a></span>
          <a href={runUrl(baseline, run.key, params)}><ArrowLeftRight size={14} />Swap</a>
          <a href={runUrl(run, undefined, params)} aria-label="Clear comparison"><X size={16} /></a>
        </div>
      )}
      {baseline && !studyPeer(run, [baseline]) && !decisionRun(run) && (run.variant !== baseline.variant || run.mode !== baseline.mode || run.inputs !== baseline.inputs || !run.inputs) &&
        <Note>{run.inputs && baseline.inputs && run.inputs !== baseline.inputs ? "The archived inputs differ. " :
          !run.inputs || !baseline.inputs ? "One or both input versions are unknown. " : ""}
          {(run.variant !== baseline.variant || run.mode !== baseline.mode) && "These runs have different labels or settings. "}
          Check the scope before interpreting changes.</Note>}
      <div className={"ev-grid" + (baseline ? " with-comparison" : "") + (hasTarget ? " with-target" : "")}>
        <div className="ev-metric ev-columns">
          <span>Metric</span><span>Selected</span>{hasTarget && <span>Target</span>}
          {baseline && <><span>Baseline</span><span>Change</span></>}
        </div>
        {[...run.metrics, ...extra].map((m, i) => {
          const previous = baseline?.metrics.find(p => p.name === m.name && p.unit === m.unit);
          const current = i < run.metrics.length;
          const change = current && baseline && !sample(run) && !sample(baseline) ? delta(m, previous) : undefined;
          return (
            <div className={"ev-metric" + (current && gateMiss(m) ? " ev-missed" : "")} key={i}>
              <span>{metricName(m.name)}</span>
              {current ? <Rate m={m} /> : <span>—</span>}
              {hasTarget && <span data-label="Target">{current ? <Gate m={m} /> : "—"}</span>}
              {baseline && <><span data-label="Baseline">{previous ? value(previous) : "—"}</span>
                <span data-label="Change" className={change === "No change" ? "ev-muted" : ""}>{change ?? "—"}</span></>}
            </div>
          );
        })}
      </div>
      {baseline && <p className="ev-caption ev-inset">Changes in rates are in percentage points (pp). Missing metrics and samples have no change value.</p>}
    </>
  );
}

export function Provenance({ suite, run, revision }: { suite: Suite; run?: Run; revision?: Detail["revision"] }) {
  const missing = revision ? suite.files.filter(file => !revision.files.includes(file)) : [];
  return (
    <details className="ev-provenance">
      <summary><FileCode2 size={16} />Inputs and provenance<ChevronDown size={15} /></summary>
      <dl>
        {run && <>
          <dt>Record ID</dt><dd><code>{run.key}</code></dd>
          <dt>Source</dt><dd>{source(run)}{run.reference && <> · <code>{run.reference}</code></>}</dd>
          <dt>Revision</dt><dd>{run.commit ? <><code>{run.commit}</code>{run.dirty === true ? " · Uncommitted changes" :
            run.dirty === false ? " · Clean tree" : " · Working tree unknown"}</> : "Unknown"}</dd>
          <dt>Run inputs</dt><dd>{run.inputs ? <code>{run.inputs}</code> : revision ? "Not captured" : "Version unavailable"}</dd>
          {revision && <><dt>{run.source === "public" ? "At publication" : run.source === "github" ? "Workflow revision" : "Recovered inputs"}</dt><dd><code>{revision.version}</code>
            {run.source === "public" ?
              <p>Files present when the report was published at <code>{revision.commit}</code>. The evaluation may have run earlier.</p> :
              run.source === "github" ? <p>Files at the recorded GitHub commit. A merged checkout or changes during the workflow could differ.</p> :
              <p>Recovered from the clean Git revision. Local overrides and live data could have differed.</p>}
            {revision.files.map(f => <div key={f}><code>{f}</code></div>)}
            {missing.length > 0 && <><p>Current suite files absent from this snapshot</p>
              {missing.map(f => <div key={f}><code>{f}</code></div>)}</>}</dd></>}
          <dt>Report</dt><dd>{run.report ? <><code>{run.report}</code>{suite.restricted && " · Aggregate only"}</> : "No separate report"}</dd>
          {run.exit !== undefined && <><dt>Exit code</dt><dd>{run.exit}</dd></>}
        </>}
        <dt>Current inputs</dt><dd><code>{suite.version}</code></dd>
        <dt>Suite files</dt><dd>{suite.files.map(f => <div key={f}><code>{f}</code></div>)}</dd>
      </dl>
      <p className="ev-caption">Archived inputs and reports use SHA-256 identifiers. Only the eval writer can retrieve those files.</p>
    </details>
  );
}

function CaseRow({ item, previous, comparing }: { item: EvalCase; previous?: EvalCase; comparing: boolean }) {
  return (
    <div className="ev-case">
      <div className="ev-case-state">
        <span className={"ev-case-flag case-" + item.state}>{cases[item.state]}</span>
        {comparing && (!previous ? <span className="meta">No match</span> : previous.state !== item.state &&
          <span className="meta">Was {cases[previous.state].toLowerCase()}</span>)}
      </div>
      <div>
        <p className="ev-case-id">{item.group && <span>{item.group} · </span>}<code>{item.id}</code></p>
        {item.title && <p className="ev-case-title">{item.title}</p>}
        {item.detail && <p className="ev-case-detail">{item.detail}</p>}
        {!!item.metrics.length && <div className="ev-case-metrics">
          {item.metrics.map((m, i) => {
            const change = delta(m, previous?.metrics.find(p => p.name === m.name && p.unit === m.unit));
            return <span key={i}>{metricName(m.name)} <strong>{value(m)}</strong>
              {m.target !== undefined && <> · <Gate m={m} /></>}
              {change && change !== "No change" && <> ({change})</>}</span>;
          })}
        </div>}
      </div>
    </div>
  );
}
function useCasePages(detail: Detail) {
  return usePaginatedQuery(evals.cases, detail.pages > 1 ? { key: detail.run.key } : "skip", { initialNumItems: 2 });
}
function CaseList({ detail, params, baseline, more, all }: {
  detail: Detail; params: URLSearchParams; baseline?: Detail; more: ReturnType<typeof useCasePages>; all: EvalCase[];
}) {
  const { run, pages } = detail;
  const grouped = decisionRun(run) || coreRun(run) || evidenceRun(run);
  const scenarioInputs = useQuery(evals.inputs, grouped && run.inputs ? { suite: run.suite, version: run.inputs } : "skip");
  const q = params.get("case") ?? "", filter = params.get("outcome") ?? "";
  const { loadMore, status } = more;
  const { results: olderRows, status: olderStatus, loadMore: loadOlder } = usePaginatedQuery(
    evals.cases, baseline && baseline.pages > 1 ? { key: baseline.run.key } : "skip", { initialNumItems: 2 });
  const previous = baseline ? [...baseline.rows, ...olderRows.flat()] : [];
  const comparing = !!baseline && !!baseline.run.cases;
  const { previousByCase, changed } = compareCases(all, previous);
  const differences = filter === "changed" && comparing;
  const matches = filterCases(all, q, filter === "changed" ? "" : filter).filter(item => {
    const old = previousByCase.get(item);
    return !differences || old && old.state !== item.state;
  });
  const pageSize = 40;
  const loaded = all.length >= run.cases && (!baseline || previous.length >= baseline.run.cases);
  useEffect(() => {
    if (olderStatus === "CanLoadMore") loadOlder(6);
  }, [olderStatus, loadOlder]);
  const requested = Math.min(pages, Math.max(1, Math.floor(Number(params.get("p"))) || 1));
  const total = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = Math.min(total, requested);
  const start = (page - 1) * pageSize;
  const last = Math.min(start + pageSize, matches.length);
  useEffect(() => {
    if (status === "CanLoadMore" && (grouped || comparing || q || filter || (requested + 1) * pageSize >= all.length)) loadMore(6);
  }, [status, loadMore, q, filter, requested, all.length, comparing, grouped]);
  if (grouped) {
    const models = [{ run, rows: all }, ...(baseline ? [{ run: baseline.run, rows: previous }] : [])];
    if (!loaded || (run.inputs && scenarioInputs === undefined)) return <div id="eval-cases"><Skeleton /></div>;
    return <ScenarioTable models={models} params={params} inputs={scenarioInputs ?? []} />;
  }
  const next = (page: number) => {
    setParams({ p: String(page) });
    document.getElementById("eval-cases")?.scrollIntoView({ block: "start" });
  };
  return (
    <section className="ev-panel ev-cases" id="eval-cases">
      <div className="ev-case-head">
        <h2>Case results <span>{number(run.cases)}</span></h2>
        <div className="ev-toolbar">
          <SearchBox value={q} onChange={s => setParams({ case: s, p: undefined })} placeholder="Search cases" />
          <select aria-label="Filter case outcomes" value={filter === "changed" && !comparing ? "" : filter} onChange={e => setParams({ outcome: e.target.value, p: undefined })}>
            <option value="">All outcomes</option><option value="issues">Issues only</option>
            {comparing && <option value="changed">Changed outcomes</option>}
            {Object.entries(cases).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </div>
      </div>
      {comparing && <div className="ev-case-summary" aria-live="polite">
        {loaded ? <><strong>{countText(changed, "outcome")} changed</strong> across {countText(previousByCase.size, "matched case")}.
          {" "}Only unique IDs in the same group are compared.</> : "Matching cases…"}
      </div>}
      {run.reference?.startsWith("Trace ") && <p className="ev-caption ev-inset">Only cases printed in the original log are available. Some checks printed failures alone.</p>}
      <div aria-live="polite" className="ev-pages">
        <span>{matches.length ? number(start + 1) + "–" + number(last) + " of " + number(!q && !filter ? run.cases : matches.length) :
          loaded ? "No matching cases" : "Searching…"}{!loaded && !!(q || filter) && " · Searching more cases…"}</span>
        <span>
          <button className="subtle" disabled={page <= 1} onClick={() => next(page - 1)}>Previous</button>
          <button className="subtle" disabled={page >= total} onClick={() => next(page + 1)}>Next</button>
        </span>
      </div>
      {matches.slice(start, last).map((item, i) => <CaseRow item={item} previous={previousByCase.get(item)} comparing={comparing && loaded} key={start + i} />)}
    </section>
  );
}

function Timeline({ suite, runs, active, baseline, params }: {
  suite: Suite; runs: Run[]; active: Run; baseline?: Run; params: URLSearchParams;
}) {
  const [index, setIndex] = useState(0);
  const [width, setWidth] = useState(0);
  const observePlot = useCallback((plot: HTMLDivElement | null) => {
    if (!plot) return;
    setWidth(plot.clientWidth);
    const observer = new ResizeObserver(() => setWidth(plot.clientWidth));
    observer.observe(plot);
    return () => observer.disconnect();
  }, []);
  const metric = active.metrics[index];
  if (!metric || sample(active) || runs.length < 2) return null;
  const recent = chartWindow(runs, active, width);
  const bars = trend(recent, metric, active);
  const focus = bars.find(b => b.run.key === active.key);
  const rate = ["fraction", "percent"].includes(metric.unit);
  const peak = Math.max(0, ...bars.map(b => b.y ?? 0));
  return (
    <div className="ev-chart">
      <div className="ev-chart-title">
        <h2>{countText(recent.length, recent[0] === runs[0] ? "recent record" : "record")}</h2>
        <select value={index} aria-label="Metric to chart" onChange={e => setIndex(+e.target.value)}>
          {active.metrics.map((m, i) => <option value={i} key={i}>{m.name}</option>)}
        </select>
      </div>
      <div className="ev-chart-inner">
        <div><span>{rate ? "100%" : value(metric, peak || 1)}</span><span>0</span></div>
        <div ref={observePlot} className="ev-bars" aria-label={suite.name + " · " + metric.name}>
          {bars.map(({ run, height, metric: m }) => {
            const label = [date(run.at), run.variant, m ? value(m) : sample(run) ? "Sample only" : "No score", status(run).text].filter(Boolean).join(" · ");
            return <a key={run.key} aria-label={label} title={label} aria-current={run.key === active.key ? "true" : undefined}
              className={run.key === baseline?.key ? "is-baseline" : attention(run) ? "is-fail" : ""}
              href={runUrl(run, run.key === baseline?.key ? active.key : baseline?.key, params)}>
              {height !== undefined && <i style={{ height: 100 * height + "%" }} />}
            </a>;
          })}
        </div>
      </div>
      <div className="ev-axis">
        <span>{date(bars[0]!.run.at, false)}</span>
        <span>{!focus ? "Selection outside this range" : metric.name + " · " + value(metric)}</span>
        <span>{date(bars[bars.length - 1]!.run.at, false)}</span>
      </div>
    </div>
  );
}
function RunPanel({ suite, detail, baseline, problem, params, runs }: {
  suite: Suite; detail: Detail; baseline?: Detail; problem?: string; params: URLSearchParams; runs: Run[];
}) {
  const run = detail.run;
  const decision = decisionRun(run);
  const invocationRows = decision || coreRun(run) || evidenceRun(run);
  const audit = toolAudit(run);
  const modelChart = suite.id === modelSuite && (run.source === "study" || invocationRows) && !run.exclusion && run.metrics.length > 0;
  const more = useCasePages(detail);
  const all = [...detail.rows, ...more.results.flat()];
  const duration = run.durationMs != null ? value({ name: "Duration", value: run.durationMs, unit: "ms" }) : null;
  const options = !run.metrics.length ? [] : runs.filter(r => r.key !== run.key && !r.exclusion && r.metrics.length && compatibleRuns(run, r));
  if (baseline && !options.some(r => r.key === baseline.run.key)) options.unshift(baseline.run);
  return (
    <div className="ev-detail-main">
      <section className="ev-panel">
        {suite.id === modelSuite && <ModelSets run={run} params={params} />}
        {modelChart && <AgentScores selected={run} baseline={baseline?.run} rows={all} history={runs} taskGrade={params.get("grade") === "task"} params={params} />}
        <div className="ev-run-head">
          <div className="ev-run-title"><Badge run={run} /><time dateTime={run.at}>{date(run.at)}</time></div>
          <div className="ev-run-meta">
            <SourceMark run={run} />
            {scoreScope(run) && <span>{scoreScope(run)}</span>}
            {duration && <span>{duration}</span>}
            {run.commit && <code title={run.commit}>{run.commit.slice(0, 9)}{run.dirty && " + changes"}</code>}
            {run.suite === modelSuite && (
              <a className="ev-open-run-btn" href={url("runs/" + run.key)}>
                Open run page <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            )}
          </div>
          {!!options.length && (
            <label className="ev-compare">
              <ArrowLeftRight size={15} />Compare with
              <select aria-label="Compare with another record" value={baseline?.run.key ?? ""}
                onChange={e => navigate(runUrl(run, e.target.value, params))}>
                <option value="">Choose a baseline</option>
                {options.map(r => <option key={r.key} value={r.key}>{shortLabel(r)}</option>)}
              </select>
            </label>
          )}
        </div>
        {problem && <Note>{problem}</Note>}
        {!run.exclusion && (sample(run) || (baseline && sample(baseline.run))) &&
          <Note>{evidenceRun(run) ? "This run covers a subset of the questions or tool sets." :
            "Selected inputs only. This score describes a sample. The full evaluation can have a different result."}</Note>}
        {audit && <div className="ev-sealed ev-audit">
          <History size={16} aria-hidden="true" />
          <span>This analysis uses the <a href={url("", { suite: modelSuite, run: audit.original, ...modelContext(modelSuite, params) })}>original run</a>.
            {audit.retry && <> One invocation returned no answer. This analysis includes its <a href={url("", { suite: modelSuite, run: audit.retry })}>separate retry</a>.</>}</span>
        </div>}
        {run.reference?.match(/^Regraded [a-f0-9]{64}$/) && <OriginalRun id={run.reference.slice(9)} params={params} />}
        {suite.restricted && <div className="ev-sealed"><LockKeyhole size={15} />Only aggregate measurements are available for this suite.</div>}
        {suite.id === "cohort-evaluation" && run.metrics[0]?.name === "Recall ceiling" &&
          <Note>The ceiling is the best possible recall given the number of rows submitted. The reviewed matches describe reconciliation only. No final precision or recall was issued.</Note>}
        {!modelChart && <Timeline key={run.key} suite={suite} runs={runs} active={run} baseline={baseline?.run} params={params} />}
        {invocationRows && run.metrics.length ? <details className="ev-metrics-expanded">
          <summary className="ev-inset">All measurements and tool calls</summary>
          <Measurements run={run} baseline={baseline?.run} params={params} />
        </details> : <Measurements run={run} baseline={baseline?.run} params={params} />}
        <Provenance suite={suite} run={run} revision={detail.revision} />
      </section>
      {!run.exclusion && !suite.restricted && (detail.pages > 0
        ? <CaseList detail={detail} params={params} baseline={baseline} more={more} all={all} key={run.key} />
        : <p className="ev-caption">No individual cases were recorded for this run.</p>)}
    </div>
  );
}

function SuiteDetail({ suite, params, inline = false }: { suite: Suite; params: URLSearchParams; inline?: boolean }) {
  const browsing = params.get("view") === "inputs";
  const view = browsing ? params.get("from") || undefined : params.get("view") || undefined;
  const toggle = url(browsing && !view && params.get("suite") === suite.id ? "" : suite.id,
    { ...Object.fromEntries(params), view: browsing ? view : "inputs",
    from: browsing ? undefined : view, input: undefined, ip: undefined,
    group: !browsing && suite.id === modelSuite ? (["complex", "holdout", "charts", "pathways", "judgment", "plans", "transfer", "briefs", "research", "evidence"].includes(params.get("set") ?? "") ?
      evidenceTopic(params.get("topic"), params.get("set")) : scenarioTopic(params.get("topic"))) : undefined });
  const latest = latestRun(suite, params.get("status") === "excluded");
  // Pinning a run or comparison always wins. The catalog only carries the first
  // score, so wait for full history before choosing a complete Opus benchmark.
  const auto = !browsing && !params.has("run") && !params.has("compare") && params.get("status") !== "excluded";
  const history = usePaginatedQuery(evals.history, browsing ? "skip" : { suite: suite.id }, { initialNumItems: 24 });
  const runs = history.results.length ? history.results : suite.recent;
  const models = suite.id === modelSuite && auto;
  const requested = params.get("set");
  const challenge = requested === "complex" || requested === "holdout" || requested === "charts" || requested === "pathways" || requested === "judgment" || requested === "plans" || requested === "transfer" || requested === "briefs" || requested === "evidence" || requested === "research";
  const uncapped = requested === "research" && params.get("budget") === "unlimited";
  const core = !challenge && (requested === "core" || params.get("grade") === "task");
  // A topic, grading rule or old case link without a set still addresses the
  // previous decision bank. Only a complete challenge can replace the default.
  const preferEvidence = challenge || (!requested && !params.has("topic") && !params.has("grade") &&
    !params.has("case") && !params.has("outcome"));
  // A newer sample or a different bank can precede the preferred run by
  // several pages. Fall back only when we've seen the entire history.
  const exhausted = history.status === "Exhausted";
  const evidence = models && preferEvidence ?
    evidenceOpus(history.results, challenge ? requested : "complex", uncapped) ??
      (!requested && exhausted ? evidenceOpus(history.results, "charts") ?? evidenceOpus(history.results, "judgment") ?? evidenceOpus(history.results, "plans") ?? evidenceOpus(history.results, "transfer") ?? evidenceOpus(history.results, "briefs") ?? evidenceOpus(history.results, "research") ?? evidenceOpus(history.results, "evidence") : undefined) : undefined;
  const opus = models ? evidence ?? (!challenge && (!preferEvidence || exhausted) ? opusRun(history.results, core) : undefined) : undefined;
  const decisions = models && !challenge && !core && !opus ? decisionPair(history.results) : undefined;
  const seek = models && !opus && history.status === "CanLoadMore";
  const fetchHistory = history.loadMore;
  useEffect(() => { if (seek) fetchHistory(60); }, [seek, fetchHistory, history.results.length]);
  const preferStudy = models && !challenge && !opus && !decisions && requested !== "decisions";
  const recentPair = preferStudy ? modelPair(suite.recent) : undefined;
  const findStudy = preferStudy && !recentPair;
  const studies = usePaginatedQuery(evals.history, findStudy ? { suite: modelSuite, source: "study" } : "skip",
    { initialNumItems: 60 });
  const pair = decisions ?? recentPair ?? (findStudy ? modelPair(studies.results) : undefined);
  const fallback = models && challenge ? runs.find(r => evidenceRun(r) && evidenceSet(r) === requested && unlimited(r) === uncapped && !r.exclusion) :
    models && requested === "decisions" ? runs.find(r => decisionRun(r) && !r.exclusion) :
    models && requested === "core" ? runs.find(r => !decisionRun(r) && !evidenceRun(r) && !r.exclusion) : latest;
  const key = params.get("run") || opus?.key || pair?.run.key || fallback?.key;
  const compare = params.get("compare") || (!opus && auto ? pair?.other.key || studyPeer(fallback, suite.recent)?.key : undefined);
  const detail = useQuery(evals.detail, !browsing && key ? { key, page: 0 } : "skip");
  const older = useQuery(evals.detail, !browsing && compare && compare !== key ? { key: compare, page: 0 } : "skip");
  const baseline = older?.run.suite === suite.id && !older.run.exclusion && older.run.metrics.length &&
    detail?.run.metrics.length && !detail.run.exclusion && compatibleRuns(detail.run, older.run) ? older : undefined;
  const problem = compare && compare === key ? "Select a different baseline." :
    compare && older !== undefined && detail && !baseline ?
      decisionRun(detail.run) || decisionRun(older?.run) ? "Choose two full runs with different models and the same questions, code and grading rule." :
        "This baseline is unavailable for this suite." : undefined;
  const preferredLoading = models && !opus && (seek || history.status === "LoadingFirstPage" || history.status === "LoadingMore");
  const [allModels, setAllModels] = useState(false);
  const focused = detail && isOpus(detail.run) && !compare;
  const visible = focused && !allModels ? runs.filter(isOpus) : runs;
  const newest = focused && !allModels ? visible.find(r => !r.exclusion) : latest;
  const back = listingParams(params);
  const latestUrl = (inline || suite.id === modelSuite) && newest ? runUrl(newest, undefined, params) : url(suite.id, back);
  useEffect(() => { window.scrollTo(0, 0); }, [key, browsing]);
  return (
    <>
      {!inline && <div className="ev-crumb">
        <a href={url("", { ...back, view })}><ArrowLeft size={15} />{view === "history" ? "Run history" : view === "tests" ? "Test history" : "All evaluations"}</a>
        <ChevronRight size={14} />{suite.family}
      </div>}
      <div className={inline ? "ev-selected-type" : "ev-title"}>
        {!inline && <div><h1>{evalName(suite)}</h1><p>{suite.description}</p></div>}
        <div className="ev-links">
          <a className="ev-all" href={toggle}>{browsing ? <><ArrowLeft size={16} />Back to results</> :
            <><Layers3 size={16} />{suite.inputCount ? countText(suite.inputCount, "input") : "Inputs"}<ArrowUpRight size={14} /></>}</a>
          <a className="ev-all" href={url("", { view: "history", suite: suite.id, ...modelContext(suite.id, params) })}><History size={16} />{countText(suite.count, "record")}<ArrowUpRight size={14} /></a>
          {suite.testCount > 0 && <a className="ev-all" href={url("", { view: "tests", suite: suite.id, ...modelContext(suite.id, params) })}><ListChecks size={16} />{countText(suite.testCount, "test run")}<ArrowUpRight size={14} /></a>}
        </div>
      </div>
      {browsing ? <InputBrowser suite={suite} params={params} /> : preferredLoading ? <Skeleton /> : !key ? (
        <div className="ev-panel"><Empty><h2>No runs recorded yet</h2><p>The next captured run will appear here.</p></Empty><Provenance suite={suite} /></div>
      ) : (
        <div className={"ev-detail" + (suite.id === modelSuite ? " is-single-col" : "")}>
          {detail === undefined || (compare && compare !== key && older === undefined) ||
            (findStudy && studies.status === "LoadingFirstPage") ? <Skeleton /> : !detail || detail.run.suite !== suite.id ?
            <Empty><h2>Record unavailable</h2><p>This record doesn’t belong to this suite or could not be found.</p><a href={latestUrl}>Show latest</a></Empty>
            : <RunPanel suite={suite} detail={detail} baseline={baseline} problem={problem} params={params} runs={runs} />}
          {suite.id !== modelSuite && (
          <aside className="ev-panel ev-history">
            <div className="ev-history-head">
              <h2>{focused && !allModels ? "Opus runs" : "Run history"}</h2>
              {focused ? <button className="subtle" onClick={() => setAllModels(!allModels)}>
                {allModels ? "Opus only" : "All models"}
              </button> : <a href={latestUrl}>Latest</a>}
            </div>
            <div className="ev-history-scroller">
              {visible.map(r => (
                <div className="ev-history-item" key={r.key} data-selected={r.key === key} data-baseline={r.key === baseline?.run.key}>
                  <a href={runUrl(r, !r.metrics.length ? undefined : r.key === compare && baseline ? key :
                    baseline && compatibleRuns(r, baseline.run) ? baseline.run.key : undefined, params)} aria-current={r.key === key ? "true" : undefined}>
                    <time dateTime={r.at}>{date(r.at)}</time>
                    <HistoryScore run={r} />
                    <SourceMark run={r} />
                    {(decisionRun(r) || coreRun(r) || evidenceRun(r)) && <small className="ev-history-mode">{scoreScope(r)}</small>}
                  </a>
                  {r.key !== key && !!r.metrics.length && !!detail?.run.metrics.length && compatibleRuns(detail.run, r) && <button title={r.key === compare ? "Clear comparison" : "Use as baseline"}
                    aria-label={(r.key === compare ? "Remove baseline " : "Compare with ") + date(r.at) + " " + (r.variant ?? r.key.slice(0, 6))}
                    aria-pressed={r.key === compare} onClick={() => setParams({ compare: r.key === compare ? undefined : r.key, run: key })}>
                    <ArrowLeftRight size={15} />
                  </button>}
                </div>
              ))}
              <More state={history.status} onClick={() => history.loadMore(30)} />
            </div>
          </aside>
          )}
        </div>
      )}
    </>
  );
}

export function EvalTabs({ selected, view, params }: { selected?: string; view?: string; params?: URLSearchParams }) {
  const context = { suite: selected, ...modelContext(selected, params) };
  return (
    <div className="ev-tabs">
      <a aria-current={!view ? "page" : undefined} href={url("", context)}><Layers3 size={16} />Suites</a>
      <a aria-current={view === "history" ? "page" : undefined} href={url("", { view: "history", ...context })}><History size={16} />Run history</a>
      <a aria-current={view === "tests" ? "page" : undefined} href={url("", { view: "tests", ...context })}><ListChecks size={16} />Tests</a>
      <a aria-current={view === "reports" ? "page" : undefined} href={url("reports")}><FileText size={16} />Reports</a>
    </div>
  );
}

function modelDescription(params: URLSearchParams) {
  if (!params.get("view") && params.get("set") === "holdout")
    return "Locked 30% unseen holdout charts across six cancers to validate graph guidance out of sample.";
  if (!params.get("view") && params.get("set") === "complex")
    return "Can Opus connect conflicting notes, overlapping studies and changes in trial eligibility?";
  if (!params.get("view") && params.get("set") === "charts")
    return "What can Opus uncover from a patient’s question and a synthetic chart?";
  if (!params.get("view") && params.get("set") === "pathways")
    return "Can Opus keep every defensible path open as new results arrive?";
  if (!params.get("view") && params.get("set") === "judgment")
    return "Can Opus tell when a new clinical finding should change the next step?";
  if (!params.get("view") && params.get("set") === "plans")
    return "What changes when timing, trial access and imperfect information enter the same decision?";
  if (!params.get("view") && params.get("set") === "transfer")
    return "Can Opus resolve conflicting evidence and model decisions using a different set of studies?";
  if (!params.get("view") && params.get("set") === "briefs")
    return "Can Opus model a decision and recognize what the studies leave unknown?";
  if (!params.get("view") && params.get("set") === "research")
    return "Find the studies, check the numbers and test when the decision changes.";
  if (!params.get("view") && params.get("set") === "evidence")
    return "How does graph guidance change Opus’s answers and sources?";
  if (!params.get("view") && params.get("set") === "decisions") {
    if (params.get("topic") === "nipple") return "Residual tumor, recurrence and treatment timing.";
    if (params.get("topic") === "adjuvant") return "Olaparib, Trodelvy and capecitabine after surgery.";
  }
  return "Compare Opus with no tools, simple RAG, entities and the OnCo graph with or without guidance.";
}

export function Evals({ id, params }: { id: string; params: URLSearchParams }) {
  if (id === "reports" || id.startsWith("reports/")) {
    const slug = id.slice("reports".length).replace(/^\/+/, "");
    return <div className="ev"><EvalReports slug={slug} tabs={<EvalTabs view="reports" />} /></div>;
  }
  if (id.startsWith("runs/")) {
    const runKey = id.slice("runs/".length).replace(/^\/+/, "");
    return <div className="ev"><EvalRunPage runKey={runKey} params={params} tabs={<EvalTabs />} /></div>;
  }
  return <EvalsCatalog id={id} params={params} />;
}

function EvalsCatalog({ id, params }: { id: string; params: URLSearchParams }) {
  const catalog = useQuery(evals.catalog, {});
  if (!catalog) return <Skeleton />;
  if (!catalog.length) return <Empty><h2>No evaluations yet</h2><p>Register the suites with <code>npm run evals:sync</code> to begin.</p></Empty>;
  const selected = params.get("suite") || undefined;
  const suite = catalog.find(s => s.id === (id || selected));
  const history = params.get("view") === "history", tests = params.get("view") === "tests";
  const count = catalog.reduce((n, s) => n + s.count, 0);
  return <div className="ev">
    {id ? (suite ? <SuiteDetail suite={suite} params={params} /> :
      <Empty><h2>Unknown evaluation</h2><a href={url()}>All evaluations</a></Empty>) : (
      <>
        <div className="ev-title">
          <div><h1>{suite ? evalName(suite) : "Product evaluations"}</h1>
            <p>{suite?.id === modelSuite ? modelDescription(params) :
              suite?.description ?? countText(catalog.length, "suite") + " · " + countText(count, "record") + " from runs, snapshots and studies"}</p>
          </div>
          <EvalTabs selected={selected} params={params} view={history ? "history" : tests ? "tests" : undefined} />
        </div>
        <EvalTypeFilter catalog={catalog} selected={selected} tests={tests} />
        {selected && !suite ? <Empty><h2>Unknown evaluation</h2><a href={url()}>All evaluations</a></Empty>
          : tests ? <TestHistory catalog={catalog} params={params} />
          : history ? <RunHistory catalog={catalog} params={params} />
          : suite ? <SuiteDetail key={suite.id} suite={suite} params={params} inline />
          : <Directory catalog={catalog} params={params} />}
      </>
    )}
  </div>;
}

function metricName(name: string) {
  for (const [id, label] of evidenceTools) {
    if (name === id || name.endsWith(" · " + id)) return name.slice(0, -id.length) + label;
    if (name.startsWith(id + " ")) return label + name.slice(id.length);
  }
  return name;
}

function ToolChange({ stats, bare }: { stats?: NonNullable<ReturnType<typeof toolOutcomes>>[number]; bare: boolean }) {
  if (bare || !stats) return <><td>—</td><td>—</td></>;
  return <>
    <td>{stats.used === undefined ? "—" : stats.used + " / " + stats.total}</td>
    <td>{stats.gained || stats.lost ? <span className="ev-change" role="group" aria-label={stats.gained + " new passes, " + stats.lost + " new misses"}>
      <b className="ev-good">+{stats.gained}</b> <b className="ev-miss">−{stats.lost}</b>
    </span> : "Same"}</td>
  </>;
}

export function AgentScores({ selected, baseline, taskGrade, params = new URLSearchParams(), rows, history }: {
  selected: Run; baseline?: Run; taskGrade?: boolean; params?: URLSearchParams; rows?: EvalCase[]; history?: Run[];
}) {
  if (evidenceRun(selected)) return <EvidenceScores run={selected} rows={rows ?? []} params={params} history={history} />;
  const decision = decisionRun(selected), core = coreRun(selected);
  const runs = baseline && !baseline.exclusion && (decision || core ? compatibleRuns(selected, baseline) : baseline.source === "study")
    ? [selected, baseline] : [selected];
  const hasBoth = !decision && runs.every(r => r.metrics.some(m => m.name.startsWith(taskPrefix)) && (!core || hasCorpusGrade(r)));
  const { topic, strict, dual } = scenarioGrade(selected, params);
  const prefix = decision ? (strict ? "Strict · " : "") + (topic ? topic + " · " : "") : (core && !hasBoth || hasBoth && taskGrade) ? taskPrefix : "";
  const single = runs.length === 1 && (decision || core) && !sample(selected);
  const changes = single && rows ? toolOutcomes(selected, rows, params) : undefined;
  const graph = changes?.[3];
  return (
    <div className="ev-agent" data-single={single}>
      <div className="ev-chart-title">
        <h2>{single ? modelTitle(selected) + " by tool set" : decision ? "Scenarios passed" : "Tasks passed"}</h2>
        {decision && dual && <label><span>Grading</span>
          <select aria-label="Grading rule" value={strict ? "strict" : ""} onChange={e => setParams({ grade: e.target.value })}>
            <option value="">Answer content</option>
            <option value="strict">Strict format</option>
          </select>
        </label>}
        {hasBoth && <label><span>Grading</span>
          <select aria-label="Grading rule" value={prefix ? "task" : ""} onChange={e => setParams({ grade: e.target.value, set: "core" })}>
            <option value="">Corpus citations</option>
            <option value="task">Task allowlist</option>
          </select>
        </label>}
      </div>
      <table aria-label={decision ? "Scenarios passed by model and tool set" : "Tasks passed by model and tool set"}>
        <thead>
          <tr>
            <th scope="col">Tool set</th>
            {single ? <>
              <th scope="col">Passed</th>
              <th scope="col">Used tools</th>
              <th scope="col">vs no tools</th>
            </> : runs.map(r => <th key={r.key} scope="col">{modelName(r)}</th>)}
          </tr>
        </thead>
        <tbody>
          {tools.map(([arm, label, hint], i) => (
            <tr key={arm}>
              <th scope="row">{label}<small>{hint}</small></th>
              {runs.map(r => {
                const m = r.metrics.find(v => v.name === prefix + arm);
                const rate = m && fraction(m);
                if (!m || rate === undefined) return <td key={r.key}>—</td>;
                return <td key={r.key}>
                  <div><strong>{value(m)}</strong><span>{number(Math.round(1000 * rate) / 10)}%</span></div>
                  <div className="ev-score-track" aria-hidden="true"><i style={{ width: 100 * rate + "%" }} /></div>
                </td>;
              })}
              {single && <ToolChange stats={changes?.[i]} bare={!i} />}
            </tr>
          ))}
        </tbody>
      </table>
      {single && <p className="ev-caption ev-tool-key">
        {graph?.graphUsed !== undefined && <><strong>{graph.graphUsed} of {graph.total} answers</strong> used tools unique to the OnCo graph.{" "}</>}
        Tool use counts answers with at least one call. Changes count new passes (+) and misses (−) on the same questions.
      </p>}
      {core && changes?.every(x => x.checks) && <details className="ev-criteria">
        <summary>Passes by criterion</summary>
        <table aria-label="Tasks passing each criterion">
          <thead><tr><th scope="col">Check</th>{["None", "RAG", "Entities", "Graph"].map(name => <th key={name} scope="col">{name}</th>)}</tr></thead>
          <tbody>{criteria.map(([key, label], i) => <tr key={key}>
            <th scope="row">{label}</th>{changes.map((x, j) => <td key={j}>{x.checks![i]} / {x.total}</td>)}
          </tr>)}</tbody>
        </table>
        <p className="ev-caption">Each answer must pass every check. The citation check accepts an answer with no explicit identifiers.</p>
      </details>}
      {core && <div className="ev-scenario-footer">
        <a href="#eval-cases"><ArrowDown size={15} />View tasks</a>
        <p className="ev-caption">{prefix ? "Each task has a fixed list of accepted citations." :
          "The registry accepts additional IDs found in OnCo. A matching ID alone cannot establish support for a claim."}{" "}
          Text checks can miss paraphrases or flag a contradiction in a quote.</p>
      </div>}
      {decision && <div className="ev-scenario-footer">
        {!!selected.cases && <a href="#eval-cases"><ArrowDown size={15} />View scenarios</a>}
        <p className="ev-caption">Synthetic exercises test calculations, decisions, evidence limits and study IDs.{" "}
          {strict || !dual ? "Only a standalone structured answer counts." : "One structured answer may include surrounding explanation."}{" "}
          Tool use is optional. Explanations need human review.</p>
      </div>}
      {hasBoth && !core && <p className="ev-caption">A pass requires correct figures, caveats, trap checks and citations. {prefix
        ? "Only citations listed for the task count. The category results below use corpus citations on the same answers."
        : "Citations are checked against the full OnCo collection. Choose the task allowlist to see the original grading."}</p>}
    </div>
  );
}

function OriginalRun({ id, params }: { id: string; params: URLSearchParams }) {
  const original = useQuery(evals.detail, { key: id, page: 0 });
  if (!original) return null;
  return <div className="ev-sealed"><History size={16} />Regraded from
    <a href={runUrl(original.run, undefined, decisionRun(original.run) ? params : undefined)}>the {original.run.variant} report from {date(original.run.at, false)}</a>
  </div>;
}

export function CheckRow({ check, suite, filters }: {
  check: FileCheck; suite?: Suite; filters?: ReturnType<typeof historyFilter>;
}) {
  const failed = check.status === "failed";
  const label = failed ? "Failed" : check.status === "passed" ? "Passed" : "Skipped";
  const Icon = failed ? TriangleAlert : check.status === "passed" ? CheckCircle2 : CircleDashed;
  const counts = [check.failed && number(check.failed) + " failed", check.skipped && number(check.skipped) + " skipped"].filter(Boolean);
  const duration = check.durationMs === undefined ? "" : value({ name: "Duration", unit: "ms", value: check.durationMs });
  return (
    <a className="ev-log-row ev-test-row" href={url(check.suite, { view: "tests", ...filters })}>
      <span className="ev-name">
        <time dateTime={check.at}>{date(check.at)}</time>
        <small>{[sources[check.source], check.jobTime && "Job start", duration].filter(Boolean).join(" · ")}</small>
      </span>
      <span className="ev-name"><strong>{suite ? evalName(suite) : check.suite}</strong><small title={check.file}>{check.file.split("/").pop()}</small></span>
      <span className="ev-result">
        <strong>{countText(check.total, "test")}</strong>
        <span>{counts.length ? counts.join(" · ") : failed ? "File error" : ""}</span>
      </span>
      <span><span className={"ev-badge is-" + (failed ? "fail" : check.status === "passed" ? "pass" : "empty")}><Icon size={14} />{label}</span></span>
      <code title={check.commit}>{check.commit?.slice(0, 9) ?? "—"}{check.dirty && " +"}
        {check.workflow && <small title={check.workflow}>#{check.workflow.split(" · ")[1]}</small>}</code><ChevronRight className="ev-chevron" size={17} />
    </a>
  );
}

function TestHistory({ catalog, params }: { catalog: Suite[]; params: URLSearchParams }) {
  const filters = historyFilter(params, true);
  const id = filters.suite;
  const { results, status, loadMore } = usePaginatedQuery(evals.checks, filters, { initialNumItems: 30 });
  const byId = new Map(catalog.map(s => [s.id, s]));
  const total = catalog.reduce((n, s) => n + (!id || s.id === id ? s.testCount : 0), 0);
  return (
    <section className="ev-archive" aria-label="Test history">
      <HistoryFilters filters={filters} tests />
      <p className="ev-caption">{!filters.through && !filters.source && countText(total, "test file run") + ". "}Each row records a Vitest outcome. Product scores appear in run history.</p>
      {status === "LoadingFirstPage" ? <Skeleton /> : !results.length ? <Empty>No tests match these filters.</Empty> : (
        <div className="ev-panel">
          <div className="ev-log-row ev-columns"><span>Recorded</span><span>Evaluation and file</span><span>Tests</span><span>File status</span><span>Revision</span></div>
          {results.map(check => <CheckRow key={check.key} check={check} suite={byId.get(check.suite)} filters={filters} />)}
          <More state={status} onClick={() => loadMore(30)} />
        </div>
      )}
      <p className="ev-caption">A file can fail during setup even if no assertion failed. Job start marks the enclosing command’s time. GitHub rows show when the result was logged and the workflow run and attempt. A plus sign marks uncommitted changes.</p>
    </section>
  );
}

function InputBrowser({ suite, params }: { suite: Suite; params: URLSearchParams }) {
  const items = useQuery(evals.inputs, suite.inputCount && !suite.restricted ? { suite: suite.id, version: suite.version } : "skip");
  return (
    <div className="ev-detail-main">
      <section className="ev-panel ev-inputs">
        {suite.restricted ? <div className="ev-sealed"><LockKeyhole size={18} /><div>
          <h2>Sealed inputs</h2><p>Only aggregate results are available for this suite.</p></div></div> :
          !suite.inputCount || items === null ? <div className="ev-run-head"><h2>Source files</h2>
            <p className="ev-caption">This evaluation uses code or live data. The archived files identify the checks and how they run.</p>
            {suite.files.map(file => <p key={file}><code>{file}</code></p>)}</div> :
            items === undefined ? <Skeleton /> : <InputList rows={items} params={params} version={suite.version} />}
      </section>
      <div className="ev-panel"><Provenance suite={suite} /></div>
    </div>
  );
}

export function InputList({ rows, params, version }: { rows: EvalInput[]; params: URLSearchParams; version: string }) {
  const q = params.get("input") ?? "", group = params.get("group") ?? "";
  const groups = [...new Set(rows.map(r => r.group))];
  const matches = filterInputs(rows, group, q);
  const pageSize = 25, total = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = Math.min(total, Math.max(1, Math.floor(Number(params.get("ip"))) || 1));
  const start = (page - 1) * pageSize;
  const next = (n: number) => {
    setParams({ ip: String(n) });
    document.getElementById("eval-inputs")?.scrollIntoView({ block: "start" });
  };
  return (
    <div id="eval-inputs">
      <div className="ev-case-head">
        <div>
          <h2>Current inputs <span>{number(rows.length)}</span></h2>
          <p className="ev-caption">Registered version <code title={version}>{version.slice(0, 12)}</code>. Earlier runs may use different inputs.</p>
        </div>
        <div className="ev-toolbar">
          <SearchBox value={q} onChange={input => setParams({ input, ip: undefined })} placeholder="Search inputs" />
          {groups.length > 1 && <select aria-label="Filter input groups" value={group} onChange={e => setParams({ group: e.target.value, ip: undefined })}>
            <option value="">All groups</option>
            {groups.map(g => <option value={g} key={g}>{g}</option>)}
          </select>}
        </div>
      </div>
      <div className="ev-pages" aria-live="polite">
        <span>{matches.length ? number(start + 1) + "–" + number(Math.min(start + pageSize, matches.length)) + " of " + number(matches.length) : "No matching inputs"}</span>
        <span>{matches.length ? <>
          <button className="subtle" disabled={page <= 1} onClick={() => next(page - 1)}>Previous</button>
          <button className="subtle" disabled={page >= total} onClick={() => next(page + 1)}>Next</button>
        </> : <button className="subtle" onClick={() => setParams({ input: undefined, group: undefined, ip: undefined })}>Clear filters</button>}</span>
      </div>
      {matches.slice(start, start + pageSize).map(row => {
        const key = JSON.stringify([version, row.group, row.id, row.title]);
        const records = row.records ?? [], rubric = row.rubric ?? [];
        const heading = <>
          <span className="ev-input-context"><code>{row.id}</code><span>{row.group}</span>{row.topic && <span>{row.topic}</span>}</span>
          {row.id !== row.title && <span className="ev-input-title">{row.title}</span>}
        </>;
        if (row.group === decisionTopics.nipple || row.group === decisionTopics.adjuvant ||
          row.group === evidenceTopics.nipple || row.group === evidenceTopics.adjuvant ||
          row.group === complexTopics.evidence || row.group === complexTopics.eligibility ||
          row.group === chartTopics.nipple || row.group === chartTopics.adjuvant ||
          row.group === pathwayTopics.nipple || row.group === pathwayTopics.adjuvant ||
          row.group === judgmentTopics.nipple || row.group === judgmentTopics.adjuvant ||
          row.group === planTopics.nipple || row.group === planTopics.adjuvant ||
          row.group === transferTopics.nipple || row.group === transferTopics.adjuvant ||
          row.group === briefTopics.nipple || row.group === briefTopics.adjuvant ||
          row.group === researchTopics.nipple || row.group === researchTopics.adjuvant) return (
          <details className="ev-input-row" key={key}>
            <summary className="ev-inset"><span className="ev-input-context"><code>{row.id}</code>{row.group}
              <strong>{row.topic}</strong></span><ChevronDown size={16} /></summary>
            <div className="ev-inset"><ScenarioPrompt input={row} /></div>
          </details>
        );
        if (!records.length && !rubric.length) return <div key={key} className="ev-input-row ev-inset">{heading}</div>;
        return (
          <details className="ev-input-row" key={key}>
            <summary className="ev-inset"><span>{heading}</span>
              <span className="ev-input-expand">{rubric.length ? countText(rubric.length, "rubric point") : countText(records.length, "record")}<ChevronDown size={16} /></span>
            </summary>
            <div className="ev-input-meta ev-inset">
              {records.length > 0 && <div><h3>Record identifiers</h3>
                <div className="ev-chips">{records.map((id, i) => <code key={i}>{id}</code>)}</div></div>}
              {rubric.length > 0 && <div><h3>Scoring rubric</h3>
                <p>Any one phrase on a line satisfies that point.</p>
                <ol>{rubric.map((phrases, i) => <li key={i}>{phrases.join(" · ")}</li>)}</ol></div>}
            </div>
          </details>
        );
      })}
    </div>
  );
}
