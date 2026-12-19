import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import snapshot from "../../docs/ingestion/trace-overhead.json";
import { diagnose, parseTranscript } from "./agent-diagnose";
import { overhead, readsSource, summarizeOverhead, targets, TARGETS, type OverheadRow } from "./worker-overhead";
import { trajectory } from "./worker-trajectory";

const line = (o: object) => JSON.stringify(o);
const time = (n: number) => new Date(n * 1000).toISOString();
const DIGEST = "npx tsx scripts/reasoning/fulltext-digest.ts --pmid 111 --pmcid PMC222 --table 1";

// A Claude Code session: the harness lists its skills, the worker reads the brief, a late connector adds its tools,
// and only then is the paper read. PRIVATE marks text that must never reach a result.
const usage = (written: number, read: number, output: number) =>
  ({ input_tokens: 0, cache_creation_input_tokens: written, cache_read_input_tokens: read, output_tokens: output });
const call = (n: number, id: string, u: object, command: string) => line({ type: "assistant", timestamp: time(n),
  message: { id, model: "m", usage: u, content: [{ type: "tool_use", id: "t" + id, name: "Bash", input: { command } }] } });
const result = (id: string, text: string) => line({ type: "user", message: { content: [{ type: "tool_result", tool_use_id: "t" + id, content: text }] } });
const claude = [
  line({ type: "attachment", attachment: { type: "skill_listing", content: "s".repeat(300), names: ["PRIVATE"] } }),
  line({ type: "attachment", attachment: { type: "prompt_snapshot", systemPrompt: "x".repeat(9000) } }),
  line({ type: "user", message: { content: "Read the brief. PRIVATE" } }),
  call(1, "a", usage(600, 400, 10), "cat /Users/PRIVATE/w/docs/ingestion/POOL-BRIEF.md"),
  result("a", "b".repeat(400)),
  line({ type: "attachment", attachment: { type: "deferred_tools_delta", addedLines: ["PRIVATE" + "d".repeat(1193)], addedNames: ["n".repeat(5000)] } }),
  call(2, "b", usage(410, 1000, 20), `sed -n 1,80p src/lib/paper-result.ts; ${DIGEST} > "$TMPDIR/a.txt"`),
  call(2, "b", usage(410, 1000, 20), "cat src/data/paper-results-fulltext-pool7-x.json"),
  result("b", "p".repeat(800)),
  call(3, "c", usage(300, 1410, 5), "cat src/lib/paper-result.ts docs/INGESTION-WORKFLOW.md"),
  result("c", "q".repeat(80)),
  line({ type: "assistant", timestamp: time(4), message: { id: "d", model: "m", usage: usage(40, 1710, 5), content: [] } }),
];

