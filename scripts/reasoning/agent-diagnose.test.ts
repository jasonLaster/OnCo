import { describe, expect, it } from "vitest";
import { categorize, diagnose, filesRead, parseTranscript } from "./agent-diagnose";
import { report, type LedgerEvent } from "./ingestion-ledger";

const line = (o: object) => JSON.stringify(o);

describe("agent diagnosis", () => {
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
