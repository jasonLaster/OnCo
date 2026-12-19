/**
 * What a worker's context already holds when it first reads a paper, and what the "read file" sink reads.
 *
 * A separate diagnostic. trajectory() and the recorded sink shares are untouched, so the hashes and comparisons in the
 * ledger still hold. Everything returned is a count under a fixed label: no command, path, output, session id or
 * model text leaves this module, and an unrecognised target or injection is counted as "unclassified" or "other".
 *
 * Exact: request counts, prompt sizes and token spend, read from the provider's own usage counters.
 * Apportioned: the context a request gained is measured, then shared among what was added before it in proportion
 * to size in characters. A call that names several targets has its output shared equally among them. Antigravity cuts
 * stored outputs, so its read-file sizes come from agent-diagnose's prompt-growth sizing, not from characters.
 *
 * Run through `audit-ingestion-traces.ts --overhead`, which scopes it to recorded ingestion workers.
 */
import { attribute, categorize, parseTranscript } from "./agent-diagnose";

export const TARGETS = ["paper-source", "saved-output", "pool-brief", "workflow-docs", "framework-guide", "agent-memory",
  "gate-runner", "gate-logs", "pool-kit", "result-schema", "library-code", "ingestion-scripts", "own-pool-files",
  "other-pool-files", "slice-wiring", "corpus-records", "git", "unclassified"] as const;
export type Target = typeof TARGETS[number];

// A paper named to the digest, the local article cache or archive, or a full-text endpoint.
// Resolving an identifier or checking availability does not read a source.
const SOURCE = [/\bfulltext-digest\b[\s\S]*?--pmc?id\b/, /\bonco-jats\b/, /\bpaper-archive\b/, /\bfullTextXML\b/,
  /\befetch\.fcgi\?db=pmc\b/, /\bncbi\.nlm\.nih\.gov\/(?:pmc\/)?articles\/PMC\d/, /\beuropepmc\.org\/(?:article|articles|abstract)\/PMC\b/i,
  /\bsupplementaryFiles\b/];
const PATH = String.raw`[\w.\/~$-]*`, REST = String.raw`[\w.\/*{},\[\]-]*`;
const POOL_FILE = new RegExp(String.raw`\bsrc\/data\/[\w.\/-]*?pool-?(\d+)${REST}`, "g");
// In order. A whole path is removed before the next rule, so a brief is not also counted as a document
// and a skill's script is not also counted as an ingestion script.
const RULES: [Target, RegExp][] = ([
  ["pool-brief", String.raw`${PATH}\bPOOL-BRIEF\.md\b`],
  ["framework-guide", String.raw`${PATH}\bnode_modules\/next\/dist\/docs\b${REST}`],
  ["agent-memory", String.raw`${PATH}\.codex\/memories\b${REST}|${PATH}\/memory\/[\w.-]+\.md\b|${PATH}\bMEMORY\.md\b`],
  ["gate-logs", String.raw`${PATH}\.onco-modal\/traces\b${REST}|\bjobs\/[\w*.-]+\.log\b|\/jobs\/\*|\bevents\.jsonl\b|\b(?:spans|audit|lint|tests|validate|typecheck|style|lineage)\.log\b`],
  ["gate-runner", String.raw`${PATH}\bonco[-_]modal\b${REST}`],
  ["pool-kit", String.raw`${PATH}\bpool-kit\b(?:\.ts)?`],
  ["workflow-docs", String.raw`${PATH}\bskills\/ingest-oncology-article\b${REST}|${PATH}\b(?:INGESTION-WORKFLOW|AGENTS|CLAUDE|CONTRIBUTING|SKILL)\.md\b|\bdocs\/[\w.\/-]+\.md\b`],
  ["result-schema", String.raw`\bsrc\/lib\/(?:paper-result|schema)\b[\w.-]*`],
  ["library-code", String.raw`\bsrc\/lib\b${REST}`],
  ["ingestion-scripts", String.raw`\bscripts\/${REST}`],
  ["slice-wiring", String.raw`\bsrc\/data\/reasoning\b${REST}`],
  ["corpus-records", String.raw`\bsrc\/data\b${REST}`],
  ["saved-output", String.raw`\btool-results\/|\$\{?TMPDIR\b|\bscratchpad\b|\bmktemp\b`],
] as const).map(([target, source]) => [target, new RegExp(source)]);
// The temporary dependency directory is on every command line and is not something a worker read.
const clean = (command: string) => command.replace(/\\n/g, "\n").replace(/\bNODE_PATH=\S+/g, " ")
  .replace(/(?:\/private)?\/tmp\/[\w.-]+\/node_modules\b(?!\/next\/dist\/docs)/g, " ");

