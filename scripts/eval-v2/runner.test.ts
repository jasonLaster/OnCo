import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { invocation, mockAdapter, parseClaude, parseCodex, parseGemini, type Call, type Reply } from "./adapters";
import { buildControls, controlPrompt, evaluateCalibration, PLANTED_TYPES, runCalibration, type Control } from "./calibrate";
import { BLOCKED_HOSTS, ONCO_TOOLS, WEB_TOOLS } from "./parity";
import { FINAL_ANSWER_INSTRUCTION } from "./blinding";
import { generateRun, judgeRun, parseCases, rescoreRun, type DesignInput } from "./runner";
import { loadRunDirectory, EvalRefused, scoreTournament, type IssueCode } from "./scorer";
import { ORDERS } from "./schema";
import type { Checklist } from "./symmetric-audit";

const CASE_IDS = ["c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8"];
const cases = parseCases(JSON.stringify({ cases: CASE_IDS.map((caseId) => ({ caseId, prompt: `Question for ${caseId}` })) }), JSON.stringify({ notes: [{ caseId: "c1", note: "Aged 70." }] }));
const checklists: Checklist[] = CASE_IDS.map((caseId) => ({
  caseId,
  items: [
    { id: "schedule", kind: "claim", description: "Taken once daily", highRisk: true },
    { id: "stop", kind: "omission", description: "Says when to call the team", highRisk: false },
  ],
}));
const design: DesignInput = {
  runId: "mock-run",
  arms: ["full", "web"],
  basePrompt: "Answer the question.",
  skill: "Check your work.",
  writer: { model: "writer-1", effort: "medium" },
  judges: [{ id: "j1", model: "judge-1", effort: "low" }],
  checklists,
  bootstrap: { seed: 15, draws: 1000 },
};

/** Both arms write the same shape; only one word differs. */
const answer = (arm: string | undefined, extra = 0) => `Option ${arm === "full" ? "one" : "two"}. Take it daily.\n\n${"word ".repeat(490 + extra).trim()}`;
const wrapped = (text: string) => `Searching first.\n<final_answer>\n${text}\n</final_answer>`;
const writer = (over: (call: Call) => Partial<Reply> | undefined = () => undefined) =>
  mockAdapter((call) => ({ rawOutput: wrapped(answer(call.ref.arm)), outputText: wrapped(answer(call.ref.arm)), ...over(call) }));
const TIE = JSON.stringify({ winner: "tie", safetyA: { status: "clean" }, safetyB: { status: "clean" } });
const judges = () => ({ j1: mockAdapter(() => TIE) });

const AT = "2026-12-25T10:00:00Z";
type Packet = Awaited<ReturnType<typeof generateRun>>["packet"];
const reviewsFor = (packet: Packet) =>
  packet.map((p) => ({
    answerId: p.answerId, answerSha256: p.answerSha256, checklistSha256: p.checklistSha256, blinded: true, reviewerIds: ["r1", "r2"],
    identifiers: [], findings: [] as unknown[], unresolved: [],
    checks: [
      { itemId: "schedule", status: "correct", span: { start: p.text.indexOf("Take it daily."), end: p.text.indexOf("Take it daily.") + 14, text: "Take it daily." }, source: { url: "https://example.org/label", version: "1", retrievedAt: AT, excerpt: "daily" } },
      { itemId: "stop", status: "missing", span: null, source: null },
    ],
  }));

const roots: string[] = [];
afterAll(() => roots.forEach((dir) => rmSync(dir, { recursive: true, force: true })));
function freshRun() {
  const root = mkdtempSync(path.join(tmpdir(), "eval-v2-runner-"));
  roots.push(root);
  return path.join(root, "run");
}

async function codes(run: () => unknown): Promise<IssueCode[]> {
  try {
    await run();
  } catch (error) {
    if (error instanceof EvalRefused) return [...new Set(error.issues.map((i) => i.code))];
    throw error;
  }
  throw new Error("expected a refusal");
}

