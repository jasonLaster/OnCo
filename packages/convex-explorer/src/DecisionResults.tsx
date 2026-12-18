import { useEffect } from "react";
import { Check, ChevronDown, Link2, X } from "lucide-react";
import { buildUrl, setParams } from "./router";
import { SearchBox } from "./ui";
import {
  caseKey, coreRun, decisionRun, decisionTopics, hasCorpusGrade, modelTitle, modelSuite, modelTools, scenarioGrade, scenarioRows, uniqueCases,
  type EvalCase, type EvalInput, type Run,
} from "./evalData";

export function ModelSets({ run, params }: { run: Run; params: URLSearchParams }) {
  const current = decisionRun(run);
  const { topic, strict } = scenarioGrade(run, params);
  const pages = [
    ["", "All decisions", "All"], ["nipple", decisionTopics.nipple, "Nipple margin"],
    ["adjuvant", decisionTopics.adjuvant, "Adjuvant"], ["core", "Original benchmark", "Original"],
  ] as const;
  return (
    <div role="navigation" className="ev-model-sets" aria-label="Model comparison questions">
      {pages.map(([key, name, short]) => {
        const core = key === "core";
        const active = core ? !current : current && (key ? topic === name : !topic);
        const selected = !core && current;
        return <a key={name} aria-label={name} aria-current={active ? "page" : undefined} href={buildUrl("evals", "", {
          suite: modelSuite, set: core ? "core" : "decisions", topic: core ? undefined : key,
          grade: selected && strict ? "strict" : undefined,
          run: selected ? params.get("run") ?? undefined : undefined,
          compare: selected ? params.get("compare") ?? undefined : undefined,
        })}><span>{short}<span className="ev-set-long">{name.slice(short.length)}</span></span></a>;
      })}
    </div>
  );
}

function sourceLink(id: string) {
  if (/^PMID \d+$/.test(id)) return "https://pubmed.ncbi.nlm.nih.gov/" + id.slice(5) + "/";
  if (/^NCT\d{8}$/.test(id)) return "https://clinicaltrials.gov/study/" + id;
}

