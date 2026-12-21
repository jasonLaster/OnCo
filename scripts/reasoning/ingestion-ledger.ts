/**
 * The ingestion ledger: who was given which papers, what each pool cost, and what it yielded.
 *
 *   npx tsx scripts/reasoning/ingestion-ledger.ts plan [--abstract-only] --wave 2026-12-w30 --pools 188,189 --per 4 \
 *       (--candidates top-backfill.json | --pmids 1,2,3) [--base <sha>] [--baseline-json base.json] [--claim convex] [--lease-until <ISO time>] [--write]
 *   npx tsx scripts/reasoning/ingestion-ledger.ts record --pool 188 --branch t3/pool-188 [--commit <sha>] [--write]
 *   npx tsx scripts/reasoning/ingestion-ledger.ts record-abstract --pool 860 --branch <b> [--commit <sha>] --pins PMID:provider:sha256,... \
 *       --verification abstract-spans.json [--files src/data/pool-bundles/pool-860.json] [--write]
 *   npx tsx scripts/reasoning/ingestion-ledger.ts merge --pool 188 --commit <sha> [--dropped 123,456] [--write]
 *   npx tsx scripts/reasoning/ingestion-ledger.ts replay [--write]
 *   npx tsx scripts/reasoning/ingestion-ledger.ts brief-replay --pool 188 [--baseline-json base.json]
 *   npx tsx scripts/reasoning/ingestion-ledger.ts report [--wave <id>] [--json] [--source file|convex]
 *   npx tsx scripts/reasoning/ingestion-ledger.ts import --write [--spans] | export | drain | parity | expired | pending --pool <id>
 *   npx tsx scripts/reasoning/ingestion-ledger.ts diagnose (--branch <b> | --worktree <dir> | --transcript f.jsonl) [--top 12]
 *   npx tsx scripts/reasoning/ingestion-ledger.ts improve --hypothesis "..." --change <sha> [--metric inputTokensPerResult] [--write]
 *
 * plan     drops papers already ingested from full text or assigned to a pool that has not merged, drops
 *          papers without a verified body (or abstract with --abstract-only), and prints each pool's brief.
 * record   reads what a finished pool cost (tokens, tool calls, failed commands, Modal runs and seconds) and what it
 *          added (results new and changed per PMID), from the Codex rollout, Claude Code or Antigravity transcript, Modal traces and git.
 * record-abstract adds a receipt for the abstract rows of a pool assigned from full text, which the full-text verifier
 *          skips. Verify them first: verify-fulltext-spans.ts --abstract-only --pins ... --trace --json > spans.json.
 *          The run it writes has kind "abstract-check", adds no results and keeps the original run's receipt.
 * merge    notes which commit landed and which duplicate PMIDs were thrown away at merge.
 * report   prints cost per result by pool and by wave, every PMID that went to more than one pool, and each process
 *          change with the medians of the runs before and after it.
 * diagnose says where one worker's tokens went (scripts/reasoning/agent-diagnose.ts): the tool outputs that stayed
 *          longest in context, by kind, and the files read more than once. Run it after every record.
 * improve  notes a change to the process (a brief, the skill, a script) and what it is expected to move, so the next
 *          report can say whether it did.
 *
 * record takes --kind (pool, eval, fix, research, merge, coordinator; default pool): every delegated task is
 * recorded, not only pools, with --pool naming the task.
 *
 * Without --write nothing is appended. The ledger, docs/ingestion/ledger.jsonl, holds no local paths or account
 * details: it is published with the repository.
 */
import { createHash } from "node:crypto";
import { execFileSync, spawn } from "node:child_process";
import { closeSync, openSync, readSync, existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { convexEdition } from "../../src/lib/convex-edition";
import { setTimeout as delay } from "node:timers/promises";
import { abstractQuotes, fetchAbstract, parsePins, sha256, type AbstractRow } from "./abstract-source";
import { homedir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import holdout from "../../docs/ingestion/cohort-holdout.json";
import { parseArgs } from "node:util";
import { splitAntigravityModel, trajectory, type Trajectory } from "./worker-trajectory";
import { appendEvent, drain, exportLedger, importLedger, mirror, reserve, spanDirectory } from "./ledger-mirror";
import { readWaveBaseline } from "./wave-baseline";
import { resultLocator, resultQuotes, type HeaderQuote } from "./result-locator";
import { diagnose, FIRST_PROMPT, formatDiagnosis, MODEL_OUTPUT, parseTranscript } from "./agent-diagnose";

export const LEDGER = resolve("docs/ingestion/ledger.jsonl");
const BRIEF = resolve("docs/ingestion/POOL-BRIEF.md");
const ABSTRACT_BRIEF = resolve("docs/ingestion/POOL-BRIEF-ABSTRACT.md");

// The Convex ledger allows a fixed set of event keys. Mark the mode on each pinned source.
type Source = { pmcid?: string; section?: "abstract"; authorManuscript?: boolean; sha256: string; provider: string; tables: number; supplements: number; rows?: number; unparsedTables?: number };
export type Assign = { reconstructed?: string; leaseUntil?: string; requested?: { model: string; effort: string }; briefHash?: string; sources?: Record<string, Source>; event: "assign"; at: string; wave: string; pool: string; pmids: string[]; base?: string };
/** input counts every prompt token, cached or not, so Codex and Claude compare on one scale. */
export type Usage = { input: number; cached: number; output: number; peakContext: number; toolCalls: number;
  commands: number; failedCommands: number; minutes: number; sessions: number;
  providers?: string[]; models?: string[]; cacheWrite?: number };
export type AbstractPin = { provider: "europepmc" | "pubmed"; sha256: string };
export type Run = { reconstructed?: string; trajectory?: Trajectory; event: "run"; at: string; pool: string; branch: string; commit: string; base: string;
  pmids: string[]; resultsAdded: number; resultsChanged: number; filesChanged: number;
  /** `abstractCheck` is set only on a run of kind "abstract-check" (recordAbstractCheck). It sits inside `verification`
   * because the Convex ledger allows a fixed set of top-level run keys but does not look inside this one. */
  verification?: { byPmid: Record<string, number>; checked: number; receipt?: ReturnType<typeof spanReceipt>;
    abstractCheck?: { pins: Record<string, AbstractPin>; credited: string[] } };
  gateJobs?: string[];
  firstBatchPassed?: boolean;
  firstBatchFailures?: string[];
  usage?: Usage; modalRuns: number; modalSeconds: number; kind?: string;
  /** Share of context residency by kind of tool call, in per cent, from agent-diagnose. Antigravity records have two
   * measurements, told apart by storedTextSinks(). */
  sinks?: Record<string, number> };
export type Merge = { event: "merge"; at: string; pool: string; commit: string; dropped: string[]; noCancerResults?: string[]; reconstructed?: string };
/** A change to the process, and the measure it is meant to move. */
export type Improve = { event: "improve"; at: string; hypothesis: string; change: string; metric: string };
type Replay = { event: "trajectory"; pool: string; commit: string; trajectory: Trajectory };
export type Disposition = { event: "disposition"; at: string; pool: string; pmids: string[];
  reason: "blocked" | "retracted" | "no-original-results" | "no-eligible-results" | "failed";
  // Only for an attempt that produced no commit. Partial runs already carry spend.
  failedAttempt?: { branch: string; usage: Usage; trajectory: Trajectory }; reconstructed?: string };
type BriefReplay = { event: "brief-replay"; pool: string; briefHash: string; renderedHash: string };
export type LedgerEvent = BriefReplay | Disposition | Replay | Assign | Run | Merge | Improve;

export function readLedger(path = LEDGER): LedgerEvent[] {
  if (!existsSync(path)) return [];
  return parseLedger(readFileSync(path, "utf8"));
}
function parseLedger(text: string): LedgerEvent[] {
  return text.split("\n").filter(Boolean).map(line => JSON.parse(line));
}
function append(e: LedgerEvent, checks?: SpanCheck[]) {
  appendEvent(LEDGER, e, checks);
  if (e.event !== "run" && e.event !== "merge") return;
  try {
    const child = spawn("bun", ["run", "packages/convex-mirror/src/ops.ts", "sync-tokens", "--auto"],
      { cwd: resolve(dirname(LEDGER), "../.."), detached: true, stdio: "ignore" });
    child.on("error", () => {}).unref();
  } catch {
    // The periodic sync can recover a missed launch from the ledger.
  }
}
const git = (...args: string[]) =>
  execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] }).trim();

// ---------- plan ----------

/** Scan every results batch once. Falls back to the materialized Convex edition when raw JSON batches are absent. */
export function resultCoverage(dir?: string) {
  const fullText = new Set<string>(), abstract = new Set<string>();
  const target = dir ?? resolve("src/data");
  const files = existsSync(target) ? readdirSync(target).filter(f => /paper-results.*\.json$/.test(f)) : [];
  if (files.length || dir !== undefined) {
    for (const f of files) {
      const batch = JSON.parse(readFileSync(join(target, f), "utf8")) as Record<string, { source?: { section?: string } }[]>;
      for (const [pmid, rows] of Object.entries(batch)) {
        if (!Array.isArray(rows)) continue;
        for (const { source } of rows) if (source?.section)
          (source.section === "abstract" ? abstract : fullText).add(pmid);
      }
    }
    return { fullText, abstract };
  }
  const edition = convexEdition();
  for (const [pmid, rows] of Object.entries(edition?.paperResults ?? {})) {
    for (const { source } of rows) if (source?.section)
      (source.section === "abstract" ? abstract : fullText).add(pmid);
  }
  return { fullText, abstract };
}

export function fullTextPmids(dir?: string) {
  return resultCoverage(dir).fullText;
}

