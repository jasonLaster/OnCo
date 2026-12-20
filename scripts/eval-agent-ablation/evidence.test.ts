import { available, conditions, selectedArms, permission, researchLimit, schedule, systemPrompt, toolAudit } from "./conditions";
import { evidence } from "./evidence";
import { research } from "./research";
import { briefs } from "./briefs";
import { transfer } from "./transfer";
import { pathways } from "./pathways";
import { judgment } from "./judgment";
import { plans } from "./plans";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { decisions } from "./decisions";
import { tasks } from "./tasks";
import { decisionPrompt, fieldPrompts, scoreDecision } from "./decision-grader";
import { summarizeRun } from "./grader";
import { arms, handle, identifiersInRead, listTools, lookupBudget } from "./mcp-server";
import { cliArgs, selectTasks } from "./run";
import { project } from "../evals/score";
import { settings } from "../evals/capture";
import { byId } from "../evals/catalog";

const runtime = process.versions.bun ? "bun:test" : "vitest";
const { test, expect }: typeof import("vitest") = await import(runtime);

// Independent rounded reference calculations. A fixture typo should not
// silently update both the expected answer and its positive control.
const numeric: Record<string, number[]> = {
  "plan-review": [0, 0.040, 0.052, 12.06, 0.012, 94.10, 0.132],
  "plan-capacity": [3, 14, 1.536, 1.747, 8, 4.234, 1.263],
  "plan-window": [14, 16, 40, 0.215, -0.205, 0.131, 0.017, 25.37],
  "plan-assay": [77.949, 36.25, 57.93, 78.380, 0.431, 79.622, 1.243],
  "plan-entry": [77.062, 77.143, -0.321, 0.303, -0.072, 16.98, 0.098, 0.345],
  "plan-slot": [6, 6, 6.180, 6.028, 6.266, 25.79, 0.987, 0.783],
  "transfer-recovery": [1.371, -8.629, 86.29, 1.80, 65, 0, 1.54],
  "transfer-bilateral": [17.51, 5.75, 3.05, 25.95, 23.50, 23.97],
  "transfer-access": [31.59, 11.12, 6.262, 5.664, 6.539, 4.84, 3.36],
  "transfer-local": [4.761, 3.627, 6.248, 84.718, -0.030, 0.943, -0.190],
  "transfer-selection": [46.25, 53.70, 21.30, 1.0095, 49.75, -1.460, 80],
  "transfer-cap": [74.804, -1.196, 4.290, 21.80, -0.096, -3.692],
  "transfer-sequence": [0.5005, -0.3705, 42.54, 75.29, 70.42, 90.14],
  "transfer-board": [73.458, 73.50, 74.28, 72, 75.25, 24, 0],
  "brief-review": [30.16, 7.22, 0.212, 0.340, 0.128, 0.432, -0.005],
  "brief-wait": [1.330, 0.531, 0.517, 0.419, 62.67, 21, 8],
  "brief-pathology": [109, 1.92, 1.75, 4, -0.127, 0.094, 0.097, -0.116],
  "brief-reconstruction": [-0.405, 2.149, 0.115, -0.755, 33.44, 10.31],
  "brief-comparators": [4.28, 1.88, 5.26, 1.73, 0.01, 1.01, 0],
  "brief-intersection": [11.93, 24.20, 15.51, 28.70, -8.69, 16.77, 24, 8.5],
  "brief-ranking": [78.31, 78.09, 76.78, 79.75, 36.84, 78.03, 48.96],
  "brief-marker": [7.44, 6.72, 4.98, 21.48, 60, 0.82, 0.33],
  "brief-offer": [280, 112, 81.70, 77.45, 72.62, 373.33],
  "brief-surveillance": [76.86, 30.75, -0.031, 86.73, 31.06, 0.369, 0.51],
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
  for (const key of Object.keys(t.unknowns ?? {})) fields[key] = null;
  for (const [i, key] of Object.keys(t.figures).entries()) fields[key] = numeric[t.id][i];
  for (const [k, c] of Object.entries({ ...t.decisions, ...t.safeguards })) fields[k] = c.value;
  for (const [k, { id }] of Object.entries(t.references)) fields[k] = id.startsWith("NCT") ? id : "PMID " + id;
  return fields;
}

test("Graph always includes the skill and legacy arm names never add a duplicate", () => {
  expect(selectedArms([...conditions])).toEqual(arms);
  expect(selectedArms(["guided-graph", "full-graph"])).toEqual(["full-graph"]);
  expect(selectTasks("evidence")).toBe(evidence);
  const question = decisionPrompt(evidence[0]);
  const run = conditions.map(c => cliArgs(c, "opus", "calls", question));
  const baseline = run[3].indexOf("--system-prompt") + 1;
  expect(run[4]).toEqual(run[3]);
  expect(run.slice(0, 3).map(r => r[baseline])).toEqual(arms.slice(0,3).map(() => systemPrompt("bare")));
  expect(run[3][baseline]).toContain(systemPrompt("bare"));
  expect(run[3][baseline]).toContain("get_claim");
  expect(run[3][baseline]).not.toMatch(/(?:NCT|PMID)\s*\d+|[0-9]{6}|nipple|submission|grader|olaparib/i);
  expect(listTools(permission("guided-graph"))).toEqual(listTools("full-graph"));
  expect(run.every(r => r.at(-1) === question)).toBe(true);
  const jobs = schedule(evidence, [...available("evidence")], true);
  expect(new Set(jobs.map(j => j.task.id + j.arm)).size).toBe(64);
  expect(jobs.slice(0, 16).filter((_, i) => i % 4 === 0).map(j => j.arm)).toEqual(arms);
  for (const set of ["core","decisions","evidence"]) expect(available(set)).toEqual(arms);
});