describe("what a worker touched", () => {
  it("names a source read only when a paper is read", () => {
    expect(readsSource(DIGEST)).toBe(true);
    expect(readsSource("D=scripts/reasoning/fulltext-digest.ts; npx tsx $D --available 1,2; npx tsx $D --pmcid PMC1")).toBe(true);
    expect(readsSource("curl 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pmc&id=PMC1&retmode=xml'")).toBe(true);
    expect(readsSource("open(os.path.expanduser('~/.cache/onco-jats/PMC1.xml'))")).toBe(true);
    for (const not of ["cat scripts/reasoning/fulltext-digest.ts", "npx tsx scripts/reasoning/fulltext-digest.ts --available 1,2",
      "npx tsx scripts/reasoning/fulltext-digest.ts --check-batch src/data/x.json", "curl 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/elink.fcgi?dbfrom=pubmed&db=pmc&id=1'"])
      expect(readsSource(not)).toBe(false);
  });

  it("labels a whole path once, and tells the worker's own batch from an earlier pool's", () => {
    expect(targets("cat docs/ingestion/POOL-BRIEF.md")).toEqual(["pool-brief"]);
    expect(targets("cat .claude/skills/ingest-oncology-article/SKILL.md; sed -n 1,9p docs/INGESTION-WORKFLOW.md")).toEqual(["workflow-docs"]);
    // The runner's own script sits in a directory called scripts. It is not an ingestion script.
    expect(targets("cat ~/.claude/skills/onco-modal-runner/scripts/onco_modal.py")).toEqual(["gate-runner"]);
    expect(targets("npx tsx scripts/reasoning/pool-kit.ts")).toEqual(["pool-kit"]);
    expect(targets("head -40 node_modules/next/dist/docs/01-app/index.md")).toEqual(["framework-guide"]);
    expect(targets("sed -n 1,9p src/lib/paper-result.ts; rg x src/lib/reasoning/argument.ts scripts/reasoning/lint.ts").sort())
      .toEqual(["ingestion-scripts", "library-code", "result-schema"]);
    const files = "cat src/data/paper-results-fulltext-pool12-a.json src/data/reasoning/ingestion-backfill-pool120-b.ts src/data/reasoning/ingestion-pools.ts src/data/papers.ts";
    expect(targets(files, "12").sort()).toEqual(["corpus-records", "other-pool-files", "own-pool-files", "slice-wiring"]);
    expect(targets(files, "1")).not.toContain("own-pool-files");
    expect(targets("tail -5 ~/.onco-modal/traces/run-1/jobs/tests.log")).toEqual(["gate-logs"]);
    expect(targets("git show --stat HEAD")).toEqual(["git"]);
    expect(targets("ls -la; wc -l out")).toEqual(["unclassified"]);
  });

  it("ignores the dependency directory on every command line, and counts a saved digest once", () => {
    expect(targets("export NODE_PATH=/tmp/deps.x1/node_modules; ls /tmp/deps.x1/node_modules | head -3; cat docs/ingestion/POOL-BRIEF.md"))
      .toEqual(["pool-brief"]);
    expect(targets(`${DIGEST} > "$TMPDIR/a.txt"`)).toEqual(["paper-source"]);
    expect(targets('head -c 600 "$TMPDIR/a.txt"')).toEqual(["saved-output"]);
    // A fragment needs its boundary: "tests.log" is a gate log, "contests.logic" is not.
    expect(targets("cat contests.logic")).toEqual(["unclassified"]);
  });
});

