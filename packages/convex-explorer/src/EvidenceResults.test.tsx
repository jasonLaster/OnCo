import { renderToStaticMarkup as html } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AgentScores, EvalTabs, HistoryScore, runUrl } from "./Evals";
import { linkDifference, ModelSets, ScenarioTable, allIdsInReads, groupDecisions } from "./DecisionResults";
import { briefRepeats, repeatedOutcomes } from "./BriefRepeats";
import { compareArms, evidenceBreakdown } from "./EvidenceResults";
import { reviewPairs, skillSources } from "./SkillReview";
import {
  briefTopics, compatibleRuns, evidenceOpus, evidenceTools, modelSuite, opusRun, researchTopics, sample,
  type EvalCase, type EvalInput, type Metric, type Run,
} from "./evalData";

const params = (q = "") => new URLSearchParams("suite=agent-ablation&set=research&" + q);
const fraction = (name: string, value: number, total = 1): Metric => ({ name, value, total, unit: "fraction" });
const count = (name: string, value: number): Metric => ({ name, value, unit: "number" });
const make = (n: number, mode: string, patch: Partial<Run> = {}): Run => ({
  key: mode, suite: modelSuite, source: "command", status: "complete", at: "2026-12-19", variant: "Opus · 5.5",
  dirty: false, commit: "version", inputs: "inputs", exit: 0, cases: n * 5, misses: n, mode,
  metrics: evidenceTools.flatMap(([arm]) => ["", "Answer · ", "Sources · "].map(prefix => fraction(prefix + arm, n - 1, n))),
  ...patch,
});
const capped = make(12, "Open research · 8 lookups");
const uncapped = make(12, "Open research · unlimited");
const named = make(16, "Evidence challenge");
const inputs: EvalInput[] = [
  { group: researchTopics.nipple, id: "one", title: "Find the recovery time.", topic: "Timing", records: ["PMID 12345678"], rubric: [["gap — Time gap"]] },
  { group: researchTopics.adjuvant, id: "two", title: "Check the sources.", topic: "Trial roles" },
];
const rows: EvalCase[] = inputs.flatMap(({ id, group }) => evidenceTools.map(([arm], i): EvalCase => {
  const answer = !(id === "two" && i === 4);
  const sources = !(id === "one" && i !== 4);
  return { id, group: group + " · " + arm, state: answer && sources ? "pass" : "miss",
    detail: answer ? sources ? undefined : "Source (paper)" : "Numbers (gap)",
    metrics: [
      count("Tool calls", i ? 5 : 0), count("Empty lookups", 0), count("Blocked calls", 0),
      ...(i > 2 ? [count("Graph-only calls", 2), count("Graph reads", id === "two" ? 0 : 1)] : []),
      fraction("Answer", Number(answer)), fraction("Sources", Number(sources)),
      fraction("Numbers", Number(answer)), fraction("Decisions and limits", 2, 2),
      fraction("Answer fields", 2 + Number(answer), 3), fraction("Source roles", 1 + Number(sources), 2),
      fraction("Strict response", Number(answer && sources && i !== 4)),
    ] };
})).reverse();
const run = { ...capped, key: "pinned", cases: rows.length };
const select = (q: string) => groupDecisions([{ run, rows }], inputs, params(q)).map(x => x.id);

