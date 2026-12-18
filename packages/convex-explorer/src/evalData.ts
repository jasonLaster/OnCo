import { makeFunctionReference, type PaginationOptions, type PaginationResult } from "convex/server";

export type Metric = {
  name: string;
  value: number;
  unit: "number" | "fraction" | "percent" | "ms" | "bytes";
  total?: number;
  target?: number;
  lower?: boolean;
};
export type EvalCase = {
  id: string;
  title?: string;
  group?: string;
  detail?: string;
  state: "pass" | "miss" | "gap" | "alarm" | "stale" | "measured";
  metrics: Metric[];
};
export type Run = {
  key: string;
  suite: string;
  at: string;
  source: "command" | "modal" | "public" | "ratchet" | "study" | "github";
  status: "running" | "complete" | "error" | "interrupted";
  commit?: string;
  dirty?: boolean;
  exit?: number;
  durationMs?: number;
  mode?: string;
  variant?: string;
  reference?: string;
  inputs?: string;
  report?: string;
  metrics: Metric[];
  gate?: boolean;
  cases: number;
  misses: number;
  exclusion?: { at: string; reason: string };
};
export type FileCheck = {
  key: string;
  suite: string;
  file: string;
  at: string;
  source: "command" | "modal" | "github";
  workflow?: string;
  status: "passed" | "failed" | "skipped";
  total: number;
  failed: number;
  skipped: number;
  durationMs?: number;
  commit?: string;
  dirty?: boolean;
  jobTime?: boolean;
  trace?: string;
};
export type Suite = {
  id: string;
  name: string;
  description: string;
  family: string;
  entry: string;
  files: string[];
  restricted: boolean;
  version: string;
  count: number;
  testCount: number;
  inputCount: number;
  recent: Run[];
};

export const modelSuite = "agent-ablation";
export function evalName(suite: Suite) {
  return suite.id === modelSuite ? "Model comparison" : suite.name;
}

export function matchesEval(suite: Suite, search: string) {
  const fields = [suite.id, suite.name, suite.description, suite.family, suite.entry, evalName(suite)];
  if (suite.id === modelSuite) {
    fields.push("compare models side by side Claude without tools no tools bare simple RAG paper retrieval entities results OnCo full argument graph",
      "clinical decisions decision scenarios nipple margin recurrence radiation timing risk adjuvant planning olaparib Trodelvy sacituzumab govitecan capecitabine",
      ...suite.recent.map(r => r.variant ?? ""));
  }
  const normalize = (text: string) => text.toLowerCase().replace(/[-_]+/g, " ");
  const text = normalize(fields.join(" "));
  // A substring match for RAG also finds every suite in the Coverage family.
  return normalize(search).trim().split(/\s+/).every(word => word === "rag" ? /\brag\b/.test(text) : text.includes(word));
}

export const modelName = (run: Run) => run.variant?.split(" · ")[0] || date(run.at);

export const modelTools = [
  ["bare", "No tools", "Model alone"],
  ["paper-rag", "Simple RAG", "Paper search and excerpts"],
  ["entities", "Entities", "Catalog and extracted results"],
  ["full-graph", "OnCo graph", "Full graph and entities"],
] as const;
export const decisionTopics = { nipple: "Nipple margin", adjuvant: "Adjuvant planning" } as const;
export const scenarioTopic = (key: string | null) => key === "nipple" || key === "adjuvant" ? decisionTopics[key] : "";
export function decisionRun(r?: Run) {
  return r?.suite === modelSuite && /^Decision scenarios(?:$| · )/.test(r.mode ?? "");
}
export function scoreScope(run: Run) {
  if (!decisionRun(run)) return run.mode;
  if (sample(run)) return "Decision sample";
  return run.reference?.startsWith("Regraded ") ? "Decisions · regrade" : "Decision scenarios";
}

function completeMatrix(r: Run) {
  if (!decisionRun(r) || sample(r) || !r.variant || !r.commit || r.dirty !== false || !r.inputs ||
    r.exclusion || r.status !== "complete" || r.exit !== 0 || !r.cases || r.cases % modelTools.length) return false;
  return modelTools.every(([arm]) =>
    r.metrics.some(m => m.name === arm && m.unit === "fraction" && m.total === r.cases / modelTools.length));
}

// The lightweight catalog intentionally omits hashes. Pair decision runs only
// from full history/detail responses, with the same evaluator and question set.
export function compatibleRuns(a: Run, b: Run) {
  if (!decisionRun(a) && !decisionRun(b)) return true;
  return completeMatrix(a) && completeMatrix(b) && a.key !== b.key && a.source === b.source &&
    a.mode === b.mode && a.cases === b.cases && a.commit === b.commit && a.inputs === b.inputs &&
    a.metrics.some(m => m.name.startsWith("Strict · ")) === b.metrics.some(m => m.name.startsWith("Strict · ")) &&
    modelName(a).toLowerCase() !== modelName(b).toLowerCase();
}
export function decisionPair(runs: Run[]) {
  for (const run of runs) {
    if (!completeMatrix(run)) continue;
    const other = runs.find(candidate => compatibleRuns(run, candidate));
    if (other) return modelName(other) === "Sonnet" ? { run: other, other: run } : { run, other };
  }
}

