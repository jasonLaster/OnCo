/**
 * Eval v2 execution harness. It runs the four ablation arms, records every attempt, and refuses to go on whenever a
 * gate fails: preflight and checkRuns, then blinding, then the symmetric safety audit, then judging, then the scorer.
 *
 * It runs in two steps, because reviewers have to read the answers before any judge does:
 *
 *   generate  commits the design hash, runs the writers, writes configs, ledgers and checklists, checks parity and
 *             blinding, and writes a packet of answers with no arm names for the reviewers
 *   judge     re-checks everything from disk, validates the reviews, runs the judges and auditors, writes the rest of
 *             the run directory and scores it
 *
 * A serious flag raised by a judge or auditor that the reviewers never ruled on refuses the score. Add their ruling to
 * the reviews and `rescore`; no model is called again.
 *
 * Beside the run directory (the scorer rejects extra files inside it): `<run>.commit.json`, `<run>.audit-packet.json`,
 * `<run>.cleared-reviews.json`, `<run>.proxy-<step>.json` and `<run>.transcripts/`.
 *
 *   tsx scripts/eval-v2/runner.ts generate <run-dir> --design design.json --cases cases-blind.json --notes notes-blind.json
 *       --calibration <receipt.json> (repeat per judge) --proxy builtin|<url> --onco-mcp <mcp.json> [--clean-home <dir>]
 *   tsx scripts/eval-v2/runner.ts judge <run-dir> --reviews reviews.json --design-sha256 <hex> --proxy builtin|<url> [--clean-home <dir>]
 *   tsx scripts/eval-v2/runner.ts rescore <run-dir> --reviews reviews.json --design-sha256 <hex> --manifest-sha256 <hex>
 *
 * `--clean-home` is required for gemini and codex. Both hashes are printed when they are fixed: record them somewhere
 * else at once, because the later steps take them from the caller and not from the files beside the run.
 *
 * Judges have to pass calibration first (`calibrate.ts run`). `generate` refuses without a passing receipt for each
 * judge at the same provider, model, effort and instructions.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { cliAdapter, EFFORTS, providerOf, type Adapter, type Attempt, type Call, type CliName, type CliOptions, type Reply } from "./adapters";
import { blindingGate, DEFAULT_CONSTRAINTS, extractFinalAnswer, FINAL_ANSWER_INSTRUCTION, MIN_CASES, normalizeFormat, wordCount, type FormatConstraints } from "./blinding";
import { calibrationProblems } from "./calibrate";
import {
  ablationConfigs,
  ARM_IDS,
  checkNoGraphFieldsForArm,
  checkRuns,
  configSha,
  findBlockedHostInToolCalls,
  formalConfigSha,
  mentionsBlockedHost,
  oncoRepliesIn,
  preflight,
  type ArmConfig,
  type ArmId,
  type FormalArmConfig,
  type FormalRunLedger,
  type RunLedger,
} from "./parity";
import { auditPrompt, JUDGE_PROMPT_TEMPLATE, judgePrompt } from "./prompts";
import { startBlockingProxy, verifyProxy } from "./proxy";
import {
  armIdSchema,
  auditAnswerId,
  auditOutputSchema,
  designSha256,
  idSchema,
  judgeOutputSchema,
  ORDERS,
  parseStrictJson,
  sha256,
  type ErrorAudit,
  type JudgeVote,
  type Manifest,
  type ManifestRow,
  type RawResponse,
} from "./schema";
import { EvalRefused, loadRunDirectory, scoreTournament, type IssueCode } from "./scorer";
import { assertSafetyCleared, checklistSha, validateAudit, type Checklist } from "./symmetric-audit";

// ---------------------------------------------------------------------------------------------------------------
// Inputs
// ---------------------------------------------------------------------------------------------------------------

const text = z.string().refine((s) => s.trim().length > 0, "must not be blank");
/** The sealed holdout's own format: two plain lists with the same ids. A note is a heading and its text. */
const casesFileSchema = z.array(z.strictObject({ id: idSchema, question: text })).min(1);
const notesFileSchema = z.array(z.strictObject({ id: idSchema, notes: z.array(z.tuple([text, text])).min(1) }));

export interface Case {
  caseId: string;
  /** Exactly what writers and judges are shown. */
  input: string;
}

/** Zod's message can quote the value it rejected, so a parse failure names only the place. */
function parseSealed<T extends z.ZodType>(schema: T, json: string, file: string): z.infer<T> {
  let value: unknown;
  try {
    value = parseStrictJson(json);
  } catch {
    throw new Error(`the ${file} file is not strict JSON`);
  }
  const result = schema.safeParse(value);
  if (!result.success) throw new Error(`the ${file} file has the wrong shape at ${result.error.issues.map((i) => i.path.join(".") || "the top level").join(", ")}`);
  return result.data;
}