export function ScenarioPrompt({ input, misses }: { input: EvalInput; misses?: Set<string> }) {
  return <div className="ev-prompt">
    <p><strong>Synthetic exercise. </strong>{input.title}</p>
    {!!input.records?.length && <div className="ev-sources">Study context
      {input.records.map(id => <a key={id} href={sourceLink(id)} target="_blank" rel="noreferrer">{id}</a>)}
    </div>}
    <details className="ev-fields">
      <summary>Requested calculations and choices</summary>
      <ul>{input.rubric?.map(([field]) => <li key={field}>
        {field && misses?.has(field.split(" — ")[0]!) && <strong className="ev-miss">Missed · </strong>}{field}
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

const graphCount = (row?: EvalCase | null) => row?.metrics.find(m => m.name === "Graph-only calls")?.value;

export function groupDecisions(models: ModelCases[], inputs: EvalInput[], params: URLSearchParams) {
  if (!models[0]) return [];
  const core = coreRun(models[0].run);
  const { topic, strict } = scenarioGrade(models[0].run, core ? new URLSearchParams() : params);
  const task = params.get("grade") === "task";
  const corpus = core && !task && hasCorpusGrade(models[0].run);
  const grouped = models.map(({ rows }) => core ? taskRows(rows, task) : scenarioRows(rows, topic, strict));
  const indexed = grouped.map(rows => uniqueCases(rows));
  const questions = new Map<string, Question>();
  const inputOrder = new Map(inputs.map((item, i) => [item.id, i]));
  for (const row of grouped.flat()) {
    if (questions.has(row.id)) continue;
    const group = row.group?.split(" · ")[0] ?? "";
    const input = inputs.find(q => q.id === row.id && (core || q.group === group));
    const byModel = indexed.map(map => modelTools.map(([arm]) =>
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
    if (outcome === "graph") return q.byModel.some(rows => (graphCount(rows[3]) ?? 0) > 0);
    if (outcome === "issues") return q.byModel.flat().some(r => r?.state === "miss");
    if (outcome === "used" || outcome === "unused") {
      const calls = q.byModel.flat().filter(Boolean).map(row => row?.metrics.find(m => m.name === "Tool calls")?.value);
      return outcome === "used" ? calls.some(n => n !== undefined && n > 0) :
        calls.length > 0 && calls.every(n => n === 0);
    }
    const [selected, other] = q.byModel;
    if (selected && !other) {
      const [bare, rag, entities, graph] = selected;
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

function ToolCells({ rows }: { rows?: Question["byModel"][number] }) {
  return <span className="ev-tool-cells" role={rows ? "group" : undefined} aria-label={rows ? count(rows) + " tool sets passed" : undefined}>{modelTools.map(([arm, name], i) => {
    if (!rows) return <span key={arm} title={name}>{["None", "RAG", "Entities", "Graph"][i]}</span>;
    const item = rows[i];
    const label = item ? item.state === "pass" ? "Pass" : "Miss" : "No result";
    return <span key={arm} className={item ? "is-" + item.state : undefined} role="img" title={name + " · " + label}
      aria-label={name + " · " + label}>{!item ? "—" : item.state === "pass" ? <Check size={15} /> : <X size={15} />}</span>;
  })}</span>;
}

// Only the fixed criterion names are public. Relate the names in the outcome
// table back to their full definitions in this run's version of the question.
function missedFields(question: Question) {
  const missed = new Set<string>();
  for (const row of question.byModel.flat()) {
    for (const group of row?.detail?.matchAll(/\(([a-zA-Z, ]+)\)/g) ?? []) {
      for (const field of group[1]!.split(", ")) missed.add(field);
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
  const names = models.map(m => modelTitle(m.run));
  const audited = models.some(m => m.rows.some(r => graphCount(r) !== undefined));
  const solo = models.length === 1;
  const noun = core ? "tasks" : "scenarios";
  return <section className="ev-panel ev-scenarios" data-paired={!solo} id="eval-cases" tabIndex={-1}>
    <div className="ev-case-head">
      <h2 aria-live="polite">{topic || (core ? "Original tasks" : "Scenarios")} <span>{questions.length}</span></h2>
      <div className="ev-toolbar">
        <SearchBox value={params.get("case") ?? ""} onChange={s => setParams({ case: s })} placeholder={"Search " + noun} />
        <select aria-label={"Filter " + noun} value={models.length < 2 && params.get("outcome") === "changed" ? "" : params.get("outcome") ?? ""}
          onChange={e => setParams({ outcome: e.target.value })}>
          <option value="">All {noun}</option>
          <optgroup label="Outcomes">
            <option value="issues">Any miss</option>
            {models.length === 2 && <option value="changed">Models differ</option>}
          </optgroup>
          {core && <optgroup label="Missed checks">
            {criteria.map(([key, label]) => <option key={key} value={key}>{key === "trapAvoided" ? "Contradiction flagged" : "Missed · " + label.toLowerCase()}</option>)}
          </optgroup>}
          {solo && <optgroup label="Compare tool sets">
            <option value="tools">Tool sets differ</option>
            <option value="gained">Graph passed, no tools missed</option>
            <option value="lost">Graph missed, no tools passed</option>
            <option value="rag">Graph differs from simple RAG</option>
            <option value="entities">Graph differs from entities</option>
          </optgroup>}
          <optgroup label="Tool use">
            <option value="used">Any tool calls</option>
            {audited && <option value="graph">Used graph-only tools</option>}
            <option value="unused">No tool calls</option>
          </optgroup>
        </select>
      </div>
    </div>
    <div className="ev-scenario-line ev-columns">
      <span>{solo ? names[0] + " by tool set" : "Tool sets passed"}</span>
      {solo ? <ToolCells /> : names.map(n => <span key={n}>{n}</span>)}
    </div>
    {questions.map(q => (
      <details className="ev-scenario" key={q.id} open={linked === q.id || undefined}>
        <summary className="ev-scenario-line">
          <span>{!topic && q.topic && <span className="ev-scenario-topic">{q.topic}</span>}<strong>{q.title}</strong></span>
          {solo ? <ToolCells rows={q.byModel[0]} /> :
            q.byModel.map((rows, col) => <strong key={names[col]}>{count(rows)}</strong>)}
          <ChevronDown size={16} />
        </summary>
        <div className="ev-inset ev-scenario-content">
          {core ? <p className="ev-core-topic">Checks cover figures, caveats, contradictions and allowed citations.</p> : q.input ? <ScenarioPrompt input={q.input} misses={missedFields(q)} /> : <p>This run has no published question for its input version.</p>}
          <table aria-label={"Outcomes for " + q.title}>
            <thead><tr><th scope="col">Tool set</th>{names.map(n => <th scope="col" key={n}>{n}</th>)}</tr></thead>
            <tbody>{modelTools.map(([arm, name], ix) =>
              <tr key={arm}><th scope="row">{name}</th>{q.byModel.map((rows, col) => {
                const row = rows[ix], pass = row?.state === "pass";
                const calls = row?.metrics.find(m => m.name === "Tool calls")?.value;
                const errors = row?.metrics.find(m => m.name === "Tool errors")?.value;
                const graphCalls = graphCount(row);
                return <td key={names[col]}>{row ? <>
                  <strong className={pass ? "ev-good" : "ev-miss"}>{pass ? "Pass" : "Miss"}</strong>
                  {calls !== undefined && <small>{calls} tool {calls === 1 ? "call" : "calls"}{graphCalls !== undefined && " · " + graphCalls + " graph-only"}</small>}
                  {!!errors && <small>{errors} tool {errors === 1 ? "error" : "errors"}</small>}
                  {row.detail && <small>{pass && !strict ? "Content checks passed. " : ""}{detailLabel(row.detail, corpus)}</small>}
                </> : "—"}</td>;
              })}</tr>)}</tbody>
          </table>
          {linked === q.id ?
            <button className="subtle ev-scenario-link" onClick={() => setParams({ case: undefined, outcome: undefined })}>Show all {noun} in this view</button> :
            <a className="ev-scenario-link" href={buildUrl("evals", "", {
              suite: modelSuite, set: core ? "core" : "decisions", topic: core ? undefined : params.get("topic") ?? undefined,
              case: q.id, grade: core && params.get("grade") === "task" ? "task" : strict ? "strict" : undefined,
              run: models[0]?.run.key, compare: models[1]?.run.key,
            })}><Link2 size={15} />Link to this {core ? "task" : "scenario"}</a>}
        </div>
      </details>
    ))}
    {!questions.length && <div className="ev-pages">No matching {noun}
      <button className="subtle" onClick={() => setParams({ case: undefined, outcome: undefined })}>Clear filters</button></div>}
  </section>;
}