export const readsSource = (command: string) => SOURCE.some(re => re.test(clean(command)));

/** Fixed labels for what a call touched. `pool` separates the worker's own batch from earlier pools' files. */
export function targets(command: string, pool?: string): Target[] {
  let c = clean(command);
  const out = new Set<Target>();
  const source = SOURCE.some(re => re.test(c));
  if (source) {
    out.add("paper-source");
    c = c.replace(new RegExp(PATH + String.raw`fulltext-digest(?:\.ts)?`, "g"), " ");
  }
  for (const m of c.matchAll(POOL_FILE)) out.add(pool !== undefined && m[1] === pool ? "own-pool-files" : "other-pool-files");
  c = c.replace(POOL_FILE, " ");
  for (const [target, re] of RULES) {
    if (!re.test(c)) continue;
    // A source read usually saves the paper text to scratch in the same call. Count it once, as the source.
    if (target !== "saved-output" || !source) out.add(target);
    c = c.replace(new RegExp(re.source, "g"), " ");
  }
  if (!out.size) out.add(/\bgit\s+(?:-C\s+\S+\s+)?(?:show|diff|log|blame|status)\b/.test(c) ? "git" : "unclassified");
  return [...out];
}

// What the harness adds to a Claude Code session by itself. Records of what was sent are not additions.
const INJECTED: Record<string, [label: string, fields: string[]]> = {
  hook_success: ["session-hooks", ["content"]], skill_listing: ["skill-listing", ["content"]],
  deferred_tools_delta: ["tool-listing", ["addedLines"]], mcp_instructions_delta: ["connector-instructions", ["addedBlocks"]],
  agent_listing_delta: ["agent-listing", ["addedLines"]], instructions: ["instruction-files", ["files"]],
};
const LOGS = new Set(["prompt_snapshot", "deferred_tools_record"]);
const chars = (x: unknown): number => typeof x === "string" ? x.length
  : Array.isArray(x) ? x.reduce<number>((n, y) => n + chars(y), 0)
  : x && typeof x === "object" ? Object.values(x).reduce<number>((n, y) => n + chars(y), 0) : 0;
const valid = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n) && n >= 0;

type Request = { at: number; prompt: number; uncached: number; read: number; output: number };
type Counts = Record<string, number>;
const add = (into: Counts, key: string, n: number) => { if (n) into[key] = (into[key] ?? 0) + n; };

/** Requests in order with the provider's own counters, and what the harness injected between them.
 * Requests are identified as trajectory() identifies them, so the totals agree with the ledger. */