describe("Opus evidence comparisons", () => {
  it("keeps study selection, research budgets and previous benchmarks distinct", () => {
    const partial = { ...capped, mode: capped.mode + " · sample" };
    const history = [partial, uncapped, named, capped];
    expect(sample(partial)).toBe(true);
    const historyRow = html(<HistoryScore run={capped} />);
    expect(historyRow).toContain("With skill");
    expect(historyRow).toContain("Graph");
    expect(historyRow).not.toContain("No tools");
    expect(evidenceOpus(history, "research")).toBe(capped);
    expect(evidenceOpus(history, "research", true)).toBe(uncapped);
    expect(evidenceOpus(history, "evidence")).toBe(named);
    expect(opusRun(history, false)).toBeUndefined();
    for (const patch of [{ source: "study" as const }, { dirty: true }, { exit: 1 }, { inputs: undefined },
      { exclusion: { reason: "excluded", at: "" } }, { variant: "Sonnet" }, { cases: 80 }, { metrics: capped.metrics.slice(1) },
      { metrics: [...capped.metrics, count("guided-graph errors", 1)] }]) {
      expect(evidenceOpus([{ ...capped, ...patch }, capped], "research")).toBe(capped);
    }
    expect(compatibleRuns(uncapped, capped)).toBe(false);
    expect(compatibleRuns(named, capped)).toBe(false);
    expect(compatibleRuns({ ...capped, mode: "Decision scenarios" }, capped)).toBe(false);
  });

  it("changes the pass rule without hiding field-level misses or altering the score denominator", () => {
    expect(select("outcome=skill-gain")).toEqual(["one"]);
    expect(select("outcome=skill-loss")).toEqual(["two"]);
    expect(select("outcome=skill")).toEqual(["one", "two"]);
    expect(select("outcome=skill-miss")).toEqual(["two"]);
    expect(select("outcome=skill-rag&topic=adjuvant")).toEqual(["two"]);
    expect(select("outcome=skill&grade=answer")).toEqual(["two"]);
    expect(select("outcome=skill&grade=sources")).toEqual(["one"]);
    expect(select("outcome=skill&grade=strict")).toEqual(["two"]);
    expect(select("outcome=source-only")).toEqual(["one"]);
    expect(select("outcome=graph-read")).toEqual(["one"]);
    expect(select("outcome=no-read")).toEqual(["two"]);
    expect(select("case=12345678")).toEqual(["one"]);
    const scores = evidenceBreakdown(run, rows, params("case=two&outcome=skill-loss"))!;
    expect(scores.paired).toEqual({ gained: 1, lost: 1, total: 2 });
    expect(scores.table[4]).toMatchObject({ within: [0, 0, 1, 1], reads: 1, fields: { correct: 5, total: 6 }, roles: { correct: 4, total: 4 } });
    expect(evidenceBreakdown(run, rows, params("topic=nipple"))!.paired).toEqual({ gained: 1, lost: 0, total: 1 });
  });

  it("separates decision errors from numeric misses without changing archived passes", () => {
    const detail = rows.map(row => row.group?.endsWith("full-graph") && row.id === "one" ? {
      ...row, detail: "Choices (decision) · Source (paper)",
      metrics: row.metrics.map(m => m.name === "Decisions and limits" ? fraction(m.name, 1, 2) :
        m.name === "Answer fields" ? fraction(m.name, 2, 3) : m.name === "Answer" ? fraction(m.name, 0) : m),
    } : row);
    const by = (grade: string) => evidenceBreakdown(run, detail, params("grade=" + grade))!;
    expect(by("choices").paired).toEqual({ gained: 1, lost: 0, total: 2 });
    expect(by("numbers").paired).toEqual({ gained: 0, lost: 1, total: 2 });
    expect(by("").paired).toEqual({ gained: 1, lost: 1, total: 2 });
    const changed = (grade: string) => groupDecisions([{ run, rows: detail }], inputs,
      params("outcome=skill&grade=" + grade)).map(q => q.id);
    expect(changed("choices")).toEqual(["one"]);
    expect(changed("numbers")).toEqual(["two"]);
    for (const [grade, name] of [["choices", "Decisions and limits"], ["numbers", "Numbers"]] as const) {
      expect(runUrl(run, undefined, params("grade=" + grade))).toContain("grade=" + grade);
      for (const invalid of [[], [fraction(name, 1, 2), fraction(name, 1, 2)], [fraction(name, 2, 1)],
        [fraction(name, 0, 0)], [fraction(name, 1.5, 2)], [count(name, 0)]]) {
        const bad = detail.map((r, i) => i ? r : { ...r, metrics: [...r.metrics.filter(m => m.name !== name), ...invalid] });
        expect(evidenceBreakdown(run, bad, params("grade=" + grade))).toBeUndefined();
      }
    }
  });

  it("locates passing graph answers with missing study IDs independently of the selected grade", () => {
    const tracked = rows.map(row => ({ ...row, metrics: [...row.metrics,
      fraction("IDs in reads", row.group?.endsWith("guided-graph") ? 1 : 2, 2)] }));
    const selectGap = (grade = "") => groupDecisions([{ run, rows: tracked }], inputs,
      params("outcome=read-gap&grade=" + grade)).map(q => q.id);
    expect(selectGap()).toEqual(["one"]);
    expect(selectGap("sources")).toEqual(["one", "two"]);
    expect(selectGap("strict")).toEqual([]);
    expect(select("outcome=read-gap")).toEqual([]);
    const table = evidenceBreakdown(run, tracked, params("outcome=read-gap"))!.table;
    expect(table[3]).toMatchObject({ traced: 1, score: { correct: 1, total: 2 } });
    expect(table[4]).toMatchObject({ traced: 0, score: { correct: 1, total: 2 } });
    const render = (r: EvalCase[]) => html(<AgentScores selected={run} rows={r} params={params()} />);
    expect(render(tracked)).toContain("Show passes missing IDs in reads");
    expect(render(rows)).not.toContain("Passed with all source IDs in reads");
    const one = rows[0]!, id = fraction("IDs in reads", 1, 2);
    for (const extra of [[id, id], [fraction("IDs in reads", 3, 2)], [fraction("IDs in reads", 1, 3)],
      [fraction("IDs in reads", 0.5, 2)], [fraction("IDs in reads", -1, 2)], [count("IDs in reads", 0)]]) {
      expect(allIdsInReads({ ...one, metrics: [...one.metrics, ...extra] })).toBeUndefined();
    }
    expect(allIdsInReads({ ...tracked[0]!, detail: "Invocation failed" })).toBeUndefined();
  });

  it("never counts absent or ambiguous results as a change", () => {
    expect(evidenceBreakdown(run, rows.slice(1), params())).toBeUndefined();
    expect(evidenceBreakdown(run, [rows[1]!, ...rows.slice(1)], params())).toBeUndefined();
    const missed = rows.map((r, i) => i ? r : { ...r, detail: "Invocation failed" });
    expect(evidenceBreakdown(run, missed, params())!.paired).toEqual({ gained: 1, lost: 0, total: 1 });
    expect(groupDecisions([{ run, rows: missed }], inputs, params("outcome=skill-loss"))).toHaveLength(0);
    const subset = rows.filter(r => r.group?.endsWith("graph"));
    expect(evidenceBreakdown({ ...run, cases: 4 }, subset, params())!.paired?.total).toBe(2);
    expect(evidenceBreakdown({ ...run, cases: 4 }, subset, params())!.rag).toBeUndefined();
    const missing = rows.map((row, i) => i ? row : { ...row, metrics: [] });
    expect(evidenceBreakdown(run, missing, params())!.table[4]?.reads).toBeUndefined();
    expect(evidenceBreakdown(run, missing, params("grade=sources"))).toBeUndefined();
  });

  it("keeps the fifth condition, exact publication link and lookup choice in the rendered view", () => {
    const q = params("budget=unlimited&run=pinned&case=one&grade=sources");
    const r = { ...run, mode: uncapped.mode };
    const nav = html(<ModelSets run={r} params={q} />);
    expect(nav).toContain('aria-label="Open research" aria-current="page"');
    expect(nav).toContain('aria-label="Named studies"');
    expect(nav).toContain("topic=adjuvant&amp;grade=sources&amp;budget=unlimited&amp;run=pinned");
    expect(html(<EvalTabs selected={modelSuite} params={q} />).match(/budget=unlimited/g)).toHaveLength(3);
    expect(runUrl(r, undefined, q)).toContain("grade=sources&set=research&budget=unlimited");
    expect(runUrl(named, undefined, q)).not.toContain("budget=");
    const scores = html(<AgentScores selected={r} rows={rows} params={q} />);
    for (const text of ["Graph + skill", "Adding the skill", "1 gained", "0 lost", "Lookup allowance",
      "Review changes", "Sources only", "1 of 2"]) expect(scores).toContain(text);
    const results = html(<ScenarioTable models={[{ run: r, rows }]} inputs={inputs} params={q} />);
    expect(results).toContain('aria-label="Graph + skill · Pass"');
    expect(results).toContain("https://pubmed.ncbi.nlm.nih.gov/12345678/");
    expect(results).toContain("evidence read");
    expect(results).toContain("1/2 source roles");
    expect(results).not.toContain("Trial roles");
  });
});