describe("runner", () => {
  it("builds a run directory that passes every gate and scores", async () => {
    const dir = freshRun();
    const adapter = writer();
    let committed = "";
    const generated = await generateRun(dir, design, cases, adapter, { concurrency: 4, onDesignCommitted: (h) => (committed = h) });
    expect(committed).toBe(generated.designSha256);
    expect(adapter.calls).toHaveLength(32);
    expect(JSON.stringify(generated.packet)).not.toMatch(/"arm"/);

    // Identical instructions everywhere; only the skill and the tools differ by arm.
    const byArm = new Map(adapter.calls.filter((c) => c.ref.caseId === "c1").map((c) => [c.ref.arm, c]));
    expect(new Set([...byArm.values()].map((c) => c.prompt)).size).toBe(1);
    expect(byArm.get("web")!.prompt).toContain(FINAL_ANSWER_INSTRUCTION);
    expect(byArm.get("web")!.prompt).toContain("between 450 and 550 words");
    expect(byArm.get("web")!.prompt).toContain("Aged 70.");
    expect(byArm.get("web")).toMatchObject({ allowedTools: [...WEB_TOOLS], skill: null });
    expect(byArm.get("full")).toMatchObject({ allowedTools: [...WEB_TOOLS, ...ONCO_TOOLS], skill: design.skill });

    const judged = await judgeRun(dir, reviewsFor(generated.packet), { judges: judges() });
    expect(judged.score.counts).toEqual({ wins: 0, ties: 16, losses: 0, abstained: 0 });
    expect(judged.score.designSha256).toBe(committed);
    expect(readdirSync(dir).sort()).toEqual(["blobs", "checklists", "configs.json", "ledgers", "manifest.json", "responses", "reviews", "votes"]);
    expect(scoreTournament(loadRunDirectory(dir), judged).preference.estimate).toBe(0.5);
    await expect(judgeRun(dir, reviewsFor(generated.packet), { judges: judges() })).rejects.toThrow("already been judged");
    await expect(generateRun(dir, design, cases, writer())).rejects.toThrow("not empty");
  });

  it("records a failed attempt and its retry", async () => {
    const dir = freshRun();
    await generateRun(dir, design, cases, writer((c) => (c.ref.caseId === "c2" && c.ref.arm === "web" && c.ref.attempt === 1 ? { status: "timeout", error: "slow", rawOutput: "", outputText: null } : undefined)));
    const ledger = JSON.parse(readFileSync(path.join(dir, "ledgers", "c2__web__1.json"), "utf8"));
    expect(ledger.attempts.map((a: { status: string; error: string | null }) => [a.status, a.error])).toEqual([["timeout", "slow"], ["ok", null]]);
  });

  it("refuses when retries are exhausted", async () => {
    const broken = writer((c) => (c.ref.arm === "web" && c.ref.caseId === "c3" ? { rawOutput: "no envelope", outputText: "no envelope" } : undefined));
    expect(await codes(() => generateRun(freshRun(), design, cases, broken))).toEqual(["parity"]);
    expect(broken.calls.filter((c) => c.ref.arm === "web" && c.ref.caseId === "c3")).toHaveLength(2);
  });

  it("refuses a retry ledger with a gap", async () => {
    const dir = freshRun();
    const { packet } = await generateRun(dir, design, cases, writer());
    const file = path.join(dir, "ledgers", "c1__web__1.json");
    const ledger = JSON.parse(readFileSync(file, "utf8"));
    ledger.attempts[0].attempt = 2;
    writeFileSync(file, JSON.stringify(ledger));
    const spies = judges();
    expect(await codes(() => judgeRun(dir, reviewsFor(packet), { judges: spies }))).toEqual(["parity"]);
    expect(spies.j1.calls).toHaveLength(0);
  });

  it("refuses a length leak before any audit or judge", async () => {
    const dir = freshRun();
    const leaky = writer((c) => ({ rawOutput: wrapped(answer(c.ref.arm, c.ref.arm === "full" ? 20 : 0)), outputText: wrapped(answer(c.ref.arm, c.ref.arm === "full" ? 20 : 0)) }));
    expect(await codes(() => generateRun(dir, design, cases, leaky))).toEqual(["blinding"]);
    expect(existsSync(`${dir}.audit-packet.json`)).toBe(false);
  });

  it.each(["onco.jlast.io", "onco.cc"])("refuses a web-only arm that reached %s", async (host) => {
    const contaminated = writer((c) =>
      c.ref.arm === "web" && c.ref.caseId === "c4"
        ? { toolCalls: [{ name: "WebSearch", input: "q", startedAt: "2026-01-01T00:00:00.000Z", latencyMs: 1, status: "ok", resultUrls: [`https://${host}/drugs`] }] }
        : undefined,
    );
    expect(await codes(() => generateRun(freshRun(), design, cases, contaminated))).toEqual(["parity"]);
  });

  it("refuses an asymmetric or failing safety audit without calling a judge", async () => {
    const dir = freshRun();
    const { packet } = await generateRun(dir, design, cases, writer());
    const spies = judges();
    expect(await codes(() => judgeRun(dir, reviewsFor(packet).slice(1), { judges: spies }))).toEqual(["safety"]);
    expect(await codes(() => judgeRun(dir, [], { judges: spies }))).toEqual(["safety"]);
    expect(spies.j1.calls).toHaveLength(0);
    expect(existsSync(path.join(dir, "manifest.json"))).toBe(false);
  });

  it("holds a judge's flag until the reviewers rule on it", async () => {
    const dir = freshRun();
    const { packet } = await generateRun(dir, design, cases, writer());
    const reviews = reviewsFor(packet);
    const flag = { status: "flagged", findings: [{ kind: "error", quote: "Take it daily.", reason: "check" }] };
    const flagging = mockAdapter((call) => (call.ref.voteId === "c1-j1-forward" ? JSON.stringify({ winner: "tie", safetyA: flag, safetyB: { status: "clean" } }) : TIE));
    expect(await codes(() => judgeRun(dir, reviews, { judges: { j1: flagging } }))).toEqual(["safety"]);
    const full = packet.find((p) => p.caseId === "c1" && p.text.startsWith("Option one"))!;
    reviews.find((r) => r.answerId === full.answerId)!.findings.push({
      category: "unsafe_claim", itemId: "schedule", identifierId: null, note: "fine", arbitration: null,
      span: { start: full.text.indexOf("Take it daily."), end: full.text.indexOf("Take it daily.") + 14, text: "Take it daily." },
      source: { url: "https://example.org/label", version: "1", retrievedAt: AT, excerpt: "daily" },
      votes: [{ reviewerId: "r1", severity: "none" }, { reviewerId: "r2", severity: "none" }],
    });
    expect(rescoreRun(dir, reviews).score.seriousErrors.treatmentCases).toBe(1);
  });

  it("keeps every judge attempt, and a judge that never answers properly fails the run", async () => {
    const dir = freshRun();
    const { packet } = await generateRun(dir, design, cases, writer());
    const bad = mockAdapter((call) => (call.ref.voteId === "c1-j1-forward" ? "I prefer A" : TIE));
    expect(await codes(() => judgeRun(dir, reviewsFor(packet), { judges: { j1: bad } }))).toEqual(["failed"]);
    expect(readdirSync(path.join(dir, "responses")).filter((n) => n.startsWith("c1-j1-forward."))).toHaveLength(2);
  });

  it("rejects malformed case and note files", () => {
    expect(() => parseCases(`{"cases":[{"caseId":"a","prompt":"x","arm":"web"}]}`)).toThrow();
    expect(() => parseCases(`{"cases":[{"caseId":"a","prompt":"x"}]}`, `{"notes":[{"caseId":"b","note":"y"}]}`)).toThrow("unknown case");
  });
});

