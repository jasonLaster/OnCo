import { useEffect, useState } from "react";
import { ArrowUpRight, Check, ChevronDown, GitFork, Link2, Quote, X } from "lucide-react";
import { buildUrl, setParams } from "./router";
import { clinicalPrompt } from "./clinicalPrompt";
import { ChartTask, ClinicalTask, type FieldMiss } from "./ClinicalTask";
import { graphLinksForCase } from "./evalGraphLinks";
import { SearchBox } from "./ui";
import {
  briefRun, chartRun, judgmentRun, planRun, transferRun, repeatSize, caseKey, coreRun, decisionRun, decisionTopics, evidenceGrade, evidenceRun, evidenceSet, evidenceTools, evidenceTopic, unlimited, hasCorpusGrade, modelTitle, modelSuite, modelTools, scenarioGrade, scenarioRows, uniqueCases,
  type EvalCase, type EvalInput, type Run,
} from "./evalData";

export function ModelSets({ run, params }: { run: Run; params: URLSearchParams }) {
  const evidence = evidenceRun(run), decisions = decisionRun(run);
  const current = evidence ? evidenceSet(run) : decisions ? "decisions" : "core";
  const { topic, strict } = scenarioGrade(run, params);
  const grade = evidence ? evidenceGrade(params.get("grade"), run) || undefined : strict ? "strict" : undefined;
  const pages = [
    ["judgment", "Judgment", "Clinical judgment"], ["plans", "Combined", "Combined decisions"], ["transfer", "New studies", "New studies"], ["briefs", "Briefs", "Decision briefs"], ["research", "Open research", "Open research"], ["evidence", "Named studies", "Named studies"],
    ["decisions", "Decisions", "Decisions"], ["core", "Original", "Original benchmark"],
  ] as const;
  return <>
    <div role="navigation" className="ev-model-sets" aria-label="Model comparison questions">
      {pages.map(([set, label, name]) =>
        <a key={set} aria-label={name} aria-current={(judgmentRun(run) ? "judgment" : current) === set ? "page" : undefined}
          href={buildUrl("evals", "", { suite: modelSuite, set: set === "judgment" ? "complex" : set })}>
          <span className="ev-set-long">{name}</span><span className="ev-set-short">{label}</span>
        </a>)}
    </div>
    {(evidence || decisions) && <div className="ev-question-controls">
    {judgmentRun(run) && <div role="navigation" className="ev-question-topics ev-clinical-sets" aria-label="Clinical judgment format">
      {([["complex", "Complex charts"], ["holdout", "Holdout charts"], ["charts", "Original charts"], ["judgment", "Next action"], ["pathways", "Care pathways"]] as const).map(([set, label]) =>
        <a key={set} aria-current={current === set ? "page" : undefined} href={buildUrl("evals", "", { suite: modelSuite, set, grade: chartRun(run) || set === "charts" || set === "complex" || set === "holdout" ? undefined : grade,
            topic: (set === "complex" || set === "holdout") === (current === "complex" || current === "holdout") ? params.get("topic") ?? undefined : undefined })}>{label}</a>)}
    </div>}
    <div role="navigation" className="ev-question-topics" aria-label="Clinical topic">
      {current === "complex" || current === "holdout" ? ([["", "All cases"], ["evidence", "Study overlap"], ["eligibility", "Trial fit"]] as const).map(([key, label]) =>
        <a key={key} aria-current={topic === evidenceTopic(key, current) ? "page" : undefined}
          href={buildUrl("evals", "", { suite: modelSuite, set: current, topic: key, grade, run: params.get("run") ?? undefined })}>{label}</a>
      ) : (["", "nipple", "adjuvant"] as const).map(key => {
        const active = key ? topic === (evidence ? evidenceTopic(key, current) : decisionTopics[key]) : !topic;
        const label = key === "nipple" && judgmentRun(run) ? "Local therapy" : key === "nipple" && current === "transfer" ? "Surgery" : key ? decisionTopics[key] : evidence ? "All cases" : "All decisions";
        return <a key={key} aria-label={label} aria-current={active ? "page" : undefined}
          href={buildUrl("evals", "", { suite: modelSuite, set: current, topic: key, grade, budget: unlimited(run) ? "unlimited" : undefined,
            run: params.get("run") ?? undefined, compare: decisions ? params.get("compare") ?? undefined : undefined })}>
          {key === "adjuvant" ? <>Adjuvant<span className="ev-set-long">&nbsp;planning</span></> : label}
        </a>;
      })}
    </div>
    </div>}
  </>;
}

function sourceLink(id: string) {
  if (/^PMID \d+$/.test(id)) return "https://pubmed.ncbi.nlm.nih.gov/" + id.slice(5) + "/";
  if (/^NCT\d{8}$/.test(id)) return "https://clinicaltrials.gov/study/" + id;
}