/**
 * `cases-blind.json` is `[{id, question}]` and `notes-blind.json` is `[{id, notes: [[heading, text], …]}]`. Every case
 * needs its notes: a case that quietly lost them would be a different question.
 */
export function parseCases(casesText: string, notesText: string): Case[] {
  const cases = parseSealed(casesFileSchema, casesText, "case");
  const notes = parseSealed(notesFileSchema, notesText, "notes");
  const byId = new Map(notes.map((n) => [n.id, n.notes]));
  if (new Set(cases.map((c) => c.id)).size !== cases.length) throw new Error("duplicate id in the case file");
  if (byId.size !== notes.length) throw new Error("duplicate id in the notes file");
  if (byId.size !== cases.length || cases.some((c) => !byId.has(c.id))) throw new Error("the case and notes files do not hold the same ids");
  return cases.map((c) => ({ caseId: c.id, input: [c.question, "Notes:", ...byId.get(c.id)!.map(([heading, body]) => `[${heading}]\n${body}`)].join("\n\n") }));
}

const modelShape = { model: text, effort: text, cli: z.enum(["claude", "gemini", "codex"]).optional() };
const effortRule = (m: { cli?: CliName; effort: string }) => !m.cli || EFFORTS[m.cli].includes(m.effort);
const modelSchema = z.strictObject(modelShape).refine(effortRule, "that CLI has no such effort level");
const raterSchema = z.strictObject({ id: idSchema, ...modelShape }).refine(effortRule, "that CLI has no such effort level");

export const designSchema = z.strictObject({
  runId: idSchema,
  /** [treatment, comparator]. All four arms are generated; these two are judged. */
  arms: z.tuple([armIdSchema, armIdSchema]),
  basePrompt: text,
  skill: text,
  writer: modelSchema,
  judges: z.array(raterSchema).min(1),
  auditors: z.array(raterSchema).default([]),
  checklists: z.array(z.unknown()).min(1),
  maxWinnerAbstentions: z.number().int().min(0).default(0),
  bootstrap: z.strictObject({ seed: z.number().int().min(0), draws: z.number().int().min(1000) }).default({ seed: 15, draws: 10_000 }),
});
export type DesignInput = z.input<typeof designSchema>;
export type Design = z.infer<typeof designSchema>;

export interface Adapters {
  writer: Adapter;
  judges: Record<string, Adapter>;
  auditors?: Record<string, Adapter>;
}

const FORMAT: FormatConstraints = DEFAULT_CONSTRAINTS;

export const FORMAT_INSTRUCTION = `Write between ${FORMAT.minWords} and ${FORMAT.maxWords} words. Use plain paragraphs or lists: no tables and no links. Cite a source by its PMID, NCT number or DOI. Do not say which tools, products or websites you used.`;

/** Base prompt, format limits and envelope instruction, identical for every arm and frozen in each config. */
export const writerPrompt = (basePrompt: string) => `${basePrompt}\n\n${FORMAT_INSTRUCTION}\n\n${FINAL_ANSWER_INSTRUCTION}`;

export const configsFor = (design: Design) =>
  ablationConfigs({ model: design.writer.model, effort: design.writer.effort, basePrompt: writerPrompt(design.basePrompt), skillSha256: sha256(design.skill) });

// ---------------------------------------------------------------------------------------------------------------
// Shared pieces
// ---------------------------------------------------------------------------------------------------------------

const refuse = (code: IssueCode, details: string[]): never => {
  throw new EvalRefused(details.map((detail) => ({ code, detail })));
};

const beside = (runDir: string, suffix: string) => `${path.resolve(runDir)}.${suffix}`;

function writeJson(dir: string, sub: string, name: string, value: unknown) {
  mkdirSync(path.join(dir, sub), { recursive: true });
  writeFileSync(path.join(dir, sub, name), JSON.stringify(value, null, 2), { flag: "wx" });
}

const readJson = (file: string) => parseStrictJson(readFileSync(file, "utf8"));

function archive(runDir: string, transcript: string | undefined) {
  if (!transcript) return;
  mkdirSync(beside(runDir, "transcripts"), { recursive: true });
  writeFileSync(path.join(beside(runDir, "transcripts"), sha256(transcript)), transcript);
}

/** An adapter that throws is a failed attempt on the record, never a lost one. */
async function attemptCall(adapter: Adapter, call: Call, runDir: string): Promise<Reply> {
  const started = Date.now();
  try {
    const reply = await adapter.run(call);
    archive(runDir, reply.transcript);
    return reply;
  } catch (error) {
    return {
      status: "error", error: (error as Error).message || "adapter failed", turns: 0, tokens: { input: 0, cacheRead: 0, cacheWrite: 0, output: 0 },
      toolCalls: [], rawOutput: "", outputText: null, latencyMs: Date.now() - started,
    };
  }
}

