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
    fields.push("compare models side by side Claude Opus without tools no tools bare simple RAG paper retrieval entities results OnCo full argument graph graph skill guided graph evidence challenge source roles open research studies lookup budget patient charts complex charts study overlap trial fit open questions clinical judgment care pathways tumor board local therapy combined decisions treatment plans new studies transfer decision briefs uncertainty unsupported estimates repeatability",
      "clinical decisions decision scenarios nipple margin recurrence radiation timing risk adjuvant planning olaparib Trodelvy sacituzumab govitecan capecitabine",
      ...suite.recent.map(r => r.variant ?? ""));
  }
  const normalize = (text: string) => text.toLowerCase().replace(/[-_]+/g, " ");
  const text = normalize(fields.join(" "));
  // A substring match for RAG also finds every suite in the Coverage family.
  return normalize(search).trim().split(/\s+/).every(word => word === "rag" ? /\brag\b/.test(text) : text.includes(word));
}

export function modelName(run: Run) {
  const name = run.variant?.split(" · ")[0];
  return name?.replace(/^(opus|sonnet|haiku)$/i, s => s[0]!.toUpperCase() + s.slice(1).toLowerCase()) || date(run.at);
}
export const isOpus = (run: Run) => run.suite === modelSuite && modelName(run) === "Opus";

