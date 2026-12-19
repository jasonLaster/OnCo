import { SkillReview, skillSources } from "./SkillReview";
import { BriefRepeats } from "./BriefRepeats";
import { linkDifference, comparableAnswer, allIdsInReads, groupDecisions, measured } from "./DecisionResults";
import { repeatSize, evidenceGrade, hasSensitivity, evidenceSet, evidenceTools, evidenceTopic, researchRun, unlimited, modelTitle, number, type EvalCase, type Run } from "./evalData";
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

const budgets = [2, 4, 6, 8];
const scored = (row: Row): row is EvalCase => row?.state === "pass" || row?.state === "miss";
const display = (f?: Fraction) => f ? f.correct + " / " + f.total : "—";

// A graph pair is useful even in a deliberately smaller repeat. A missing
// result, duplicate ID or failed invocation must never become a skill win.
export function evidenceBreakdown(run: Run, rows: EvalCase[], params: URLSearchParams) {
  if (!run.cases || rows.length !== run.cases) return;
  const grade = evidenceGrade(params.get("grade"), run);
  const topic = evidenceTopic(params.get("topic"), evidenceSet(run));
  const scope = new URLSearchParams({ topic: params.get("topic") ?? "", grade });
  const matrix = groupDecisions([{ run, rows }], [], scope).map(q => q.byModel[0]!);
  const scoped = topic ? rows.filter(r => r.group?.startsWith(topic + " · ")) : rows;
  if (!matrix.length || matrix.flat().filter(scored).length !== scoped.length) return;
  const table = evidenceTools.flatMap(([arm, label, hint], i) => {
    const results = matrix.map(q => q[i]).filter(scored);
    if (!results.length) return [];
    const passed = results.filter(r => r.state === "pass").length;
    const traced = results.every(r => allIdsInReads(r) !== undefined)
      ? results.filter(r => r.state === "pass" && allIdsInReads(r)).length : undefined;
    const calls = sum(results, "Tool calls");
    const within = calls === undefined ? undefined : budgets.map(k =>
      results.filter(r => r.state === "pass" && measured(r, "Tool calls")! <= k).length);
    return [{ arm, label, hint, score: { correct: passed, total: results.length },
      links: fields(results, "Evidence links"), actions: fields(results, "Clinical actions"), limit: fields(results, "Evidence limit"),
      fields: fields(results, "Answer fields"), roles: fields(results, "Source roles"),
      numbers: fields(results, "Numbers"), decisions: fields(results, "Decisions and limits"),
      unknowns: fields(results, "Correctly unknown"), unsupported: sum(results, "Unsupported numbers"),
      seen: fields(results, "IDs in reads"), traced, calls, within, empty: sum(results, "Empty lookups"), blocked: sum(results, "Blocked calls"),
      reads: sum(results, "Graph reads", true),
    }];
  });
  function compare(other: "full-graph" | "paper-rag" | "entities", candidate: "full-graph" | "guided-graph" = "guided-graph") {
    const peerIndex = evidenceTools.findIndex(([key]) => key === other);
    const candidateIndex = evidenceTools.findIndex(([key]) => key === candidate);
    const pairs = matrix.flatMap(q => {
      const a = q[peerIndex], b = q[candidateIndex];
      if (!scored(a) || !scored(b) || !comparableAnswer(a) || !comparableAnswer(b)) return [];
      return [Number(b.state === "pass") - Number(a.state === "pass")];
    });
    if (!pairs.length) return;
    return { gained: pairs.filter(n => n > 0).length, lost: pairs.filter(n => n < 0).length, total: pairs.length };
  }
  const linkDeltas = matrix.flatMap(q => linkDifference(q[2], q[3]) ?? []);
  const links = linkDeltas.length ? {
    gained: linkDeltas.filter(x => x > 0).length, lost: linkDeltas.filter(x => x < 0).length, total: linkDeltas.length,
  } : undefined;
  return { table, links, entities: compare("entities", "full-graph"), paired: compare("full-graph"), rag: compare("paper-rag") };
}

const criteria = {
  links: "Passing requires both evidence links.",
  actions: "A case passes when all four clinical actions are correct. Citations and evidence limits are scored separately.",
  all: "Passes require all four actions, the evidence limit and each study ID.",
  "": "Passes require the answer and every source in its correct role.",
  answer: "Passes require every number, decision and evidence limit, regardless of source IDs.",
  choices: "Only decisions, evidence limits and explicitly unknown quantities count. Numerical estimates and citations are scored separately.",
  sensitivity: "Only the decision after changing one assumption counts. A pass can include errors in the original scenario.",
  numbers: "Only requested calculations and numeric values count. Decisions and unidentified quantities are scored separately.",
  sources: "Passes require every source ID in its correct role, regardless of the calculations.",
  strict: "Passes require the answer, every source and a JSON response with no extra text.",
};

