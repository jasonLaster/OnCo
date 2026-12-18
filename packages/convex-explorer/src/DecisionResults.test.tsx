import { renderToStaticMarkup as html } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AgentScores, EvalTabs, InputList, runUrl } from "./Evals";
import { ModelSets, ScenarioPrompt, ScenarioTable, groupDecisions, toolOutcomes } from "./DecisionResults";
import {
  compatibleRuns, decisionPair, decisionTopics, matchesEval, modelSuite, modelTools, scenarioGrade, scenarioRows,
  coreRun, modelName, modelTitle, opusRun, sample, toolAudit, scoreScope, trend, type EvalCase, type EvalInput, type Metric, type Run, type Suite,
} from "./evalData";

const page = (params = "") => new URLSearchParams("suite=agent-ablation&set=decisions&" + params);
const scores = (prefix: string, value: number, total: number): Metric[] =>
  modelTools.map(([arm]) => ({ name: prefix + arm, value, total, unit: "fraction" }));
const make = (variant: string, patch: Partial<Run> = {}): Run => ({
  suite: modelSuite, key: variant, source: "command", at: "2026-12-18", status: "complete",
  variant, commit: "clean", dirty: false, exit: 0, inputs: "v1", mode: "Decision scenarios · regrade · a · v0",
  reference: "Regraded previous", cases: 64, misses: 8, metrics: [
    ...scores("", 14, 16), ...scores("Strict · ", 11, 16),
    ...scores("Nipple margin · ", 8, 8), ...scores("Strict · Nipple margin · ", 7, 8),
    ...scores("Adjuvant planning · ", 6, 8), ...scores("Strict · Adjuvant planning · ", 4, 8),
  ], ...patch,
});
const sonnet = make("Sonnet"), haiku = make("Haiku");
const core = make("Historical", { mode: undefined, inputs: undefined, source: "study" });
const inputs: EvalInput[] = [
  { group: decisionTopics.nipple, id: "timing", title: "Check the additional wait.", topic: "Might the start change?",
    records: ["PMID 33148535"], rubric: [["delay — Extra wait (weeks)"]] },
  { group: decisionTopics.adjuvant, id: "meds", title: "Compare olaparib, Trodelvy and capecitabine.",
    topic: "Three plans", records: ["NCT05633654"] },
];
const rows: EvalCase[] = inputs.flatMap(q => modelTools.map(([arm]) => ({
  group: q.group + " · " + arm, id: q.id, state: "pass" as const, title: q.topic,
  metrics: [{ name: "Tool calls", value: arm === "bare" ? 0 : 1, unit: "number" as const }],
})));
const changed = rows.map((r): EvalCase => {
  if (r.id === "timing" && r.group?.endsWith(" · bare")) return { ...r, state: "miss", detail: "Arithmetic (delay)" };
  if (r.id === "meds" && r.group?.endsWith(" · entities")) return {
    ...r, detail: "Extra text outside JSON", metrics: [...r.metrics, { name: "Strict response", unit: "fraction", total: 1, value: 0 }],
  };
  return r;
}).reverse();
const models = [{ run: sonnet, rows }, { run: haiku, rows: changed }];

