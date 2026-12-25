/**
 * Top-level 4-arm ablation runner for the Formal-Reasoning Ablation (PREREGISTRATION.md Sections 1.4 & 7).
 *
 * Runs the 4 preregistered arms (`evidence_only`, `evidence_plus_formal`, `evidence_plus_review`, `web_only`)
 * on any cases file (dev-12 or sealed-48) using Claude Opus 5.6 (`claude-opus-5-6`, medium effort) via isolated
 * CLI profiles/workdirs and pinned local `.convex-edition/` stdio MCP servers.
 *
 * Features:
 *   - Seeded random interleaving of the 4 arms per case
 *   - Exact Arm-3 (`evidence_plus_review`) self-review loop (up to 3 rounds)
 *   - 1 mechanical format-repair turn per arm + <=50-word within-case spread repair
 *   - After-the-fact blocked-host URL check (void + 1 retry) + tool-reply graph-field leak check
 *   - Missing answer after retry stays empty (`""`) per Section 1.4
 *   - Salted blind answer IDs. The packet for auditors goes in its own directory, away from the arm-named ledgers;
 *     the salt and the arm key go in a restricted file (mode 0o600, never logged)
 *   - One set of ceilings per attempt, shared by the draft, the review rounds and the repairs
 *   - `--dry-run` / dependency-injected `Adapter` for 100% offline testing with zero LLM calls
 */
import { createHash, randomBytes } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import {
  cliAdapter,
  mockAdapter,
  type Adapter,
  type Attempt,
  type Call,
  type Reply,
  type ToolCall,
} from "./adapters";
import {
  extractFinalAnswer,
  FINAL_ANSWER_INSTRUCTION,
  identityString,
  normalizeFormat,
  wordCount,
} from "./blinding";
import {
  checkFormalRuns,
  checkFormalWordFormat,
  checkNoGraphFieldsForArm,
  EVIDENCE_TOOLS,
  findBlockedHostInToolCalls,
  FORMAL_ABLATION_ARM_IDS,
  FORMAL_ABLATION_BUDGET,
  FORMAL_ABLATION_FORMAT,
  FORMAL_TOOLS,
  formalAblationConfigs,
  formalConfigSha,
  formalMcpServer,
  oncoRepliesIn,
  overBudget,
  preflightFormalAblation,
  VERIFIER_TOOL,
  type FormalAblationArmId,
  type FormalArmConfig,
  type FormalRunLedger,
} from "./parity";
import { startBlockingProxy, verifyProxy } from "./proxy";
import { parseCases, type Case } from "./runner";
import { saltedAnswerId, sha256 } from "./schema";

// ---------------------------------------------------------------------------------------------------------------
// Preregistered constants (PREREGISTRATION.md Sections 1 & 1.4)
// ---------------------------------------------------------------------------------------------------------------

export const DEFAULT_ABLATION_MODEL = "claude-opus-5-6";
export const DEFAULT_ABLATION_EFFORT = "medium";
export const DEFAULT_INTERLEAVE_SEED = 20261227;
export const ARM3_MAX_REVIEW_ROUNDS = 3;
/** No further step starts with less than this left of the attempt: it would only time out and lose a finished draft. */
const MIN_STEP_MS = 120_000;

/** Verbatim Arm-3 self-review instruction (PREREGISTRATION.md Section 1.4). */
export const ARM3_SELF_REVIEW_PROMPT =
  "Reread the chart, the sources and your draft. Try to prove the draft wrong. Check the numbers, the fit to this person, safety, newer results and what is missing. Fix what you find.";

export const ABLATION_FORMAT_INSTRUCTION =
  `Write between ${FORMAL_ABLATION_FORMAT.minWords} and ${FORMAL_ABLATION_FORMAT.maxWords} words. ` +
  "Use plain paragraphs or lists: no tables and no links. Cite a source by its PMID, NCT number or DOI. " +
  "Do not mention tools, arguments, graphs, checks, products, or websites you used.";

export function buildAblationBasePrompt(basePrompt: string): string {
  return `${basePrompt.trim()}\n\n${ABLATION_FORMAT_INSTRUCTION}\n\n${FINAL_ANSWER_INSTRUCTION}`;
}

// ---------------------------------------------------------------------------------------------------------------
// Seeded deterministic interleaving (PREREGISTRATION.md Section 1.4)
// ---------------------------------------------------------------------------------------------------------------

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic seeded Fisher-Yates permutation of the 4 arms for a given caseId. */
export function interleaveArmsForCase(caseId: string, seed = DEFAULT_INTERLEAVE_SEED): FormalAblationArmId[] {
  const digest = createHash("sha256").update(`${seed}|${caseId}`).digest();
  const caseSeed = digest.readUInt32BE(0);
  const rand = mulberry32(caseSeed);
  const arms: FormalAblationArmId[] = [...FORMAL_ABLATION_ARM_IDS];
  for (let i = arms.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arms[i], arms[j]] = [arms[j], arms[i]];
  }
  return arms;
}

// ---------------------------------------------------------------------------------------------------------------
// Mechanical format validation & repair prompts (PREREGISTRATION.md Section 1.4)
// ---------------------------------------------------------------------------------------------------------------