describe("matched repeats of decision briefs", () => {
  const anchor = make(10, "Decision briefs", { at: "2026-12-18T18:00:00Z" });
  const next = (hour: number) => make(10, "Decision briefs · sample", {
    at: "2026-12-18T" + hour + ":00:00Z", key: "repeat-" + hour, cases: 20,
    metrics: anchor.metrics.filter(m => m.name.endsWith("graph")),
  });
  const second = next(19), third = next(20);
  const baseRows = Array.from({ length: 5 }, (_, i) => rows.map(row => ({
    ...row, id: row.id + i, group: row.group!.replace("research", "brief"), metrics: [
      ...row.metrics, count("Unsupported numbers", i === 1 && row.id === "one" ? 1 : 0),
      fraction("Correctly unknown", i === 1 && row.id === "one" ? 0 : 1),
      fraction("IDs in reads", 1, 2),
    ],
  }))).flat();
  const graphRows = baseRows.filter(r => r.group.endsWith("graph"));
  const attempts = [{ run: anchor, rows: baseRows },
    { run: second, rows: graphRows.slice().reverse().map(r =>
      r.id === "one0" && r.group.endsWith("full-graph") ? { ...r, state: "pass" as const } : r) },
    { run: third, rows: graphRows },
  ];

  it("requires the same version, same model, clean runs and two complete graph pairs after this run", () => {
    expect(evidenceOpus([third, second, anchor], "briefs")).toBe(anchor);
    expect(evidenceOpus([anchor], "research")).toBeUndefined();
    expect(briefRepeats(anchor, [next(21), third, second, anchor, next(15)])).toEqual([second, third]);
    expect(briefRepeats(anchor, [anchor, second, second])).toEqual([]);
    const interrupted = { ...second, exit: 1, metrics: [...second.metrics, count("full-graph errors", 1)] };
    expect(briefRepeats(anchor, [anchor, interrupted, third, next(21)])).toEqual([third, next(21)]);
    expect(briefRepeats(anchor, [anchor, { ...second, exit: 1 }, third, next(21)])).toEqual([]);
    expect(briefRepeats(anchor, [anchor, { ...second, metrics: [...second.metrics, count("full-graph tool errors", 1)] }, third, next(21)])).toEqual([]);
    for (const patch of [{ exclusion: { reason: "removed", at: "" } }, { cases: 18 }, { inputs: "other" },
      { commit: "changed" }, { dirty: true }, { exit: 1 }, { status: "error" as const }, { variant: "Opus · 5.4" },
      { at: "2026-12-18T17:00:00Z" }, { metrics: [] }, { mode: "Open research · 8 lookups · sample" }]) {
      expect(briefRepeats(anchor, [anchor, { ...second, ...patch }, third])).toEqual([]);
    }
    expect(briefRepeats(anchor, [anchor, second, { ...anchor, key: "later", at: "2026-12-18T19:01:00Z" }, third])).toEqual([]);
  });
  it("counts passes with a complete record of study IDs across all attempts", () => {
    const covered = attempts.map(a => ({ ...a, rows: a.rows.map(row => ({ ...row, metrics: row.metrics.map(m =>
      m.name === "IDs in reads" && row.id.startsWith("two") ? fraction(m.name, 2, 2) : m) })) }));
    expect(repeatedOutcomes(covered, params())?.traced).toEqual([15, 0]);
    const answer = repeatedOutcomes(covered, params("topic=adjuvant&grade=answer"));
    expect(answer?.traced).toEqual([15, 0]);
    expect(answer?.comparisons.map(r => r.gap)).toEqual([false, false, false]);
    const source = repeatedOutcomes(covered, params("grade=sources"));
    expect(source?.traced).toEqual([15, 15]);
    expect(source?.comparisons.map(r => r.gap)).toEqual([true, true, true]);
    const partial = { run: third, rows: graphRows.map(r => ({ ...r, metrics: r.metrics.filter(m => m.name !== "IDs in reads") })) };
    const untracked = repeatedOutcomes([covered[0]!, covered[1]!, partial], params());
    expect(untracked?.traced).toBeUndefined();
    expect(untracked?.count).toBe(10);
  });

  it("matches questions across pages by topic and ID, respecting grade but ignoring search and outcome filters", () => {
    const p = params("case=one0&outcome=skill");
    expect(repeatedOutcomes(attempts, p)).toMatchObject({
      count: 10, arms: [{ passed: 16, always: 5, varied: 1 }, { passed: 15, always: 5, varied: 0 }],
      comparisons: [{ gained: 5, lost: 5 }, { gained: 4, lost: 5 }, { gained: 5, lost: 5 }],
    });
    expect(repeatedOutcomes(attempts, params("topic=nipple&grade=answer"))).toMatchObject({
      count: 5, arms: [{ passed: 15, always: 5, varied: 0 }, { passed: 15, always: 5, varied: 0 }],
    });
    for (const patch of [{ id: "other" }, { state: "gap" as const }, { detail: "Invocation failed" }, { ...graphRows[1]! }]) {
      const changed = graphRows.map((r, i) => i ? r : { ...r, ...patch });
      expect(repeatedOutcomes([...attempts.slice(0, 2), { run: third, rows: changed }], p)).toBeUndefined();
    }
  });
  it("keeps the uncertainty and source counts separate from scoring", () => {
    const p = params("topic=nipple&outcome=unsupported");
    expect(groupDecisions([attempts[0]!], [], p).map(q => q.id)).toEqual(["one1"]);
    const scores = evidenceBreakdown(anchor, baseRows, p)!;
    expect(scores.table[4]).toMatchObject({ unknowns: { correct: 4, total: 5 }, unsupported: 1, seen: { correct: 5, total: 10 } });
    expect(html(<AgentScores selected={anchor} rows={baseRows} params={p} />)).toContain("Unsupported numbers and source checks");
    expect(html(<ScenarioTable models={[attempts[0]!]} inputs={[]} params={p} />)).toContain(briefTopics.nipple);
  });
});

