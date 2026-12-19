import { useQuery } from "convex/react";
import { allIdsInReads, groupDecisions } from "./DecisionResults";
import { evidenceSet, repeatSize, evals, evidenceGrade, evidenceOpus, evidenceTools, isOpus, modelSuite, sample, type EvalCase, type Run } from "./evalData";
import { buildUrl } from "./router";

type Attempt = { run: Run; rows: EvalCase[] };
const arms = evidenceTools.slice(3);

function interrupted(r: Run) {
  return r.status === "complete" && r.dirty === false && !r.exclusion && r.exit === 1 &&
    arms.some(([arm]) => r.metrics.some(m => m.name === arm + " errors" && m.value > 0));
}

// Use the first two complete graph pairs after this five-way anchor. An
// invocation that never returned an answer cannot measure repeatability.
// Keep those runs visible and never skip a returned answer based on score.
export function briefRepeats(run: Run, history: Run[]) {
  const count = repeatSize(run);
  if (!count || !evidenceOpus([run], evidenceSet(run)) || !history.some(r => r.key === run.key)) return [];
  const later = history.filter(r => evidenceSet(r) === evidenceSet(run) && repeatSize(r) === count && r.at > run.at && r.commit === run.commit &&
    r.inputs === run.inputs && r.variant === run.variant && r.source === "command")
    .sort((a, b) => a.at.localeCompare(b.at));
  const candidates: Run[] = [];
  for (const r of later) {
    if (!sample(r)) break;
    if (interrupted(r)) continue;
    if (r.cases === 2 * count && arms.every(([arm]) => r.metrics.some(m => m.name === arm && m.total === count))) candidates.push(r);
    if (candidates.length === 2) break;
  }
  if (candidates.length !== 2 || candidates[0]!.key === candidates[1]!.key ||
    candidates.some(r => r.dirty !== false || r.status !== "complete" || r.exclusion || r.exit !== 0 ||
      r.metrics.some(m => m.name.endsWith(" errors") && m.value > 0))) return [];
  return candidates;
}

export function repeatedOutcomes(attempts: Attempt[], params: URLSearchParams) {
  if (attempts.length !== 3) return;
  const grade = evidenceGrade(params.get("grade"), attempts[0]!.run);
  if (attempts.some(({ run }) => evidenceGrade(params.get("grade"), run) !== grade)) return;
  const scope = new URLSearchParams({ topic: params.get("topic") ?? "", grade });
  const questions = new Map<string, { id: string; title: string }>();
  // Older responses have no read IDs. Keep coverage unavailable when any
  // observation is missing, even if the grading itself is complete.
  const coverage = arms.map(() => [] as (boolean | undefined)[]);
  const gaps = attempts.map(() => false);
  const results = attempts.map(({ run, rows }, index) => {
    const pairs = new Map<string, boolean[]>();
    if (rows.length !== run.cases || rows.some(row => row.detail === "Invocation failed")) return pairs;
    for (const item of groupDecisions([{ run, rows }], [], scope)) {
      const pair = item.byModel[0]!.slice(3);
      if (pair.length === 2 && pair.every(r => r?.state === "miss" || r?.state === "pass")) {
        const key = item.topic + "/" + item.id;
        if (index === 0) questions.set(key, { id: item.id, title: item.title });
        pairs.set(key, pair.map((row, i) => {
          const passed = row?.state === "pass", seen = allIdsInReads(row);
          coverage[i]!.push(seen === undefined ? undefined : passed && seen);
          if (passed && seen === false) gaps[index] = true;
          return passed;
        }));
      }
    }
    return pairs;
  });
  const cases = [...results[0]!.keys()];
  const size = repeatSize(attempts[0]!.run);
  if (!size || attempts.some(a => evidenceSet(a.run) !== evidenceSet(attempts[0]!.run) || repeatSize(a.run) !== size)) return;
  const count = ["nipple", "adjuvant"].includes(scope.get("topic")!) ? size / 2 : size;
  if (cases.length !== count || results.some(m => m.size !== count || cases.some(id => !m.has(id)))) return;
  return {
    count,
    traced: coverage.every(obs => !obs.includes(undefined)) ?
      coverage.map(obs => obs.filter(Boolean).length) : undefined,
    questions: cases.map(id => ({
      ...questions.get(id)!,
      attempts: arms.map((_, i) => results.map(m => m.get(id)![i]!)),
    })),
    arms: arms.map(([arm, label], i) => {
      const scores = cases.map(id => results.filter(m => m.get(id)![i]).length);
      return { arm, label, passed: scores.reduce((sum, n) => sum + n, 0),
        always: scores.filter(n => n === 3).length, varied: scores.filter(n => n > 0 && n < 3).length };
    }),
    comparisons: results.map((m, i) => {
      const pairs = [...m.values()];
      return { gap: gaps[i], gained: pairs.filter(([a, b]) => !a && b).length, lost: pairs.filter(([a, b]) => a && !b).length };
    }),
  };
}