describe("overhead before the first source read", () => {
  const o = overhead(claude, "7", ["111", "PMC222"]);

  it("measures the context at the request that first reads a paper, and the spend up to it", () => {
    expect(o).toMatchObject({ provider: "claude", complete: true, requests: 4, firstPrompt: { tokens: 1000, read: 400 }, peakContext: 1750 });
    expect(o.boundary).toMatchObject({ request: 2, context: 1410, later: 2, namedAssigned: true, shrank: false,
      spend: { requests: 2, uncached: 1010, read: 1400, output: 30 } });
    // 410 tokens arrived: 10 the model said, 400 shared by size between the brief (400 characters) and the tool listing (1,200).
    expect(o.boundary?.growth).toEqual({ "model-output": 10, "tool:pool-brief": 100, "harness:tool-listing": 300 });
    expect(o.startupChars).toEqual({ "skill-listing": 300, "task-text": 23 });
    expect(overhead(claude, "7", ["11"]).boundary?.namedAssigned).toBe(false);
  });

  it("agrees with the recorded trajectory and the recorded read-file sink, and leaves both as they were", () => {
    const t = trajectory([claude]);
    expect(o.total).toEqual({ uncached: t.total.uncached, read: t.total.read, output: t.total.output });
    expect(o.requests).toBe(t.total.requests);
    const d = diagnose(parseTranscript(claude));
    expect(o.residency).toBe(d.residency);
    expect(o.readFile.residency).toBe(d.categories.find(c => c.category === "read file")?.residency);
    expect(Object.values(o.readFile.byTarget).reduce((n, r) => n + r.residency, 0)).toBeCloseTo(o.readFile.residency);
    // The call that runs the digest is already its own sink. Of the three file reads, the last names two targets
    // and shares its 20 tokens between them.
    expect(o.readFile).toMatchObject({ calls: 3, mixedCalls: 1 });
    expect(Object.keys(o.readFile.byTarget).sort()).toEqual(["own-pool-files", "pool-brief", "result-schema", "workflow-docs"]);
    expect(o.readFile.byTarget["result-schema"]).toEqual({ calls: 1, tokens: 10, residency: 10 });
  });

  it("returns counts under fixed labels and nothing a worker typed or read", () => {
    const text = JSON.stringify([o, summarizeOverhead([{ pool: "7", setting: "m/medium", overhead: o }])]);
    expect(text).not.toMatch(/PRIVATE|Users|POOL-BRIEF|paper-result\.ts|pool7|TMPDIR|sed -n/);
    const labels = new Set<string>([...TARGETS, ...TARGETS.map(t => "tool:" + t), "model-output", "unattributed", "task-text",
      ...["session-hooks", "skill-listing", "tool-listing", "connector-instructions", "agent-listing", "instruction-files", "other-harness"]
        .flatMap(l => [l, "harness:" + l])]);
    for (const key of [...Object.keys(o.boundary?.growth ?? {}), ...Object.keys(o.startupChars), ...Object.keys(o.readFile.byTarget)])
      expect(labels.has(key), key).toBe(true);
  });

  it("places a Codex call in the request whose usage follows it, and skips a repeated counter", () => {
    const count = (n: number, input: number, cached: number, last: number) => line({ type: "event_msg", timestamp: time(n), payload: {
      type: "token_count", info: { total_token_usage: { input_tokens: input, cached_input_tokens: cached, output_tokens: n },
        last_token_usage: { input_tokens: last } } } });
    const run = (id: string, input: string, output: string) => [
      line({ type: "response_item", payload: { type: "custom_tool_call", call_id: id, input } }),
      line({ type: "response_item", payload: { type: "custom_tool_call_output", call_id: id, output } })];
    const codex = [...run("a", "cat node_modules/next/dist/docs/index.md", "g".repeat(400)), count(1, 500, 100, 500), count(1, 500, 100, 500),
      ...run("b", DIGEST, "t".repeat(40)), count(2, 1101, 600, 601), ...run("c", "rg -n x src/data", "r".repeat(40)), count(3, 1800, 1200, 699)];
    const c = overhead(codex, "9");
    expect(c).toMatchObject({ provider: "codex", requests: 3, total: { uncached: 600, read: 1200, output: 3 }, firstPrompt: { tokens: 500, read: 100 } });
    expect(c.boundary).toMatchObject({ request: 2, context: 601, later: 1, namedAssigned: false,
      spend: { requests: 2, uncached: 501, read: 600, output: 2 }, growth: { "model-output": 1, "tool:framework-guide": 100 } });
    const t = trajectory([codex]);
    expect(c.total).toEqual({ uncached: t.total.uncached, read: t.total.read, output: t.total.output });
  });

  it("measures Antigravity Sonnet sessions and agrees with trajectory and diagnose", () => {
    const ag = [
      line({ type: "USER_INPUT", created_at: time(0), content: "Pool 377 assigned 111." }),
      line({ type: "PLANNER_RESPONSE", created_at: time(1), model: "claude-sonnet-5-5-medium",
        input_tokens: 1000, cache_read_tokens: 0, output_tokens: 20,
        tool_calls: [{ name: "read_file", args: { Path: "docs/ingestion/POOL-BRIEF.md" } }] }),
      line({ type: "GENERIC", status: "DONE", created_at: time(2), content: "b".repeat(400) }),
      line({ type: "PLANNER_RESPONSE", created_at: time(3), model: "claude-sonnet-5-5-medium",
        input_tokens: 120, cache_read_tokens: 1000, output_tokens: 30,
        tool_calls: [{ name: "run_command", args: { CommandLine: DIGEST } }] }),
      line({ type: "GENERIC", status: "DONE", created_at: time(4), content: "d".repeat(80) }),
      line({ type: "PLANNER_RESPONSE", created_at: time(5), model: "claude-sonnet-5-5-medium",
        input_tokens: 50, cache_read_tokens: 1120, output_tokens: 10,
        tool_calls: [] }),
    ];
    const a = overhead(ag, "377", ["111"]);
    expect(a).toMatchObject({ provider: "antigravity", complete: true, requests: 3,
      firstPrompt: { tokens: 1000, read: 0 }, peakContext: 1170 });
    expect(a.boundary).toMatchObject({ request: 2, context: 1120, later: 1, namedAssigned: true,
      spend: { requests: 2, uncached: 1120, read: 1000, output: 50 } });
    expect(a.startupChars).toEqual({ "task-text": 22 });
    const t = trajectory([ag]);
    expect(a.total).toEqual({ uncached: t.total.uncached, read: t.total.read, output: t.total.output });
    const d = diagnose(parseTranscript(ag));
    expect(a.residency).toBe(d.input?.toolResidency);
    expect(a.readFile.residency).toBe(d.categories.find(c => c.category === "read file")?.residency);
  });

  it("reports no boundary for a session that never read a paper", () => {
    expect(overhead(claude.slice(0, 5)).boundary).toBeNull();
    expect(overhead([]).complete).toBe(false);
  });
});