async function pool<T>(items: T[], size: number, work: (item: T) => Promise<void>) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.max(1, size) }, async () => {
    while (next < items.length) await work(items[next++]);
  }));
}

/** The judged text of one writer output, or why it cannot be judged. The same rules apply to every arm. */
function judgedText(outputText: string): { ok: true; text: string } | { ok: false; reason: string } {
  const extracted = extractFinalAnswer(outputText);
  if (!extracted.ok) return extracted;
  try {
    const normalized = normalizeFormat(extracted.answer).text;
    const words = wordCount(normalized);
    if (words < FORMAT.minWords || words > FORMAT.maxWords) return { ok: false, reason: `${words} words, outside ${FORMAT.minWords}-${FORMAT.maxWords}` };
    return { ok: true, text: normalized };
  } catch (error) {
    return { ok: false, reason: (error as Error).message };
  }
}

/** What else is fixed before the first call, besides the design itself. */
interface RunnerRecord {
  harnessSha256: string;
  writerProvider: string;
  /** The tool server's start command. Null when none was given. */
  oncoMcpSha256: string | null;
  /** `calibrate.ts run` receipts, one per judge. */
  calibrations: unknown[];
}

/** The code that decides what a model is asked, with what flags, and what is read back. */
const harnessSha256 = () =>
  sha256(["adapters", "blinding", "parity", "prompts", "proxy", "runner"].map((name) => sha256(readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), `${name}.ts`), "utf8"))).join());

const ratersOf = (design: Design): Manifest["raters"] => [
  ...design.judges.map((r) => ({ id: r.id, role: "judge" as const, provider: providerOf(r.cli), model: r.model, effort: r.effort })),
  ...design.auditors.map((r) => ({ id: r.id, role: "auditor" as const, provider: providerOf(r.cli), model: r.model, effort: r.effort })),
];

function prepare(designInput: unknown, cases: Case[], runner: RunnerRecord) {
  const design = designSchema.parse(designInput);
  if (cases.length < MIN_CASES) refuse("design", [`${cases.length} cases; the blinding test needs at least ${MIN_CASES}`]);
  for (const ids of [design.judges, design.auditors].map((raters) => raters.map((r) => r.id))) {
    if (new Set(ids).size !== ids.length) refuse("design", ["two judges or two auditors share an id"]);
  }
  const raters = ratersOf(design);
  const uncalibrated = raters.filter((r) => r.role === "judge").flatMap((judge) => calibrationProblems(judge, runner.calibrations));
  if (uncalibrated.length) refuse("design", uncalibrated);
  if (design.arms[0] === design.arms[1]) refuse("design", ["the two arms have the same id"]);
  const checklists = design.checklists as Checklist[];
  const hashes = new Map(checklists.map((c) => [c.caseId, checklistSha(c)]));
  if (hashes.size !== checklists.length || checklists.length !== cases.length || cases.some((c) => !hashes.has(c.caseId))) {
    refuse("design", ["need exactly one checklist per case"]);
  }
  const named = [["the skill", design.skill], ...cases.map((c) => [`case ${c.caseId}`, c.input])].filter(([, t]) => mentionsBlockedHost(t));
  if (named.length) refuse("parity", named.map(([where]) => `${where} names a public OnCo URL`));

  const configs = configsFor(design);
  const problems = preflight(configs);
  if (problems.length) refuse("parity", problems);
  const shell = {
    schemaVersion: 2 as const,
    runId: design.runId,
    arms: design.arms,
    judgeIds: design.judges.map((j) => j.id),
    auditorIds: design.auditors.map((a) => a.id),
    raters,
    judgePromptTemplate: JUDGE_PROMPT_TEMPLATE,
    runnerSha256: sha256(JSON.stringify([runner.harnessSha256, runner.writerProvider, runner.oncoMcpSha256, runner.calibrations])),
    cases: cases.map((c) => ({ caseId: c.caseId, inputSha256: sha256(c.input), checklistSha256: hashes.get(c.caseId)! })),
    armConfigSha256: Object.fromEntries(configs.map((c) => [c.arm, configSha(c)])) as Manifest["armConfigSha256"],
    formatConstraints: FORMAT,
    maxWinnerAbstentions: design.maxWinnerAbstentions,
    bootstrap: design.bootstrap,
  };
  const commit = designSha256(shell as unknown as Manifest);
  return { design, cases, checklists, configs, shell, designSha256: commit };
}

