import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { brief, deal, duplicates, filterCandidates, preflight, openAssignments, report, resultDelta, summarizeRollout,
  spanReceipt, verificationYield, type LedgerEvent } from "./ingestion-ledger";

const assign = (pool: string, pmids: string[], wave = "w1"): LedgerEvent =>
  ({ event: "assign", at: "2026-12-12T00:00:00Z", wave, pool, pmids });

describe("ingestion ledger", () => {
  it("attributes an in-flight pool to its original brief even if its run is recorded again", () => {
    const run = { event: "run" as const, at: "2026-12-14T00:00:00Z", pool: "1", branch: "b", base: "a", commit: "c",
      pmids: ["10"], resultsAdded: 1, resultsChanged: 0, filesChanged: 1, modalRuns: 2, modalSeconds: 5 };
    const { improvements } = report([assign("1", ["10"]),
      { event: "improve", at: "2026-12-13T00:00:00Z", hypothesis: "fewer retries", change: "x", metric: "modalRuns" },
      run, { ...run, modalRuns: 3 }, { ...run, pool: "legacy" }]);
    expect(improvements[0]).toMatchObject({ beforeRuns: 1, afterRuns: 1, comparisons: [] });
  });

  it("keeps frozen holdout reports out of routine pool assignments", () => {
    expect(filterCandidates(["40674053", "123"], { fullText: new Set(), open: new Map() })).toEqual({
      keep: ["123"], skipped: [{ pmid: "40674053", reason: "reserved for the blinded cohort pilot" }],
    });
  });

  it("filters covered, held and duplicate papers before doing any network work", async () => {
    const events = [assign("1", ["10"]), assign("2", ["20"]),
      { event: "merge", at: "", pool: "2", commit: "x", dropped: [] } as LedgerEvent];
    const ctx = { fullText: new Set(["5"]), open: openAssignments(events) };
    const ids = ["5", "10", "20", "30", "40", "40", "50"];
    expect(filterCandidates(ids, ctx).keep).toEqual(["20", "30", "40", "50"]);
    const checked: string[] = [];
    const plan = await preflight(ids, ctx, 1, {
      async pmcids(batch) {
        expect(batch).toEqual(["20", "30", "40", "50"]);
        return new Map([["30", "PMC3"], ["40", "PMC4"], ["50", "PMC5"]]);
      },
      async xmlFor(pmid) {
        checked.push(pmid);
        if (pmid === "30") throw new Error("empty article body");
        return { provider: "cache", sha256: "abc", cached: true, article: { tables: [{}], supplements: [] } };
      },
    });
    expect(checked).toEqual(["30", "40"]);
    expect([...plan.sources.keys()]).toEqual(["40"]);
    expect(plan.skipped.map(s => s.reason)).toEqual(["already has full-text results",
      "assigned to pool 1, not yet merged", "no PMC mapping", "empty article body"]);
    expect(plan.stats).toMatchObject({ resolved: 4, probed: 2, cached: 1, ready: 1 });
  });

  it("deals candidates in order and never gives a pool more than its share", () => {
    expect(deal(["a", "b", "c", "d", "e"], ["p", "q"], 2)).toEqual({ p: ["a", "c"], q: ["b", "d"] });
    expect(deal(["a"], ["p", "q"], 2)).toEqual({ p: ["a"], q: [] });
  });

  it("shares at least 90% of each rendered brief before the pool block", () => {
    const template = readFileSync("docs/ingestion/POOL-BRIEF.md", "utf8");
    const assignments = [
      { POOL: "444", WAVE: "2026-12-w78", BASE: "44ca43252", PMIDS: "35036074 (PMC8757480), 33533487 (PMC8048810)",
        BASELINE: "Shared wave baseline: `/tmp/wave-44ca43252.json`." },
      { POOL: "501", WAVE: "2026-12-w90", BASE: "abcdef123", PMIDS: "11111111 (PMC1111111), 22222222 (PMC2222222)",
        BASELINE: "No wave baseline supplied. Report the current score only." },
    ];
    const prefixes = assignments.map(fill => {
      const rendered = Buffer.from(brief(template, fill));
      const start = rendered.indexOf(`Pool ${fill.POOL} (wave ${fill.WAVE})`);
      expect(start / rendered.length).toBeGreaterThanOrEqual(0.9);
      const block = rendered.subarray(start).toString();
      for (const value of Object.values(fill)) expect(block).toContain(value);
      expect(block).toContain(`scripts/wave-${fill.BASE}.json`);
      return rendered.subarray(0, start);
    });
    expect(prefixes[0].equals(prefixes[1])).toBe(true);
  });

  it("fills a brief and leaves an unknown placeholder visible", () => {
    expect(brief("Pool {{POOL}}: {{PMIDS}} {{NOPE}}", { POOL: "9", PMIDS: "1, 2" })).toBe("Pool 9: 1, 2 {{NOPE}}");
  });

  it("adds review checks to new pools and reproduces both pre-review briefs byte for byte", async () => {
    const { poolBrief, readLedger } = await import("./ingestion-ledger");
    const { sha256 } = await import("./abstract-source");
    const events = readLedger();
    // Rendered before the template change, without an optional baseline.
    for (const [pool, hash] of [
      ["479", "a9fccf42acc850e59a2d2b74c59068e721169d9001bc7dd60059915e2535c769"],
      ["478", "6efd7373b26bfd128d1cc0e4692cfb1c2e121e5445f5597a98afa929f1789465"],
    ]) {
      const saved = events.find(e => e.event === "assign" && e.pool === pool);
      if (saved?.event !== "assign") throw Error("Missing assignment " + pool);
      expect(sha256(poolBrief(saved).rendered)).toBe(hash);
      const fresh = { ...saved, briefHash: undefined };
      expect(sha256(poolBrief(fresh, undefined, saved.briefHash).rendered)).toBe(hash);
      const current = poolBrief(fresh);
      expect(current.briefHash).not.toBe(saved.briefHash);
      expect(current.rendered).toContain("check-paper-result-reviews.ts <pmids>");
      expect(current.rendered).toContain("check-paper-result-reviews.ts --unanswered <pmids>");
      expect(() => poolBrief({ ...saved, briefHash: "0".repeat(64) })).toThrow("template differs");
    }
  });

  it("reads cost from a Codex rollout: last cumulative token count, peak context, calls and failed commands", () => {
    const line = (o: object) => JSON.stringify(o);
    const usage = summarizeRollout([
      line({ timestamp: "2026-12-12T00:00:00Z", type: "session_meta", payload: { cwd: "/w" } }),
      line({ timestamp: "2026-12-12T00:01:00Z", type: "response_item", payload: { type: "custom_tool_call" } }),
      line({ timestamp: "2026-12-12T00:01:00Z", type: "event_msg", payload: { type: "item_completed", item: { exit_code: 0 } } }),
      line({ timestamp: "2026-12-12T00:02:00Z", type: "response_item", payload: { type: "function_call" } }),
      line({ timestamp: "2026-12-12T00:02:00Z", type: "event_msg", payload: { type: "item_completed", item: { exit_code: 2 } } }),
      line({ timestamp: "2026-12-12T00:03:00Z", type: "event_msg", payload: { type: "token_count", info: {
        total_token_usage: { input_tokens: 100, cached_input_tokens: 90, output_tokens: 5 }, last_token_usage: { input_tokens: 60 } } } }),
      line({ timestamp: "2026-12-12T00:10:00Z", type: "event_msg", payload: { type: "token_count", info: {
        total_token_usage: { input_tokens: 300, cached_input_tokens: 250, output_tokens: 9 }, last_token_usage: { input_tokens: 40 } } } }),
    ]);
    expect(usage).toEqual({ input: 300, cached: 250, output: 9, peakContext: 60, toolCalls: 2, commands: 2,
      failedCommands: 1, minutes: 10, sessions: 1, providers: ["codex"] });
  });

  it("counts results added and changed per PMID, not rows merely carried over", () => {
    const before = { "1": [{ id: "a" }, { id: "b", v: 1 }] } as never;
    const after = { "1": [{ id: "a" }, { id: "b", v: 2 }, { id: "c" }], "2": [{ id: "d" }] } as never;
    expect(resultDelta(before, after)).toEqual({ added: 2, changed: 1, pmids: ["1", "2"] });
  });

  it("reports every PMID that went to more than one pool, and cost per result", () => {
    const events: LedgerEvent[] = [assign("1", ["10", "11"]), assign("2", ["11"]),
      { event: "run", at: "", pool: "1", branch: "b", commit: "c", base: "a", pmids: ["10", "11"], resultsAdded: 8,
        resultsChanged: 2, filesChanged: 3, modalRuns: 2, modalSeconds: 600,
        usage: { input: 1000, cached: 900, output: 10, peakContext: 50, toolCalls: 4, commands: 4, failedCommands: 1, minutes: 5, sessions: 1 } }];
    expect(Object.fromEntries(duplicates(events))).toEqual({ "11": ["1", "2"] });
    const r = report(events);
    expect(r.rows[0]).toMatchObject({ pool: "1", wave: "w1", inputTokensPerResult: 100, uncachedInput: 100, failedCommandPct: 25, modalMinutes: 10 });
  });
});