describe("comparable decision runs", () => {
  it("pairs distinct complete models even with older study and sample runs in front", () => {
    const sample = make("Opus", { mode: "Decision scenarios · sample" });
    expect(decisionPair([core, sample, haiku, sonnet])).toEqual({ run: sonnet, other: haiku });
    expect(scoreScope(sonnet)).toBe("Decisions · regrade");
    expect(scoreScope(sample)).toBe("Decision sample");
    expect(scoreScope(core)).toBeUndefined();
    expect(compatibleRuns(sonnet, core)).toBe(false);
    expect(compatibleRuns(core, haiku)).toBe(false);
  });
  it("rejects unknown provenance, different inputs, malformed scores, duplicate models and incomplete runs", () => {
    const changes: Partial<Run>[] = [
      { status: "running" }, { status: "interrupted" }, { exit: 1 }, { exit: undefined }, { dirty: true }, { dirty: undefined },
      { commit: "other" }, { commit: undefined }, { inputs: "v2" }, { inputs: undefined }, { key: sonnet.key },
      { variant: "sonnet" }, { mode: "Decision scenarios" }, { mode: "Decision scenarios · regrade · b · v0" },
      { source: "modal" }, { cases: 60 }, { metrics: sonnet.metrics.slice(1) }, { metrics: scores("", 11, 16) },
      { metrics: scores("", 11, 15) }, { exclusion: { at: "2026-12-18", reason: "Test" } },
    ];
    for (const patch of changes) {
      const candidate = make("Haiku", patch);
      expect(compatibleRuns(sonnet, candidate), JSON.stringify(patch)).toBe(false);
      expect(decisionPair([candidate, sonnet]), JSON.stringify(patch)).toBeUndefined();
    }
  });
  it("keeps topic and grading links and clears them for other question sets", () => {
    const params = page("topic=nipple&grade=strict&run=Sonnet&compare=Haiku");
    const nav = html(<ModelSets run={sonnet} params={params} />);
    expect(nav).toContain('aria-label="Nipple margin" aria-current="page"');
    expect(nav).toContain("topic=adjuvant&amp;grade=strict&amp;run=Sonnet&amp;compare=Haiku");
    expect(nav).toContain('href="/evals?suite=agent-ablation&amp;set=core"');
    expect(html(<EvalTabs selected={modelSuite} params={params} />).match(/topic=nipple/g)).toHaveLength(3);
    expect(runUrl(haiku, sonnet.key, params)).toContain("grade=strict&set=decisions&topic=nipple");
    expect(runUrl(core, undefined, params)).not.toMatch(/grade|set=|topic=/);
    expect(scenarioGrade(sonnet, page("topic=bad&grade=task"))).toEqual({ dual: true, topic: "", strict: false });
  });
  it("shows eight matched topic scores or sixteen-question scores with the correct grading rule", () => {
    for (const [query, label] of [["", "14 / 16"], ["grade=strict", "11 / 16"], ["topic=nipple", "8 / 8"],
      ["topic=nipple&grade=strict", "7 / 8"], ["topic=adjuvant", "6 / 8"], ["topic=adjuvant&grade=strict", "4 / 8"]] as const) {
      const view = html(<AgentScores selected={sonnet} baseline={haiku} params={page(query)} />);
      expect(view.split("<strong>" + label + "</strong>")).toHaveLength(9);
      expect(view).toContain("Answer content");
      expect(view).not.toContain("Task allowlist");
    }
    const original = make("Haiku", { metrics: scores("", 10, 16), mode: "Decision scenarios" });
    const out = html(<AgentScores selected={original} baseline={core} params={page("grade=strict")} />);
    expect(out).toContain("10 / 16");
    expect(out).not.toMatch(/Historical|Grading rule/);
  });
  it("keeps unrelated comparisons out of a timeline", () => {
    const points = trend([sonnet, haiku, core], sonnet.metrics[0]!, sonnet);
    expect(points.filter(r => r.metric).map(r => r.run.key)).toEqual([sonnet.key]);
  });
  it("finds the type by clinical question, drug and approach", () => {
    const suite: Suite = { id: modelSuite, name: "Agent benchmark", family: "Agents", description: "", entry: "",
      count: 2, recent: [haiku, sonnet], restricted: false, version: "v", files: [], testCount: 0, inputCount: 40 };
    for (const term of ["nipple margin", "adjuvant", "clinical decision", "Trodelvy", "capecitabine", "olaparib", "simple rag"]) {
      expect(matchesEval(suite, term), term).toBe(true);
    }
  });
});

