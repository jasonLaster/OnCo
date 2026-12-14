/**
 * Where an agent's tokens went. Everything a tool prints stays in the context and is re-sent with every later model
 * request, so the cost of one output is roughly its size times the requests that follow it ("residency"). This reads
 * a Codex rollout or a Claude Code transcript, attributes residency to each tool call, groups calls by what they did,
 * and names the largest sinks, the repeated reads and the failures, so the next brief or skill can remove them.
 *
 *   npx tsx scripts/reasoning/agent-diagnose.ts <transcript.jsonl> [--top 12] [--json]
 *
 * Usually called through `ingestion-ledger.ts diagnose`, which finds the transcripts for a branch or worktree.
 * Estimates use 4 characters per token. Compaction, when an agent has it, makes residency an upper bound.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

export type Step = { at: number; command: string; outputChars: number; failed: boolean };
export type Parsed = { steps: Step[]; requests: number[]; firstPromptTokens: number; provider: "codex" | "claude" | "antigravity" };

const textOf = (out: unknown): string => typeof out === "string" ? out
  : Array.isArray(out) ? out.map(x => typeof x === "string" ? x : (x as { text?: string })?.text ?? "").join("") : "";

/** Steps (tool calls with their output size) and model-request positions, in transcript order. */
export function parseTranscript(lines: string[]): Parsed {
  const steps: Step[] = [];
  const requests: number[] = [];
  const pending = new Map<string, number>();
  const agQueue: number[] = [];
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
    if (o.type === "PLANNER_RESPONSE") {
      provider = "antigravity";
      requests.push(i);
      firstPromptTokens ||= (o.input_tokens ?? 0) + (o.cache_read_tokens ?? 0);
      for (const c of Array.isArray(o.tool_calls) ? o.tool_calls : []) {
        agQueue.push(steps.length);
        steps.push({ at: i, command: `${c.name}: ${JSON.stringify(c.args ?? {})}`, outputChars: 0, failed: false });
      }
    }
    if (o.type === "GENERIC" && provider === "antigravity" && agQueue.length) {
      const k = agQueue.shift()!;
      steps[k].outputChars += textOf(o.content).length;
      if (o.status === "ERROR") steps[k].failed = true;
    }
  }
  return { steps, requests, firstPromptTokens, provider };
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

export function diagnose(parsed: Parsed, top = 12) {
  const { steps, requests } = parsed;
  const after = (at: number) => requests.filter(r => r > at).length;
  const rows = steps.map(s => {
    const tokens = Math.round(s.outputChars / 4);
    return { ...s, tokens, later: after(s.at), residency: tokens * after(s.at), category: categorize(s.command) };
  });
  const total = rows.reduce((n, r) => n + r.residency, 0);
  const byCategory = new Map<string, { calls: number; tokens: number; residency: number; failed: number }>();
  for (const r of rows) {
    const b = byCategory.get(r.category) ?? { calls: 0, tokens: 0, residency: 0, failed: 0 };
    b.calls++; b.tokens += r.tokens; b.residency += r.residency; b.failed += r.failed ? 1 : 0;
    byCategory.set(r.category, b);
  }
  const reads = new Map<string, number>();
  for (const r of rows) for (const f of filesRead(r.command)) reads.set(f, (reads.get(f) ?? 0) + 1);
  return {
    provider: parsed.provider, calls: rows.length, requests: requests.length, failed: rows.filter(r => r.failed).length,
    firstPromptTokens: parsed.firstPromptTokens, outputTokens: rows.reduce((n, r) => n + r.tokens, 0), residency: total,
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
  const lines = [`${d.provider}: ${d.calls} tool calls (${d.failed} failed), ${d.requests} model requests, first prompt ${k(d.firstPromptTokens)} tokens, tool output ${k(d.outputTokens)} tokens, residency ${k(d.residency)} tokens`,
    "", "category              calls  failed  output  residency  share"];
  for (const c of d.categories) lines.push(`${c.category.padEnd(22)}${String(c.calls).padStart(5)}${String(c.failed).padStart(8)}${k(c.tokens).padStart(8)}${k(c.residency).padStart(11)}${(c.share + "%").padStart(7)}`);
  lines.push("", "largest sinks (output tokens x later requests):");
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
