/**
 * Eval v2 arm contract and parity checks (tournament audit 2026-12-25, Finding 3).
 *
 * The tournament could not show that both arms searched equally, that global tools were absent, that public OnCo
 * pages were unreachable, or what was retried. A runner must execute exactly an `ArmConfig`, write one `RunLedger`
 * per case × arm × replicate, and pass `preflight` before the first call and `checkRuns` before any judging.
 *
 * Pure and offline. This file declares and checks; it does not launch anything.
 */
import { createHash } from "node:crypto";
import { z } from "zod";
import { EVIDENCE_TOOLS as SERVED_EVIDENCE_TOOLS, FORMAL_TOOLS as SERVED_FORMAL_TOOLS } from "../formal-mcp/graph-schema";

export const ARM_IDS = ["web", "web+skill", "web+tools", "full"] as const;
export type ArmId = (typeof ARM_IDS)[number];
const ARM_PARTS: Record<ArmId, { skill: boolean; oncoTools: boolean }> = {
  web: { skill: false, oncoTools: false },
  "web+skill": { skill: true, oncoTools: false },
  "web+tools": { skill: false, oncoTools: true },
  full: { skill: true, oncoTools: true },
};

export const FORMAL_ABLATION_ARM_IDS = [
  "evidence_only",
  "evidence_plus_formal",
  "evidence_plus_review",
  "web_only",
] as const;
export type FormalAblationArmId = (typeof FORMAL_ABLATION_ARM_IDS)[number];
export const ALL_ARM_IDS = [...ARM_IDS, ...FORMAL_ABLATION_ARM_IDS] as const;
export type AnyArmId = (typeof ALL_ARM_IDS)[number];

export type McpServerMode = "none" | "evidence-only" | "formal";

export type McpServerCommand = {
  command: string;
  args: string[];
  env?: Record<string, string>;
};

/** The stdio command for one side of the server split. The path is absolute because each call runs in its own empty directory. */
export function formalMcpServer(repoRoot: string, mode: Exclude<McpServerMode, "none">, logPath?: string): McpServerCommand {
  return { command: "bun", args: [`${repoRoot}/scripts/formal-mcp/server.ts`, "--mode", mode, ...(logPath ? ["--log", logPath] : [])] };
}

export const WEB_TOOLS = ["WebSearch", "WebFetch"] as const;
export const ONCO_TOOLS = [
  "mcp__onco__get_clinical_dossier",
  "mcp__onco__check_trial_fit_and_safety",
  "mcp__onco__verify_argument",
] as const;
// Read from the server's own descriptors, so the allowlist cannot drift from what `scripts/formal-mcp/server.ts` serves.
export const EVIDENCE_TOOLS = SERVED_EVIDENCE_TOOLS.map((t) => `mcp__onco__${t.name}` as const);
export const FORMAL_TOOLS = SERVED_FORMAL_TOOLS.map((t) => `mcp__onco__${t.name}` as const);
export const VERIFIER_TOOL = "mcp__onco__verify_argument_graph" satisfies (typeof FORMAL_TOOLS)[number];
export const ALL_ONCO_TOOLS = [...new Set([...ONCO_TOOLS, ...EVIDENCE_TOOLS, ...FORMAL_TOOLS])] as const;

const FORMAL_ARM_SPEC: Record<FormalAblationArmId, { mcpMode: McpServerMode; tools: readonly string[]; hasProtocol: boolean }> = {
  evidence_only: { mcpMode: "evidence-only", tools: [...WEB_TOOLS, ...EVIDENCE_TOOLS], hasProtocol: false },
  evidence_plus_formal: { mcpMode: "formal", tools: [...WEB_TOOLS, ...EVIDENCE_TOOLS, ...FORMAL_TOOLS], hasProtocol: true },
  evidence_plus_review: { mcpMode: "evidence-only", tools: [...WEB_TOOLS, ...EVIDENCE_TOOLS], hasProtocol: true },
  web_only: { mcpMode: "none", tools: [...WEB_TOOLS], hasProtocol: false },
};

/** Graph fields that must never appear in replies served to `evidence_only` or `evidence_plus_review`. */
export const FORBIDDEN_GRAPH_FIELDS = [
  "openObjections",
  "defeater",
  "premises",
  "assumptions",
  "verify_argument",
] as const;