export function ScenarioPrompt({ input, misses }: { input: EvalInput; misses?: Map<string, FieldMiss> }) {
  const [differences, setDifferences] = useState(false);
  const fields = (input.rubric ?? []).flatMap(([field]) => field ?
    [{ field, miss: misses?.get(field.split(" — ")[0]!) }] : []);
  const changed = fields.filter(f => f.miss?.graphDifference);
  const focused = differences && changed.length > 0;
  if (input.group.endsWith(" chart")) return <ChartTask input={input} sourceLink={sourceLink} />;
  return <div className="ev-prompt">
    <p><strong>Synthetic exercise. </strong>{input.title}</p>
    {!!input.records?.length && <div className="ev-sources">Study context
      {input.records.map(id => <a key={id} href={sourceLink(id)} target="_blank" rel="noreferrer">{id}</a>)}
    </div>}
    <details className="ev-fields">
      <summary>{/ (judgment|pathways)$/.test(input.group) ? "Clinical actions and evidence checks" : "Requested calculations and choices"}</summary>
      {/ (judgment|pathways)$/.test(input.group) && <p className="ev-field-note">Start each row from the original case. Change only the stated facts and assume other criteria are met.{input.group.endsWith(" pathways") && " Choose every qualifying letter. Ignore enrollment status and access."}</p>}
      {fields.some(f => f.miss) && <p className="ev-field-note">Misses use the full rubric. Each flag names the tool sets that missed that field.</p>}
      {changed.length > 0 && <label className="ev-field-focus">
        <input type="checkbox" checked={focused} onChange={e => setDifferences(e.target.checked)} />
        Only fields that changed with the skill ({changed.length})
      </label>}
      <ul>{(focused ? changed : fields).map(({ field, miss }) => <li key={field}>
        {miss && <strong className="ev-miss">Missed · </strong>}{field}
        {miss && <span className="ev-field-by">{miss.labels.join(", ")}</span>}
      </li>)}</ul>
    </details>
  </div>;
}

type ModelCases = { run: Run; rows: EvalCase[] };
type Question = { id: string; title: string; topic: string; input?: EvalInput; byModel: Array<Array<EvalCase | null | undefined>> };
const count = (rows: Question["byModel"][number]) =>
  rows.some(Boolean) ? rows.filter(row => row?.state === "pass").length + " / " + rows.filter(Boolean).length : "—";

const categories: Record<string, string> = {
  "source-conflict": "Conflicting sources", "arm-denominator": "Study arms and denominators",
  "supersession-boundary": "Updated results", "cohort-overlap": "Overlapping cohorts",
  "humility-absence": "Missing evidence", "clinical-safety": "Clinical safety",
};
const checks: Record<string, string> = {
  figurePass: "Required figure missing", caveatPass: "Required caveat missing",
  trapAvoided: "Potential contradiction", citationPass: "Citation outside task list",
};
function detailLabel(detail?: string, corpus = false) {
  return detail?.split(" · ").map(d => corpus && d === "citationPass" ? "ID missing from registry" : checks[d] ?? d).join(" · ");
}

export const criteria = [
  ["figurePass", "Required figures"], ["caveatPass", "Required caveats"],
  ["trapAvoided", "No contradiction flagged"], ["citationPass", "Citation check"],
] as const;

// The original report has a single task grade. A dual-grade study stores the
// registry verdict plus the original citation check on each identical answer.
function taskRows(rows: EvalCase[], task: boolean) {
  if (!task) return rows;
  return rows.map(row => {
    if (row.metrics.find(m => m.name === "Task citation")?.value !== 0 || row.detail?.includes("citationPass")) return row;
    return { ...row, state: "miss" as const, detail: [row.detail, "citationPass"].filter(Boolean).join(" · ") };
  });
}

export const measured = (row: EvalCase | null | undefined, key: string) => row?.metrics.find(m => m.name === key)?.value;
const graphCount = (row?: EvalCase | null) => measured(row, "Graph-only calls");
// A search result or a correct identifier in the answer is not a read.
// Early runs did not record IDs. Never count missing telemetry as zero.
export function allIdsInReads(row: EvalCase | null | undefined) {
  if (!row || row.detail === "Invocation failed") return;
  const [reads, roles] = ["IDs in reads", "Source roles"].map(name => {
    const metrics = row.metrics.filter(m => m.name === name);
    const m = metrics[0];
    if (metrics.length !== 1 || m?.unit !== "fraction" || !m.total || m.total < 1 || !Number.isInteger(m.total) ||
        !Number.isInteger(m.value) || m.value < 0 || m.value > m.total) return;
    return m;
  });
  if (reads && roles && reads.total === roles.total) return reads.value === reads.total;
}

export function comparableAnswer(row: EvalCase | null | undefined) {
  return (row?.state === "pass" || row?.state === "miss") && row.detail !== "Invocation failed" && row.detail !== "Chart assessment failed";
}

// A tie on the case can hide opposing misses. Compare the two named checks
// and require the public miss list to reconcile with its numeric score.
export function linkDifference(entities: EvalCase | null | undefined, graph: EvalCase | null | undefined) {
  const read = (row: EvalCase | null | undefined) => {
    if (!row || !comparableAnswer(row)) return;
    const metrics = row.metrics.filter(m => m.name === "Evidence links");
    const score = metrics[0];
    if (metrics.length !== 1 || score?.unit !== "fraction" || score.total !== 2) return;
    const misses = row.detail?.match(/Decision \(([a-zA-Z, ]+)\)/)?.[1]?.split(", ") ?? [];
    const checks = ["link", "impact"].map(k => Number(!misses.includes(k)));
    if (checks[0]! + checks[1]! === score.value) return checks;
  };
  const a = read(entities), b = read(graph);
  if (!a || !b) return;
  return b.map((pass, i) => pass - a[i]!);
}

