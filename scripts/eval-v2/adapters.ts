/**
 * Provider adapters for the Eval v2 runner: Claude, Gemini and Codex CLIs, and a deterministic mock.
 *
 * An adapter runs one call and reports what happened. It never retries, never judges and never edits the text: the
 * runner does the first, the scorer checks the rest. A tool the adapter does not recognise keeps its own name, so the
 * ledger's allowlist check refuses it.
 *
 * The CLI stream parsers have only been tested against hand-written fixtures, not a live CLI. Run one unscored smoke
 * call per provider and read its ledger before trusting a scored run.
 */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { BLOCKED_HOSTS, ONCO_TOOLS, type ArmId, type Budget, type RunLedger } from "./parity";

export type Attempt = RunLedger["attempts"][number];
export type ToolCall = Attempt["toolCalls"][number];

export interface Call {
  role: "writer" | "judge" | "auditor";
  prompt: string;
  model: string;
  effort: string;
  /** Empty for judges and auditors. */
  allowedTools: string[];
  /** The skill text, for skill arms only. */
  skill: string | null;
  budget: Budget;
  /** What this call is, for the record and for the mock. A CLI adapter never shows it to the model. */
  ref: { caseId: string; arm?: ArmId; voteId?: string; attempt: number };
}

export interface Reply {
  status: "ok" | "timeout" | "error";
  error: string | null;
  turns: number;
  tokens: Attempt["tokens"];
  toolCalls: ToolCall[];
  /** The provider's own words: the whole body, or the envelope holding `outputText`. */
  rawOutput: string;
  outputText: string | null;
  latencyMs: number;
  /** The full event stream when `rawOutput` is only its last message. Archived beside the run directory. */
  transcript?: string;
}

export interface Adapter {
  provider: string;
  run(call: Call): Promise<Reply>;
}

const NO_TOKENS = { input: 0, cacheRead: 0, cacheWrite: 0, output: 0 };

// ---------------------------------------------------------------------------------------------------------------
// Mock
// ---------------------------------------------------------------------------------------------------------------