/** Held by a pool, assigned or recorded, that has not merged. */
export function openAssignments(events: LedgerEvent[]): Map<string, string> {
  const merged = new Set(events.filter((e): e is Merge => e.event === "merge").map(e => e.pool));
  const open = new Map<string, string>();
  for (const e of events) {
    if ((e.event === "assign" || e.event === "run") && !merged.has(e.pool)) for (const p of e.pmids) open.set(p, e.pool);
  }
  // A merged sibling does not clear a blocked or deliberately excluded paper.
  const done = new Set(events.flatMap(e => e.event === "run" ? e.pmids : []));
  for (const e of events) if (e.event === "disposition") for (const id of e.pmids)
    if (!done.has(id)) open.set(id, e.pool);
  return open;
}

/** Expiry is a review signal only. A disposition or merge releases a reservation. */
export function expiredAssignments(events: LedgerEvent[], now = Date.now()) {
  const merged = new Set(events.flatMap(e => e.event === "merge" ? [e.pool] : []));
  const disposed = new Set(events.flatMap(e => e.event === "disposition" ? e.pmids.map(p => e.pool + ":" + p) : []));
  return events.flatMap(e => {
    if (e.event !== "assign" || !e.leaseUntil || Date.parse(e.leaseUntil) > now || merged.has(e.pool)) return [];
    const pmids = e.pmids.filter(p => !disposed.has(e.pool + ":" + p));
    return pmids.length ? [{ pool: e.pool, wave: e.wave, leaseUntil: e.leaseUntil, pmids }] : [];
  });
}

export type Skip = { pmid: string; reason: string };
type LocalCoverage = { abstract?: Set<string>; fullText: Set<string>; open: Map<string, string>; noCancerResults?: Set<string> };

// Keep the frozen evaluation isolated from normal workers until adjudication and scoring finish.
const reserved = new Set(holdout.map(r => r.pmid));
export function filterCandidates(candidates: string[], ctx: LocalCoverage) {
  const keep: string[] = [];
  const skipped: Skip[] = [];
  for (const pmid of new Set(candidates)) {
    if (!/^[1-9]\d*$/.test(pmid)) throw new Error(`Invalid PMID: ${pmid}`);
    if (reserved.has(pmid)) skipped.push({ pmid, reason: "reserved for the blinded cohort pilot" });
    else if (ctx.fullText.has(pmid)) skipped.push({ pmid, reason: "already has full-text results" });
    else if (ctx.abstract?.has(pmid)) skipped.push({ pmid, reason: "already has abstract results" });
    else if (ctx.noCancerResults?.has(pmid)) skipped.push({ pmid, reason: "reviewed without cancer results" });
    else if (ctx.open.has(pmid)) skipped.push({ pmid, reason: `assigned to pool ${ctx.open.get(pmid)}, not yet merged` });
    else keep.push(pmid);
  }
  return { keep, skipped };
}

/** Do local work first. Stop resolving IDs and reading bodies as soon as this wave is full. */
export async function preflight(candidates: string[], ctx: LocalCoverage, capacity: number, reader: {
  pmcids: (ids: string[]) => Promise<Map<string, string>>;
  xmlFor: (pmid: string, pmcid: string, cloudFirst: boolean) => Promise<{
    sha256: string; provider: string; cached: boolean; article: { tables: unknown[]; supplements: unknown[] };
  }>;
}) {
  const { keep: pending, skipped } = filterCandidates(candidates, ctx);
  const sources = new Map<string, Source>();
  let resolved = 0, probed = 0, cached = 0;
  for (let i = 0; i < pending.length && sources.size < capacity; i += 200) {
    const batch = pending.slice(i, i + 200);
    const pmc = await reader.pmcids(batch);
    resolved += batch.length;
    for (const pmid of batch) {
      if (sources.size >= capacity) break;
      const pmcid = pmc.get(pmid);
      if (!pmcid) { skipped.push({ pmid, reason: "no PMC mapping" }); continue; }
      probed++;
      try {
        const doc = await reader.xmlFor(pmid, pmcid, true);
        if (doc.cached) cached++;
        const tables = doc.article.tables;
        const sizes = tables.map(t => t && typeof t === "object" && "rows" in t && Array.isArray(t.rows)
          ? t.rows.length : undefined);
        sources.set(pmid, { ...(!sizes.includes(undefined) ? { rows: sizes.reduce<number>((sum, n) => sum + (n ?? 0), 0),
          unparsedTables: sizes.filter(n => !n).length } : {}), pmcid, sha256: doc.sha256, provider: doc.provider,
          tables: doc.article.tables.length, supplements: doc.article.supplements.length });
      } catch (e) {
        skipped.push({ pmid, reason: e instanceof Error ? e.message : String(e) });
      }
    }
  }
  return { sources, skipped, stats: { candidates: candidates.length, pending: pending.length, resolved, probed, cached, ready: sources.size } };
}

export async function preflightAbstracts(candidates: string[], ctx: LocalCoverage & { abstract: Set<string> },
  capacity: number, read: (pmid: string) => ReturnType<typeof fetchAbstract>) {
  const { keep: pending, skipped } = filterCandidates(candidates, ctx);
  const sources = new Map<string, Source>();
  let probed = 0;
  for (const pmid of pending) {
    if (sources.size >= capacity) break;
    probed++;
    try {
      const { text, ...source } = await read(pmid);
      if (!text.trim()) throw Error("empty abstract");
      sources.set(pmid, { ...source, section: "abstract", tables: 0, supplements: 0 });
    } catch (error) {
      skipped.push({ pmid, reason: error instanceof Error ? error.message : String(error) });
    }
  }
  return { sources, skipped, stats: { candidates: candidates.length, pending: pending.length, probed, ready: sources.size } };
}

/** Deal in candidate order, so each pool gets a share of the highest-value papers. */
export function deal(pmids: string[], pools: string[], per: number): Record<string, string[]> {
  const out: Record<string, string[]> = Object.fromEntries(pools.map(p => [p, []]));
  let i = 0;
  for (const pmid of pmids) {
    while (i < pools.length * per && out[pools[i % pools.length]].length >= per) i++;
    if (i >= pools.length * per) break;
    out[pools[i % pools.length]].push(pmid);
    i++;
  }
  return out;
}

export function brief(template: string, fill: Record<string, string>) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, k: string) => fill[k] ?? `{{${k}}}`);
}

function abstractOnly(a: Assign) {
  return a.pmids.length > 0 && a.pmids.every(id => a.sources?.[id]?.section === "abstract");
}

/** Replay from the assignment pins, without fetching a later version of the source. */
export function poolBrief(a: Assign, baseline?: string, replayHash?: string) {
  if (!a.base) throw Error("Missing assignment base");
  const isAbstract = abstractOnly(a);
  const path = isAbstract ? ABSTRACT_BRIEF : BRIEF;
  const pinned = a.briefHash ?? replayHash;
  let template = readFileSync(path, "utf8");
  // A saved assignment must use the exact template bytes it was given, including the source mode.
  if (pinned !== undefined && pinned !== sha256(template) && /^[a-f0-9]{64}$/.test(pinned)) {
    const archived = join(dirname(path), "briefs", pinned, basename(path));
    if (existsSync(archived)) template = readFileSync(archived, "utf8");
  }
  const briefHash = sha256(template);
  if (pinned !== undefined && pinned !== briefHash) throw Error("Brief template differs from the assigned version");
  const pins: string[] = [];
  const papers = a.pmids.map(id => {
    const source = a.sources?.[id];
    if (!source) throw Error("Missing source for PMID " + id);
    if (!isAbstract) return id + " (" + source.pmcid + ")";
    pins.push([id, source.provider, source.sha256].join(":"));
    const notes = [source.pmcid, source.authorManuscript && "author manuscript"].filter(Boolean);
    return notes.length ? id + " (" + notes.join(", ") + ")" : id;
  });
  const rendered = brief(template, { POOL: a.pool, WAVE: a.wave, BASE: a.base.slice(0, 9),
    BASELINE: baseline ? `Shared wave baseline: \`${baseline}\`.` : "No wave baseline supplied. Report the current score only.",
    PMIDS: papers.join(", "), PINS: pins.join(",") });
  return { briefHash, rendered };
}

// ---------- record ----------

/** Cost of one Codex rollout, from its JSONL lines. Token totals are cumulative, so the last count is the total. */
export function summarizeRollout(lines: string[]): Usage {
  const models = new Set<string>();
  let input = 0, cached = 0, output = 0, peak = 0, toolCalls = 0, commands = 0, failed = 0;
  let first = "", last = "";
  for (const line of lines) {
    if (!line) continue;
    const o = JSON.parse(line);
    first ||= o.timestamp ?? "";
    last = o.timestamp ?? last;
    const p = o.payload;
    if (o.type === "turn_context" && typeof p?.model === "string" && p.model) models.add(p.model);
    if (o.type === "event_msg" && p?.type === "token_count" && p.info?.total_token_usage) {
      const t = p.info.total_token_usage;
      input = t.input_tokens; cached = t.cached_input_tokens ?? 0; output = t.output_tokens;
      peak = Math.max(peak, p.info.last_token_usage?.input_tokens ?? 0);
    }
    if (o.type === "response_item" && (p?.type === "custom_tool_call" || p?.type === "function_call")) toolCalls++;
    if (o.type === "event_msg") {
      const m = /"exit_code":(-?\d+)/.exec(line);
      if (m) { commands++; if (m[1] !== "0") failed++; }
    }
  }
  const minutes = first && last ? Math.round((Date.parse(last) - Date.parse(first)) / 600) / 100 : 0;
  return { input, cached, output, peakContext: peak, toolCalls, commands, failedCommands: failed, minutes, sessions: 1,
    providers: ["codex"], ...(models.size ? { models: [...models].sort() } : {}) };
}