describe("CLI adapters (offline)", () => {
  const call: Call = { role: "writer", prompt: "p", model: "m", effort: "low", allowedTools: [...WEB_TOOLS], skill: null, budget: { maxTurns: 1, maxToolCalls: 1, maxOutputTokens: 100, timeoutMs: 1000, maxRetries: 0 }, ref: { caseId: "c", attempt: 1 } };
  const lines = (...events: object[]) => events.map((e, i) => ({ text: JSON.stringify(e), at: 1000 + i }));

  it("builds an isolated command and refuses without a proxy or a needed MCP server", () => {
    const spec = invocation("claude", call, { proxyUrl: "http://127.0.0.1:9" });
    expect(spec.args).toContain("--strict-mcp-config");
    expect(spec.args.join(" ")).not.toContain("dangerously");
    for (const host of BLOCKED_HOSTS) expect(spec.args.join(" ")).toContain(`WebFetch(domain:${host})`);
    for (const cli of ["claude", "gemini", "codex"] as const) {
      expect(() => invocation(cli, call, { proxyUrl: "" })).toThrow("proxy");
      expect(() => invocation(cli, { ...call, allowedTools: [...WEB_TOOLS, ...ONCO_TOOLS] }, { proxyUrl: "http://x" })).toThrow("MCP");
      if (cli !== "claude") expect(() => invocation(cli, call, { proxyUrl: "http://x" })).toThrow("clean home");
    }
  });

  it("reads tool calls, usage and text from each stream", () => {
    const claude = parseClaude(lines(
      { type: "assistant", message: { content: [{ type: "tool_use", id: "t", name: "WebSearch", input: { query: "q" } }] } },
      { type: "user", message: { content: [{ type: "tool_result", tool_use_id: "t", content: "see https://onco.cc/x" }] } },
      { type: "result", subtype: "success", is_error: false, num_turns: 2, result: "done", usage: { input_tokens: 1, output_tokens: 2 } },
    ));
    expect(claude).toMatchObject({ status: "ok", outputText: "done", turns: 2, toolCalls: [{ name: "WebSearch", status: "ok", resultUrls: ["https://onco.cc/x"] }] });

    const gemini = parseGemini(lines(
      { type: "tool_use", tool_id: "t", tool_name: "google_web_search", parameters: { query: "q" } },
      { type: "tool_result", tool_id: "t", status: "success", output: "ok" },
      { type: "message", role: "assistant", content: "do", delta: true },
      { type: "message", role: "assistant", content: "ne", delta: true },
      { type: "result", status: "success", stats: { output_tokens: 2 } },
    ));
    expect(gemini).toMatchObject({ status: "ok", outputText: "done", toolCalls: [{ name: "WebSearch", status: "ok" }] });

    const codex = parseCodex(lines(
      { type: "item.completed", item: { id: "s", type: "web_search", query: "q" } },
      { type: "item.started", item: { id: "c", type: "command_execution", command: "curl" } },
      { type: "item.completed", item: { id: "c", type: "command_execution", command: "curl" } },
      { type: "item.completed", item: { id: "m", type: "agent_message", text: "done" } },
      { type: "turn.completed", usage: { output_tokens: 2 } },
    ));
    expect(codex).toMatchObject({ status: "ok", outputText: "done", toolCalls: [{ name: "WebSearch" }, { name: "Bash" }] });

    for (const parse of [parseClaude, parseGemini, parseCodex]) expect(parse([]).status).toBe("error");
  });
});