describe("testing the graph on different source papers", () => {
  const anchor = make(8, "New studies", { at: "2026-12-18T18:00:00Z" });
  const next = (n: number) => make(8, "New studies · sample", { key: "sample" + n,
    at: "2026-12-18T" + n + ":00:00Z", cases: 16,
    metrics: anchor.metrics.filter(m => m.name.endsWith("graph")),
  });
  const second = next(19), third = next(20);
  const data = Array.from({ length: 4 }, (_, i) => rows.map(r => ({ ...r,
    id: r.id + i, group: r.group!.replace("research", "transfer"), title: "Source check " + i }))).flat();
  const graph = data.filter(r => r.group.endsWith("graph"));
  it("keeps the 40-answer comparison separate from the earlier briefs and partial repeats", () => {
    const history = [third, second, make(10, "Decision briefs"), anchor];
    expect(evidenceOpus(history, "transfer")).toBe(anchor);
    expect(evidenceOpus([make(10, "New studies"), second, named], "transfer")).toBeUndefined();
    expect(briefRepeats(anchor, history)).toEqual([second, third]);
    expect(briefRepeats(anchor, [anchor, third, { ...second, mode: "Decision briefs · sample" }])).toEqual([]);
    const p = new URLSearchParams("set=transfer&topic=nipple&grade=answer");
    expect(runUrl(anchor, undefined, p)).toContain("set=transfer");
    const nav = html(<ModelSets run={anchor} params={p} />);
    expect(nav).toContain('aria-label="New studies" aria-current="page"');
    expect(nav).toContain('aria-label="Surgery" aria-current="page"');
    expect(html(<AgentScores selected={anchor} rows={data} params={p} />)).toContain("18 publications");
  });
  it("checks every question across both follow-ups and retains the per-attempt outcomes", () => {
    const attempts = [{ run: anchor, rows: data }, { run: second, rows: graph }, { run: third, rows: [...graph].reverse() }];
    const totals = repeatedOutcomes(attempts, new URLSearchParams("set=transfer"));
    expect(totals?.count).toBe(8);
    expect(totals?.questions.find(q => q.id === "one0")?.attempts).toEqual([[false, false, false], [true, true, true]]);
    expect(repeatedOutcomes(attempts, new URLSearchParams("topic=adjuvant&grade=answer"))?.count).toBe(4);
    expect(repeatedOutcomes([...attempts.slice(0, 2), { run: third, rows: graph.slice(1) }], new URLSearchParams())).toBeUndefined();
  });
});

it("identifies the original registry ambiguity from the archived field without flagging the clarified question", () => {
  const id = "brief-surveillance", group = "Adjuvant brief";
  const cases = rows.filter(r => r.id === "two").map(r => ({ ...r, id, group: r.group!.replace("research", "brief") }));
  const model = { run: make(10, "Decision briefs"), rows: cases };
  const render = (label: string) => html(<ScenarioTable models={[model]} params={new URLSearchParams("set=briefs")}
    inputs={[{ id, group, title: "A synthetic trial question", rubric: [["postoperative — " + label + " in the 11 December 2026 search (NCT)"]] }]} />);
  const original = render("Postoperative combination registry");
  expect(original).toContain("Ambiguous trial request");
  expect(original).toContain("https://clinicaltrials.gov/study/NCT04434040");
  expect(render("Randomized postoperative Trodelvy plus pembrolizumab study")).not.toContain("Ambiguous trial request");
});