/** Cost of one Claude Code transcript. A request's usage is repeated on every content block it produced, so each
 * message id is counted once; tool calls are tool_use blocks and failures are tool results marked is_error. */
export function summarizeClaudeTranscript(lines: string[]): Usage {
  const seen = new Set<string>();
  const models = new Set<string>();
  let input = 0, cached = 0, cacheWrite = 0, output = 0, peak = 0, toolCalls = 0, results = 0, failed = 0;
  let first = "", last = "";
  for (const line of lines) {
    if (!line) continue;
    const o = JSON.parse(line);
    if (o.timestamp) { first ||= o.timestamp; last = o.timestamp; }
    const m = o.message;
    if (o.type === "assistant" && m?.usage) {
      for (const c of Array.isArray(m.content) ? m.content : []) if (c?.type === "tool_use") toolCalls++;
      const id = m.id ?? o.requestId ?? o.uuid;
      if (seen.has(id)) continue;
      seen.add(id);
      if (m.model) models.add(m.model);
      const u = m.usage;
      const prompt = (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0);
      input += prompt; cached += u.cache_read_input_tokens ?? 0; cacheWrite += u.cache_creation_input_tokens ?? 0;
      output += u.output_tokens ?? 0; peak = Math.max(peak, prompt);
    }
    if (o.type === "user" && Array.isArray(m?.content)) {
      for (const c of m.content) if (c?.type === "tool_result") { results++; if (c.is_error) failed++; }
    }
  }
  const minutes = first && last ? Math.round((Date.parse(last) - Date.parse(first)) / 600) / 100 : 0;
  return { input, cached, output, peakContext: peak, toolCalls, commands: results, failedCommands: failed, minutes,
    sessions: 1, providers: ["claude"], models: [...models].sort(), cacheWrite };
}

/** Cost of one Antigravity transcript (brain/<id>/.system_generated/logs/transcript.jsonl).
 * input_tokens is uncached prompt input and cache_read_tokens is cached input, so prompt = input_tokens + cache_read_tokens. */
export function summarizeAntigravityTranscript(lines: string[]): Usage {
  const models = new Set<string>();
  let input = 0, cached = 0, output = 0, peak = 0, toolCalls = 0, commands = 0, failed = 0;
  let first = "", last = "";
  for (const line of lines) {
    if (!line) continue;
    const o = JSON.parse(line);
    if (o.created_at) { first ||= o.created_at; last = o.created_at; }
    if (o.type === "PLANNER_RESPONSE") {
      const parsed = splitAntigravityModel(o.model, o.thought_level ?? o.effort);
      if (parsed.model !== "unknown") models.add(parsed.model);
      const uncached = o.input_tokens ?? 0, read = o.cache_read_tokens ?? 0;
      const prompt = uncached + read;
      input += prompt; cached += read; output += o.output_tokens ?? 0;
      peak = Math.max(peak, prompt);
      if (Array.isArray(o.tool_calls)) toolCalls += o.tool_calls.length;
    }
    if (o.type === "GENERIC") {
      commands++;
      if (o.status === "ERROR") failed++;
    }
  }
  const minutes = first && last ? Math.round((Date.parse(last) - Date.parse(first)) / 600) / 100 : 0;
  return { input, cached, output, peakContext: peak, toolCalls, commands, failedCommands: failed, minutes, sessions: 1,
    providers: ["antigravity"], ...(models.size ? { models: [...models].sort() } : {}) };
}

/** Claude Code keeps a worktree's transcripts in ~/.claude/projects/<path with / and . as ->, subagents included. */
export function claudeTranscriptsFor(worktree: string, root = join(homedir(), ".claude", "projects")) {
  return [...walk(join(root, worktree.replace(/[/.]/g, "-")))];
}

