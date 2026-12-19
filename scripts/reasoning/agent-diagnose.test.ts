import { describe, expect, it } from "vitest";
import { checkPublic } from "../../packages/convex-mirror/convex/ledgerFormat.js";
import { categorize, COMPACTED, diagnose, filesRead, FIRST_PROMPT, formatDiagnosis, MESSAGES, MODEL_OUTPUT, parseTranscript, split, UNATTRIBUTED } from "./agent-diagnose";
import { report, sinkShares, storedTextSinks, type LedgerEvent, type Run } from "./ingestion-ledger";

const line = (o: object) => JSON.stringify(o);

describe("agent diagnosis", () => {
  it("names no category after a field the public ledger rejects, or the pool's run could not be recorded", () => {
    for (const label of [FIRST_PROMPT, MODEL_OUTPUT, MESSAGES, COMPACTED, UNATTRIBUTED]) {
      expect(() => checkPublic({ sinks: { [label]: 2.3 } }), label).not.toThrow();
    }
  });

  it("charges a Codex tool output for every model request that follows it, and blames a failed exec on the call before it", () => {
    const lines = [
      line({ type: "response_item", payload: { type: "custom_tool_call", call_id: "a", input: "cat src/lib/paper-result.ts" } }),
      line({ type: "response_item", payload: { type: "custom_tool_call_output", call_id: "a", output: "x".repeat(400) } }),
      line({ type: "event_msg", payload: { type: "token_count", info: { last_token_usage: { input_tokens: 900 } } } }),
      line({ type: "response_item", payload: { type: "custom_tool_call", call_id: "b", input: "rg -n foo src" } }),
      line({ type: "event_msg", payload: { type: "item_completed", item: { exit_code: 1 } } }),
      line({ type: "response_item", payload: { type: "custom_tool_call_output", call_id: "b", output: "y".repeat(40) } }),
      line({ type: "event_msg", payload: { type: "token_count", info: { last_token_usage: { input_tokens: 1000 } } } }),
    ];
    const d = diagnose(parseTranscript(lines));
    expect(d).toMatchObject({ provider: "codex", calls: 2, requests: 2, failed: 1, firstPromptTokens: 900, outputTokens: 110,
      residency: 100 * 2 + 10 * 1 });
    expect(d.categories.map(c => [c.category, c.residency, c.failed])).toEqual([["read file", 200, 0], ["search", 10, 1]]);
  });

  it("counts a Claude request once and reads tool results and errors", () => {
    const usage = { input_tokens: 5, cache_read_input_tokens: 100, cache_creation_input_tokens: 0, output_tokens: 1 };
    const lines = [
      line({ type: "assistant", message: { id: "m1", usage, content: [{ type: "tool_use", id: "t1", name: "Read", input: { file_path: "/w/a.ts" } }] } }),
      line({ type: "user", message: { content: [{ type: "tool_result", tool_use_id: "t1", content: [{ type: "text", text: "z".repeat(80) }] }] } }),
      line({ type: "assistant", message: { id: "m2", usage, content: [{ type: "tool_use", id: "t2", name: "Read", input: { file_path: "/w/a.ts" } }] } }),
      line({ type: "assistant", message: { id: "m2", usage, content: [{ type: "text", text: "again" }] } }),
      line({ type: "user", message: { content: [{ type: "tool_result", tool_use_id: "t2", is_error: true, content: "no" }] } }),
      line({ type: "assistant", message: { id: "m3", usage, content: [] } }),
    ];
    const d = diagnose(parseTranscript(lines));
    expect(d).toMatchObject({ provider: "claude", calls: 2, requests: 3, failed: 1, firstPromptTokens: 105, residency: 20 * 2 + 1 * 1 });
    expect(d.rereads).toEqual([{ file: "/w/a.ts", times: 2 }]);
  });

  it("names what a command did and which files it read", () => {
    expect(categorize("npx tsx scripts/reasoning/fulltext-digest.ts --pmid 1")).toBe("digest (paper text)");
    expect(categorize("uv run --script onco_modal.py run")).toBe("modal run");
    expect(categorize("cat scripts/reasoning/fulltext-digest.ts")).toBe("read file");
    expect(categorize("cat ~/.claude/skills/onco-modal-runner/scripts/onco_modal.py | head")).toBe("read file");
    expect(categorize("sed -n '1,20p' src/a.ts")).toBe("read file");
    expect(categorize("git diff --stat")).toBe("git");
    expect(filesRead("cat src/a.ts; head -40 src/b.json | rg x")).toEqual(["src/a.ts", "src/b.json"]);
  });
});

/** An Antigravity response. Its prompt is what was not cached plus what was. */
const ask = (step: number, prompt: number, output: number, calls: string[] = []) => line({ type: "PLANNER_RESPONSE", step_index: step,
  input_tokens: 10, cache_read_tokens: prompt - 10, output_tokens: output, tool_calls: calls.map(name => ({ name, args: {} })) });
const got = (step: number, chars: number, cut = false) => line({ type: "GENERIC", step_index: step, status: "DONE",
  content: "x".repeat(chars), ...(cut ? { truncated_fields: ["content"] } : {}) });
const task = line({ type: "USER_INPUT", step_index: 0, content: "task" });