it("keeps combined decisions separate from reused publications, with three questions per topic", () => {
  const anchor = make(6, "Combined decisions", { at: "2026-12-18T18:00:00Z" });
  const next = (hour: number) => make(6, "Combined decisions · sample", { key: "sample" + hour,
    at: "2026-12-18T" + hour + ":00:00Z", cases: 12, metrics: anchor.metrics.filter(m => m.name.endsWith("graph")) });
  const other = make(8, "New studies");
  const picks = [next(19), next(20)];
  const history = [other, ...picks, anchor];
  expect(evidenceOpus(history, "plans")).toBe(anchor);
  expect(evidenceOpus(history, "transfer")).toBe(other);
  expect(evidenceOpus([make(8, "Combined decisions")], "plans")).toBeUndefined();
  expect(briefRepeats(anchor, history)).toEqual(picks);
  const qs = Array.from({ length: 3 }, (_, i) => rows.map(r => ({
    ...r, id: r.id + i, group: r.group!.replace("research", "plan"),
  }))).flat();
  const attempts = [{ run: anchor, rows: qs }, ...picks.map(run => ({ run, rows: qs.filter(r => r.group.endsWith("graph")) }))];
  const p = new URLSearchParams("set=plans&topic=nipple&grade=answer");
  expect(runUrl(anchor, undefined, p)).toContain("set=plans");
  expect(html(<ModelSets run={anchor} params={p} />)).toContain('aria-label="Combined decisions" aria-current="page"');
  expect(repeatedOutcomes(attempts, p)?.count).toBe(3);
  expect(repeatedOutcomes(attempts, new URLSearchParams())?.count).toBe(6);
  const revised = attempts.map(a => ({
    run: { ...a.run, metrics: [...a.run.metrics, fraction("Sensitivity · full-graph", 6, 6)] },
    rows: a.rows.map(r => ({ ...r, metrics: [...r.metrics, fraction("Changed assumption", 1)] })),
  }));
  const sensitivity = new URLSearchParams("grade=sensitivity");
  expect(repeatedOutcomes(revised, sensitivity)?.arms.map(a => a.always)).toEqual([6, 6]);
  expect(repeatedOutcomes([revised[0]!, revised[1]!, attempts[2]!], sensitivity)).toBeUndefined();
  expect(evidenceBreakdown(anchor, qs, p)?.paired).toEqual({ gained: 0, lost: 0, total: 3 });
});

it("grades changed assumptions only when that run recorded them", () => {
  const old = make(2, "Combined decisions");
  const revised = { ...old, key: "revised", metrics: [...old.metrics, fraction("Sensitivity · full-graph", 1, 2)] };
  const p = new URLSearchParams("set=plans&grade=sensitivity");
  const cases = rows.map(row => ({
    ...row, group: row.group!.replace("research", "plan"),
    metrics: [...row.metrics, fraction("Changed assumption", Number(row.id !== "one" || !row.group!.endsWith("full-graph")))],
  }));
  const render = (r: Run) => html(<AgentScores selected={r} rows={cases} params={p} />);
  expect(render(revised)).toContain("Changed assumption");
  expect(render(old)).not.toContain("Changed assumption");
  expect(runUrl(revised, undefined, p)).toContain("grade=sensitivity");
  for (const r of [old, run]) expect(runUrl(r, undefined, p)).not.toContain("grade=sensitivity");
  expect(evidenceBreakdown(revised, cases, p)?.paired).toEqual({ gained: 1, lost: 0, total: 2 });
  expect(evidenceBreakdown(old, cases, p)?.paired).toEqual({ gained: 1, lost: 1, total: 2 });
  expect(evidenceBreakdown(revised, rows, p)).toBeUndefined();
});

it("marks the original allocation ambiguity using that run’s rubric", () => {
  const id = "plan-capacity", group = "Margin plan";
  const cases = rows.filter(r => r.id === "one").map(r => ({ ...r, id, group: r.group!.replace("research", "plan") }));
  const model = { run: make(6, "Combined decisions"), rows: cases };
  const render = (label: string) => html(<ScenarioTable models={[model]} params={new URLSearchParams("set=plans")}
    inputs={[{ id, group, title: "Slots", rubric: [["lower — Lowest expected total net points with " + label + " (at least 3 decimals)"]] }]} />);
  expect(render("that split")).toContain("Ambiguous split");
  expect(render("the maximin split from robust")).not.toContain("Ambiguous split");
});

