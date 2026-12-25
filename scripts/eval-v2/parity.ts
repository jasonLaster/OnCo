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

export const ARM_IDS = ["web", "web+skill", "web+tools", "full"] as const;
export type ArmId = (typeof ARM_IDS)[number];
const ARM_PARTS: Record<ArmId, { skill: boolean; oncoTools: boolean }> = {
  web: { skill: false, oncoTools: false },
  "web+skill": { skill: true, oncoTools: false },
  "web+tools": { skill: false, oncoTools: true },
  full: { skill: true, oncoTools: true },
};

export const WEB_TOOLS = ["WebSearch", "WebFetch"] as const;
export const ONCO_TOOLS = [
  "mcp__onco__get_clinical_dossier",
  "mcp__onco__check_trial_fit_and_safety",
  "mcp__onco__verify_argument",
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
/** Looser limits for the separate latency run. Its answers are never pooled with matched ones. */
export const UNCONSTRAINED_BUDGET: Budget = { maxTurns: 200, maxToolCalls: 400, maxOutputTokens: 128_000, timeoutMs: 3_600_000, maxRetries: 1 };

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