/** Every public surface that serves OnCo content: the Explorer, the upstream site and the Convex deployment behind both. */
export const BLOCKED_HOSTS = ["onco.jlast.io", "onco.cc", "expert-gazelle-103.convex.site", "expert-gazelle-103.convex.cloud"] as const;

export type Budget = {
  maxTurns: number;
  maxToolCalls: number;
  maxOutputTokens: number;
  timeoutMs: number;
  maxRetries: number;
};
export const MATCHED_BUDGET: Budget = { maxTurns: 40, maxToolCalls: 40, maxOutputTokens: 32_000, timeoutMs: 900_000, maxRetries: 1 };
/** Raised shared budget for the formal-reasoning ablation (PREREGISTRATION Section 1.4). */
export const FORMAL_ABLATION_BUDGET: Budget = { maxTurns: 60, maxToolCalls: 60, maxOutputTokens: 32_000, timeoutMs: 1_200_000, maxRetries: 1 };
/** Looser limits for the separate latency run. Its answers are never pooled with matched ones. */
export const UNCONSTRAINED_BUDGET: Budget = { maxTurns: 200, maxToolCalls: 400, maxOutputTokens: 128_000, timeoutMs: 3_600_000, maxRetries: 1 };

export const FORMAL_ABLATION_FORMAT = {
  minWords: 450,
  maxWords: 550,
  maxCaseSpread: 50,
} as const;

export type Isolation = {
  /** Fresh empty working directory and profile per attempt: no user settings, plugins, memory or skills. */
  emptyProfile: true;
  strictMcpConfig: true;
  permissionBypass: false;
  slashCommands: false;
  /** Enforced at the network layer, not by asking the model. */
  blockedHosts: string[];
};

export type ArmConfig = {
  arm: ArmId;
  mode: "matched" | "unconstrained";
  model: string;
  effort: string;
  basePrompt: string;
  skillSha256: string | null;
  allowedTools: string[];
  budget: Budget;
  isolation: Isolation;
};

export function ablationConfigs(opts: {
  model: string;
  effort: string;
  basePrompt: string;
  skillSha256: string;
  mode?: ArmConfig["mode"];
}): ArmConfig[] {
  const mode = opts.mode ?? "matched";
  return ARM_IDS.map((arm) => ({
    arm,
    mode,
    model: opts.model,
    effort: opts.effort,
    basePrompt: opts.basePrompt,
    skillSha256: ARM_PARTS[arm].skill ? opts.skillSha256 : null,
    allowedTools: [...WEB_TOOLS, ...(ARM_PARTS[arm].oncoTools ? ONCO_TOOLS : [])],
    budget: { ...(mode === "matched" ? MATCHED_BUDGET : UNCONSTRAINED_BUDGET) },
    isolation: { emptyProfile: true, strictMcpConfig: true, permissionBypass: false, slashCommands: false, blockedHosts: [...BLOCKED_HOSTS] },
  }));
}

export const configSha = (c: ArmConfig) => createHash("sha256").update(JSON.stringify(c)).digest("hex");

/** The public repository under either owner, on GitHub itself, its raw and API hosts, or any mirror that keeps the path. */
const PUBLIC_REPO = /(?<![a-z0-9-])(?:judegomila|jasonlaster)\/onco(?![a-z0-9])/;

/** Matches a blocked host, any subdomain, or the public repository, anywhere in a string: URLs, bare hosts and `site:` queries. */
export function mentionsBlockedHost(text: string): string | null {
  const lower = text.toLowerCase().replaceAll("%2e", ".").replaceAll("%2f", "/");
  const repo = PUBLIC_REPO.exec(lower);
  if (repo) return repo[0];
  return BLOCKED_HOSTS.find((h) => new RegExp(`(?<![a-z0-9-])${h.replaceAll(".", "\\.")}(?![a-z0-9-]|\\.[a-z0-9])`).test(lower)) ?? null;
}

