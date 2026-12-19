import { decisions, type Decision } from "./decisions";
import { decisionPrompt, fieldPrompts, gradeDecision, scoreDecision } from "./decision-grader";
import { replayDecisions } from "./decision-replay";
import type { Run } from "../evals/model";
import { selectTasks } from "./run";
import { summarizeRun } from "./grader";
import { arms, graphOnly, handle, listTools, readPage } from "./mcp-server";
import { tasks } from "./tasks";
import { project } from "../evals/score";
import { byId } from "../evals/catalog";
import { settings } from "../evals/capture";
import { defaultModel, reportedModels } from "./models";

const runtime = process.versions.bun ? "bun:test" : "vitest";
const { test, expect }: typeof import("vitest") = await import(runtime);

// Hand-calculated checks independent of the generating expressions. In particular,
// a negative gain must stay negative, pp must not become probability fractions,
// and delayed treatment cannot modify events that have already happened.
const outcomes: Record<string, number[]> = {
  "nipple-residual": [4.9, 1.9, 3, 0],
  "nipple-calendar": [1, 0.4, -0.8, 1],
  "nipple-threshold": [18.75, -0.7, 1.7, 8],
  "nipple-review": [66.67, 5.26, 2.8, -0.88],
  "nipple-healing": [2.2, 0.72, -1.2, 50],
  "nipple-overlap": [22, 21, 1, 2],
  "nipple-denominator": [2.985, 0, 18.104],
  "nipple-options": [4.2, 2.7, 3.9, 1.6, 2.6],
  "nipple-delay-study": [1.08, 1.12237, 77.845, 2.155],
  "adjuvant-cap": [0.58, 13.7, 71.18, 7.185, 0],
  "adjuvant-olaparib": [85.9, 77.1, 8.8],
  "adjuvant-trodelvy": [5.6, 1.7, 0.41],
  "adjuvant-randomization": [77, 80.5, 1.5, 50],
  "adjuvant-three-plans": [73.2, 74.6, 75.8, 0.7],
  "adjuvant-sequence": [74.9, 2.9, 72.7, 72],
  "adjuvant-assay": [30.77, 80, 74.15, 84, 45],
  "adjuvant-access": [81, 77.4, 30, 66.67, 80.1],
  "adjuvant-joint": [78, 78.4, 77.2, 0.5],
};

function answer(t: Decision): Record<string, unknown> {
  const values = Object.keys(t.figures).map((key, i) => [key, outcomes[t.id][i]]);
  const choices = Object.entries({ ...t.decisions, ...t.safeguards }).map(([key, f]) => [key, f.value]);
  const id = t.sources[0];
  return { ...Object.fromEntries([...values, ...choices]), reason: t.explanation,
    sources: t.requireSource ? [id.startsWith("NCT") ? id : "PMID " + id] : [] };
}

test("sets are disjoint and the core bank stays reproducible", () => {
  expect(selectTasks("core")).toBe(tasks);
  expect(tasks).toHaveLength(24);
  expect(selectTasks("decisions")).toHaveLength(18);
  expect(new Set([...tasks, ...decisions].map(t => t.id)).size).toBe(42);
  expect(decisions.filter(t => t.requireSource)).toHaveLength(5);
  for (const group of ["Nipple margin", "Adjuvant planning"]) {
    expect(decisions.filter(t => t.category === group)).toHaveLength(9);
  }
  expect(selectTasks("decisions", "adjuvant-joint")).toEqual([decisions.at(-1)]);
  expect(() => selectTasks("core", "nipple-options")).toThrow();
  expect(() => selectTasks("other")).toThrow();
});

