/**
 * Where an agent's tokens went. Everything a tool prints stays in the context and is re-sent with every later model
 * request, so the cost of one output is roughly its size times the requests that follow it ("residency"). This reads
 * a Codex rollout or a Claude Code transcript, attributes residency to each tool call, groups calls by what they did,
 * and names the largest sinks, the repeated reads and the failures, so the next brief or skill can remove them.
 *
 *   npx tsx scripts/reasoning/agent-diagnose.ts <transcript.jsonl> [--top 12] [--json]
 *
 * Usually called through `ingestion-ledger.ts diagnose`, which finds the transcripts for a branch or worktree.
 * Codex and Claude Code: a call is sized from the output stored in the transcript, at 4 characters per token.
 * Compaction, when an agent has it, makes residency an upper bound.
 *
 * Antigravity: transcript.jsonl cuts every tool output at about 4,100 characters (the step then carries
 * `truncated_fields`), so stored text is no measure of size. Instead the breakdown is sized from the growth in prompt
 * tokens (input_tokens + cache_read_tokens) between consecutive PLANNER_RESPONSE rows: the model's own output for
 * the earlier turn first, the rest to whatever arrived in between. Growth per turn is measured. How a turn with
 * several arrivals is split between them is an estimate (see `split`). Its shares are of all input, including the
 * first prompt and the model's own output, so they do not compare with Codex or Claude shares, which are of tool
 * output only.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

export type Step = { at: number; command: string; outputChars: number; failed: boolean; truncated?: boolean };
/** What entered an Antigravity context between two model requests. */
export type Arrival = { kind: "tool"; step: number } | { kind: "message"; chars: number; truncated: boolean } | { kind: "compaction" };
/** One Antigravity model request with reported usage. `calls` are the steps it issued. */
export type Turn = { at: number; session: number; prompt: number; output: number; calls: number[]; arrivals: Arrival[] };
export type Parsed = { steps: Step[]; requests: number[]; firstPromptTokens: number; provider: "codex" | "claude" | "antigravity";
  turns?: Turn[] };

/** Rows that carry a tool call's result. Older Antigravity transcripts name them by kind instead of GENERIC. */
const AG_RESULTS = new Set(["GENERIC", "RUN_COMMAND", "VIEW_FILE", "CODE_ACTION", "MCP_TOOL", "SEARCH_WEB"]);
const AG_MESSAGES = new Set(["USER_INPUT", "SYSTEM_MESSAGE", "ERROR_MESSAGE"]);

const textOf = (out: unknown): string => typeof out === "string" ? out
  : Array.isArray(out) ? out.map(x => typeof x === "string" ? x : (x as { text?: string })?.text ?? "").join("") : "";