export function preflight(configs: ArmConfig[]): string[] {
  const problems: string[] = [];
  if (configs.map((c) => c.arm).sort().join() !== [...ARM_IDS].sort().join()) {
    problems.push(`need exactly the arms ${ARM_IDS.join(", ")}, got ${configs.map((c) => c.arm).join(", ")}`);
  }
  const shared = (c: ArmConfig) => JSON.stringify([c.mode, c.model, c.effort, c.basePrompt, c.budget, c.isolation]);
  if (new Set(configs.map(shared)).size > 1) problems.push("arms differ in mode, model, effort, base prompt, budget or isolation");
  if (new Set(configs.flatMap((c) => c.skillSha256 ?? [])).size > 1) problems.push("skill arms use different skills");
  for (const c of configs) {
    const parts = ARM_PARTS[c.arm];
    if (!parts) continue;
    const expected: string[] = [...WEB_TOOLS, ...(parts.oncoTools ? ONCO_TOOLS : [])];
    const extra = c.allowedTools.filter((t) => !expected.includes(t));
    const missing = expected.filter((t) => !c.allowedTools.includes(t));
    if (extra.length) problems.push(`${c.arm}: tools outside the allowlist: ${extra.join(", ")}`);
    if (missing.length) problems.push(`${c.arm}: missing tools: ${missing.join(", ")}`);
    if (parts.skill !== Boolean(c.skillSha256)) problems.push(`${c.arm}: skill ${parts.skill ? "missing" : "must not be present"}`);
    const i = c.isolation;
    if (!i?.emptyProfile || !i.strictMcpConfig || i.permissionBypass !== false || i.slashCommands !== false) {
      problems.push(`${c.arm}: isolation is incomplete or permissions are bypassed`);
    }
    const unblocked = BLOCKED_HOSTS.filter((h) => !i?.blockedHosts?.includes(h));
    if (unblocked.length) problems.push(`${c.arm}: public OnCo hosts not blocked: ${unblocked.join(", ")}`);
    if (mentionsBlockedHost(c.basePrompt)) problems.push(`${c.arm}: base prompt names a public OnCo URL`);
  }
  return problems;
}

const ToolCall = z.strictObject({
  name: z.string().min(1),
  /** Arguments as sent: query, URL or tool input. */
  input: z.string(),
  startedAt: z.iso.datetime(),
  latencyMs: z.number().nonnegative(),
  status: z.enum(["ok", "error", "timeout", "denied"]),
  /** Every URL the call returned or fetched, including redirects. */
  resultUrls: z.array(z.string()),
});

const Attempt = z.strictObject({
  attempt: z.int().positive(),
  startedAt: z.iso.datetime(),
  latencyMs: z.number().nonnegative(),
  status: z.enum(["ok", "timeout", "error", "rejected"]),
  error: z.string().nullable(),
  turns: z.int().nonnegative(),
  tokens: z.strictObject({
    input: z.int().nonnegative(),
    cacheRead: z.int().nonnegative(),
    cacheWrite: z.int().nonnegative(),
    output: z.int().nonnegative(),
  }),
  toolCalls: z.array(ToolCall),
  /** Provider response, kept verbatim even when the attempt failed. */
  rawOutput: z.string(),
  /** The writer's text: `rawOutput` itself, or its `response`, `result` or `text` field. Null unless the attempt is ok. */
  outputText: z.string().nullable(),
});

export const RunLedger = z.strictObject({
  caseId: z.string().min(1),
  arm: z.enum(ARM_IDS),
  replicate: z.int().positive(),
  configSha: z.string().regex(/^[0-9a-f]{64}$/),
  model: z.string().min(1),
  attempts: z.array(Attempt).min(1),
});
export type RunLedger = z.infer<typeof RunLedger>;

