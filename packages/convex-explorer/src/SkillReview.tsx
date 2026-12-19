import { useEffect, useRef } from "react";
import { useQuery } from "convex/react";
import { groupDecisions } from "./DecisionResults";
import { evals, evidenceSet, evidenceTools, modelSuite, repeatSize, sample, type EvalCase, type Run } from "./evalData";
import { buildUrl, setParams } from "./router";

// Reviewed public receipt IDs only. The two commits share the corpus, tool
// implementations and both system prompts. See docs/evals/PLANS.md for the
// cross-check. Never substitute a later run, even if its label matches.
const prior = "fe9d9ee7a8daacd5073f84adea473fae5f66507f";
export const skillSources = [
  { receipt: "64a45b651409f8dcc6c0a5bafeb807f4002accb62bf0e93ba2a4ad0df0797b96", commit: "e1ee38178edde4aac6434eefa62097bbdd7d3e0a", set: "plans" },
  { receipt: "aa75333f45e4b3166ef9b1657bf5282605a485272f043f339677bb7a65f83e4a", commit: prior, set: "transfer" },
  { receipt: "47785d2f93ee4b493a96dcc5e582308f317082b0d0e638d9535bdf541cf32524", commit: prior, set: "briefs" },
] as const;

type Attempt = { run: Run; rows: EvalCase[] };
type Pair = { id: string; title: string; url: string; graph: boolean; skill: boolean; miss?: string };
function count(pairs: Pair[]) {
  return {
    graph: pairs.filter(p => p.graph).length, skill: pairs.filter(p => p.skill).length,
    gained: pairs.filter(p => !p.graph && p.skill).length, lost: pairs.filter(p => p.graph && !p.skill).length,
    total: pairs.length,
  };
}

export function reviewPairs(attempts: Attempt[]) {
  if (attempts.length !== skillSources.length) return;
  const seen = new Set<string>();
  const sets: Array<{ title: string; pairs: Pair[] } & ReturnType<typeof count>> = [];
  for (const [i, { run, rows }] of attempts.entries()) {
    const source = skillSources[i]!;
    const size = repeatSize(run);
    if (!size || !run.mode || run.key !== source.receipt || run.commit !== source.commit || !run.inputs || run.suite !== modelSuite ||
      evidenceSet(run) !== source.set || run.variant !== "Opus · 5.5" || run.source !== "command" ||
      run.dirty !== false || run.status !== "complete" || run.exit !== 0 || run.exclusion || sample(run) !== (i !== 0) ||
      rows.length !== run.cases || rows.length !== size * (i ? 2 : evidenceTools.length) ||
      rows.some(r => r.detail === "Invocation failed" || (r.state !== "pass" && r.state !== "miss"))) return;
    const pairs: Pair[] = [];
    for (const q of groupDecisions([{ run, rows }], [], new URLSearchParams())) {
      const arms = q.byModel[0]!;
      const [graph, skill] = arms.slice(3);
      if (seen.has(q.id) || !graph || !skill || arms.filter(Boolean).length !== rows.length / size) return;
      seen.add(q.id);
      pairs.push({ id: q.id, title: q.title, graph: graph.state === "pass", skill: skill.state === "pass",
        miss: graph.state === "miss" ? graph.detail : skill.detail,
        url: buildUrl("evals", "", { suite: modelSuite, set: source.set, run: source.receipt, case: q.id }) });
    }
    const scores = count(pairs);
    if (pairs.length !== size || evidenceTools.slice(3).some(([arm]) => {
      const totals = run.metrics.filter(m => m.name === arm);
      return totals.length !== 1 || totals[0]?.unit !== "fraction" || totals[0].total !== size ||
        totals[0].value !== (arm === "full-graph" ? scores.graph : scores.skill) ||
        run.metrics.some(m => m.name === arm + " errors" && m.value !== 0);
    })) return;
    sets.push({ title: run.mode.split(" · ")[0]!, pairs, ...scores });
  }
  const pairs = sets.flatMap(s => s.pairs);
  return { sets, total: count(pairs), changes: pairs.filter(p => p.graph !== p.skill) };
}

function ReviewBody({ anchor }: { anchor: Attempt }) {
  const studies = useQuery(evals.detail, { key: skillSources[1].receipt, page: 0 });
  const briefs = useQuery(evals.detail, { key: skillSources[2].receipt, page: 0 });
  if (studies === undefined || briefs === undefined) return <p role="status">Loading the other two runs…</p>;
  const data = studies && briefs && reviewPairs([anchor, studies, briefs]);
  if (!data) return <p role="status">The three complete, matched runs are unavailable.</p>;
  const { sets, total, changes } = data;
  return <>
    <p className="ev-caption">One pair per question, scored on all checks. These three Opus 5.5 runs used the same
      graph, tools and skill. This retrospective includes earlier questions and overlapping studies.
      A single pair cannot tell us whether the skill caused a difference.</p>
    <table aria-label="Graph skill across question sets">
      <thead><tr><th scope="col">Set</th><th scope="col">Graph</th><th scope="col">With skill</th>
        <th scope="col">Gained</th><th scope="col">Lost</th></tr></thead>
      <tbody>{[...sets, { title: "Total", ...total }].map(s => <tr key={s.title}>
        <th scope="row">{s.title}</th><td>{s.graph}/{s.total}</td><td>{s.skill}/{s.total}</td>
        <td>{s.gained}</td><td>{s.lost}</td>
      </tr>)}</tbody>
    </table>
    <p className="ev-caption">Open any of the {changes.length} disagreements to inspect the question and missed checks in the original run.</p>
    <ul>{changes.map(p => <li key={p.id}>
      <a href={p.url}>{p.title}</a>
      <span><strong>{p.skill ? "Gained" : "Lost"}</strong>{p.miss && " · " + p.miss}</span>
    </li>)}</ul>
  </>;
}

export function SkillReview({ run, rows, open }: Attempt & { open: boolean }) {
  const panel = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (open) panel.current?.scrollIntoView({ block: "start" });
  }, [open]);
  return <details className="ev-criteria ev-skill-review" ref={panel} open={open}
    onToggle={e => { if (e.currentTarget.open !== open) setParams({ review: open ? undefined : "skill", set: "plans" }); }}>
    <summary>Compare the same graph skill across three sets</summary>
    {open && <ReviewBody anchor={{ run, rows }} />}
  </details>;
}