describe("cross-set graph review", () => {
  function attempts() {
    return skillSources.map(({ receipt: key, commit, set }, i) => {
      const n = [6, 8, 10][i]!;
      const mode = ["Combined decisions", "New studies · sample", "Decision briefs · sample"][i]!;
      const tools = i ? evidenceTools.slice(3) : evidenceTools;
      const run = make(n, mode, { key, commit, cases: n * tools.length });
      const cases = Array.from({ length: n }, (_, j) => tools.map(([arm]): EvalCase => ({
        id: set + j, group: "Topic · " + arm, title: "Question " + j,
        state: j === (arm === "guided-graph" ? 1 : 0) ? "miss" : "pass", metrics: [],
      }))).flat();
      return { run, rows: cases };
    });
  }

  it("counts each question once and links changes to the exact original question", () => {
    const data = reviewPairs(attempts())!;
    expect(data.total).toEqual({ graph: 21, skill: 21, gained: 3, lost: 3, total: 24 });
    expect(data.changes).toHaveLength(6);
    expect(data.changes[3]?.url).toBe("/evals?suite=agent-ablation&set=transfer&run=" + skillSources[1].receipt + "&case=transfer1");
  });

  it("requires all three pinned runs with clean, consistent scores", () => {
    expect(reviewPairs(attempts().slice(1))).toBeUndefined();
    for (const patch of [{ key: "newer" }, { commit: "other" }, { variant: "Opus" }, { dirty: true },
      { status: "running" }, { exit: 1 }, { exclusion: { at: "", reason: "test" } }, { metrics: [] }]) {
      const group = attempts();
      Object.assign(group[1]!.run, patch);
      expect(reviewPairs(group)).toBeUndefined();
    }
  });

  it("rejects incomplete pairs, failed calls, duplicate IDs, overlapping sets or changed grades", () => {
    for (const patch of [{ group: "Topic · guided-graph" }, { detail: "Invocation failed" }, { state: "pass" }, { state: "gap" }]) {
      const group = attempts();
      Object.assign(group[2]!.rows[0]!, patch);
      expect(reviewPairs(group)).toBeUndefined();
    }
    const group = attempts();
    for (const row of group[1]!.rows.slice(0, 2)) row.id = group[0]!.rows[0]!.id;
    expect(reviewPairs(group)).toBeUndefined();
  });
});

describe("field-level attribution", () => {
  const item = { ...inputs[0]!, rubric: [["gap — Time gap"], ["limit — Evidence limit"], ["paper — Source"]] };
  const report = (cases: EvalCase[]) => html(<ScenarioTable models={[{ run: capped, rows: cases }]}
    inputs={[item]} params={params("case=one")} />);
  const cases = evidenceTools.map(([arm], i): EvalCase => ({
    id: item.id, group: item.group + " · " + arm, metrics: [], state: i === 2 ? "pass" : "miss", detail: [
      "Numbers (gap) · Source (paper)", "Source (paper)", undefined, "Numbers (gap) · Evidence limit (limit)", "Evidence limit (limit)",
    ][i],
  }));

  it("names every relevant tool and counts only differences between the two graph answers", () => {
    const view = report([...cases].reverse());
    expect(view).toContain("No tools, OnCo graph</span>");
    expect(view).toContain("OnCo graph, Graph + skill</span>");
    expect(view).toContain("No tools, Simple RAG</span>");
    expect(view).toContain("Only fields that changed with the skill (1)");
    expect(view).toContain("Misses use the full rubric");
  });

  it("cannot infer a graph difference from a missing, duplicate, malformed or interrupted answer", () => {
    const missing = cases.slice(0, 4);
    for (const partial of [missing, [...cases, cases[4]!],
      ...["Invocation failed", "Incomplete or malformed response"].map(detail => [...missing, { ...cases[4]!, detail }])]) {
      expect(report(partial)).not.toContain("ev-field-focus");
    }
  });

  it("keeps agreement out of the difference filter even when other tool sets missed fields", () => {
    expect(report(cases.map((r, i) => i === 4 ? { ...r, detail: cases[3]!.detail } : r))).not.toContain("ev-field-focus");
    expect(report(cases.map((r, i) => i === 4 ? { ...r, detail: "Source (paper)" } : r)))
      .toContain("Only fields that changed with the skill (3)");
  });
});

it("grades clinical actions independently of study IDs, limits and older ten-case briefs", () => {
  const anchor = make(10, "Clinical judgment");
  const p = new URLSearchParams("set=judgment");
  const cases = Array.from({ length: 10 }, (_, index) => evidenceTools.map(([arm]): EvalCase => ({
    id: String(index), group: (index < 5 ? "Local" : "Adjuvant") + " judgment · " + arm,
    state: "miss", metrics: [fraction("Clinical actions", index === 1 && arm === "full-graph" ? 3 : 4, 4),
      fraction("Evidence limit", 0), fraction("Answer", 0), fraction("Sources", 0), fraction("Source roles", 0)],
  }))).flat();
  const paths = make(4, "Care pathways");
  expect(evidenceOpus([paths, anchor], "pathways")).toBe(paths);
  expect(evidenceOpus([paths, anchor], "judgment")).toBe(anchor);
  expect(html(<ModelSets run={paths} params={p} />)).toContain("Care pathways");
  const revised = make(14, "Clinical judgment · 14 cases");
  expect(evidenceOpus([revised, anchor], "judgment")).toBe(revised);
  expect(evidenceOpus([make(10, "Clinical judgment · 14 cases"), anchor], "judgment")).toBe(anchor);
  expect(evidenceOpus([anchor], "judgment")).toBe(anchor);
  expect(evidenceOpus([make(9, "Clinical judgment")], "judgment")).toBeUndefined();
  expect(evidenceBreakdown(anchor, cases, p)?.paired).toEqual({ gained: 1, lost: 0, total: 10 });
  expect(evidenceBreakdown(anchor, cases, new URLSearchParams("topic=nipple"))?.table[3]?.actions).toEqual({ correct: 19, total: 20 });
  for (const grade of ["answer", "all", "sources"]) {
    expect(evidenceBreakdown(anchor, cases, new URLSearchParams({ grade }))?.table[4]?.score.correct).toBe(0);
  }
  const missed = groupDecisions([{ run: anchor, rows: cases }], [], new URLSearchParams("outcome=clinical-miss"));
  expect(missed.map(q => q.id)).toEqual(["1"]);
  const markup = html(<AgentScores selected={anchor} rows={cases} params={p} />);
  expect(markup).toContain("39 / 40");
  expect(markup).toContain("Clinical actions");
  expect(markup).not.toMatch(/Numbers only|Unsupported numbers|Left unknown/);
  expect(html(<ModelSets run={anchor} params={p} />)).toContain("Local therapy");
  const wrongSize = cases.map((r, i) => i ? r : { ...r, metrics: [fraction("Clinical actions", 3, 3)] });
  expect(evidenceBreakdown(anchor, wrongSize, p)).toBeUndefined();
  const other = [1, 2].map(i => make(10, "Decision briefs · sample", {
    at: "2026-12-20T0" + i + ":00:00Z", cases: 20, key: "other" + i,
  }));
  expect(briefRepeats(anchor, [anchor, ...other])).toEqual([]);
});