export function scenarioGrade(run: Run, params: URLSearchParams) {
  const dual = run.metrics.some(m => m.name.startsWith("Strict · "));
  return { dual, strict: dual && params.get("grade") === "strict", topic: scenarioTopic(params.get("topic")) };
}

export function scenarioRows(rows: EvalCase[], topic: string, strict: boolean) {
  return rows.filter(r => !topic || r.group?.startsWith(topic + " · ")).map(item => {
    if (!strict || item.state !== "pass" || item.metrics.find(m => m.name === "Strict response")?.value !== 0) return item;
    return { ...item, state: "miss" as const };
  });
}

// Study rows are models. The two citation grades are metrics on those same answers.
// Never pick a different study, a repeat of the same model or an excluded record.
export function studyPeer(run: Run | undefined, candidates: Run[]) {
  if (!run || run.suite !== modelSuite || run.source !== "study" || !run.reference || !run.variant ||
    run.exclusion || run.status !== "complete" || !run.metrics.length) return;
  return candidates.find(r => r.suite === run.suite && r.key !== run.key && r.source === "study" &&
    r.at === run.at && r.reference === run.reference && r.inputs === run.inputs && r.mode === run.mode &&
    r.variant && modelName(r).toLowerCase() !== modelName(run).toLowerCase() &&
    r.status === "complete" && !r.exclusion && r.metrics.length);
}

export function modelPair(runs: Run[]) {
  for (const run of runs) {
    const other = studyPeer(run, runs);
    if (other) return { run, other };
  }
}

export type EvalInput = {
  id: string; title: string; group: string; topic?: string; records?: string[]; rubric?: string[][];
};
export function filterInputs(rows: EvalInput[], group: string, term: string) {
  const q = term.trim().toLowerCase();
  return rows.filter(row => (!group || row.group === group) && (!q ||
    [row.id, row.title, row.group, row.topic, ...(row.records ?? []), ...(row.rubric ?? []).flat()]
      .some(value => value?.toLowerCase().includes(q))));
}
export type Detail = { run: Run; rows: EvalCase[]; pages: number; revision?: { version: string; files: string[]; commit: string } };
export const sources = { command: "Command", modal: "Modal", github: "GitHub Actions", public: "Snapshot", ratchet: "Measurement", study: "Study" };
export function historyFilter(params: URLSearchParams, tests = false) {
  const source = params.get("source") || "";
  const through = params.get("through") || "";
  const validDate = /^\d{4}-\d\d-\d\d$/.test(through) && Number.isFinite(Date.parse(through)) &&
    new Date(through).toISOString().slice(0, 10) === through;
  return {
    suite: params.get("suite") || undefined,
    source: Object.hasOwn(sources, source) && (!tests || ["command", "modal", "github"].includes(source)) ? source : undefined,
    through: validDate ? through : undefined,
  };
}
type HistoryQuery = { suite?: string; source?: string; through?: string; paginationOpts: PaginationOptions };
export const evals = {
  inputs: makeFunctionReference<"query", { suite: string; version: string }, EvalInput[] | null>("evals:inputs"),
  catalog: makeFunctionReference<"query", Record<string, never>, Suite[]>("evals:catalog"),
  checks: makeFunctionReference<"query", HistoryQuery, PaginationResult<FileCheck>>("evals:checks"),
  history: makeFunctionReference<"query", HistoryQuery, PaginationResult<Run>>("evals:history"),
  detail: makeFunctionReference<"query", { key: string; page: number }, Detail | null>("evals:detail"),
  cases: makeFunctionReference<"query", { key: string; paginationOpts: PaginationOptions }, PaginationResult<EvalCase[]>>("evals:cases"),
};