const WORKTREE_PATH = /(\/[^\s"'`]*\/worktrees\/[^/\s"'`]+\/[^/\s"'`;&|)]+)/g;

/** Every Antigravity worker transcript, keyed by the worktree it worked in. The harness does not record a working
 * directory, so it is inferred: worktree paths named in tool arguments (a file path, a command line) count three
 * times, paths that appear in tool output once, and one worktree must hold at least 80% of the weight. A transcript
 * that delegated is a coordinator and is never matched. */
export function antigravityIndex(root = join(homedir(), ".t3", "userdata", "providers", "antigravity")) {
  const out = new Map<string, string[]>();
  for (const f of walk(root)) {
    if (!f.endsWith("/.system_generated/logs/transcript.jsonl")) continue;
    const weight = new Map<string, number>();
    const add = (text: string, w: number) => {
      for (const m of text.matchAll(WORKTREE_PATH)) weight.set(m[1], (weight.get(m[1]) ?? 0) + w);
    };
    let delegates = false;
    try {
      for (const line of readFileSync(f, "utf8").split("\n")) {
        if (!line || !line.includes("/worktrees/") && !line.includes("delegate_task")) continue;
        const o = JSON.parse(line);
        if (o.type === "GENERIC" && typeof o.content === "string") add(o.content, 1);
        if (o.type !== "PLANNER_RESPONSE") continue;
        // The agent's own messages (its handoff links the files it wrote) also name its worktree.
        for (const value of Object.values(o)) if (typeof value === "string") add(value, 1);
        if (!Array.isArray(o.tool_calls)) continue;
        for (const tc of o.tool_calls) {
          if (typeof tc?.name === "string" && tc.name.includes("delegate_task")) { delegates = true; break; }
          for (const value of Object.values(tc?.args ?? {})) if (typeof value === "string") add(value, 3);
        }
        if (delegates) break;
      }
    } catch { continue; }
    const total = [...weight.values()].reduce((a, b) => a + b, 0);
    const [dir, top] = [...weight.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];
    if (!delegates && dir && top! >= 0.8 * total) {
      if (!out.has(dir)) out.set(dir, []);
      out.get(dir)!.push(f);
    }
  }
  return out;
}

export function antigravityTranscriptsFor(worktree: string, root?: string) {
  return antigravityIndex(root).get(worktree) ?? [];
}

function sumUsage(all: Usage[]): Usage | undefined {
  if (!all.length) return undefined;
  return all.reduce((a, b) => ({ input: a.input + b.input, cached: a.cached + b.cached, output: a.output + b.output,
    peakContext: Math.max(a.peakContext, b.peakContext), toolCalls: a.toolCalls + b.toolCalls, commands: a.commands + b.commands,
    failedCommands: a.failedCommands + b.failedCommands, minutes: a.minutes + b.minutes, sessions: a.sessions + b.sessions,
    providers: [...new Set([...(a.providers ?? []), ...(b.providers ?? [])])].sort(),
    models: [...new Set([...(a.models ?? []), ...(b.models ?? [])])].sort(),
    cacheWrite: (a.cacheWrite ?? 0) + (b.cacheWrite ?? 0) }));
}

function* walk(dir: string): Generator<string> {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (name.endsWith(".jsonl")) yield p;
  }
}

/** Every Codex rollout whose session ran in this worktree. Reads only each file's first line to match. */
export function rolloutsFor(worktree: string, roots?: string[]) {
  return rolloutIndex(roots).get(worktree) ?? [];
}
export function rolloutIndex(roots = [join(homedir(), ".codex", "sessions"), join(homedir(), ".codex", "archived_sessions")]) {
  const out = new Map<string, string[]>();
  for (const root of roots) for (const f of walk(root)) {
    // The session index can be many GB. Read just the header, once per file.
    const fd = openSync(f, "r");
    try {
      const buf = Buffer.allocUnsafe(4096);
      const head = buf.toString("utf8", 0, readSync(fd, buf, 0, buf.length, 0)).split("\n", 1)[0];
      const raw = /"cwd":("(?:[^"\\]|\\.)*")/.exec(head)?.[1];
      if (raw) {
        const dir = JSON.parse(raw);
        if (!out.has(dir)) out.set(dir, []);
        out.get(dir)!.push(f);
      }
    } finally { closeSync(fd); }
  }
  return out;
}

export function gateTime(meta: { started?: string; jobs?: { cmd?: string }[] }) {
  if (!meta.started || !meta.jobs?.some(j => j.cmd?.includes("verify-fulltext-spans.ts")) ||
      !meta.jobs.some(j => /\b(?:typecheck|validate)\b/.test(j.cmd ?? ""))) return;
  const t = Date.parse(meta.started);
  if (Number.isFinite(t)) return t;
}

function gateCategory(name: string) {
  return /^(eval|lint|fresh|spans|tests|validate|typecheck|lineage|style|audit|results)$/.test(name) ? name : "other";
}

/** Modal traces for a branch: run count, wall seconds, and the worktree the runs came from. */
export function modalFor(branch: string, root = join(homedir(), ".onco-modal", "traces")) {
  let runs = 0, seconds = 0, gateStart: number | undefined;
  let firstBatchFailures: string[] | undefined, gateJobs: string[] | undefined;
  let worktree: string | undefined, firstBatchPassed: boolean | undefined, spans: string | undefined;
  for (const run of existsSync(root) ? readdirSync(root).sort() : []) {
    const meta = join(root, run, "meta.json");
    if (!existsSync(meta)) continue;
    const m = JSON.parse(readFileSync(meta, "utf8"));
    if (m.branch !== branch) continue;
    runs++;
    worktree ??= m.worktree;
    const gate = gateTime(m);
    if (gate !== undefined) gateStart = Math.min(gateStart ?? Infinity, gate);
    const summary = join(root, run, "summary.json");
    // Jobs backed by a script file can omit cmd in the Modal trace.
    const job = m.jobs?.find((j: { cmd?: string }) => j.cmd?.includes("verify-fulltext-spans.ts"));
    if (job && existsSync(summary)) {
      const result = JSON.parse(readFileSync(summary, "utf8"));
      // Only count batches that actually ran verification. A stand-alone lookup is not a gate.
      if (firstBatchPassed === undefined && m.jobs.some((j: { cmd?: string }) => /\b(?:typecheck|validate)\b/.test(j.cmd ?? ""))) {
        firstBatchPassed = result.ok;
        gateJobs = m.jobs.map((j: {name?: string}) => gateCategory(j.name ?? "")).sort();
        // Keep the aggregate verdict. Distinguish a stopped evaluation from an extraction failure
        // without copying local paths, commands or arbitrary job names to the published ledger.
        if (result.failed?.length) firstBatchFailures = result.failed.map((name: string) => {
          const category = gateCategory(name);
          const exit = result.jobs?.find((j: { job: string }) => j.job === name)?.exit;
          return Number.isInteger(exit) ? `${category}(${exit})` : category;
        });
      }
      const log = join(root, run, "jobs", job.name + ".log");
      if (job.cmd.includes("--json") && existsSync(log)) spans = log;
    }
    const events = join(root, run, "events.jsonl");
    if (existsSync(events)) {
      const ts = readFileSync(events, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l).t ?? 0);
      seconds += Math.round(Math.max(0, ...ts));
    }
  }
  return { runs, seconds, gateStart, worktree, gateJobs, firstBatchPassed, firstBatchFailures, spans };
}

type ResultRow = { id?: string; contextHeader?: HeaderQuote; context?: AbstractRow["context"]; sourceConflict?: AbstractRow["sourceConflict"];
  source?: { section?: string; location?: string; text?: string; tableHeader?: string } };
export type SpanCheck = { pmid: string; pmcid?: string; provider?: string; result: string; status: string; sha256?: string; location?: string; quoteHash?: string };
type Quote = { id: string; location?: string; quoteHash: string };
type ChangedSpan = Quote & { pmid: string; section?: "abstract"; header?: Quote; abstractContext?: Quote[] };

const matchedStatuses = new Set(["matched-body", "matched-table", "matched-footnote", "matched-figure-caption", "matched-supplement"]);
const unmatchedStatuses = new Set(["mismatch", "xml-unavailable", "in-figure", "in-supplementary-appendix"]);

export function spanReceipt(checks: SpanCheck[], options?: {strict?: boolean; supplements?: boolean}) {
  const statuses: Record<string,number> = {};
  let matched = 0;
  for (const c of checks) {
    const verified = c.status === "matched-abstract" || matchedStatuses.has(c.status);
    if (verified) matched++;
    const status = verified || unmatchedStatuses.has(c.status) ? c.status : "other";
    statuses[status] = (statuses[status] ?? 0) + 1;
  }
  return { spans: checks.length, matched, statuses,
    strict: typeof options?.strict === "boolean" ? options.strict : null,
    includeSupplements: typeof options?.supplements === "boolean" ? options.supplements : null,
    supplements: statuses["matched-supplement"] ?? 0,
    digest: createHash("sha256").update(JSON.stringify(checks)).digest("hex") };
}

/**
 * The rows a verifier receipt credits. A missing check, different source version or ambiguous ID gets no credit.
 *
 * A row is judged against the source its pool was assigned, and only if the row's section is that source's section.
 * So an abstract row of a paper assigned from full text is never credited by the full-text receipt. `abstractPins`
 * lets recordAbstractCheck judge exactly those rows against the paper's own pinned abstract instead. A pin is
 * ignored unless the paper was assigned from full text, so a paper assigned from its abstract, whose rows the
 * original receipt already credits, cannot be credited a second time.
 */
export function creditedRows(changes: ChangedSpan[], assignment: Assign, checks: SpanCheck[], abstractPins?: Record<string, AbstractPin>) {
  const credited: ChangedSpan[] = [];
  for (const row of changes) {
    const assigned = assignment.sources?.[row.pmid];
    const pin = assigned && assigned.section !== "abstract" && row.section === "abstract" ? abstractPins?.[row.pmid] : undefined;
    const source: Pick<Source, "section" | "pmcid" | "sha256" | "provider"> | undefined = pin ? { section: "abstract", ...pin } : assigned;
    if (!source || source.section !== row.section) continue;
    const verified = (quote: Quote) => {
      const matches = checks.filter(c => c.pmid === row.pmid && c.result === quote.id);
      const c = matches[0];
      if (matches.length !== 1 || c.sha256 !== source.sha256 || c.location !== quote.location || c.quoteHash !== quote.quoteHash) return false;
      if (source.section === "abstract") return c.status === "matched-abstract" && c.provider === source.provider;
      return !!source.pmcid && c.pmcid === source.pmcid && (quote === row.header ? c.status === "matched-table" : matchedStatuses.has(c.status));
    };
    if (!verified(row) || (row.header && !verified(row.header)) || row.abstractContext?.some(q => !verified(q))) continue;
    credited.push(row);
  }
  return credited;
}

export function verificationYield(changes: ChangedSpan[], assignment: Assign, checks: SpanCheck[]) {
  const byPmid: Record<string, number> = {};
  for (const row of creditedRows(changes, assignment, checks)) byPmid[row.pmid] = (byPmid[row.pmid] ?? 0) + 1;
  return { byPmid, checked: changes.length };
}

/** The quotes of one abstract row, fingerprinted the way a verifier receipt must match them. */
function abstractSpan(pmid: string, id: string, r: ResultRow): ChangedSpan {
  const [primary, ...abstractContext] = abstractQuotes(id, { ...r, source: { ...r.source, section: "abstract", text: r.source!.text! } })
    .map(q => ({ id: q.id, location: q.location, quoteHash: sha256(q.text) }));
  return { pmid, section: "abstract", ...primary, abstractContext };
}

/** New and changed result ids per PMID between two versions of one paper-results file. */
export function resultDelta(before: Record<string, ResultRow[]>, after: Record<string, ResultRow[]>, changes?: ChangedSpan[], file = "batch") {
  let added = 0, changed = 0;
  const pmids = new Set<string>();
  for (const [pmid, rows] of Object.entries(after)) {
    const old = new Map((before[pmid] ?? []).map((r, i) => [resultLocator(r.id, file, pmid, i), JSON.stringify(r)]));
    for (const [i, r] of rows.entries()) {
      const id = resultLocator(r.id, file, pmid, i);
      if (old.get(id) === JSON.stringify(r)) continue;
      if (old.has(id)) changed++;
      else added++;
      pmids.add(pmid);
      if (changes && r.source?.text && r.source.section === "abstract" && !r.contextHeader && !r.source.tableHeader) {
        changes.push(abstractSpan(pmid, id, r));
      }
      if (changes && r.source?.text && r.source.section === "full-text") {
        const [primary, header] = resultQuotes(id, { text: r.source.text, location: r.source.location }, r.contextHeader)
          .map(q => ({ id: q.id, location: q.location, quoteHash: createHash("sha256").update(q.text).digest("hex") }));
        changes.push({ pmid, ...primary, header });
      }
    }
  }
  return { added, changed, pmids: [...pmids] };
}

/** Result files a pool changes: legacy paper-results batches and, since the Convex cutover, pool bundles. */
export const RESULT_FILE = /^src\/data\/(?:.*paper-results.*|pool-bundles\/pool-[^/]+)\.json$/;

/** The results of one file at a ref. A pool bundle (src/lib/pool-bundle.ts) keeps them under paperResults. */
function gitJson(ref: string, path: string): Record<string, ResultRow[]> {
  try {
    const parsed = JSON.parse(git("show", `${ref}:${path}`));
    return parsed?.format === "onco-pool-bundle-v1" ? parsed.paperResults ?? {} : parsed;
  } catch { return {}; }
}

export function transcriptsFor(worktree: string) {
  return [...rolloutsFor(worktree), ...claudeTranscriptsFor(worktree), ...antigravityTranscriptsFor(worktree)];
}

/** Every agent session that ran in a worktree, and what they cost together. */
export function sessionsFor(worktree: string) {
  const read = (f: string) => readFileSync(f, "utf8").split("\n");
  const codex = rolloutsFor(worktree), claude = claudeTranscriptsFor(worktree), antigravity = antigravityTranscriptsFor(worktree);
  const sessions = [...codex, ...claude, ...antigravity].map(read);
  const usage = sumUsage(sessions.map((lines, i) => i < codex.length ? summarizeRollout(lines)
    : i < codex.length + claude.length ? summarizeClaudeTranscript(lines) : summarizeAntigravityTranscript(lines)));
  return { sessions, usage };
}

export function record(opts: { pool: string; branch: string; commit?: string; base?: string; worktree?: string; kind?: string; verification?: string },
  events = readLedger(), onChecks?: (checks: SpanCheck[]) => void): Run {
  const commit = git("rev-parse", opts.commit ?? opts.branch);
  const base = opts.base ? git("rev-parse", opts.base) : git("rev-parse", `${commit}^`);
  const changes: ChangedSpan[] = [];
  const files = git("diff", "--name-only", base, commit).split("\n").filter(Boolean);
  let added = 0, changed = 0;
  const pmids = new Set<string>();
  for (const f of files.filter(f => RESULT_FILE.test(f))) {
    const d = resultDelta(gitJson(base, f), gitJson(commit, f), changes, f);
    added += d.added; changed += d.changed; d.pmids.forEach(p => pmids.add(p));
  }
  const modal = modalFor(opts.branch);
  const worktree = opts.worktree ?? modal.worktree;
  const { sessions, usage } = worktree ? sessionsFor(worktree) : { sessions: [], usage: undefined };
  const sinks = sessions.length ? sinkShares(sessions.flat()) : undefined;
  const assignment = events.find((e): e is Assign => e.event === "assign" && e.pool === opts.pool);
  const path = opts.verification ?? modal.spans;
  let verification: Run["verification"];
  const requireAbstract = assignment && abstractOnly(assignment) && added + changed > 0;
  if (path && assignment?.sources) {
    const { checks, strict, supplements } = JSON.parse(readFileSync(path, "utf8"));
    if (!Array.isArray(checks)) throw new Error("Expected --verification to contain the verifier JSON checks");
    if (checks.some(c => !c.quoteHash)) {
      console.error("Verifier log predates quote fingerprints. Run the current verifier on the integrated batches and pass --verification.");
    } else {
      const receipt = spanReceipt(checks, { strict, supplements });
      verification = { ...verificationYield(changes, assignment, checks), receipt };
      if (requireAbstract && (receipt.strict !== true || receipt.statuses["matched-abstract"] !== checks.length ||
        Object.values(verification.byPmid).reduce((sum, n) => sum + n, 0) !== added + changed))
        throw Error("Strict verification failed for one or more assigned abstract results");
      onChecks?.(checks);
    }
  }
  if (requireAbstract && !verification) throw Error("Abstract results require a strict --verification receipt");
  return { event: "run", at: new Date().toISOString(), pool: opts.pool, branch: opts.branch, commit, base,
    pmids: [...pmids].sort(), resultsAdded: added, resultsChanged: changed, filesChanged: files.length,
    verification, gateJobs: modal.gateJobs, firstBatchPassed: modal.firstBatchPassed, firstBatchFailures: modal.firstBatchFailures,
    ...(usage ? { usage, trajectory: trajectory(sessions, modal.gateStart) } : {}), modalRuns: modal.runs, modalSeconds: modal.seconds,
    ...(opts.kind && opts.kind !== "pool" ? { kind: opts.kind } : {}), ...(sinks ? { sinks } : {}) };
}

/** The kind of the additive run that credits abstract rows of a pool assigned from full text. */
export const ABSTRACT_CHECK = "abstract-check";

/**
 * An additive receipt for the abstract rows of a pool that was assigned from full text. The full-text verifier skips
 * those rows, so the pool's own run credits none of them. This reads the rows at `commit`, requires every quote and
 * context quote to match the paper's pinned abstract exactly (the receipt must be strict and every span
 * "matched-abstract"), and returns a run of kind "abstract-check" that adds no results and costs nothing: the original
 * run keeps its receipt, its results and its cost, and `report` shows this one beside it.
 *
 * Credit cannot be counted twice. Only papers assigned from full text are accepted, because the rows of a paper
 * assigned from its abstract are already credited by the original run. A row credited by an earlier abstract check at
 * another revision is refused. Recording the same revision again replaces that run, as for any other kind.
 */
export function recordAbstractCheck(opts: { pool: string; branch: string; commit?: string; pins: string; verification: string; files?: string[] },
  events = readLedger(), onChecks?: (checks: SpanCheck[]) => void): Run {
  const commit = git("rev-parse", opts.commit ?? opts.branch);
  const assignment = events.find((e): e is Assign => e.event === "assign" && e.pool === opts.pool);
  if (!assignment?.sources) throw Error(`Pool ${opts.pool} has no assignment with pinned sources`);
  if (!events.some(e => e.event === "run" && e.pool === opts.pool && (e.kind ?? "pool") === "pool"))
    throw Error(`Pool ${opts.pool} has no original run. Record it first; an abstract check only adds to one`);
  const pins = parsePins(opts.pins);
  for (const pmid of pins.keys()) {
    const source = assignment.sources[pmid];
    if (!assignment.pmids.includes(pmid) || !source) throw Error(`PMID ${pmid} was not assigned to pool ${opts.pool}`);
    if (source.section === "abstract") throw Error(`PMID ${pmid} was assigned from its abstract, so its original run already credits its rows`);
  }
  const abstractPins = Object.fromEntries([...pins].sort(([a], [b]) => a.localeCompare(b))
    .map(([pmid, pin]) => [pmid, { provider: pin.provider, sha256: pin.sha256 }]));
  const files = opts.files ?? [`src/data/pool-bundles/pool-${opts.pool}.json`];
  if (!files.every(f => RESULT_FILE.test(f))) throw Error("Expected result files: legacy paper-results batches or pool bundles");
  const changes: ChangedSpan[] = [];
  for (const file of files) {
    for (const [pmid, rows] of Object.entries(gitJson(commit, file))) {
      if (!pins.has(pmid)) continue;
      for (const [i, r] of rows.entries()) {
        if (r.source?.section !== "abstract") continue;
        if (!r.source.text || r.contextHeader || r.source.tableHeader) throw Error(`Abstract row ${resultLocator(r.id, file, pmid, i)} cannot be checked against an abstract`);
        changes.push(abstractSpan(pmid, resultLocator(r.id, file, pmid, i), r));
      }
    }
  }
  if (!changes.length) throw Error("No abstract rows at this commit for the pinned papers");
  const { checks, strict, supplements } = JSON.parse(readFileSync(opts.verification, "utf8"));
  if (!Array.isArray(checks) || checks.some(c => !c.quoteHash)) throw Error("Expected --verification to contain current verifier checks with quote fingerprints");
  if (checks.some(c => !pins.has(c.pmid))) throw Error("The verification covers a paper that is not pinned");
  const receipt = spanReceipt(checks, { strict, supplements });
  if (receipt.strict !== true || receipt.statuses["matched-abstract"] !== checks.length)
    throw Error("Strict verification failed for one or more abstract spans");
  const credited = creditedRows(changes, assignment, checks, abstractPins);
  if (credited.length !== changes.length) throw Error("Strict verification does not cover every abstract row at this commit");
  const key = (c: ChangedSpan) => `${c.pmid}:${c.id}`;
  const earlier = new Set(events.flatMap(e => e.event === "run" && e.pool === opts.pool && e.kind === ABSTRACT_CHECK &&
    !(e.branch === opts.branch && e.commit === commit) ? e.verification?.abstractCheck?.credited ?? [] : []));
  const twice = credited.map(key).filter(k => earlier.has(k));
  if (twice.length) throw Error(`Already credited by an earlier abstract check: ${twice.join(", ")}`);
  const byPmid: Record<string, number> = {};
  for (const row of credited) byPmid[row.pmid] = (byPmid[row.pmid] ?? 0) + 1;
  onChecks?.(checks);
  return { event: "run", at: new Date().toISOString(), pool: opts.pool, branch: opts.branch, commit, base: commit,
    pmids: Object.keys(byPmid).sort(), resultsAdded: 0, resultsChanged: 0, filesChanged: 0,
    verification: { byPmid, checked: changes.length, receipt, abstractCheck: { pins: abstractPins, credited: credited.map(key).sort() } },
    modalRuns: 0, modalSeconds: 0, kind: ABSTRACT_CHECK };
}

export function sinkShares(lines: string[]): Record<string, number> | undefined {
  const d = diagnose(parseTranscript(lines));
  if (!d.residency) return undefined;
  // Keep the two marker categories of a growth-sized record however small they are.
  const marks = new Set([FIRST_PROMPT, MODEL_OUTPUT]);
  return Object.fromEntries(d.categories.filter(c => c.share >= 1 || marks.has(c.category)).map(c => [c.category, c.share]));
}

/**
 * True for a run event whose Antigravity sinks were sized from the transcript's stored text, which cuts every tool
 * output at about 4,100 characters. Those shares are wrong (they overstate file reads and omit the model's own
 * output) and are of tool output only. Every Antigravity run event recorded before this function existed is one,
 * including those of 19 Dec 2026 up to at least pool 558 (3:22 AM PT), so the date does not tell them apart: the key
 * does. A growth-sized record has a "first prompt" key and its shares are of all input. Past events are not
 * rewritten. Do not compare the two, or read a change between them as a change in the workers.
 */
export function storedTextSinks(run: Run): boolean {
  return !!run.sinks && !!run.usage?.providers?.includes("antigravity") && !(FIRST_PROMPT in run.sinks);
}

// ---------- report ----------

export function duplicates(events: LedgerEvent[]): Map<string, string[]> {
  const pools = new Map<string, Set<string>>();
  for (const e of events) {
    if (e.event !== "assign" && e.event !== "run") continue;
    for (const p of e.pmids) pools.set(p, (pools.get(p) ?? new Set()).add(e.pool));
  }
  return new Map([...pools].filter(([, s]) => s.size > 1).map(([p, s]) => [p, [...s].sort()]));
}

// A new verification of the same revision supersedes the earlier observation.
// Separate work, including a coordinator rescue, must retain its own cost and yield.
export function revisions(events: LedgerEvent[]) {
  const runs = new Map<string, Run>();
  for (const e of events) if (e.event === "run") runs.set([e.pool, e.kind ?? "pool", e.branch, e.commit].join(":"), e);
  return runs;
}

export function unaccounted(events: LedgerEvent[], merge: Merge) {
  const related = events.filter(e => "pool" in e && e.pool === merge.pool);
  const known = new Set([...merge.dropped, ...merge.noCancerResults ?? [],
    ...related.flatMap(e => e.event === "run" || e.event === "disposition" ? e.pmids : [])]);
  return related.flatMap(e => e.event === "assign" ? e.pmids.filter(id => !known.has(id)) : []);
}

/** Deleted by the Convex cutover (29d30ead5). Kept so a checkout that still has it is read. */
export const POOL_REGISTRY = resolve("src/data/reasoning/ingestion-pools.ts");
export const POOL_BUNDLE_DIR = resolve("src/data/pool-bundles");

/** Pool numbers of the bundles in src/data/pool-bundles: the registry of a post-cutover pool. */
export function poolBundlePools(dir = POOL_BUNDLE_DIR): string[] {
  return existsSync(dir) ? readdirSync(dir).flatMap(f => /^pool-(\d+)\.json$/.exec(f)?.[1] ?? []) : [];
}

/** Registered pools: those the legacy registry imports (when it exists) and those with a bundle. */
export function registeredPoolsSource(registry = POOL_REGISTRY, dir = POOL_BUNDLE_DIR) {
  return (existsSync(registry) ? readFileSync(registry, "utf8") : "") + "\n"
    + poolBundlePools(dir).map(n => `import { pool${n} } from "pool-bundles/pool-${n}.json";`).join("\n");
}
// Registered before the ledger existed (December 2026); every later pool went through plan, record and merge.
const PRE_LEDGER_POOLS = new Set(["168", "169"]);

/** Registered pools missing an assign, run or merge event. Waves 75 to 77 were briefed and merged by hand and
 * left nothing in the ledger for nine pools until they were reconstructed. */
export function unrecordedPools(registry: string, events: LedgerEvent[]) {
  const has = (kind: LedgerEvent["event"]) =>
    new Set(events.flatMap(e => e.event === kind && "pool" in e && (e.event !== "run" || (e.kind ?? "pool") === "pool") ? [e.pool] : []));
  const [assigned, ran, merged] = [has("assign"), has("run"), has("merge")];
  return [...registry.matchAll(/^import \{ pool(\d+) \} from /gm)].map(m => m[1]).filter(p => !PRE_LEDGER_POOLS.has(p))
    .flatMap(pool => {
      const missing = [assigned.has(pool) ? "" : "assign", ran.has(pool) ? "" : "run", merged.has(pool) ? "" : "merge"].filter(Boolean);
      return missing.length ? [{ pool, missing }] : [];
    });
}

export function report(events: LedgerEvent[], wave?: string) {
  const waveOf = new Map(events.filter(e => e.event === "assign").map(e => [e.pool, (e as Assign).wave]));
  const runs = revisions(events);
  const assignments = new Map(events.filter((e): e is Assign => e.event === "assign").map(e => [e.pool, e]));
  const merges = events.filter((e): e is Merge => e.event === "merge");
  const briefs = new Map(events.filter(e => e.event === "brief-replay").map(e => [e.pool,e.briefHash]));
  const traces = new Map(events.filter((e): e is Replay => e.event === "trajectory").map(e => [e.pool + "/" + e.commit, e.trajectory]));
  const rows = [...runs.values()].filter(r => !wave || waveOf.get(r.pool) === wave).map(r => {
    const results = r.resultsAdded + r.resultsChanged;
    const u = r.usage;
    // Scope a mixed session to its own group. Never guess the model from the branch or provider.
    const a = assignments.get(r.pool);
    const trace = r.trajectory ?? traces.get(r.pool + "/" + r.commit);
    const usable = trace?.complete && trace.settings.length > 0 && !trace.settings.some(s => s.split("/").includes("unknown")) && u && trace.total.output === u.output &&
      trace.total.read === u.cached && trace.total.uncached === u.input - u.cached;
    const setting = usable ? trace.settings.join("+") : "unknown";
    const model = (usable ? [...new Set(trace.settings.map(s => s.split("/")[0]))].join("+") : "") || u?.models?.filter(m => m !== "<synthetic>").sort().join("+") || "unknown";
    const assigned = assignments.get(r.pool)?.pmids.length;
    const dropped = new Set(merges.filter(m => m.pool === r.pool).flatMap(m => m.dropped));
    const verified = r.verification && Object.entries(r.verification.byPmid).filter(([id]) => !dropped.has(id));
    const count = verified?.reduce((sum, [, n]) => sum + n, 0) ?? null;
    return { pool: r.pool, mode: a && abstractOnly(a) ? "abstract-only" : a?.sources ? "full-text" : null, kind: r.kind ?? "pool", wave: waveOf.get(r.pool) ?? "-", provider: u?.providers?.join("+") ?? "-", papers: r.pmids.length, resultsAdded: r.resultsAdded,
      sourceRows: a?.sources && a.pmids.every(id => a.sources?.[id]?.rows !== undefined)
        ? a.pmids.reduce((n, id) => n + (a.sources?.[id]?.rows ?? 0), 0) : null,
      unparsedTables: a?.sources && a.pmids.every(id => a.sources?.[id]?.unparsedTables !== undefined)
        ? a.pmids.reduce((n, id) => n + (a.sources?.[id]?.unparsedTables ?? 0), 0) : null,
      model, setting, requested: a?.requested ?? null, briefHash: a?.briefHash ?? briefs.get(r.pool) ?? null,
      matchedRequest: a?.requested && usable ? setting === a.requested.model + "/" + a.requested.effort : null,
      reasoningTokens: usable ? trace.total.reasoning : null, requests: usable ? trace.total.requests : null,
      afterGate: usable ? trace.afterGate : null, verifiedResults: count, verifiedPapers: verified?.length ?? null,
      outputPerVerifiedResult: u && count ? Math.round(u.output / count) : null,
      quotedPaperPct: verified && assigned ? Math.round(1000 * verified.length / assigned) / 10 : null,
      uncachedPerVerifiedResult: u && count ? Math.round((u.input - u.cached) / count) : null,
      gateJobs: r.gateJobs ?? null, firstBatchPassed: r.firstBatchPassed ?? null, firstBatchFailures: r.firstBatchFailures ?? null,
      resultsChanged: r.resultsChanged, inputTokens: u?.input ?? null, uncachedInput: u ? u.input - u.cached : null,
      outputTokens: u?.output ?? null, peakContext: u?.peakContext ?? null, toolCalls: u?.toolCalls ?? null,
      failedCommandPct: u && u.commands ? Math.round(1000 * u.failedCommands / u.commands) / 10 : null,
      minutes: u?.minutes ?? null, modalRuns: r.modalRuns, modalMinutes: Math.round(r.modalSeconds / 6) / 10,
      inputTokensPerResult: u && results ? Math.round(u.input / results) : null };
  });
  const median = (xs: (number | null)[]) => {
    const v = xs.filter((x): x is number => x !== null).sort((a, b) => a - b);
    // An even-sized sample has two central observations. Using the upper one
    // overstated small cohorts, including the first six Sonnet workers.
    return v.length ? (v[Math.floor((v.length - 1) / 2)] + v[Math.floor(v.length / 2)]) / 2 : null;
  };
  const dup = duplicates(events);
  const mediansOf = (rs: typeof rows) => ({ pools: rs.length,
    uncachedPerVerifiedResult: median(rs.map(r => r.uncachedPerVerifiedResult)),
    outputPerVerifiedResult: median(rs.map(r => r.outputPerVerifiedResult)),
    uncachedInput: median(rs.map(r => r.uncachedInput)),
    output: median(rs.map(r => r.outputTokens)), reasoning: median(rs.map(r => r.reasoningTokens)),
    observedGates: rs.filter(r => r.afterGate !== null).length,
    outputAfterGate: median(rs.map(r => r.afterGate?.output ?? null)),
    quotedPaperPct: median(rs.map(r => r.quotedPaperPct)),
    inputTokensPerResult: median(rs.map(r => r.inputTokensPerResult)), peakContext: median(rs.map(r => r.peakContext)),
    failedCommandPct: median(rs.map(r => r.failedCommandPct)), modalRuns: median(rs.map(r => r.modalRuns)) });
  // Ingestion cost per result is a pool measure: other kinds of task are listed but kept out of the medians.
  const rescues = rows.filter(r => r.kind === "coordinator").map(r => {
    const parts = rows.filter(p => p.pool === r.pool && ["pool","coordinator"].includes(p.kind));
    const total = (key: "uncachedInput" | "outputTokens") => parts.every(p => p[key] !== null)
      ? parts.reduce((n,p) => n + (p[key] ?? 0), 0) : null;
    return { pool: r.pool, uncached: total("uncachedInput"), output: total("outputTokens") };
  });
  const pools = rows.filter(r => r.kind === "pool" && !rescues.some(x => x.pool === r.pool));
  const byProvider = Object.fromEntries([...new Set(pools.map(r => r.provider))].sort()
    .map(p => [p, mediansOf(pools.filter(r => r.provider === p))]));
  const group = (r: typeof pools[number]) => r.provider + "/" + r.model;
  const bySetting = Object.fromEntries([...new Set(pools.map(r => r.setting))].sort()
    .map(key => [key, mediansOf(pools.filter(r => r.setting === key))]));
  const byModel = Object.fromEntries([...new Set(pools.map(group))].sort()
    .map(key => [key, mediansOf(pools.filter(r => group(r) === key))]));
  // Models differ in tokenisation and habits: compare a wave with the last one on the same provider.
  // A worker receives its brief at assignment. Finishing or re-recording an old
  // pool after a change must not credit that change. Legacy runs lack assignments.
  const atOf = new Map([...runs.values()].map(r => [r.pool, assignments.get(r.pool)?.at || r.at]));
  const improvements = events.filter((e): e is Improve => e.event === "improve").map(i => {
    const key = (i.metric === "coveragePct" ? "quotedPaperPct" : i.metric) as keyof ReturnType<typeof mediansOf>;
    const before = pools.filter(r => (atOf.get(r.pool) ?? "") < i.at), after = pools.filter(r => (atOf.get(r.pool) ?? "") >= i.at);
    const strata = new Set(pools.filter(r => r.briefHash && !r.setting.includes("+") && r.setting !== "unknown")
      .map(r => r.setting + ":" + r.briefHash));
    const comparisons = [...strata].flatMap(stratum => {
      const same = (r: typeof pools[number]) => r.setting + ":" + r.briefHash === stratum;
      const left = before.filter(same), right = after.filter(same);
      if (!left.length || !right.length) return [];
      return [{ stratum, before: { runs: left.length, value: mediansOf(left)[key] ?? null },
        after: { runs: right.length, value: mediansOf(right)[key] ?? null } }];
    });
    return { at: i.at, hypothesis: i.hypothesis, change: i.change, metric: key,
      beforeRuns: before.length, afterRuns: after.length, comparisons };
  });
  const batches = pools.filter(p => p.firstBatchPassed !== null);
  const firstBatch = { assessed: batches.length, passed: batches.filter(p => p.firstBatchPassed).length };
  return { rows, rescues, unaccounted: merges.filter(m => !wave || waveOf.get(m.pool) === wave).flatMap(m => unaccounted(events, m)), firstBatch, medians: mediansOf(pools), byProvider, byModel, bySetting, improvements,
    duplicatePmids: Object.fromEntries(dup), droppedAtMerge: merges.reduce((n, m) => n + m.dropped.length, 0) };
}

// ---------- cli ----------

export function parity(file: string, remote: string, wave?: string) {
  const events = parseLedger(file);
  if (JSON.stringify(report(events, wave)) !== JSON.stringify(report(parseLedger(remote), wave))) {
    throw Error("Ledger report JSON differs");
  }
  if (file !== remote) throw Error("Ledger event bytes differ despite equal reports");
  return { events: events.length, report: "identical", bytes: Buffer.byteLength(file) };
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const { values: v } = parseArgs({ args: rest, options: {
    "abstract-only": { type: "boolean" }, reason: { type: "string" }, model: { type: "string" }, effort: { type: "string" },
    "baseline-json": { type: "string" }, wave: { type: "string" }, pools: { type: "string" }, per: { type: "string" }, candidates: { type: "string" },
    pmids: { type: "string" }, base: { type: "string" }, write: { type: "boolean" }, pool: { type: "string" },
    kind: { type: "string" }, verification: { type: "string" }, transcript: { type: "string", multiple: true }, top: { type: "string" },
    hypothesis: { type: "string" }, change: { type: "string" }, metric: { type: "string" },
    branch: { type: "string" }, commit: { type: "string" }, worktree: { type: "string" }, dropped: { type: "string" }, "no-cancer-results": { type: "string" },
    pins: { type: "string" }, files: { type: "string" },
    "lease-until": { type: "string" }, json: { type: "boolean" }, at: { type: "string" }, reconstructed: { type: "boolean" }, source: { type: "string" }, claim: { type: "string" }, spans: { type: "boolean" },
  } });
  if (v["abstract-only"] && (cmd !== "plan" || v.reconstructed)) throw Error("--abstract-only requires a new plan");
  if (cmd === "import") {
    if (!v.write) throw Error("Import requires --write");
    console.log(JSON.stringify(await importLedger(mirror(), readFileSync(LEDGER, "utf8"), v.spans ? spanDirectory : undefined)));
    return;
  }
  if (cmd === "drain") { console.log(JSON.stringify({ drained: await drain(mirror(), process.env.ONCO_LEDGER_SOURCE === "convex" ? undefined : LEDGER) })); return; }
  if (cmd === "export") { process.stdout.write(await exportLedger(mirror())); return; }
  if (cmd === "parity") {
    console.log(JSON.stringify(parity(readFileSync(LEDGER, "utf8"), await exportLedger(mirror()), v.wave)));
    return;
  }
  if (cmd === "pending") {
    if (!v.pool) throw Error("pending needs --pool");
    const line = await mirror().post<string | null>("ledgerPending", { pool: v.pool });
    if (line) console.log(line);
    return;
  }
  if (v.source && cmd !== "report") throw Error("--source applies to report only");
  if (v.claim !== undefined && (cmd !== "plan" || v.claim !== "convex")) throw Error("Expected plan --claim convex");
  const source = v.source ?? process.env.ONCO_LEDGER_SOURCE ?? "file";
  if (!["file", "convex"].includes(source)) throw Error("Expected file or convex ledger source");
  const transactional = source === "convex" || v.claim === "convex";
  const events = source === "convex" ? parseLedger(await exportLedger(mirror())) : readLedger();
  const list = (s?: string) => (s ?? "").split(/[,\s]+/).filter(Boolean);
  // An event written after the fact keeps its original time, read from a primary source, and says it was rebuilt.
  const reconstructed = v.reconstructed ? new Date().toISOString().slice(0, 10) : undefined;
  if (reconstructed && !["plan", "record", "merge", "disposition"].includes(cmd ?? "")) throw Error("--reconstructed applies to plan, record, merge and disposition");
  if (Boolean(reconstructed) !== (v.at !== undefined) || (v.at !== undefined && (!/(Z|[+-]\d\d:\d\d)$/.test(v.at) || !Number.isFinite(Date.parse(v.at)))))
    throw Error("--reconstructed and --at go together: --at is the event's original time, with a time zone");
  const at = v.at ? new Date(v.at).toISOString() : new Date().toISOString();

  if (cmd === "brief-replay") {
    const assignment = events.find((e): e is Assign => e.event === "assign" && e.pool === v.pool);
    if (!assignment || v.write) throw Error("brief-replay needs an assigned --pool and is read-only");
    const replay = events.find((e): e is BriefReplay => e.event === "brief-replay" && e.pool === v.pool);
    const baseline = v["baseline-json"] && resolve(v["baseline-json"]);
    const { rendered } = poolBrief(assignment, baseline || undefined, replay?.briefHash);
    if (replay && sha256(rendered) !== replay.renderedHash) throw Error("Rendered brief differs from replay. Check the original baseline path.");
    console.log(rendered);
    return;
  }
  if (cmd === "expired") { console.log(JSON.stringify(expiredAssignments(events))); return; }
  if (cmd === "plan") {
    const lease = v["lease-until"];
    if (lease !== undefined && (!/(Z|[+-]\d\d:\d\d)$/.test(lease) || !(Date.parse(lease) > Date.now()))) {
      throw Error("Expected --lease-until to be a future time with a time zone");
    }
    const leaseUntil = lease ? new Date(lease).toISOString() : undefined;
    const requested = v.model && v.effort ? { model: v.model, effort: v.effort } : undefined;
    if ((v.model !== undefined || v.effort !== undefined) &&
      (!requested || !/^[a-z0-9][a-z0-9._-]{0,79}$/i.test(requested.model) || !/^(none|minimal|low|medium|high|very_high|xhigh|max|adaptive)$/.test(requested.effort)))
      throw Error("Provide both --model and --effort");
    if (!v.wave || !v.pools) throw new Error("plan needs --wave and --pools");
    const base = v.base ? git("rev-parse", v.base) : git("rev-parse", "HEAD");
    const baseline = v["baseline-json"] && resolve(v["baseline-json"]);
    if (baseline) readWaveBaseline(baseline, base);
    const pools = list(v.pools);
    if (reconstructed) {
      // A pool briefed by hand: write the assignment it should have had. No preflight, sources or brief.
      if (pools.length !== 1 || !list(v.pmids).length || v.candidates || !v.base || leaseUntil)
        throw Error("A reconstructed plan takes one pool, its --pmids and --base");
      if (v.write && events.some(e => "pool" in e && e.pool === pools[0])) throw Error("Pool name already used");
      const a: Assign = { event: "assign", at, wave: v.wave, pool: pools[0], pmids: list(v.pmids), base, ...(requested ? { requested } : {}), reconstructed };
      console.log(JSON.stringify(a));
      if (v.write) append(a);
      return;
    }
    const fromFile = v.candidates
      ? (JSON.parse(readFileSync(v.candidates, "utf8")) as { pmid: string }[]).map(p => String(p.pmid)) : [];
    const candidates = [...fromFile, ...list(v.pmids)];
    const per = Number(v.per ?? (v["abstract-only"] ? 12 : 4));
    if (!Number.isSafeInteger(per) || per < 1 || !pools.length || new Set(pools).size !== pools.length)
      throw new Error("Expected distinct pool names and a positive --per");
    if (v.write && events.some(e => "pool" in e && pools.includes(e.pool))) throw new Error("Pool name already used");
    const noCancerResults = new Set(events.flatMap(e => e.event === "merge" ? e.noCancerResults ?? [] : []));
    const { fullText, abstract } = resultCoverage();
    const ctx = { fullText, open: openAssignments(events), noCancerResults };
    const { sources, skipped, stats } = v["abstract-only"]
      ? await preflightAbstracts(candidates, { ...ctx, abstract }, pools.length * per, async id => {
          await delay(400);
          return fetchAbstract(id);
        })
      : await preflight(candidates, ctx, pools.length * per, await import("./fulltext-digest"));
    console.error(JSON.stringify(stats));
    const plan = deal([...sources.keys()], pools, per);
    for (const s of skipped) console.error(`skip ${s.pmid}: ${s.reason}`);
    const assignments: Assign[] = pools.filter(pool => plan[pool].length).map(pool => ({
      event: "assign", at: new Date().toISOString(), wave: v.wave!, pool, pmids: plan[pool], base, requested, leaseUntil,
      sources: Object.fromEntries(plan[pool].map(p => [p, sources.get(p)!])),
    }));
    const briefs = new Map(assignments.map(a => {
      const { briefHash, rendered } = poolBrief(a, baseline || undefined);
      a.briefHash = briefHash;
      return [a.pool, rendered];
    }));
    if (v.write && assignments.length) {
      // Reserve the whole wave before emitting any brief. The ledger append itself is always file-first.
      if (transactional) await reserve(mirror(), assignments.map(a => JSON.stringify(a)));
      for (const assignment of assignments) append(assignment);
    }
    for (const pool of pools) {
      const pmids = plan[pool];
      if (pmids.length < per) console.error(`pool ${pool} has ${pmids.length} of ${per} papers: too few candidates`);
      if (pmids.length) console.log(`\n===== POOL ${pool} =====\n` + briefs.get(pool));
    }
    return;
  }
  if (cmd === "disposition") {
    const pool = v.pool, pmids = list(v.pmids), reason = v.reason;
    if (!pool || !pmids.length || !reason ||
        !["blocked","failed","retracted","no-original-results","no-eligible-results"].includes(reason) ||
        !pmids.every(id => events.some(e => e.event === "assign" && e.pool === pool && e.pmids.includes(id))))
      throw Error("Expected --pool, assigned --pmids and a valid --reason");
    const e: Disposition = { event: "disposition", at, pool, pmids, reason: reason as Disposition["reason"] };
    if (v.branch || v.worktree) {
      // The spend of an attempt that produced no commit, read from the sessions in its worktree.
      if (reason !== "failed" || !v.branch || !v.worktree) throw Error("A failed attempt needs --reason failed, --branch and --worktree");
      const { sessions, usage } = sessionsFor(v.worktree);
      if (!usage) throw Error("No agent sessions found for that worktree");
      e.failedAttempt = { branch: v.branch, usage, trajectory: trajectory(sessions, modalFor(v.branch).gateStart) };
    }
    if (reconstructed) e.reconstructed = reconstructed;
    console.log(JSON.stringify(e));
    if (v.write) append(e);
    return;
  }
  if (cmd === "record") {
    if (!v.pool || !v.branch) throw new Error("record needs --pool and --branch");
    let checks: SpanCheck[] | undefined;
    const run = record({ pool: v.pool, branch: v.branch, commit: v.commit, base: v.base, worktree: v.worktree, kind: v.kind, verification: v.verification },
      events, rows => { checks = rows; });
    if (reconstructed) Object.assign(run, { at, reconstructed });
    console.log(JSON.stringify(run, null, v.json ? 0 : 1));
    if (v.write) append(run, checks);
    return;
  }
  if (cmd === "record-abstract") {
    if (!v.pool || !v.branch || !v.pins || !v.verification) throw new Error("record-abstract needs --pool, --branch, --pins and --verification");
    let checks: SpanCheck[] | undefined;
    const run = recordAbstractCheck({ pool: v.pool, branch: v.branch, commit: v.commit, pins: v.pins, verification: v.verification,
      files: v.files?.split(",").filter(Boolean) }, events, rows => { checks = rows; });
    console.log(JSON.stringify(run, null, v.json ? 0 : 1));
    if (v.write) append(run, checks);
    return;
  }
  if (cmd === "merge") {
    if (!v.pool || !v.commit) throw new Error("merge needs --pool and --commit");
    const e: Merge = { event: "merge", at, pool: v.pool, commit: git("rev-parse", v.commit), dropped: list(v.dropped), ...(reconstructed ? { reconstructed } : {}) };
    const reviewed = list(v["no-cancer-results"]);
    if (reviewed.length) {
      const assigned = events.flatMap(a => a.event === "assign" && a.pool === v.pool ? a.pmids : []);
      const { fullText, abstract } = resultCoverage();
      const abstractPool = events.some(a => a.event === "assign" && a.pool === v.pool && abstractOnly(a));
      if (reviewed.some(id => !assigned.includes(id) || fullText.has(id) || (abstractPool && abstract.has(id)) || e.dropped.includes(id)))
        throw Error("Only assigned papers without results in this mode can be marked as reviewed without cancer results");
      e.noCancerResults = reviewed;
    }
    const missing = unaccounted(events, e);
    if (missing.length) throw Error("Missing paper disposition: " + missing.join(", "));
    console.log(JSON.stringify(e));
    if (v.write) append(e);
    return;
  }
  if (cmd === "replay") {
    const known = new Set(events.filter((e): e is Replay => e.event === "trajectory").map(e => e.pool + "/" + e.commit));
    const runs = revisions(events);
    const gates = new Map<string, number>();
    const dirs = new Map<string, Set<string>>();
    const root = join(homedir(), ".onco-modal", "traces");
    if (existsSync(root)) for (const entry of readdirSync(root)) {
      const meta = join(root, entry, "meta.json");
      if (!existsSync(meta)) continue;
      const m = JSON.parse(readFileSync(meta, "utf8"));
      const { branch, worktree } = m;
      const gate = gateTime(m);
      if (gate !== undefined) gates.set(branch, Math.min(gate, gates.get(branch) ?? Infinity));
      if (!branch || !worktree) continue;
      if (!dirs.has(branch)) dirs.set(branch, new Set());
      dirs.get(branch)!.add(worktree);
    }
    const index = rolloutIndex();
    const agIndex = antigravityIndex();
    for (const run of runs.values()) {
      if (!run.usage || run.trajectory || known.has(run.pool + "/" + run.commit)) continue;
      const paths = dirs.get(run.branch);
      const dir = paths?.size === 1 ? [...paths][0] : undefined;
      const files = dir ? [...(index.get(dir) ?? []), ...claudeTranscriptsFor(dir), ...(agIndex.get(dir) ?? [])] : [];
      const t = trajectory(files.map(f => readFileSync(f, "utf8").split("\n")), gates.get(run.branch));
      const u = run.usage;
      if (!t.complete || !u || t.total.output !== u.output || t.total.uncached !== u.input - u.cached || t.total.read !== u.cached) {
        console.error("Unmatched trace for pool", run.pool); continue;
      }
      const event: Replay = { event: "trajectory", pool: run.pool, commit: run.commit, trajectory: t };
      console.log(JSON.stringify(event));
      if (v.write) append(event);
    }
    return;
  }
  if (cmd === "report") {
    const r = report(events, v.wave);
    if (v.json) { console.log(JSON.stringify(r, null, 1)); return; }
    const cols = ["pool", "mode", "provider", "model", "setting", "matchedRequest", "reasoningTokens", "requests", "papers", "resultsAdded", "resultsChanged", "inputTokens", "uncachedInput", "peakContext",
      "toolCalls", "failedCommandPct", "modalRuns", "inputTokensPerResult", "verifiedResults", "quotedPaperPct", "uncachedPerVerifiedResult", "firstBatchPassed", "firstBatchFailures"] as const;
    if (r.unaccounted.length) console.error("Missing dispositions", r.unaccounted.join(", "));
    const unrecorded = unrecordedPools(registeredPoolsSource(), events);
    if (unrecorded.length) console.error("Registered pools with no ledger events: " +
      unrecorded.map(u => `${u.pool} (${u.missing.join(", ")})`).join("; ") + ". Record them before merging the wave.");
    console.log(cols.join("\t"));
    for (const row of r.rows) console.log(cols.map(c => row[c] ?? "-").join("\t"));
    console.log(`\nmedians ${JSON.stringify(r.medians)}`);
    console.log(`first batch passed: ${r.firstBatch.passed}/${r.firstBatch.assessed} assessed pools`);
    for (const [p, m] of Object.entries(r.byProvider)) console.log(`  ${p}: ${JSON.stringify(m)}`);
    for (const [key, m] of Object.entries(r.bySetting)) console.log(`  ${key}: ${JSON.stringify(m)}`);
    const dups = Object.entries(r.duplicatePmids);
    console.log(`PMIDs in more than one pool: ${dups.length}${dups.length ? " : " + dups.map(([p, s]) => `${p} (${s.join(", ")})`).join("; ") : ""}`);
    console.log(`duplicate PMIDs dropped at merge: ${r.droppedAtMerge}`);
    for (const i of r.improvements) console.log(`change ${i.change.slice(0, 9)} (${i.at.slice(0, 10)}) ${i.hypothesis}\n  ${i.metric}: ` +
      `${i.beforeRuns} before, ${i.afterRuns} after. ${i.comparisons.length ? JSON.stringify(i.comparisons) : "No comparable groups"}`);
    return;
  }
  if (cmd === "diagnose") {
    const worktree = v.worktree ?? (v.branch ? modalFor(v.branch).worktree : undefined);
    const files = v.transcript ?? (worktree ? transcriptsFor(worktree) : []);
    if (!files.length) throw new Error("diagnose needs --transcript, or a --worktree or --branch with transcripts");
    for (const f of files) {
      console.log(`\n== ${f.split("/").pop()}`);
      console.log(formatDiagnosis(diagnose(parseTranscript(readFileSync(f, "utf8").split("\n")), Number(v.top ?? 12))));
    }
    return;
  }
  if (cmd === "improve") {
    if (!v.hypothesis || !v.change) throw new Error("improve needs --hypothesis and --change");
    const e: Improve = { event: "improve", at: new Date().toISOString(), hypothesis: v.hypothesis,
      change: git("rev-parse", v.change), metric: v.metric ?? "inputTokensPerResult" };
    console.log(JSON.stringify(e));
    if (v.write) append(e);
    return;
  }
  throw new Error("usage: ingestion-ledger.ts plan|record|disposition|merge|replay|brief-replay|report|diagnose|improve|import|export|parity|drain|pending|expired (see the header)");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; });
}