export const modelTools = [
  ["bare", "No tools", "Model alone"],
  ["paper-rag", "Simple RAG", "Paper search and excerpts"],
  ["entities", "Entities", "Catalog and extracted results"],
  ["full-graph", "OnCo graph", "Full graph and entities"],
] as const;
export const evidenceTools = [...modelTools, ["guided-graph", "Graph + skill", "Same graph with research guidance"]] as const;
export const evidenceTopics = { nipple: "Margin evidence", adjuvant: "Adjuvant evidence" } as const;
export const researchTopics = { nipple: "Margin research", adjuvant: "Adjuvant research" } as const;
export const briefTopics = { nipple: "Margin brief", adjuvant: "Adjuvant brief" } as const;
export const complexTopics = { evidence: "Evidence chart", eligibility: "Eligibility chart" } as const;
export function complexRun(r?: Run) {
  return r?.suite === modelSuite && /^Complex patient charts( · (14|16) cases)?( · sample)?$/.test(r.mode ?? "");
}
export function holdoutRun(r?: Run) {
  return r?.suite === modelSuite && /^Complex holdout charts( · 7 cases)?( · sample)?$/.test(r.mode ?? "");
}
export const chartTopics = { nipple: "Local chart", adjuvant: "Adjuvant chart" } as const;
export function chartRun(r?: Run) {
  return complexRun(r) || holdoutRun(r) || (r?.suite === modelSuite && /^Patient charts( · sample)?$/.test(r.mode ?? ""));
}
export const judgmentTopics = { nipple: "Local judgment", adjuvant: "Adjuvant judgment" } as const;
export const pathwayTopics = { nipple: "Local pathways", adjuvant: "Adjuvant pathways" } as const;
export function pathwayRun(r?: Run) {
  return r?.suite === modelSuite && /^Care pathways( · sample)?$/.test(r.mode ?? "");
}
export function judgmentRun(r?: Run) {
  return chartRun(r) || pathwayRun(r) || (r?.suite === modelSuite && /^Clinical judgment( · 14 cases)?( · sample)?$/.test(r.mode ?? ""));
}
export const planTopics = { nipple: "Margin plan", adjuvant: "Adjuvant plan" } as const;
export function planRun(r?: Run) {
  return r?.suite === modelSuite && (r.mode === "Combined decisions" || r.mode === "Combined decisions · sample");
}
export const transferTopics = { nipple: "Margin transfer", adjuvant: "Adjuvant transfer" } as const;
export function transferRun(r?: Run) {
  return r?.suite === modelSuite && (r.mode === "New studies" || r.mode === "New studies · sample");
}
export function briefRun(r?: Run) {
  return r?.suite === modelSuite && (r.mode === "Decision briefs" || r.mode === "Decision briefs · sample");
}
export function repeatSize(r: Run) {
  if (chartRun(r)) return;
  if (pathwayRun(r)) return 4;
  if (judgmentRun(r)) return r.mode?.includes(" · 14 cases") ? 14 : 10;
  return planRun(r) ? 6 : transferRun(r) ? 8 : briefRun(r) ? 10 : undefined;
}
export function researchRun(r?: Run) {
  return r?.suite === modelSuite && /^Open research · (8 lookups|unlimited)( · sample)?$/.test(r.mode ?? "");
}
export function unlimited(r: Run) {
  return researchRun(r) && !!r.mode?.includes(" · unlimited");
}
export function evidenceSet(r: Run) {
  return holdoutRun(r) ? "holdout" : complexRun(r) ? "complex" : chartRun(r) ? "charts" : pathwayRun(r) ? "pathways" : judgmentRun(r) ? "judgment" : planRun(r) ? "plans" : transferRun(r) ? "transfer" : briefRun(r) ? "briefs" : researchRun(r) ? "research" : "evidence";
}
export function evidenceRun(r?: Run) {
  return judgmentRun(r) || planRun(r) || transferRun(r) || briefRun(r) || researchRun(r) || (r?.suite === modelSuite && (r.mode === "Evidence challenge" || r.mode === "Evidence challenge · sample"));
}
export function hasSensitivity(run: Run) {
  return planRun(run) && run.metrics.some(m => m.name.startsWith("Sensitivity · "));
}
export function evidenceGrade(key: string | null, run: Run) {
  if ((complexRun(run) || holdoutRun(run)) && key === "links") return key;
  if (chartRun(run)) return key === "sources" || key === "all" ? key : "answer";
  if (judgmentRun(run)) return key === "all" || key === "answer" || key === "sources" || key === "strict" ? key : "actions";
  if (key === "sensitivity" && hasSensitivity(run)) return key;
  return key === "answer" || key === "choices" || key === "numbers" || key === "sources" || key === "strict" ? key : "";
}
export function evidenceTopic(key: string | null, set: string | null) {
  if (set === "complex" || set === "holdout") return key === "evidence" || key === "eligibility" ? complexTopics[key] : "";
  const topics = set === "charts" ? chartTopics : set === "pathways" ? pathwayTopics : set === "judgment" ? judgmentTopics : set === "plans" ? planTopics : set === "transfer" ? transferTopics : set === "briefs" ? briefTopics : set === "research" ? researchTopics : evidenceTopics;
  return key === "nipple" || key === "adjuvant" ? topics[key] : "";
}
export const decisionTopics = { nipple: "Nipple margin", adjuvant: "Adjuvant planning" } as const;
export const scenarioTopic = (key: string | null) => key === "nipple" || key === "adjuvant" ? decisionTopics[key] : "";
export function decisionRun(r?: Run) {
  return r?.suite === modelSuite && /^Decision scenarios(?:$| · )/.test(r.mode ?? "");
}
export const taskPrefix = "Task allowlist · ";
// These studies add per-tool counts from the original logs. Their source IDs
// distinguish them from another set of independent model invocations.
export function toolAudit(run: Run) {
  if (run.suite !== modelSuite || run.source !== "study" ||
      !/^(Decision scenarios|Original benchmark) · tool audit$/.test(run.mode ?? "")) return;
  const refs = /^Tool audit ([a-f0-9]{64})(?: ([a-f0-9]{64}))?$/.exec(run.reference ?? "");
  if (!refs || refs[1] === refs[2] || refs.slice(1).includes(run.key)) return;
  return { original: refs[1]!, retry: refs[2] };
}

export function modelTitle(run: Run) {
  const version = / · (\d+\.\d+)$/.exec(run.variant ?? "");
  return modelName(run) + (version ? " " + version[1] : "");
}

// Earlier CLI runs have no mode and use a lowercase alias. Published studies
// have their own grading policies and aggregate rows, not a row per invocation.
export function coreRun(run: Run) {
  if (toolAudit(run)) return run.mode === "Original benchmark · tool audit";
  return run.suite === modelSuite && run.source === "command" && (run.mode === "Original benchmark" ||
    run.mode === "Original benchmark · sample" || (!run.mode && run.metrics.some(m => m.name.startsWith(taskPrefix))));
}

