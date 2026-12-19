import { useQuery } from "convex/react";
import { groupDecisions } from "./DecisionResults";
import { briefRun, evals, evidenceGrade, evidenceOpus, evidenceTools, modelSuite, sample, type EvalCase, type Run } from "./evalData";
import { buildUrl } from "./router";

type Attempt = { run: Run; rows: EvalCase[] };
const arms = evidenceTools.slice(3);

// Keep a five-condition result as the anchor. Only the first two matching
// graph pairs after it and before the next full run can be repeats. Do not
// choose attempts by pass rate, or combine versions of the skill or dataset.
export function briefRepeats(run: Run, history: Run[]) {
  if (!evidenceOpus([run], "briefs") || !history.some(r => r.key === run.key)) return [];
  const later = history.filter(r => briefRun(r) && r.at > run.at && r.commit === run.commit &&
    r.inputs === run.inputs && r.variant === run.variant && r.source === "command")
    .sort((a, b) => a.at.localeCompare(b.at));
  const candidates: Run[] = [];
  for (const r of later) {
    if (!sample(r)) break;
    if (r.cases === 20 && arms.every(([arm]) => r.metrics.some(m => m.name === arm && m.total === 10))) candidates.push(r);
    if (candidates.length === 2) break;
  }
  if (candidates.length !== 2 || candidates[0]!.key === candidates[1]!.key ||
    candidates.some(r => r.dirty !== false || r.status !== "complete" || r.exclusion || r.exit !== 0 ||
      r.metrics.some(m => m.name.endsWith(" errors") && m.value > 0))) return [];
  return candidates;
}

export function repeatedOutcomes(attempts: Attempt[], params: URLSearchParams) {
  if (attempts.length !== 3) return;
  const scope = new URLSearchParams({ topic: params.get("topic") ?? "", grade: evidenceGrade(params.get("grade")) });
  const results = attempts.map(({ run, rows }) => {
    const pairs = new Map<string, boolean[]>();
    if (rows.length !== run.cases || rows.some(row => row.detail === "Invocation failed")) return pairs;
    for (const item of groupDecisions([{ run, rows }], [], scope)) {
      const pair = item.byModel[0]!.slice(3);
      if (pair.length === 2 && pair.every(r => r?.state === "miss" || r?.state === "pass")) {
        pairs.set(item.topic + "/" + item.id, pair.map(r => r?.state === "pass"));
      }
    }
    return pairs;
  });
  const cases = [...results[0]!.keys()];
  const count = ["nipple", "adjuvant"].includes(scope.get("topic")!) ? 5 : 10;
  if (cases.length !== count || results.some(m => m.size !== count || cases.some(id => !m.has(id)))) return;
  return {
    count,
    arms: arms.map(([arm, label], i) => {
      const scores = cases.map(id => results.filter(m => m.get(id)![i]).length);
      return { arm, label, passed: scores.reduce((sum, n) => sum + n, 0),
        always: scores.filter(n => n === 3).length, varied: scores.filter(n => n > 0 && n < 3).length };
    }),
    comparisons: results.map(m => {
      const pairs = [...m.values()];
      return { gained: pairs.filter(([a, b]) => !a && b).length, lost: pairs.filter(([a, b]) => a && !b).length };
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
  return <details className="ev-criteria ev-repeats">
    <summary>How consistent were the three attempts?</summary>
    <table aria-label="Repeatability across three attempts">
      <thead><tr><th scope="col">Tool set</th><th scope="col">Passes</th><th scope="col">All three</th><th scope="col">Varied</th></tr></thead>
      <tbody>{data.arms.map(r => <tr key={r.arm}><th scope="row">{r.label}</th>
        <td>{r.passed} / {3 * data.count}</td><td>{r.always} / {data.count}</td><td>{r.varied} / {data.count}</td></tr>)}</tbody>
    </table>
    <p className="ev-caption">Each of the same {data.count} briefs ran three times with and without guidance.
      “All three” counts briefs that passed every time. “Varied” counts briefs with both a pass and a miss.</p>
    <ul>{data.comparisons.map((v, i) => <li key={i}>
      <a href={buildUrl("evals", "", { suite: modelSuite, set: "briefs", run: attempts[i]!.run.key,
        grade: evidenceGrade(params.get("grade")) || undefined, topic: params.get("topic") ?? undefined })}>Attempt {i + 1}</a>
      <span>{v.gained} gained · {v.lost} lost with guidance</span>
    </li>)}</ul>
  </details>;
}