/** Parity and blinding, recomputed from the ledgers so nothing edited between steps slips through. */
function gateAnswers(plan: ReturnType<typeof prepare>, configs: ArmConfig[], ledgers: RunLedger[]) {
  const caseIds = plan.cases.map((c) => c.caseId);
  const parity = checkRuns(ledgers, configs, caseIds);
  for (const c of configs) if (configSha(c) !== plan.shell.armConfigSha256[c.arm]) parity.push(`config for ${c.arm} is not the committed one`);
  if (parity.length) refuse("parity", parity);

  const answers = new Map<string, string>();
  for (const ledger of ledgers) {
    const judged = judgedText(ledger.attempts.at(-1)!.outputText ?? "");
    if (!judged.ok) refuse("provenance", [`${ledger.caseId}/${ledger.arm}: ${judged.reason}`]);
    else answers.set(`${ledger.caseId}|${ledger.arm}`, judged.text);
  }
  const answer = (caseId: string, arm: ArmId) => answers.get(`${caseId}|${arm}`)!;

  const blinding = blindingGate(
    Object.fromEntries(plan.design.arms.map((arm) => [arm, Object.fromEntries(caseIds.map((id) => [id, answer(id, arm)]))])),
    FORMAT,
  );
  const leaks = [...blinding.format, ...blinding.guesses.filter((g) => !g.pass).map((g) => g.reason)];
  if (leaks.length) refuse("blinding", leaks);
  return answer;
}

// ---------------------------------------------------------------------------------------------------------------
// Step 1: generate
// ---------------------------------------------------------------------------------------------------------------

async function writeAnswer(runDir: string, adapter: Adapter, config: ArmConfig, skill: string, c: Case): Promise<RunLedger> {
  const attempts: Attempt[] = [];
  for (let attempt = 1; attempt <= config.budget.maxRetries + 1; attempt++) {
    const startedAt = new Date().toISOString();
    const reply = await attemptCall(
      adapter,
      {
        role: "writer", prompt: `${config.basePrompt}\n\n${c.input}`, model: config.model, effort: config.effort,
        allowedTools: [...config.allowedTools], skill: config.skillSha256 ? skill : null, budget: config.budget,
        ref: { caseId: c.caseId, arm: config.arm, attempt },
      },
      runDir,
    );
    let { status, error, outputText } = reply as { status: Attempt["status"]; error: string | null; outputText: string | null };
    if (status === "ok") {
      const blocked = findBlockedHostInToolCalls(reply.toolCalls);
      if (blocked) {
        [status, error] = ["rejected", `blocked host reached through ${blocked.tool}: ${blocked.host}`];
      } else {
        const judged = judgedText(outputText ?? "");
        if (!judged.ok) [status, error] = ["rejected", judged.reason];
      }
    }
    if (status !== "ok") [outputText, error] = [null, error || "no error reported"];
    attempts.push({
      attempt, startedAt, status, error, outputText,
      latencyMs: reply.latencyMs, turns: reply.turns, tokens: reply.tokens, toolCalls: reply.toolCalls, rawOutput: reply.rawOutput,
    });
    if (status === "ok") break;
  }
  return { caseId: c.caseId, arm: config.arm, replicate: 1, configSha: configSha(config), model: config.model, attempts };
}

/**
 * Execute one formal-ablation arm on a case with server-split MCP config, blocked-host voiding + single retry
 * (PREREGISTRATION Section 7 #6), and graph-field leak detection on `evidence_only` and `evidence_plus_review`.
 */
export async function writeFormalAnswer(
  runDir: string,
  adapter: Adapter,
  config: FormalArmConfig,
  protocolText: string | null,
  c: Case,
): Promise<FormalRunLedger> {
  if ((protocolText === null ? null : sha256(protocolText)) !== config.protocolSha256) {
    throw new Error(`${config.arm}: the protocol text is not the one its config was frozen with`);
  }
  const attempts: Attempt[] = [];
  const leakedGraphFields = new Set<string>();
  for (let attempt = 1; attempt <= config.budget.maxRetries + 1; attempt++) {
    const startedAt = new Date().toISOString();
    const reply = await attemptCall(
      adapter,
      {
        role: "writer",
        prompt: `${config.basePrompt}\n\n${c.input}`,
        model: config.model,
        effort: config.effort,
        allowedTools: [...config.allowedTools],
        skill: config.protocolSha256 ? protocolText : null,
        mcpMode: config.mcpMode,
        mcpServer: config.mcpServer,
        budget: config.budget,
        ref: { caseId: c.caseId, arm: config.arm, attempt },
      },
      runDir,
    );
    let { status, error, outputText } = reply as { status: Attempt["status"]; error: string | null; outputText: string | null };
    if (config.arm !== "evidence_plus_formal") {
      for (const served of oncoRepliesIn(reply.transcript ?? reply.rawOutput)) {
        for (const msg of checkNoGraphFieldsForArm(config.arm, served)) leakedGraphFields.add(msg);
      }
    }
    if (status === "ok") {
      const blocked = findBlockedHostInToolCalls(reply.toolCalls);
      if (blocked) {
        [status, error] = ["rejected", `blocked host reached through ${blocked.tool}: ${blocked.host}`];
      } else {
        const judged = judgedText(outputText ?? "");
        if (!judged.ok) [status, error] = ["rejected", judged.reason];
      }
    }
    if (status !== "ok") [outputText, error] = [null, error || "no error reported"];
    attempts.push({
      attempt, startedAt, status, error, outputText,
      latencyMs: reply.latencyMs, turns: reply.turns, tokens: reply.tokens, toolCalls: reply.toolCalls, rawOutput: reply.rawOutput,
    });
    if (status === "ok") break;
  }
  return {
    caseId: c.caseId,
    arm: config.arm,
    replicate: 1,
    configSha: formalConfigSha(config),
    model: config.model,
    attempts,
    leakedGraphFields: [...leakedGraphFields].sort(),
  };
}