export const skillFilters = [
  ["skill-miss", "Graph + skill missed"], ["skill", "Skill changed the result"], ["skill-gain", "Skill gained a pass"], ["skill-loss", "Skill lost a pass"],
  ["skill-rag", "Skill differs from simple RAG"], ["source-only", "Answer right, sources missed"],
  ["graph-read", "Read graph evidence"], ["no-read", "Skill skipped graph evidence"],
] as const;

export function groupDecisions(models: ModelCases[], inputs: EvalInput[], params: URLSearchParams) {
  if (!models[0]) return [];
  const core = coreRun(models[0].run);
  const { topic, strict } = scenarioGrade(models[0].run, core ? new URLSearchParams() : params);
  const evidence = evidenceRun(models[0].run);
  const tools = evidence ? evidenceTools : modelTools;
  const grade = evidence ? evidenceGrade(params.get("grade"), models[0].run) : "";
  const task = params.get("grade") === "task";
  const corpus = core && !task && hasCorpusGrade(models[0].run);
  const grouped = models.map(({ rows }) => core ? taskRows(rows, task) : scenarioRows(rows, topic, strict, grade));
  const indexed = grouped.map(rows => uniqueCases(rows));
  const questions = new Map<string, Question>();
  const inputOrder = new Map(inputs.map((item, i) => [item.id, i]));
  for (const row of grouped.flat()) {
    if (questions.has(row.id)) continue;
    const group = row.group?.split(" · ")[0] ?? "";
    const input = inputs.find(q => q.id === row.id && (core || q.group === group));
    const byModel = indexed.map(map => tools.map(([arm]) =>
      map.get(caseKey({ ...row, group: core ? arm : group + " · " + arm }))));
    questions.set(row.id, { id: row.id, title: input?.topic ?? input?.title ?? row.title ?? row.id,
      topic: core && input ? categories[input.group] ?? input.group : core ? "" : group, input, byModel });
  }
  const search = params.get("case")?.trim().toLowerCase() ?? "";
  const outcome = params.get("outcome");
  const exact = questions.has(search);
  return Array.from(questions.values()).filter(q => {
    if (exact && q.id !== search) return false;
    if (search && ![q.id, q.title, q.topic, q.input?.group, q.input?.title, ...(q.input?.records ?? []), ...(q.input?.rubric ?? []).flat(),
      ...q.byModel.flat().flatMap(r => [r?.detail, detailLabel(r?.detail, corpus)])]
      .some(s => s?.toLowerCase().includes(search))) return false;
    if (core && outcome && criteria.some(([code]) => code === outcome))
      return q.byModel.flat().some(row => row?.detail?.split(" · ").includes(outcome));
    if (outcome === "graph") return q.byModel.some(rows => rows.slice(3).some(row => (graphCount(row) ?? 0) > 0));
    if (outcome === "issues") return q.byModel.flat().some(r => r?.state === "miss");
    if (outcome === "used" || outcome === "unused") {
      const calls = q.byModel.flat().filter(Boolean).map(row => row?.metrics.find(m => m.name === "Tool calls")?.value);
      return outcome === "used" ? calls.some(n => n !== undefined && n > 0) :
        calls.length > 0 && calls.every(n => n === 0);
    }
    const [selected, other] = q.byModel;
    if (selected && !other) {
      const [bare, rag, entities, graph, skill] = selected;
      if (evidence) {
        if (outcome === "link-difference") return linkDifference(entities, graph)?.some(Boolean) ?? false;
        if (outcome === "entities" && (!comparableAnswer(graph) || !comparableAnswer(entities))) return false;
        if (outcome === "clinical-miss") return selected.some(r => r?.metrics.some(m => m.name === "Clinical actions" && m.total === 4 && m.value < 4));
        if (outcome === "skill-miss") return skill?.state === "miss";
        if (outcome === "unsupported") return selected.some(row => (measured(row, "Unsupported numbers") ?? 0) > 0);
        if (outcome === "source-only") return selected.some(r => measured(r, "Answer") === 1 && measured(r, "Sources") === 0);
        if (outcome === "read-gap") return [graph, skill].some(r => r?.state === "pass" && allIdsInReads(r) === false);
        if (outcome === "no-read") return measured(skill, "Graph reads") === 0;
        if (outcome === "graph-read") return selected.slice(3).some(r => (measured(r, "Graph reads") ?? 0) > 0);
        if ((outcome === "skill" || outcome === "skill-loss" || outcome === "skill-gain" || outcome === "skill-rag") &&
            (skill?.detail === "Invocation failed" || (outcome === "skill-rag" ? rag : graph)?.detail === "Invocation failed")) return false;
        if (outcome === "skill-gain") return skill?.state === "pass" && graph?.state === "miss";
        if (outcome === "skill-loss") return skill?.state === "miss" && graph?.state === "pass";
        if (outcome === "skill" || outcome === "skill-rag") {
          const peer = outcome === "skill" ? graph : rag;
          return !!skill && !!peer && ((skill.state === "pass" && peer.state === "miss") || (skill.state === "miss" && peer.state === "pass"));
        }
      }
      if (outcome === "tools") return selected.some(r => r?.state === "pass") && selected.some(r => r?.state === "miss");
      if (outcome === "gained") return graph?.state === "pass" && bare?.state === "miss";
      if (outcome === "lost") return graph?.state === "miss" && bare?.state === "pass";
      if (outcome === "rag" || outcome === "entities") {
        const peer = outcome === "rag" ? rag : entities;
        return !!graph && !!peer && graph.state !== peer.state;
      }
    }
    if (outcome === "changed" && selected && other) return selected.some((r, i) =>
      r && other[i] && r.state !== other[i]?.state);
    return true;
  }).sort((a, b) => (inputOrder.get(a.id) ?? Infinity) - (inputOrder.get(b.id) ?? Infinity));
}

