import { groupDecisions, measured } from "./DecisionResults";
import { evidenceGrade, evidenceSet, evidenceTools, evidenceTopic, researchRun, unlimited, modelTitle, number, type EvalCase, type Run } from "./evalData";
import { setParams } from "./router";

type Row = EvalCase | null | undefined;
type Fraction = { correct: number; total: number };

function fields(rows: EvalCase[], label: string): Fraction | undefined {
  let correct = 0, total = 0;
  for (const row of rows) {
    const m = row.metrics.find(m => m.name === label);
    if (m?.unit !== "fraction" || !m.total || m.total < 1 || m.value < 0 || m.value > m.total ||
      !Number.isInteger(m.total) || !Number.isInteger(m.value)) return;
    correct += m.value;
    total += m.total;
  }
  return { correct, total };
}
function sum(rows: EvalCase[], name: string, binary = false) {
  let n = 0;
  for (const row of rows) {
    const value = measured(row, name);
    if (value === undefined || !Number.isInteger(value) || value < 0) return;
    if (name === "Graph reads" && (value > (measured(row, "Graph-only calls") ?? -1) ||
        measured(row, "Graph-only calls")! > (measured(row, "Tool calls") ?? -1))) return;
    n += binary ? Number(value > 0) : value;
  }
  return n;
}

const scored = (row: Row): row is EvalCase => row?.state === "pass" || row?.state === "miss";
const display = (f?: Fraction) => f ? f.correct + " / " + f.total : "—";

// A graph pair is useful even in a deliberately smaller repeat. A missing
// result, duplicate ID or failed invocation must never become a skill win.
export function evidenceBreakdown(run: Run, rows: EvalCase[], params: URLSearchParams) {
  if (!run.cases || rows.length !== run.cases) return;
  const grade = evidenceGrade(params.get("grade"));
  const topic = evidenceTopic(params.get("topic"), researchRun(run));
  const scope = new URLSearchParams({ topic: params.get("topic") ?? "", grade });
  const matrix = groupDecisions([{ run, rows }], [], scope).map(q => q.byModel[0]!);
  const scoped = topic ? rows.filter(r => r.group?.startsWith(topic + " · ")) : rows;
  if (!matrix.length || matrix.flat().filter(scored).length !== scoped.length) return;
  const table = evidenceTools.flatMap(([arm, label, hint], i) => {
    const results = matrix.map(q => q[i]).filter(scored);
    if (!results.length) return [];
    const passed = results.filter(r => r.state === "pass").length;
    return [{ arm, label, hint, score: { correct: passed, total: results.length },
      fields: fields(results, "Answer fields"), roles: fields(results, "Source roles"),
      numbers: fields(results, "Numbers"), decisions: fields(results, "Decisions and limits"),
      calls: sum(results, "Tool calls"), empty: sum(results, "Empty lookups"), blocked: sum(results, "Blocked calls"),
      reads: sum(results, "Graph reads", true),
    }];
  });
  function compare(other: "full-graph" | "paper-rag") {
    const graphIndex = evidenceTools.findIndex(([key]) => key === other);
    const skillIndex = evidenceTools.findIndex(([key]) => key === "guided-graph");
    const pairs = matrix.flatMap(q => {
      const a = q[graphIndex], b = q[skillIndex];
      if (!scored(a) || !scored(b) || a.detail === "Invocation failed" || b.detail === "Invocation failed") return [];
      return [Number(b.state === "pass") - Number(a.state === "pass")];
    });
    if (!pairs.length) return;
    return { gained: pairs.filter(n => n > 0).length, lost: pairs.filter(n => n < 0).length, total: pairs.length };
  }
  return { table, paired: compare("full-graph"), rag: compare("paper-rag") };
}

const criteria = {
  "": "Passes require the answer and every source in its correct role.",
  answer: "Passes require every number, decision and evidence limit, regardless of source IDs.",
  sources: "Passes require every source ID in its correct role, regardless of the calculations.",
  strict: "Passes require the answer, every source and a JSON response with no extra text.",
};