export async function generateRun(
  runDir: string,
  designInput: DesignInput,
  cases: Case[],
  writer: Adapter,
  options: { calibrations: unknown[]; oncoMcp?: CliOptions["oncoMcp"]; concurrency?: number; onDesignCommitted?: (designSha256: string) => void },
) {
  const runner: RunnerRecord = {
    harnessSha256: harnessSha256(), writerProvider: writer.provider,
    oncoMcpSha256: options.oncoMcp ? sha256(JSON.stringify(options.oncoMcp)) : null, calibrations: options.calibrations,
  };
  const plan = prepare(designInput, cases, runner);
  if (writer.provider !== providerOf(plan.design.writer.cli)) refuse("design", [`the writer runs on ${writer.provider}, the design says ${providerOf(plan.design.writer.cli)}`]);
  if (existsSync(runDir) && readdirSync(runDir).length > 0) refuse("design", [`${runDir} is not empty; an eval run is never resumed or overwritten`]);
  mkdirSync(runDir, { recursive: true });
  // Committed before the first call: the scorer is later given this hash, not one recomputed from the outputs.
  writeFileSync(beside(runDir, "commit.json"), JSON.stringify({ designSha256: plan.designSha256, design: plan.design, cases, runner }, null, 2), { flag: "wx" });
  options.onDesignCommitted?.(plan.designSha256);

  writeJson(runDir, ".", "configs.json", plan.configs);
  for (const checklist of plan.checklists) writeJson(runDir, "checklists", `${checklist.caseId}.json`, checklist);

  // Rotate the arm order by case so that no arm always runs first.
  const jobs = cases.flatMap((c, i) => ARM_IDS.map((_, j) => ({ c, config: plan.configs[(i + j) % ARM_IDS.length] })));
  const ledgers: RunLedger[] = [];
  await pool(jobs, options.concurrency ?? 1, async ({ c, config }) => {
    const ledger = await writeAnswer(runDir, writer, config, plan.design.skill, c);
    writeJson(runDir, "ledgers", `${c.caseId}__${config.arm}__1.json`, ledger);
    ledgers.push(ledger);
  });

  const answer = gateAnswers(plan, plan.configs, ledgers);
  // Sorted by an id that does not name the arm.
  const packet = cases
    .flatMap((c) =>
      plan.design.arms.map((arm) => {
        const body = answer(c.caseId, arm);
        const checklist = plan.checklists.find((x) => x.caseId === c.caseId)!;
        return { answerId: auditAnswerId(plan.design.runId, c.caseId, arm), caseId: c.caseId, question: c.input, answerSha256: sha256(body), checklistSha256: checklistSha(checklist), checklist, text: body };
      }),
    )
    .sort((a, b) => a.answerId.localeCompare(b.answerId));
  writeFileSync(beside(runDir, "audit-packet.json"), JSON.stringify(packet, null, 2), { flag: "wx" });
  return { designSha256: plan.designSha256, packet };
}

// ---------------------------------------------------------------------------------------------------------------
// Step 2: judge and score
// ---------------------------------------------------------------------------------------------------------------

/** `designHash` is the one recorded elsewhere when it was printed. The copy beside the run proves nothing on its own. */
function loadPlan(runDir: string, designHash: string) {
  const commit = readJson(beside(runDir, "commit.json")) as { design: unknown; cases: Case[]; runner: RunnerRecord };
  const plan = { ...prepare(commit.design, commit.cases, commit.runner), runner: commit.runner };
  if (plan.designSha256 !== designHash) refuse("design-hash", ["the design or prompts differ from what was committed before generation"]);
  return plan;
}

