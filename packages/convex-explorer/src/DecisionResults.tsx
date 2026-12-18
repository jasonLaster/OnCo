import { useEffect } from "react";
import { ChevronDown, Link2 } from "lucide-react";
import { buildUrl, setParams } from "./router";
import { SearchBox } from "./ui";
import {
  caseKey, decisionRun, decisionTopics, modelName, modelSuite, modelTools, scenarioGrade, scenarioRows, uniqueCases,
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

export function groupDecisions(models: ModelCases[], inputs: EvalInput[], params: URLSearchParams) {
  if (!models[0]) return [];
  const { topic, strict } = scenarioGrade(models[0].run, params);
  const grouped = models.map(({ rows }) => scenarioRows(rows, topic, strict));
  const indexed = grouped.map(rows => uniqueCases(rows));
  const questions = new Map<string, Question>();
  const inputOrder = new Map(inputs.map((item, i) => [item.id, i]));
  for (const row of grouped.flat()) {
    if (questions.has(row.id)) continue;
    const group = row.group?.split(" · ")[0] ?? "";
    const input = inputs.find(q => q.group === group && q.id === row.id);
    const byModel = indexed.map(map => modelTools.map(([arm]) => map.get(caseKey({ ...row, group: group + " · " + arm }))));
    questions.set(row.id, { id: row.id, title: input?.topic ?? row.title ?? row.id, topic: group, input, byModel });
  }
  const search = params.get("case")?.trim().toLowerCase() ?? "";
  const outcome = params.get("outcome");
  return Array.from(questions.values()).filter(q => {
    if (search && ![q.id, q.title, q.topic, q.input?.title, ...(q.input?.records ?? []), ...(q.input?.rubric ?? []).flat(), ...q.byModel.flat().map(r => r?.detail)]
      .some(s => s?.toLowerCase().includes(search))) return false;
    if (outcome === "issues") return q.byModel.flat().some(r => r?.state === "miss");
    if (outcome === "used" || outcome === "unused") {
      const calls = q.byModel.flat().filter(Boolean).map(row => row?.metrics.find(m => m.name === "Tool calls")?.value);
      return outcome === "used" ? calls.some(n => n !== undefined && n > 0) :
        calls.length > 0 && calls.every(n => n === 0);
    }
    const [selected, other] = q.byModel;
    if (outcome === "changed" && selected && other) return selected.some((r, i) =>
      r && other[i] && r.state !== other[i]?.state);
    return true;
  }).sort((a, b) => (inputOrder.get(a.id) ?? Infinity) - (inputOrder.get(b.id) ?? Infinity));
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
  const { topic, strict } = scenarioGrade(models[0].run, params);
  const names = models.map(m => modelName(m.run));
  return <section className="ev-panel ev-scenarios" data-paired={models.length === 2} id="eval-cases" tabIndex={-1}>
    <div className="ev-case-head">
      <h2 aria-live="polite">{topic || "Scenarios"} <span>{questions.length}</span></h2>
      <div className="ev-toolbar">
        <SearchBox value={params.get("case") ?? ""} onChange={s => setParams({ case: s })} placeholder="Search scenarios" />
        <select aria-label="Filter scenarios" value={models.length < 2 && params.get("outcome") === "changed" ? "" : params.get("outcome") ?? ""}
          onChange={e => setParams({ outcome: e.target.value })}>
          <option value="">All scenarios</option>
          <optgroup label="Outcomes">
            <option value="issues">Any miss</option>
            {models.length === 2 && <option value="changed">Models differ</option>}
          </optgroup>
          <optgroup label="Tool use">
            <option value="used">Any tool calls</option>
            <option value="unused">No tool calls</option>
          </optgroup>
        </select>
      </div>
    </div>
    <div className="ev-scenario-line ev-columns"><span>Tool sets passed</span>{names.map(n => <span key={n}>{n}</span>)}</div>
    {questions.map(q => (
      <details className="ev-scenario" key={q.id} open={linked === q.id || undefined}>
        <summary className="ev-scenario-line">
          <span>{!topic && <span className="ev-scenario-topic">{q.topic}</span>}<strong>{q.title}</strong></span>
          {q.byModel.map((rows, col) => <strong key={names[col]}>{count(rows)}</strong>)}
          <ChevronDown size={16} />
        </summary>
        <div className="ev-inset ev-scenario-content">
          {q.input ? <ScenarioPrompt input={q.input} misses={missedFields(q)} /> : <p>This run has no published question for its input version.</p>}
          <table aria-label={"Outcomes for " + q.title}>
            <thead><tr><th scope="col">Tool set</th>{names.map(n => <th scope="col" key={n}>{n}</th>)}</tr></thead>
            <tbody>{modelTools.map(([arm, name], ix) =>
              <tr key={arm}><th scope="row">{name}</th>{q.byModel.map((rows, col) => {
                const row = rows[ix], pass = row?.state === "pass";
                const calls = row?.metrics.find(m => m.name === "Tool calls")?.value;
                const errors = row?.metrics.find(m => m.name === "Tool errors")?.value;
                return <td key={names[col]}>{row ? <>
                  <strong className={pass ? "ev-good" : "ev-miss"}>{pass ? "Pass" : "Miss"}</strong>
                  {calls !== undefined && <small>{calls} tool {calls === 1 ? "call" : "calls"}</small>}
                  {!!errors && <small>{errors} tool {errors === 1 ? "error" : "errors"}</small>}
                  {row.detail && <small>{pass && !strict ? "Content correct. " : ""}{row.detail}</small>}
                </> : "—"}</td>;
              })}</tr>)}</tbody>
          </table>
          {linked === q.id ?
            <button className="subtle ev-scenario-link" onClick={() => setParams({ case: undefined, outcome: undefined })}>Show all scenarios in this view</button> :
            <a className="ev-scenario-link" href={buildUrl("evals", "", {
              suite: modelSuite, set: "decisions", topic: params.get("topic") ?? undefined,
              case: q.id, grade: strict ? "strict" : undefined, run: models[0]?.run.key, compare: models[1]?.run.key,
            })}><Link2 size={15} />Link to this scenario</a>}
        </div>
      </details>
    ))}
    {!questions.length && <div className="ev-pages">No matching scenarios
      <button className="subtle" onClick={() => setParams({ case: undefined, outcome: undefined })}>Clear filters</button></div>}
  </section>;
}