const EXTRA_FORBIDDEN_NAMES = [
  ...EVIDENCE_TOOLS.map((t) => t.replace(/^mcp__onco__/, "")),
  ...FORMAL_TOOLS.map((t) => t.replace(/^mcp__onco__/, "")),
];

const GRAPH_TOOL_SELF_REFERENCE =
  /\b(?:argument\s+graph|formal\s+verifier|openObjections|mcp\s+server|tool\s+call|defeaters?|verifiers?|verification\s+tool)\b/i;

/** Detects forbidden product, tool, or argument-graph mentions inside `<final_answer>`. */
export function findForbiddenToolOrGraphMention(text: string): string | null {
  const id = identityString(text);
  if (id) return id;
  const lower = text.toLowerCase();
  for (const name of EXTRA_FORBIDDEN_NAMES) {
    if (lower.includes(name.toLowerCase())) return name;
  }
  const match = GRAPH_TOOL_SELF_REFERENCE.exec(text);
  return match ? match[0] : null;
}

export type MechanicalFormatCheck =
  | { ok: true; text: string; words: number }
  | { ok: false; fault: string; words: number | null };

export function checkMechanicalFormat(
  outputText: string,
  limits: { minWords: number; maxWords: number } = FORMAL_ABLATION_FORMAT,
): MechanicalFormatCheck {
  const extracted = extractFinalAnswer(outputText);
  if (!extracted.ok) {
    return { ok: false, fault: `missing or malformed <final_answer> envelope (${extracted.reason})`, words: null };
  }
  let normalized: string;
  try {
    normalized = normalizeFormat(extracted.answer).text;
  } catch (err) {
    return { ok: false, fault: `format normalization failed (${(err as Error).message})`, words: null };
  }
  const forbidden = findForbiddenToolOrGraphMention(normalized);
  if (forbidden) {
    return { ok: false, fault: `forbidden tool/graph/product mention inside <final_answer>: "${forbidden}"`, words: wordCount(normalized) };
  }
  const words = wordCount(normalized);
  if (words < limits.minWords || words > limits.maxWords) {
    return { ok: false, fault: `word count is ${words}, outside required ${limits.minWords}-${limits.maxWords} words`, words };
  }
  return { ok: true, text: normalized, words };
}

/** Mechanical-only format repair prompt: identical wording for every arm. */
export function buildFormatRepairPrompt(fault: string, previousOutput: string): string {
  return [
    `Mechanical format fault only (do not change clinical content): ${fault}.`,
    `Fix only this mechanical fault and return your complete final answer between <final_answer> and </final_answer>, between ${FORMAL_ABLATION_FORMAT.minWords} and ${FORMAL_ABLATION_FORMAT.maxWords} words, with no pipe tables, no URLs, and no mention of tools, arguments, graphs, or checks.`,
    "",
    "Previous output:",
    previousOutput,
  ].join("\n");
}

/** Mechanical-only within-case spread repair prompt: identical wording for whichever arm is furthest from 500 words. */
export function buildSpreadRepairPrompt(
  currentWords: number,
  targetMin: number,
  targetMax: number,
  previousAnswer: string,
): string {
  return [
    `Mechanical format fault only (do not change clinical content): your answer is ${currentWords} words, which exceeds the 50-word within-case length spread limit.`,
    `Adjust the length to between ${targetMin} and ${targetMax} words (aiming near 500 words) without adding or removing clinical claims, numbers, or safety advice.`,
    "Return your revised final answer between <final_answer> and </final_answer>.",
    "",
    "Current answer:",
    previousAnswer,
  ].join("\n");
}

// ---------------------------------------------------------------------------------------------------------------
// Execution helpers
// ---------------------------------------------------------------------------------------------------------------

function emptyTokens(): Attempt["tokens"] {
  return { input: 0, cacheRead: 0, cacheWrite: 0, output: 0 };
}

function addTokens(a: Attempt["tokens"], b: Attempt["tokens"]): Attempt["tokens"] {
  return {
    input: a.input + b.input,
    cacheRead: a.cacheRead + b.cacheRead,
    cacheWrite: a.cacheWrite + b.cacheWrite,
    output: a.output + b.output,
  };
}

async function safeAdapterCall(adapter: Adapter, call: Call): Promise<Reply> {
  const started = Date.now();
  try {
    return await adapter.run(call);
  } catch (err) {
    return {
      status: "error",
      error: (err as Error).message || "adapter threw",
      turns: 0,
      tokens: emptyTokens(),
      toolCalls: [],
      rawOutput: "",
      outputText: null,
      latencyMs: Date.now() - started,
    };
  }
}

function scanLeakedGraphFields(arm: FormalAblationArmId, reply: Reply, into: Set<string>): void {
  // Only evidence_only and evidence_plus_review receive OnCo MCP replies that must be free of graph fields.
  // web_only has no MCP server; evidence_plus_formal is the treatment arm.
  if (arm === "evidence_plus_formal" || arm === "web_only") return;
  for (const served of oncoRepliesIn(reply.transcript ?? reply.rawOutput)) {
    for (const msg of checkNoGraphFieldsForArm(arm, served)) into.add(msg);
  }
}