/** Steps (tool calls with their output size) and model-request positions, in transcript order. */
export function parseTranscript(lines: string[]): Parsed {
  const steps: Step[] = [];
  const requests: number[] = [];
  const pending = new Map<string, number>();
  const agQueue: number[] = [];
  const turns: Turn[] = [];
  let arrivals: Arrival[] = [];
  let session = 0, lastStep = -1;
  const seen = new Set<string>();
  let provider: Parsed["provider"] = "codex";
  let firstPromptTokens = 0;
  let i = 0;
  for (const line of lines) {
    if (!line) continue;
    const o = JSON.parse(line);
    i++;
    const p = o.payload;
    // Codex
    if (o.type === "response_item" && (p?.type === "custom_tool_call" || p?.type === "function_call")) {
      pending.set(p.call_id, steps.length);
      steps.push({ at: i, command: String(p.input ?? p.arguments ?? p.name ?? ""), outputChars: 0, failed: false });
    }
    if (o.type === "response_item" && (p?.type === "custom_tool_call_output" || p?.type === "function_call_output")) {
      const k = pending.get(p.call_id);
      if (k !== undefined) steps[k].outputChars += textOf(p.output).length;
    }
    if (o.type === "event_msg" && p?.type === "token_count" && p.info?.last_token_usage) {
      requests.push(i);
      firstPromptTokens ||= p.info.last_token_usage.input_tokens ?? 0;
    }
    if (o.type === "event_msg") {
      // Exec events carry their own ids, not the tool call's: a failure belongs to the latest call before it.
      const m = /"exit_code":(-?\d+)/.exec(line);
      if (m && m[1] !== "0" && steps.length) steps[steps.length - 1].failed = true;
    }
    // Claude Code
    const m = o.message;
    if (o.type === "assistant" && m?.usage) {
      provider = "claude";
      if (!seen.has(m.id)) {
        seen.add(m.id);
        requests.push(i);
        const u = m.usage;
        firstPromptTokens ||= (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0);
      }
      for (const c of Array.isArray(m.content) ? m.content : []) if (c?.type === "tool_use") {
        pending.set(c.id, steps.length);
        steps.push({ at: i, command: `${c.name}: ${JSON.stringify(c.input ?? {})}`, outputChars: 0, failed: false });
      }
    }
    if (o.type === "user" && Array.isArray(m?.content)) for (const c of m.content) if (c?.type === "tool_result") {
      const k = pending.get(c.tool_use_id);
      if (k === undefined) continue;
      steps[k].outputChars += textOf(c.content).length;
      if (c.is_error) steps[k].failed = true;
    }
    // Antigravity
    if (typeof o.step_index === "number") {
      // A worktree with two sessions concatenates two transcripts; each starts again at step 0.
      if (o.step_index === 0 && lastStep > 0) { session++; arrivals = []; agQueue.length = 0; }
      lastStep = o.step_index;
    }
    const cut = Array.isArray(o.truncated_fields) && o.truncated_fields.includes("content");
    if (o.type === "PLANNER_RESPONSE") {
      provider = "antigravity";
      requests.push(i);
      const prompt = (o.input_tokens ?? 0) + (o.cache_read_tokens ?? 0);
      firstPromptTokens ||= prompt;
      const calls: number[] = [];
      for (const c of Array.isArray(o.tool_calls) ? o.tool_calls : []) {
        agQueue.push(steps.length);
        calls.push(steps.length);
        steps.push({ at: i, command: `${c.name}: ${JSON.stringify(c.args ?? {})}`, outputChars: 0, failed: false });
      }
      // A response without usage cannot be sized: what arrived before it is counted at the next one that can.
      if (prompt > 0) { turns.push({ at: i, session, prompt, output: o.output_tokens ?? 0, calls, arrivals }); arrivals = []; }
    }
    if (AG_RESULTS.has(o.type) && provider === "antigravity" && agQueue.length) {
      const k = agQueue.shift()!;
      steps[k].outputChars += textOf(o.content).length;
      if (cut) steps[k].truncated = true;
      if (o.status === "ERROR") steps[k].failed = true;
      arrivals.push({ kind: "tool", step: k });
    } else if (AG_MESSAGES.has(o.type)) {
      arrivals.push({ kind: "message", chars: textOf(o.content ?? o.error).length, truncated: cut });
    } else if (o.type === "CHECKPOINT") arrivals.push({ kind: "compaction" });
  }
  return { steps, requests, firstPromptTokens, provider, ...(turns.length ? { turns } : {}) };
}