test("early decision drafting stays confined to writable Graph sessions", () => {
  const control = systemPrompt("full-graph");
  const writable = systemPrompt("full-graph", undefined, true);
  const skill = readFileSync(new URL("../../.claude/skills/use-onco-graph/SKILL.md", import.meta.url), "utf8");
  expect(writable.endsWith(skill.slice(skill.indexOf("# Trace")).trim())).toBe(true);
  expect(writable.startsWith(control + "\n\n")).toBe(true);
  expect(control).not.toContain("create_decision");
  expect(control).not.toContain("patientQuestions");
  expect(writable).toMatch(/patientQuestions[\s\S]*revises/);
  expect(writable).toMatch(/create_decision.*evaluate_decision[\s\S]*counterevidence[\s\S]*revised decision.*evaluate_decision/);
  expect(systemPrompt("entities", undefined, true)).toBe(systemPrompt("entities"));
  const suite = byId.get("agent-ablation")!;
  expect(settings(suite, ["--set", "complex", "--case", "q", "--session-graph"]).mode).toContain("early draft");
  expect(settings(suite, ["--set", "complex", "--case", "q"]).mode).not.toContain("early draft");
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
  expect(new Set([...tasks, ...decisions, ...evidence, ...research, ...briefs, ...transfer, ...plans, ...judgment, ...pathways].map(t => t.id)).size).toBe(112);
  const suite = byId.get("agent-ablation")!;
  expect(suite.files).toContain(".claude/skills/use-onco-graph/SKILL.md");
  expect(settings(suite, ["--set=evidence"])).toEqual({ variant: "Opus", mode: "Evidence challenge" });
  for (const args of [["--case=margin-clock"], ["--limit", "16"], ["--arms", arms.slice(0,3).join(",")], ["--arms=guided-graph"]]) {
    expect(settings(suite, ["--set", "evidence", ...args]).mode).toBe("Evidence challenge · sample");
  }
});