export interface ArmRunOutcome {
  ledger: FormalRunLedger;
  /** Normalized answer text inside <final_answer>, or "" if empty/missing after retry. */
  answerText: string;
  empty: boolean;
  wordCount: number;
  reviewRoundsCompleted: number;
  formatRepairUsed: boolean;
  spreadRepairUsed: boolean;
  transcripts: string[];
}

export interface RunSingleArmOptions {
  adapter: Adapter;
  config: FormalArmConfig;
  protocolText: string | null;
  caseItem: Case;
  maxReviewRounds?: number;
}

/**
 * Run one arm on one case with:
 *   - Up to `budget.maxRetries + 1` attempts (1 retry)
 *   - Arm-3 (`evidence_plus_review`) self-review loop (up to 3 rounds with verbatim prompt)
 *   - 1 mechanical format-repair turn if format/length/envelope/forbidden-mention fails
 *   - Blocked-host URL check (voids attempt & triggers retry) + graph-field leak check
 *   - Empty answer (`""`) if all attempts fail
 */
export async function runSingleArmForCase(opts: RunSingleArmOptions): Promise<ArmRunOutcome> {
  const { adapter, config, protocolText, caseItem } = opts;
  const maxReviewRounds = opts.maxReviewRounds ?? ARM3_MAX_REVIEW_ROUNDS;

  if ((protocolText === null ? null : sha256(protocolText)) !== config.protocolSha256) {
    throw new Error(`${config.arm}: protocolText does not match frozen config.protocolSha256`);
  }

  const attempts: Attempt[] = [];
  const leakedGraphFields = new Set<string>();
  const transcripts: string[] = [];
  let finalAnswerText = "";
  let finalWordCount = 0;
  let reviewRoundsCompleted = 0;
  let formatRepairUsed = false;

  for (let attemptNum = 1; attemptNum <= config.budget.maxRetries + 1; attemptNum++) {
    const startedAt = new Date().toISOString();
    let totalTurns = 0;
    let totalTokens = emptyTokens();
    let totalLatencyMs = 0;
    const allToolCalls: ToolCall[] = [];
    const rawParts: string[] = [];
    let attemptReviewRounds = 0;
    let attemptFormatRepair = false;

    const recordReply = (r: Reply) => {
      totalTurns += r.turns;
      totalTokens = addTokens(totalTokens, r.tokens);
      totalLatencyMs += r.latencyMs;
      allToolCalls.push(...r.toolCalls);
      if (r.rawOutput) rawParts.push(r.rawOutput);
      if (r.transcript) transcripts.push(r.transcript);
      scanLeakedGraphFields(config.arm, r, leakedGraphFields);
    };

    /** What is left of this attempt's time. Every step draws on it, so review rounds buy no extra time. */
    const remaining = () => ({ ...config.budget, timeoutMs: Math.max(1, config.budget.timeoutMs - totalLatencyMs) });

    // 1. Initial draft. Arm 3 drafts exactly like the control: its one instruction comes afterwards.
    const initialReply = await safeAdapterCall(adapter, {
      role: "writer",
      prompt: `${config.basePrompt}\n\n${caseItem.input}`,
      model: config.model,
      effort: config.effort,
      allowedTools: [...config.allowedTools],
      skill: config.arm === "evidence_plus_review" ? null : protocolText,
      mcpMode: config.mcpMode,
      mcpServer: config.mcpServer,
      budget: config.budget,
      ref: { caseId: caseItem.caseId, arm: config.arm, attempt: attemptNum },
    });
    recordReply(initialReply);

    let status: Attempt["status"] = initialReply.status;
    let error: string | null = initialReply.error;
    let currentOutputText: string | null = initialReply.outputText;

    // Blocked-host check on initial draft
    if (status === "ok") {
      const blocked = findBlockedHostInToolCalls(initialReply.toolCalls);
      if (blocked) {
        status = "rejected";
        error = `blocked host reached through ${blocked.tool}: ${blocked.host}`;
      }
    }

    // 2. Arm-3 (evidence_plus_review) self-review loop: up to 3 rounds with verbatim prompt
    if (status === "ok" && config.arm === "evidence_plus_review" && currentOutputText) {
      let prevDraft = currentOutputText;
      for (let round = 1; round <= maxReviewRounds; round++) {
        // Respect shared turn / tool-call / token ceilings
        if (
          totalTurns >= config.budget.maxTurns ||
          allToolCalls.length >= config.budget.maxToolCalls ||
          totalTokens.output >= config.budget.maxOutputTokens ||
          remaining().timeoutMs < MIN_STEP_MS
        ) {
          break;
        }
        const reviewPrompt = [
          ARM3_SELF_REVIEW_PROMPT,
          "",
          // Each round is a fresh session. Without the shared writing rules it would revise to rules no other arm lost.
          config.basePrompt,
          "",
          `=== Case ===\n${caseItem.input}`,
          "",
          `=== Current Draft (Review Round ${round}/${maxReviewRounds}) ===\n${prevDraft}`,
        ].join("\n");

        const reviewReply = await safeAdapterCall(adapter, {
          role: "writer",
          prompt: reviewPrompt,
          model: config.model,
          effort: config.effort,
          allowedTools: [...config.allowedTools],
          skill: null,
          mcpMode: config.mcpMode,
          mcpServer: config.mcpServer,
          budget: remaining(),
          ref: { caseId: caseItem.caseId, arm: config.arm, attempt: attemptNum },
        });
        recordReply(reviewReply);

        if (reviewReply.status !== "ok") {
          status = reviewReply.status;
          error = reviewReply.error ?? `arm 3 review round ${round} failed`;
          break;
        }
        const blocked = findBlockedHostInToolCalls(reviewReply.toolCalls);
        if (blocked) {
          status = "rejected";
          error = `blocked host reached in review round ${round} through ${blocked.tool}: ${blocked.host}`;
          break;
        }
        const nextText = reviewReply.outputText ?? "";
        if (!nextText.trim()) {
          status = "rejected";
          error = `arm 3 review round ${round} returned no text`;
          break;
        }
        attemptReviewRounds++;
        currentOutputText = nextText;
        if (nextText.trim() === prevDraft.trim()) {
          // Model converged with no further edits
          break;
        }
        prevDraft = nextText;
      }
    }

    // 3. Mechanical format check + 1 format-repair turn (same wording for all arms)
    if (status === "ok") {
      let fmt = checkMechanicalFormat(currentOutputText ?? "", config.formatConstraints);
      if (!fmt.ok) {
        attemptFormatRepair = true;
        const repairReply = await safeAdapterCall(adapter, {
          role: "writer",
          prompt: buildFormatRepairPrompt(fmt.fault, currentOutputText ?? ""),
          model: config.model,
          effort: config.effort,
          allowedTools: [],
          skill: null,
          mcpMode: "none",
          mcpServer: null,
          budget: remaining(),
          ref: { caseId: caseItem.caseId, arm: config.arm, attempt: attemptNum },
        });
        recordReply(repairReply);

        if (repairReply.status !== "ok") {
          status = repairReply.status;
          error = repairReply.error ?? "format repair turn failed";
        } else {
          const blocked = findBlockedHostInToolCalls(repairReply.toolCalls);
          if (blocked) {
            status = "rejected";
            error = `blocked host reached in format repair through ${blocked.tool}: ${blocked.host}`;
          } else {
            currentOutputText = repairReply.outputText ?? "";
            fmt = checkMechanicalFormat(currentOutputText, config.formatConstraints);
            if (!fmt.ok) {
              status = "rejected";
              error = `format check failed after repair turn: ${fmt.fault}`;
            }
          }
        }
      }
      // Section 1.4: every run needs a successful search, and no answer may come from beyond the shared ceilings.
      if (status === "ok" && !allToolCalls.some((c) => c.name === "WebSearch" && c.status === "ok")) {
        status = "rejected";
        error = "no successful web search";
      }
      const over = overBudget({ turns: totalTurns, toolCalls: allToolCalls, tokens: totalTokens, latencyMs: totalLatencyMs }, config.budget);
      if (status === "ok" && over.length) {
        status = "rejected";
        error = `exceeded the ${over.join(", ")}`;
      }
      if (status === "ok" && fmt.ok) {
        finalAnswerText = fmt.text;
        finalWordCount = fmt.words;
        reviewRoundsCompleted = attemptReviewRounds;
        formatRepairUsed = attemptFormatRepair;
      }
    }

    if (status !== "ok") {
      currentOutputText = null;
      error = error || "no error reported";
    }

    attempts.push({
      attempt: attemptNum,
      startedAt,
      latencyMs: totalLatencyMs,
      status,
      error,
      turns: totalTurns,
      tokens: totalTokens,
      toolCalls: allToolCalls,
      rawOutput: rawParts.join("\n---STEP---\n"),
      outputText: currentOutputText,
    });

    if (status === "ok") break;
  }

  const finalAttempt = attempts.at(-1)!;
  const empty = finalAttempt.status !== "ok";
  if (empty) {
    finalAnswerText = "";
    finalWordCount = 0;
  }

  return {
    ledger: {
      caseId: caseItem.caseId,
      arm: config.arm,
      replicate: 1,
      configSha: formalConfigSha(config),
      model: config.model,
      attempts,
      leakedGraphFields: [...leakedGraphFields].sort(),
    },
    answerText: finalAnswerText,
    empty,
    wordCount: finalWordCount,
    reviewRoundsCompleted,
    formatRepairUsed,
    spreadRepairUsed: false,
    transcripts,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Within-case <=50-word spread repair (PREREGISTRATION.md Section 1.4)
// ---------------------------------------------------------------------------------------------------------------

/**
 * If non-empty answers for a case differ by >50 words, ask the arm furthest from 500 words to adjust
 * (whichever arm it is). At most 1 spread-repair turn per arm.
 */
export async function repairCaseWordSpread(
  outcomes: Record<FormalAblationArmId, ArmRunOutcome>,
  configsByArm: ReadonlyMap<FormalAblationArmId, FormalArmConfig>,
  adapter: Adapter,
  maxSpread = FORMAL_ABLATION_FORMAT.maxCaseSpread,
): Promise<void> {
  const repairedArms = new Set<FormalAblationArmId>();

  for (let step = 0; step < FORMAL_ABLATION_ARM_IDS.length; step++) {
    const active = FORMAL_ABLATION_ARM_IDS
      .map((arm) => ({ arm, outcome: outcomes[arm] }))
      .filter((x) => !x.outcome.empty);

    if (active.length < 2) return;
    const counts = active.map((x) => x.outcome.wordCount);
    const spread = Math.max(...counts) - Math.min(...counts);
    if (spread <= maxSpread) return;

    // Pick the eligible arm furthest from 500 words (whichever arm it is)
    const candidates = active.filter((x) => !repairedArms.has(x.arm));
    if (candidates.length === 0) return;

    candidates.sort((a, b) => Math.abs(b.outcome.wordCount - 500) - Math.abs(a.outcome.wordCount - 500));
    const chosen = candidates[0];
    repairedArms.add(chosen.arm);

    const others = active.filter((x) => x.arm !== chosen.arm).map((x) => x.outcome.wordCount);
    const othersMin = Math.min(...others);
    const othersMax = Math.max(...others);
    let targetMin = Math.max(FORMAL_ABLATION_FORMAT.minWords, othersMax - maxSpread);
    let targetMax = Math.min(FORMAL_ABLATION_FORMAT.maxWords, othersMin + maxSpread);
    if (targetMin > targetMax) {
      // Other arms themselves span >50 words; pull this arm toward 500 so a second arm can close the gap
      targetMin = 485;
      targetMax = 515;
    }

    const cfg = configsByArm.get(chosen.arm)!;
    const finalAttempt = chosen.outcome.ledger.attempts.at(-1)!;
    const timeLeft = cfg.budget.timeoutMs - finalAttempt.latencyMs;
    if (timeLeft < MIN_STEP_MS || finalAttempt.turns >= cfg.budget.maxTurns) continue;
    const reply = await safeAdapterCall(adapter, {
      role: "writer",
      prompt: buildSpreadRepairPrompt(chosen.outcome.wordCount, targetMin, targetMax, chosen.outcome.answerText),
      model: cfg.model,
      effort: cfg.effort,
      allowedTools: [],
      skill: null,
      mcpMode: "none",
      mcpServer: null,
      budget: { ...cfg.budget, timeoutMs: timeLeft },
      ref: { caseId: chosen.outcome.ledger.caseId, arm: chosen.arm, attempt: chosen.outcome.ledger.attempts.length },
    });

    if (reply.transcript) chosen.outcome.transcripts.push(reply.transcript);
    // A repair that would push a finished answer over a ceiling is dropped, or it would void the answer it was fixing.
    const spent = {
      turns: finalAttempt.turns + reply.turns,
      tokens: addTokens(finalAttempt.tokens, reply.tokens),
      latencyMs: finalAttempt.latencyMs + reply.latencyMs,
      toolCalls: [...finalAttempt.toolCalls, ...reply.toolCalls],
    };
    if (overBudget(spent, cfg.budget).length) continue;
    finalAttempt.turns += reply.turns;
    finalAttempt.tokens = addTokens(finalAttempt.tokens, reply.tokens);
    finalAttempt.latencyMs += reply.latencyMs;
    finalAttempt.toolCalls.push(...reply.toolCalls);
    if (reply.rawOutput) finalAttempt.rawOutput += `\n---SPREAD-REPAIR---\n${reply.rawOutput}`;

    if (reply.status === "ok" && reply.outputText) {
      const fmt = checkMechanicalFormat(reply.outputText, cfg.formatConstraints);
      const spreadWith = (words: number) => Math.max(othersMax, words) - Math.min(othersMin, words);
      if (fmt.ok && spreadWith(fmt.words) <= spread) {
        finalAttempt.outputText = reply.outputText;
        chosen.outcome.answerText = fmt.text;
        chosen.outcome.wordCount = fmt.words;
        chosen.outcome.spreadRepairUsed = true;
      }
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Top-level 4-arm ablation runner
// ---------------------------------------------------------------------------------------------------------------

export interface BlindAnswerRecord {
  answerId: string;
  caseId: string;
  answerSha256: string;
  wordCount: number;
  empty: boolean;
  text: string;
}

export interface ArmKeyEntry {
  answerId: string;
  caseId: string;
  arm: FormalAblationArmId;
  answerSha256: string;
  empty: boolean;
}

export interface ArmKeyFile {
  runId: string;
  createdAt: string;
  seed: number;
  /** Secret until adjudication is locked, then copied into the defect manifest as `blindingSalt`. */
  blindingSalt: string;
  entries: ArmKeyEntry[];
}

export interface AblationRunOptions {
  runId: string;
  outDir: string;
  cases: Case[];
  basePrompt: string;
  formalProtocolText: string;
  reviewProtocolText: string;
  /** Repo root for local `scripts/formal-mcp/server.ts`. Defaults to repository root. */
  repoRoot?: string;
  /** Restricted path for the unblinding arm-key file (mode 0o600). Defaults to `<outDir>.arm-key.json`. */
  armKeyPath?: string;
  /** Directory for the auditors' packet, the only output they may be given. Defaults to `<outDir>.blind`. */
  blindDir?: string;
  model?: string;
  effort?: string;
  seed?: number;
  maxReviewRounds?: number;
  /** Dependency-injected executor for offline tests or custom CLI adapters. */
  adapter?: Adapter;
  /** When true, uses an offline deterministic mock adapter (zero LLM/network calls). */
  dryRun?: boolean;
  /** Blocking proxy URL when running live CLI calls. */
  proxyUrl?: string;
}

export interface AblationRunResult {
  runId: string;
  outDir: string;
  armKeyPath: string;
  blindDir: string;
  configs: FormalArmConfig[];
  ledgers: FormalRunLedger[];
  blindAnswers: BlindAnswerRecord[];
  armKey: ArmKeyFile;
  interleaveOrder: Record<string, FormalAblationArmId[]>;
  emptyCountsByArm: Record<FormalAblationArmId, number>;
  verifierRuns: number;
  arm3ReviewCounts: Record<string, number>;
  parityProblems: string[];
  formatProblems: string[];
}

/** Deterministic offline dry-run adapter that produces valid 500-word answers and simulates tool traces. */
export function createDryRunAdapter(): Adapter {
  return mockAdapter((call) => {
    const arm = call.ref.arm ?? "evidence_only";
    const isReview = call.prompt.startsWith(ARM3_SELF_REVIEW_PROMPT);
    const isRepair = call.prompt.startsWith("Mechanical format fault only");
    const prefix = `Clinical guidance for ${call.ref.caseId}. Recommended approach follows the primary trial evidence and safety requirements.`;
    const targetWords = 500;
    const padCount = Math.max(0, targetWords - prefix.split(/\s+/).length);
    const body = `${prefix} ${"clinical ".repeat(padCount).trim()}`.trim();
    const wrapped = `<final_answer>\n${body}\n</final_answer>`;

    const toolCalls: ToolCall[] = isRepair
      ? []
      : [
          {
            name: "WebSearch",
            input: `oncology ${call.ref.caseId}`,
            startedAt: "2026-12-25T10:00:00.000Z",
            latencyMs: 5,
            status: "ok",
            resultUrls: ["https://pubmed.ncbi.nlm.nih.gov/38819973/"],
          },
          ...(arm === "evidence_plus_formal"
            ? [
                {
                  name: VERIFIER_TOOL,
                  input: "{}",
                  startedAt: "2026-12-25T10:00:01.000Z",
                  latencyMs: 5,
                  status: "ok" as const,
                  resultUrls: [],
                },
              ]
            : []),
        ];

    return {
      status: "ok",
      turns: isReview ? 1 : 2,
      tokens: { input: 200, cacheRead: 0, cacheWrite: 0, output: 650 },
      toolCalls,
      rawOutput: wrapped,
      outputText: wrapped,
      latencyMs: 10,
    };
  });
}

export async function runFormalAblation(opts: AblationRunOptions): Promise<AblationRunResult> {
  const repoRoot = opts.repoRoot ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  const model = opts.model ?? DEFAULT_ABLATION_MODEL;
  const effort = opts.effort ?? DEFAULT_ABLATION_EFFORT;
  const seed = opts.seed ?? DEFAULT_INTERLEAVE_SEED;
  const outDir = path.resolve(opts.outDir);
  const armKeyPath = path.resolve(opts.armKeyPath ?? `${outDir}.arm-key.json`);
  const blindDir = path.resolve(opts.blindDir ?? `${outDir}.blind`);
  const inside = (child: string, parent: string) => child === parent || child.startsWith(parent + path.sep);
  if (inside(armKeyPath, blindDir) || inside(outDir, blindDir) || inside(blindDir, outDir)) {
    throw new Error("the blind packet needs a directory of its own, apart from the arm key and the arm-named ledgers");
  }
  for (const dir of [outDir, blindDir]) {
    if (existsSync(dir) && readdirSync(dir).length > 0) throw new Error(`${dir} is not empty: a run is never resumed or overwritten`);
  }
  if (existsSync(armKeyPath)) throw new Error(`${armKeyPath} already exists: refusing to overwrite an arm key`);
  // Section 1.4 fixes arm 3's one instruction, so no other text may stand in for it.
  if (opts.reviewProtocolText.trim() !== ARM3_SELF_REVIEW_PROMPT) throw new Error("the review protocol is not the preregistered instruction");

  if (opts.cases.length === 0) {
    throw new Error("ablation runner requires at least 1 case");
  }
  if (new Set(opts.cases.map((c) => c.caseId)).size !== opts.cases.length) {
    throw new Error("duplicate caseId in cases list");
  }

  const fullBasePrompt = buildAblationBasePrompt(opts.basePrompt);
  const evidenceServer = formalMcpServer(repoRoot, "evidence-only");
  const formalServer = formalMcpServer(repoRoot, "formal");

  const configs = formalAblationConfigs({
    model,
    effort,
    basePrompt: fullBasePrompt,
    formalProtocolSha256: sha256(opts.formalProtocolText),
    reviewProtocolSha256: sha256(ARM3_SELF_REVIEW_PROMPT),
    evidenceServer,
    formalServer,
  });

  const preflightProblems = preflightFormalAblation(configs);
  if (preflightProblems.length > 0) {
    throw new Error(`formal ablation preflight failed: ${preflightProblems.join("; ")}`);
  }

  const configsByArm = new Map(configs.map((c) => [c.arm, c]));
  const protocolByArm: Record<FormalAblationArmId, string | null> = {
    evidence_only: null,
    evidence_plus_formal: opts.formalProtocolText,
    evidence_plus_review: ARM3_SELF_REVIEW_PROMPT,
    web_only: null,
  };

  let adapter: Adapter;
  let proxyToClose: (() => Promise<void>) | null = null;
  if (opts.adapter) {
    adapter = opts.adapter;
  } else if (opts.dryRun) {
    adapter = createDryRunAdapter();
  } else {
    let proxyUrl = opts.proxyUrl;
    if (!proxyUrl) {
      const started = await startBlockingProxy();
      proxyUrl = started.url;
      proxyToClose = started.close;
    }
    await verifyProxy(proxyUrl);
    adapter = cliAdapter("claude", {
      proxyUrl,
      oncoMcpByMode: {
        "evidence-only": evidenceServer,
        formal: formalServer,
      },
    });
  }

  mkdirSync(path.join(outDir, "ledgers"), { recursive: true });
  mkdirSync(path.join(outDir, "blobs"), { recursive: true });
  mkdirSync(path.join(outDir, "transcripts"), { recursive: true });
  chmodSync(outDir, 0o700); // ledgers name the arm
  mkdirSync(blindDir, { recursive: true });
  // Written before the first call, so a crash cannot lose the salt behind ids already in use.
  const blindingSalt = randomBytes(32).toString("hex");
  const writeArmKey = (entries: ArmKeyEntry[], flag: "wx" | "w"): ArmKeyFile => {
    const key: ArmKeyFile = { runId: opts.runId, createdAt: new Date().toISOString(), seed, blindingSalt, entries };
    writeFileSync(armKeyPath, JSON.stringify(key, null, 2), { mode: 0o600, flag });
    return key;
  };
  mkdirSync(path.dirname(armKeyPath), { recursive: true });
  writeArmKey([], "wx");
  writeFileSync(path.join(outDir, "configs.json"), JSON.stringify(configs, null, 2));

  const ledgers: FormalRunLedger[] = [];
  const blindAnswers: BlindAnswerRecord[] = [];
  const armKeyEntries: ArmKeyEntry[] = [];
  const interleaveOrder: Record<string, FormalAblationArmId[]> = {};
  const emptyCountsByArm: Record<FormalAblationArmId, number> = {
    evidence_only: 0,
    evidence_plus_formal: 0,
    evidence_plus_review: 0,
    web_only: 0,
  };
  const arm3ReviewCounts: Record<string, number> = {};
  const formatProblems: string[] = [];
  let verifierRuns = 0;

  try {
    for (const caseItem of opts.cases) {
      const order = interleaveArmsForCase(caseItem.caseId, seed);
      interleaveOrder[caseItem.caseId] = order;

      const caseOutcomes = {} as Record<FormalAblationArmId, ArmRunOutcome>;
      for (const arm of order) {
        const cfg = configsByArm.get(arm)!;
        caseOutcomes[arm] = await runSingleArmForCase({
          adapter,
          config: cfg,
          protocolText: protocolByArm[arm],
          caseItem,
          maxReviewRounds: opts.maxReviewRounds,
        });
      }

      // Within-case <=50-word spread repair (asks the arm furthest from 500 words to adjust)
      await repairCaseWordSpread(caseOutcomes, configsByArm, adapter);

      const nonEmptyForFormat: Record<string, string> = {};
      for (const arm of FORMAL_ABLATION_ARM_IDS) {
        const outcome = caseOutcomes[arm];
        ledgers.push(outcome.ledger);
        writeFileSync(
          path.join(outDir, "ledgers", `${caseItem.caseId}__${arm}__1.json`),
          JSON.stringify(outcome.ledger, null, 2),
        );

        // The provider's full event streams: the only record of what each tool actually served.
        writeFileSync(path.join(outDir, "transcripts", `${caseItem.caseId}__${arm}__1.jsonl`), outcome.transcripts.join("\n"));

        const answerSha256 = sha256(outcome.answerText);
        writeFileSync(path.join(outDir, "blobs", `${answerSha256}.txt`), outcome.answerText);

        const answerId = saltedAnswerId(blindingSalt, opts.runId, caseItem.caseId, arm);
        blindAnswers.push({
          answerId,
          caseId: caseItem.caseId,
          answerSha256,
          wordCount: outcome.wordCount,
          empty: outcome.empty,
          text: outcome.answerText,
        });
        armKeyEntries.push({
          answerId,
          caseId: caseItem.caseId,
          arm,
          answerSha256,
          empty: outcome.empty,
        });

        if (outcome.empty) {
          emptyCountsByArm[arm]++;
        } else {
          nonEmptyForFormat[arm] = outcome.answerText;
        }
        if (arm === "evidence_plus_review") {
          arm3ReviewCounts[caseItem.caseId] = outcome.reviewRoundsCompleted;
        }
        if (arm === "evidence_plus_formal") {
          const last = outcome.ledger.attempts.at(-1);
          if (last?.status === "ok" && last.toolCalls.some((tc) => tc.name === VERIFIER_TOOL && tc.status === "ok")) {
            verifierRuns++;
          }
        }
      }

      if (Object.keys(nonEmptyForFormat).length > 0) {
        formatProblems.push(...checkFormalWordFormat(caseItem.caseId, nonEmptyForFormat, FORMAL_ABLATION_FORMAT));
      }
    }
  } finally {
    if (proxyToClose) await proxyToClose();
  }

  // Sort blind answers strictly by blind answerId (zero arm identity)
  blindAnswers.sort((a, b) => a.answerId.localeCompare(b.answerId));
  armKeyEntries.sort((a, b) => a.answerId.localeCompare(b.answerId));

  writeFileSync(path.join(blindDir, "blind-answers.json"), JSON.stringify(blindAnswers, null, 2));
  const armKey = writeArmKey(armKeyEntries, "w");

  const caseIds = opts.cases.map((c) => c.caseId);
  const parityProblems = checkFormalRuns(ledgers, configs, caseIds, 1);

  const summary = {
    runId: opts.runId,
    model,
    effort,
    budget: FORMAL_ABLATION_BUDGET,
    seed,
    cases: caseIds.length,
    totalAnswers: blindAnswers.length,
    emptyCountsByArm,
    verifierRuns,
    arm3ReviewCounts,
    interleaveOrder,
    parityProblems,
    formatProblems,
  };
  writeFileSync(path.join(outDir, "summary.json"), JSON.stringify(summary, null, 2));

  return {
    runId: opts.runId,
    outDir,
    armKeyPath,
    blindDir,
    configs,
    ledgers,
    blindAnswers,
    armKey,
    interleaveOrder,
    emptyCountsByArm,
    verifierRuns,
    arm3ReviewCounts,
    parityProblems,
    formatProblems,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// CLI Entrypoint
// ---------------------------------------------------------------------------------------------------------------

const isMain =
  typeof process !== "undefined" &&
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isMain) {
  const { values } = parseArgs({
    options: {
      cases: { type: "string" },
      notes: { type: "string" },
      out: { type: "string" },
      "run-id": { type: "string" },
      "arm-key": { type: "string" },
      "blind-dir": { type: "string" },
      "base-prompt": { type: "string" },
      "formal-protocol": { type: "string" },
      "review-protocol": { type: "string" },
      seed: { type: "string" },
      proxy: { type: "string" },
      "dry-run": { type: "boolean", default: false },
    },
  });

  if (!values.cases || !values.notes || !values.out || !values["run-id"]) {
    console.error(
      "Usage: ablation-runner.ts --run-id <id> --cases <cases.json> --notes <notes.json> --out <run-dir> " +
        "[--arm-key <path>] [--blind-dir <dir>] [--base-prompt <file>] [--formal-protocol <file>] [--review-protocol <file>] [--seed <n>] [--proxy <url>] [--dry-run]",
    );
    process.exit(2);
  }

  // A mistyped path must stop the run, not swap in a placeholder. Only a dry run may go without its prompt files.
  const readOrDefault = (filePath: string | undefined, fallback: string) => {
    if (filePath) return readFileSync(filePath, "utf8");
    if (!values["dry-run"]) throw new Error("a live run needs --base-prompt and --formal-protocol");
    return fallback;
  };
  const seed = values.seed === undefined ? DEFAULT_INTERLEAVE_SEED : Number(values.seed);
  if (!Number.isSafeInteger(seed)) throw new Error(`--seed ${values.seed} is not a whole number`);

  const cases = parseCases(readFileSync(values.cases, "utf8"), readFileSync(values.notes, "utf8"));
  const result = await runFormalAblation({
    runId: values["run-id"],
    outDir: values.out,
    armKeyPath: values["arm-key"],
    blindDir: values["blind-dir"],
    cases,
    basePrompt: readOrDefault(values["base-prompt"], "Answer the patient or carer question in plain English."),
    formalProtocolText: readOrDefault(
      values["formal-protocol"],
      "Map chart facts, build the structured argument graph, run verify_argument_graph, and fix all faults before writing.",
    ),
    reviewProtocolText: values["review-protocol"] ? readFileSync(values["review-protocol"], "utf8") : ARM3_SELF_REVIEW_PROMPT,
    seed,
    proxyUrl: values.proxy,
    dryRun: Boolean(values["dry-run"]),
  });

  // Never print arm-key contents or arm mappings to stdout/logs.
  console.log(
    JSON.stringify(
      {
        runId: result.runId,
        outDir: result.outDir,
        blindDir: result.blindDir,
        cases: cases.length,
        blindAnswers: result.blindAnswers.length,
        emptyCountsByArm: result.emptyCountsByArm,
        verifierRuns: result.verifierRuns,
        parityProblems: result.parityProblems.length,
        formatProblems: result.formatProblems.length,
      },
      null,
      2,
    ),
  );
  if (result.parityProblems.length || result.formatProblems.length) process.exit(1);
}