export function scoreScope(run: Run) {
  if (toolAudit(run)) return decisionRun(run) ? "Decisions · tool audit" : "Original · tool audit";
  if (coreRun(run)) return sample(run) ? "Original sample" : "Original benchmark";
  if (judgmentRun(run) && run.status === "complete") return run.mode + " · all checks";
  if (!decisionRun(run)) return run.mode;
  if (sample(run)) return "Decision sample";
  return run.reference?.startsWith("Regraded ") ? "Decisions · regrade" : "Decision scenarios";
}

export function hasCorpusGrade(r: Run) {
  return modelTools.every(([arm]) => r.metrics.some(m => m.name === arm && m.unit === "fraction"));
}

function completeMatrix(r: Run) {
  const core = coreRun(r), evidence = evidenceRun(r);
  const tools = evidence ? evidenceTools : modelTools;
  const audit = toolAudit(r);
  if (r.source === "study" && !audit) return false;
  if ((!decisionRun(r) && !core && !evidence) || sample(r) || !r.variant || !r.commit || r.dirty !== false || !r.inputs ||
    r.exclusion || r.status !== "complete" || (r.exit !== 0 && !(audit && r.exit === undefined)) || !r.cases || r.cases % tools.length) return false;
  const complexSize = r.mode?.includes(" · 16 cases") ? 16 : r.mode?.includes(" · 14 cases") ? 14 : 8;
  const holdoutSize = r.mode?.includes(" · 7 cases") ? 7 : 6;
  if (evidence && (r.cases !== (repeatSize(r) ?? (complexRun(r) ? complexSize : holdoutRun(r) ? holdoutSize : chartRun(r) ? 6 : researchRun(r) ? 12 : 16)) * tools.length || r.source !== "command")) return false;
  // A legacy subset could be missing a sample label. The original bank is frozen at 24 questions.
  if (core && (!r.mode || audit) && r.cases !== 24 * modelTools.length) return false;
  const prefixes = evidence ? ["", "Answer · ", "Sources · "] : core ? (hasCorpusGrade(r) ? [taskPrefix, ""] : [taskPrefix]) : [""];
  return prefixes.every(prefix => tools.every(([arm]) => {
    const scores = r.metrics.filter(m => m.name === prefix + arm);
    const m = scores[0];
    return scores.length === 1 && m?.unit === "fraction" && m.total === r.cases / tools.length &&
      Number.isInteger(m.value) && m.value >= 0 && m.value <= m.total &&
      !r.metrics.some(metric => metric.name === arm + " errors" && metric.value !== 0);
  }));
}

// History is newest first. Default to a single full run so tools are the only
// changing condition. A direct link can still request any run or matched pair.
export function opusRun(runs: Run[], core: boolean) {
  return runs.find(r => isOpus(r) && !evidenceRun(r) && coreRun(r) === core && completeMatrix(r));
}

export function evidenceOpus(runs: Run[], set: ReturnType<typeof evidenceSet>, uncapped = false) {
  return runs.find(r => isOpus(r) && evidenceRun(r) && evidenceSet(r) === set && unlimited(r) === uncapped && completeMatrix(r));
}

// The lightweight catalog intentionally omits hashes. Pair decision runs only
// from full history/detail responses, with the same evaluator and question set.
export function compatibleRuns(a: Run, b: Run) {
  // The evidence view compares matched invocations within one run, including
  // two graph conditions. Never pair its rows with an unrelated benchmark.
  if (evidenceRun(a) || evidenceRun(b)) return false;
  if (coreRun(a) || coreRun(b)) {
    return coreRun(a) && coreRun(b) && completeMatrix(a) && completeMatrix(b) && a.key !== b.key &&
      a.cases === b.cases && a.commit === b.commit && a.inputs === b.inputs &&
      hasCorpusGrade(a) === hasCorpusGrade(b) && modelName(a) !== modelName(b);
  }
  if (!decisionRun(a) && !decisionRun(b)) return true;
  // An audit without retries preserves all the original answers and grades.
  const sameMode = (x: Run) => {
    const audit = toolAudit(x);
    return audit && !audit.retry ? "command/Decision scenarios" : x.source + "/" + x.mode;
  };
  return decisionRun(a) && decisionRun(b) && completeMatrix(a) && completeMatrix(b) && a.key !== b.key &&
    sameMode(a) === sameMode(b) && a.cases === b.cases && a.commit === b.commit && a.inputs === b.inputs &&
    a.metrics.some(m => m.name.startsWith("Strict · ")) === b.metrics.some(m => m.name.startsWith("Strict · ")) &&
    modelName(a).toLowerCase() !== modelName(b).toLowerCase();
}
export function decisionPair(runs: Run[]) {
  for (const run of runs) {
    if (!decisionRun(run) || !completeMatrix(run)) continue;
    const other = runs.find(candidate => compatibleRuns(run, candidate));
    if (other) return modelName(other) === "Sonnet" ? { run: other, other: run } : { run, other };
  }
}