export function BriefRepeats({ run, rows, history, params }: Attempt & { history: Run[]; params: URLSearchParams }) {
  const [second, third] = briefRepeats(run, history);
  const a = useQuery(evals.detail, second ? { key: second.key, page: 0 } : "skip");
  const b = useQuery(evals.detail, third ? { key: third.key, page: 0 } : "skip");
  if (!a || !b || a.run.key !== second?.key || b.run.key !== third?.key) return null;
  const attempts = [{ run, rows }, a, b];
  const data = repeatedOutcomes(attempts, params);
  if (!data) return null;
  // When an invocation fails the archive may only know the Opus alias.
  // Link these attempts separately and never attribute them to a model version.
  const failures = history.filter(r => isOpus(r) && sample(r) && interrupted(r) && r.source === "command" &&
    evidenceSet(r) === evidenceSet(run) && repeatSize(r) === repeatSize(run) && r.cases === 2 * repeatSize(run)! &&
    r.commit === run.commit && r.inputs === run.inputs && r.at > run.at && r.at < b.run.at);
  const link = (i: number, id?: string, outcome?: "read-gap") => buildUrl("evals", "", { suite: modelSuite, set: evidenceSet(run),
    run: attempts[i]!.run.key, grade: evidenceGrade(params.get("grade"), attempts[i]!.run) || undefined,
    topic: params.get("topic") ?? undefined, case: id, outcome });
  return <details className="ev-criteria ev-repeats">
    <summary>
      <span className="ev-repeat-label">Passes across three attempts</span>
      <span>Graph {data.arms[0]!.passed}/{3 * data.count} · With skill {data.arms[1]!.passed}/{3 * data.count}</span>
      <br />
      <span className="ev-repeat-label">Questions passed every time</span>
      <span>Graph {data.arms[0]!.always}/{data.count} · With skill {data.arms[1]!.always}/{data.count}</span>
    </summary>
    <table aria-label="Repeatability across three attempts">
      <thead><tr><th scope="col">Tool set</th><th scope="col">Passes</th><th scope="col">All three</th><th scope="col">Varied</th></tr></thead>
      <tbody>{data.arms.map(r => <tr key={r.arm}><th scope="row">{r.label}</th>
        <td>{r.passed} / {3 * data.count}</td><td>{r.always} / {data.count}</td><td>{r.varied} / {data.count}</td></tr>)}</tbody>
    </table>
    <p className="ev-caption">Each of the same {data.count} questions ran three times with and without guidance.
      “All three” counts questions that passed every time. “Varied” counts questions with both a pass and a miss.</p>
    {data.traced && <p className="ev-caption ev-repeat-reads">Passes with all expected study IDs in reads beyond search
      {" "}· Graph {data.traced[0]}/{3 * data.count} · With skill {data.traced[1]}/{3 * data.count}.
      A cross-reference can count. This check does not affect the grade.</p>}
    <ul>{data.comparisons.map((v, i) => <li key={i}>
      <a href={link(i)}>Attempt {i + 1}</a>
      <span>{v.gained} gained · {v.lost} lost with guidance</span>
      {data.traced && v.gap && <a href={link(i, undefined, "read-gap")}
        aria-label={"Show passes missing IDs in reads for attempt " + (i + 1)}>Missing IDs in reads</a>}
    </li>)}</ul>
    {failures.map(r => <p key={r.key} className="ev-caption">
      <a href={buildUrl("evals", "", { suite: modelSuite, set: evidenceSet(run), run: r.key })}>Interrupted run</a>
      {" "}· One or more calls returned no answer. The comparison uses the first three complete attempts.
    </p>)}
    {data.questions.some(q => q.attempts.some(outcomes => outcomes.includes(false))) &&
      <p className="ev-caption">Select a linked pass count to open the first miss for that question and tool set.</p>}
    <table className="ev-repeat-cases" aria-label="Passes by question over three attempts">
      <thead><tr><th scope="col">Question</th><th scope="col">Graph</th><th scope="col">With skill</th></tr></thead>
      <tbody>{data.questions.map(q => <tr key={q.id}>
        <th scope="row">{q.title}</th>
        {q.attempts.map((outcomes, i) => {
          const firstMiss = outcomes.indexOf(false);
          const result = outcomes.filter(Boolean).length + " / 3";
          return <td key={arms[i]![0]}>{firstMiss < 0 ? result :
            <a href={link(firstMiss, q.id)} aria-label={arms[i]![1] + ", " + q.title + " " + result + " passes. Open attempt " + (firstMiss + 1)}>{result}</a>}
          </td>;
        })}
      </tr>)}</tbody>
    </table>
  </details>;
}