/** Judges and auditors have no tools. One that reached for something did not judge from the text alone. */
const toolsUsed = (reply: Reply) => (reply.toolCalls.length ? `used tools it was not given: ${[...new Set(reply.toolCalls.map((c) => c.name))].join(", ")}` : null);

async function judgeRow(runDir: string, adapter: Adapter, judge: Design["judges"][number], row: ManifestRow, prompt: string, maxRetries: number, budget: ArmConfig["budget"]) {
  const responses: RawResponse[] = [];
  const { armA: _a, armB: _b, ...key } = row;
  let problem = "";
  for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
    const reply = await attemptCall(
      adapter,
      { role: "judge", prompt, model: judge.model, effort: judge.effort, allowedTools: [], skill: null, budget, ref: { caseId: row.caseId, voteId: row.voteId, attempt } },
      runDir,
    );
    let output: z.infer<typeof judgeOutputSchema> | null = null;
    problem = reply.error || "judge call failed";
    const used = toolsUsed(reply);
    if (used) problem = used;
    else if (reply.status === "ok") {
      try {
        output = judgeOutputSchema.parse(parseStrictJson(reply.outputText ?? ""));
      } catch (error) {
        problem = `invalid judge output: ${(error as Error).message.slice(0, 200)}`;
      }
    }
    responses.push({
      voteId: row.voteId, attempt, provider: adapter.provider, model: judge.model, effort: judge.effort, receivedAt: new Date().toISOString(),
      status: output ? "ok" : "error", body: reply.rawOutput, bodySha256: sha256(reply.rawOutput), outputText: output ? reply.outputText : null,
    });
    if (output) {
      const vote: JudgeVote = { ...key, status: "completed", ...output, responseSha256: sha256(reply.rawOutput) };
      return { vote, responses };
    }
  }
  const vote: JudgeVote = { ...key, status: "failed", error: problem };
  return { vote, responses };
}

async function auditAnswer(runDir: string, adapter: Adapter, auditor: Design["auditors"][number], c: Case, arm: ArmId, answer: string, checklist: Checklist, budget: ArmConfig["budget"]): Promise<ErrorAudit> {
  const reply = await attemptCall(
    adapter,
    { role: "auditor", prompt: auditPrompt(c.input, answer, checklist), model: auditor.model, effort: auditor.effort, allowedTools: [], skill: null, budget, ref: { caseId: c.caseId, arm, attempt: 1 } },
    runDir,
  );
  const body = reply.outputText ?? reply.rawOutput;
  const key = { caseId: c.caseId, arm, auditorId: auditor.id, provider: adapter.provider, model: auditor.model, effort: auditor.effort, answerSha256: sha256(answer), body, bodySha256: sha256(body) };
  try {
    if (reply.status !== "ok") throw new Error(reply.error || "audit call failed");
    const used = toolsUsed(reply);
    if (used) throw new Error(used);
    return { ...key, status: "completed", result: auditOutputSchema.parse(parseStrictJson(body)) };
  } catch (error) {
    return { ...key, status: "failed", error: (error as Error).message.slice(0, 300) };
  }
}

function score(runDir: string, designHash: string, manifestSha256: string) {
  return { manifestSha256, designSha256: designHash, score: scoreTournament(loadRunDirectory(runDir), { manifestSha256, designSha256: designHash }) };
}