export function scenarioGrade(run: Run, params: URLSearchParams) {
  const dual = run.metrics.some(m => m.name.startsWith("Strict · "));
  const evidence = evidenceRun(run);
  return { dual: dual || evidence, strict: !chartRun(run) && (dual || evidence) && params.get("grade") === "strict",
    topic: evidence ? evidenceTopic(params.get("topic"), evidenceSet(run)) : scenarioTopic(params.get("topic")) };
}

export function scenarioRows(rows: EvalCase[], topic: string, strict: boolean, grade = "") {
  return rows.filter(r => !topic || r.group?.startsWith(topic + " · ")).map(item => {
    if (grade === "links" || grade === "actions" || grade === "answer" || grade === "sources" || grade === "choices" || grade === "numbers" || grade === "sensitivity") {
      // Inspect existing checks in isolation. In particular, a rounding
      // error need not have changed the selected policy or evidence limit.
      const label = { links: "Evidence links", actions: "Clinical actions", answer: "Answer", sources: "Sources", choices: "Decisions and limits", numbers: "Numbers",
        sensitivity: "Changed assumption" }[grade];
      const scores = item.metrics.filter(m => m.name === label);
      const score = scores[0];
      if (item.state === "gap" || scores.length !== 1 || score?.unit !== "fraction" || !score.total ||
        !Number.isInteger(score.total) || score.total < 1 || !Number.isInteger(score.value) ||
        score.value < 0 || score.value > score.total || (grade === "links" && score.total !== 2) || (grade === "actions" && score.total !== 4) ||
        ((grade === "answer" || grade === "sources" || grade === "sensitivity") && score.total !== 1)) return { ...item, state: "gap" as const };
      const pass = item.detail !== "Invocation failed" && score.value === score.total;
      return { ...item, state: pass ? "pass" as const : "miss" as const };
    }
    if (!strict || item.state !== "pass" || item.metrics.find(m => m.name === "Strict response")?.value !== 0) return item;
    return { ...item, state: "miss" as const };
  });
}

// Study rows are models. The two citation grades are metrics on those same answers.
// Never pick a different study, a repeat of the same model or an excluded record.
export function studyPeer(run: Run | undefined, candidates: Run[]) {
  if (!run || run.suite !== modelSuite || run.source !== "study" || toolAudit(run) || !run.reference || !run.variant ||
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
  return (evidenceRun(run) && !!run.mode?.endsWith(" · sample")) || run.mode === "Decision scenarios · sample" || run.mode === "Original benchmark · sample" || ["Selected checks", "Selected papers", "Selected batches", "Limited sample", "Index exclusion", "Custom inputs"].includes(run.variant ?? "") ||
    (run.suite === "ingestion-audit" && !!run.variant) || (run.suite === "phase3-parity-surfaces" && !!run.variant);
}
export function trend(runs: Run[], metric: Metric, active = runs[0]) {
  const series = runs.slice().reverse().map(r => {
    // Two subsets can contain entirely different probes. A shared metric name
    // cannot make their rates comparable to the full suite or to one another.
    const comparable = !active || r.key === active.key || (!sample(active) && !sample(r) &&
      (active.suite !== modelSuite || active.mode === r.mode && active.variant === r.variant &&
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