export function EvidenceScores({ run, rows, params }: { run: Run; rows: EvalCase[]; params: URLSearchParams }) {
  const grade = evidenceGrade(params.get("grade"));
  const scores = evidenceBreakdown(run, rows, params);
  const set = evidenceSet(run);
  const capped = researchRun(run) && !unlimited(run);
  const paired = scores?.paired;
  const graph = scores?.table.find(row => row.arm === "full-graph");
  const skill = scores?.table.find(row => row.arm === "guided-graph");
  const review = (outcome: string) => {
    setParams({ set, outcome, case: undefined });
    requestAnimationFrame(() => {
      const list = document.getElementById("eval-cases");
      list?.focus({ preventScroll: true });
      list?.scrollIntoView({ block: "start" });
    });
  };
  return <div className="ev-agent ev-evidence" data-single="true">
    <div className="ev-chart-title">
      <h2>{modelTitle(run)} by tool set</h2>
      <div className="ev-research-controls">
      {researchRun(run) && <label><span>Lookups</span>
        <select aria-label="Lookup allowance" value={unlimited(run) ? "unlimited" : ""}
          onChange={e => setParams({ set, budget: e.target.value, run: undefined, compare: undefined })}>
          <option value="">8 per answer</option>
          <option value="unlimited">Unlimited</option>
        </select>
      </label>}
      <label><span>Grading</span>
        <select aria-label="Grading rule" value={grade}
          onChange={e => setParams({ grade: e.target.value, set })}>
          <option value="">All checks</option>
          <option value="answer">Answer only</option>
          <option value="sources">Sources only</option>
          <option value="strict">Strict format</option>
        </select>
      </label>
      </div>
    </div>
    {!scores ? <p className="ev-caption" role="status">{rows.length < run.cases ? "Loading the matched results…" :
      "No unambiguous results for this selection."}</p> : <>
      <table aria-label="Evidence challenge results by tool set">
        <thead><tr><th scope="col">Tool set</th><th scope="col">Passed</th>
          <th scope="col">Fields</th><th scope="col">Sources</th></tr></thead>
        <tbody>{scores.table.map(({ arm, label, hint, score, fields, roles }) => {
          const rate = 100 * score.correct / score.total;
          return <tr key={arm}>
            <th scope="row">{label}<small>{hint}</small></th>
            <td><div><strong>{display(score)}</strong><span>{number(Math.round(rate * 10) / 10)}%</span></div>
              <div className="ev-score-track" aria-hidden="true"><i style={{ width: rate + "%" }} /></div>
            </td>
            <td>{display(fields)}</td><td>{display(roles)}</td>
          </tr>;
        })}</tbody>
      </table>
      {paired && <div className="ev-paired" aria-live="polite">
        <div><strong>Adding the skill</strong>
          <span>{paired.gained} gained · {paired.lost} lost · {paired.total - paired.gained - paired.lost} unchanged</span>
        </div>
        {(paired.gained + paired.lost) > 0 && <button className="subtle" onClick={() => review("skill")}>Review changes</button>}
      </div>}
      <p className="ev-caption">{criteria[grade]} Fields count individual numbers and choices. Sources count correctly matched study IDs.</p>
      <details className="ev-criteria">
        <summary>Scoring and graph use</summary>
        <table aria-label="Correct fields and tool calls">
          <thead><tr><th scope="col">Tool set</th><th scope="col">Numbers</th><th scope="col">Choices</th>
            <th scope="col">Calls</th><th scope="col">{capped ? "Blocked" : "Empty"}</th></tr></thead>
          <tbody>{scores.table.map(row => <tr key={row.arm}><th scope="row">{row.label}</th>
            <td>{display(row.numbers)}</td><td>{display(row.decisions)}</td>
            <td>{row.calls ?? "—"}</td><td>{(capped ? row.blocked : row.empty) ?? "—"}</td></tr>)}</tbody>
        </table>
        {capped && <p className="ev-caption">Calls include attempts blocked after eight lookups per answer.
          Every request counts, including empty or invalid lookups.</p>}
        {graph?.reads !== undefined && skill?.reads !== undefined && <p className="ev-caption">
          Opus read graph evidence in <strong>{graph.reads} of {graph.score.total}</strong> answers without guidance and{" "}
          <strong>{skill.reads} of {skill.score.total}</strong> with the skill. Both conditions have the same tools.
          A read requires a successful lookup beyond search results or input instructions.
        </p>}
        {scores.rag && <p className="ev-caption">Compared with simple RAG on {scores.rag.total} paired cases,
          graph + skill gained {scores.rag.gained} passes and lost {scores.rag.lost}.</p>}
        <p className="ev-caption">Choices cover decisions and evidence limits. The grader checks structured fields.
          Tool use earns no points. These synthetic exercises cannot estimate an individual’s prognosis.</p>
      </details>
    </>}
  </div>;
}