export function EvidenceScores({ run, rows, params, history }: { run: Run; rows: EvalCase[]; params: URLSearchParams; history?: Run[] }) {
  const grade = evidenceGrade(params.get("grade"), run);
  const scores = evidenceBreakdown(run, rows, params);
  const set = evidenceSet(run);
  const capped = researchRun(run) && !unlimited(run);
  const brief = !!repeatSize(run);
  const complex = set === "complex" || set === "holdout";
  const charts = complex || set === "charts";
  const clinical = charts || set === "judgment" || set === "pathways";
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
          {charts ? <>
            <option value="answer">Reasoning and limits</option>
            {complex && <option value="links">Evidence links only</option>}
            <option value="all">Include reference IDs</option>
            <option value="sources">Reference IDs only</option>
          </> : <>
          {clinical ? <>
            <option value="actions">Clinical actions</option>
            <option value="answer">Actions and limit</option>
            <option value="all">All checks</option>
          </> : <>
          <option value="">All checks</option>
          <option value="answer">Answer only</option>
          <option value="choices">Decisions and limits</option>
          {hasSensitivity(run) && <option value="sensitivity">Changed assumption</option>}
          <option value="numbers">Numbers only</option>
          </>}
          <option value="sources">Sources only</option>
          <option value="strict">Strict format</option></>}
        </select>
      </label>
      </div>
    </div>
    {!scores ? <p className="ev-caption" role="status">{rows.length < run.cases ? "Loading the matched results…" :
      "No unambiguous results for this selection."}</p> : <>
      <table aria-label="Evidence challenge results by tool set">
        <thead><tr><th scope="col">Tool set</th><th scope="col">Passed</th>
          <th scope="col">{charts ? "Checks" : clinical ? "Actions" : "Fields"}</th><th scope="col">{complex && grade !== "sources" ? "Links" : charts ? "IDs" : "Sources"}</th></tr></thead>
        <tbody>{scores.table.map(({ arm, label, hint, score, fields, actions, roles, links }) => {
          const rate = 100 * score.correct / score.total;
          return <tr key={arm}>
            <th scope="row">{label}<small>{hint}</small></th>
            <td><div><strong>{display(score)}</strong><span>{number(Math.round(rate * 10) / 10)}%</span></div>
              <div className="ev-score-track" aria-hidden="true"><i style={{ width: rate + "%" }} /></div>
            </td>
            <td>{display(clinical && !charts ? actions : fields)}</td><td>{display(complex && grade !== "sources" ? links : roles)}</td>
          </tr>;
        })}</tbody>
      </table>
      {complex && scores.entities && <div className="ev-paired" aria-live="polite">
        <div><strong>Graph vs. entities</strong>
          <span>{scores.entities.gained} graph only · {scores.entities.lost} entities only · {scores.entities.total - scores.entities.gained - scores.entities.lost} tied</span>
        </div>
        {!!(scores.entities.gained + scores.entities.lost) && <button className="subtle" onClick={() => review("entities")}>Review differences</button>}
      </div>}
      {complex && scores.links && <div className="ev-paired">
        <div><strong>Individual links</strong>
          <span>{scores.links.gained} graph only · {scores.links.lost} entities only · {scores.links.total - scores.links.gained - scores.links.lost} tied</span>
        </div>
        {!!(scores.links.gained + scores.links.lost) && <button className="subtle" onClick={() => review("link-difference")}>Review links</button>}
      </div>}
      {paired && <div className="ev-paired" aria-live="polite">
        <div><strong>Adding the skill{brief && " on this run"}</strong>
          <span>{paired.gained} gained · {paired.lost} lost · {paired.total - paired.gained - paired.lost} unchanged</span>
        </div>
        {(paired.gained + paired.lost) > 0 && <button className="subtle" onClick={() => review("skill")}>Review changes</button>}
      </div>}
      {brief && history && <BriefRepeats run={run} rows={rows} history={history} params={params} />}
      {charts ? <p className="ev-caption">
        {grade === "links" ? criteria.links : grade === "sources" ? "Passing requires all listed study IDs." : grade === "all" ? "Passing requires all five checks and every listed study ID." : "Passing requires all four reasoning checks and one evidence limit."}{" "}
        {complex && "Two of the five checks test whether the answer connects studies and explains what the connection changes. "}
        A separate {modelTitle(run).startsWith("Neon") ? "Gemini Neon High" : "Opus"} session grades each written answer without the tool history. IDs measure citation coverage only.
        These exploratory scores need human review.</p> :
      clinical ? <p className="ev-caption">{grade === "answer" ? "Passes require all four actions and the evidence limit." : criteria[grade]}{" "}
        {set === "pathways" ? "Each action must include every viable option and exclude every unsupported one. Assess protocol fit regardless of recruitment status." :
          "Actions count individual decisions across independent versions of each synthetic case."} Sources count matched study IDs.{" "}
        {repeatSize(run) === 10 && "This pilot used an ambiguous anterior margin option. The revised set separates margin width from the decision to reoperate. "}
        Paper retrieval includes study methods. Registry records require entity or graph access.</p> :
      <p className="ev-caption">{criteria[grade]} Fields count individual numbers{brief ? ", choices and unknowns" : " and choices"}. Sources count correctly matched study IDs.</p>}
      {set === "plans" && <p className="ev-caption">Six synthetic decisions combine timing, risk and access using earlier studies.
        {" "}{hasSensitivity(run) ? "Each case also asks what to do when one assumption changes." :
          "This earlier version excludes the changed-assumption questions."}</p>}
      {set === "transfer" && <p className="ev-caption">These eight questions draw on 18 publications absent from the earlier answer keys.
        Only the two graph conditions have access to recorded source conflicts.</p>}
      {run.key === skillSources[0].receipt && !grade && !params.has("topic") && !params.has("case") && !params.has("outcome") &&
        <SkillReview run={run} rows={rows} open={params.get("review") === "skill"} />}
      {graph?.traced !== undefined && skill?.traced !== undefined && <details className="ev-criteria ev-trace">
        <summary>Passed with all source IDs in reads
          <span>Graph {graph.traced}/{graph.score.total} · With skill {skill.traced}/{skill.score.total}</span>
        </summary>
        <p className="ev-caption">These answers passed the selected checks and every expected study ID appeared
          in a successful lookup beyond search. A link to another study counts as a mention. This cannot establish
          that the model checked the study or used it correctly. Grades stay the same.</p>
        {(graph.traced < graph.score.correct || skill.traced < skill.score.correct) &&
          <button className="subtle" onClick={() => review("read-gap")}>Show passes missing IDs in reads</button>}
      </details>}
      {brief && !clinical && <details className="ev-criteria">
        <summary>Unsupported numbers and source checks</summary>
        <table aria-label="Uncertainty and study IDs">
          <thead><tr><th scope="col">Tool set</th><th scope="col">Left unknown</th>
            <th scope="col">Gave a number</th><th scope="col">IDs in reads</th><th scope="col">IDs correct</th></tr></thead>
          <tbody>{scores.table.map(row => <tr key={row.arm}><th scope="row">{row.label}</th>
            <td>{display(row.unknowns)}</td><td>{row.unsupported ?? "—"}</td>
            <td>{display(row.seen)}</td><td>{display(row.roles)}</td></tr>)}</tbody>
        </table>
        <p className="ev-caption">Some quantities cannot be determined. “Left unknown” counts explicit nulls
          for those quantities. “Gave a number” counts unsupported estimates. Omitting a field also fails the check.</p>
        <p className="ev-caption">IDs in reads counts expected papers or trials opened or mentioned in a successful
          tool response beyond search. This includes links to related reports. IDs correct counts the matches in
          the answer. Neither proves the model used the right result.</p>
      </details>}
      <details className="ev-criteria">
        <summary>Scoring and graph use</summary>
        <table aria-label="Correct fields and tool calls">
          <thead><tr><th scope="col">Tool set</th><th scope="col">{charts ? "Reasoning" : clinical ? "Actions" : "Numbers"}</th><th scope="col">{clinical ? "Limits" : "Choices"}</th>
            <th scope="col">Calls</th><th scope="col">{capped ? "Blocked" : "Empty"}</th></tr></thead>
          <tbody>{scores.table.map(row => <tr key={row.arm}><th scope="row">{row.label}</th>
            <td>{display(clinical ? row.actions : row.numbers)}</td><td>{display(clinical ? row.limit : row.decisions)}</td>
            <td>{row.calls ?? "—"}</td><td>{(capped ? row.blocked : row.empty) ?? "—"}</td></tr>)}</tbody>
        </table>
        {capped && <p className="ev-caption">Calls include attempts blocked after eight lookups per answer.
          Every request counts, including empty or invalid lookups.</p>}
        {graph?.reads !== undefined && skill?.reads !== undefined && <p className="ev-caption">
          {modelTitle(run)} read graph evidence in <strong>{graph.reads} of {graph.score.total}</strong> answers without guidance and{" "}
          <strong>{skill.reads} of {skill.score.total}</strong> with the skill. Both conditions have the same tools.
          A read requires a successful lookup beyond search results or input instructions.
        </p>}
        {scores.rag && <p className="ev-caption">Compared with simple RAG on {scores.rag.total} paired cases,
          graph + skill gained {scores.rag.gained} passes and lost {scores.rag.lost}.
          Simple RAG searches papers. The entity and graph tools can also look up trial records.
          Only the two graph conditions isolate the effect of the skill.</p>}
        {scores.table.some(row => row.within) && <>
          <table aria-label="Passing answers by total calls">
            <thead><tr><th scope="col">Passes within</th>{budgets.map(k => <th scope="col" key={k}>{k} calls</th>)}</tr></thead>
            <tbody>{scores.table.map(row => <tr key={row.arm}><th scope="row">{row.label}</th>
              {budgets.map((k, i) => <td key={k}>{row.within?.[i] ?? "—"}</td>)}</tr>)}</tbody>
          </table>
          <p className="ev-caption">Each column counts passing answers completed in that many calls or fewer.
            These are observed totals. A different lookup limit could change how the model searches.</p>
        </>}
        <p className="ev-caption">{charts ? "The grader points to lines in the answer for each check it credits." : "Choices cover decisions and evidence limits. The grader checks structured fields."}
          Tool use earns no points. These synthetic exercises cannot estimate an individual’s prognosis.</p>
      </details>
    </>}
  </div>;
}