describe("decision detail", () => {
  it("aligns models by group, tool and id, even when the archive stores misses first", () => {
    const questions = groupDecisions(models, inputs, page());
    expect(questions.map(q => q.id)).toEqual(["timing", "meds"]);
    expect(questions[0]?.byModel[1]?.[0]?.detail).toBe("Arithmetic (delay)");
    expect(groupDecisions(models, inputs, page("topic=adjuvant"))[0]?.id).toBe("meds");
    expect(groupDecisions(models, inputs, page("outcome=changed")).map(q => q.id)).toEqual(["timing"]);
    expect(groupDecisions(models, inputs, page("outcome=issues&grade=strict")).map(q => q.id)).toEqual(["timing", "meds"]);
    expect(groupDecisions(models, inputs, page("outcome=changed&grade=strict"))).toHaveLength(2);
    expect(scenarioRows(changed, "Adjuvant planning", false).every(r => r.state === "pass")).toBe(true);
  });
  it("finds missed checks, prompt words, requested fields and IDs in the selected topic", () => {
    for (const term of ["arithmetic", "additional wait", "extra wait", "33148535", "Trodelvy", "nct05633654"]) {
      expect(groupDecisions(models, inputs, page("case=" + term)), term).toHaveLength(1);
    }
    expect(groupDecisions(models, inputs, page("case=Trodelvy&topic=nipple"))).toHaveLength(0);
    expect(html(<ScenarioTable models={models} inputs={inputs} params={page("case=nothing")} />)).toContain("Clear filters");
  });
  it("filters by recorded tool use without treating missing measurements as zero", () => {
    const sample = (n?: number) => [{ run: sonnet, rows: [{ ...rows[0]!,
      metrics: n === undefined ? [] : [{ name: "Tool calls", unit: "number" as const, value: n }] }] }];
    expect(groupDecisions(models, inputs, page("outcome=used"))).toHaveLength(2);
    expect(groupDecisions(models, inputs, page("outcome=unused"))).toHaveLength(0);
    expect(groupDecisions(sample(), inputs, page("outcome=unused"))).toHaveLength(0);
    expect(groupDecisions(sample(0), inputs, page("outcome=unused"))).toHaveLength(1);
    expect(groupDecisions(sample(2), inputs, page("outcome=used"))).toHaveLength(1);
  });
  it("pins share links to the selected reports and opens the linked scenario with its full criterion", () => {
    const table = (q: string) => html(<ScenarioTable models={models} inputs={inputs} params={page(q)} />);
    const view = table("grade=strict&topic=nipple");
    expect(view).toContain('case=timing&amp;grade=strict&amp;run=Sonnet&amp;compare=Haiku');
    expect(view).toContain('class="ev-miss">Missed · </strong>delay — Extra wait');
    const linked = table("topic=nipple&case=timing");
    expect(linked).toContain('class="ev-scenario" open=""');
    expect(linked).toContain("Show all scenarios");
    expect(linked).not.toContain("Three plans");
    expect(html(<AgentScores selected={sonnet} />)).toContain('href="#eval-cases"');
  });
  it("shows versioned questions, study links, tool counts and criterion names without fabricating missing data", () => {
    const view = html(<ScenarioTable models={models} inputs={inputs} params={page()} />);
    expect(view).toContain("3 / 4");
    expect(view).toContain("Arithmetic (delay)");
    expect(view).toContain("1 tool call");
    expect(view).toContain("0 tool calls");
    expect(view).toContain("https://pubmed.ncbi.nlm.nih.gov/33148535/");
    expect(view).toContain("https://clinicaltrials.gov/study/NCT05633654");
    expect(view).toContain("Synthetic exercise");
    expect(html(<ScenarioPrompt input={{ ...inputs[0]!, records: ["javascript:bad", "PMID 12?id"] }} />)).not.toContain("href=");
    expect(html(<InputList rows={inputs} version="v1" params={page("group=Nipple+margin")} />)).toContain("Extra wait");
    const absent = html(<ScenarioTable models={[{ run: sonnet, rows: rows.slice(0, 1) }]} inputs={[]} params={page()} />);
    expect(absent).toContain("no published question");
    expect(absent).toContain("1 / 1");
    expect(absent).not.toContain("Models differ");
  });
});