describe("agent diagnosis of a truncated Antigravity transcript", () => {
  // A 900-token result the transcript cut to 400 characters, a 200-token reply, then a whole and a cut result.
  const lines = [task, ask(1, 1000, 50, ["read_file"]), got(2, 400, true),
    ask(3, 1950, 200, ["run_command", "run_command"]), got(4, 80), got(5, 400, true), ask(6, 2670, 10)];
  const d = diagnose(parseTranscript(lines));

  it("sizes each arrival from prompt growth, not from the stored text", () => {
    expect(d.sinks.map(s => [s.category, s.tokens, s.later, s.residency])).toEqual([
      ["first prompt", 1000, 3, 3000],
      // Stored as 100 tokens: the prompt grew by 950, of which 50 was the model's own.
      ["read file", 900, 2, 1800],
      // 720 gained, 200 the reply. The whole result keeps its 20; the cut one takes the rest of the 520.
      ["other", 500, 1, 500],
      ["model output", 200, 1, 200],
      ["model output", 50, 2, 100],
      ["other", 20, 1, 20],
    ]);
  });

  it("adds up to the input the provider counted and says which part is an estimate", () => {
    expect(d.residency).toBe(1000 + 1950 + 2670);
    expect(d.input).toMatchObject({ tokens: 5620, explainedPct: 100, toolResidency: 2320, splitTurns: 1, splitPct: 9.3,
      truncatedResults: 2, compactions: 0 });
    expect(d.outputTokens).toBe(1420);
    expect(formatDiagnosis(d)).toContain("explains 100% of 6K input tokens");
    expect(formatDiagnosis(d)).toContain("9.3% of input is in 1 turns where several arrivals share the growth");
  });

  it("does not count a compaction's context as explained, and follows a second session in the same file", () => {
    const compacted = [task, ask(1, 1000, 50, ["read_file"]), got(2, 40), ask(3, 3000, 100, ["read_file"]), got(4, 40),
      line({ type: "CHECKPOINT", step_index: 5, content: "summary" }), ask(6, 1500, 10)];
    const c = diagnose(parseTranscript(compacted));
    expect(c.input).toMatchObject({ tokens: 5500, compactions: 1, explainedPct: 90.9 });
    expect(c.categories.find(x => x.category === "compacted context")?.residency).toBe(500);
    // The second session starts again at step 0, with its own first prompt and no growth from the first.
    const two = diagnose(parseTranscript([...lines, task, ask(1, 700, 5)]));
    expect(two.residency).toBe(5620 + 700);
    expect(two.categories.find(x => x.category === "first prompt")?.residency).toBe(3000 + 700);
  });

  it("splits by stored size when nothing is cut or the growth is smaller than what is stored", () => {
    expect(split(300, [{ tokens: 100, truncated: false }, { tokens: 50, truncated: false }])).toEqual([200, 100]);
    expect(split(60, [{ tokens: 100, truncated: true }, { tokens: 50, truncated: false }])).toEqual([40, 20]);
    expect(split(90, [{ tokens: 0, truncated: false }, { tokens: 0, truncated: false }])).toEqual([45, 45]);
  });

  it("tells a sink record sized from growth from one sized from stored text", () => {
    const sinks = sinkShares(lines)!;
    expect(sinks).toMatchObject({ "first prompt": 53.4, "model output": 5.3, "read file": 32 });
    const run = (providers: string[], s?: Record<string, number>) => ({ usage: { providers }, sinks: s }) as unknown as Run;
    expect(storedTextSinks(run(["antigravity"], sinks))).toBe(false);
    expect(storedTextSinks(run(["antigravity"], { "read file": 47.3 }))).toBe(true);
    expect(storedTextSinks(run(["codex"], { "read file": 47.3 }))).toBe(false);
    expect(storedTextSinks(run(["antigravity"]))).toBe(false);
  });
});

describe("improvement loop", () => {
  it("reports each process change against the pool runs before and after it, leaving other kinds out", () => {
    const run = (pool: string, at: string, input: number, kind?: string): LedgerEvent => ({ event: "run", at, pool, branch: "b", commit: "c",
      base: "a", pmids: ["1"], resultsAdded: 10, resultsChanged: 0, filesChanged: 1, modalRuns: 1, modalSeconds: 60, ...(kind ? { kind } : {}),
      trajectory: { settings: ["m/medium"], total: {requests:1,uncached:input,read:0,output:0,reasoning:null}, complete:true, afterGate:null },
      usage: { input, cached: 0, output: 0, peakContext: 0, toolCalls: 0, commands: 0, failedCommands: 0, minutes: 0, sessions: 1 } });
    const events: LedgerEvent[] = [run("1", "2026-12-01", 5000), run("2", "2026-12-02", 7000),
      { event: "improve", at: "2026-12-03", hypothesis: "digest first", change: "abc", metric: "inputTokensPerResult" },
      run("3", "2026-12-04", 2000), run("fix-1", "2026-12-04", 90000, "fix")];
    for (const pool of ["1","2","3"]) events.push({ event:"brief-replay", pool, briefHash:"hash", renderedHash:"rendered" });
    const r = report(events);
    expect(r.medians.pools).toBe(3);
    expect(r.rows.find(x => x.pool === "fix-1")?.kind).toBe("fix");
    // The two per-result costs are 500 and 700. Their median is the midpoint.
    expect(r.improvements).toEqual([{ at: "2026-12-03", hypothesis: "digest first", change: "abc", metric: "inputTokensPerResult",
      beforeRuns: 2, afterRuns: 1, comparisons: [{ stratum: "m/medium:hash",
        before: { runs: 2, value: 600 }, after: { runs: 1, value: 200 } }] }]);
  });
});