describe("the aggregate", () => {
  it("groups by setting, lists a worker without a source read, and applies shares to the workers that had one", () => {
    const o = overhead(claude, "7", ["111"]);
    const rows: OverheadRow[] = [{ pool: "7", setting: "m/medium", overhead: o, afterGateUncached: 135 },
      { pool: "8", setting: "m/medium", overhead: overhead(claude.slice(0, 5)) }, { pool: "9", setting: "n/high", overhead: o }];
    const s = summarizeOverhead(rows);
    expect(s.workers).toBe(3);
    expect(Object.keys(s.bySetting)).toEqual(["m/medium", "n/high"]);
    expect(s.bySetting["m/medium"]).toMatchObject({ workers: 2, withSourceRead: 1, namedAssignedPaper: 1, noSourceRead: ["8"],
      contextAtSourceRead: { p50: 1410 }, contextPctOfPeak: { p50: 81 },
      // 1,010 of 1,350 uncached tokens, and the fixed 1,410 sent again twice against 4,520 cache reads.
      beforeSourceRead: { uncachedPct: 74.8 }, carriedPctOfCacheRead: 62.4, afterGate: { workers: 1, uncachedPct: 10 },
      contextGainedBeforeSourceReadMean: { "harness:tool-listing": 300, "tool:pool-brief": 100 } });
    // 600 tokens of the first prompt were not served from cache: shared by size between the skills (300) and the task (23).
    expect(s.bySetting["n/high"].firstPromptNotCachedMean).toEqual({ "skill-listing": 557, "task-text": 43 });
    expect(s.bySetting["n/high"].readFile).toMatchObject({ mixedCallPct: 33.3, callsPerWorker: { p50: 3 },
      byTarget: { "result-schema": { workers: 1, callsPerWorker: 1, outputTokens: 10 } } });
  });
});

describe("the published snapshot", () => {
  const settings = Object.values(snapshot.bySetting);
  const HARNESS = ["session-hooks", "skill-listing", "tool-listing", "connector-instructions", "agent-listing", "instruction-files", "other-harness"];

  it("holds aggregates under fixed labels, with no path, file name or command", () => {
    expect(JSON.stringify(snapshot)).not.toMatch(/Users|home|tmp|\.jsonl|\.ts\b|\.md\b|~|\\|\s/);
    for (const key of Object.keys(snapshot.bySetting)) expect(key).toMatch(/^[a-z0-9][a-z0-9._-]*\/[a-z_]+$/);
    const known = new Set<string>([...TARGETS, ...TARGETS.map(t => "tool:" + t), ...HARNESS, ...HARNESS.map(l => "harness:" + l),
      "model-output", "unattributed", "task-text"]);
    for (const s of settings) for (const key of [...Object.keys(s.startupCharsMean), ...Object.keys(s.firstPromptNotCachedMean),
      ...Object.keys(s.contextGainedBeforeSourceReadMean), ...Object.keys(s.readFile.byTarget)]) expect(known.has(key), key).toBe(true);
    expect(settings.reduce((n, s) => n + s.workers, 0)).toBe(snapshot.workers);
  });

  it("is the one the write-up quotes", () => {
    const doc = readFileSync("docs/ingestion/TRACE-OVERHEAD.md", "utf8");
    const s = snapshot.bySetting["claude-sonnet-5-5/medium"];
    const n = (x: number | null) => (x ?? NaN).toLocaleString("en-US");
    for (const figure of [n(s.workers) + " workers", n(s.firstPromptTokens.p50), n(s.contextAtSourceRead.p50), n(s.peakContext.p50),
      n(s.beforeSourceRead.uncached.p50), s.beforeSourceRead.uncachedPct + "%", n(s.carriedTokens.p50), s.carriedPctOfCacheRead + "%",
      s.readFile.pctOfResidency + "%", s.readFile.byTarget["result-schema"].pctOfReadFileResidency.toFixed(1) + "%",
      n(s.uncachedInput.p50), n(s.cacheRead.p50), `--through ${snapshot.through}`]) expect(doc, figure).toContain(figure);
  });
});
