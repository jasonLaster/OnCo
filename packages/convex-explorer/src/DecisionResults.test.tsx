import { renderToStaticMarkup as html } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AgentScores, EvalTabs, InputList, runUrl } from "./Evals";
import { ModelSets, ScenarioPrompt, ScenarioTable, groupDecisions } from "./DecisionResults";
import {
  compatibleRuns, decisionPair, decisionTopics, matchesEval, modelSuite, modelTools, scenarioGrade, scenarioRows,
  scoreScope, trend, type EvalCase, type EvalInput, type Metric, type Run, type Suite,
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
