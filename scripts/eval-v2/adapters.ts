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
import { chmodSync, copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import {
  ALL_ONCO_TOOLS,
  BLOCKED_HOSTS,
  type AnyArmId,
  type Budget,
  type McpServerCommand,
  type McpServerMode,
  type RunLedger,
} from "./parity";
import { verifyProxy } from "./proxy";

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
  /** Optional MCP server mode or explicit command override for server-split runs (evidence-only vs formal). */
  mcpMode?: McpServerMode;
  mcpServer?: McpServerCommand | null;
  /** What this call is, for the record and for the mock. A CLI adapter never shows it to the model. */
  ref: { caseId: string; arm?: AnyArmId; voteId?: string; attempt: number };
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
  /** The models the provider says it used, when it says. */
  servedModels?: string[];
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
    input(id: string, input: unknown) {
      const found = open.get(id);
      if (found) found.call.input = asInput(input);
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
      if (event.type === "assistant" && (block.type === "tool_use" || block.type === "server_tool_use")) tools.start(block.id, block.name, block.input, line.at);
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
    servedModels: Object.keys(event.modelUsage ?? {}),
  };
}

const GEMINI_NAMES: Record<string, string> = {
  google_web_search: "WebSearch",
  web_fetch: "WebFetch",
  ...Object.fromEntries(ALL_ONCO_TOOLS.map((t) => [t.replace("mcp__onco__", "mcp_onco_"), t])),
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

/** Items that are the model's own words or notices. Any other kind is an action, and goes in the ledger under a name. */
const CODEX_WORDS = ["agent_message", "reasoning", "todo_list", "error"];

/** `codex exec --json` */
export function parseCodex(lines: Line[]): Parsed {
  const transcript = lines.map((l) => l.text).join("\n");
  const tools = toolLog();
  let text = "";
  let turns = 0;
  let error: string | null = null;
  let usage: Json | undefined;
  const started = new Set<string>();
  for (const { event, line } of events(lines)) {
    const item: Json = event.item ?? {};
    const name =
      item.type === "web_search" ? "WebSearch"
      : item.type === "mcp_tool_call" ? `mcp__${item.server}__${item.tool}`
      : item.type === "command_execution" ? "Bash"
      : item.type === "file_change" ? "Edit"
      : item.type && !CODEX_WORDS.includes(item.type) ? `codex:${item.type}`
      : null;
    // Paired by item id: two searches with the same words are two calls.
    if (name && (event.type === "item.started" || event.type === "item.completed") && !started.has(item.id)) {
      started.add(item.id);
      tools.start(item.id, name, item.query || item.arguments || item.command || item, line.at);
    }
    if (name && event.type === "item.completed") {
      // A search is announced before its words are known.
      if (item.query) tools.input(item.id, item.query);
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
  oncoMcp?: McpServerCommand;
  /** Per-arm stdio MCP server overrides for server-split runs (`evidence_only`/`evidence_plus_review` vs `evidence_plus_formal`). */
  oncoMcpByArm?: Partial<Record<AnyArmId, McpServerCommand | null>>;
  /** Per-mode stdio MCP server overrides (`evidence-only` vs `formal`). */
  oncoMcpByMode?: Partial<Record<Exclude<McpServerMode, "none">, McpServerCommand>>;
  /**
   * A directory holding the login of the Gemini or Codex CLI, laid out like a home directory. Required for both, which
   * otherwise load user-level instructions, memories and extensions. Only the login files are taken from it: each call
   * gets its own new home (`callHome`), so nothing else in it, and nothing an earlier call wrote, reaches the model.
   * Claude is isolated by flags instead.
   */
  cleanHome?: string;
}

/** The first file is the login itself and must exist. */
export const LOGIN_FILES = {
  gemini: [".gemini/oauth_creds.json", ".gemini/google_accounts.json"],
  codex: [".codex/auth.json"],
} as const;

/** A new private home holding only login files. `close` saves a login the CLI refreshed, then deletes the home. */
export function callHome(cli: "gemini" | "codex", cleanHome: string | undefined) {
  if (!cleanHome) throw new Error(`refusing to run ${cli} without a clean home directory`);
  if (!existsSync(cleanHome)) throw new Error(`clean home ${cleanHome} does not exist`);
  if (realpathSync(cleanHome) === realpathSync(homedir())) throw new Error("the clean home is your real home directory; make a separate one and log in there");
  const [login] = LOGIN_FILES[cli];
  if (!existsSync(path.join(cleanHome, login))) throw new Error(`no ${cli} login in the clean home: ${login} is missing`);
  const files = LOGIN_FILES[cli].filter((f) => existsSync(path.join(cleanHome, f)));
  for (const f of files) if (!lstatSync(path.join(cleanHome, f)).isFile()) throw new Error(`${f} in the clean home must be a plain file`);

  const dir = mkdtempSync(path.join(tmpdir(), "eval-v2-home-"));
  const copied = new Map<string, string>();
  for (const f of files) {
    mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    copyFileSync(path.join(cleanHome, f), path.join(dir, f));
    chmodSync(path.join(dir, f), 0o600);
    copied.set(f, readFileSync(path.join(dir, f), "utf8"));
  }
  return {
    dir,
    close() {
      try {
        for (const [f, before] of copied) {
          const [from, to] = [path.join(dir, f), path.join(cleanHome, f)];
          if (!existsSync(from) || !existsSync(to)) continue;
          const after = readFileSync(from, "utf8");
          // Not when another call has already saved a newer one.
          if (after === before || readFileSync(to, "utf8") !== before) continue;
          const temporary = `${to}.${path.basename(dir)}`;
          writeFileSync(temporary, after, { mode: 0o600 });
          renameSync(temporary, to);
        }
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  };
}

/** Levels each CLI takes. Claude and Gemini fall back to a default on an unknown one, which would be silent drift. */
export const EFFORTS: Record<CliName, readonly string[]> = {
  claude: ["low", "medium", "high", "xhigh", "max"],
  gemini: ["minimal", "low", "medium", "high"],
  codex: ["minimal", "low", "medium", "high", "xhigh", "max"],
};

/** Codex surfaces a writer or judge must not have. A name Codex does not know makes it exit, so a rename is noticed. */
const CODEX_OFF = [
  "shell_tool", "unified_exec", "apps", "plugins", "remote_plugin", "multi_agent", "hooks", "memories", "goals", "view_image",
  "image_generation", "browser_use", "browser_use_external", "computer_use", "in_app_browser", "tool_suggest", "skill_mcp_dependency_install",
];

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
  const oncoTools = call.allowedTools.filter((t) => (ALL_ONCO_TOOLS as readonly string[]).includes(t));
  const resolvedMcp =
    call.mcpServer !== undefined ? (call.mcpServer ?? undefined)
    : call.ref.arm && options.oncoMcpByArm && call.ref.arm in options.oncoMcpByArm ? (options.oncoMcpByArm[call.ref.arm] ?? undefined)
    : call.mcpMode && call.mcpMode !== "none" && options.oncoMcpByMode?.[call.mcpMode] ? options.oncoMcpByMode[call.mcpMode]
    : options.oncoMcp;
  if (oncoTools.length && !resolvedMcp) throw new Error("this arm needs the OnCo MCP server and none is configured");
  const mcp = oncoTools.length ? resolvedMcp : undefined;
  if (cli !== "claude" && !options.cleanHome) throw new Error(`refusing to run ${cli} without a clean home directory`);
  if (!EFFORTS[cli].includes(call.effort)) throw new Error(`${cli} has no effort level ${call.effort}`);
  const proxied = ["HTTPS_PROXY", "HTTP_PROXY", "ALL_PROXY"].flatMap((k) => [k, k.toLowerCase()]);
  const env: Record<string, string> = { ...Object.fromEntries(proxied.map((k) => [k, options.proxyUrl])), NO_PROXY: "", no_proxy: "", NODE_USE_ENV_PROXY: "1" };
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
      env: {
        ...env, CLAUDE_CODE_MAX_OUTPUT_TOKENS: String(call.budget.maxOutputTokens),
        CLAUDE_CODE_DISABLE_AUTO_MEMORY: "1", CLAUDE_CODE_DISABLE_CLAUDE_MDS: "1", ENABLE_CLAUDEAI_MCP_SERVERS: "false",
      },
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
        "--model", call.model, "--output-format", "stream-json", "--extensions", "none", "--skip-trust",
        "--admin-policy", "policy.toml", "--allowed-mcp-server-names", mcp ? "onco" : "none",
      ],
      env: { ...env, HOME: options.cleanHome!, GEMINI_CLI_HOME: options.cleanHome! },
      stdin: prompt,
      files: {
        "policy.toml": [rule("*", "deny", 1), ...names.map((n) => rule(n, "allow", 2))].join("\n"),
        ".gemini/settings.json": JSON.stringify({
          mcpServers: mcp ? { onco: mcp } : {}, context: { fileName: "NONE.md" },
          security: { auth: { selectedType: "oauth-personal" } }, skills: { enabled: false }, advanced: { ignoreLocalEnv: true },
          modelConfigs: { customOverrides: [{ match: { model: call.model }, modelConfig: { generateContentConfig: { thinkingConfig: { thinkingLevel: call.effort.toUpperCase() } } } }] },
        }),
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
      ...CODEX_OFF.flatMap((feature) => ["--disable", feature]),
      ...(mcp
        ? [
            ...set("mcp_servers.onco.command", mcp.command), ...set("mcp_servers.onco.args", mcp.args),
            ...Object.entries(mcp.env ?? {}).flatMap(([k, v]) => set(`mcp_servers.onco.env.${k}`, v)),
          ]
        : []),
      "-",
    ],
    env: { ...env, HOME: options.cleanHome!, CODEX_HOME: path.join(options.cleanHome!, ".codex") },
    stdin: prompt,
    files: {},
  };
}

const PARSERS: Record<CliName, (lines: Line[]) => Parsed> = { claude: parseClaude, gemini: parseGemini, codex: parseCodex };

export const providerOf = (cli: CliName | undefined) => (cli ? `${cli}-cli` : "mock");

export function cliAdapter(cli: CliName, options: CliOptions): Adapter {
  let proxyChecked: Promise<void> | undefined;
  // A missing login stops the step here, before anything has been written or paid for.
  if (cli !== "claude") callHome(cli, options.cleanHome).close();
  return {
    provider: providerOf(cli),
    async run(call) {
      await (proxyChecked ??= verifyProxy(options.proxyUrl));
      const home = cli === "claude" ? null : callHome(cli, options.cleanHome);
      const dir = mkdtempSync(path.join(tmpdir(), "eval-v2-call-"));
      try {
        const spec = invocation(cli, call, home ? { ...options, cleanHome: home.dir } : options);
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
        // Claude can fall back to another model under load; helpers also show up here, so the named one must be present.
        if (cli === "claude" && parsed.status === "ok" && !parsed.servedModels?.some((m) => m.startsWith(call.model))) {
          return { ...parsed, status: "error", error: `asked for ${call.model}, served by ${parsed.servedModels?.join(", ") || "an unnamed model"}`, outputText: null, latencyMs };
        }
        return { ...parsed, latencyMs };
      } finally {
        home?.close();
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
