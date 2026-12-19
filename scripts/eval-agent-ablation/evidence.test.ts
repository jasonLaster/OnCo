import { available, conditions, permission, researchLimit, schedule, systemPrompt, toolAudit } from "./conditions";
import { evidence } from "./evidence";
import { research } from "./research";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { decisions } from "./decisions";
import { tasks } from "./tasks";
import { decisionPrompt, fieldPrompts, scoreDecision } from "./decision-grader";
import { summarizeRun } from "./grader";
import { arms, handle, listTools, lookupBudget } from "./mcp-server";
import { cliArgs, selectTasks } from "./run";
import { project } from "../evals/score";
import { settings } from "../evals/capture";
import { byId } from "../evals/catalog";

const runtime = process.versions.bun ? "bun:test" : "vitest";
const { test, expect }: typeof import("vitest") = await import(runtime);

// Independent rounded reference calculations. A fixture typo should not
// silently update both the expected answer and its positive control.
const numeric: Record<string, number[]> = {
  "research-frozen": [60, 8, 7, 0, 13.46, 1, 4, 2.3],
  "research-review": [0.7, 1.73, 1.72, 0.72, 0.28, 1303, 0.4],
  "research-threshold": [11.2, 3.1, 7, 32, 22.22, 94.74],
  "research-discordance": [-11, -3, 1.74, 1.36, 0.005, 0.004, 1.128],
  "research-reconstruction": [-2, 422, 403, -2.1, 6.5, 3.5, 1.2, 5.634],
  "research-prevention": [21.8, 22.1, 0, 34, 5.32, 5.13, 1.9],
  "research-overlap": [0.638, 0.774, 0.713, 23, 290, 52, 76],
  "research-radiation": [2, 11, 19.18, 8.42, 5, 10],
  "research-risk": [2, 20, 14.6, 13.1, 54.9, 27.5, 3.379],
  "research-assays": [0.82, 0.19, 0.9, 0.44, 0.82, 0.33, 2],
  "research-surveillance": [25, 44, 7, 71.88, 3.11, 9, 0],
  "research-transport": [0.52, 0.713, 0.51, 79.31, 80.09, 77.53, 45.21],
  "margin-cohorts": [310, 319, 1.9, 11, 3.5], "margin-distance": [495, 1.8, 2.3, 171, 6.7],
  "margin-decade": [391, 302, 22, 1.9], "margin-randomization": [0],
  "margin-clock": [1.09, 1.54, 2, 0.78], "margin-reconstruction": [2.225, 5.634, 10.31, 24.88],
  "margin-selection": [3.185, 3.175, 1], "margin-reversal": [0.65, -1.15, 36.11, 80.56],
  "drug-comparator": [308, 7, 13.7, 0.58], "drug-updates": [0.68, 0.72, 4.4, 4.3],
  "drug-backbone": [2.8, 3.4, 0.62, 0.65], "drug-allocation": [90, 400, 200],
  "drug-maintenance": [9.8, 11.5, 0.61, 0.33], "drug-residual": [0.52, 1.24, 16.67, -6.92, 0.58],
  "drug-three-way": [74.55, 76.09, 73.45, 38.65], "drug-screening": [81.5, 77.7, 30, 63.16],
};

function answer(t: typeof evidence[number]) {
  const fields: Record<string, unknown> = { reason: "Private fixture explanation" };
  for (const [i, key] of Object.keys(t.figures).entries()) fields[key] = numeric[t.id][i];
  for (const [k, c] of Object.entries({ ...t.decisions, ...t.safeguards })) fields[k] = c.value;
  for (const [k, { id }] of Object.entries(t.references)) fields[k] = id.startsWith("NCT") ? id : "PMID " + id;
  return fields;
}

test("the fifth condition gets exactly the same MCP boundary, user prompt and model", () => {
  expect(available("core")).toEqual(arms);
  expect(available("decisions")).toEqual(arms);
  expect(available("evidence")).toEqual([...arms, "guided-graph"]);
  expect(selectTasks("evidence")).toBe(evidence);
  const question = decisionPrompt(evidence[0]);
  const run = conditions.map(c => cliArgs(c, "opus", "calls", question));
  const baseline = run[3].indexOf("--system-prompt") + 1;
  expect(run[4].filter((_, i) => i !== baseline)).toEqual(run[3].filter((_, i) => i !== baseline));
  expect(run.slice(0, 4).map(r => r[baseline])).toEqual(arms.map(() => systemPrompt("bare")));
  expect(run[4][baseline]).toContain(systemPrompt("full-graph"));
  expect(run[4][baseline]).toContain("get_claim");
  expect(run[4][baseline]).not.toMatch(/(?:NCT|PMID)\s*\d+|[0-9]{6}|nipple|submission|grader|olaparib/i);
  expect(listTools(permission("guided-graph"))).toEqual(listTools("full-graph"));
  expect(run.every(r => r.at(-1) === question)).toBe(true);
  const jobs = schedule(evidence, [...conditions], true);
  expect(new Set(jobs.map(j => j.task.id + j.arm)).size).toBe(80);
  expect(jobs.slice(0, 25).filter((_, i) => i % 5 === 0).map(j => j.arm)).toEqual(conditions);
});