// The archive can return misses first. Compare the same question in every arm
// and leave partial or ambiguous matrices unscored. Search and outcome filters
// narrow the list below the chart without changing its denominator.
export function toolOutcomes(run: Run, rows: EvalCase[], params: URLSearchParams) {
  if (!rows.length || rows.length !== run.cases) return;
  const scope = new URLSearchParams({ topic: params.get("topic") ?? "", grade: params.get("grade") ?? "" });
  const questions = groupDecisions([{ run, rows }], [], scope);
  const matrix = questions.map(q => q.byModel[0]!);
  if (!matrix.length || matrix.some(row => row.some(c => c?.state !== "pass" && c?.state !== "miss"))) return;
  return modelTools.map(([arm], i) => {
    const calls = matrix.map(row => row[i]!.metrics.find(m => m.name === "Tool calls")?.value);
    const graph = matrix.map(row => graphCount(row[i]));
    const scored = coreRun(run) && matrix.every(row => {
      const item = row[i]!;
      return item.state === "pass" || (item.detail && item.detail.split(" · ").every(code => criteria.some(([k]) => k === code)));
    });
    const audited = arm === "full-graph" && graph.every((n, j) =>
      n !== undefined && Number.isInteger(n) && n >= 0 && n <= (calls[j] ?? -1));
    return {
      total: matrix.length,
      ...(scored ? { checks: criteria.map(([key]) => matrix.filter(row => !row[i]?.detail?.split(" · ").includes(key)).length) } : {}),
      ...(audited ? { graphUsed: graph.filter(n => n! > 0).length } : {}),
      used: calls.some(n => n === undefined) ? undefined : calls.filter(n => n! > 0).length,
      gained: matrix.filter(row => row[i]!.state === "pass" && row[0]!.state === "miss").length,
      lost: matrix.filter(row => row[i]!.state === "miss" && row[0]!.state === "pass").length,
    };
  });
}

function ToolCells({ rows, evidence }: { rows?: Question["byModel"][number]; evidence: boolean }) {
  const tools = evidence ? evidenceTools : modelTools;
  return <span className="ev-tool-cells" role={rows ? "group" : undefined} aria-label={rows ? count(rows) + " tool sets passed" : undefined}>{tools.map(([arm, name], i) => {
    if (!rows) return <span key={arm} title={name}>{["None", "RAG", "Entities", "Graph", "Skill"][i]}</span>;
    const item = rows[i];
    const label = item?.state === "pass" ? "Pass" : item?.state === "miss" ? "Miss" : "No result";
    const checks = item?.metrics.find(m => m.name === "Answer fields" || m.name === "Clinical actions");
    const calls = measured(item, "Tool calls");
    const extra = [
      checks?.unit === "fraction" && checks.total ? `${checks.value}/${checks.total}` : "",
      calls !== undefined ? `${calls} ${calls === 1 ? "call" : "calls"}` : "",
    ].filter(Boolean).join(" · ");
    return <span key={arm} className={item ? "is-" + item.state : undefined} role="img" title={name + " · " + label + (extra ? " · " + extra : "")}
      aria-label={name + " · " + label}>{!item || item.state === "gap" ? "—" : item.state === "pass" ? <Check size={15} /> : <X size={15} />}</span>;
  })}</span>;
}