function requestsOf(lines: string[]) {
  const requests: Request[] = [];
  const injected: { at: number; label: string; chars: number }[] = [];
  const seen = new Set<string>();
  let previous = { uncached: 0, read: 0, output: 0 };
  let complete = true, task = 0, i = 0;
  for (const line of lines) {
    if (!line) continue;
    const o = JSON.parse(line), p = o.payload, m = o.message;
    i++;
    const t = p?.info?.total_token_usage;
    if (o.type === "event_msg" && p?.type === "token_count" && t) {
      const read = t.cached_input_tokens, input = t.input_tokens, output = t.output_tokens;
      if (![read, input, output].every(valid)) { complete = false; continue; }
      const uncached = input - read;
      if (uncached === previous.uncached && read === previous.read && output === previous.output) continue;
      const r = { at: i, prompt: p.info.last_token_usage?.input_tokens ?? input - previous.uncached - previous.read,
        uncached: uncached - previous.uncached, read: read - previous.read, output: output - previous.output };
      if (![r.prompt, r.uncached, r.read, r.output].every(valid)) { complete = false; continue; }
      requests.push(r);
      previous = { uncached, read, output };
    }
    if (o.type === "attachment" && o.attachment && !LOGS.has(o.attachment.type)) {
      const [label, fields] = INJECTED[o.attachment.type] ?? ["other-harness", []];
      const body = fields.length ? fields.map(f => o.attachment[f]) : { ...o.attachment, type: "" };
      injected.push({ at: i, label, chars: chars(body) });
    }
    if (o.type === "user" && !requests.length && m && !o.isMeta) task += chars(m.content);
    if (o.type === "USER_INPUT" && !requests.length) task += chars(o.content);
    if (o.type === "PLANNER_RESPONSE") {
      const uncached = o.input_tokens, read = o.cache_read_tokens ?? 0, output = o.output_tokens;
      if (![uncached, read, output].every(valid)) { complete = false; continue; }
      requests.push({ at: i, uncached, read, output, prompt: uncached + read });
      continue;
    }
    if (o.type !== "assistant" || !m?.usage || m.model === "<synthetic>") continue;
    const key = m.id ?? o.requestId;
    if (!key) { complete = false; continue; }
    if (seen.has(key)) continue;
    seen.add(key);
    const u = m.usage;
    const r = { at: i, uncached: u.input_tokens + (u.cache_creation_input_tokens ?? 0), read: u.cache_read_input_tokens ?? 0,
      output: u.output_tokens, prompt: 0 };
    if (![r.uncached, r.read, r.output].every(valid)) { complete = false; continue; }
    r.prompt = r.uncached + r.read;
    requests.push(r);
  }
  return { requests, injected, complete: complete && requests.length > 0, task };
}

export type Overhead = ReturnType<typeof overhead>;

/** One worker session. `ids` are the assigned paper identifiers, used only to say whether the first source read named one. */
export function overhead(lines: string[], pool?: string, ids: string[] = []) {
  const parsed = parseTranscript(lines);
  const { requests, injected, complete, task } = requestsOf(lines);
  const reportsOnIssue = parsed.provider === "claude" || parsed.provider === "antigravity";
  // Claude and Antigravity report usage with the response that issues a call. Codex reports it after the call has returned.
  const issuer = (at: number) => reportsOnIssue ? requests.findLastIndex(r => r.at <= at) : requests.findIndex(r => r.at > at);
  const steps = parsed.steps.map(s => ({ ...s, request: issuer(s.at), targets: targets(s.command, pool) }));
  const total = requests.reduce((s, r) => ({ uncached: s.uncached + r.uncached, read: s.read + r.read, output: s.output + r.output }),
    { uncached: 0, read: 0, output: 0 });

  const first = steps.find(s => readsSource(s.command) && s.request >= 0);
  let boundary = null;
  if (first) {
    const b = first.request;
    const spend = requests.slice(0, b + 1).reduce((s, r) => ({ requests: s.requests + 1, uncached: s.uncached + r.uncached,
      read: s.read + r.read, output: s.output + r.output }), { requests: 0, uncached: 0, read: 0, output: 0 });
    const growth: Counts = {};
    let shrank = false;
    for (let k = 1; k <= b; k++) {
      const gained = requests[k].prompt - requests[k - 1].prompt;
      if (gained < 0) { shrank = true; continue; }
      const said = Math.min(gained, requests[k - 1].output);
      add(growth, "model-output", said);
      const parts: Counts = {};
      for (const s of steps) if (s.request === k - 1) for (const t of s.targets) add(parts, "tool:" + t, s.outputChars / s.targets.length);
      for (const a of injected) if (a.at > requests[k - 1].at && a.at < requests[k].at) add(parts, "harness:" + a.label, a.chars);
      const size = Object.values(parts).reduce((n, x) => n + x, 0);
      if (!size) add(growth, "unattributed", gained - said);
      else for (const [label, n] of Object.entries(parts)) add(growth, label, (gained - said) * n / size);
    }
    boundary = { request: b + 1, context: requests[b].prompt, later: requests.length - 1 - b, spend, shrank,
      namedAssigned: ids.some(id => /^\w+$/.test(id) && new RegExp(String.raw`(?<!\w)${id}(?!\w)`).test(first.command)),
      growth: Object.fromEntries(Object.entries(growth).map(([k, n]) => [k, Math.round(n)])) };
  }

  // Same sizing as the recorded sinks. Antigravity cuts stored outputs, so its sizes come from prompt growth.
  const measured = new Map(attribute(parsed).items.flatMap(x => x.step === undefined ? [] : [[x.step, x] as const]));
  const readFile = { calls: 0, mixedCalls: 0, tokens: 0, residency: 0, singleTargetResidency: 0,
    byTarget: {} as Record<string, { calls: number; tokens: number; residency: number }> };
  let residency = 0;
  for (const [n, s] of steps.entries()) {
    const { tokens, residency: held } = measured.get(n)!;
    residency += held;
    if (categorize(s.command) !== "read file") continue;
    readFile.calls++; readFile.tokens += tokens; readFile.residency += held;
    if (s.targets.length > 1) readFile.mixedCalls++;
    else readFile.singleTargetResidency += held;
    for (const t of s.targets) {
      const row = readFile.byTarget[t] ??= { calls: 0, tokens: 0, residency: 0 };
      row.calls++; row.tokens += tokens / s.targets.length; row.residency += held / s.targets.length;
    }
  }
  const startup: Counts = {};
  if (requests.length) for (const a of injected) if (a.at < requests[0].at) add(startup, a.label, a.chars);
  if (reportsOnIssue) add(startup, "task-text", task);
  return { provider: parsed.provider, complete, requests: requests.length, total,
    firstPrompt: requests[0] ? { tokens: requests[0].prompt, read: requests[0].read } : null,
    /** Characters the harness placed in a Claude session before its first request. Exact sizes, not tokens. */
    startupChars: startup, peakContext: Math.max(0, ...requests.map(r => r.prompt)), boundary, residency, readFile };
}

