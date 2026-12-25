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
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { z } from "zod";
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
  checkFormalLedger,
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
export const DEFAULT_ABLATION_CONCURRENCY = 2;
export const MAX_ABLATION_CONCURRENCY = 3;
export const ARM3_MAX_REVIEW_ROUNDS = 3;
/** No further step starts with less than this left of the attempt: it would only time out and lose a finished draft. */
const MIN_STEP_MS = 120_000;
/** Reserve headroom so a review round does not starve a subsequent mechanical format-repair turn or land on the 60-turn cap. */
export const FORMAT_REPAIR_RESERVE_TURNS = 4;
export const FORMAT_REPAIR_RESERVE_TOKENS = 2_000;
/** Minimum remaining budget required to start an Arm-3 self-review round without predictably exceeding the shared ceiling. */
export const MIN_REVIEW_TURNS = 16;
export const MIN_REVIEW_TOOL_CALLS = 12;
export const MIN_REVIEW_OUTPUT_TOKENS = 4_000;

const GRAPH_RETRIEVAL_TOOLS = new Set<string>(["mcp__onco__get_graph_claims", "mcp__onco__get_supersession"]);

/** Verbatim Arm-3 self-review instruction (PREREGISTRATION.md Section 1.4). */
export const ARM3_SELF_REVIEW_PROMPT =
  "Reread the chart, the sources and your draft. Try to prove the draft wrong. Check the numbers, the fit to this person, safety, newer results and what is missing. Fix what you find.";

export const ABLATION_FORMAT_INSTRUCTION =
  `Write between ${FORMAL_ABLATION_FORMAT.minWords} and ${FORMAL_ABLATION_FORMAT.maxWords} words (aim for 485 to 515 words so you stay comfortably inside the 450-550 range). ` +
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
    `Fix only this mechanical fault and return your complete final answer between <final_answer> and </final_answer>, between ${FORMAL_ABLATION_FORMAT.minWords} and ${FORMAL_ABLATION_FORMAT.maxWords} words (aim for 490 to 510 words so it does not overshoot 550 or fall under 450), with no pipe tables, no URLs, and no mention of tools, arguments, graphs, or checks.`,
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

    /** What is left of this attempt's shared budget. Every step draws on it, so review rounds and repairs buy no extra headroom. */
    const remaining = () => ({
      ...config.budget,
      maxTurns: Math.max(1, config.budget.maxTurns - totalTurns),
      maxToolCalls: Math.max(0, config.budget.maxToolCalls - allToolCalls.length),
      maxOutputTokens: Math.max(1, config.budget.maxOutputTokens - totalTokens.output),
      timeoutMs: Math.max(1, config.budget.timeoutMs - totalLatencyMs),
    });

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
        // Respect shared turn / tool-call / token / time ceilings and reserve room for format repair
        const rem = remaining();
        if (
          rem.timeoutMs < MIN_STEP_MS ||
          rem.maxTurns < MIN_REVIEW_TURNS + FORMAT_REPAIR_RESERVE_TURNS ||
          rem.maxToolCalls < MIN_REVIEW_TOOL_CALLS ||
          rem.maxOutputTokens < MIN_REVIEW_OUTPUT_TOKENS + FORMAT_REPAIR_RESERVE_TOKENS
        ) {
          break;
        }
        const allowedReviewTurns = Math.max(1, rem.maxTurns - FORMAT_REPAIR_RESERVE_TURNS);
        const allowedReviewTools = rem.maxToolCalls;
        const reviewPrompt = [
          ARM3_SELF_REVIEW_PROMPT,
          "",
          `Shared-budget limit for this review round: at most ${allowedReviewTools} tool calls and ${allowedReviewTurns} turns remain. Do not repeat lookups already verified in the draft; target only checks that could prove the draft wrong, and stop well before ${allowedReviewTools} tool calls / ${allowedReviewTurns} turns to output <final_answer>.`,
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
          budget: {
            ...rem,
            maxTurns: allowedReviewTurns,
            maxOutputTokens: Math.max(1, rem.maxOutputTokens - FORMAT_REPAIR_RESERVE_TOKENS),
          },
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
  /** Max number of cases to execute concurrently (default 2, max 3). Within each case, the 4 arms run in seeded order. */
  concurrency?: number;
  /** When true, resume an existing run directory by skipping completed valid case×arm artifacts without overwriting them. */
  resume?: boolean;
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
  resumedCount: number;
}

interface ArmCheckpoint {
  caseId: string;
  arm: FormalAblationArmId;
  answerSha256: string;
  wordCount: number;
  empty: boolean;
  reviewRoundsCompleted: number;
  formatRepairUsed: boolean;
  spreadRepairUsed: boolean;
  spreadChecked: boolean;
}