export function checkLedger(input: unknown, configs: ArmConfig[]): string[] {
  const parsed = RunLedger.safeParse(input);
  if (!parsed.success) return parsed.error.issues.map((i) => `invalid ledger at ${i.path.join(".")}: ${i.message}`);
  const run = parsed.data;
  const at = `${run.caseId}/${run.arm}/${run.replicate}`;
  const config = configs.find((c) => c.arm === run.arm);
  if (!config) return [`${at}: no config for arm`];
  const problems: string[] = [];
  const add = (m: string) => problems.push(`${at}: ${m}`);
  if (run.configSha !== configSha(config)) add("ledger was produced under a different config");
  if (run.model !== config.model) add(`model ${run.model} is not ${config.model}`);
  const b = config.budget;
  if (run.attempts.length > b.maxRetries + 1) add(`${run.attempts.length} attempts exceed ${b.maxRetries} retries`);
  run.attempts.forEach((a, i) => {
    const last = i === run.attempts.length - 1;
    if (a.attempt !== i + 1) add(`retry ledger has a gap: attempt ${a.attempt} at position ${i + 1}`);
    if (last !== (a.status === "ok")) add(last ? "final attempt did not succeed" : `attempt ${a.attempt} succeeded and was then retried`);
    if (a.status !== "ok" && !a.error) add(`attempt ${a.attempt} failed with no recorded error`);
    if (a.turns > b.maxTurns) add(`attempt ${a.attempt} exceeded the turn budget`);
    if (a.toolCalls.length > b.maxToolCalls) add(`attempt ${a.attempt} exceeded the tool-call budget`);
    if (a.tokens.output > b.maxOutputTokens) add(`attempt ${a.attempt} exceeded the output-token budget`);
    if (a.status === "ok" && a.latencyMs > b.timeoutMs) add(`attempt ${a.attempt} exceeded the timeout`);
    for (const call of a.toolCalls) {
      if (call.status !== "denied" && !config.allowedTools.includes(call.name)) add(`used a tool outside the allowlist: ${call.name}`);
      // A denied call reached nothing, and an OnCo tool may cite its own pages. Any other call that names the public
      // site is contamination.
      const exempt = call.status === "denied" || (ONCO_TOOLS as readonly string[]).includes(call.name);
      const host = exempt ? null : [call.input, ...call.resultUrls].map(mentionsBlockedHost).find(Boolean);
      if (host) add(`public OnCo host reached through ${call.name}: ${host}`);
    }
  });
  const final = run.attempts.at(-1)!;
  if (final.status === "ok") {
    if (!final.toolCalls.some((c) => c.name === "WebSearch" && c.status === "ok")) add("no successful web search in the trace");
    if (final.turns < 1 || final.tokens.output < 1 || !final.rawOutput.trim()) add("turns, tokens or raw output missing");
    // Turns reported as 1 beside many tool calls (seen in the Neon run) mean the harness did not measure them.
    if (final.turns === 1 && final.toolCalls.length > 10) add("turn count is implausible for the tool trace");
  }
  return problems;
}