it("links directly to an open clinical prompt and its run-specific verifier", () => {
  const run = make(14, "Clinical judgment · 14 cases", {
    key: "selected", commit: "a63f453ae85a6d8de4f985c111500b439d960259",
  });
  const item: EvalInput = { id: "adjuvant-contingency", group: "Adjuvant judgment",
    title: "Synthetic case", topic: "Which fallback survives a pathology correction?", records: ["PMID 12345"],
    rubric: ["present", "subtype", "review", "small", "boundary"].map(k => [k + " — Test [A | B]"]).concat([["trial — Trial (PMID)"]]) };
  const results: EvalCase[] = evidenceTools.map(([arm], i) => ({
    id: item.id, group: item.group + " · " + arm, state: i ? "pass" : "miss",
    detail: i ? undefined : "Decision (review)", metrics: [fraction("Clinical actions", i ? 4 : 3, 4)],
  }));
  const render = (selected: Run) => html(<ScenarioTable models={[{ run: selected, rows: results }]} inputs={[item]}
    params={new URLSearchParams("set=judgment&case=adjuvant-contingency")} />);
  const page = render(run);
  expect(page).toContain("case=adjuvant-contingency&amp;grade=actions&amp;run=selected");
  expect(page).toContain('class="ev-scenario" open=""');
  for (const text of ["Copy link", "Full prompt", "Copy prompt", "Verifier", "Missed by No tools", "Show all scenarios"]) {
    expect(page).toContain(text);
  }
  expect(page).toContain(run.commit + "/scripts/eval-agent-ablation/judgment.ts#L207-L219");
  expect(page).toContain(run.commit + "/scripts/eval-agent-ablation/decision-grader.ts");
  expect(render({ ...run, dirty: true })).not.toContain("github.com");
});

it("uses prose grading for complete patient chart runs and keeps the structured control separate", () => {
  const run = make(6, "Patient charts");
  const p = new URLSearchParams("set=charts&case=chart-one");
  expect(evidenceOpus([make(6, "Patient charts · sample"), run], "charts")).toBe(run);
  expect(evidenceOpus([run], "judgment")).toBeUndefined();
  const input = { id: "chart-one", title: "What changed?", group: "Local chart", topic: "A correction",
    rubric: [["note", "Addendum", "A corrected report."], ["check", "revision", "Read the correction"], ["source", "panel", "Consensus"]],
    records: ["PMID 12345678"] };
  const rows = evidenceTools.map(([arm], i): EvalCase => ({
    id: input.id, group: input.group + " · " + arm, state: "miss", detail: i ? "Source (panel)" : "Decision (revision)",
    metrics: [fraction("Answer", i ? 1 : 0), fraction("Sources", i ? 0 : 1)],
  }));
  const models = [{ run, rows }];
  expect(groupDecisions(models, [input], p)[0]?.byModel[0]?.map(r => r?.state)).toEqual(["miss", "pass", "pass", "pass", "pass"]);
  const page = html(<ScenarioTable models={models} inputs={[input]} params={p} />);
  for (const part of ["What changed?", "A corrected report.", "Read the correction", "Missed by No tools", "Full prompt", "Copy link", "Verifier"]) expect(page).toContain(part);
  expect(html(<ModelSets run={run} params={p} />)).toContain("set=judgment");
});

it("finds opposing link misses even if both cases fail and rejects inconsistent counts", () => {
  const result = (key: string): EvalCase => ({ id: "one", state: "miss", detail: "Decision (" + key + ")",
    metrics: [fraction("Evidence links", 1, 2)] });
  expect(linkDifference(result("link"), result("impact"))).toEqual([1, -1]);
  expect(linkDifference(result("link"), result("link, impact"))).toBeUndefined();
  expect(linkDifference(result("link"), undefined)).toBeUndefined();
});