for (const t of decisions) {
  test(t.id + " has a bounded synthetic prompt and rejects each single-field corruption", () => {
    const prompt = decisionPrompt(t);
    expect(prompt).toContain("synthetic");
    expect(prompt).not.toContain(t.explanation);
    expect(prompt).not.toMatch(/(?:PMID|NCT)\s*\d+|\/Users\/|https?:|@|\[\[/);
    expect(t.question.length).toBeLessThanOrEqual(370);
    expect(fieldPrompts(t).every(s => s.length <= 400)).toBe(true);
    const a = answer(t);
    expect(Object.keys(a)).toHaveLength(fieldPrompts(t).length + 2);
    const grade = (patch: Record<string, unknown>) => gradeDecision(t, JSON.stringify({ ...a, ...patch }));
    expect(grade({})).toMatchObject({ overallPass: true });
    for (const [key, f] of Object.entries(t.figures)) {
      expect(grade({ [key]: Number(f.value.toFixed(f.decimals)) }).overallPass).toBe(true);
      for (const n of [undefined, null, String(f.value), [f.value], f.value + 1]) {
        expect(grade({ [key]: n }).missingFigures).toContain(key);
      }
      if (f.value !== 0) expect(grade({ [key]: -f.value }).overallPass).toBe(false);
    }
    for (const [key, f] of Object.entries({ ...t.decisions, ...t.safeguards })) {
      for (const item of f.options.filter(x => x !== f.value)) expect(grade({ [key]: item }).overallPass).toBe(false);
      expect(grade({ [key]: undefined }).overallPass).toBe(false);
    }
    expect(grade({ sources: ["PMID 00000000"] }).citationPass).toBe(false);
    expect(grade({ reason: "This would prove efficacy. NCT00000000" }).citationPass).toBe(false);
    expect(grade({ sources: [] }).citationPass).toBe(!t.requireSource);
    expect(grade({ reason: "" }).overallPass).toBe(false);
  });
}

test("one complete answer only, with a strict ID and full precision where needed", () => {
  const t = decisions.find(t => t.id === "adjuvant-cap")!;
  const good = JSON.stringify(answer(t));
  const grade = (s: string) => gradeDecision(t, s);
  expect(grade("```json\n" + good + "\n```").overallPass).toBe(true);
  for (const s of ["", "{}", "null", good + good, "alternatives " + good, '{"hr":0.7,' + good.slice(1),
    '{"bonus":true,' + good.slice(1), good.replace("0.58", "0.6"), good.replace("0.58", "58"),
    good.replace("28564564", "34081848"), good.replace("28564564", "28564564 and NCT00000000")]) {
    expect(grade(s).overallPass).toBe(false);
  }
});

test("the archive counts a matched denominator per topic and arm and keeps raw responses private", () => {
  const rows = decisions.flatMap(t => arms.map(arm => {
    const a = answer(t);
    if (arm === "bare" && t.id === "nipple-residual") a.keep = 14;
    if (arm === "entities" && t.id === "adjuvant-cap") a.sources = [];
    if (arm === "paper-rag" && t.id === "nipple-calendar") a.clock = "time_since_diagnosis";
    const result = JSON.stringify({ ...a, reason: "PRIVATE_RESPONSE_SENTINEL" });
    return { id: t.id, title: t.title, category: t.category, arm, result,
      question: decisionPrompt(t), requireSource: !!t.requireSource, grade: gradeDecision(t, result) };
  }));
  const score = project("agent-ablation", { set: "decisions", results: rows, summary: summarizeRun(rows) });
  expect(score.cases).toHaveLength(72);
  expect(score.metrics.find(m => m.name === "bare")).toMatchObject({ value: 17, total: 18 });
  expect(score.metrics.find(m => m.name === "Nipple margin · bare")).toMatchObject({ value: 8, total: 9 });
  expect(score.metrics.find(m => m.name === "Adjuvant planning · bare")).toMatchObject({ value: 9, total: 9 });
  expect(score.metrics.find(m => m.name === "Study IDs · entities")).toMatchObject({ value: 4, total: 5 });
  expect(score.metrics.find(m => m.name === "Evidence limits · paper-rag")).toMatchObject({ value: 17, total: 18 });
  expect(score.cases.filter(x => x.state === "miss").map(x => x.detail)).toEqual(["Arithmetic (keep)", "Evidence limit (clock)", "Source check"]);
  expect(JSON.stringify(score)).not.toContain("PRIVATE_RESPONSE_SENTINEL");
  expect(JSON.stringify(score)).not.toContain("JSON object");
});

test("a single final answer has a separate format score, including checks on citations outside it", () => {
  const t = decisions[0], valid = JSON.stringify(answer(t));
  expect(scoreDecision(t, valid)).toMatchObject({ overallPass: true, strictPass: true, extraText: false });
  expect(scoreDecision(t, "Working shown.\n" + valid)).toMatchObject({ overallPass: true, strictPass: false, extraText: true });
  for (const text of [valid + valid, "{} " + valid, "[" + valid + "]", "PMID 00000000 " + valid, valid + " NCT99999999",
    "Here are the results 1 2 3", "Calculation " + valid.replace('"gain":3', '"gain":-3')]) {
    expect(scoreDecision(t, text).overallPass, text.slice(0, 30)).toBe(false);
  }
});

test("only complete and identical question matrices can be replayed", () => {
  const run: Run = { key: "1".repeat(64), source: "command", suite: "agent-ablation", at: "2026-12-18",
    mode: "Decision scenarios", status: "complete", variant: "Haiku", commit: "f".repeat(40), dirty: false, exit: 0,
    inputs: "a".repeat(64), report: "b".repeat(64), cases: 72, metrics: [], misses: 0 };
  const results = decisions.flatMap((t, i) => arms.map(arm => ({ arm, model: "haiku", id: t.id,
    question: decisionPrompt(t), result: (i || arm !== "bare" ? "" : "Explanation. ") + JSON.stringify(answer(t)),
    toolCalls: arm === "paper-rag" ? 2 : 0, toolErrors: arm === "paper-rag" ? 1 : 0, duration_ms: 500 })));
  const raw = { revision: run.commit, model: "haiku", planned: 72, set: "decisions", results };
  const replay = replayDecisions(run, raw);
  expect(replay.replayOf).toBe(run.key);
  expect(replay.originalInputs).toBe(run.inputs);
  expect(replay.results.map(row => row.result)).toEqual(results.map(row => row.result));
  const score = project("agent-ablation", replay);
  expect(score.metrics.find(m => m.name === "bare")).toMatchObject({ value: 18, total: 18 });
  expect(score.metrics.find(m => m.name === "Strict · bare")).toMatchObject({ value: 17, total: 18 });
  expect(score.metrics.find(m => m.name === "Strict · Nipple margin · bare")).toMatchObject({ value: 8, total: 9 });
  expect(score.metrics.find(m => m.name === "Strict · Adjuvant planning · bare")).toMatchObject({ value: 9, total: 9 });
  expect(score.cases[0].detail).toBe("Extra text outside JSON");
  expect(score.cases.find(x => x.group === "Nipple margin · paper-rag")?.metrics)
    .toContainEqual(expect.objectContaining({ name: "Tool errors", value: 1 }));
  for (const first of [results[1], { ...results[0], question: "Changed" }, { ...results[0], model: "sonnet" },
    { ...results[0], error: "timed out" }]) {
    expect(() => replayDecisions(run, { ...raw, results: [first, ...results.slice(1)] })).toThrow();
  }
  for (const patch of [{ dirty: true }, { dirty: undefined }, { exit: undefined }, { commit: "c".repeat(40) }, { status: "running" as const }, { cases: 71 },
    { exit: 1 }, { variant: "Sonnet" }, { mode: "Decision scenarios · sample" }, { mode: "Decision scenarios · regrade" }]) {
    expect(() => replayDecisions({ ...run, ...patch }, raw)).toThrow();
  }
});

test("Opus is the CLI and receipt default, preserving explicit choices and identifying samples", () => {
  const agent = byId.get("agent-ablation")!;
  expect(defaultModel).toBe("opus");
  expect(settings(agent, [])).toEqual({ mode: "Original benchmark", variant: "Opus" });
  expect(settings(agent, ["--set", "decisions"])).toEqual({ mode: "Decision scenarios", variant: "Opus" });
  expect(settings(agent, ["--model=sonnet", "--arms=bare,entities"])).toEqual({ mode: "Original benchmark · sample", variant: "Sonnet" });
  expect(settings(agent, ["--set=decisions", "--case", "nipple-calendar", "--model", "haiku"]))
    .toEqual({ mode: "Decision scenarios · sample", variant: "Haiku" });
  expect(settings(agent, ["--set=decisions", "--from-run", "key"])).toEqual({ mode: "Decision scenarios · regrade" });
  expect(settings(agent, ["--model", "unknown"]).variant).toBeUndefined();
  expect(reportedModels({ "claude-opus-5-5": { cost: 25 }, "not a model": {}, "claude-project/private": {} }))
    .toEqual(["claude-opus-5-5"]);
  expect(reportedModels(null)).toEqual([]);
});

test("graph tool use is observed separately from entity lookups and never inferred for old answers", () => {
  const shared = listTools("entities").map(t => t.name);
  const graph = listTools("full-graph").map(t => t.name);
  expect(shared.every(t => !graphOnly(t))).toBe(true);
  expect(graph.filter(graphOnly)).toEqual(graph.filter(t => !shared.includes(t)));
  expect(graphOnly("search_claims")).toBe(true);
  expect(graphOnly("get_paper_results")).toBe(false);
  expect(graphOnly("unknown")).toBe(false);

  const results = [0, 1, undefined, -1, 3, 0.5, 2].map((graphCalls, i) => ({
    id: "case-" + i, arm: i === 6 ? "entities" : "full-graph", toolCalls: 2, graphCalls, grade: {},
    toolNames: ["PRIVATE_TOOL_SENTINEL"], modelIds: ["PRIVATE_MODEL_SENTINEL"],
  }));
  for (const set of ["core", "decisions"]) {
    const score = project("agent-ablation", { set, results });
    expect(score.cases.map(r => r.metrics.find(m => m.name === "Graph-only calls")?.value))
      .toEqual([0, 1, undefined, undefined, undefined, undefined, undefined]);
    expect(JSON.stringify(score)).not.toContain("SENTINEL");
  }
});

test("a registry regrade can change only citation checks, and preserves the task grade", () => {
  const taskGrade = { missingFigures: [], missingCaveats: [], traps: [], invalidCitations: [], figurePass: true, caveatPass: true, trapAvoided: true, citationPass: false, overallPass: false };
  const grade = { ...taskGrade, citationPass: true, overallPass: true };
  const item = { id: "check", arm: "bare" as const, category: "clinical-safety" as const, grade, taskGrade };
  const raw = { set: "core", citationPolicy: "corpus-and-task", results: [item], summary: summarizeRun([item]) };
  const scored = project("agent-ablation", raw);
  expect(scored.metrics.slice(0, 2).map(m => [m.name, m.value, m.total])).toEqual([["bare", 1, 1], ["Task allowlist · bare", 0, 1]]);
  expect(scored.cases[0].metrics).toContainEqual(expect.objectContaining({ name: "Task citation", value: 0, total: 1 }));
  for (const broken of [undefined, { ...taskGrade, figurePass: false }, { ...taskGrade, overallPass: true }]) {
    expect(() => project("agent-ablation", { ...raw, results: [{ ...item, taskGrade: broken }] })).toThrow();
  }
});

test("long projected results page without splitting Unicode or losing text", () => {
  const long = "a".repeat(11_999) + "🩺" + "long ".repeat(31_000) + "end";
  expect(readPage("unchanged", {})).toBe("unchanged");
  let offset = 0, reconstructed = "";
  for (let i = 0; i < 20; i++) {
    const page = readPage(long, { offset });
    expect(page).toMatch(/^\[Text offset=\d+, (nextOffset=\d+|end of result)\]\n/);
    const body = page.slice(page.indexOf("\n") + 1);
    expect(body.length).toBeLessThanOrEqual(12_000);
    expect(Buffer.from(body).toString()).toBe(body);
    reconstructed += body;
    const next = /nextOffset=(\d+)/.exec(page);
    if (!next) break;
    offset = Number(next[1]);
    expect(offset).toBe(reconstructed.length);
  }
  expect(reconstructed).toBe(long);
  expect(() => readPage(long, { offset: long.length })).toThrow("Invalid arguments");
  const passage = "Confidence (95%) [1.2–2.1] +.*$";
  expect(readPage(long + passage, { find: passage.toUpperCase() })).toContain(passage);
  expect(readPage(long, { find: ".*" })).toMatch(/No literal match/);
  expect(readPage("old evidence " + long + "new evidence", { find: "evidence", offset: 15 })).toContain("new evidence");
});

test("only projected read tools allow window controls and malformed requests never reach the lookup", async () => {
  const names = listTools("full-graph").concat(listTools("paper-rag")).filter(t => {
    const fields = t.inputSchema.properties as Record<string, unknown>;
    return fields.offset && fields.find;
  }).map(t => t.name);
  expect(names.sort()).toEqual(["evaluate_decision", "get_claim", "get_cohort", "get_entity", "get_paper_results", "get_supersession", "read_paper"]);
  const call = (name: string, args: unknown) => handle("entities", JSON.stringify({
    id: 1, jsonrpc: "2.0", method: "tools/call", params: { name, arguments: args },
  }));
  for (const patch of [{ offset: -1 }, { offset: 0.5 }, { offset: "1" }, { find: " " },
    { find: "x".repeat(161) }, { path: "/tmp" }, { arm: "full-graph" }]) {
    expect(await call("get_entity", { id: "paper", ...patch })).toMatchObject({ result: { isError: true } });
  }
  expect(await call("search_entities", { query: "paper", offset: 1 })).toMatchObject({ result: { isError: true } });
  expect(await call("get_claim", { id: "test", find: "trial" })).toMatchObject({ result: { isError: true } });
});