/** Exact set equality over case × arm × replicate, then every ledger. */
export function checkRuns(ledgers: unknown[], configs: ArmConfig[], caseIds: string[], replicates = 1): string[] {
  const problems = preflight(configs);
  const seen = new Map<string, number>();
  for (const raw of ledgers) {
    problems.push(...checkLedger(raw, configs));
    const l = (raw ?? {}) as Partial<RunLedger>;
    const key = `${l.caseId}/${l.arm}/${l.replicate}`;
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  const expected = new Set(
    caseIds.flatMap((c) => ARM_IDS.flatMap((a) => Array.from({ length: replicates }, (_, r) => `${c}/${a}/${r + 1}`))),
  );
  for (const key of expected) if (!seen.has(key)) problems.push(`${key}: no ledger`);
  for (const [key, n] of seen) {
    if (!expected.has(key)) problems.push(`${key}: unexpected ledger`);
    else if (n > 1) problems.push(`${key}: ${n} ledgers`);
  }
  return problems;
}

/** Latency and spend per arm, counting failed attempts: a retry is part of what the reader waited for. */
export function latencyByArm(ledgers: RunLedger[]) {
  const quantile = (sorted: number[], q: number) => sorted[Math.max(0, Math.ceil(q * sorted.length) - 1)];
  return Object.fromEntries(
    ARM_IDS.flatMap((arm) => {
      const runs = ledgers.filter((l) => l.arm === arm);
      if (!runs.length) return [];
      const ms = runs.map((l) => l.attempts.reduce((s, a) => s + a.latencyMs, 0)).sort((a, b) => a - b);
      const attempts = runs.flatMap((l) => l.attempts);
      return [[arm, {
        runs: runs.length,
        retries: attempts.length - runs.length,
        timeouts: attempts.filter((a) => a.status === "timeout").length,
        medianMs: quantile(ms, 0.5),
        p95Ms: quantile(ms, 0.95),
        outputTokens: attempts.reduce((s, a) => s + a.tokens.output, 0),
        webSearches: attempts.flatMap((a) => a.toolCalls).filter((c) => c.name === "WebSearch" && c.status === "ok").length,
        /** Runs whose final attempt used an OnCo tool: shows whether a tool arm's treatment was actually delivered. */
        runsUsingOncoTools: runs.filter((l) => l.attempts.at(-1)!.toolCalls.some((c) => c.status === "ok" && (ONCO_TOOLS as readonly string[]).includes(c.name))).length,
      }]];
    }),
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Formal-reasoning ablation (PREREGISTRATION.md Sections 1, 1.1, 1.4, 7)
// ---------------------------------------------------------------------------------------------------------------

export type FormalArmConfig = {
  arm: FormalAblationArmId;
  mode: "matched";
  model: string;
  effort: string;
  basePrompt: string;
  /** Protocol/review instruction hash for arms with an added layer (`evidence_plus_formal`, `evidence_plus_review`). */
  protocolSha256: string | null;
  allowedTools: string[];
  mcpMode: McpServerMode;
  mcpServer: McpServerCommand | null;
  budget: Budget;
  isolation: Isolation;
  formatConstraints: { minWords: number; maxWords: number; maxCaseSpread: number };
};

export const formalConfigSha = (c: FormalArmConfig) => createHash("sha256").update(JSON.stringify(c)).digest("hex");

export function formalAblationConfigs(opts: {
  model: string;
  effort: string;
  basePrompt: string;
  formalProtocolSha256: string;
  reviewProtocolSha256: string;
  evidenceServer?: McpServerCommand | null;
  formalServer?: McpServerCommand | null;
}): FormalArmConfig[] {
  return FORMAL_ABLATION_ARM_IDS.map((arm) => {
    const spec = FORMAL_ARM_SPEC[arm];
    const mcpServer =
      spec.mcpMode === "evidence-only" ? (opts.evidenceServer ?? null)
      : spec.mcpMode === "formal" ? (opts.formalServer ?? null)
      : null;
    const protocolSha256 =
      arm === "evidence_plus_formal" ? opts.formalProtocolSha256
      : arm === "evidence_plus_review" ? opts.reviewProtocolSha256
      : null;
    return {
      arm,
      mode: "matched",
      model: opts.model,
      effort: opts.effort,
      basePrompt: opts.basePrompt,
      protocolSha256,
      allowedTools: [...spec.tools],
      mcpMode: spec.mcpMode,
      mcpServer,
      budget: { ...FORMAL_ABLATION_BUDGET },
      isolation: { emptyProfile: true, strictMcpConfig: true, permissionBypass: false, slashCommands: false, blockedHosts: [...BLOCKED_HOSTS] },
      formatConstraints: { ...FORMAL_ABLATION_FORMAT },
    };
  });
}

/** Check whether a non-OnCo tool call (e.g. WebSearch/WebFetch) reached a blocked host in its input or result URLs. */
export function findBlockedHostInToolCalls(
  toolCalls: readonly { name: string; input: string; status: string; resultUrls: readonly string[] }[],
): { tool: string; host: string } | null {
  for (const call of toolCalls) {
    const exempt = call.status === "denied" || (ALL_ONCO_TOOLS as readonly string[]).includes(call.name);
    if (exempt) continue;
    const host = [call.input, ...call.resultUrls].map(mentionsBlockedHost).find(Boolean);
    if (host) return { tool: call.name, host };
  }
  return null;
}

/**
 * Inspect one tool reply (parsed JSON or raw string) for graph fields that must never be served to `evidence_only` or
 * `evidence_plus_review`. Only field names and tool names count. Papers write "assumptions" and "premises" in ordinary
 * sentences, and evidence replies quote papers, so a plain word search would void honest runs.
 */
export function findLeakedGraphFields(payload: unknown): string[] {
  const text = typeof payload === "string" ? payload : (JSON.stringify(payload) ?? "");
  return FORBIDDEN_GRAPH_FIELDS.filter((field) =>
    field === "openObjections" || field === "verify_argument"
      ? new RegExp(field, "i").test(text)
      // A key, at any depth of JSON escaping, whole or cut by paging.
      : new RegExp(`\\\\*"${field}s?\\\\*"\\s*:`, "i").test(text),
  ).sort();
}

/**
 * The OnCo tool replies in a writer's transcript. The rest of a transcript is the model's own prose and web pages, which
 * may say anything. A transcript with no readable events is returned whole, so an unknown format is still searched.
 */
export function oncoRepliesIn(transcript: string): string[] {
  const events = transcript.split("\n").flatMap((line) => {
    try {
      const e: unknown = JSON.parse(line);
      return e && typeof e === "object" ? [e as Record<string, unknown>] : [];
    } catch {
      return [];
    }
  });
  if (!events.some((e) => typeof e.type === "string")) return [transcript];
  const replies: string[] = [];
  const oncoCalls = new Set<unknown>();
  for (const e of events) {
    const content = (e.message as { content?: unknown } | undefined)?.content;
    for (const part of Array.isArray(content) ? (content as Record<string, unknown>[]) : []) {
      if (part.type === "tool_use" && String(part.name).startsWith("mcp__onco__")) oncoCalls.add(part.id);
      if (part.type === "tool_result" && oncoCalls.has(part.tool_use_id)) replies.push(JSON.stringify(part.content));
    }
    // Gemini and Codex report a tool's reply in an event of its own. Search those whole.
    if (!content && /tool_result|item\.completed/.test(String(e.type)) && !/agent_message|reasoning|web_search/.test(String((e.item as { type?: unknown } | undefined)?.type))) {
      replies.push(JSON.stringify(e));
    }
  }
  return replies;
}

/** Assert that a reply served to a non-formal arm contains zero graph fields. */
export function checkNoGraphFieldsForArm(arm: FormalAblationArmId, reply: unknown): string[] {
  if (arm === "evidence_plus_formal") return [];
  const leaked = findLeakedGraphFields(reply);
  return leaked.length ? [`${arm}: graph field(s) leaked in evidence reply: ${leaked.join(", ")}`] : [];
}

const formalWordCount = (text: string) => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/** Enforce the 450-550 word band and <=50 word within-case spread across arms (Section 1.4). */
export function checkFormalWordFormat(
  caseId: string,
  answersByArm: Record<string, string>,
  limits: { minWords: number; maxWords: number; maxCaseSpread: number } = FORMAL_ABLATION_FORMAT,
): string[] {
  const problems: string[] = [];
  const counts: number[] = [];
  for (const [arm, text] of Object.entries(answersByArm)) {
    const n = formalWordCount(text);
    counts.push(n);
    if (n < limits.minWords || n > limits.maxWords) {
      problems.push(`${caseId}/${arm}: ${n} words, outside ${limits.minWords}-${limits.maxWords}`);
    }
  }
  if (counts.length >= 2) {
    const spread = Math.max(...counts) - Math.min(...counts);
    if (spread > limits.maxCaseSpread) {
      problems.push(`${caseId}: within-case word spread is ${spread} (limit ${limits.maxCaseSpread})`);
    }
  }
  return problems;
}

export function preflightFormalAblation(configs: FormalArmConfig[]): string[] {
  const problems: string[] = [];
  if (configs.map((c) => c.arm).sort().join() !== [...FORMAL_ABLATION_ARM_IDS].sort().join()) {
    problems.push(`need exactly the formal ablation arms ${FORMAL_ABLATION_ARM_IDS.join(", ")}, got ${configs.map((c) => c.arm).join(", ")}`);
  }
  const shared = (c: FormalArmConfig) => JSON.stringify([c.mode, c.model, c.effort, c.basePrompt, c.budget, c.isolation, c.formatConstraints]);
  if (new Set(configs.map(shared)).size > 1) problems.push("arms differ in mode, model, effort, base prompt, budget, isolation or formatConstraints");
  for (const c of configs) {
    const spec = FORMAL_ARM_SPEC[c.arm];
    if (!spec) continue;
    const extra = c.allowedTools.filter((t) => !spec.tools.includes(t));
    const missing = spec.tools.filter((t) => !c.allowedTools.includes(t));
    if (extra.length) problems.push(`${c.arm}: tools outside the allowlist: ${extra.join(", ")}`);
    if (missing.length) problems.push(`${c.arm}: missing tools: ${missing.join(", ")}`);
    if (c.mcpMode !== spec.mcpMode) problems.push(`${c.arm}: expected mcpMode ${spec.mcpMode}, got ${c.mcpMode}`);
    // An arm wired to the wrong mode would hand the control the graph, or the treatment nothing. The arm's allowlist would not say so.
    const at = c.mcpServer?.args.indexOf("--mode") ?? -1;
    const served = c.mcpServer ? (at >= 0 ? c.mcpServer.args[at + 1] : "no --mode") : "none";
    if (served !== spec.mcpMode) problems.push(`${c.arm}: MCP server runs ${served}, expected ${spec.mcpMode}`);
    if (spec.hasProtocol !== Boolean(c.protocolSha256)) {
      problems.push(`${c.arm}: protocolSha256 ${spec.hasProtocol ? "missing" : "must not be present"}`);
    }
    if (c.budget.maxTurns !== FORMAL_ABLATION_BUDGET.maxTurns || c.budget.maxToolCalls !== FORMAL_ABLATION_BUDGET.maxToolCalls ||
        c.budget.maxOutputTokens !== FORMAL_ABLATION_BUDGET.maxOutputTokens || c.budget.timeoutMs !== FORMAL_ABLATION_BUDGET.timeoutMs ||
        c.budget.maxRetries !== FORMAL_ABLATION_BUDGET.maxRetries) {
      problems.push(`${c.arm}: budget does not match formal ablation budget (60 turns, 60 tool calls, 32000 output tokens, 1200s, 1 retry)`);
    }
    if (c.formatConstraints.minWords !== FORMAL_ABLATION_FORMAT.minWords || c.formatConstraints.maxWords !== FORMAL_ABLATION_FORMAT.maxWords ||
        c.formatConstraints.maxCaseSpread !== FORMAL_ABLATION_FORMAT.maxCaseSpread) {
      problems.push(`${c.arm}: formatConstraints must be 450-550 words and <=50 word spread`);
    }
    const i = c.isolation;
    if (!i?.emptyProfile || !i.strictMcpConfig || i.permissionBypass !== false || i.slashCommands !== false) {
      problems.push(`${c.arm}: isolation is incomplete or permissions are bypassed`);
    }
    const unblocked = BLOCKED_HOSTS.filter((h) => !i?.blockedHosts?.includes(h));
    if (unblocked.length) problems.push(`${c.arm}: public OnCo hosts not blocked: ${unblocked.join(", ")}`);
    if (mentionsBlockedHost(c.basePrompt)) problems.push(`${c.arm}: base prompt names a public OnCo URL`);
  }
  return problems;
}

export const FormalRunLedger = z.strictObject({
  caseId: z.string().min(1),
  arm: z.enum(FORMAL_ABLATION_ARM_IDS),
  replicate: z.int().positive(),
  configSha: z.string().regex(/^[0-9a-f]{64}$/),
  model: z.string().min(1),
  attempts: z.array(Attempt).min(1),
  /** Graph fields seen in OnCo replies for this run. Always written, empty when there were none, so a skipped check shows. */
  leakedGraphFields: z.array(z.string()),
});
export type FormalRunLedger = z.infer<typeof FormalRunLedger>;

/** The shared ceilings (Section 1.4) that an attempt passed. */
export function overBudget(a: Pick<z.infer<typeof Attempt>, "turns" | "toolCalls" | "tokens" | "latencyMs">, b: Budget): string[] {
  return [
    ...(a.turns > b.maxTurns ? ["turn budget"] : []),
    ...(a.toolCalls.length > b.maxToolCalls ? ["tool-call budget"] : []),
    ...(a.tokens.output > b.maxOutputTokens ? ["output-token budget"] : []),
    ...(a.latencyMs > b.timeoutMs ? ["timeout"] : []),
  ];
}

export function checkFormalLedger(input: unknown, configs: FormalArmConfig[]): string[] {
  const parsed = FormalRunLedger.safeParse(input);
  if (!parsed.success) return parsed.error.issues.map((i) => `invalid ledger at ${i.path.join(".")}: ${i.message}`);
  const run = parsed.data;
  const at = `${run.caseId}/${run.arm}/${run.replicate}`;
  const config = configs.find((c) => c.arm === run.arm);
  if (!config) return [`${at}: no config for arm`];
  const problems: string[] = [];
  const add = (m: string) => problems.push(`${at}: ${m}`);
  if (run.configSha !== formalConfigSha(config)) add("ledger was produced under a different config");
  if (run.model !== config.model) add(`model ${run.model} is not ${config.model}`);
  const b = config.budget;
  if (run.attempts.length > b.maxRetries + 1) add(`${run.attempts.length} attempts exceed ${b.maxRetries} retries`);
  if (run.arm !== "evidence_plus_formal" && run.leakedGraphFields.length) {
    add(`graph fields served outside evidence_plus_formal: ${run.leakedGraphFields.join(", ")}`);
  }
  run.attempts.forEach((a, i) => {
    const last = i === run.attempts.length - 1;
    if (a.attempt !== i + 1) add(`retry ledger has a gap: attempt ${a.attempt} at position ${i + 1}`);
    if (!last && a.status === "ok") add(`attempt ${a.attempt} succeeded and was then retried`);
    if (a.status !== "ok" && !a.error) add(`attempt ${a.attempt} failed with no recorded error`);
    // The CLI cannot stop at a ceiling, so the runner rejects an attempt that passed one and spends its retry. Only an
    // accepted answer over a ceiling breaks parity; a rejected attempt contributed no answer.
    if (a.status === "ok") for (const over of overBudget(a, b)) add(`attempt ${a.attempt} exceeded the ${over}`);
    for (const call of a.toolCalls) {
      if (call.status !== "denied" && !config.allowedTools.includes(call.name)) add(`used a tool outside the allowlist: ${call.name}`);
    }
    // A blocked host in a failed/rejected earlier attempt is allowed only because it voided that attempt and triggered the retry.
    // On an accepted (ok) attempt, any blocked host hit is a validity violation.
    if (a.status === "ok") {
      const hit = findBlockedHostInToolCalls(a.toolCalls);
      if (hit) add(`public OnCo host reached through ${hit.tool}: ${hit.host}`);
    }
  });
  const final = run.attempts.at(-1)!;
  if (final.status === "ok") {
    if (!final.toolCalls.some((c) => c.name === "WebSearch" && c.status === "ok")) add("no successful web search in the trace");
    if (final.turns < 1 || final.tokens.output < 1 || !final.rawOutput.trim()) add("turns, tokens or raw output missing");
    if (final.turns === 1 && final.toolCalls.length > 10) add("turn count is implausible for the tool trace");
  }
  return problems;
}

/** Exact set equality over case × formal arm × replicate, plus max 3 empty/missing answers per arm (Section 1.4). */
export function checkFormalRuns(ledgers: unknown[], configs: FormalArmConfig[], caseIds: string[], replicates = 1): string[] {
  const problems = preflightFormalAblation(configs);
  const seen = new Map<string, number>();
  const emptyPerArm = new Map<FormalAblationArmId, number>();
  for (const raw of ledgers) {
    problems.push(...checkFormalLedger(raw, configs));
    const l = (raw ?? {}) as Partial<FormalRunLedger>;
    const key = `${l.caseId}/${l.arm}/${l.replicate}`;
    seen.set(key, (seen.get(key) ?? 0) + 1);
    const last = l.attempts?.at(-1);
    if (l.arm && last && last.status !== "ok") {
      emptyPerArm.set(l.arm, (emptyPerArm.get(l.arm) ?? 0) + 1);
    }
  }
  for (const [arm, n] of emptyPerArm) {
    if (n > 3) problems.push(`${arm}: ${n} missing/empty answers after retry exceeds limit of 3`);
  }
  const expected = new Set(
    caseIds.flatMap((c) => FORMAL_ABLATION_ARM_IDS.flatMap((a) => Array.from({ length: replicates }, (_, r) => `${c}/${a}/${r + 1}`))),
  );
  for (const key of expected) if (!seen.has(key)) problems.push(`${key}: no ledger`);
  for (const [key, n] of seen) {
    if (!expected.has(key)) problems.push(`${key}: unexpected ledger`);
    else if (n > 1) problems.push(`${key}: ${n} ledgers`);
  }
  return problems;
}