describe("Claude transcripts", () => {
  it("counts each request once, though its usage repeats on every content block, and reads tool errors", async () => {
    const { summarizeClaudeTranscript } = await import("./ingestion-ledger");
    const line = (o: object) => JSON.stringify(o);
    const usage = { input_tokens: 2, cache_read_input_tokens: 100, cache_creation_input_tokens: 50, output_tokens: 7 };
    const u = summarizeClaudeTranscript([
      line({ timestamp: "2026-12-12T00:00:00Z", type: "assistant", message: { id: "m1", model: "claude-opus-5-5", usage, content: [{ type: "text" }] } }),
      line({ timestamp: "2026-12-12T00:00:01Z", type: "assistant", message: { id: "m1", model: "claude-opus-5-5", usage, content: [{ type: "tool_use" }] } }),
      line({ timestamp: "2026-12-12T00:00:02Z", type: "user", message: { content: [{ type: "tool_result", is_error: true }] } }),
      line({ timestamp: "2026-12-12T00:03:00Z", type: "assistant", message: { id: "m2", model: "claude-opus-5-5",
        usage: { input_tokens: 1, cache_read_input_tokens: 300, cache_creation_input_tokens: 0, output_tokens: 3 }, content: [{ type: "tool_use" }] } }),
      line({ timestamp: "2026-12-12T00:03:01Z", type: "user", message: { content: [{ type: "tool_result" }] } }),
    ]);
    expect(u).toEqual({ input: 453, cached: 400, cacheWrite: 50, output: 10, peakContext: 301, toolCalls: 2, commands: 2,
      failedCommands: 1, minutes: 3.02, sessions: 1, providers: ["claude"], models: ["claude-opus-5-5"] });
  });
});