const quantiles = (xs: number[]) => {
  const v = [...xs].sort((a, b) => a - b);
  const at = (q: number) => v.length ? Math.round(v[Math.min(v.length - 1, Math.floor(q * (v.length - 1) + 0.5))]) : null;
  return { p10: at(0.1), p50: v.length ? Math.round((v[Math.floor((v.length - 1) / 2)] + v[Math.floor(v.length / 2)]) / 2) : null, p90: at(0.9) };
};
const pct = (n: number, of: number) => of ? Math.round(1000 * n / of) / 10 : null;

/** Mean per worker of each label, a missing label counting as zero. Largest first. */
const meanOf = (all: Counts[]) => {
  const sum: Counts = {};
  for (const counts of all) for (const [k, n] of Object.entries(counts)) add(sum, k, n);
  return Object.fromEntries(Object.entries(sum).map(([k, n]) => [k, Math.round(n / all.length)] as const).sort((a, b) => b[1] - a[1]));
};

export type OverheadRow = { pool: string; setting: string; overhead: Overhead; afterGateUncached?: number | null };

/** Aggregates by observed setting. Pools appear only as identifiers in the lists of exceptions. */
export function summarizeOverhead(rows: OverheadRow[]) {
  const bySetting = Object.fromEntries([...new Set(rows.map(r => r.setting))].sort().map(setting => {
    const all = rows.filter(r => r.setting === setting);
    const found = all.flatMap(r => r.overhead.boundary ? [{ ...r, o: r.overhead, b: r.overhead.boundary }] : []);
    const reads = all.map(r => r.overhead.readFile);
    const held = reads.reduce((n, r) => n + r.residency, 0);
    const labels = [...new Set(reads.flatMap(r => Object.keys(r.byTarget)))];
    const gated = found.filter(r => valid(r.afterGateUncached));
    return [setting, {
      workers: all.length, withSourceRead: found.length, namedAssignedPaper: found.filter(r => r.b.namedAssigned).length,
      firstPromptTokens: quantiles(all.flatMap(r => r.overhead.firstPrompt ? [r.overhead.firstPrompt.tokens] : [])),
      firstPromptCacheRead: quantiles(all.flatMap(r => r.overhead.firstPrompt ? [r.overhead.firstPrompt.read] : [])),
      startupCharsMean: meanOf(all.map(r => r.overhead.startupChars)),
      // Only where the first request read a shared prefix from cache, so that what remains is this session's own.
      firstPromptNotCachedMean: meanOf(all.flatMap(r => {
        const f = r.overhead.firstPrompt, size = Object.values(r.overhead.startupChars).reduce((n, x) => n + x, 0);
        return f && f.read > 0 && size ? [Object.fromEntries(Object.entries(r.overhead.startupChars)
          .map(([k, n]) => [k, (f.tokens - f.read) * n / size]))] : [];
      })),
      uncachedInput: quantiles(all.map(r => r.overhead.total.uncached)), cacheRead: quantiles(all.map(r => r.overhead.total.read)),
      sourceReadAtRequest: quantiles(found.map(r => r.b.request)),
      requestsAfter: quantiles(found.map(r => r.b.later)),
      contextAtSourceRead: quantiles(found.map(r => r.b.context)),
      peakContext: quantiles(found.map(r => r.o.peakContext)),
      contextPctOfPeak: quantiles(found.map(r => 100 * r.b.context / r.o.peakContext)),
      // The fixed context is sent again with every later request, nearly always as a cache read.
      carriedTokens: quantiles(found.map(r => r.b.context * r.b.later)),
      carriedPctOfCacheRead: pct(found.reduce((n, r) => n + r.b.context * r.b.later, 0), found.reduce((n, r) => n + r.o.total.read, 0)),
      beforeSourceRead: {
        uncached: quantiles(found.map(r => r.b.spend.uncached)), output: quantiles(found.map(r => r.b.spend.output)),
        uncachedPct: pct(found.reduce((n, r) => n + r.b.spend.uncached, 0), found.reduce((n, r) => n + r.o.total.uncached, 0)),
        cacheReadPct: pct(found.reduce((n, r) => n + r.b.spend.read, 0), found.reduce((n, r) => n + r.o.total.read, 0)),
        outputPct: pct(found.reduce((n, r) => n + r.b.spend.output, 0), found.reduce((n, r) => n + r.o.total.output, 0)),
      },
      afterGate: { workers: gated.length, uncachedPct: pct(gated.reduce((n, r) => n + (r.afterGateUncached ?? 0), 0),
        gated.reduce((n, r) => n + r.o.total.uncached, 0)) },
      contextGainedBeforeSourceReadMean: meanOf(found.map(r => r.b.growth)),
      readFile: {
        pctOfResidency: pct(held, all.reduce((n, r) => n + r.overhead.residency, 0)),
        callsPerWorker: quantiles(reads.map(r => r.calls)),
        mixedCallPct: pct(reads.reduce((n, r) => n + r.mixedCalls, 0), reads.reduce((n, r) => n + r.calls, 0)),
        singleTargetPctOfResidency: pct(reads.reduce((n, r) => n + r.singleTargetResidency, 0), held),
        byTarget: Object.fromEntries(labels.map(t => {
          const rs = reads.flatMap(r => r.byTarget[t] ? [r.byTarget[t]] : []);
          return [t, { workers: rs.length, callsPerWorker: Math.round(10 * rs.reduce((n, r) => n + r.calls, 0) / all.length) / 10,
            outputTokens: Math.round(rs.reduce((n, r) => n + r.tokens, 0)),
            pctOfReadFileResidency: pct(rs.reduce((n, r) => n + r.residency, 0), held) }] as const;
        }).sort((a, b) => (b[1].pctOfReadFileResidency ?? 0) - (a[1].pctOfReadFileResidency ?? 0))),
      },
      noSourceRead: all.filter(r => !r.overhead.boundary).map(r => r.pool),
      contextShrank: found.filter(r => r.b.shrank).map(r => r.pool),
    }];
  }));
  return { workers: rows.length, bySetting };
}