describe("one model across tools", () => {
  const opus = make("Opus", { mode: "Decision scenarios", reference: undefined, cases: 8, metrics: [
    ...scores("", 2, 2), ...scores("Strict · ", 2, 2),
  ] });
  const original = make("opus", { mode: undefined, cases: 96, reference: undefined, metrics: scores("Task allowlist · ", 10, 24) });

  it("opens Opus alone even behind a newer pair and skips broken or partial runs", () => {
    expect(opusRun([sonnet, haiku, original, opus], false)).toBe(opus);
    expect(opusRun([sonnet, haiku, opus, original], true)).toBe(original);
    expect(opusRun([sonnet, haiku, original], false)).toBeUndefined();
    for (const patch of [{ dirty: true }, { status: "running" as const }, { source: "study" as const, mode: undefined },
      { exit: 1 }, { variant: "Opus preview" }, { mode: "Decision scenarios · sample" }, { inputs: undefined },
      { exclusion: { at: "", reason: "duplicate" } }, { metrics: scores("", 3, 2) },
      { metrics: [...opus.metrics, ...scores("", 2, 2)] },
      { metrics: [...opus.metrics, { name: "bare errors", unit: "number" as const, value: 1 }] }]) {
      expect(opusRun([{ ...opus, ...patch }, opus], false)).toBe(opus);
    }
    const small = { ...original, mode: "Original benchmark · sample" };
    expect(sample(small)).toBe(true);
    expect(opusRun([small, { ...original, cases: 8, metrics: scores("Task allowlist · ", 2, 2) }], true)).toBeUndefined();
    expect(compatibleRuns(original, core)).toBe(false);
    expect(compatibleRuns(original, opus)).toBe(false);
    expect(compatibleRuns(original, { ...original, key: "b", variant: "Sonnet" })).toBe(true);
  });

  it("matches question IDs through shuffled results and separates new passes, new misses and use", () => {
    const varied = changed.map(item => item.id === "meds" && item.group?.endsWith("full-graph") ?
      { ...item, state: "miss" as const } : item);
    const data = [{ run: opus, rows: varied }];
    const all = toolOutcomes(opus, varied, page("outcome=issues&case=timing"));
    expect(all?.[3]).toEqual({ total: 2, used: 2, gained: 1, lost: 1 });
    expect(toolOutcomes(opus, varied, page("topic=nipple"))?.[3]).toEqual({ total: 1, used: 1, gained: 1, lost: 0 });
    expect(toolOutcomes(opus, varied, page("grade=strict"))?.[2]?.lost).toBe(1);
    expect(toolOutcomes(opus, varied.slice(1), page())).toBeUndefined();
    expect(toolOutcomes(opus, [...varied.slice(1), varied[1]!], page())).toBeUndefined();
    expect(toolOutcomes(opus, varied.map(r => ({ ...r, metrics: [] })), page())?.[1]?.used).toBeUndefined();
    for (const [key, expected] of Object.entries({ tools: ["timing", "meds"], gained: ["timing"], lost: ["meds"],
      rag: ["meds"], entities: ["meds"] })) {
      expect(groupDecisions(data, inputs, page("outcome=" + key)).map(q => q.id)).toEqual(expected);
    }
    const table = html(<ScenarioTable models={data} inputs={inputs} params={page()} />);
    expect(table).toContain("Opus by tool set");
    expect(table).toContain("OnCo graph · Miss");
    expect(table).not.toMatch(/Sonnet|Haiku|Models differ/);
    const view = html(<AgentScores selected={opus} rows={varied} />);
    expect(view).toContain("1 new passes, 1 new misses");
    expect(view).toContain("Used tools");
  });

  it("keeps derived tool logs linked to the originating run and separates genuinely missing counts", () => {
    const key = "a".repeat(64), retry = "b".repeat(64);
    const audit: Run = { ...opus, source: "study", exit: undefined, mode: "Decision scenarios · tool audit",
      variant: "Opus · 5.5", reference: "Tool audit " + key };
    expect(toolAudit(audit)).toEqual({ original: key, retry: undefined });
    expect(opusRun([audit, opus], false)).toBe(audit);
    expect(opusRun([{ ...audit, reference: "Tool audit bad" }], false)).toBeUndefined();
    expect(opusRun([{ ...audit, reference: "Tool audit " + key + " " + key }], false)).toBeUndefined();
    expect(modelTitle(audit)).toBe("Opus 5.5");
    expect(compatibleRuns(audit, { ...opus, variant: "Sonnet", key: "other" })).toBe(true);
    expect(compatibleRuns(audit, opus)).toBe(false);
    const study: Run = { ...original, source: "study", exit: undefined, mode: "Original benchmark · tool audit",
      variant: "Opus · 5.5", reference: "Tool audit " + key + " " + retry };
    expect(toolAudit(study)?.retry).toBe(retry);
    expect(opusRun([study, original], true)).toBe(study);
    expect(compatibleRuns(study, audit)).toBe(false);
    expect(decisionPair([original, { ...original, variant: "Sonnet", key: "other" }])).toBeUndefined();

    const logged = rows.map(r => !r.group?.endsWith("full-graph") ? r : { ...r,
      metrics: [...r.metrics, { name: "Graph-only calls", unit: "number" as const, value: r.id === "meds" ? 1 : 0 }] });
    const data = [{ run: audit, rows: logged }];
    expect(toolOutcomes(audit, logged, page())?.[3]?.graphUsed).toBe(1);
    expect(toolOutcomes(audit, logged, page("topic=nipple"))?.[3]?.graphUsed).toBe(0);
    expect(toolOutcomes(audit, rows, page())?.[3]?.graphUsed).toBeUndefined();
    expect(groupDecisions(data, inputs, page("outcome=graph")).map(q => q.id)).toEqual(["meds"]);
    expect(html(<AgentScores selected={audit} rows={logged} />)).toContain("1 of 2 answers");
    expect(html(<AgentScores selected={opus} rows={rows} />)).not.toContain("tools unique");
    expect(html(<ScenarioTable models={data} inputs={inputs} params={page()} />)).toContain("1 graph-only");
  });

  it("switches a single set of original answers between registry and task citation rules", () => {
    const strict = scores("Task allowlist · ", 1, 1);
    strict[3]!.value = 0;
    const rich = { ...original, cases: 4, metrics: [...scores("", 1, 1), ...strict] };
    const block = modelTools.map(([arm], i): EvalCase => ({
      group: arm, id: "a", state: "pass", title: "A",
      metrics: [{ name: "Task citation", unit: "fraction", value: i === 3 ? 0 : 1, total: 1 }],
    }));
    const params = new URLSearchParams("set=core&grade=task");
    const data = [{ run: rich, rows: block }];
    const corpus = new URLSearchParams("set=core");
    expect(toolOutcomes(rich, block, corpus)?.[3]?.checks).toEqual([1, 1, 1, 1]);
    expect(toolOutcomes(rich, block, params)?.[3]).toMatchObject({ gained: 0, lost: 1, checks: [1, 1, 1, 0] });
    expect(groupDecisions(data, [], new URLSearchParams("outcome=citationPass"))).toHaveLength(0);
    expect(groupDecisions(data, [], new URLSearchParams("grade=task&outcome=citationPass"))).toHaveLength(1);
    const taskPage = html(<ScenarioTable models={data} inputs={[]} params={params} />);
    expect(taskPage).toContain("Citation outside task list");
    expect(taskPage).toContain("case=a&amp;grade=task");
    const view = html(<AgentScores selected={rich} rows={block} params={corpus} />);
    expect(view).toContain("Corpus citations");
    expect(view).toContain("Passes by criterion");
    expect(view).toContain("1 / 1");
    expect(html(<AgentScores selected={rich} rows={block} params={params} taskGrade />)).toContain("0 / 1");
    expect(block[3]?.state).toBe("pass");
  });

  it("displays the original Opus run using its actual task citation rule and question groups", () => {
    expect(coreRun(original)).toBe(true);
    expect(modelName(original)).toBe("Opus");
    const view = html(<AgentScores selected={original} />);
    expect(view.split("<strong>10 / 24</strong>")).toHaveLength(5);
    expect(view).not.toMatch(/Corpus citations|Grading rule|Synthetic/);
    const single = rows.slice(0, 4).map(r => ({ ...r, group: r.group!.split(" · ")[1] }));
    const task = [{ id: "timing", title: "An original question", group: "overlap" }];
    const bank = [{ run: original, rows: single }];
    const data = groupDecisions(bank, task, page("topic=nipple"))[0]!;
    expect(data.byModel[0]).toEqual(single);
    expect(data.topic).toBe("overlap");
    const result = html(<ScenarioTable models={bank} inputs={task} params={page()} />);
    expect(result).toContain("An original question");
    expect(result).toContain("set=core");
    expect(result).not.toContain("Synthetic exercise");
  });
});