export const number = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 4 });
const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "UTC" });
export function date(at: string, full = true) {
  const d = new Date(at);
  return day.format(d) + (full && at.includes("T") ? " · " + time.format(d) + " UTC" : "");
}
export function source(run: Run) {
  if (run.reference?.startsWith("Trace ")) return "Modal log";
  if (run.reference?.startsWith("Span receipt ")) return "Span receipt";
  return sources[run.source];
}
// An excluded receipt stays in history, but must not displace a real result,
// including a failed, interrupted or currently running measurement.
export function latestRun(suite: Suite, excluded = false) {
  return suite.recent.find(r => !!r.exclusion === excluded) ?? suite.recent[0];
}
export function status(run?: Run) {
  if (!run) return { kind: "empty", text: "No runs" };
  if (run.exclusion) return { kind: "excluded", text: "Excluded" };
  if (run.status === "running") return { kind: "live", text: "Running" };
  if (run.status === "error") return { kind: "error", text: "Run error" };
  if (run.status === "interrupted") return { kind: "error", text: "Interrupted" };
  if (run.gate === false) return { kind: "fail", text: "Gate failed" };
  if (run.exit) return { kind: "fail", text: "Exit " + run.exit };
  if (run.gate === true) return { kind: "pass", text: "Gate passed" };
  return run.metrics.length ? { kind: "measured", text: "Measured" } : { kind: "empty", text: "No score" };
}
export const attention = (run?: Run) => ["fail", "error"].includes(status(run).kind);
export function value(m: Metric, n = m.value): string {
  if (m.unit === "fraction") return number(n) + " / " + number(m.total!);
  if (m.unit === "percent") return number(n) + "%";
  if (m.unit === "ms") return n >= 1000 ? number(Math.round(n) / 1000) + " s" : number(n) + " ms";
  if (m.unit === "bytes") return number(Math.round(n / 1024 * 10) / 10) + " KB";
  return number(n);
}
export function fraction(m: Metric) {
  if (m.unit === "fraction") return m.total ? m.value / m.total : undefined;
  if (m.unit === "percent") return m.value / 100;
}
export function delta(m: Metric, previous?: Metric) {
  if (!previous || previous.name !== m.name || previous.unit !== m.unit) return;
  const next = fraction(m), last = fraction(previous);
  if (m.unit === "fraction" && (next === undefined || last === undefined)) return;
  const points = next !== undefined && last !== undefined;
  const change = points ? (next - last) * 100 : m.value - previous.value;
  const rounded = Number(change.toFixed(4));
  const amount = Math.abs(rounded);
  if (!rounded) return change === 0 ? "No change" : "<0.0001" + (points ? " pp" : "");
  return (rounded > 0 ? "+" : "−") + (points ? number(amount) + " pp" : m.unit === "bytes" ? number(amount) + " B" : value(m, amount));
}
export function gateMiss(m: Metric) {
  return m.target !== undefined && (m.lower ? m.value > m.target : m.value < m.target);
}
export const cases = {
  pass: "Pass", miss: "Miss", gap: "Known gap", alarm: "False alarm", stale: "Stale gap", measured: "Measured",
};
export const issue = (row: EvalCase) => ["alarm", "miss", "gap", "stale"].includes(row.state);
export function filterCases(rows: EvalCase[], q: string, filter: string) {
  const query = q.trim().toLowerCase();
  return rows.filter(r =>
    (!filter || (filter === "issues" ? issue(r) : r.state === filter)) &&
    (!query || [r.id, r.title, r.group, r.detail].some(s => s?.toLowerCase().includes(query))),
  );
}

// Allow at least 28px per clickable bar plus its 4px gap. Measure the plot, not
// the device, since the history sidebar can also make a desktop plot narrower.
export function chartWindow(runs: Run[], active: Run, width: number) {
  const capacity = Math.max(2, Math.min(24, Math.floor(width / 32)));
  const start = Math.max(0, runs.findIndex(r => r.key === active.key) - capacity + 1);
  return runs.slice(start, start + capacity);
}

// Each bar is one recorded measurement. Use the full 0–100% scale for rates. Counts
// start at zero, with their own local maximum. An absent score is a gap, never zero.
export function sample(run: Run) {
  return run.mode === "Decision scenarios · sample" || ["Selected checks", "Selected papers", "Selected batches", "Limited sample", "Index exclusion", "Custom inputs"].includes(run.variant ?? "") ||
    (run.suite === "ingestion-audit" && !!run.variant) || (run.suite === "phase3-parity-surfaces" && !!run.variant);
}
export function trend(runs: Run[], metric: Metric, active = runs[0]) {
  const series = runs.slice().reverse().map(r => {
    // Two subsets can contain entirely different probes. A shared metric name
    // cannot make their rates comparable to the full suite or to one another.
    const comparable = !active || r.key === active.key || (!sample(active) && !sample(r) &&
      (!decisionRun(active) && !decisionRun(r) || active.mode === r.mode && active.variant === r.variant &&
        !!active.inputs && r.inputs === active.inputs));
    const m = r.exclusion || !comparable ? undefined : r.metrics.find(item => item.name === metric.name && item.unit === metric.unit);
    return { run: r, metric: m, y: !m ? undefined : m.unit === "fraction" || m.unit === "percent" ? fraction(m) : m.value };
  });
  const max = metric.unit === "percent" || metric.unit === "fraction" ? 1 : Math.max(1, ...series.map(v => v.y ?? 0));
  return series.map(p => ({ ...p, height: p.y === undefined ? undefined : Math.min(1, Math.max(0, p.y / max)) }));
}

// A repeated ID (for example one question in four tool arms) is not a unique case.
// Ambiguous matches and rows absent from an old log must never count as fixes.
export const caseKey = (item: EvalCase) => JSON.stringify([item.group ?? null, item.id]);
export function uniqueCases(rows: EvalCase[]) {
  const map = new Map<string, EvalCase | null>();
  for (const row of rows) {
    const key = caseKey(row);
    map.set(key, map.has(key) ? null : row);
  }
  return map;
}
export function compareCases(selected: EvalCase[], previous: EvalCase[]) {
  const current = uniqueCases(selected), old = uniqueCases(previous);
  const previousByCase = new Map<EvalCase, EvalCase>();
  let changed = 0;
  for (const [key, item] of current) {
    const match = old.get(key);
    if (!item || !match) continue;
    previousByCase.set(item, match);
    if (item.state !== match.state) changed++;
  }
  return { previousByCase, changed };
}