test("a scientific check has no dependency on tool activity", () => {
  const call = (tool: string, found = true, isError = false) => ({ tool, found, isError, resultBytes: 12 });
  const calls = [call("search_claims"), call("get_claim", false), call("get_cohort", false, true),
    call("get_claim"), call("get_supersession"), call("get_entity"), call("evaluate_decision"),
    { ...call("evaluate_decision"), args: { patientSituation: {} } }];
  for (const side of ["full-graph", "guided-graph"] as const) {
    expect(toolAudit(side, calls)).toMatchObject({ graphReads: 3, graphCalls: 7, toolCalls: 8, toolErrors: 1, emptyLookups: 1 });
    expect(toolAudit(side, [])).toMatchObject({ graphCalls: 0, graphReads: 0 });
  }
  expect(toolAudit("entities", calls).graphReads).toBeUndefined();
});

test("version, sample detection and question independence", () => {
  expect(new Set([...tasks, ...decisions, ...evidence, ...research].map(t => t.id)).size).toBe(70);
  const suite = byId.get("agent-ablation")!;
  expect(suite.files).toContain(".claude/skills/use-onco-graph/SKILL.md");
  expect(settings(suite, ["--set=evidence"])).toEqual({ variant: "Opus", mode: "Evidence challenge" });
  for (const args of [["--case=margin-clock"], ["--limit", "16"], ["--arms", arms.join(",")], ["--arms=guided-graph"]]) {
    expect(settings(suite, ["--set", "evidence", ...args]).mode).toBe("Evidence challenge · sample");
  }
});