function atomicWriteText(filePath: string, content: string, mode?: number): void {
  mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.tmp.${process.pid}.${randomBytes(4).toString("hex")}`;
  writeFileSync(tmpPath, content, mode !== undefined ? { encoding: "utf8", mode } : "utf8");
  if (mode !== undefined) chmodSync(tmpPath, mode);
  renameSync(tmpPath, filePath);
}

function validateAblationConcurrency(concurrency: number): number {
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > MAX_ABLATION_CONCURRENCY) {
    throw new Error(`--concurrency must be an integer between 1 and ${MAX_ABLATION_CONCURRENCY}, got ${concurrency}`);
  }
  return concurrency;
}

async function runCasesWithConcurrency<T>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  const limit = Math.min(validateAblationConcurrency(concurrency), Math.max(1, items.length));
  let nextIdx = 0;
  const errors: unknown[] = [];
  // After a failure no new case starts, but a running case finishes. Closing the proxy under it would fail its calls,
  // and it would then save those failures as final empty answers.
  const loop = async () => {
    while (errors.length === 0 && nextIdx < items.length) {
      try {
        await worker(items[nextIdx++]);
      } catch (error) {
        errors.push(error);
      }
    }
  };
  await Promise.all(Array.from({ length: limit }, () => loop()));
  if (errors.length) throw errors[0];
}

function loadValidCompletedArm(
  outDir: string,
  caseId: string,
  arm: FormalAblationArmId,
  configs: FormalArmConfig[],
): { outcome: ArmRunOutcome; spreadChecked: boolean } | null {
  const ledgerPath = path.join(outDir, "ledgers", `${caseId}__${arm}__1.json`);
  if (!existsSync(ledgerPath)) return null;
  let ledger: FormalRunLedger;
  try {
    ledger = JSON.parse(readFileSync(ledgerPath, "utf8")) as FormalRunLedger;
  } catch {
    return null;
  }
  if (ledger.caseId !== caseId || ledger.arm !== arm) return null;
  if (checkFormalLedger(ledger, configs).length > 0) return null;

  const cpPath = path.join(outDir, "checkpoints", `${caseId}__${arm}__1.json`);
  let cp: Partial<ArmCheckpoint> | null = null;
  if (existsSync(cpPath)) {
    try {
      cp = JSON.parse(readFileSync(cpPath, "utf8")) as Partial<ArmCheckpoint>;
    } catch {
      cp = null;
    }
  }

  const finalAttempt = ledger.attempts.at(-1)!;
  const empty = finalAttempt.status !== "ok";
  let answerText = "";
  let words = 0;

  if (!empty) {
    const cfg = configs.find((c) => c.arm === arm)!;
    const fmt = checkMechanicalFormat(finalAttempt.outputText ?? "", cfg.formatConstraints);
    if (!fmt.ok) return null;
    answerText = fmt.text;
    words = fmt.words;
  }
  // The checkpoint is written just before the ledger. After a crash between the two it describes a repair that the ledger
  // never recorded, so the ledger's answer stands and the word-gap check runs again.
  const inStep = cp?.answerSha256 === sha256(answerText);

  const transcriptPath = path.join(outDir, "transcripts", `${caseId}__${arm}__1.jsonl`);
  const transcriptText = existsSync(transcriptPath) ? readFileSync(transcriptPath, "utf8") : "";
  const transcripts = transcriptText ? [transcriptText] : [];

  return {
    outcome: {
      ledger,
      answerText,
      empty,
      wordCount: words,
      reviewRoundsCompleted: typeof cp?.reviewRoundsCompleted === "number" ? cp.reviewRoundsCompleted : 0,
      formatRepairUsed: Boolean(cp?.formatRepairUsed),
      spreadRepairUsed: inStep && Boolean(cp?.spreadRepairUsed),
      transcripts,
    },
    spreadChecked: inStep && Boolean(cp?.spreadChecked),
  };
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
  const concurrency = validateAblationConcurrency(opts.concurrency ?? DEFAULT_ABLATION_CONCURRENCY);
  const resume = Boolean(opts.resume);
  const outDir = path.resolve(opts.outDir);
  const armKeyPath = path.resolve(opts.armKeyPath ?? `${outDir}.arm-key.json`);
  const blindDir = path.resolve(opts.blindDir ?? `${outDir}.blind`);
  const inside = (child: string, parent: string) => child === parent || child.startsWith(parent + path.sep);
  if (inside(armKeyPath, blindDir) || inside(outDir, blindDir) || inside(blindDir, outDir)) {
    throw new Error("the blind packet needs a directory of its own, apart from the arm key and the arm-named ledgers");
  }
  if (!resume) {
    for (const dir of [outDir, blindDir]) {
      if (existsSync(dir) && readdirSync(dir).length > 0) throw new Error(`${dir} is not empty: without --resume a run is never resumed or overwritten`);
    }
    if (existsSync(armKeyPath)) throw new Error(`${armKeyPath} already exists: refusing to overwrite an arm key`);
  }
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

  // Validate existing configs.json when resuming so a drifted config cannot mix with prior ledgers
  const existingConfigsPath = path.join(outDir, "configs.json");
  if (resume && existsSync(existingConfigsPath)) {
    const prevConfigs = JSON.parse(readFileSync(existingConfigsPath, "utf8")) as FormalArmConfig[];
    const prevShas = new Map(prevConfigs.map((c) => [c.arm, formalConfigSha(c)]));
    for (const cfg of configs) {
      if (prevShas.get(cfg.arm) !== formalConfigSha(cfg)) {
        throw new Error(`cannot --resume ${outDir}: config for arm ${cfg.arm} does not match configs.json`);
      }
    }
  }

  // configs.json does not cover the questions, so answers to an edited case file would otherwise mix with the old ones.
  const inputsPath = path.join(outDir, "inputs.json");
  const inputs = { runId: opts.runId, seed, casesSha256: sha256(JSON.stringify(opts.cases)), maxReviewRounds: opts.maxReviewRounds ?? ARM3_MAX_REVIEW_ROUNDS };
  if (resume && existsSync(existingConfigsPath)) {
    const before = existsSync(inputsPath) ? readFileSync(inputsPath, "utf8") : "missing";
    if (before !== JSON.stringify(inputs, null, 2)) throw new Error(`cannot --resume ${outDir}: the run id, seed, cases or review rounds do not match inputs.json`);
  }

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
  mkdirSync(path.join(outDir, "checkpoints"), { recursive: true });
  chmodSync(outDir, 0o700); // ledgers name the arm
  mkdirSync(blindDir, { recursive: true });
  mkdirSync(path.dirname(armKeyPath), { recursive: true });

  // Written before the first call, so a crash cannot lose the salt behind ids already in use.
  // On --resume, reuse the exact blindingSalt from armKeyPath so blinded answer IDs stay identical.
  let blindingSalt: string;
  let createdAt = new Date().toISOString();
  if (resume && existsSync(armKeyPath)) {
    const existingKey = JSON.parse(readFileSync(armKeyPath, "utf8")) as Partial<ArmKeyFile>;
    if (
      existingKey.runId !== opts.runId ||
      existingKey.seed !== seed ||
      typeof existingKey.blindingSalt !== "string" ||
      !/^[0-9a-f]{64}$/.test(existingKey.blindingSalt)
    ) {
      throw new Error(`cannot --resume: ${armKeyPath} does not match runId=${opts.runId}, seed=${seed}, or has an invalid blindingSalt`);
    }
    blindingSalt = existingKey.blindingSalt;
    createdAt = existingKey.createdAt ?? createdAt;
  } else if (resume && existsSync(existingConfigsPath)) {
    throw new Error(`cannot --resume ${outDir}: ${armKeyPath} is missing (blindingSalt cannot be regenerated)`);
  } else {
    blindingSalt = randomBytes(32).toString("hex");
  }

  const writeArmKey = (entries: ArmKeyEntry[], exclusive: boolean): ArmKeyFile => {
    const key: ArmKeyFile = { runId: opts.runId, createdAt, seed, blindingSalt, entries };
    if (exclusive) {
      writeFileSync(armKeyPath, JSON.stringify(key, null, 2), { mode: 0o600, flag: "wx" });
    } else {
      atomicWriteText(armKeyPath, JSON.stringify(key, null, 2), 0o600);
    }
    return key;
  };
  if (!existsSync(armKeyPath)) {
    writeArmKey([], true);
  }
  if (!existsSync(existingConfigsPath)) {
    atomicWriteText(inputsPath, JSON.stringify(inputs, null, 2));
    atomicWriteText(existingConfigsPath, JSON.stringify(configs, null, 2));
  }

  const persistArmArtifacts = (caseId: string, arm: FormalAblationArmId, outcome: ArmRunOutcome, spreadChecked: boolean) => {
    const answerSha256 = sha256(outcome.answerText);
    atomicWriteText(path.join(outDir, "blobs", `${answerSha256}.txt`), outcome.answerText);
    // The provider's full event streams: the only record of what each tool actually served.
    atomicWriteText(path.join(outDir, "transcripts", `${caseId}__${arm}__1.jsonl`), outcome.transcripts.join("\n"));
    const cp: ArmCheckpoint = {
      caseId,
      arm,
      answerSha256,
      wordCount: outcome.wordCount,
      empty: outcome.empty,
      reviewRoundsCompleted: outcome.reviewRoundsCompleted,
      formatRepairUsed: outcome.formatRepairUsed,
      spreadRepairUsed: outcome.spreadRepairUsed,
      spreadChecked,
    };
    atomicWriteText(path.join(outDir, "checkpoints", `${caseId}__${arm}__1.json`), JSON.stringify(cp, null, 2));
    // Last: --resume counts an arm as done when its ledger exists.
    atomicWriteText(path.join(outDir, "ledgers", `${caseId}__${arm}__1.json`), JSON.stringify(outcome.ledger, null, 2));
  };

  const outcomesByCase = new Map<string, Record<FormalAblationArmId, ArmRunOutcome>>();
  const interleaveOrder: Record<string, FormalAblationArmId[]> = {};
  let resumedCount = 0;

  try {
    // Run up to `concurrency` cases concurrently; within each case the 4 arms run in their seeded random order
    // so all 4 arms of a case stay close together in time.
    await runCasesWithConcurrency(opts.cases, concurrency, async (caseItem) => {
      const order = interleaveArmsForCase(caseItem.caseId, seed);
      interleaveOrder[caseItem.caseId] = order;

      const caseOutcomes = {} as Record<FormalAblationArmId, ArmRunOutcome>;
      let allResumedAndSpreadChecked = true;

      for (const arm of order) {
        if (resume) {
          const loaded = loadValidCompletedArm(outDir, caseItem.caseId, arm, configs);
          if (loaded) {
            caseOutcomes[arm] = loaded.outcome;
            resumedCount++;
            if (!loaded.spreadChecked) allResumedAndSpreadChecked = false;
            continue;
          }
        }
        allResumedAndSpreadChecked = false;
        const cfg = configsByArm.get(arm)!;
        const outcome = await runSingleArmForCase({
          adapter,
          config: cfg,
          protocolText: protocolByArm[arm],
          caseItem,
          maxReviewRounds: opts.maxReviewRounds,
        });
        caseOutcomes[arm] = outcome;
        // Atomic per-answer write immediately upon arm completion for crash-safe resume
        persistArmArtifacts(caseItem.caseId, arm, outcome, false);
      }

      // Within-case <=50-word spread repair (asks the arm furthest from 500 words to adjust)
      if (!allResumedAndSpreadChecked) {
        await repairCaseWordSpread(caseOutcomes, configsByArm, adapter);
        for (const arm of FORMAL_ABLATION_ARM_IDS) {
          persistArmArtifacts(caseItem.caseId, arm, caseOutcomes[arm], true);
        }
      }

      outcomesByCase.set(caseItem.caseId, caseOutcomes);
    });
  } finally {
    if (proxyToClose) await proxyToClose();
  }

  const ledgers: FormalRunLedger[] = [];
  const blindAnswers: BlindAnswerRecord[] = [];
  const armKeyEntries: ArmKeyEntry[] = [];
  const emptyCountsByArm: Record<FormalAblationArmId, number> = {
    evidence_only: 0,
    evidence_plus_formal: 0,
    evidence_plus_review: 0,
    web_only: 0,
  };
  const arm3ReviewCounts: Record<string, number> = {};
  const formatProblems: string[] = [];
  let verifierRuns = 0;

  for (const caseItem of opts.cases) {
    const caseOutcomes = outcomesByCase.get(caseItem.caseId)!;
    const nonEmptyForFormat: Record<string, string> = {};
    for (const arm of FORMAL_ABLATION_ARM_IDS) {
      const outcome = caseOutcomes[arm];
      ledgers.push(outcome.ledger);

      const answerSha256 = sha256(outcome.answerText);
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

  // Sort blind answers strictly by blind answerId (zero arm identity)
  blindAnswers.sort((a, b) => a.answerId.localeCompare(b.answerId));
  armKeyEntries.sort((a, b) => a.answerId.localeCompare(b.answerId));

  atomicWriteText(path.join(blindDir, "blind-answers.json"), JSON.stringify(blindAnswers, null, 2));
  const armKey = writeArmKey(armKeyEntries, false);

  const caseIds = opts.cases.map((c) => c.caseId);
  const parityProblems = checkFormalRuns(ledgers, configs, caseIds, 1);

  const summary = {
    runId: opts.runId,
    model,
    effort,
    budget: FORMAL_ABLATION_BUDGET,
    seed,
    concurrency,
    resumedCount,
    cases: caseIds.length,
    totalAnswers: blindAnswers.length,
    emptyCountsByArm,
    verifierRuns,
    arm3ReviewCounts,
    interleaveOrder,
    parityProblems,
    formatProblems,
  };
  atomicWriteText(path.join(outDir, "summary.json"), JSON.stringify(summary, null, 2));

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
    resumedCount,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Dev-12 Readiness Gate Checker (PREREGISTRATION.md Section 1.3)
// ---------------------------------------------------------------------------------------------------------------

export interface NumericSummary {
  min: number;
  median: number;
  mean: number;
  max: number;
}

export interface ArmReadinessMetrics {
  runs: number;
  okRuns: number;
  emptyRuns: number;
  capHits: number;
  turns: NumericSummary;
  toolCalls: NumericSummary;
  outputTokens: NumericSummary & { total: number };
  inputTokens: NumericSummary & { total: number };
  wallTimeMs: NumericSummary;
  wordCount: NumericSummary;
}

export interface ReadinessGateReport {
  runDir: string;
  totalCases: number;
  passed: boolean;
  checks: {
    formalVerifierCompleted: { passed: boolean; actual: number; required: number; failingCaseIds: string[] };
    /** Line 2: the independent planted-fault receipt for the verifier now in the tree. */
    verifierCalibration: { passed: boolean; problems: string[] };
    formalGraphRetrieval: { passed: boolean; actual: number; required: number; retrievedCaseIds: string[] };
    capHitsPerArm: {
      passed: boolean;
      maxAllowedPerArm: number;
      byArm: Record<FormalAblationArmId, number>;
      failingArms: FormalAblationArmId[];
    };
    arm3ReviewPerformed: { passed: boolean; actual: number; required: number; failingCaseIds: string[] };
    /** Reported, not one of the five lines. */
    wordSpreadCompliance: {
      passed: boolean;
      compliantCases: number;
      totalCases: number;
      maxObservedSpread: number;
      formatProblems: string[];
    };
  };
  metricsByArm: Record<FormalAblationArmId, ArmReadinessMetrics>;
  failures: string[];
}

function summarizeNumbers(values: number[]): NumericSummary {
  if (values.length === 0) return { min: 0, median: 0, mean: 0, max: 0 };
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  const mean = sorted.reduce((s, v) => s + v, 0) / sorted.length;
  return { min: sorted[0], median, mean: Math.round(mean * 100) / 100, max: sorted[sorted.length - 1] };
}

function isParseableJsonObject(raw: string): boolean {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Boolean(parsed && typeof parsed === "object" && !Array.isArray(parsed));
  } catch {
    return false;
  }
}

function attemptHitCap(a: Attempt, budget = FORMAL_ABLATION_BUDGET): boolean {
  if (a.status === "timeout") return true;
  if (a.turns >= budget.maxTurns) return true;
  if (a.toolCalls.length >= budget.maxToolCalls) return true;
  if (a.latencyMs >= budget.timeoutMs) return true;
  if (a.error && /exceeded the (?:turn budget|tool-call budget|timeout)/i.test(a.error)) return true;
  return false;
}

/** The text of a tool result. Claude sends a list of text parts, and stringifying that would escape the JSON inside. */
function toolResultText(content: unknown): string {
  if (typeof content === "string") return content;
  return (Array.isArray(content) ? (content as { text?: unknown }[]) : []).map((p) => (typeof p?.text === "string" ? p.text : "")).join("\n");
}

const CALIBRATED_FILES = { verifier: "verifier.ts", evaluator: "evaluator.ts", store: "edition-store.ts" } as const;

const VerifierReceipt = z.object({
  sha256: z.object({ verifier: z.string(), evaluator: z.string(), store: z.string() }),
  overall: z.object({ caught: z.int(), faults: z.int(), falseAlarms: z.int(), sound: z.int() }),
  perCheck: z.array(z.object({ name: z.string(), faults: z.int() })),
});

/**
 * Section 1.3 line 2: at least 80% of at least 40 planted faults found, at least 5 planted in each of the seven checks,
 * and false alarms on at most 10% of at least 40 sound items. A receipt for an older verifier says nothing about this one.
 */
export function checkVerifierCalibration(receiptPath: string | undefined, formalMcpDir: string): string[] {
  if (!receiptPath) return ["no verifier calibration receipt given"];
  const parsed = VerifierReceipt.safeParse(JSON.parse(readFileSync(receiptPath, "utf8")));
  if (!parsed.success) return parsed.error.issues.map((i) => `receipt ${i.path.join(".")}: ${i.message}`);
  const { overall, perCheck, sha256: hashes } = parsed.data;
  const problems: string[] = [];
  if (overall.faults < 40) problems.push(`${overall.faults} planted faults, needs 40`);
  if (overall.sound < 40) problems.push(`${overall.sound} sound items, needs 40`);
  if (overall.caught < 0.8 * overall.faults) problems.push(`found ${overall.caught}/${overall.faults} planted faults, needs 80%`);
  if (overall.falseAlarms > 0.1 * overall.sound) problems.push(`false alarms on ${overall.falseAlarms}/${overall.sound} sound items, limit 10%`);
  if (new Set(perCheck.map((c) => c.name)).size !== 7) problems.push("receipt does not cover the seven checks");
  for (const c of perCheck) if (c.faults < 5) problems.push(`${c.name}: ${c.faults} planted faults, needs 5`);
  for (const [name, file] of Object.entries(CALIBRATED_FILES) as [keyof typeof CALIBRATED_FILES, string][]) {
    if (sha256(readFileSync(path.join(formalMcpDir, file), "utf8")) !== hashes[name]) problems.push(`${file} has changed since the calibration`);
  }
  return problems;
}

function transcriptRetrievedGraphObject(transcript: string): boolean {
  const events = transcript.split("\n").flatMap((line) => {
    try {
      const e: unknown = JSON.parse(line);
      return e && typeof e === "object" ? [e as Record<string, unknown>] : [];
    } catch {
      return [];
    }
  });
  const graphCallIds = new Set<unknown>();
  for (const e of events) {
    const content = (e.message as { content?: unknown } | undefined)?.content;
    for (const part of Array.isArray(content) ? (content as Record<string, unknown>[]) : []) {
      if (part.type === "tool_use" && GRAPH_RETRIEVAL_TOOLS.has(String(part.name))) {
        graphCallIds.add(part.id);
      }
      if (part.type === "tool_result" && graphCallIds.has(part.tool_use_id) && !part.is_error) {
        const text = toolResultText(part.content);
        // The first "covered" key is the reply's own. The quoted evidence below it may say "not covered" about anything.
        if (/"covered"\s*:\s*(true|false)\b/.exec(text)?.[1] === "true") return true;
      }
    }
  }
  return false;
}

const READINESS_CASES = 12;

/**
 * Checks the five lines of PREREGISTRATION.md Section 1.3 on a run directory:
 *   1. 12/12 `evidence_plus_formal` runs hold a parseable argument and a completed verifier call.
 *   2. The verifier passed its independent planted-fault calibration (`verifierCalibrationPath`), at its present code.
 *   3. >= 8/12 `evidence_plus_formal` runs retrieved a graph object. Whether it was relevant to the choice needs a reader.
 *   4. <= 1/12 runs per arm hit the turn, call or time cap.
 *   5. 12/12 `evidence_plus_review` runs show the review pass.
 * It needs exactly 12 cases with all four arms. Use of turns, calls, tokens and time, and word spread, are reported beside it.
 */
export function checkReadinessGate(runDir: string, opts: { verifierCalibrationPath?: string; formalMcpDir?: string } = {}): ReadinessGateReport {
  const formalMcpDir = opts.formalMcpDir ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../formal-mcp");
  const dir = path.resolve(runDir);
  const ledgersDir = path.join(dir, "ledgers");
  if (!existsSync(ledgersDir)) {
    throw new Error(`readiness gate: ledgers directory not found at ${ledgersDir}`);
  }

  const ledgerFiles = readdirSync(ledgersDir).filter((f) => f.endsWith(".json") && !f.includes(".tmp.")).sort();
  if (ledgerFiles.length === 0) {
    throw new Error(`readiness gate: no ledger files found in ${ledgersDir}`);
  }

  const ledgers: FormalRunLedger[] = ledgerFiles.map((f) => JSON.parse(readFileSync(path.join(ledgersDir, f), "utf8")) as FormalRunLedger);
  const configsPath = path.join(dir, "configs.json");
  const configs: FormalArmConfig[] = existsSync(configsPath)
    ? (JSON.parse(readFileSync(configsPath, "utf8")) as FormalArmConfig[])
    : [];
  const budgetByArm = new Map(configs.map((c) => [c.arm, c.budget]));

  const summaryPath = path.join(dir, "summary.json");
  const summaryJson = existsSync(summaryPath)
    ? (JSON.parse(readFileSync(summaryPath, "utf8")) as { arm3ReviewCounts?: Record<string, number> })
    : {};

  const caseIds = [...new Set(ledgers.map((l) => l.caseId))].sort();
  const totalCases = caseIds.length;
  const requiredGraphRetrievals = 8;
  const maxCapHitsPerArm = 1;

  const ledgerByKey = new Map(ledgers.map((l) => [`${l.caseId}|${l.arm}`, l]));
  const loadCheckpoint = (caseId: string, arm: FormalAblationArmId): Partial<ArmCheckpoint> | null => {
    const p = path.join(dir, "checkpoints", `${caseId}__${arm}__1.json`);
    if (!existsSync(p)) return null;
    try {
      return JSON.parse(readFileSync(p, "utf8")) as Partial<ArmCheckpoint>;
    } catch {
      return null;
    }
  };
  const loadAnswerText = (caseId: string, arm: FormalAblationArmId, ledger: FormalRunLedger): string => {
    const finalAttempt = ledger.attempts.at(-1)!;
    if (finalAttempt.status !== "ok") return "";
    const cp = loadCheckpoint(caseId, arm);
    if (typeof cp?.answerSha256 === "string") {
      const blobPath = path.join(dir, "blobs", `${cp.answerSha256}.txt`);
      if (existsSync(blobPath)) return readFileSync(blobPath, "utf8");
    }
    const extracted = extractFinalAnswer(finalAttempt.outputText ?? "");
    return extracted.ok ? normalizeFormat(extracted.answer).text : "";
  };

  // Lines 1 and 3: the argument, the verifier call and graph retrieval
  const formalVerifierFailing: string[] = [];
  const formalGraphRetrieved: string[] = [];
  for (const caseId of caseIds) {
    const l = ledgerByKey.get(`${caseId}|evidence_plus_formal`);
    const finalAttempt = l?.attempts.at(-1);
    const hasCompletedVerifier = Boolean(
      finalAttempt?.status === "ok" &&
        finalAttempt.toolCalls.some((tc) => tc.name === VERIFIER_TOOL && tc.status === "ok"),
    );
    // The server refuses a malformed argument, so one it accepted is parseable. It arrives by either tool.
    const hasArgument = Boolean(
      finalAttempt?.toolCalls.some(
        (tc) =>
          tc.status === "ok" &&
          isParseableJsonObject(tc.input) &&
          (tc.name === "mcp__onco__build_argument_graph" || (tc.name === VERIFIER_TOOL && Boolean((JSON.parse(tc.input) as { graph?: unknown }).graph))),
      ),
    );
    if (!hasCompletedVerifier || !hasArgument) {
      formalVerifierFailing.push(caseId);
    }

    const transcriptPath = path.join(dir, "transcripts", `${caseId}__evidence_plus_formal__1.jsonl`);
    const transcript = existsSync(transcriptPath) ? readFileSync(transcriptPath, "utf8").trim() : "";
    let retrieved = false;
    if (transcript) {
      retrieved = transcriptRetrievedGraphObject(transcript);
    } else if (finalAttempt?.status === "ok") {
      retrieved = finalAttempt.toolCalls.some((tc) => GRAPH_RETRIEVAL_TOOLS.has(tc.name) && tc.status === "ok");
    }
    if (retrieved) formalGraphRetrieved.push(caseId);
  }

  // Line 4: cap hits and metrics by arm
  const capHitsByArm: Record<FormalAblationArmId, number> = {
    evidence_only: 0,
    evidence_plus_formal: 0,
    evidence_plus_review: 0,
    web_only: 0,
  };
  const metricsByArm = {} as Record<FormalAblationArmId, ArmReadinessMetrics>;

  for (const arm of FORMAL_ABLATION_ARM_IDS) {
    const budget = budgetByArm.get(arm) ?? FORMAL_ABLATION_BUDGET;
    const armLedgers = caseIds.map((c) => ledgerByKey.get(`${c}|${arm}`)).filter((x): x is FormalRunLedger => Boolean(x));
    const turnsArr: number[] = [];
    const callsArr: number[] = [];
    const outTokArr: number[] = [];
    const inTokArr: number[] = [];
    const timeArr: number[] = [];
    const wordArr: number[] = [];
    let okRuns = 0;
    let emptyRuns = 0;
    let capHits = 0;

    for (const l of armLedgers) {
      const finalAttempt = l.attempts.at(-1)!;
      if (finalAttempt.status === "ok") {
        okRuns++;
        const text = loadAnswerText(l.caseId, arm, l);
        wordArr.push(wordCount(text));
      } else {
        emptyRuns++;
      }
      if (l.attempts.some((a) => attemptHitCap(a, budget))) {
        capHits++;
      }
      const totalTurns = l.attempts.reduce((s, a) => s + a.turns, 0);
      const totalCalls = l.attempts.reduce((s, a) => s + a.toolCalls.length, 0);
      const totalOut = l.attempts.reduce((s, a) => s + a.tokens.output, 0);
      const totalIn = l.attempts.reduce((s, a) => s + a.tokens.input, 0);
      const totalMs = l.attempts.reduce((s, a) => s + a.latencyMs, 0);
      turnsArr.push(totalTurns);
      callsArr.push(totalCalls);
      outTokArr.push(totalOut);
      inTokArr.push(totalIn);
      timeArr.push(totalMs);
    }

    capHitsByArm[arm] = capHits;
    metricsByArm[arm] = {
      runs: armLedgers.length,
      okRuns,
      emptyRuns,
      capHits,
      turns: summarizeNumbers(turnsArr),
      toolCalls: summarizeNumbers(callsArr),
      outputTokens: { ...summarizeNumbers(outTokArr), total: outTokArr.reduce((s, v) => s + v, 0) },
      inputTokens: { ...summarizeNumbers(inTokArr), total: inTokArr.reduce((s, v) => s + v, 0) },
      wallTimeMs: summarizeNumbers(timeArr),
      wordCount: summarizeNumbers(wordArr),
    };
  }

  const failingCapArms = FORMAL_ABLATION_ARM_IDS.filter((arm) => capHitsByArm[arm] > maxCapHitsPerArm);

  // Line 5: 100% of evidence_plus_review runs visibly perform the review pass
  const arm3Failing: string[] = [];
  for (const caseId of caseIds) {
    const l = ledgerByKey.get(`${caseId}|evidence_plus_review`);
    const finalAttempt = l?.attempts.at(-1);
    const cp = loadCheckpoint(caseId, "evidence_plus_review");
    const cpRounds = typeof cp?.reviewRoundsCompleted === "number" ? cp.reviewRoundsCompleted : null;
    const summaryRounds = typeof summaryJson.arm3ReviewCounts?.[caseId] === "number" ? summaryJson.arm3ReviewCounts[caseId] : null;
    const rounds = cpRounds ?? summaryRounds;
    const visiblyReviewed =
      finalAttempt?.status === "ok" &&
      (rounds !== null ? rounds >= 1 : finalAttempt.rawOutput.includes("---STEP---"));
    if (!visiblyReviewed) arm3Failing.push(caseId);
  }

  // Word-spread compliance across all cases (reported)
  const formatProblems: string[] = [];
  let compliantCases = 0;
  let maxObservedSpread = 0;
  for (const caseId of caseIds) {
    const nonEmpty: Record<string, string> = {};
    const counts: number[] = [];
    for (const arm of FORMAL_ABLATION_ARM_IDS) {
      const l = ledgerByKey.get(`${caseId}|${arm}`);
      if (!l) continue;
      const text = loadAnswerText(caseId, arm, l);
      if (text) {
        nonEmpty[arm] = text;
        counts.push(wordCount(text));
      }
    }
    if (counts.length >= 2) {
      const spread = Math.max(...counts) - Math.min(...counts);
      if (spread > maxObservedSpread) maxObservedSpread = spread;
    }
    const probs = Object.keys(nonEmpty).length > 0 ? checkFormalWordFormat(caseId, nonEmpty, FORMAL_ABLATION_FORMAT) : [];
    if (probs.length === 0) compliantCases++;
    else formatProblems.push(...probs);
  }

  const calibrationProblems = checkVerifierCalibration(opts.verifierCalibrationPath, formalMcpDir);
  const line1Passed = formalVerifierFailing.length === 0;
  const line2Passed = calibrationProblems.length === 0;
  const line3Passed = formalGraphRetrieved.length >= requiredGraphRetrievals;
  const line4Passed = failingCapArms.length === 0;
  const line5Passed = arm3Failing.length === 0;

  const failures: string[] = [];
  if (totalCases !== READINESS_CASES) failures.push(`the gate needs ${READINESS_CASES} dev cases, found ${totalCases}`);
  const invalid = configs.length ? checkFormalRuns(ledgers, configs, caseIds, 1) : ["configs.json is missing"];
  if (invalid.length) failures.push(`run is not valid: ${invalid.join("; ")}`);
  if (!line1Passed) {
    failures.push(`line 1 (argument and verifier): ${totalCases - formalVerifierFailing.length}/${totalCases} passed (failing: ${formalVerifierFailing.join(", ")})`);
  }
  if (!line2Passed) failures.push(`line 2 (verifier calibration): ${calibrationProblems.join("; ")}`);
  if (!line3Passed) {
    failures.push(`line 3 (graph retrieval): ${formalGraphRetrieved.length}/${totalCases} retrieved a graph object (required >= ${requiredGraphRetrievals})`);
  }
  if (!line4Passed) {
    failures.push(`line 4 (cap hits): arms exceeding <= ${maxCapHitsPerArm} cap hits: ${failingCapArms.map((a) => `${a}=${capHitsByArm[a]}`).join(", ")}`);
  }
  if (!line5Passed) {
    failures.push(`line 5 (arm 3 review pass): ${totalCases - arm3Failing.length}/${totalCases} performed review (failing: ${arm3Failing.join(", ")})`);
  }

  return {
    runDir: dir,
    totalCases,
    passed: failures.length === 0,
    checks: {
      formalVerifierCompleted: {
        passed: line1Passed,
        actual: totalCases - formalVerifierFailing.length,
        required: totalCases,
        failingCaseIds: formalVerifierFailing,
      },
      verifierCalibration: { passed: line2Passed, problems: calibrationProblems },
      formalGraphRetrieval: {
        passed: line3Passed,
        actual: formalGraphRetrieved.length,
        required: requiredGraphRetrievals,
        retrievedCaseIds: formalGraphRetrieved,
      },
      capHitsPerArm: {
        passed: line4Passed,
        maxAllowedPerArm: maxCapHitsPerArm,
        byArm: capHitsByArm,
        failingArms: failingCapArms,
      },
      arm3ReviewPerformed: {
        passed: line5Passed,
        actual: totalCases - arm3Failing.length,
        required: totalCases,
        failingCaseIds: arm3Failing,
      },
      wordSpreadCompliance: {
        passed: formatProblems.length === 0,
        compliantCases,
        totalCases,
        maxObservedSpread,
        formatProblems,
      },
    },
    metricsByArm,
    failures,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// CLI Entrypoint
// ---------------------------------------------------------------------------------------------------------------

const isMain =
  typeof process !== "undefined" &&
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

// A function, because tsx cannot load a file with a top-level await.
async function main(): Promise<void> {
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
      concurrency: { type: "string", default: String(DEFAULT_ABLATION_CONCURRENCY) },
      resume: { type: "boolean", default: false },
      "check-readiness": { type: "boolean", default: false },
      "verifier-calibration": { type: "string" },
      proxy: { type: "string" },
      "dry-run": { type: "boolean", default: false },
    },
  });

  if (values["check-readiness"]) {
    if (!values.out) {
      console.error("Usage: ablation-runner.ts --check-readiness --out <run-dir> --verifier-calibration <receipt.json>");
      process.exit(2);
    }
    const report = checkReadinessGate(values.out, { verifierCalibrationPath: values["verifier-calibration"] });
    console.log(JSON.stringify(report, null, 2));
    process.exit(report.passed ? 0 : 1);
  }

  if (!values.cases || !values.notes || !values.out || !values["run-id"]) {
    console.error(
      "Usage: ablation-runner.ts --run-id <id> --cases <cases.json> --notes <notes.json> --out <run-dir> " +
        "[--arm-key <path>] [--blind-dir <dir>] [--base-prompt <file>] [--formal-protocol <file>] [--review-protocol <file>] " +
        "[--seed <n>] [--concurrency 1..3] [--resume] [--proxy <url>] [--dry-run]\n" +
        "       ablation-runner.ts --check-readiness --out <run-dir> --verifier-calibration <receipt.json>",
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
  const concurrency = validateAblationConcurrency(Number(values.concurrency));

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
    concurrency,
    resume: Boolean(values.resume),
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
        resumedCount: result.resumedCount,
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

if (isMain) {
  main().catch((error: Error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