/** Deterministic and offline: `answer` returns the model's text, or overrides for any part of the reply. */
export function mockAdapter(answer: (call: Call) => string | Partial<Reply>): Adapter & { calls: Call[] } {
  const calls: Call[] = [];
  return {
    provider: "mock",
    calls,
    async run(call) {
      calls.push(call);
      const made = answer(call);
      const over = typeof made === "string" ? { rawOutput: made, outputText: made } : made;
      const toolCalls: ToolCall[] =
        call.role === "writer"
          ? [{ name: "WebSearch", input: `search ${call.ref.caseId}`, startedAt: "2026-01-01T00:00:00.000Z", latencyMs: 1, status: "ok", resultUrls: ["https://example.org/result"] }]
          : [];
      return {
        status: "ok",
        error: null,
        turns: 2,
        tokens: { ...NO_TOKENS, input: 100, output: 700 },
        toolCalls,
        rawOutput: "",
        outputText: null,
        latencyMs: 10,
        ...over,
      };
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// CLI stream parsing
// ---------------------------------------------------------------------------------------------------------------

export interface Line {
  text: string;
  /** Epoch milliseconds at which the line arrived. */
  at: number;
}

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- foreign JSON

function events(lines: Line[]): { event: Json; line: Line }[] {
  return lines.flatMap((line) => {
    try {
      const event = JSON.parse(line.text) as Json;
      return event && typeof event === "object" ? [{ event, line }] : [];
    } catch {
      return [];
    }
  });
}

const urlsIn = (value: unknown): string[] => [...new Set((JSON.stringify(value ?? "") ?? "").match(/https?:\/\/[^\s"'\\<>)\]]+/g) ?? [])];
const asInput = (value: unknown) => (typeof value === "string" ? value : JSON.stringify(value ?? {}));

/** Pairs each tool call with its result. A call that never came back is an error, not a success. */
function toolLog() {
  const open = new Map<string, { call: ToolCall; at: number }>();
  const calls: ToolCall[] = [];
  return {
    calls,
    start(id: string, name: string, input: unknown, at: number) {
      const call: ToolCall = { name, input: asInput(input), startedAt: new Date(at).toISOString(), latencyMs: 0, status: "error", resultUrls: [] };
      calls.push(call);
      open.set(id, { call, at });
    },
    end(id: string, status: ToolCall["status"], result: unknown, at: number) {
      const found = open.get(id);
      if (!found) return;
      Object.assign(found.call, { status, latencyMs: Math.max(0, at - found.at), resultUrls: urlsIn(result) });
    },
  };
}

export type Parsed = Omit<Reply, "latencyMs">;

const failed = (error: string, rawOutput: string, toolCalls: ToolCall[], transcript: string): Parsed => ({
  status: "error", error, turns: 0, tokens: { ...NO_TOKENS }, toolCalls, rawOutput, outputText: null, transcript,
});

/** `claude -p --output-format stream-json --verbose` */
export function parseClaude(lines: Line[]): Parsed {
  const transcript = lines.map((l) => l.text).join("\n");
  const tools = toolLog();
  let result: { event: Json; line: Line } | undefined;
  for (const item of events(lines)) {
    const { event, line } = item;
    const content: Json[] = Array.isArray(event.message?.content) ? event.message.content : [];
    for (const block of content) {
      if (event.type === "assistant" && block.type === "tool_use") tools.start(block.id, block.name, block.input, line.at);
      if (event.type === "user" && block.type === "tool_result") {
        const denied = block.is_error && /permission|not allowed|denied/i.test(asInput(block.content));
        tools.end(block.tool_use_id, denied ? "denied" : block.is_error ? "error" : "ok", block.content, line.at);
      }
    }
    if (event.type === "result") result = item;
  }
  if (!result) return failed("no result event", transcript, tools.calls, transcript);
  const { event, line } = result;
  if (event.is_error || event.subtype !== "success" || typeof event.result !== "string") {
    return failed(`claude reported ${event.subtype ?? "an error"}`, line.text, tools.calls, transcript);
  }
  const u = event.usage ?? {};
  return {
    status: "ok",
    error: null,
    turns: event.num_turns ?? 0,
    tokens: { input: u.input_tokens ?? 0, cacheRead: u.cache_read_input_tokens ?? 0, cacheWrite: u.cache_creation_input_tokens ?? 0, output: u.output_tokens ?? 0 },
    toolCalls: tools.calls,
    rawOutput: line.text,
    outputText: event.result,
    transcript,
  };
}

const GEMINI_NAMES: Record<string, string> = {
  google_web_search: "WebSearch",
  web_fetch: "WebFetch",
  ...Object.fromEntries(ONCO_TOOLS.map((t) => [t.replace("mcp__onco__", "mcp_onco_"), t])),
};

/** `gemini --output-format stream-json` */
export function parseGemini(lines: Line[]): Parsed {
  const transcript = lines.map((l) => l.text).join("\n");
  const tools = toolLog();
  let text = "";
  let turns = 0;
  let speaking = false;
  let result: Json | undefined;
  for (const { event, line } of events(lines)) {
    if (event.type === "message" && event.role === "assistant") {
      if (!speaking) turns++;
      speaking = true;
      text += String(event.content ?? "");
      continue;
    }
    speaking = false;
    if (event.type === "tool_use") tools.start(event.tool_id, GEMINI_NAMES[event.tool_name] ?? event.tool_name, event.parameters, line.at);
    if (event.type === "tool_result") {
      const denied = /denied|not allowed|policy/i.test(asInput(event.error));
      tools.end(event.tool_id, event.status === "success" ? "ok" : denied ? "denied" : "error", event.output, line.at);
    }
    if (event.type === "result") result = event;
  }
  if (!result || result.status !== "success" || !text.trim()) return failed("no successful result", transcript, tools.calls, transcript);
  const s = result.stats ?? {};
  return {
    status: "ok",
    error: null,
    turns,
    tokens: { input: s.input_tokens ?? 0, cacheRead: s.cached ?? 0, cacheWrite: 0, output: s.output_tokens ?? 0 },
    toolCalls: tools.calls,
    rawOutput: text,
    outputText: text,
    transcript,
  };
}

/** `codex exec --json` */
export function parseCodex(lines: Line[]): Parsed {
  const transcript = lines.map((l) => l.text).join("\n");
  const tools = toolLog();
  let text = "";
  let turns = 0;
  let error: string | null = null;
  let usage: Json | undefined;
  for (const { event, line } of events(lines)) {
    const item: Json = event.item ?? {};
    const name =
      item.type === "web_search" ? "WebSearch"
      : item.type === "mcp_tool_call" ? `mcp__${item.server}__${item.tool}`
      : item.type === "command_execution" ? "Bash"
      : item.type === "file_change" ? "Edit"
      : null;
    if (name && event.type === "item.started") tools.start(item.id, name, item.query ?? item.arguments ?? item.command ?? item, line.at);
    if (name && event.type === "item.completed") {
      if (!tools.calls.some((c) => c.input === asInput(item.query ?? item.arguments ?? item.command ?? item))) {
        tools.start(item.id, name, item.query ?? item.arguments ?? item.command ?? item, line.at);
      }
      tools.end(item.id, item.status === "failed" || item.error ? "error" : "ok", item, line.at);
    }
    if (event.type === "item.completed" && item.type === "agent_message") {
      text = String(item.text ?? "");
      turns++;
    }
    if (event.type === "turn.completed") usage = event.usage;
    if (event.type === "turn.failed" || event.type === "error") error = asInput(event.error ?? event.message);
  }
  if (error || !usage || !text.trim()) return failed(error ?? "no completed turn", transcript, tools.calls, transcript);
  return {
    status: "ok",
    error: null,
    turns: turns + tools.calls.length,
    tokens: { input: usage.input_tokens ?? 0, cacheRead: usage.cached_input_tokens ?? 0, cacheWrite: 0, output: usage.output_tokens ?? 0 },
    toolCalls: tools.calls,
    rawOutput: text,
    outputText: text,
    transcript,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// CLI adapters
// ---------------------------------------------------------------------------------------------------------------

export type CliName = "claude" | "gemini" | "codex";

export interface CliOptions {
  /**
   * An egress proxy that refuses `BLOCKED_HOSTS`. Required: a prompt or a permission rule is not a network block.
   * Provider-side web search does not pass through it, which is why the ledger also checks every result URL.
   */
  proxyUrl: string;
  /** How to start the OnCo MCP server as `onco`. Tool arms refuse to run without it. */
  oncoMcp?: { command: string; args: string[]; env?: Record<string, string> };
  /**
   * A prepared home directory holding only the CLI's login. Required for Gemini and Codex, which otherwise load
   * user-level instructions and extensions from the real one. Claude is isolated by flags instead.
   */
  cleanHome?: string;
}

export interface Invocation {
  command: string;
  args: string[];
  env: Record<string, string>;
  stdin: string;
  /** Written into the empty working directory before the call. */
  files: Record<string, string>;
}

/** The exact command for one call. It runs in a fresh empty directory, so no project settings or memory load. */
export function invocation(cli: CliName, call: Call, options: CliOptions): Invocation {
  if (!options.proxyUrl) throw new Error("refusing a live call with no blocking proxy");
  const oncoTools = call.allowedTools.filter((t) => (ONCO_TOOLS as readonly string[]).includes(t));
  if (oncoTools.length && !options.oncoMcp) throw new Error("this arm needs the OnCo MCP server and none is configured");
  const mcp = oncoTools.length ? options.oncoMcp : undefined;
  if (cli !== "claude" && !options.cleanHome) throw new Error(`refusing to run ${cli} without a clean home directory`);
  const env: Record<string, string> = { HTTPS_PROXY: options.proxyUrl, HTTP_PROXY: options.proxyUrl, NO_PROXY: "" };
  const prompt = call.skill ? `${call.skill}\n\n${call.prompt}` : call.prompt;

  if (cli === "claude") {
    const builtin = call.allowedTools.filter((t) => !t.startsWith("mcp__"));
    return {
      command: "claude",
      args: [
        "-p", "--model", call.model, "--effort", call.effort,
        "--output-format", "stream-json", "--verbose",
        "--setting-sources", "", "--strict-mcp-config", "--mcp-config", "mcp.json",
        "--disable-slash-commands", "--no-session-persistence", "--permission-mode", "dontAsk",
        "--tools", builtin.join(","),
        ...(call.allowedTools.length ? ["--allowedTools", call.allowedTools.join(",")] : []),
        "--disallowedTools", BLOCKED_HOSTS.map((h) => `WebFetch(domain:${h})`).join(","),
      ],
      env: { ...env, CLAUDE_CODE_MAX_OUTPUT_TOKENS: String(call.budget.maxOutputTokens) },
      stdin: prompt,
      files: { "mcp.json": JSON.stringify({ mcpServers: mcp ? { onco: mcp } : {} }) },
    };
  }

  if (cli === "gemini") {
    const names = Object.entries(GEMINI_NAMES).filter(([, ours]) => call.allowedTools.includes(ours)).map(([theirs]) => theirs);
    const rule = (tool: string, decision: string, priority: number) => `[[rule]]\ntoolName = ${JSON.stringify(tool)}\ndecision = "${decision}"\npriority = ${priority}\n`;
    return {
      command: "gemini",
      args: [
        "--model", call.model, "--output-format", "stream-json", "--extensions", "none",
        "--admin-policy", "policy.toml", "--allowed-mcp-server-names", mcp ? "onco" : "none",
      ],
      env: { ...env, HOME: options.cleanHome! },
      stdin: prompt,
      files: {
        "policy.toml": [rule("*", "deny", 1), ...names.map((n) => rule(n, "allow", 2))].join("\n"),
        ".gemini/settings.json": JSON.stringify({ mcpServers: mcp ? { onco: mcp } : {}, context: { fileName: "NONE.md" } }),
      },
    };
  }

  const set = (key: string, value: unknown) => ["-c", `${key}=${JSON.stringify(value)}`];
  return {
    command: "codex",
    args: [
      "exec", "--json", "--model", call.model, "--sandbox", "read-only", "--skip-git-repo-check",
      "--ephemeral", "--ignore-user-config", "--ignore-rules",
      ...set("model_reasoning_effort", call.effort),
      ...set("web_search", call.allowedTools.includes("WebSearch") ? "live" : "disabled"),
      ...set("features.shell_tool", false),
      ...(mcp ? [...set("mcp_servers.onco.command", mcp.command), ...set("mcp_servers.onco.args", mcp.args)] : []),
      "-",
    ],
    env: { ...env, HOME: options.cleanHome!, CODEX_HOME: path.join(options.cleanHome!, ".codex") },
    stdin: prompt,
    files: {},
  };
}

const PARSERS: Record<CliName, (lines: Line[]) => Parsed> = { claude: parseClaude, gemini: parseGemini, codex: parseCodex };

export function cliAdapter(cli: CliName, options: CliOptions): Adapter {
  return {
    provider: `${cli}-cli`,
    async run(call) {
      const dir = mkdtempSync(path.join(tmpdir(), "eval-v2-call-"));
      try {
        const spec = invocation(cli, call, options);
        for (const [name, text] of Object.entries(spec.files)) {
          const file = path.join(dir, name);
          mkdirSync(path.dirname(file), { recursive: true });
          writeFileSync(file, text);
        }
        const started = Date.now();
        const { lines, code, timedOut, stderr } = await execute(spec, dir, call.budget.timeoutMs);
        const parsed = PARSERS[cli](lines);
        const latencyMs = Date.now() - started;
        if (timedOut) return { ...parsed, status: "timeout", error: `timed out after ${call.budget.timeoutMs} ms`, outputText: null, latencyMs };
        if (code !== 0) return { ...parsed, status: "error", error: `exit ${code}: ${stderr.slice(-500)}`, outputText: null, latencyMs };
        return { ...parsed, latencyMs };
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  };
}

function execute(spec: Invocation, cwd: string, timeoutMs: number) {
  return new Promise<{ lines: Line[]; code: number | null; timedOut: boolean; stderr: string }>((resolve) => {
    // Only what a CLI needs to start and to find its login: no API keys or config overrides from this shell.
    const inherited = Object.fromEntries(["PATH", "HOME", "USER", "LANG", "TERM"].flatMap((k) => (process.env[k] ? [[k, process.env[k]!]] : [])));
    const child = spawn(spec.command, spec.args, { cwd, env: { ...inherited, ...spec.env } as NodeJS.ProcessEnv });
    const lines: Line[] = [];
    let pending = "";
    let stderr = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, timeoutMs);
    child.stdout.setEncoding("utf8").on("data", (chunk: string) => {
      const parts = (pending + chunk).split("\n");
      pending = parts.pop()!;
      for (const text of parts) if (text.trim()) lines.push({ text, at: Date.now() });
    });
    child.stderr.setEncoding("utf8").on("data", (chunk: string) => (stderr += chunk));
    const done = (code: number | null) => {
      clearTimeout(timer);
      if (pending.trim()) lines.push({ text: pending, at: Date.now() });
      pending = "";
      resolve({ lines, code, timedOut, stderr });
    };
    child.on("error", (error) => {
      stderr += error.message;
      done(127);
    });
    child.on("close", done);
    child.stdin.on("error", () => {});
    child.stdin.end(spec.stdin);
  });
}