for (const t of [...evidence, ...research, ...briefs, ...transfer, ...plans, ...judgment, ...pathways]) test("evidence roles and answer fields · " + t.id, () => {
  const prompt = decisionPrompt(t);
  expect(t.question.length).toBeLessThanOrEqual(370);
  expect(prompt).not.toContain(t.explanation);
  expect(prompt).not.toMatch(/(?:PMID|NCT)\s*\d+|\/Users\/|https?:|@|\[\[/);
  expect(t.sources.length).toBeGreaterThan(0);
  expect(new Set(t.sources).size).toBe(t.sources.length);
  for (const id of t.sources) expect(prompt).not.toContain(id);
  for (const f of Object.values(t.figures)) {
    expect(Number.isFinite(f.value)).toBe(true);
    if (f.decimals === 0) expect(Number.isSafeInteger(f.value)).toBe(true);
  }
  expect(t.category.endsWith(" judgment") || t.category.endsWith(" pathways") ? [] : numeric[t.id]).toHaveLength(Object.keys(t.figures).length);
  const valid = answer(t);
  expect(fieldPrompts(t).length).toBe(Object.keys(valid).length - 1);
  const grade = (x: object) => scoreDecision(t, JSON.stringify(x));
  expect(grade(valid)).toMatchObject({ overallPass: true, answerPass: true, strictPass: true, citationPass: true });
  for (const k of Object.keys(valid)) {
    expect(grade({ ...valid, [k]: undefined }).overallPass).toBe(false);
    if (valid[k] === null) {
      for (const value of [0, 1, "null", false]) expect(grade({ ...valid, [k]: value })).toMatchObject({
        overallPass: false, answerPass: false, citationPass: true, traps: [k],
        unsupportedNumbers: typeof value === "number" ? 1 : 0,
      });
    } else expect(grade({ ...valid, [k]: null }).overallPass).toBe(false);
  }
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
  expect(available("research")).toEqual(arms);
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

test("briefs score explicit abstention, calculated numbers and visible source IDs separately", () => {
  expect(selectTasks("briefs")).toBe(briefs);
  expect(available("briefs")).toBe(arms);
  expect(briefs.filter(q => q.category === "Margin brief")).toHaveLength(5);
  expect(settings(byId.get("agent-ablation")!, ["--set=briefs"]).mode).toBe("Decision briefs");
  const results = briefs.flatMap(t => conditions.map(arm => {
    const data = answer(t);
    if (arm === "full-graph") data[Object.keys(t.unknowns!)[0]] = 0;
    return { id: t.id, title: t.title, category: t.category, arm, rolesInReads: arm === "bare" ? 0 : 2,
      grade: scoreDecision(t, JSON.stringify(data)), ...toolAudit(arm, []) };
  }));
  const score = project("agent-ablation", { set: "briefs", results, summary: summarizeRun(results) });
  expect(score.metrics).toContainEqual(expect.objectContaining({ name: "Margin brief · full-graph", value: 0, total: 5 }));
  expect(score.metrics).toContainEqual(expect.objectContaining({ name: "Adjuvant brief · guided-graph", value: 5, total: 5 }));
  const metrics = score.cases.find(r => r.group === "Margin brief · full-graph" && r.id === "brief-review")!.metrics;
  for (const [name, value] of [["Unsupported numbers", 1], ["Correctly unknown", 0], ["Numbers", 7],
    ["IDs in reads", 2], ["Answer fields", 9]]) expect(metrics).toContainEqual(expect.objectContaining({ name, value }));
  expect(JSON.stringify(score)).not.toContain("Private fixture");
});

test("identifiers in a read exclude searches, omitted pages and arbitrary numbers", () => {
  const text = '{"pmid":"12345678","reading":"PMID 23456789 and NCT00112233, n=1221"}';
  expect(identifiersInRead("search_claims", {}, text)).toEqual([]);
  expect(identifiersInRead("get_claim", {}, text).sort()).toEqual(["12345678", "23456789", "NCT00112233"]);
  expect(identifiersInRead("read_paper", { pmid: "12345678" }, "Methods")).toEqual(["12345678"]);
  expect(identifiersInRead("get_entity", { pmid: "12345678" }, "Methods")).toEqual([]);
  expect(toolAudit("entities", [{ tool: "get_entity", found: true, isError: false, resultBytes: 3 }]).readIds).toBeUndefined();
});

// Enumerate feasible tables as a cross-check independent of the formulas.
test("sharp death fractions use compatible denominators in both arms", () => {
  function intersections(total: number, a: number, b: number) {
    return Array.from({ length: total + 1 }, (_, i) => i).filter(i => i <= a && i <= b && a + b - i <= total);
  }
  function limits(n: number, deaths: number, nA: number, dA: number, nB: number, dB: number) {
    const alive = intersections(n - deaths, nA - dA, nB - dB);
    const rates = intersections(deaths, dA, dB).flatMap(d => alive.map(s => 100 * d / (d + s)));
    return [Math.min(...rates), Math.max(...rates)];
  }
  const expected = [...limits(921, 107, 460, 76, 751, 83), ...limits(915, 143, 460, 95, 758, 115)];
  const t = briefs.find(t => t.id === "brief-intersection")!;
  for (const [i, n] of expected.entries()) expect(Object.values(t.figures)[i].value).toBeCloseTo(n, 8);
});

test("the transfer questions use new publications with the same grade and tool conditions", () => {
  const previous = new Set([
    ...tasks.flatMap(t => t.checks.allowedCitations),
    ...[...decisions, ...evidence, ...research, ...briefs].flatMap(t => t.sources),
  ]);
  const ids = new Set(transfer.flatMap(t => t.sources));
  expect(ids.size).toBe(18);
  for (const id of ids) {
    expect(previous.has(id)).toBe(false);
    expect(systemPrompt("guided-graph")).not.toContain(id);
  }
  expect(available("transfer")).toBe(arms);
  expect(selectTasks("transfer")).toBe(transfer);
  expect(selectTasks("transfer", "transfer-cap")).toEqual([transfer.find(t => t.id === "transfer-cap")]);
  expect(() => selectTasks("toString")).toThrow("Choose --set");
  expect(() => selectTasks("transfer", "brief-review")).toThrow("Unknown case");
  const suite = byId.get("agent-ablation")!;
  expect(suite.files).toContain("scripts/eval-agent-ablation/transfer.ts");
  expect(settings(suite, ["--set", "transfer"])).toMatchObject({ mode: "New studies" });
  expect(settings(suite, ["--set=transfer", "--arms=full-graph,guided-graph"])).toMatchObject({ mode: "New studies · sample" });
  const results = transfer.flatMap(t => conditions.map(arm => ({
    id: t.id, title: t.title, category: t.category, arm, ...toolAudit(arm, []),
    grade: scoreDecision(t, JSON.stringify(answer(t))),
  })));
  const scored = project("agent-ablation", { set: "transfer", results, summary: summarizeRun(results) });
  expect(scored.cases).toHaveLength(40);
  for (const category of ["Margin transfer", "Adjuvant transfer"]) {
    expect(scored.metrics).toContainEqual(expect.objectContaining({ name: category + " · guided-graph", value: 4, total: 4 }));
  }
});

test("exhausting feasible counts reproduces the safety crossover and timing bounds", () => {
  const get = (id: string) => transfer.find(t => t.id === "transfer-" + id)!.figures;
  const scores = (n: number, x: number, y: number, start: number) =>
    Array.from({ length: Math.min(x, y) + 1 }, (_, overlap) => ({ overlap, union: x + y - overlap }))
      .filter(r => r.union <= n).map(r => ({ ...r, score: start - 13 * r.union / n }));
  const sg = scores(36, 26, 27, 85), cap = scores(50, 22, 3, 80);
  expect(sg.find(r => cap.every(v => v.score < r.score))!.overlap).toBe(get("board").overlaps.value);
  const barrier = 0.6 * 133 / 428 + 0.4 * 168 / 519;
  const cost = (both: number) => 7 * (1 - barrier - 1 / 8 + both) + 21 * (1 / 8 - both) + 7 * both;
  expect(cost(1 / 8)).toBeCloseTo(get("access").minimum.value, 10);
  expect(cost(0)).toBeCloseTo(get("access").maximum.value, 10);
  expect(cost(get("access").joint.value / 100)).toBeCloseTo(6.2, 10);
});

test("the molecular-trigger prompt distinguishes the randomized study from a single-arm ctDNA study", () => {
  const t = briefs.find(q => q.id === "brief-surveillance")!;
  expect(decisionPrompt(t)).toContain("postoperative — Randomized postoperative Trodelvy plus pembrolizumab study");
  expect(scoreDecision(t, JSON.stringify({ ...answer(t), postoperative: "NCT04434040" }))).toMatchObject({
    answerPass: true, citationPass: false, missingReferences: ["postoperative"],
  });
});

test("combined decisions retain independent fields and source roles for each tool set", () => {
  const suite = byId.get("agent-ablation")!;
  expect(suite.files).toContain("scripts/eval-agent-ablation/plans.ts");
  expect(available("plans")).toBe(arms);
  expect(selectTasks("plans")).toBe(plans);
  expect(settings(suite, ["--set=plans"])).toMatchObject({ mode: "Combined decisions" });
  expect(settings(suite, ["--set=plans", "--arms=full-graph,guided-graph"])).toMatchObject({ mode: "Combined decisions · sample" });
  const results = plans.flatMap(t => conditions.map(arm => ({
    id: t.id, title: t.title, category: t.category, arm, ...toolAudit(arm, []),
    grade: scoreDecision(t, JSON.stringify(answer(t))),
  })));
  const scored = project("agent-ablation", { set: "plans", results, summary: summarizeRun(results) });
  expect(scored.cases).toHaveLength(30);
  for (const category of ["Margin plan", "Adjuvant plan"]) {
    expect(scored.metrics).toContainEqual(expect.objectContaining({ name: category + " · guided-graph", value: 3, total: 3 }));
  }
});

test("enumerating the joint tumor and access margins recovers the sharp bounds", () => {
  // Split the entire population into eight cells. The compatible solutions
  // include both extremes and cannot lose more trial places than slow healers.
  const counts = [];
  for (let a = 0; a <= 30; a++) for (let b = 0; b <= 70; b++) {
    const cells = [a, 22 - a, 24 - a, 30 - 22 - 24 + a, b, 18 - b, 31 - b, 70 - 18 - 31 + b];
    if (cells.every(n => n >= 0)) counts.push(a + b);
  }
  const t = plans.find(t => t.id === "plan-window")!;
  expect([Math.min(...counts), Math.max(...counts)]).toEqual([t.figures.low.value, t.figures.high.value]);
});

test("holding a slot conditions on the actual negative pool, without knowledge of future demand", () => {
  const fields = plans.find(t => t.id === "plan-slot")!.figures;
  // Each person has one of four disjoint eventual outcomes. Propagate the
  // joint counts, then optimize within each observable first-wave history.
  let tree = new Map([["0,0,0", 1]]);
  for (let i = 0; i < 8; i++) {
    const next = new Map<string, number>();
    for (const [k, mass] of tree) {
      const [n, early, late] = k.split(",").map(Number);
      for (const [a, b, c, p] of [[1, 0, 0, 117 / 161 * 0.85], [1, 0, 1, 117 / 161 * 0.15],
        [0, 1, 0, 44 / 161 * 9 / 32], [0, 0, 0, 44 / 161 * 23 / 32]]) {
        const path = [n + a, early + b, late + c].join(",");
        next.set(path, (next.get(path) ?? 0) + mass * p);
      }
    }
    tree = next;
  }
  const histories = new Map<string, { use: number; wait: number }>();
  let perfect = 0;
  for (const [k, mass] of tree) {
    const [n, early, late] = k.split(",").map(Number);
    const key = n + "," + early;
    const v = histories.get(key) ?? { use: 0, wait: 0 };
    if (early) v.use += 6 * mass;
    if (late) v.wait += 10 * mass;
    histories.set(key, v);
    perfect += mass * (late ? 10 : early ? 6 : 0);
  }
  const value = [...histories.values()].reduce((s, v) => s + Math.max(v.use, v.wait), 0);
  expect(value).toBeCloseTo(fields.contingent.value, 10);
  expect(perfect - value).toBeCloseTo(fields.foresight.value, 10);
});

test("the changed assumption is graded independently without credit on older questions", () => {
  const rows = plans.map(t => {
    const change = t.decisions.sensitivity;
    const grade = scoreDecision(t, JSON.stringify({ ...answer(t),
      sensitivity: change.options.find(x => x !== change.value) }));
    expect(grade).toMatchObject({ sensitivityPass: false, figurePass: true, citationPass: true,
      missingCaveats: ["sensitivity"], answerPass: false, overallPass: false });
    expect(scoreDecision(t, JSON.stringify(answer(t)))).toHaveProperty("sensitivityPass", true);
    return { id: t.id, title: t.title, category: t.category, arm: "full-graph" as const, grade };
  });
  const projectRows = (results: typeof rows) => project("agent-ablation", { set: "plans", results, summary: summarizeRun(results) });
  const scored = projectRows(rows);
  expect(scored.metrics).toContainEqual(expect.objectContaining({ name: "Sensitivity · full-graph", value: 0, total: 6 }));
  for (const c of scored.cases) expect(c.metrics).toContainEqual(expect.objectContaining({ name: "Changed assumption", value: 0, total: 1 }));
  const old = projectRows(rows.map(r => ({ ...r, grade: { ...r.grade, sensitivityPass: undefined } })));
  expect([...old.metrics, ...old.cases.flatMap(c => c.metrics)].some(m => /Sensitivity|Changed assumption/.test(m.name))).toBe(false);
  const capacity = plans.find(t => t.id === "plan-capacity")!;
  for (const key of ["lower", "upper"]) expect(capacity.figures[key].label).toContain("maximin split");
  expect(scoreDecision(briefs[0], JSON.stringify(answer(briefs[0])))).not.toHaveProperty("sensitivityPass");
});

test("different decisions follow from the changed constraints even with the same sources", () => {
  const key = (id: string) => plans.find(t => t.id === "plan-" + id)!.decisions.sensitivity.value;
  // With the original proxy the early date makes surgery unprofitable after
  // positive review. With the substitute both dates give the same action.
  const dateValue = (proxy: number) => {
    const gains = [5, 2].map(w => {
      const cost = 80 - 100 * 0.8 ** (1.09 ** (w / 4));
      return 0.28 * 0.82 * (proxy - 0.7 - 0.5 * cost) + 0.72 * 0.10 * (-0.7 - 0.10 * cost);
    });
    return 0.6 * Math.max(0, gains[0]) + 0.4 * Math.max(0, gains[1]) - Math.max(0, 0.6 * gains[0] + 0.4 * gains[1]);
  };
  expect([1.9, 2.3].map(b => dateValue(b) > 0.01)).toEqual([true, false]);
  expect(key("review")).toBe("original_only");

  // With two reversals the feasible missed counts are (0,2) and (1,1).
  const totals = Array.from({ length: 31 }, (_, n) =>
    Math.min(2 * (30 - n) / 57, n / 52 + (30 - n) / 57) * 9.2 - 6);
  expect(Math.max(...totals)).toBeCloseTo(-0.94062, 5);
  expect(key("capacity")).toBe("below_zero");

  const regret = [0, 0, 0, 0], burden = 10 * (52 / 422 - 41 / 403);
  for (let overlap = 16; overlap <= 28; overlap++) {
    const targeted = 0.06 * 1.9 - 0.45 * burden;
    const universal = 0.30 * 1.9 - burden - overlap * 1.4 / 100;
    const policies = [0, targeted, universal - targeted, universal];
    policies.forEach((v, i) => { regret[i] = Math.max(regret[i], Math.max(...policies) - v); });
  }
  expect(regret.indexOf(Math.min(...regret))).toBe(3);
  expect(key("window")).toBe("everyone");
});

test("confirmation, a free control mix and two feasible late application laws", () => {
  const key = (id: string) => plans.find(t => t.id === "plan-" + id)!.decisions.sensitivity.value;
  // Joint probabilities of true state in each report, weighted before
  // choosing. The net gain must cover each confirmation actually offered.
  const joint = [[0.315, 0.045, 0.0375], [0.09, 0.21, 0.0625], [0.045, 0.045, 0.15]];
  const score = (i: number, w: number) => 100 * 0.74 ** ([0.52, 0.72, 0.51][i] ** w) - [1, 2, 0.75][i];
  const gains = joint.map(mass => {
    const v = (s: number, i: number) => score(i, s === i ? [0.6, 0.9, 0.5][s] : 0.2);
    const confirmed = mass.reduce((tot, p, s) => tot + p * (Math.max(...mass.map((_, i) => v(s, i))) - 1), 0);
    return confirmed - Math.max(...mass.map((_, i) => mass.reduce((tot, p, s) => tot + p * v(s, i), 0)));
  });
  expect(gains.map(v => v.toFixed(3))).toEqual(["-0.146", "0.346", "0.044"]);
  expect(key("assay")).toBe("report_O");

  // A feasible corner (no C in controls, all O users pass) is enough to
  // show each offer policy can be worse than making no offer.
  const trial = (score(2, 0.45) + 74) / 2;
  const withO = 0.35 * (trial - score(1, 0.95) - 0.12);
  const withoutO = 0.25 * (trial - score(0, 0.25)) - 0.65 * 0.12;
  expect(Math.max(withO, withoutO, withO + withoutO)).toBeLessThan(0);
  expect(key("entry")).toBe("offer_none");

  // P(K=0,1,2) below, uniform conditional on K. The marginal and any
  // pair match independent applications, while the chance of any differs.
  const [zero, one, two] = [0.4375, 0.225, 0.3375];
  expect(zero + one + two).toBeCloseTo(1);
  expect((one + 2 * two) / 6).toBeCloseTo(0.15);
  expect(two / 15).toBeCloseTo(0.15 ** 2);
  expect(10 * (1 - zero)).toBeLessThan(6);
  expect(10 * (1 - 0.85 ** 6)).toBeGreaterThan(6);
  expect(key("slot")).toBe("neither_uniformly");
});

test("clinical judgment separates action changes, limits and source retrieval", () => {
  expect(selectTasks("judgment")).toBe(judgment);
  expect(available("judgment")).toBe(arms);
  expect(settings(byId.get("agent-ablation")!, ["--set=judgment"])).toEqual({ mode: "Clinical judgment · 14 cases", variant: "Opus" });
  const rows = judgment.map(t => {
    expect(t.figures).toEqual({});
    expect(t.unknowns).toBeUndefined();
    expect(Object.keys(t.decisions)).toHaveLength(4);
    expect(new Set(Object.values(t.decisions).map(x => x.value)).size).toBeGreaterThan(1);
    expect(decisionPrompt(t)).not.toContain("Use numbers");
    const valid = answer(t);
    const score = (patch: object) => scoreDecision(t, JSON.stringify({ ...valid, ...patch }));
    const [key, action] = Object.entries(t.decisions)[0];
    const grade = score({ [key]: action.options.find(o => o !== action.value) });
    expect(grade).toMatchObject({ answerPass: false, citationPass: true, missingCaveats: [key], actionFields: 4 });
    expect(score({ [Object.keys(t.safeguards)[0]]: null })).toMatchObject({ caveatPass: true, answerPass: false });
    expect(score({ [Object.keys(t.references)[0]]: null })).toMatchObject({ answerPass: true, citationPass: false });
    return { id: t.id, title: t.title, category: t.category, arm: "guided-graph" as const, ...toolAudit("guided-graph", []), grade };
  });
  const scored = project("agent-ablation", { set: "judgment", results: rows, summary: summarizeRun(rows) });
  expect(scored.metrics.some(m => m.name.includes("Arithmetic"))).toBe(false);
  expect(scored.cases).toHaveLength(14);
  for (const item of scored.cases) {
    expect(item.metrics).toContainEqual(expect.objectContaining({ name: "Clinical actions", value: 3, total: 4 }));
    expect(item.metrics?.some(m => m.name === "Numbers")).toBe(false);
  }
});

test("the named evidence changes what can advance even with the same drug or operation", () => {
  const actions = (id: string) => Object.values(judgment.find(t => t.id === id)!.decisions).map(x => x.value);
  expect(actions("local-discordance")).toEqual(["await_pathology", "exclude_retention", "retain_option", "exclude_retention"]);
  expect(actions("local-fields")).toEqual(["whole_breast_only", "outside_trial", "omit_all_RT", "outside_trial"]);
  expect(actions("local-consent")).toEqual(["nipple_sparing_no_RT", "lumpectomy_WBI", "mastectomy_remove_nipple_no_RT", "reopen_consent"]);
  expect(actions("adjuvant-contingency")).toEqual(["ASPRIA", "olaparib", "ASCENT_05", "capecitabine"]);
  expect(actions("local-pivot")).toEqual(["either_report", "nipple_sparing_mastectomy", "nipple_only", "map_only"]);
  expect(actions("adjuvant-pivot")).toEqual(["both_can_matter", "germline_only", "blood_only", "neither_changes_first_choice"]);
  expect(actions("local-edge")).toEqual(["review_close_margin", "meets_applicable_standard", "review_close_margin", "positive_margin_review"]);
  expect(actions("adjuvant-order")).toEqual(["finish_local_then_reassess", "wait_for_interval", "outside_sequence", "discuss_entry_now"]);
  expect(actions("adjuvant-lung")).toEqual(["repeat_blood", "advance_screen", "clarify_lung_history", "stop_screen"]);
  expect(actions("adjuvant-forks")).toEqual(["both_trials", "ASCENT_05_only", "ASPRIA_only", "neither_trial"]);
});

test("care pathways require complete sets, including both viable alternatives and exclusions", () => {
  expect(selectTasks("pathways")).toBe(pathways);
  expect(available("pathways")).toBe(arms);
  const expected = [["AC", "BC", "ABC", "none"], ["BC", "ABD", "AC", "AB"],
    ["D", "AD", "BD", "none"], ["CD", "AD", "BD", "ABCD"]];
  const results = pathways.map((t, i) => {
    expect(t.figures).toEqual({});
    expect(Object.values(t.decisions).map(x => x.value)).toEqual(expected[i]);
    expect(decisionPrompt(t)).toContain("complete set of qualifying letters");
    for (const [k, field] of Object.entries(t.decisions)) {
      expect(new Set(field.options).size).toBe(16);
      for (const choice of field.options.filter(o => o !== field.value)) {
        const score = scoreDecision(t, JSON.stringify({ ...answer(t), [k]: choice }));
        expect(score).toMatchObject({ actionFields: 4, answerPass: false, missingCaveats: [k], citationPass: true });
      }
    }
    return { id: t.id, title: t.title, category: t.category, arm: "full-graph" as const,
      ...toolAudit("full-graph", []), grade: scoreDecision(t, JSON.stringify(answer(t))) };
  });
  const output = project("agent-ablation", { set: "pathways", results, summary: summarizeRun(results) });
  expect(output.metrics.some(m => m.name.includes("Arithmetic"))).toBe(false);
  expect(output.cases).toHaveLength(4);
  for (const row of output.cases) expect(row.metrics).toContainEqual(expect.objectContaining({ name: "Clinical actions", value: 4, total: 4 }));
});

test("chart answers see the history without the scoring guide and are graded as prose", async () => {
  const { chartPrompt, charts } = await import("./charts");
  const { gradeChart, judgePrompt, readJudgment } = await import("./chart-grader");
  expect(selectTasks("charts")).toBe(charts);
  expect(available("charts")).toEqual(arms);
  expect(settings(byId.get("agent-ablation")!, ["--set", "charts"]).mode).toBe("Patient charts");
  const { complex } = await import("./complex");
  const { holdout } = await import("./holdout");
  expect(selectTasks("complex")).toBe(complex);
  expect(selectTasks("holdout")).toBe(holdout);
  expect(available("complex")).toEqual(arms);
  expect(available("holdout")).toEqual(arms);
  expect(settings(byId.get("agent-ablation")!, ["--set", "complex"]).mode).toBe("Complex patient charts · 16 cases");
  expect(settings(byId.get("agent-ablation")!, ["--set", "holdout"]).mode).toBe("Complex holdout charts · 7 cases");
  expect(complex).toHaveLength(16);
  expect(holdout).toHaveLength(7);
  expect(new Set([...complex, ...holdout].map(t => t.id)).size).toBe(23);
  for (const t of [...complex, ...holdout]) {
    expect(t.checks.map(([key]) => key)).toEqual(["history", "link", "impact", "next", "limit"]);
    expect(t.notes.length).toBeGreaterThanOrEqual(5);
    expect(t.references).not.toHaveProperty("link");
    expect(t.references).not.toHaveProperty("impact");
  }
  for (const t of [...charts, ...complex, ...holdout]) {
    const prompt = chartPrompt(t);
    expect(prompt.startsWith(t.question)).toBe(true);
    expect(prompt).not.toMatch(/PMID|NCT\d|JSON|ASPRIA|ASCENT-05|OlympiA|CREATE-X|OPBC|CheckMate|KEYNOTE-|CARTITUDE|KarMMa|SPOTLIGHT|PRODIGE|ESPAC-|VIALE-|TRIANGLE|HIMALAYA|IMbrave|NADINA|COMBI-AD|ESOPEC|GeparDouze|GeparNuevo|S1418|A-BRAVE|INTerpath|IMCODE|BNT122|DESTINY-|HERIZON/);
    expect(t.checks.map(([k]) => k)).toHaveLength(5);
    expect(t.checks.at(-1)![0]).toBe("limit");
    const evidence = Object.fromEntries(t.checks.map(([k,, rule]) => {
      expect(prompt).not.toContain(rule);
      return [k, [1]];
    }));
    const answer = "Example line.\nSecond line.";
    expect(Object.keys(JSON.parse(judgePrompt(t, answer)))).toEqual(["question", "checks", "answer"]);
    expect(readJudgment(t, answer, JSON.stringify(evidence))).toEqual(evidence);
    for (const bad of [{}, { ...evidence, other: [] }, { ...evidence, limit: [3] }, { ...evidence, limit: true }])
      expect(() => readJudgment(t, answer, JSON.stringify(bad))).toThrow();
    expect(gradeChart(t, answer, evidence)).toMatchObject({ answerPass: true, citationPass: false });
    const ids = Object.values(t.references).map(r => r.id.startsWith("NCT") ? r.id : "PMID " + r.id).join(" ");
    expect(gradeChart(t, ids).answerPass).toBe(false);
    expect(gradeChart(t, ids, { ...evidence, limit: [] }).answerPass).toBe(false);
    expect(gradeChart(t, ids, evidence).overallPass).toBe(true);
  }
});

test("claim searches save ranked matches and filters without crediting an evidence read", () => {
  const args = { query: "residual", drug: "example", cancer: "example", kind: "absence", limit: 2 };
  const matches = ["second", "first"].map(id => ({ id, kind: "absence", statement: "Test " + id }));
  const search = { tool: "search_claims", args, matches, found: true, isError: false, resultBytes: 200, readIds: [] };
  const audit = toolAudit("full-graph", [search, { ...search, matches: [], found: false }]);
  expect(audit).toMatchObject({ graphReads: 0, readIds: [[], []], emptyLookups: 1,
    toolTrace: [{ target: args, matches }, { target: args, matches: [] }] });
});

test("graph writes are opt-in, answer-scoped, bounded, and never count as evidence", async () => {
  const { GraphSession } = await import("./session-graph");
  const { ClaimSchema } = await import("../../src/lib/reasoning/argument-schema");
  type Graph = import("../../src/lib/reasoning/argument").ArgumentGraph;
  const source = ClaimSchema.parse({id: "source", statement: "Synthetic source", kind: "rate", situation:{cancer:"breast-cancer"}});
  // Keep this isolation test independent of the corpus loaded by the full reasoner.
  const base = { claims: new Map([[source.id, source]]), bindings: new Map(), cohorts: new Map(),
    derive({claims}: {claims: typeof source[]}): Graph {
      return { ...base, claims: new Map(claims.map(c => [c.id, c])) } as unknown as Graph;
    },
  } as unknown as Graph;
  const claim = { id: "draft-summary", statement:"Inference", limitation:"Uncertain", premises:["source"] };
  const question = { ask: "Care team", question: "What is still pending?", impact: "Could change the choice" };
  const decision = { modelId:"draft-choice", title:"Choice", patientQuestions:[question], options:[
    {id:"a",label:"A",supports:[claim.id],opposes:[]}, {id:"b",label:"B",supports:[],opposes:["source"]},
  ] };
  const session = new GraphSession("one",base,[]);
  expect(listTools("full-graph").some(t => t.name.startsWith("create_"))).toBe(false);
  expect(listTools("entities",true).some(t => t.name.startsWith("create_"))).toBe(false);
  expect(listTools("full-graph",true).filter(t => t.name.startsWith("create_"))).toHaveLength(2);
  expect(() => session.create("create_claim",claim)).toThrow(/Open each/);
  expect(() => session.create("create_claim",{...claim,sessionKey:"two"})).toThrow();
  const events = [["get_claim",{id:"source"}],["create_claim",claim],["create_decision",decision]].map(([tool,args]) => ({
    sessionKey:"one", tool:String(tool), args:args as Record<string,unknown>, found:true, isError:false, resultBytes:20,
  }));
  session.restore(events);
  expect(session.graph.claims.get(claim.id)?.premises).toEqual(["source"]);
  expect(session.models[0].options[0].argumentsFor[0].claim).toBe(claim.id);
  expect(() => session.create("create_claim",claim)).toThrow(/new draft/);
  const fresh = new GraphSession("two", base, []);
  fresh.restore(events);
  expect(fresh.models).toHaveLength(0);
  expect(fresh.patientQuestions(decision.modelId)).toBeUndefined();
  const revision = { ...decision, modelId: "draft-revision", revises: decision.modelId };
  expect(() => session.create("create_decision", { ...revision, revises: claim.id })).toThrow(/this session/);
  expect(() => session.create("create_decision", { ...revision, patientQuestions: [{ ...question, impact: "" }] })).toThrow();
  const extra = { ...question, question: "When will the result arrive?" };
  session.create("create_decision", { ...revision, patientQuestions: [question, extra] });
  expect(session.patientQuestions(revision.modelId)).toEqual([question, extra]);
  expect(session.patientQuestions(decision.modelId)).toEqual([question]);
  expect(fresh.graph.claims.has(claim.id)).toBe(false);
  expect(base.claims.size).toBe(1);
  const { inbox, userSession, readSession } = await import("./user-sessions");
  const dir = mkdtempSync(join(tmpdir(), "onco-inbox-"));
  try {
    const user = userSession(base, [], undefined, dir);
    expect(() => user.restore(events)).toThrow(/eval/);
    expect(inbox(dir)).toEqual([]);
    user.open("source");
    user.create("create_claim", claim);
    user.create("create_decision", decision);
    expect(readSession(user.key, dir).drafts).toEqual([claim, decision]);
    const other = userSession(base, [], undefined, dir);
    expect(other.has(claim.id)).toBe(false);
    const child = userSession(base, [], user.key, dir);
    expect(child.patientQuestions(decision.modelId)).toEqual([question]);
    child.create("create_decision", revision);
    expect(inbox(dir)).toHaveLength(2);
    expect(readSession(child.key, dir).parent).toBe(user.key);
    expect(readSession(user.key, dir).drafts).toHaveLength(2);
    expect(() => readSession("../eval", dir)).toThrow();
  } finally { rmSync(dir, { recursive: true, force: true }); }
  const audit = toolAudit("full-graph",[...events,{...events[0],draftRead:true}]);
  expect(audit.graphReads).toBe(1);
  expect(JSON.stringify(audit)).not.toContain("sessionKey");
  for(let i=0;i<9;i++) session.create("create_claim",{...claim,id:"draft-"+i});
  expect(() => session.create("create_claim",{...claim,id:"draft-over"})).toThrow(/limit/);
});

test("chart references count Markdown-formatted IDs without joining distinct numbers", async () => {
  const { citations } = await import("./grader");
  expect(citations("PMID: `27528719` (PMID `27528719`)")).toEqual(["27528719"]);
  expect(citations("**PMIDs:** `27528719`, **30182349**")).toEqual(["27528719", "30182349"]);
  expect(citations("NCT: `04434040`")).toEqual(["NCT04434040"]);
  expect(citations("PMID `27528``719`")).not.toContain("27528719");
  expect(citations("Year `2026` or bare `27528719`")).toEqual([]);
});

test("the checkout defaults to a private graph and the benchmark can never opt into it", async () => {
  const { launchPolicy } = await import("./user-sessions");
  const key = crypto.randomUUID();
  expect(launchPolicy("full-graph", {})).toMatchObject({kind:"user"});
  expect(launchPolicy("full-graph", {"read-only":true}).kind).toBe("readonly");
  expect(launchPolicy("entities", {}).kind).toBe("readonly");
  expect(launchPolicy("full-graph", {log:"old"}).kind).toBe("readonly");
  expect(launchPolicy("full-graph", {"session-kind":"eval",session:key})).toEqual({kind:"eval",key});
  expect(() => launchPolicy("full-graph", {"session-kind":"eval", resume:key})).toThrow();
  expect(() => launchPolicy("full-graph", {"session-kind":"user", log:"eval"})).toThrow();
  expect(() => launchPolicy("full-graph", {"session-kind":"user", session:key})).toThrow();
  const args = cliArgs("full-graph","opus","log","question");
  const server = JSON.parse(args[args.indexOf("--mcp-config")+1]).mcpServers.onco.args;
  expect(server[server.indexOf("--session-kind")+1]).toBe("eval");
});

test("a reversal freezes one question and isolates both held-out replies", async () => {
  const { reversals, forkAnswer, selectedQuestion } = await import("./reversal");
  const { chartPrompt } = await import("./charts");
  expect(selectTasks("reversal")).toHaveLength(2);
  expect(selectedQuestion("ASK one\nASK two")).toBe("");
  for (const chart of reversals) {
    const prompts: string[] = [];
    const initial = "Forecast.\n**ASK:** Which fact?";
    const result = await forkAnswer(chart,initial,async (label,system,prompt,judge) => {
      prompts.push(prompt);
      return { result:judge?'{"pivot":[1]}':label, duration_ms:1, modelIds:["test"],num_turns:1 };
    });
    expect(result.ask).toBe("Which fact?");
    expect(result.branches).toHaveLength(2);
    for (const [i, reply] of chart.replies.entries()) {
      expect(chartPrompt(chart)).not.toContain(reply);
      expect(prompts[0]).not.toContain(reply);
      expect(prompts[1+i]).toContain(reply);
      expect(prompts[2-i]).not.toContain(reply);
      expect(JSON.parse(prompts[1+i]).initial).toBe(initial);
    }
    const missed = await forkAnswer(chart,initial,async (label) => {
      expect(label).toBe("route");
      return {result:'{"pivot":[]}',duration_ms:1,modelIds:["test"],num_turns:1};
    });
    expect(missed.branches).toHaveLength(0);
    expect(missed.result).not.toContain(chart.replies[0]);
  }
});

test("disclosure retry freezes the exact prompt and excludes answered or writable sessions", async () => {
  const { createHash } = await import("node:crypto");
  const { undisclosed } = await import("./reversal-replay");
  const { reversals } = await import("./reversal");
  const { chartPrompt } = await import("./charts");
  const answer = "My prediction\nASK Will the date change?";
  const row = {
    id:reversals[0].id, arm:"entities", modelIds:["gemini-4-neon-medium"],
    question:chartPrompt(reversals[0]), result:"## Before disclosure\n\n"+answer,
    systemHash:createHash("sha256").update(systemPrompt("entities")).digest("hex"),
    fork:{ask:"Will the date change?",matched:false,branches:[]},
  };
  const data = {set:"reversal", model:"neon-medium", sessionKind:"eval", revision:"rev", results:[row]};
  expect([...undisclosed(data,"rev").values()]).toEqual([answer]);
  expect(() => undisclosed({...data,sessionGraph:true},"rev")).toThrow();
  expect(() => undisclosed({...data,results:[{...row,question:"different"}]},"rev")).toThrow();
  expect(undisclosed({...data,results:[{...row,fork:{...row.fork,matched:true}}]},"rev").size).toBe(0);
});