for (const t of [...evidence, ...research]) test("evidence roles and answer fields · " + t.id, () => {
  const prompt = decisionPrompt(t);
  expect(t.question.length).toBeLessThanOrEqual(370);
  expect(prompt).not.toContain(t.explanation);
  expect(prompt).not.toMatch(/(?:PMID|NCT)\s*\d+|\/Users\/|https?:|@|\[\[/);
  expect(t.sources.length).toBeGreaterThan(0);
  expect(new Set(t.sources).size).toBe(t.sources.length);
  for (const id of t.sources) expect(prompt).not.toContain(id);
  const valid = answer(t);
  expect(fieldPrompts(t).length).toBe(Object.keys(valid).length - 1);
  const grade = (x: object) => scoreDecision(t, JSON.stringify(x));
  expect(grade(valid)).toMatchObject({ overallPass: true, answerPass: true, strictPass: true, citationPass: true });
  for (const k of Object.keys(valid)) expect(grade({ ...valid, [k]: null }).overallPass).toBe(false);
  const [a, b] = Object.keys(t.references);
  const switched = { ...valid, [a]: b ? valid[b] : "PMID 1234" };
  expect(grade(switched)).toMatchObject({ overallPass: false, answerPass: true, missingReferences: [a], citationPass: false });
  expect(grade({ ...valid, [a]: valid[a] + ", PMID 1234" }).citationPass).toBe(false);
  expect(grade({ ...valid, reason: "Another ID PMID 99999999" }).overallPass).toBe(false);
  expect(scoreDecision(t, JSON.stringify(valid) + JSON.stringify(valid)).overallPass).toBe(false);
  expect(scoreDecision(t, JSON.stringify(valid).replace("{", '{"reason":"another response",')).overallPass).toBe(false);
});

test("paired grades, tool reads and source-only misses survive the public projection", () => {
  const rows = evidence.flatMap(t => conditions.map(arm => {
    const a = answer(t), first = Object.keys(t.references)[0];
    if (arm === "full-graph") a[first] = "PMID 99999999";
    if (arm === "entities") a[Object.keys(t.figures)[0]] = -400;
    const result = JSON.stringify(a);
    return { arm, id: t.id, title: t.title, category: t.category, requireSource: true, result,
      ...toolAudit(arm, []), grade: scoreDecision(t, result) };
  }));
  const summary = summarizeRun(rows);
  expect(summary.deltas.at(-1)).toEqual({ label: "E - D", difference: 16, paired: 16 });
  const score = project("agent-ablation", { set: "evidence", results: rows, summary });
  expect(score.metrics.length).toBeLessThanOrEqual(96);
  expect(score.metrics).toContainEqual(expect.objectContaining({ name: "guided-graph", total: 16, value: 16 }));
  expect(score.metrics).toContainEqual(expect.objectContaining({ name: "Answer · full-graph", value: 16 }));
  expect(score.metrics).toContainEqual(expect.objectContaining({ name: "Sources · full-graph", value: 0 }));
  expect(score.metrics).toContainEqual(expect.objectContaining({ name: "Adjuvant evidence · guided-graph", total: 8 }));
  expect(score.cases.length).toBe(80);
  const match = (arm: string) => score.cases.find(c => c.id === "margin-cohorts" && c.group === "Margin evidence · " + arm)!;
  expect(match("full-graph")).toMatchObject({ state: "miss", group: "Margin evidence · full-graph", detail: "Source (pretreatedPaper)" });
  expect(match("full-graph").metrics).toContainEqual(expect.objectContaining({ name: "Source roles", value: 1, total: 2 }));
  expect(match("guided-graph").metrics).toContainEqual(expect.objectContaining({ name: "Graph reads", value: 0 }));
  expect(match("entities").metrics).toContainEqual(expect.objectContaining({ name: "Numbers", value: 4, total: 5 }));
  expect(match("entities").metrics).toContainEqual(expect.objectContaining({ name: "Decisions and limits", value: 3, total: 3 }));
  expect(JSON.stringify(score)).not.toMatch(/99999999|Private fixture|PMID|explanation/);
});

test("open research keeps the same questions and tools when the lookup limit changes", () => {
  expect(research).toHaveLength(12);
  const rows = research.flatMap(t => conditions.map(arm => ({
    arm, id: t.id, title: t.title, category: t.category, grade: scoreDecision(t, JSON.stringify(answer(t))),
    ...toolAudit(arm, []),
  })));
  const trial = { set: "research", results: rows, summary: summarizeRun(rows) };
  const scored = project("agent-ablation", { ...trial, lookupLimit: researchLimit });
  expect(scored.cases).toHaveLength(60);
  expect(scored.metrics).toContainEqual(expect.objectContaining({ name: "Margin research · guided-graph", total: 6, value: 6 }));
  expect(scored.cases.every(c => c.metrics.some(m => m.name === "Blocked calls" && m.value === 0))).toBe(true);
  expect(project("agent-ablation", trial).cases.every(c => !c.metrics.some(m => m.name === "Blocked calls"))).toBe(true);
  expect(selectTasks("research")).toBe(research);
  expect(available("research")).toEqual(conditions);
  expect(researchLimit).toBe(8);
  const suite = byId.get("agent-ablation")!;
  expect(settings(suite, ["--set", "research"]).mode).toBe("Open research · 8 lookups");
  expect(settings(suite, ["--set=research", "--unlimited"]).mode).toBe("Open research · unlimited");
  expect(settings(suite, ["--set=research", "--arms=full-graph,guided-graph"]).mode).toBe("Open research · 8 lookups · sample");
  for (const t of research) {
    const prompt = decisionPrompt(t);
    expect(prompt).not.toMatch(/OlympiA|CREATE-X|ASCENT-|PREDICT|S1706|CIBOMA|SYSUCC|CHARM/i);
    for (const c of conditions) {
      const args = cliArgs(c, "opus", "trace", prompt, researchLimit);
      const system = args[args.indexOf("--system-prompt") + 1];
      expect(system).toContain("at most 8");
      expect(cliArgs(c, "opus", "trace", prompt).join(" ")).not.toContain("--lookups");
      expect(args.at(-1)).toEqual(prompt);
      const config = JSON.parse(args[args.indexOf("--mcp-config") + 1]);
      if (c === "bare") expect(config.mcpServers).toEqual({});
      else expect(config.mcpServers.onco.args.slice(-2)).toEqual(["--lookups", "8"]);
    }
  }
});

test("the server enforces a per-answer allowance including rejected calls across reconnects", async () => {
  const dir = mkdtempSync(join(tmpdir(), "onco-lookup-test-"));
  try {
    const log = join(dir, "calls");
    const budget = lookupBudget(1, log);
    const call = (method: string) => handle("entities", JSON.stringify({ id: 1, jsonrpc: "2.0", method,
      params: { name: "get_claim", arguments: { id: "unavailable" } } }), log, budget);
    await call("tools/list");
    expect(budget.remaining).toBe(1);
    await Promise.all([call("tools/call"), call("tools/call")]);
    expect(lookupBudget(1, log).remaining).toBe(0);
    const events = readFileSync(log, "utf8").trim().split("\n").map(line => JSON.parse(line));
    expect(events.sort((a, b) => Number(a.blocked) - Number(b.blocked))).toMatchObject([
      { remaining: 0, isError: true, blocked: false }, { remaining: 0, isError: true, blocked: true },
    ]);
    expect(toolAudit("entities", events)).toMatchObject({ toolCalls: 2, toolErrors: 2, blockedCalls: 1, emptyLookups: 0 });
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