describe("Antigravity transcripts", () => {
  it("counts Antigravity Sonnet turns, tool errors and worktree matching without matching coordinator transcripts", async () => {
    const { antigravityTranscriptsFor, summarizeAntigravityTranscript } = await import("./ingestion-ledger");
    const { trajectory } = await import("./worker-trajectory");
    const line = (o: object) => JSON.stringify(o);
    const lines = [
      line({ step_index: 0, type: "USER_INPUT", status: "DONE", created_at: "2026-12-14T00:00:00Z", content: "Pool 377" }),
      line({ step_index: 1, type: "PLANNER_RESPONSE", status: "DONE", created_at: "2026-12-14T00:00:10Z",
        model: "claude-sonnet-5-5-medium", input_tokens: 1000, cache_read_tokens: 0, output_tokens: 120,
        tool_calls: [{ name: "read_file", args: { Path: "/tmp/worktrees/onco-reference/t3-ag-pool/docs/ingestion/POOL-BRIEF.md" } }] }),
      line({ step_index: 2, type: "GENERIC", status: "ERROR", created_at: "2026-12-14T00:00:12Z", content: "missing" }),
      line({ step_index: 3, type: "PLANNER_RESPONSE", status: "DONE", created_at: "2026-12-14T00:03:10Z",
        model: "claude-sonnet-5-5-medium", input_tokens: 300, cache_read_tokens: 1000, output_tokens: 80,
        tool_calls: [{ name: "run_command", args: { CommandLine: "npx tsx scripts/reasoning/pool-kit.ts" } }] }),
      line({ step_index: 4, type: "GENERIC", status: "DONE", created_at: "2026-12-14T00:03:12Z", content: "ok" }),
    ];
    expect(summarizeAntigravityTranscript(lines)).toEqual({
      input: 2300, cached: 1000, output: 200, peakContext: 1300, toolCalls: 2, commands: 2,
      failedCommands: 1, minutes: 3.2, sessions: 1, providers: ["antigravity"], models: ["claude-sonnet-5-5"],
    });
    expect(trajectory([lines], Date.parse("2026-12-14T00:01:00Z"))).toEqual({
      settings: ["claude-sonnet-5-5/medium"],
      total: { requests: 2, uncached: 1300, read: 1000, output: 200, reasoning: null },
      afterGate: { requests: 1, uncached: 300, read: 1000, output: 80, reasoning: null },
      complete: true,
    });

    const { mkdtempSync, mkdirSync, writeFileSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const root = mkdtempSync(join(tmpdir(), "ag-ledger-"));
    const workerLog = join(root, "hash", "antigravity-acp", "brain", "worker-1", ".system_generated", "logs", "transcript.jsonl");
    const coordLog = join(root, "hash", "antigravity-acp", "brain", "coord-1", ".system_generated", "logs", "transcript.jsonl");
    mkdirSync(join(workerLog, ".."), { recursive: true });
    mkdirSync(join(coordLog, ".."), { recursive: true });
    writeFileSync(workerLog, lines.join("\n"));
    writeFileSync(coordLog, [
      ...lines,
      line({ step_index: 5, type: "PLANNER_RESPONSE", status: "DONE", created_at: "2026-12-14T00:04:00Z",
        model: "gemini-4-neon-high", input_tokens: 10, cache_read_tokens: 100, output_tokens: 10,
        tool_calls: [{ name: "mcp_t3-code_delegate_task", args: {} }] }),
    ].join("\n"));
    expect(antigravityTranscriptsFor("/tmp/worktrees/onco-reference/t3-ag-pool", root)).toEqual([workerLog]);
  });
});

describe("verified yield", () => {
  it("separates model costs, mixed sessions and unknown models without guessing", () => {
    const u = summarizeRollout(["b", "a", "a"].map(model =>
      JSON.stringify({ type: "turn_context", payload: { model } })));
    expect(u.models).toEqual(["a", "b"]);
    const pools = [["claude-sonnet-5-5", "<synthetic>"], ["claude-opus-5-5"], u.models, undefined];
    const r = report(pools.map((models, i) => ({
      event: "run", at: "", pool: String(i), branch: "b", commit: "c", base: "a", pmids: ["10"],
      resultsAdded: 2, resultsChanged: 0, filesChanged: 1, modalRuns: 1, modalSeconds: 5,
      usage: { ...u, providers: [i < 2 ? "claude" : "codex"], models, input: 300, cached: 200, output: 60 },
      verification: i ? undefined : { byPmid: { "10": 2 }, checked: 2 },
    })));
    expect(Object.keys(r.byModel)).toEqual(["claude/claude-opus-5-5", "claude/claude-sonnet-5-5", "codex/a+b", "codex/unknown"]);
    expect(r.byModel["claude/claude-sonnet-5-5"]).toMatchObject({ pools: 1, uncachedPerVerifiedResult: 50, outputPerVerifiedResult: 30 });
    expect(r.byModel["codex/unknown"].outputPerVerifiedResult).toBeNull();
  });

  it("credits a checked source and quote once, excluding mismatches and ambiguous IDs", () => {
    const a = { event: "assign" as const, at: "", pool: "1", wave: "w1", pmids: ["123"],
      sources: { "123": { pmcid: "PMC1", sha256: "source", provider: "cache", tables: 0, supplements: 0 } } };
    const c = { pmid: "123", pmcid: "PMC1", sha256: "source", result: "r", status: "matched-body", quoteHash: "quote" };
    const rows = [{ pmid: "123", id: "r", quoteHash: "quote" }];
    expect(verificationYield(rows, a, [c]).byPmid).toEqual({ "123": 1 });
    for (const checks of [[], [c, c], [{ ...c, quoteHash: "stale" }], [{ ...c, sha256: "other" }], [{ ...c, status: "mismatch" }]])
      expect(verificationYield(rows, a, checks).byPmid).toEqual({});
  });

  it("credits a matched caption in both the receipt and the verified PMID count", () => {
    const a = { event: "assign" as const, at: "", pool: "1", wave: "w", pmids: ["123"],
      sources: { "123": { pmcid: "PMC1", sha256: "xml", provider: "cache", tables: 0, supplements: 0 } } };
    const checks = ["matched-figure-caption", "in-figure", "matched-unknown"].map(status =>
      ({ pmid: "123", pmcid: "PMC1", sha256: "xml", result: status, status, location: "Figure 1d caption", quoteHash: "quote" }));
    const changes = checks.map(({ pmid, result, location, quoteHash }) => ({ pmid, id: result, location, quoteHash }));
    expect(spanReceipt(checks)).toMatchObject({ matched: 1, supplements: 0,
      statuses: { "matched-figure-caption": 1, "in-figure": 1, other: 1 } });
    expect(verificationYield(changes, a, checks)).toEqual({ checked: 3, byPmid: { "123": 1 } });
  });

  it("credits one result only when both its source and its current header have unique matching receipts", () => {
    const a = { event: "assign" as const, at: "", pool: "1", wave: "w", pmids: ["123"],
      sources: { "123": { pmcid: "PMC1", sha256: "xml", provider: "cache", tables: 1, supplements: 0 } } };
    const changes: NonNullable<Parameters<typeof resultDelta>[2]> = [];
    resultDelta({}, { "123": [{ id: "r", source: { section: "full-text", text: "Response" },
      contextHeader: { location: "Table 1", text: "A (n=12)" } }] }, changes);
    const c = { pmid: "123", pmcid: "PMC1", sha256: "xml", result: "r", status: "matched-body", quoteHash: changes[0].quoteHash };
    const header = { ...c, result: "r#contextHeader", location: "Table 1", status: "matched-table", quoteHash: changes[0].header!.quoteHash };
    expect(verificationYield(changes, a, [c, header])).toEqual({ checked: 1, byPmid: { "123": 1 } });
    for (const checks of [[c], [header], [c, header, header], [c, { ...header, quoteHash: "old" }], [c, { ...header, status: "mismatch" }]])
      expect(verificationYield(changes, a, checks).byPmid).toEqual({});
  });

  it("counts only retained verified results and distinguishes an unknown first batch from a failed one", () => {
    const run = { event: "run" as const, at: "", pool: "1", branch: "b", base: "a", commit: "c", pmids: ["10", "20"],
      resultsAdded: 10, resultsChanged: 0, filesChanged: 1, modalRuns: 2, modalSeconds: 5,
      verification: { byPmid: { "10": 2, "20": 3 }, checked: 6 },
      usage: { input: 1000, cached: 900, output: 10, peakContext: 5, toolCalls: 4, commands: 4, failedCommands: 0, minutes: 1, sessions: 1 } };
    const r = report([assign("1", ["10", "20"]), { ...run, firstBatchPassed: false },
      { event: "merge", at: "", commit: "d", pool: "1", dropped: ["20"] }, { ...run, pool: "2", verification: undefined }]);
    expect(r.rows[0]).toMatchObject({ verifiedResults: 2, quotedPaperPct: 50, uncachedPerVerifiedResult: 50 });
    expect(r.rows[1].uncachedPerVerifiedResult).toBeNull();
    expect(r.firstBatch).toEqual({ assessed: 1, passed: 0 });
  });
});

it("recognizes the first combined gate batch and reads the latest verifier log for that branch", async () => {
  const { modalFor, rolloutsFor } = await import("./ingestion-ledger");
  const { mkdtempSync, mkdirSync, writeFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  const { tmpdir } = await import("node:os");
  const root = mkdtempSync(join(tmpdir(), "onco-traces-"));
  for (const run of ["001", "002", "003"]) {
    const dir = join(root, run);
    mkdirSync(join(dir, "jobs"), { recursive: true });
    const jobs = [{ name: "before" }, { name: "spans", cmd: "tsx verify-fulltext-spans.ts --json" }];
    if (run !== "001") jobs.push({ name: "ts", cmd: "npm run typecheck" });
    writeFileSync(join(dir, "meta.json"), JSON.stringify({ branch: "pool", jobs }));
    writeFileSync(join(dir, "summary.json"), JSON.stringify(run === "002"
      ? { ok: false, failed: ["eval", "private-label"], jobs: [{ job: "eval", exit: 143 }] }
      : { ok: true }));
    writeFileSync(join(dir, "jobs/spans.log"), "{}");
  }
  expect(modalFor("pool", root)).toMatchObject({ runs: 3, firstBatchPassed: false,
    firstBatchFailures: ["eval(143)", "other"], spans: join(root, "003/jobs/spans.log") });
  writeFileSync(join(root, "one.jsonl"), JSON.stringify({ cwd: "/w" }));
  writeFileSync(join(root, "two.jsonl"), '{}\n{"cwd":"/w"}');
  expect(rolloutsFor("/w", [root])).toEqual([join(root, "one.jsonl")]);
});

it("keeps distinct checks for diagnostic results without a graph ID", () => {
  const first = { source: { section: "full-text", text: "first" } };
  const second = { source: { section: "full-text", text: "second" } };
  const changes: NonNullable<Parameters<typeof resultDelta>[2]> = [];
  expect(resultDelta({ "123": [first] }, { "123": [first, second] }, changes, "src/data/paper-results-screen.json"))
    .toEqual({ added: 1, changed: 0, pmids: ["123"] });
  expect(changes.map(c => c.id)).toEqual(["paper-results-screen.json#123[1]"]);
});

it("skips explicit reviews without cancer results but keeps unfinished assignments eligible after merge", () => {
  const events: LedgerEvent[] = [assign("1", ["10", "11"]),
    { event: "merge", at: "2026-12-13T00:00:00Z", pool: "1", commit: "a", dropped: [], noCancerResults: ["10"] }];
  expect(filterCandidates(["10", "11"], { fullText: new Set(), open: openAssignments(events),
    noCancerResults: new Set(["10"]) })).toEqual({
    keep: ["11"], skipped: [{ pmid: "10", reason: "reviewed without cancer results" }],
  });
});

it("preserves worker spend after a coordinator rescue and keeps unresolved siblings held", async () => {
  const { audit, exits } = await import("./audit-ingestion-traces");
  const run = { event: "run" as const, at: "", pool: "1", branch: "b", base: "a", commit: "c",
    pmids: ["10"], resultsAdded: 1, resultsChanged: 0, filesChanged: 1, modalRuns: 2, modalSeconds: 5 };
  const events: LedgerEvent[] = [assign("1", ["10","11","12"]), run, run,
    { event: "disposition", pool: "1", at: "", pmids: ["11","12"], reason: "blocked" },
    { event: "merge", pool: "1", at: "", commit: "d", dropped: [] },
    { ...run, kind: "coordinator", commit: "e", pmids: ["11"] },
    { event: "brief-replay", pool: "1", briefHash: "abc", renderedHash: "xyz" }];
  expect(report(events).rows.map(r => [r.kind,r.briefHash])).toEqual([["pool","abc"],["coordinator","abc"]]);
  expect(audit(events)).toMatchObject({ workers: 1, superseded: 1, missingBrief: 0, missingRequest: 1,
    byState: { merged: 1, coordinator: 1, blocked: 1 } });
  expect([...openAssignments(events).keys()]).toEqual(["12"]);
  expect(exits(["a","b"], [JSON.stringify({ event:"end", phase:"command", job:"a", exit:1 })]))
    .toEqual({ missing:1, failed:1, recovered:[] });
  expect(exits(["a","b"], [], [{ job:"a", exit:137 }])).toEqual({ missing:2, failed:0, recovered:[137] });
});

it("requires a paper disposition and keeps incomplete span receipts distinct from verified rows", async () => {
  const { unaccounted } = await import("./ingestion-ledger");
  const merge = { event: "merge" as const, pool: "2", at: "", commit: "ab", dropped: ["2"] };
  expect(unaccounted([assign("2",["1","2"])],merge)).toEqual(["1"]);
  expect(unaccounted([assign("2",["1","2"])],{...merge,noCancerResults:["1"]})).toEqual([]);
  const check = { pmid:"1", pmcid:"PMC2", result:"a", status:"matched-supplement" };
  const receipt = spanReceipt([check,{...check,result:"b",status:"in-supplementary-appendix"}],{strict:false,supplements:true});
  expect(receipt).toMatchObject({spans:2, matched:1, supplements:1, strict:false, includeSupplements:true});
  expect(spanReceipt([check]).strict).toBeNull();
  expect(spanReceipt([check]).digest).not.toBe(receipt.digest);
});

it("names every registered pool that is missing an assign, run or merge event", async () => {
  const { unrecordedPools } = await import("./ingestion-ledger");
  const registry = [168, 431, 433, 434].map(n => `import { pool${n} } from "./ingestion-backfill-pool${n}";`).join("\n");
  const run = { event: "run" as const, at: "", pool: "431", branch: "b", base: "a", commit: "c",
    pmids: ["10"], resultsAdded: 1, resultsChanged: 0, filesChanged: 1, modalRuns: 0, modalSeconds: 0 };
  const events: LedgerEvent[] = [assign("431", ["10"]), run, { event: "merge", at: "", pool: "431", commit: "d", dropped: [] },
    assign("434", ["20"]), { ...run, pool: "434", kind: "fix" }];
  // A fix or rescue run does not stand in for the pool's own run; 168 predates the ledger.
  expect(unrecordedPools(registry, events)).toEqual([
    { pool: "433", missing: ["assign", "run", "merge"] }, { pool: "434", missing: ["run", "merge"] }]);
});

it("has an assign, run and merge event for every pool in the registry", async () => {
  const { readLedger, registeredPoolsSource, unrecordedPools } = await import("./ingestion-ledger");
  // A wave briefed or merged without the ledger fails here. Record it (record and merge, or plan/record/merge
  // with --reconstructed --at for a wave already merged) rather than editing this test.
  expect(unrecordedPools(registeredPoolsSource(), readLedger())).toEqual([]);
});

it("counts results and PMIDs in a post-cutover pool bundle and registers its pool from the file name", async () => {
  const { RESULT_FILE, poolBundlePools, registeredPoolsSource, unrecordedPools } = await import("./ingestion-ledger");
  const { mkdtempSync, writeFileSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const dir = mkdtempSync(tmpdir() + "/pool-bundles-");
  try {
    writeFileSync(dir + "/pool-901.json", "{}");
    writeFileSync(dir + "/notes.json", "{}");
    expect(poolBundlePools(dir)).toEqual(["901"]);
    const source = registeredPoolsSource(dir + "/missing-registry.ts", dir);
    expect(unrecordedPools(source, [assign("901", ["10"])])).toEqual([{ pool: "901", missing: ["run", "merge"] }]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
  expect(["src/data/pool-bundles/pool-901.json", "src/data/paper-results-x.json"].every(f => RESULT_FILE.test(f))).toBe(true);
  expect(RESULT_FILE.test("src/data/pool-bundles/README.md")).toBe(false);
});

it("reads a bundle's paperResults when the run is recorded", async () => {
  const { record } = await import("./ingestion-ledger");
  const { execFileSync } = await import("node:child_process");
  const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const repo = mkdtempSync(tmpdir() + "/bundle-record-");
  const cwd = process.cwd();
  const git = (...a: string[]) => execFileSync("git", a, { cwd: repo, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  try {
    git("init", "-q"); git("config", "user.email", "t@t"); git("config", "user.name", "t");
    mkdirSync(repo + "/src/data/pool-bundles", { recursive: true });
    writeFileSync(repo + "/README", "x"); git("add", "."); git("commit", "-qm", "base");
    const base = git("rev-parse", "HEAD");
    const bundle = { format: "onco-pool-bundle-v1", pool: "901", wave: "w", paperResults: { "10": [{ id: "10-a", source: { text: "x" } }, { id: "10-b", source: { text: "y" } }], "11": [{ id: "11-a", source: { text: "z" } }] } };
    writeFileSync(repo + "/src/data/pool-bundles/pool-901.json", JSON.stringify(bundle)); git("add", "."); git("commit", "-qm", "pool");
    process.chdir(repo);
    const run = record({ pool: "901", branch: "bundle-test-901", commit: "HEAD", base, worktree: repo }, []);
    expect(run).toMatchObject({ pmids: ["10", "11"], resultsAdded: 3, resultsChanged: 0, filesChanged: 1 });
  } finally { process.chdir(cwd); rmSync(repo, { recursive: true, force: true }); }
});

it("accepts the reconstructed marker on the events a rebuilt pool writes, and nowhere else", async () => {
  const { parseLine } = await import("../../packages/convex-mirror/convex/ledgerFormat.js");
  const reconstructed = "2026-12-18";
  for (const e of [{ ...assign("9", ["10"]), reconstructed }, { event: "merge", at: "", pool: "9", commit: "d", dropped: [], reconstructed },
    { event: "disposition", at: "", pool: "9", pmids: ["10"], reason: "failed", reconstructed },
    { event: "run", at: "", pool: "9", branch: "b", base: "a", commit: "c", pmids: ["10"], resultsAdded: 1, resultsChanged: 0,
      filesChanged: 1, modalRuns: 0, modalSeconds: 0, reconstructed }]) expect(() => parseLine(JSON.stringify(e))).not.toThrow();
  expect(() => parseLine(JSON.stringify({ event: "improve", at: "", hypothesis: "h", change: "c", metric: "m", reconstructed })))
    .toThrow();
});

describe("abstract-only pools", () => {
  it("keeps all exclusions, skips empty abstracts and stops at capacity without a PMC requirement", async () => {
    const { preflightAbstracts, resultCoverage, poolBrief } = await import("./ingestion-ledger");
    const { fetchAbstract, sha256 } = await import("./abstract-source");
    const { parseLine } = await import("../../packages/convex-mirror/convex/ledgerFormat.js");
    const { mkdtempSync, writeFileSync, rmSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const dir = mkdtempSync(tmpdir() + "/abstract-coverage-");
    try {
      writeFileSync(dir + "/paper-results-owning.json", JSON.stringify({
        "1": [{ source: { section: "abstract" } }], "2": [{ source: { section: "full-text" } }],
      }));
      const coverage = resultCoverage(dir);
      expect(filterCandidates(["1"], { fullText: coverage.fullText, open: new Map() }).keep).toEqual(["1"]);
      const reads: string[] = [];
      const plan = await preflightAbstracts(["1","2","3","4","40674053","5","6","6","7","8"], {
        ...coverage, open: new Map([["3","x"]]), noCancerResults: new Set(["4"]),
      }, 2, async pmid => {
        reads.push(pmid);
        return fetchAbstract(pmid, async url => url.includes("efetch") ? new Response("<PubmedArticleSet/>")
          : Response.json({ resultList: { result: [{ pmid, source: "MED", abstractText: pmid === "5" ? "<h4>Methods</h4>  " : "A &amp; B",
            ...(pmid === "7" ? { authMan: "Y", pmcid: "PMC70" } : {}) }] } }));
      });
      expect(reads).toEqual(["5","6","7"]);
      expect(plan.skipped.map(s => s.pmid)).toEqual(["1","2","3","4","40674053","5"]);
      expect(plan.sources.get("6")).toEqual({ provider: "europepmc", section: "abstract", sha256: sha256("A & B"), tables: 0, supplements: 0 });
      const a = { event: "assign" as const, pool: "1", wave: "w", at: "", base: "abc123def", pmids: ["6","7"],
        sources: Object.fromEntries(plan.sources) };
      const { briefHash, rendered } = poolBrief(a);
      expect(briefHash).toBe(sha256(readFileSync("docs/ingestion/POOL-BRIEF-ABSTRACT.md", "utf8")));
      expect(rendered).toContain("Papers: 6, 7 (PMC70, author manuscript)");
      expect(rendered).toContain("6:europepmc:" + sha256("A & B"));
      expect(rendered).not.toContain("{{");
      expect(poolBrief(parseLine(JSON.stringify({ ...a, briefHash }))).rendered).toBe(rendered);
      expect(() => poolBrief(a, undefined, "wrong")).toThrow("template differs");
      expect(JSON.stringify(a)).not.toContain("A & B");
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });

  it("requires matching abstract version, provider, result and context and counts one result after merge", async () => {
    const { sha256, checkAbstractRow } = await import("./abstract-source");
    const text = "We enrolled 24. Response was 50%.";
    const doc = { text, sha256: sha256(text), provider: "pubmed" as const };
    const row = { id: "r", source: { section: "abstract", text: "Response was 50%." }, context: { text: "We enrolled 24." } };
    const changes: NonNullable<Parameters<typeof resultDelta>[2]> = [];
    resultDelta({}, { "10": [row] }, changes);
    const a = { event: "assign" as const, pool: "1", at: "", wave: "w", pmids: ["10","11"],
      sources: Object.fromEntries(["10","11"].map(id => [id, { section: "abstract" as const, provider: doc.provider,
        sha256: doc.sha256, tables: 0, supplements: 0 }])) };
    const checks = checkAbstractRow("10", row.id, row, doc);
    const [c, ctx] = checks;
    for (const bad of [[c], [c, ctx, ctx], [c, { ...ctx, quoteHash: "old" }], [{ ...c, status: "matched-body" }, ctx],
      [{ ...c, provider: "europepmc" }, ctx], [{ ...c, sha256: "stale" }, ctx]])
      expect(verificationYield(changes, a, bad).byPmid).toEqual({});
    const verification = { ...verificationYield(changes, a, checks), receipt: spanReceipt(checks, { strict: true, supplements: false }) };
    expect(verification).toMatchObject({ checked: 1, byPmid: { "10": 1 }, receipt: { matched: 2, statuses: { "matched-abstract": 2 } } });
    const r = report([a, { event: "brief-replay", pool: "1", briefHash: "abc", renderedHash: "xyz" },
      { event: "run", pool: "1", at: "", base: "a", branch: "b", commit: "c", pmids: ["10"], resultsAdded: 1,
        resultsChanged: 0, filesChanged: 1, verification, usage: { ...summarizeRollout([]), input: 90, cached: 60 }, modalRuns: 1, modalSeconds: 1 },
      { event: "disposition", pool: "1", at: "", pmids: ["11"], reason: "no-original-results" },
      { event: "merge", at: "", pool: "1", commit: "x", dropped: [] }]);
    expect(r.unaccounted).toEqual([]);
    expect(r.rows[0]).toMatchObject({ mode: "abstract-only", briefHash: "abc", verifiedResults: 1, uncachedPerVerifiedResult: 30 });
  });
});

describe("additive abstract check for a pool assigned from full text", () => {
  const TEXT = "We enrolled 24 patients. Response was 50% (12/24). Median follow-up was 9 months.";
  const abstractRow = { id: "ab", source: { section: "abstract", location: "Abstract", text: "Response was 50% (12/24)." },
    context: { location: "Abstract", text: "We enrolled 24 patients." } };
  const fullTextRow = { id: "ft", source: { section: "full-text", location: "Results", text: "Median follow-up was 9 months." } };

  // One pool, one paper assigned from full text, a bundle with a full-text row and an abstract row, and a verifier receipt.
  async function setup(mutate?: (bundle: any) => void) {
    const { execFileSync } = await import("node:child_process");
    const { mkdtempSync, mkdirSync, writeFileSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { sha256, checkAbstractRow } = await import("./abstract-source");
    const repo = mkdtempSync(tmpdir() + "/abstract-check-");
    const git = (...a: string[]) => execFileSync("git", a, { cwd: repo, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    git("init", "-q"); git("config", "user.email", "t@t"); git("config", "user.name", "t");
    mkdirSync(repo + "/src/data/pool-bundles", { recursive: true });
    const bundle = { format: "onco-pool-bundle-v1", pool: "901", wave: "w", paperResults: { "10": [fullTextRow, abstractRow] } };
    mutate?.(bundle);
    writeFileSync(repo + "/src/data/pool-bundles/pool-901.json", JSON.stringify(bundle));
    git("add", "."); git("commit", "-qm", "pool");
    const doc = { text: TEXT, sha256: sha256(TEXT), provider: "europepmc" as const };
    const pins = `10:europepmc:${doc.sha256}`;
    const checks = checkAbstractRow("10", "ab", abstractRow, doc);
    const verify = (c: unknown[] = checks, extra: object = {}) => {
      const file = repo + "/spans-" + Math.random().toString(36).slice(2) + ".json";
      writeFileSync(file, JSON.stringify({ strict: true, supplements: false, checks: c, ...extra }));
      return file;
    };
    const a = { event: "assign" as const, at: "", wave: "w", pool: "901", pmids: ["10"],
      sources: { "10": { pmcid: "PMC1", sha256: "xml", provider: "cache", tables: 0, supplements: 0 } } };
    const original = { event: "run" as const, at: "", pool: "901", branch: "b", base: "a", commit: "c", pmids: ["10"], resultsAdded: 2,
      resultsChanged: 0, filesChanged: 1, modalRuns: 1, modalSeconds: 1, verification: { byPmid: { "10": 1 }, checked: 2 } };
    return { repo, git, doc, pins, checks, verify, a, original, sha256 };
  }
  const inRepo = async <T,>(repo: string, f: () => T) => {
    const { rmSync } = await import("node:fs"); const cwd = process.cwd();
    process.chdir(repo);
    try { return f(); } finally { process.chdir(cwd); rmSync(repo, { recursive: true, force: true }); }
  };

  it("credits the abstract rows the full-text receipt cannot, adds no results and keeps the original receipt", async () => {
    const { recordAbstractCheck, creditedRows } = await import("./ingestion-ledger");
    const { parseLine } = await import("../../packages/convex-mirror/convex/ledgerFormat.js");
    const s = await setup();
    await inRepo(s.repo, () => {
      const changes: NonNullable<Parameters<typeof resultDelta>[2]> = [];
      resultDelta({}, { "10": [fullTextRow, abstractRow] }, changes);
      // The original assignment is full text: an abstract row gets no credit from any abstract receipt without a pin.
      expect(verificationYield(changes, s.a, s.checks).byPmid).toEqual({});
      expect(creditedRows(changes, s.a, s.checks).length).toBe(0);
      const run = recordAbstractCheck({ pool: "901", branch: "b", commit: "HEAD", pins: s.pins, verification: s.verify() }, [s.a, s.original]);
      expect(run).toMatchObject({ kind: "abstract-check", resultsAdded: 0, resultsChanged: 0, filesChanged: 0, modalRuns: 0,
        pmids: ["10"], verification: { byPmid: { "10": 1 }, checked: 1,
          receipt: { spans: 2, matched: 2, strict: true, statuses: { "matched-abstract": 2 } },
          abstractCheck: { credited: ["10:ab"], pins: { "10": { provider: "europepmc", sha256: s.doc.sha256 } } } } });
      // The Convex ledger accepts the event as written, with no new top-level key.
      expect(() => parseLine(JSON.stringify(run))).not.toThrow();
      // The original run is untouched and the two never count the same result: one credits the full-text row, the other the abstract row.
      const rows = report([s.a, s.original, run]).rows;
      expect(rows.map(r => [r.kind, r.resultsAdded, r.verifiedResults])).toEqual([["pool", 2, 1], ["abstract-check", 0, 1]]);
      expect(s.original.verification).toEqual({ byPmid: { "10": 1 }, checked: 2 });
    });
  });

  it("refuses unless the abstract receipt is strict, matched, pinned to the same abstract and covers every abstract row", async () => {
    const { recordAbstractCheck } = await import("./ingestion-ledger");
    const s = await setup();
    await inRepo(s.repo, () => {
      const go = (verification: string, pins = s.pins, events: any[] = [s.a, s.original]) =>
        () => recordAbstractCheck({ pool: "901", branch: "b", commit: "HEAD", pins, verification }, events);
      expect(go(s.verify())).not.toThrow();
      expect(go(s.verify(s.checks, { strict: false }))).toThrow("Strict verification failed");
      expect(go(s.verify(s.checks.map((c, i) => i ? { ...c, status: "mismatch" } : c)))).toThrow("Strict verification failed");
      expect(go(s.verify(s.checks.slice(0, 1)))).toThrow("does not cover every abstract row");
      expect(go(s.verify([...s.checks, s.checks[0]]))).toThrow("does not cover every abstract row");
      expect(go(s.verify(s.checks.map(c => ({ ...c, quoteHash: "stale" }))))).toThrow("does not cover every abstract row");
      expect(go(s.verify(s.checks.map(c => ({ ...c, provider: "pubmed" }))))).toThrow("does not cover every abstract row");
      expect(go(s.verify(s.checks.map(c => ({ ...c, sha256: "other" }))))).toThrow("does not cover every abstract row");
      expect(go(s.verify(s.checks.map(({ quoteHash, ...c }) => c)))).toThrow("quote fingerprints");
      expect(go(s.verify([...s.checks, { ...s.checks[0], pmid: "11" }]))).toThrow("not pinned");
      expect(go(s.verify(), `10:europepmc:${s.sha256("a different abstract")}`)).toThrow("does not cover every abstract row");
      expect(go(s.verify(), "11:europepmc:" + s.doc.sha256)).toThrow("was not assigned");
      expect(go(s.verify(), s.pins, [s.a])).toThrow("no original run");
    });
  });

  it("will not credit a paper assigned from its abstract, whose rows the original run already credits", async () => {
    const { recordAbstractCheck, creditedRows } = await import("./ingestion-ledger");
    const s = await setup();
    await inRepo(s.repo, () => {
      const abstractAssigned = { ...s.a, sources: { "10": { section: "abstract" as const, provider: "europepmc", sha256: s.doc.sha256, tables: 0, supplements: 0 } } };
      expect(() => recordAbstractCheck({ pool: "901", branch: "b", commit: "HEAD", pins: s.pins, verification: s.verify() },
        [abstractAssigned, s.original])).toThrow("assigned from its abstract");
      // Even called directly, a pin does nothing for such a paper: only its own assignment credits it.
      const changes: NonNullable<Parameters<typeof resultDelta>[2]> = [];
      resultDelta({}, { "10": [abstractRow] }, changes);
      const wrongSource = { ...abstractAssigned, sources: { "10": { ...abstractAssigned.sources["10"], sha256: "pinned-elsewhere" } } };
      expect(creditedRows(changes, wrongSource, s.checks, { "10": { provider: "europepmc", sha256: s.doc.sha256 } })).toEqual([]);
      expect(creditedRows(changes, abstractAssigned, s.checks).map(r => r.id)).toEqual(["ab"]);
    });
  });

  it("credits a row once: a second abstract check at another revision is refused, the same revision replaces", async () => {
    const { recordAbstractCheck } = await import("./ingestion-ledger");
    const s = await setup();
    await inRepo(s.repo, () => {
      const first = recordAbstractCheck({ pool: "901", branch: "b", commit: "HEAD", pins: s.pins, verification: s.verify() }, [s.a, s.original]);
      const again = recordAbstractCheck({ pool: "901", branch: "b", commit: "HEAD", pins: s.pins, verification: s.verify() }, [s.a, s.original, first]);
      // Same revision: report keeps one of the two, so the row is still counted once.
      expect(report([s.a, s.original, first, again]).rows.filter(r => r.kind === "abstract-check")).toHaveLength(1);
      s.git("commit", "-q", "--allow-empty", "-m", "later");
      expect(() => recordAbstractCheck({ pool: "901", branch: "b", commit: "HEAD", pins: s.pins, verification: s.verify() }, [s.a, s.original, first]))
        .toThrow("Already credited by an earlier abstract check: 10:ab");
      expect(() => recordAbstractCheck({ pool: "901", branch: "other", commit: "HEAD", pins: s.pins, verification: s.verify() }, [s.a, s.original, first]))
        .toThrow("Already credited");
    });
  });

  it("refuses an abstract row that cannot be checked against an abstract, and a commit with no abstract rows", async () => {
    const { recordAbstractCheck } = await import("./ingestion-ledger");
    const header = await setup(b => { b.paperResults["10"][1] = { ...abstractRow, contextHeader: { location: "Table 1", text: "A (n=12)" } }; });
    await inRepo(header.repo, () => expect(() => recordAbstractCheck({ pool: "901", branch: "b", commit: "HEAD", pins: header.pins,
      verification: header.verify() }, [header.a, header.original])).toThrow("cannot be checked against an abstract"));
    const none = await setup(b => { b.paperResults["10"] = [fullTextRow]; });
    await inRepo(none.repo, () => expect(() => recordAbstractCheck({ pool: "901", branch: "b", commit: "HEAD", pins: none.pins,
      verification: none.verify() }, [none.a, none.original])).toThrow("No abstract rows"));
  });
});