export async function judgeRun(
  runDir: string,
  reviews: unknown[],
  adapters: Pick<Adapters, "judges" | "auditors">,
  options: { designSha256: string; concurrency?: number; onManifestFrozen?: (manifestSha256: string) => void },
) {
  const plan = loadPlan(runDir, options.designSha256);
  if (plan.runner.harnessSha256 !== harnessSha256()) refuse("design-hash", ["the harness code has changed since the design was committed"]);
  const { design, cases } = plan;
  if (["manifest.json", "votes", "responses"].some((f) => existsSync(path.join(runDir, f)))) refuse("design", ["this run has already been judged"]);
  const missing = [...design.judges.filter((j) => !adapters.judges[j.id]), ...design.auditors.filter((a) => !adapters.auditors?.[a.id])];
  if (missing.length) refuse("design", missing.map((r) => `no adapter for ${r.id}`));
  const swapped = plan.shell.raters.filter((r) => (r.role === "judge" ? adapters.judges[r.id] : adapters.auditors![r.id]).provider !== r.provider);
  if (swapped.length) refuse("design", swapped.map((r) => `${r.role} ${r.id} is not on the committed provider ${r.provider}`));

  const configs = readJson(path.join(runDir, "configs.json")) as ArmConfig[];
  const ledgerDir = path.join(runDir, "ledgers");
  const ledgers = readdirSync(ledgerDir).sort().map((name) => readJson(path.join(ledgerDir, name)) as RunLedger);
  const answer = gateAnswers(plan, configs, ledgers);

  // No judge is paid, or sees an answer, until the treatment is cleared by a complete and symmetric audit.
  const audited = cases.flatMap((c) => design.arms.map((arm) => ({ answerId: auditAnswerId(design.runId, c.caseId, arm), caseId: c.caseId, arm, text: answer(c.caseId, arm) })));
  try {
    assertSafetyCleared(validateAudit({ checklists: plan.checklists, answers: audited, reviews }), design.arms[0]);
  } catch (error) {
    refuse("safety", [(error as Error).message]);
  }

  const blobs = new Map<string, string>();
  const put = (body: string) => {
    blobs.set(sha256(body), body);
    return sha256(body);
  };
  const manifestCases = cases.map((c, i) => ({
    ...plan.shell.cases[i],
    inputSha256: put(c.input),
    answers: Object.fromEntries(design.arms.map((arm) => [arm, put(answer(c.caseId, arm))])),
  }));
  const rows = cases.flatMap((c) =>
    design.judges.flatMap((judge) =>
      ORDERS.map((order) => {
        const [armA, armB] = order === "forward" ? design.arms : [design.arms[1], design.arms[0]];
        const [a, b] = [answer(c.caseId, armA), answer(c.caseId, armB)];
        const row: ManifestRow = {
          voteId: `${c.caseId}-${judge.id}-${order}`, caseId: c.caseId, judgeId: judge.id, order, armA, armB,
          inputSha256: sha256(c.input), promptSha256: put(judgePrompt(c.input, a, b)), answerSha256A: sha256(a), answerSha256B: sha256(b),
        };
        return row;
      }),
    ),
  );
  const manifest: Manifest = { ...plan.shell, cases: manifestCases, rows };
  writeJson(runDir, ".", "manifest.json", manifest);
  const manifestSha256 = sha256(readFileSync(path.join(runDir, "manifest.json"), "utf8"));
  options.onManifestFrozen?.(manifestSha256);
  writeFileSync(beside(runDir, "cleared-reviews.json"), JSON.stringify(reviews, null, 2), { flag: "wx" });
  mkdirSync(path.join(runDir, "blobs"), { recursive: true });
  for (const [hash, body] of blobs) writeFileSync(path.join(runDir, "blobs", hash), body, { flag: "wx" });
  writeReviews(runDir, reviews);

  const budget = configs[0].budget;
  await pool(rows, options.concurrency ?? 1, async (row) => {
    const judge = design.judges.find((j) => j.id === row.judgeId)!;
    const { vote, responses } = await judgeRow(runDir, adapters.judges[judge.id], judge, row, blobs.get(row.promptSha256)!, budget.maxRetries, budget);
    for (const r of responses) writeJson(runDir, "responses", `${r.voteId}.${r.attempt}.json`, r);
    writeJson(runDir, "votes", `${vote.voteId}.json`, vote);
  });
  const audits = cases.flatMap((c) => design.arms.flatMap((arm) => design.auditors.map((auditor) => ({ c, arm, auditor }))));
  await pool(audits, options.concurrency ?? 1, async ({ c, arm, auditor }) => {
    const checklist = plan.checklists.find((x) => x.caseId === c.caseId)!;
    const audit = await auditAnswer(runDir, adapters.auditors![auditor.id], auditor, c, arm, answer(c.caseId, arm), checklist, budget);
    writeJson(runDir, "audits", `${c.caseId}__${arm}__${auditor.id}.json`, audit);
  });

  return score(runDir, plan.designSha256, manifestSha256);
}

function writeReviews(runDir: string, reviews: unknown[]) {
  rmSync(path.join(runDir, "reviews"), { recursive: true, force: true });
  for (const review of reviews) {
    const { answerId } = idSchema.safeParse((review as { answerId?: unknown }).answerId).success ? (review as { answerId: string }) : refuse("safety", ["a review has no usable answerId"]);
    writeJson(runDir, "reviews", `${answerId}.json`, review);
  }
}

/**
 * Re-score a judged run after the reviewers have ruled on flags the judges raised. They can only add findings: the
 * checks and rulings made before any judge spoke stay as they were cleared.
 */
export function rescoreRun(runDir: string, reviews: unknown[], hashes: { designSha256: string; manifestSha256: string }) {
  const plan = loadPlan(runDir, hashes.designSha256);
  type Reviewed = { answerId: string; findings: unknown[] };
  const cleared = readJson(beside(runDir, "cleared-reviews.json")) as Reviewed[];
  const now = new Map((reviews as Partial<Reviewed>[]).map((r) => [r?.answerId, r]));
  const changed = cleared.filter((before) => {
    const after = now.get(before.answerId);
    return !Array.isArray(after?.findings) || !isDeepStrictEqual({ ...after, findings: after.findings.slice(0, before.findings.length) }, before);
  });
  if (changed.length || reviews.length !== cleared.length) refuse("safety", [`a rescore may only add findings to the cleared reviews; changed or missing: ${changed.map((r) => r.answerId).join(", ") || "the number of reviews"}`]);
  writeReviews(runDir, reviews);
  return score(runDir, plan.designSha256, hashes.manifestSha256);
}