/** What a call did, by the first recognisable verb in its command. */
export function categorize(command: string): string {
  const c = command.replace(/\\n/g, "\n");
  // Run, not read: `cat` of the digest's source or the Modal skill is a file read.
  if (/onco_modal\.py\s+(run|cache|trace)/.test(c)) return "modal run";
  if (/tsx\s+\S*fulltext-digest\.ts/.test(c)) return "digest (paper text)";
  if (/tsx\s+\S*pool-kit\.ts/.test(c)) return "pool kit";
  if (/^(?:Read|read_file):|"file_path"|"Path"/.test(c) && !/^(?:Edit|Write|edit_file|write_file):/.test(c)) return "read file";
  if (/^(?:Edit|Write|edit_file|write_file):|apply_patch|\*\*\* (Begin|Update|Add) /.test(c)) return "edit file";
  if (/curl |fetch\(|urllib|requests\.|efetch|europepmc|ncbi\.nlm/.test(c)) return "network fetch";
  if (/xml\.etree|JSDOM|fullTextXML|BeautifulSoup/.test(c)) return "parse XML by hand";
  if (/\b(rg|grep|ugrep)\b/.test(c) && !/\b(cat|sed -n|head|tail)\b/.test(c)) return "search";
  if (/\b(cat|sed -n|head|tail|less)\b/.test(c)) return "read file";
  if (/\bgit\b/.test(c)) return "git";
  if (/\b(vitest|tsc|eslint|npm run|npx tsx)\b/.test(c)) return "local node";
  if (/python3?|uv run/.test(c)) return "python";
  if (/^(Agent|Task|delegate|mcp__)/.test(c)) return "agent/tool";
  return "other";
}

/** Files a command reads, for spotting the same file read again and again. */
export function filesRead(command: string): string[] {
  const c = command.replace(/\\n/g, " ");
  const out = new Set<string>();
  for (const m of c.matchAll(/"file_path":"([^"]+)"/g)) out.add(m[1]);
  for (const m of c.matchAll(/\b(?:cat|head(?: -n? ?\d+)?|tail(?: -n? ?\d+)?|sed -n '[^']*')\s+([^\s;|&'"]+\.(?:ts|tsx|json|md|py|xml))/g)) out.add(m[1]);
  return [...out];
}

/** One thing that occupied context: a tool call's output, or for Antigravity also the other sources of input. */
export type Item = { category: string; command: string; tokens: number; later: number; residency: number; failed: boolean; step?: number };

/** Categories that are not tool calls. "first prompt" and "model output" also mark a sink record as sized from prompt
 * growth (see `storedTextSinks` in ingestion-ledger.ts). The last two are input the breakdown does not explain.
 * These labels become keys of a ledger event, so none may be a field name the public ledger rejects ("messages"). */
export const FIRST_PROMPT = "first prompt", MODEL_OUTPUT = "model output", MESSAGES = "user and system messages",
  COMPACTED = "compacted context", UNATTRIBUTED = "unattributed growth";

/** Shares the tokens a turn gained, after the model's own output, between what arrived. A result stored whole has a
 * known size (4 characters per token); a cut one is at least as large as what is stored. So whole results take their
 * size and the cut ones share the rest equally. With nothing cut, or less growth than the sizes, split by size. */
export function split(rest: number, sizes: { tokens: number; truncated: boolean }[]): number[] {
  if (!sizes.length) return [];
  const known = sizes.reduce((n, x) => n + x.tokens, 0), cut = sizes.filter(x => x.truncated).length;
  if (!known) return sizes.map(() => rest / sizes.length);
  if (cut && rest >= known) return sizes.map(x => x.tokens + (x.truncated ? (rest - known) / cut : 0));
  return sizes.map(x => rest * x.tokens / known);
}

const shortArgs = (step: Step) => {
  const name = step.command.slice(0, step.command.indexOf(":"));
  const file = /"(?:TargetFile|AbsolutePath|Path|path|file_path)":"(?:\\")?([^"\\]+)/.exec(step.command)?.[1];
  return file ? `${name} ${file.split("/").pop()}` : name;
};

/**
 * Antigravity: replays the context request by request. Each item holds the tokens it added, and is charged them once
 * for every request that carried it, so the items add up to the input the provider counted.
 */
function byGrowth(parsed: Parsed) {
  const { steps } = parsed;
  const turns = parsed.turns!;
  const items: Item[] = [];
  const stepItems: Item[] = steps.map((s, step) => ({ category: categorize(s.command), command: s.command,
    tokens: Math.round(s.outputChars / 4), later: 0, residency: 0, failed: s.failed, step }));
  let held: { item: Item; tokens: number }[] = [];
  const hold = (item: Item, tokens: number) => { item.tokens = tokens; items.push(item); held.push({ item, tokens }); };
  const item = (category: string, command: string): Item => ({ category, command, tokens: 0, later: 0, residency: 0, failed: false });
  let first = 0, splitTurns = 0, compactions = 0;
  const estimated: Item[] = [];
  for (let k = 0; k < turns.length; k++) {
    const turn = turns[k], before = turns[k - 1]?.session === turn.session ? turns[k - 1] : undefined;
    if (!before) {
      held = [];
      first = turn.prompt;
      hold(item(FIRST_PROMPT, "system prompt, tool definitions and task"), turn.prompt);
    } else if (turn.arrivals.some(a => a.kind === "compaction")) {
      // The history was replaced by a summary. No row says what the new context is made of.
      compactions++;
      held = [];
      const kept = Math.min(first, turn.prompt);
      hold(item(FIRST_PROMPT, "after compaction"), kept);
      hold(item(COMPACTED, "summary and context kept by a compaction"), turn.prompt - kept);
    } else {
      const gained = turn.prompt - before.prompt;
      if (gained < 0) for (const h of held) h.tokens *= turn.prompt / before.prompt;
      else {
        const own = Math.min(before.output, gained);
        const what = before.calls.map(c => shortArgs(steps[c])).join(", ") || "reply";
        if (own) hold(item(MODEL_OUTPUT, `request ${k} output: ${what}`), own);
        const rest = gained - own;
        const sizes = turn.arrivals.map(a => a.kind === "tool"
          ? { tokens: steps[a.step].outputChars / 4, truncated: !!steps[a.step].truncated }
          : a.kind === "message" ? { tokens: a.chars / 4, truncated: a.truncated } : { tokens: 0, truncated: false });
        const shares = split(rest, sizes);
        const shared = shares.length > 1 && rest > 0;
        if (shared) splitTurns++;
        turn.arrivals.forEach((a, n) => {
          if (a.kind === "compaction") return;
          const x = a.kind === "tool" ? stepItems[a.step] : item(MESSAGES, "user or system message");
          hold(x, shares[n]);
          if (shared) estimated.push(x);
        });
        if (!shares.length && rest) hold(item(UNATTRIBUTED, `request ${k + 1}`), rest);
      }
    }
    for (const h of held) { h.item.residency += h.tokens; h.item.later++; }
  }
  // A result that arrived after the last request was never sent: it has no measured size and cost nothing.
  const sent = new Set(items);
  for (const s of stepItems) if (!sent.has(s)) items.push(s);
  for (const x of items) { x.tokens = Math.round(x.tokens); x.residency = Math.round(x.residency); }
  const input = turns.reduce((n, t) => n + t.prompt, 0);
  const sum = (keep: (x: Item) => boolean) => items.filter(keep).reduce((n, x) => n + x.residency, 0);
  const unexplained = sum(x => x.category === COMPACTED || x.category === UNATTRIBUTED);
  return { items, input: { tokens: input, explainedPct: input ? Math.round(1000 * (input - unexplained) / input) / 10 : 0,
    toolResidency: sum(x => x.step !== undefined), splitTurns,
    splitPct: input ? Math.round(1000 * estimated.reduce((n, x) => n + x.residency, 0) / input) / 10 : 0, compactions,
    truncatedResults: steps.filter(s => s.truncated).length } };
}

/** What each thing in context cost. Codex and Claude: tool outputs as stored, times the requests that follow. */
export function attribute(parsed: Parsed): { items: Item[]; input?: ReturnType<typeof byGrowth>["input"] } {
  if (parsed.turns) return byGrowth(parsed);
  const after = (at: number) => parsed.requests.filter(r => r > at).length;
  return { items: parsed.steps.map((s, step) => {
    const tokens = Math.round(s.outputChars / 4);
    return { category: categorize(s.command), command: s.command, tokens, later: after(s.at), residency: tokens * after(s.at),
      failed: s.failed, step };
  }) };
}

export function diagnose(parsed: Parsed, top = 12) {
  const { steps, requests } = parsed;
  const { items: rows, input } = attribute(parsed);
  const total = rows.reduce((n, r) => n + r.residency, 0);
  const byCategory = new Map<string, { calls: number; tokens: number; residency: number; failed: number }>();
  for (const r of rows) {
    const b = byCategory.get(r.category) ?? { calls: 0, tokens: 0, residency: 0, failed: 0 };
    b.calls++; b.tokens += r.tokens; b.residency += r.residency; b.failed += r.failed ? 1 : 0;
    byCategory.set(r.category, b);
  }
  const reads = new Map<string, number>();
  for (const s of steps) for (const f of filesRead(s.command)) reads.set(f, (reads.get(f) ?? 0) + 1);
  return {
    provider: parsed.provider, calls: steps.length, requests: requests.length, failed: steps.filter(s => s.failed).length,
    firstPromptTokens: parsed.firstPromptTokens, outputTokens: rows.reduce((n, r) => n + (r.step === undefined ? 0 : r.tokens), 0),
    residency: total, ...(input ? { input } : {}),
    categories: [...byCategory].map(([category, b]) => ({ category, ...b, share: total ? Math.round(1000 * b.residency / total) / 10 : 0 }))
      .sort((a, b) => b.residency - a.residency),
    sinks: [...rows].sort((a, b) => b.residency - a.residency).slice(0, top)
      .map(r => ({ category: r.category, tokens: r.tokens, later: r.later, residency: r.residency, failed: r.failed,
        command: r.command.replace(/\s+/g, " ").slice(0, 160) })),
    rereads: [...reads].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, top).map(([file, times]) => ({ file, times })),
  };
}

export type Diagnosis = ReturnType<typeof diagnose>;

export function formatDiagnosis(d: Diagnosis): string {
  const k = (n: number) => n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? Math.round(n / 1e3) + "K" : String(n);
  const g = d.input;
  const lines = [`${d.provider}: ${d.calls} tool calls (${d.failed} failed), ${d.requests} model requests, first prompt ${k(d.firstPromptTokens)} tokens, tool output ${k(d.outputTokens)} tokens, ` +
    (g ? `tool residency ${k(g.toolResidency)} tokens` : `residency ${k(d.residency)} tokens`)];
  if (g) lines.push(`explains ${g.explainedPct}% of ${k(g.tokens)} input tokens: first prompt, model output, tool results and messages, sized from prompt growth.`,
    `All growth is assigned to what arrived before it, so only compaction or growth with no arrival counts against that figure.`,
    `estimate: ${g.splitPct}% of input is in ${g.splitTurns} turns where several arrivals share the growth (${g.truncatedResults} results are cut in the transcript; cut ones share what the whole ones leave equally). ${g.compactions} compactions.`);
  lines.push("", "category              calls  failed  output  residency  share");
  for (const c of d.categories) lines.push(`${c.category.padEnd(22)}${String(c.calls).padStart(5)}${String(c.failed).padStart(8)}${k(c.tokens).padStart(8)}${k(c.residency).padStart(11)}${(c.share + "%").padStart(7)}`);
  lines.push("", g ? "largest sinks (tokens added x requests that carried them):" : "largest sinks (output tokens x later requests):");
  for (const s of d.sinks) lines.push(`  ${k(s.residency).padStart(6)}  ${k(s.tokens).padStart(5)} x ${String(s.later).padStart(3)}  ${s.category}${s.failed ? " FAILED" : ""}: ${s.command}`);
  if (d.rereads.length) {
    lines.push("", "files read more than once:");
    for (const r of d.rereads) lines.push(`  ${r.times}x ${r.file}`);
  }
  return lines.join("\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { top: { type: "string" }, json: { type: "boolean" } } });
  const all = positionals.flatMap(f => readFileSync(f, "utf8").split("\n"));
  const d = diagnose(parseTranscript(all), Number(values.top ?? 12));
  console.log(values.json ? JSON.stringify(d, null, 1) : formatDiagnosis(d));
}