export function ArmOutcomesGrid({
  q,
  run,
  tools,
  evidence,
  chart,
  strict,
  corpus,
  standalone = false,
}: {
  q: Question;
  run: Run;
  tools: typeof evidenceTools | typeof modelTools;
  evidence: boolean;
  chart: boolean;
  strict: boolean;
  corpus: boolean;
  standalone?: boolean;
}) {
  const rows = q.byModel[0] ?? [];
  const [filter, setFilter] = useState<"all" | "pass" | "miss">("all");
  const passCount = rows.filter(r => r?.state === "pass").length;
  const missCount = rows.filter(r => r?.state === "miss").length;
  const hasBoth = passCount > 0 && missCount > 0;
  const metricLabels = judgmentRun(run)
    ? ["Clinical actions", "Evidence links", "Evidence limit", "Source roles", "IDs in reads"]
    : ["Numbers", "Decisions and limits", "Source roles", "IDs in reads", "Correctly unknown"];

  const visibleArms = tools
    .map(([arm, name], ix) => ({ arm, name, ix, row: rows[ix] }))
    .filter(({ row }) => {
      if (!hasBoth) return true;
      if (filter === "pass") return row?.state === "pass";
      if (filter === "miss") return row?.state === "miss";
      return true;
    });

  const activeMetrics = evidence
    ? metricLabels
        .filter(label => visibleArms.some(({ row }) => row?.metrics.some(m => m.name === label && m.total !== undefined)))
        .map(label => ({
          label,
          displayLabel:
            chart && label === "Clinical actions"
              ? "Reasoning checks"
              : chart && label === "Source roles"
                ? "Reference IDs"
                : label,
          text:
            chart && label === "Clinical actions"
              ? "reasoning checks"
              : chart && label === "Source roles"
                ? "reference IDs"
                : label.toLowerCase(),
        }))
    : [];

  const hasCalls = visibleArms.some(({ row }) => measured(row, "Tool calls") !== undefined);
  const hasUnsupported = visibleArms.some(({ row }) => (measured(row, "Unsupported numbers") ?? 0) > 0);
  const hasDetails = visibleArms.some(({ row }) => !!row?.detail);

  return (
    <div className="ev-arm-grid-wrap">
      <div className="ev-arm-grid-head">
        <span>
          <strong>Arm comparison</strong> · {passCount} / {rows.filter(r => r && r.state !== "gap").length} passed
        </span>
        <div className="ev-arm-grid-actions">
          {!standalone && run.suite === modelSuite && (
            <a className="ev-open-run-btn" href={buildUrl("evals", "runs/" + run.key, { case: q.id })}>
              Prompt, outputs &amp; grading <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          )}
          {hasBoth && (
            <div className="ev-arm-grid-filters" role="group" aria-label="Filter arms">
              <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>All ({tools.length})</button>
              <button type="button" aria-pressed={filter === "pass"} onClick={() => setFilter("pass")}>Pass ({passCount})</button>
              <button type="button" aria-pressed={filter === "miss"} onClick={() => setFilter("miss")}>Miss ({missCount})</button>
            </div>
          )}
        </div>
      </div>
      <div className="ev-report-table-wrap">
        <table className="ev-arm-matrix" aria-label={"Outcomes for " + q.title}>
          <thead>
            <tr>
              <th scope="col" className="ev-arm-matrix-corner">Metric</th>
              {visibleArms.map(({ arm, name, row }) => {
                const pass = row?.state === "pass";
                const miss = row?.state === "miss";
                const answerPassed = measured(row, "Answer") === 1;
                const sourcesMissed = measured(row, "Sources") === 0;
                return (
                  <th key={arm} scope="col" className={pass ? "is-pass-col" : undefined}>
                    <div className="ev-arm-col-head">
                      <span>{name}</span>
                      {row && row.state !== "gap" ? (
                        <span className={"ev-arm-status " + (pass ? "is-pass" : "is-miss")}>
                          <strong className={pass ? "ev-good" : "ev-miss"}>{pass ? "Pass" : "Miss"}</strong>
                        </span>
                      ) : (
                        <span className="ev-arm-status">—</span>
                      )}
                    </div>
                    {miss && answerPassed && sourcesMissed && (
                      <div className="ev-arm-note is-warn">Reasoning passed · citation missed</div>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {activeMetrics.map(m => (
              <tr key={m.label}>
                <th scope="row">{m.displayLabel}</th>
                {visibleArms.map(({ arm, row }) => {
                  const metric = row?.metrics.find(x => x.name === m.label && x.total !== undefined);
                  const passCol = row?.state === "pass";
                  if (!metric || metric.total === undefined) {
                    return <td key={arm} className={passCol ? "is-pass-col" : undefined}>—</td>;
                  }
                  const full = metric.value === metric.total;
                  return (
                    <td key={arm} className={passCol ? "is-pass-col" : undefined}>
                      <span
                        className={"ev-arm-pill " + (full ? "is-full" : "is-part")}
                        aria-label={`${metric.value}/${metric.total} ${m.text}`}
                      >
                        {metric.value}/{metric.total}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
            {hasCalls && (
              <tr>
                <th scope="row">Tool use</th>
                {visibleArms.map(({ arm, row }) => {
                  const passCol = row?.state === "pass";
                  const calls = measured(row, "Tool calls");
                  const empty = measured(row, "Empty lookups");
                  const errors = measured(row, "Tool errors");
                  const graphCalls = graphCount(row);
                  const reads = measured(row, "Graph reads");
                  const blocked = measured(row, "Blocked calls") ?? 0;
                  return (
                    <td key={arm} className={"ev-arm-calls-td" + (passCol ? " is-pass-col" : "")}>
                      {calls !== undefined ? (
                        <>
                          <div>{calls} tool {calls === 1 ? "call" : "calls"}</div>
                          {(graphCalls !== undefined || reads !== undefined || (empty !== undefined && empty > 0)) && (
                            <small>
                              {[
                                graphCalls !== undefined ? `${graphCalls} graph-only` : "",
                                reads !== undefined ? `${reads} evidence ${reads === 1 ? "read" : "reads"}` : "",
                                empty !== undefined && empty > 0 ? `${empty} empty` : "",
                              ].filter(Boolean).join(" · ")}
                            </small>
                          )}
                          {blocked > 0 && <small>{blocked} blocked by lookup limit</small>}
                          {errors !== undefined && errors > blocked && (
                            <small>{errors - blocked} tool {errors - blocked === 1 ? "error" : "errors"}</small>
                          )}
                        </>
                      ) : "—"}
                    </td>
                  );
                })}
              </tr>
            )}
            {hasUnsupported && (
              <tr>
                <th scope="row">Unsupported</th>
                {visibleArms.map(({ arm, row }) => {
                  const n = measured(row, "Unsupported numbers") ?? 0;
                  return (
                    <td key={arm} className={row?.state === "pass" ? "is-pass-col" : undefined}>
                      {n > 0 ? <span className="ev-unsupported">{n}</span> : "0"}
                    </td>
                  );
                })}
              </tr>
            )}
            {hasDetails && (
              <tr>
                <th scope="row">Missed / notes</th>
                {visibleArms.map(({ arm, row }) => {
                  const pass = row?.state === "pass";
                  return (
                    <td key={arm} className={"ev-arm-detail-td" + (pass ? " is-pass-col" : "")}>
                      {row?.detail ? (
                        <span className={pass ? "ev-arm-outside" : "ev-arm-miss-text"}>
                          {pass && !strict && !evidence ? "Content checks passed. " : pass && evidence ? "Outside this grading rule · " : ""}
                          {detailLabel(row.detail, corpus)}
                        </span>
                      ) : (
                        <span className="ev-muted">{pass ? "None" : "—"}</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Only the fixed criterion names are public. Relate the names in the outcome
// table back to their full definitions in this run's version of the question.
function missedFields(question: Question, names: string[]) {
  const missed = new Map<string, FieldMiss>();
  for (const [model, rows] of question.byModel.entries()) {
    const flags = rows.map((row, i) => {
      // A missing or malformed answer has no comparable field-level grade.
      if (!row || (row.state !== "pass" && row.state !== "miss") ||
        row.detail === "Invocation failed" || row.detail === "Chart assessment failed" || row.detail === "Incomplete or malformed response") return;
      const label = evidenceTools[i]![1];
      const fields = new Set<string>();
      for (const group of row.detail?.matchAll(/\(([a-zA-Z, ]+)\)/g) ?? []) {
        for (const field of group[1]!.split(", ")) fields.add(field);
      }
      for (const field of fields) {
        const info: FieldMiss = missed.get(field) ?? { labels: [], graphDifference: false };
        info.labels.push(names.length === 1 ? label : names[model] + " · " + label);
        missed.set(field, info);
      }
      return fields;
    });
    const [graph, skill] = flags.slice(3);
    if (graph && skill) for (const [field, info] of missed) {
      if (graph.has(field) !== skill.has(field)) info.graphDifference = true;
    }
  }
  return missed;
}

export function ScenarioTable({ models, inputs, params }: {
  models: ModelCases[]; inputs: EvalInput[]; params: URLSearchParams;
}) {
  const questions = groupDecisions(models, inputs, params);
  const linked = questions.find(q => q.id === params.get("case"))?.id;
  useEffect(() => {
    if (!linked || document.activeElement?.matches("input")) return;
    const frame = requestAnimationFrame(() => document.getElementById("eval-cases")?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [linked]);
  if (!models[0]) return null;
  const core = coreRun(models[0].run);
  const { topic, strict } = scenarioGrade(models[0].run, core ? new URLSearchParams() : params);
  const corpus = core && params.get("grade") !== "task" && hasCorpusGrade(models[0].run);
  const evidence = evidenceRun(models[0].run);
  const tools = evidence ? evidenceTools : modelTools;
  const grade = evidence ? evidenceGrade(params.get("grade"), models[0].run) : "";
  const names = models.map(m => modelTitle(m.run));
  const audited = models.some(m => m.rows.some(r => graphCount(r) !== undefined));
  const solo = models.length === 1;
  const chart = chartRun(models[0].run);
  const noun = core ? "tasks" : "scenarios";
  const context = evidence ? { set: evidenceSet(models[0].run), budget: unlimited(models[0].run) ? "unlimited" : undefined } : {};
  return <section className="ev-panel ev-scenarios" data-paired={!solo} data-evidence={evidence} id="eval-cases" tabIndex={-1}>
    <div className="ev-case-head">
      <h2 aria-live="polite">{topic || (core ? "Original tasks" : context.set === "holdout" ? "Holdout charts" : context.set === "complex" ? "Complex charts" : chart ? "Patient charts" : context.set === "pathways" ? "Care pathways" : judgmentRun(models[0].run) ? "Clinical judgment" : planRun(models[0].run) ? "Combined decisions" : transferRun(models[0].run) ? "New studies" : briefRun(models[0].run) ? "Decision briefs" : evidence ? "Evidence cases" : "Scenarios")} <span>{questions.length}</span></h2>
      {linked && judgmentRun(models[0].run) ?
        <button className="subtle" onClick={() => setParams({ ...context, case: undefined, outcome: undefined })}>Show all scenarios</button> :
      <div className="ev-toolbar">
        <SearchBox value={params.get("case") ?? ""} onChange={s => setParams({ ...context, case: s })} placeholder={"Search " + noun} />
        <select aria-label={"Filter " + noun} value={models.length < 2 && params.get("outcome") === "changed" ? "" : params.get("outcome") ?? ""}
          onChange={e => setParams({ ...context, outcome: e.target.value })}>
          <option value="">All {noun}</option>
          <optgroup label="Outcomes">
            <option value="issues">Any miss</option>
            {models.length === 2 && <option value="changed">Models differ</option>}
          </optgroup>
          {evidence && <optgroup label="Evidence challenge">
            {judgmentRun(models[0].run) && <option value="clinical-miss">{chart ? "Missed reasoning check" : "Missed clinical action"}</option>}
            {!judgmentRun(models[0].run) && repeatSize(models[0].run) && <option value="unsupported">Unsupported number</option>}
            {models.some(m => m.rows.some(r => allIdsInReads(r) !== undefined)) &&
              <option value="read-gap">Graph pass missing IDs in reads</option>}
            {skillFilters.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </optgroup>}
          {core && <optgroup label="Missed checks">
            {criteria.map(([key, label]) => <option key={key} value={key}>{key === "trapAvoided" ? "Contradiction flagged" : "Missed · " + label.toLowerCase()}</option>)}
          </optgroup>}
          {solo && <optgroup label="Compare tool sets">
            <option value="tools">Tool sets differ</option>
            <option value="gained">Graph passed, no tools missed</option>
            <option value="lost">Graph missed, no tools passed</option>
            <option value="rag">Graph differs from simple RAG</option>
            <option value="entities">Graph differs from entities</option>
            {(context.set === "complex" || context.set === "holdout") && <option value="link-difference">Graph and entities differ on a link</option>}
          </optgroup>}
          <optgroup label="Tool use">
            <option value="used">Any tool calls</option>
            {audited && <option value="graph">Used graph-only tools</option>}
            <option value="unused">No tool calls</option>
          </optgroup>
        </select>
      </div>}
    </div>
    {questions.some(q => q.id === "brief-surveillance" && q.input?.rubric?.some(([field]) =>
      field === "postoperative — Postoperative combination registry in the 11 December 2026 search (NCT)")) &&
      <p className="ev-correction" role="note"><strong>Ambiguous trial request in the molecular trigger case.</strong>{" "}
        The original question fits both <a href={sourceLink("NCT05633654")} target="_blank" rel="noreferrer">ASCENT-05</a> and{" "}
        <a href={sourceLink("NCT04434040")} target="_blank" rel="noreferrer">ASPRIA</a>. The archived score accepts only ASCENT-05.
        New runs specify the randomized trial.</p>}
    {questions.some(q => q.id === "plan-capacity" && q.input?.rubric?.some(([field]) =>
      field?.startsWith("lower — Lowest expected total net points with that split"))) &&
      <p className="ev-correction" role="note"><strong>Ambiguous split in the original slot allocation question.</strong>{" "}
        “That split” could refer to the equal allocation. The archived grade uses the allocation with the best
        guaranteed result. Revised questions name that allocation explicitly.</p>}
    <div className="ev-scenario-line ev-columns">
      <span>{solo ? names[0] + " by tool set" : "Tool sets passed"}</span>
      {solo ? <ToolCells evidence={evidence} /> : names.map(n => <span key={n}>{n}</span>)}
    </div>
    {questions.map(q => {
      const url = buildUrl("evals", "", {
        suite: modelSuite, set: core ? "core" : evidence ? evidenceSet(models[0]!.run) : "decisions",
        budget: unlimited(models[0]!.run) ? "unlimited" : undefined, topic: core ? undefined : params.get("topic") ?? undefined,
        case: q.id, grade: evidence ? grade || undefined : core && params.get("grade") === "task" ? "task" : strict ? "strict" : undefined,
        run: models[0]?.run.key, compare: models[1]?.run.key,
      });
      const prompt = q.input && clinicalPrompt(q.input);
      const graphLinks = graphLinksForCase(q.id, q.topic || q.input?.group);
      return <div className="ev-task-row" key={q.id}>
        <a className="ev-task-link" href={url} aria-label={"Link to " + q.title} title="Open task link">
          <Link2 size={17} aria-hidden />
        </a>
        <details className="ev-scenario" open={linked === q.id || undefined}>
          <summary className="ev-scenario-line">
            <span>{!topic && q.topic && <span className="ev-scenario-topic">{q.topic}</span>}<strong>{q.title}</strong></span>
            {solo ? <ToolCells evidence={evidence} rows={q.byModel[0]} /> :
              q.byModel.map((rows, col) => <strong key={names[col]}>{count(rows)}</strong>)}
            <ChevronDown size={16} />
          </summary>
          <div className="ev-inset ev-scenario-content">
            {core ? <p className="ev-core-topic">Checks cover figures, caveats, contradictions and allowed citations.</p> :
              !q.input ? <p>This run has no published question for its input version.</p> :
              chart ? <ChartTask input={q.input} url={url} run={models[0]!.run} grade={grade}
                misses={missedFields(q, names)} sourceLink={sourceLink} /> :
              prompt ? <ClinicalTask key={models[0]!.run.key} input={q.input} prompt={prompt} url={url}
                grade={grade} run={models[0]!.run} misses={missedFields(q, names)} sourceLink={sourceLink} /> :
              <ScenarioPrompt key={models.map(m => m.run.key).join("/")} input={q.input} misses={missedFields(q, names)} />}
            {graphLinks && (
              <div className="ev-case-graph-bar" aria-label="Explorer decisions and claims for this case">
                <span className="ev-case-graph-label">Explorer graph:</span>
                <a className="ev-graph-decision" href={graphLinks.decisionHref}>
                  <GitFork size={13} aria-hidden="true" />
                  {graphLinks.decisionLabel}
                  <ArrowUpRight size={12} aria-hidden="true" />
                </a>
                <a className="ev-graph-slice-claims" href={graphLinks.claimsHref}>
                  <Quote size={12} aria-hidden="true" />
                  {graphLinks.sliceLabel} claims
                </a>
                {graphLinks.claims.map(claim => (
                  <a key={claim.id} href={claim.href} className="ev-graph-claim-chip">
                    <code>{claim.id}</code>
                    <ArrowUpRight size={11} aria-hidden="true" />
                  </a>
                ))}
              </div>
            )}
            {solo ? (
              <ArmOutcomesGrid
                q={q}
                run={models[0]!.run}
                tools={tools}
                evidence={evidence}
                chart={chart}
                strict={strict}
                corpus={corpus}
              />
            ) : (
            <table aria-label={"Outcomes for " + q.title}>
              <thead><tr><th scope="col">Tool set</th>{names.map(n => <th scope="col" key={n}>{n}</th>)}</tr></thead>
              <tbody>{tools.map(([arm, name], ix) =>
                <tr key={arm}><th scope="row">{name}</th>{q.byModel.map((rows, col) => {
                  const row = rows[ix], pass = row?.state === "pass";
                  const calls = row?.metrics.find(m => m.name === "Tool calls")?.value;
                  const errors = row?.metrics.find(m => m.name === "Tool errors")?.value;
                  const graphCalls = graphCount(row);
                  const reads = measured(row, "Graph reads");
                  const blocked = measured(row, "Blocked calls") ?? 0;
                  return <td key={names[col]}>{row && row.state !== "gap" ? <>
                    <strong className={pass ? "ev-good" : "ev-miss"}>{pass ? "Pass" : "Miss"}</strong>
                    {calls !== undefined && <small>{calls} tool {calls === 1 ? "call" : "calls"}{graphCalls !== undefined && " · " + graphCalls + " graph-only"}{reads !== undefined && " · " + reads + " evidence " + (reads === 1 ? "read" : "reads")}</small>}
                    {blocked > 0 && <small>{blocked} blocked by lookup limit</small>}
                    {errors !== undefined && errors > blocked && <small>{errors - blocked} tool {errors - blocked === 1 ? "error" : "errors"}</small>}
                    {evidence && <small>{(judgmentRun(models[0]?.run) ? ["Clinical actions", "Evidence links", "Evidence limit", "Source roles", "IDs in reads"] : ["Numbers", "Decisions and limits", "Source roles", "IDs in reads", "Correctly unknown"]).flatMap(label => {
                      const metric = row.metrics.find(m => m.name === label);
                      return metric ? [metric.value + "/" + metric.total + " " + (chart && label === "Clinical actions" ? "reasoning checks" : chart && label === "Source roles" ? "reference IDs" : label.toLowerCase())] : [];
                    }).join(" · ")}</small>}
                    {(measured(row, "Unsupported numbers") ?? 0) > 0 &&
                      <small className="ev-unsupported">Unsupported numbers · {measured(row, "Unsupported numbers")}</small>}
                    {row.detail && <small>{pass && !strict && !evidence ? "Content checks passed. " :
                      pass && evidence ? "Outside this grading rule · " : ""}{detailLabel(row.detail, corpus)}</small>}
                  </> : "—"}</td>;
                })}</tr>)}</tbody>
            </table>
            )}
            {linked === q.id && !judgmentRun(models[0]?.run) && <button className="subtle ev-scenario-link"
              onClick={() => setParams({ ...context, case: undefined, outcome: undefined })}>Show all {noun} in this view</button>}
          </div>
        </details>
      </div>;
    })}
    {!questions.length && <div className="ev-pages">No matching {noun}
      <button className="subtle" onClick={() => setParams({ ...context, case: undefined, outcome: undefined })}>Clear filters</button></div>}
  </section>;
}