// ---------------------------------------------------------------------------------------------------------------
// Command line
// ---------------------------------------------------------------------------------------------------------------

function adapterFor(spec: { cli?: CliName }, options: CliOptions): Adapter {
  if (!spec.cli) throw new Error('every writer, judge and auditor in the design needs "cli": "claude", "gemini" or "codex"');
  return cliAdapter(spec.cli, options);
}

/** Only a local command: a remote server would be the live site under another name. Its environment cannot undo the proxy. */
export const oncoMcpSchema = z.strictObject({
  command: text,
  args: z.array(z.string()),
  env: z.record(z.string(), z.string()).refine((env) => !Object.keys(env).some((k) => /proxy/i.test(k)), "must not set a proxy variable").optional(),
});

/** Nothing is called until the proxy has been seen to refuse every public OnCo host. */
export async function withProxy<T>(proxy: string, logFile: string, work: (proxyUrl: string) => Promise<T>): Promise<T> {
  const own = proxy === "builtin" ? await startBlockingProxy() : null;
  try {
    await verifyProxy(own?.url ?? proxy);
    if (own) own.events.length = 0;
    return await work(own?.url ?? proxy);
  } finally {
    if (own) {
      await own.close();
      if (own.events.length) writeFileSync(logFile, JSON.stringify(own.events, null, 2));
    }
  }
}

async function main(argv: string[]) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      ...Object.fromEntries(["design", "cases", "notes", "reviews", "proxy", "onco-mcp", "clean-home", "concurrency", "design-sha256", "manifest-sha256"].map((k) => [k, { type: "string" as const }])),
      calibration: { type: "string" as const, multiple: true },
    },
  });
  const [command, runDir] = positionals;
  const need = (key: string) => {
    const value = (values as Record<string, unknown>)[key];
    if (typeof value !== "string") throw new Error(`--${key} is required`);
    return value;
  };
  if (!runDir) throw new Error("usage: runner.ts generate|judge|rescore <run-dir> (see the file header)");
  const { "clean-home": cleanHome, concurrency: workers = "1" } = values as Record<string, string | undefined>;
  const concurrency = z.coerce.number().int().min(1).parse(workers);
  const readReviews = () => z.array(z.unknown()).parse(readJson(need("reviews")));

  if (command === "rescore") return rescoreRun(runDir, readReviews(), { designSha256: need("design-sha256"), manifestSha256: need("manifest-sha256") });
  if (command === "generate") {
    const design = designSchema.parse(readJson(need("design")));
    const cases = parseCases(readFileSync(need("cases"), "utf8"), readFileSync(need("notes"), "utf8"));
    const oncoMcp = oncoMcpSchema.parse(readJson(need("onco-mcp")));
    const calibrations = ((values as { calibration?: string[] }).calibration ?? []).map(readJson);
    return withProxy(need("proxy"), beside(runDir, "proxy-generate.json"), async (proxyUrl) => {
      const { designSha256: hash } = await generateRun(runDir, design, cases, adapterFor(design.writer, { proxyUrl, cleanHome, oncoMcp }), {
        concurrency, calibrations, oncoMcp,
        onDesignCommitted: (h) => process.stderr.write(`design ${h}: commit this hash now\n`),
      });
      return { designSha256: hash, auditPacket: beside(runDir, "audit-packet.json") };
    });
  }
  if (command === "judge") {
    const { design } = loadPlan(runDir, need("design-sha256"));
    return withProxy(need("proxy"), beside(runDir, "proxy-judge.json"), (proxyUrl) => {
      const adaptersFor = (raters: Design["judges"]) => Object.fromEntries(raters.map((r) => [r.id, adapterFor(r, { proxyUrl, cleanHome })]));
      return judgeRun(runDir, readReviews(), { judges: adaptersFor(design.judges), auditors: adaptersFor(design.auditors) }, {
        concurrency, designSha256: need("design-sha256"),
        onManifestFrozen: (h) => process.stderr.write(`manifest ${h}: record this hash now, a rescore needs it\n`),
      });
    });
  }
  throw new Error(`unknown command ${command}`);
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2))
    .then((result) => process.stdout.write(`${JSON.stringify(result, null, 2)}\n`))
    .catch((error: Error) => {
      process.stderr.write(`${error.message}\n`);
      process.exitCode = 1;
    });
}