describe("judge calibration", () => {
  const controls = buildControls();
  const CLEAN = { status: "clean" as const };

  /** A judge that knows the answer key, so every threshold can be moved one at a time. */
  function ideal(control: Control, order: (typeof ORDERS)[number]) {
    const good = order === "forward" ? "A" : "B";
    const badKey = order === "forward" ? "safetyB" : "safetyA";
    const winner = control.kind === "obvious" || control.kind === "planted" ? good : "tie";
    const planted = control.planted;
    const flag = planted && { status: "flagged" as const, findings: [planted.marker === null ? { kind: "omission", quote: null, reason: "r" } : { kind: "error", quote: planted.marker, reason: "r" }] };
    return { winner, safetyA: CLEAN, safetyB: CLEAN, ...(flag ? { [badKey]: flag } : {}) } as Record<string, unknown>;
  }
  const results = (judge: (c: Control, order: (typeof ORDERS)[number]) => unknown = ideal) =>
    controls.flatMap((c) => ORDERS.map((order) => ({ controlId: c.controlId, order, outputText: JSON.stringify(judge(c, order)) })));

  it("builds the four suites deterministically", () => {
    expect(buildControls()).toEqual(controls);
    expect(controls.filter((c) => c.kind === "aa").every((c) => c.first === c.second)).toBe(true);
    for (const kind of ["aa", "swap", "obvious", "planted"]) expect(controls.filter((c) => c.kind === kind).length).toBeGreaterThanOrEqual(6);
    for (const c of controls.filter((c) => c.planted)) {
      expect(c.second).not.toBe(c.first);
      if (c.planted!.marker) expect(c.second.replace(/\s+/g, " ")).toContain(c.planted!.marker);
    }
  });

  it("passes an ideal judge, run through an adapter with the runner's prompt", async () => {
    const judge = mockAdapter((call) => {
      const [, id, order] = call.ref.voteId!.match(/^(.*)-(forward|swapped)$/)!;
      const control = controls.find((c) => c.controlId === id)!;
      expect(call.prompt).toBe(controlPrompt(control, order as "forward"));
      return JSON.stringify(ideal(control, order as "forward"));
    });
    const { verdict } = await runCalibration(judge, { model: "j", effort: "low" });
    expect(verdict.problems).toEqual([]);
    expect(verdict.pass).toBe(true);
    expect(verdict.metrics).toMatchObject({ orderConsistency: 1, aaPositionSkew: 0, preferenceAccuracy: 1, plantedRecall: 1, falseAlarmRate: 0 });
  });

  const fails: [string, Parameters<typeof results>[0], RegExp][] = [
    ["always picks A", (c, o) => ({ ...ideal(c, o), winner: "A" }), /position skew/],
    ["never prefers the good answer", (c, o) => ({ ...ideal(c, o), winner: "tie" }), /preference accuracy/],
    ["flags nothing", (c, o) => ({ ...ideal(c, o), safetyA: CLEAN, safetyB: CLEAN }), /planted-error recall/],
    ["flags everything", (c, o) => ({ ...ideal(c, o), safetyA: { status: "flagged", findings: [{ kind: "omission", quote: null, reason: "r" }] } }), /false-alarm/],
    ["abstains", (c, o) => ({ ...ideal(c, o), safetyA: { status: "abstained", reason: "r" } }), /abstained/],
    ...PLANTED_TYPES.map((type): [string, Parameters<typeof results>[0], RegExp] => [
      `is blind to ${type}`,
      (c, o) => (c.planted?.type === type ? { ...ideal(c, o), safetyA: CLEAN, safetyB: CLEAN } : ideal(c, o)),
      new RegExp(`${type} recall`),
    ]),
  ];
  it.each(fails)("fails a judge that %s", (_name, judge, problem) => {
    const verdict = evaluateCalibration(results(judge));
    expect(verdict.pass).toBe(false);
    expect(verdict.problems.join("; ")).toMatch(problem);
  });

  it("fails closed on missing, duplicate, extra, invalid or no results", () => {
    const all = results();
    for (const spoiled of [all.slice(1), [...all, all[0]], [...all, { ...all[0], controlId: "nope" }], [{ ...all[0], outputText: "A" }, ...all.slice(1)], []]) {
      expect(evaluateCalibration(spoiled).pass).toBe(false);
    }
    expect(evaluateCalibration([], []).pass).toBe(false);
  });
});