it("keeps the two evidence links and the graph versus entities comparison paired by case", () => {
  const bank = make(8, "Complex patient charts");
  const expanded14 = make(14, "Complex patient charts · 14 cases");
  const expanded16 = make(16, "Complex patient charts · 16 cases");
  const held = make(6, "Complex holdout charts");
  const held7 = make(7, "Complex holdout charts · 7 cases");
  const params = new URLSearchParams("set=complex&grade=links");
  expect(evidenceOpus([make(6, bank.mode!), bank], "complex")).toBe(bank);
  expect(evidenceOpus([expanded14, bank], "complex")).toBe(expanded14);
  expect(evidenceOpus([expanded16, expanded14, bank], "complex")).toBe(expanded16);
  expect(evidenceOpus([make(8, expanded14.mode!), bank], "complex")).toBe(bank);
  expect(evidenceOpus([make(14, expanded16.mode!), expanded14], "complex")).toBe(expanded14);
  expect(evidenceOpus([held, bank], "holdout")).toBe(held);
  expect(evidenceOpus([held7, held, bank], "holdout")).toBe(held7);
  expect(evidenceOpus([make(6, held7.mode!), held], "holdout")).toBe(held);
  expect(evidenceOpus([held], "complex")).toBeUndefined();
  expect(evidenceOpus([bank], "charts")).toBeUndefined();
  const run = { ...bank, cases: 15 };
  const rows = [0, 1, 2].flatMap(i => evidenceTools.map(([arm]): EvalCase => ({
    id: String(i), group: (i ? "Evidence" : "Eligibility") + " chart · " + arm, state: "miss",
    metrics: [fraction("Answer", 0), fraction("Evidence links", Number(arm === (i ? "entities" : "full-graph")) + 1, 2)],
    detail: i === 2 && arm === "full-graph" ? "Chart assessment failed" : undefined,
  })));
  expect(evidenceBreakdown(run, rows, params)?.entities).toEqual({ gained: 1, lost: 1, total: 2 });
  params.set("outcome", "entities");
  const filtered = () => groupDecisions([{ run, rows }], [], params).map(q => q.id);
  expect(filtered()).toEqual(["0", "1"]);
  params.set("topic", "eligibility");
  expect(filtered()).toEqual(["0"]);
  params.set("grade", "answer");
  expect(filtered()).toEqual([]);
  expect(html(<ModelSets run={bank} params={params} />)).toContain("Holdout charts");
  expect(html(<ModelSets run={bank} params={params} />)).toContain("Original charts");
});

it("renders the live arm comparison chart, arm-pair comparator, report banner, and side-by-side case cards", () => {
  const holdoutKey = "e2db2134b1ef9d622e146b0a83ec334ef839d66d3c364fea9e1212f199deab30";
  const holdoutRun = make(2, "Complex holdout charts", { key: holdoutKey, cases: 10 });
  const caseInputs: EvalInput[] = [
    { group: "Evidence chart", id: "mcl-transplant", title: "MCL?", topic: "Does skipping transplant have the same proof?" },
    { group: "Eligibility chart", id: "pancreatic-sequence", title: "PDAC?", topic: "Does postoperative trial evidence fit?" },
  ];
  const caseRows: EvalCase[] = caseInputs.flatMap(({ id, group }, qIdx) =>
    evidenceTools.map(([arm], aIdx): EvalCase => {
      const answer = aIdx === 4 || (qIdx === 0 && aIdx === 3);
      const sources = aIdx >= 2 && !(qIdx === 1 && aIdx === 4);
      const pass = answer && sources;
      return {
        id,
        group: group + " · " + arm,
        state: pass ? "pass" : "miss",
        detail: pass ? undefined : answer ? "Source (trial)" : "Decision (impact)",
        metrics: [
          count("Tool calls", aIdx * 8),
          count("Empty lookups", aIdx ? 1 : 0),
          fraction("Answer", Number(answer)),
          fraction("Sources", Number(sources)),
          fraction("Answer fields", answer ? 5 : 3, 5),
          fraction("Clinical actions", answer ? 4 : 3, 4),
          fraction("Evidence links", aIdx >= 3 ? 2 : 1, 2),
          fraction("Evidence limit", Number(answer)),
          fraction("Source roles", sources ? 4 : 2, 4),
        ],
      };
    }),
  );
  const q = new URLSearchParams("suite=agent-ablation&set=holdout&grade=all&run=" + holdoutKey);
  const breakdown = evidenceBreakdown(holdoutRun, caseRows, q)!;
  expect(compareArms(breakdown.cases, "full-graph", "guided-graph")).toMatchObject({
    gained: 0,
    lost: 0,
    tied: 2,
    total: 2,
  });
  expect(compareArms(breakdown.cases, "bare", "guided-graph")).toMatchObject({
    gained: 1,
    lost: 0,
    tied: 1,
    total: 2,
  });

  const scoresHtml = html(<AgentScores selected={holdoutRun} rows={caseRows} params={q} />);
  expect(scoresHtml).toContain("Report #1:");
  expect(scoresHtml).toContain('href="/evals/reports/complex-charts-graph-skill"');
  expect(scoresHtml).toContain('aria-label="Grouped bar chart comparing tool arms on this run"');
  expect(scoresHtml).toContain("Calls (Empty)");
  expect(scoresHtml).toContain("Compare two arms");
  expect(scoresHtml).toContain("Decisions &amp; claims used in this run");
  expect(scoresHtml).toContain('/slices/indolent-mantle-lymphoma?kind=decision-model&amp;decision=mantle-cell-lymphoma-decision');
  expect(scoresHtml).toContain('/claims?sliceId=indolent-mantle-lymphoma&amp;claimId=iml-triangle-i-a-os');
  expect(scoresHtml).toContain('/slices/pancreatic-first?kind=decision-model&amp;decision=pancreatic-first-decision');

  const tableHtml = html(<ScenarioTable models={[{ run: holdoutRun, rows: caseRows }]} inputs={caseInputs} params={q} />);
  expect(tableHtml).toContain("Arm comparison");
  expect(tableHtml).toContain("ev-arm-matrix");
  expect(tableHtml).toContain("Reasoning checks");
  expect(tableHtml).toContain("Evidence links");
  expect(tableHtml).toContain("Reasoning passed · citation missed");
  expect(tableHtml).toContain("Pass (2)");
  expect(tableHtml).toContain("Miss (3)");
  expect(tableHtml).toContain("Explorer graph:");
  expect(tableHtml).toContain('/claims?sliceId=pancreatic-first&amp;claimId=panc-adjuvant-harm');
});
