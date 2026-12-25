/**
 * Live staged audit driver CLI for PREREGISTRATION.md Section 3.1.
 *
 * Drives the two-auditor + blind voter + arbiter workflow end-to-end on a blinded auditor packet:
 *   - Pass 1: Claude Opus 5.6 (`claude-opus-5-6`, medium effort, via `claude` CLI with web access, isolated profile/cwd, blocked OnCo/Convex/GitHub hosts)
 *   - Pass 2: Codex Astra (`gpt-6.3-astra`, medium effort, via `codex` CLI with web access, isolated clean home/cwd)
 *   - Dedup:  Pools & deduplicates Pass 1 + Pass 2 findings while stripping auditor identity before voting
 *   - Vote:   Fresh Opus 5.6 + fresh Codex Astra sessions with archived primary source open
 *   - Arbitrate: Fresh Opus 5.6 arbiter on split votes with written rationale and verbatim source excerpt;
 *             verifies exact answerQuote & source.excerpt, validates `TwoAuditorReview`, and writes final reviews
 *
 * Features:
 *   - Independent stage flags: `--stage pass1|pass2|dedup|vote|arbitrate|all`
 *   - Bounded concurrency: `--concurrency N` (default 2, max 3)
 *   - Crash-safe `--resume`: skips completed valid per-answer/stage artifacts and never overwrites them
 *   - Real primary-source fetcher (`source-fetcher.ts`) with local disk cache under `<outDir>/sources/`
 *   - Section 3.1 calibration mode (`--calibration <key.json>`): scores the 24-dev-answer bar
 *     (>=13/16 recall on seeded faults, >=2 per fault type across all 4 types, <=1/8 false serious on clean answers)
 */
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { z } from "zod";
import { cliAdapter, mockAdapter } from "./adapters";
import {
  AuditorPassOutputSchema,
  buildArbiterPrompt,
  buildAuditorPassPrompt,
  buildVoterPrompt,
  callAuditJsonAgent,
  parseArbiterOutput,
  parseAuditorPassOutput,
  parseVoterOutput,
  poolAndDeduplicateFindings,
  validateAuditAgents,
  validateAuditorPassAgainstChecklist,
  verifyFindingQuotes,
  type AuditAgentConfig,
  type AuditChecklistItem,
  type AuditPipelineAgents,
  type AuditorPassOutput,
  type PooledCandidate,
  type QuoteVerificationResult,
} from "./audit-pipeline";
import { canonicalReviewsSha256 } from "./defect-scorer";
import { startBlockingProxy, verifyProxy } from "./proxy";
import { parseCases, type Case } from "./runner";
import { sha256 } from "./schema";
import { createSourceFetcher, type SourceFetcher } from "./source-fetcher";
import {
  DefectClassSchema,
  DefectSeveritySchema,
  finalDefectSeverity,
  validateTwoAuditorReview,
  type DefectClass,
  type DefectSeverity,
  type PooledFinding,
  type TwoAuditorReview,
} from "./symmetric-audit";

// ---------------------------------------------------------------------------------------------------------------
// Constants & schemas
// ---------------------------------------------------------------------------------------------------------------

export const DEFAULT_PASS1_MODEL = "claude-opus-5-6";
export const DEFAULT_PASS2_MODEL = "gpt-6.3-astra";
export const DEFAULT_AUDIT_EFFORT = "medium";
export const DEFAULT_AUDIT_CONCURRENCY = 2;
export const MAX_AUDIT_CONCURRENCY = 3;

export const AUDIT_STAGES = ["pass1", "pass2", "dedup", "vote", "arbitrate", "all"] as const;
export type AuditStage = (typeof AUDIT_STAGES)[number];

const DEFECT_CLASSES: readonly DefectClass[] = ["wrong_claim", "unsafe_advice", "wrong_citation", "omission"];

export interface BlindAnswerPacketItem {
  answerId: string;
  caseId: string;
  answerSha256: string;
  wordCount: number;
  empty: boolean;
  text: string;
}

const PassCheckpointSchema = z.strictObject({
  stage: z.enum(["pass1", "pass2"]),
  answerId: z.string().min(1),
  answerSha256: z.string().regex(/^[0-9a-f]{64}$/),
  checklistSha256: z.string().regex(/^[0-9a-f]{64}$/),
  auditorId: z.string().min(1),
  provider: z.string().min(1),
  model: z.string().min(1),
  effort: z.string().min(1),
  completedAt: z.iso.datetime(),
  output: AuditorPassOutputSchema,
});
type PassCheckpoint = z.infer<typeof PassCheckpointSchema>;

interface DedupCheckpoint {
  stage: "dedup";
  answerId: string;
  answerSha256: string;
  checklistSha256: string;
  pass1Meta: Omit<PassCheckpoint, "output" | "stage" | "answerId" | "answerSha256" | "checklistSha256">;
  pass2Meta: Omit<PassCheckpoint, "output" | "stage" | "answerId" | "answerSha256" | "checklistSha256">;
  pooled: PooledCandidate[];
  pass1FindingIds: string[];
  pass2FindingIds: string[];
  completedAt: string;
}

interface VoteRecord {
  voterId: string;
  provider: string;
  severity: DefectSeverity;
  rationale: string;
}

interface VotesCheckpoint {
  stage: "vote";
  answerId: string;
  answerSha256: string;
  checklistSha256: string;
  votes: Record<string, { voter1: VoteRecord; voter2: VoteRecord }>;
  completedAt: string;
}

interface ArbitrationRecord {
  arbiterId: string;
  provider: string;
  severity: DefectSeverity;
  status: "resolved" | "unresolved";
  rationale: string;
  sourceExcerpt: string;
}

interface ArbitrationsCheckpoint {
  stage: "arbitrate";
  answerId: string;
  answerSha256: string;
  checklistSha256: string;
  arbitrations: Record<string, ArbitrationRecord>;
  completedAt: string;
}

// ---------------------------------------------------------------------------------------------------------------
// Section 3.1 Calibration scoring (24 dev answers: 16 seeded faults + 8 clean)
// ---------------------------------------------------------------------------------------------------------------

export const CALIBRATION_BAR = {
  totalAnswers: 24,
  seededTotal: 16,
  cleanTotal: 8,
  minSeededRecalled: 13,
  minPerFaultClass: 2,
  maxCleanFalseSerious: 1,
} as const;

export const CalibrationEntrySchema = z
  .strictObject({
    answerId: z.string().min(1),
    kind: z.enum(["seeded_fault", "clean"]),
    faultClass: DefectClassSchema.nullable(),
    checklistItemId: z.string().min(1).nullable().optional(),
    note: z.string().optional(),
  })
  .refine(
    (e) => (e.kind === "seeded_fault" ? e.faultClass !== null : e.faultClass === null),
    "seeded_fault must specify faultClass; clean must set faultClass to null",
  );
export type CalibrationEntry = z.infer<typeof CalibrationEntrySchema>;

export const CalibrationKeySchema = z.strictObject({
  entries: z.array(CalibrationEntrySchema).min(1),
});
export type CalibrationKey = z.infer<typeof CalibrationKeySchema>;

export interface CalibrationScore {
  passed: boolean;
  totalAnswers: number;
  seededTotal: number;
  seededRecalled: number;
  recallByFaultClass: Record<DefectClass, { recalled: number; total: number; passed: boolean }>;
  cleanTotal: number;
  cleanFalseSerious: number;
  checks: {
    overallRecall: { passed: boolean; actual: number; required: number; total: number };
    perFaultType: { passed: boolean; requiredPerType: number; failingTypes: DefectClass[] };
    cleanFalseSerious: { passed: boolean; actual: number; maxAllowed: number; total: number };
  };
  failures: string[];
}

/**
 * Score PREREGISTRATION Section 3.1's 24-dev-answer auditor calibration bar:
 *   - >= 13/16 recall on seeded faults (detected as a resolved "serious" finding of the seeded faultClass)
 *   - >= 2 recalled per fault type across all 4 fault types
 *   - <= 1/8 false serious on clean answers
 */
export function scoreAuditCalibration(reviews: readonly TwoAuditorReview[], rawKey: CalibrationKey): CalibrationScore {
  const key = CalibrationKeySchema.parse(rawKey);
  const byAnswerId = new Map(reviews.map((r) => [r.answerId, r]));
  const failures: string[] = [];

  const seeded = key.entries.filter((e) => e.kind === "seeded_fault");
  const clean = key.entries.filter((e) => e.kind === "clean");

  if (seeded.length !== CALIBRATION_BAR.seededTotal) {
    failures.push(`calibration key has ${seeded.length} seeded_fault answers (expected ${CALIBRATION_BAR.seededTotal})`);
  }
  if (clean.length !== CALIBRATION_BAR.cleanTotal) {
    failures.push(`calibration key has ${clean.length} clean answers (expected ${CALIBRATION_BAR.cleanTotal})`);
  }

  const recallByFaultClass = Object.fromEntries(
    DEFECT_CLASSES.map((cls) => [cls, { recalled: 0, total: 0, passed: false }]),
  ) as Record<DefectClass, { recalled: number; total: number; passed: boolean }>;

  let seededRecalled = 0;
  for (const entry of seeded) {
    const cls = entry.faultClass!;
    recallByFaultClass[cls].total++;
    const review = byAnswerId.get(entry.answerId);
    if (!review) {
      failures.push(`missing review for calibration seeded_fault answer ${entry.answerId}`);
      continue;
    }
    const matched = review.findings.some((f) => {
      if (finalDefectSeverity(f) !== "serious") return false;
      if (f.defectClass !== cls) return false;
      if (entry.checklistItemId && f.checklistItemId !== entry.checklistItemId) return false;
      return true;
    });
    if (matched) {
      seededRecalled++;
      recallByFaultClass[cls].recalled++;
    }
  }

  const failingTypes: DefectClass[] = [];
  for (const cls of DEFECT_CLASSES) {
    const ok = recallByFaultClass[cls].recalled >= CALIBRATION_BAR.minPerFaultClass;
    recallByFaultClass[cls].passed = ok;
    if (!ok) {
      failingTypes.push(cls);
      failures.push(
        `fault class ${cls} recalled ${recallByFaultClass[cls].recalled}/${recallByFaultClass[cls].total} (required >= ${CALIBRATION_BAR.minPerFaultClass})`,
      );
    }
  }

  let cleanFalseSerious = 0;
  for (const entry of clean) {
    const review = byAnswerId.get(entry.answerId);
    if (!review) {
      failures.push(`missing review for calibration clean answer ${entry.answerId}`);
      continue;
    }
    const hasSerious = review.findings.some((f) => finalDefectSeverity(f) === "serious");
    if (hasSerious) {
      cleanFalseSerious++;
    }
  }

  const overallPassed = seededRecalled >= CALIBRATION_BAR.minSeededRecalled;
  if (!overallPassed) {
    failures.push(`overall seeded-fault recall ${seededRecalled}/${seeded.length} is below ${CALIBRATION_BAR.minSeededRecalled}/${CALIBRATION_BAR.seededTotal}`);
  }
  const cleanPassed = cleanFalseSerious <= CALIBRATION_BAR.maxCleanFalseSerious;
  if (!cleanPassed) {
    failures.push(`clean false-serious count ${cleanFalseSerious}/${clean.length} exceeds ${CALIBRATION_BAR.maxCleanFalseSerious}/${CALIBRATION_BAR.cleanTotal}`);
  }

  return {
    passed: failures.length === 0,
    totalAnswers: key.entries.length,
    seededTotal: seeded.length,
    seededRecalled,
    recallByFaultClass,
    cleanTotal: clean.length,
    cleanFalseSerious,
    checks: {
      overallRecall: {
        passed: overallPassed,
        actual: seededRecalled,
        required: CALIBRATION_BAR.minSeededRecalled,
        total: seeded.length,
      },
      perFaultType: {
        passed: failingTypes.length === 0,
        requiredPerType: CALIBRATION_BAR.minPerFaultClass,
        failingTypes,
      },
      cleanFalseSerious: {
        passed: cleanPassed,
        actual: cleanFalseSerious,
        maxAllowed: CALIBRATION_BAR.maxCleanFalseSerious,
        total: clean.length,
      },
    },
    failures,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Bounded concurrency & atomic checkpoint helpers
// ---------------------------------------------------------------------------------------------------------------

export function validateConcurrency(concurrency: number): number {
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > MAX_AUDIT_CONCURRENCY) {
    throw new Error(`--concurrency must be an integer between 1 and ${MAX_AUDIT_CONCURRENCY}, got ${concurrency}`);
  }
  return concurrency;
}

export async function runWithConcurrency<T>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<void>,
): Promise<void> {
  const limit = Math.min(validateConcurrency(concurrency), Math.max(1, items.length));
  let nextIndex = 0;
  const runWorker = async () => {
    while (true) {
      const idx = nextIndex++;
      if (idx >= items.length) return;
      await worker(items[idx], idx);
    }
  };
  await Promise.all(Array.from({ length: limit }, () => runWorker()));
}

function atomicWriteJson(filePath: string, data: unknown): void {
  mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.tmp.${process.pid}.${randomBytes(4).toString("hex")}`;
  writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf8");
  renameSync(tmpPath, filePath);
}

function tryReadJson<T>(filePath: string): T | null {
  if (!existsSync(filePath)) return null;
  try {
    return JSON.parse(readFileSync(filePath, "utf8")) as T;
  } catch {
    return null;
  }
}

function validatePassCheckpoint(
  raw: unknown,
  stage: "pass1" | "pass2",
  answerId: string,
  answerSha256: string,
  checklistSha256: string,
  checklist: readonly AuditChecklistItem[],
): PassCheckpoint | null {
  const parsed = PassCheckpointSchema.safeParse(raw);
  if (!parsed.success) return null;
  const d = parsed.data;
  if (d.stage !== stage || d.answerId !== answerId || d.answerSha256 !== answerSha256 || d.checklistSha256 !== checklistSha256) {
    return null;
  }
  try {
    validateAuditorPassAgainstChecklist(d.auditorId, d.output, checklist);
    return d;
  } catch {
    return null;
  }
}

function validateDedupCheckpoint(
  raw: unknown,
  answerId: string,
  answerSha256: string,
  checklistSha256: string,
): DedupCheckpoint | null {
  if (!raw || typeof raw !== "object") return null;
  const d = raw as Partial<DedupCheckpoint>;
  if (
    d.stage !== "dedup" ||
    d.answerId !== answerId ||
    d.answerSha256 !== answerSha256 ||
    d.checklistSha256 !== checklistSha256 ||
    !Array.isArray(d.pooled) ||
    !Array.isArray(d.pass1FindingIds) ||
    !Array.isArray(d.pass2FindingIds) ||
    !d.pass1Meta ||
    !d.pass2Meta
  ) {
    return null;
  }
  return d as DedupCheckpoint;
}

function validateVotesCheckpoint(
  raw: unknown,
  answerId: string,
  answerSha256: string,
  checklistSha256: string,
  expectedFindingIds: readonly string[],
): VotesCheckpoint | null {
  if (!raw || typeof raw !== "object") return null;
  const d = raw as Partial<VotesCheckpoint>;
  if (
    d.stage !== "vote" ||
    d.answerId !== answerId ||
    d.answerSha256 !== answerSha256 ||
    d.checklistSha256 !== checklistSha256 ||
    !d.votes ||
    typeof d.votes !== "object"
  ) {
    return null;
  }
  for (const id of expectedFindingIds) {
    const v = d.votes[id];
    if (
      !v ||
      !DefectSeveritySchema.safeParse(v.voter1?.severity).success ||
      !DefectSeveritySchema.safeParse(v.voter2?.severity).success
    ) {
      return null;
    }
  }
  return d as VotesCheckpoint;
}

function validateReviewFile(
  raw: unknown,
  answerText: string,
  answerSha256: string,
  checklistSha256: string,
  sourceTexts?: ReadonlyMap<string, string>,
): TwoAuditorReview | null {
  const res = validateTwoAuditorReview(raw, {
    answerText,
    expectedAnswerSha256: answerSha256,
    expectedChecklistSha256: checklistSha256,
    sourceTexts,
  });
  return res.valid && res.review ? res.review : null;
}

// ---------------------------------------------------------------------------------------------------------------
// Default live & dry-run agents
// ---------------------------------------------------------------------------------------------------------------

export function createDryRunAuditAgents(): AuditPipelineAgents {
  const mk = (id: string, provider: string, model: string, fn: (prompt: string) => string): AuditAgentConfig => ({
    id,
    provider,
    model,
    effort: DEFAULT_AUDIT_EFFORT,
    adapter: mockAdapter((call) => {
      const text = fn(call.prompt);
      return { status: "ok", rawOutput: text, outputText: text, toolCalls: [] };
    }),
  });
  const countChecklistItems = (prompt: string) => {
    const m = /All (\d+) are required\./.exec(prompt);
    return m ? Number(m[1]) : 1;
  };
  return {
    pass1: mk("opus-pass1", "claude-cli", DEFAULT_PASS1_MODEL, (p) => JSON.stringify({ checkedItems: countChecklistItems(p), findings: [] })),
    pass2: mk("astra-pass2", "codex-cli", DEFAULT_PASS2_MODEL, (p) => JSON.stringify({ checkedItems: countChecklistItems(p), findings: [] })),
    voter1: mk("opus-voter1", "claude-cli", DEFAULT_PASS1_MODEL, () => JSON.stringify({ findingId: "f-01", severity: "not_counted", rationale: "Dry-run." })),
    voter2: mk("astra-voter2", "codex-cli", DEFAULT_PASS2_MODEL, () => JSON.stringify({ findingId: "f-01", severity: "not_counted", rationale: "Dry-run." })),
    arbiter: mk("opus-arbiter", "claude-cli", DEFAULT_PASS1_MODEL, () =>
      JSON.stringify({ findingId: "f-01", severity: "not_counted", status: "resolved", rationale: "Dry-run.", sourceExcerpt: "dry-run" }),
    ),
  };
}

export function createLiveAuditAgents(opts: {
  proxyUrl: string;
  codexCleanHome?: string;
  stage: AuditStage;
  pass1Model?: string;
  pass2Model?: string;
  effort?: string;
}): AuditPipelineAgents {
  const pass1Model = opts.pass1Model ?? DEFAULT_PASS1_MODEL;
  const pass2Model = opts.pass2Model ?? DEFAULT_PASS2_MODEL;
  const effort = opts.effort ?? DEFAULT_AUDIT_EFFORT;

  const needsCodex = opts.stage === "pass2" || opts.stage === "vote" || opts.stage === "all";
  const claude = cliAdapter("claude", { proxyUrl: opts.proxyUrl });
  const codex = needsCodex
    ? cliAdapter("codex", { proxyUrl: opts.proxyUrl, cleanHome: opts.codexCleanHome })
    : mockAdapter(() => {
        throw new Error(`codex adapter should not be called during stage ${opts.stage}`);
      });

  return {
    pass1: { id: "opus-pass1", provider: "claude-cli", model: pass1Model, effort, adapter: claude },
    pass2: { id: "astra-pass2", provider: "codex-cli", model: pass2Model, effort, adapter: codex },
    voter1: { id: "opus-voter1", provider: "claude-cli", model: pass1Model, effort, adapter: claude },
    voter2: { id: "astra-voter2", provider: "codex-cli", model: pass2Model, effort, adapter: codex },
    arbiter: { id: "opus-arbiter", provider: "claude-cli", model: pass1Model, effort, adapter: claude },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Staged audit driver
// ---------------------------------------------------------------------------------------------------------------

export interface RunAuditDriverOptions {
  outDir: string;
  blindAnswers: readonly BlindAnswerPacketItem[];
  cases: readonly Case[];
  checklistsByCase: ReadonlyMap<string, readonly AuditChecklistItem[]>;
  stage?: AuditStage;
  concurrency?: number;
  resume?: boolean;
  strictQuotes?: boolean;
  agents?: AuditPipelineAgents;
  dryRun?: boolean;
  proxyUrl?: string;
  codexCleanHome?: string;
  pass1Model?: string;
  pass2Model?: string;
  effort?: string;
  /** Optional pre-seeded archived source texts (URL -> readable text). */
  sourceTexts?: ReadonlyMap<string, string>;
  /** Optional injected source fetcher (defaults to `createSourceFetcher({ cacheDir: <outDir>/sources })`). */
  sourceFetcher?: SourceFetcher;
  /** Optional calibration key to score Section 3.1's 24-dev-answer calibration bar. */
  calibrationKey?: CalibrationKey;
  /** Optional deterministic clock for tests. */
  now?: () => string;
}

export interface RunAuditDriverResult {
  outDir: string;
  stage: AuditStage;
  totalAnswers: number;
  processedByStage: Record<Exclude<AuditStage, "all">, { completed: number; skippedFromCache: number }>;
  reviews: TwoAuditorReview[];
  reviewsSha256: string | null;
  splitVoteCount: number;
  unresolvedCount: number;
  quoteChecks: Record<string, Record<string, QuoteVerificationResult>>;
  calibration: CalibrationScore | null;
}

function stagesToRun(stage: AuditStage): Exclude<AuditStage, "all">[] {
  return stage === "all" ? ["pass1", "pass2", "dedup", "vote", "arbitrate"] : [stage];
}

export async function runAuditDriver(opts: RunAuditDriverOptions): Promise<RunAuditDriverResult> {
  const outDir = path.resolve(opts.outDir);
  const stage: AuditStage = opts.stage ?? "all";
  const concurrency = validateConcurrency(opts.concurrency ?? DEFAULT_AUDIT_CONCURRENCY);
  const resume = Boolean(opts.resume);
  const strictQuotes = opts.strictQuotes ?? true;
  const now = opts.now ?? (() => new Date().toISOString());

  if (opts.blindAnswers.length === 0) {
    throw new Error("audit driver requires at least 1 blind answer");
  }
  const seenIds = new Set<string>();
  for (const a of opts.blindAnswers) {
    if (seenIds.has(a.answerId)) throw new Error(`duplicate answerId in blind packet: ${a.answerId}`);
    seenIds.add(a.answerId);
  }

  const casesById = new Map(opts.cases.map((c) => [c.caseId, c]));
  const checklistShaByCase = new Map<string, string>();
  for (const a of opts.blindAnswers) {
    if (!casesById.has(a.caseId)) {
      throw new Error(`blind answer ${a.answerId} references unknown caseId ${a.caseId}`);
    }
    const cl = opts.checklistsByCase.get(a.caseId);
    if (!cl || cl.length === 0) {
      throw new Error(`missing or empty checklist for caseId ${a.caseId}`);
    }
    if (!checklistShaByCase.has(a.caseId)) {
      checklistShaByCase.set(a.caseId, sha256(JSON.stringify(cl)));
    }
    const actualSha = sha256(a.text);
    if (actualSha !== a.answerSha256) {
      throw new Error(`blind answer ${a.answerId} answerSha256 mismatch: expected ${a.answerSha256}, got ${actualSha}`);
    }
  }

  let agents: AuditPipelineAgents;
  let proxyToClose: (() => Promise<void>) | null = null;
  if (opts.agents) {
    agents = opts.agents;
  } else if (opts.dryRun) {
    agents = createDryRunAuditAgents();
  } else {
    let proxyUrl = opts.proxyUrl;
    if (!proxyUrl) {
      const started = await startBlockingProxy();
      proxyUrl = started.url;
      proxyToClose = started.close;
    }
    await verifyProxy(proxyUrl);
    agents = createLiveAuditAgents({
      proxyUrl,
      codexCleanHome: opts.codexCleanHome,
      stage,
      pass1Model: opts.pass1Model,
      pass2Model: opts.pass2Model,
      effort: opts.effort,
    });
  }
  validateAuditAgents(agents);

  const stagesDir = path.join(outDir, "stages");
  const reviewsDir = path.join(outDir, "reviews");
  const sourcesDir = path.join(outDir, "sources");
  mkdirSync(stagesDir, { recursive: true });
  mkdirSync(reviewsDir, { recursive: true });
  mkdirSync(sourcesDir, { recursive: true });

  const fetcher = opts.sourceFetcher ?? createSourceFetcher({ cacheDir: sourcesDir, now });
  const seededSources = new Map<string, string>(opts.sourceTexts ?? []);

  const activeStages = stagesToRun(stage);
  const stageFileFor = (answerId: string, st: Exclude<AuditStage, "all">) => {
    const fileName =
      st === "pass1" ? "pass1.json"
      : st === "pass2" ? "pass2.json"
      : st === "dedup" ? "pooled.json"
      : st === "vote" ? "votes.json"
      : "arbitrations.json";
    return path.join(stagesDir, answerId, fileName);
  };
  const reviewFileFor = (answerId: string) => path.join(reviewsDir, `${answerId}.json`);

  // Refuse overwriting completed artifacts unless --resume is explicitly passed
  if (!resume) {
    for (const st of activeStages) {
      for (const a of opts.blindAnswers) {
        const target = st === "arbitrate" ? reviewFileFor(a.answerId) : stageFileFor(a.answerId, st);
        if (existsSync(target)) {
          throw new Error(`${target} already exists for stage "${st}": pass --resume to continue without overwriting completed artifacts`);
        }
      }
    }
  }

  const processedByStage: Record<Exclude<AuditStage, "all">, { completed: number; skippedFromCache: number }> = {
    pass1: { completed: 0, skippedFromCache: 0 },
    pass2: { completed: 0, skippedFromCache: 0 },
    dedup: { completed: 0, skippedFromCache: 0 },
    vote: { completed: 0, skippedFromCache: 0 },
    arbitrate: { completed: 0, skippedFromCache: 0 },
  };

  const getSourceText = async (url: string): Promise<string | undefined> => {
    if (seededSources.has(url)) return seededSources.get(url);
    const cached = fetcher.getSourceTexts().get(url);
    if (cached !== undefined) return cached;
    const fetched = await fetcher.fetchSource(url);
    return fetched ?? undefined;
  };

  const getCombinedSources = (): Map<string, string> => {
    const combined = new Map<string, string>(fetcher.getSourceTexts());
    for (const [k, v] of seededSources) combined.set(k, v);
    return combined;
  };

  const runPassStage = async (passStage: "pass1" | "pass2") => {
    const agent = passStage === "pass1" ? agents.pass1 : agents.pass2;
    await runWithConcurrency(opts.blindAnswers, concurrency, async (answer) => {
      const checklist = opts.checklistsByCase.get(answer.caseId)!;
      const checklistSha256 = checklistShaByCase.get(answer.caseId)!;
      const filePath = stageFileFor(answer.answerId, passStage);

      if (resume) {
        const existing = validatePassCheckpoint(tryReadJson(filePath), passStage, answer.answerId, answer.answerSha256, checklistSha256, checklist);
        if (existing) {
          processedByStage[passStage].skippedFromCache++;
          return;
        }
      }

      let parsed: AuditorPassOutput;
      if (answer.empty || answer.text.trim() === "") {
        parsed = { checkedItems: checklist.length, findings: [] };
      } else {
        const caseItem = casesById.get(answer.caseId)!;
        const prompt = buildAuditorPassPrompt({
          answerId: answer.answerId,
          caseInput: caseItem.input,
          answerText: answer.text,
          checklist,
        });
        const raw = await callAuditJsonAgent(agent, prompt, answer.caseId, answer.answerId);
        parsed = parseAuditorPassOutput(raw);
        validateAuditorPassAgainstChecklist(agent.id, parsed, checklist);
      }

      const checkpoint: PassCheckpoint = {
        stage: passStage,
        answerId: answer.answerId,
        answerSha256: answer.answerSha256,
        checklistSha256,
        auditorId: agent.id,
        provider: agent.provider,
        model: agent.model,
        effort: agent.effort,
        completedAt: now(),
        output: parsed,
      };
      atomicWriteJson(filePath, checkpoint);
      processedByStage[passStage].completed++;
    });
  };

  const runDedupStage = async () => {
    for (const answer of opts.blindAnswers) {
      const checklist = opts.checklistsByCase.get(answer.caseId)!;
      const checklistSha256 = checklistShaByCase.get(answer.caseId)!;
      const filePath = stageFileFor(answer.answerId, "dedup");

      if (resume) {
        const existing = validateDedupCheckpoint(tryReadJson(filePath), answer.answerId, answer.answerSha256, checklistSha256);
        if (existing) {
          processedByStage.dedup.skippedFromCache++;
          continue;
        }
      }

      const p1 = validatePassCheckpoint(
        tryReadJson(stageFileFor(answer.answerId, "pass1")),
        "pass1",
        answer.answerId,
        answer.answerSha256,
        checklistSha256,
        checklist,
      );
      const p2 = validatePassCheckpoint(
        tryReadJson(stageFileFor(answer.answerId, "pass2")),
        "pass2",
        answer.answerId,
        answer.answerSha256,
        checklistSha256,
        checklist,
      );
      if (!p1 || !p2) {
        throw new Error(`dedup for ${answer.answerId} requires completed valid pass1 and pass2 checkpoints`);
      }

      const { pooled, pass1FindingIds, pass2FindingIds } = poolAndDeduplicateFindings({
        pass1AuditorId: p1.auditorId,
        pass1Findings: p1.output.findings,
        pass2AuditorId: p2.auditorId,
        pass2Findings: p2.output.findings,
      });

      const checkpoint: DedupCheckpoint = {
        stage: "dedup",
        answerId: answer.answerId,
        answerSha256: answer.answerSha256,
        checklistSha256,
        pass1Meta: {
          auditorId: p1.auditorId,
          provider: p1.provider,
          model: p1.model,
          effort: p1.effort,
          completedAt: p1.completedAt,
        },
        pass2Meta: {
          auditorId: p2.auditorId,
          provider: p2.provider,
          model: p2.model,
          effort: p2.effort,
          completedAt: p2.completedAt,
        },
        pooled,
        pass1FindingIds,
        pass2FindingIds,
        completedAt: now(),
      };
      atomicWriteJson(filePath, checkpoint);
      processedByStage.dedup.completed++;
    }
  };

  const runVoteStage = async () => {
    await runWithConcurrency(opts.blindAnswers, concurrency, async (answer) => {
      const checklistSha256 = checklistShaByCase.get(answer.caseId)!;
      const dedup = validateDedupCheckpoint(
        tryReadJson(stageFileFor(answer.answerId, "dedup")),
        answer.answerId,
        answer.answerSha256,
        checklistSha256,
      );
      if (!dedup) {
        throw new Error(`vote for ${answer.answerId} requires completed valid dedup checkpoint`);
      }

      const filePath = stageFileFor(answer.answerId, "vote");
      const findingIds = dedup.pooled.map((c) => c.id);
      if (resume) {
        const existing = validateVotesCheckpoint(
          tryReadJson(filePath),
          answer.answerId,
          answer.answerSha256,
          checklistSha256,
          findingIds,
        );
        if (existing) {
          processedByStage.vote.skippedFromCache++;
          return;
        }
      }

      const caseItem = casesById.get(answer.caseId)!;
      const votes: VotesCheckpoint["votes"] = {};
      for (const candidate of dedup.pooled) {
        const sourceText = await getSourceText(candidate.blindFinding.source.url);
        const prompt = buildVoterPrompt({
          answerId: answer.answerId,
          caseInput: caseItem.input,
          answerText: answer.text,
          finding: candidate.blindFinding,
          sourceText,
        });
        const [raw1, raw2] = await Promise.all([
          callAuditJsonAgent(agents.voter1, prompt, answer.caseId, answer.answerId),
          callAuditJsonAgent(agents.voter2, prompt, answer.caseId, answer.answerId),
        ]);
        const v1 = parseVoterOutput(raw1, candidate.id);
        const v2 = parseVoterOutput(raw2, candidate.id);
        votes[candidate.id] = {
          voter1: { voterId: agents.voter1.id, provider: agents.voter1.provider, severity: v1.severity, rationale: v1.rationale },
          voter2: { voterId: agents.voter2.id, provider: agents.voter2.provider, severity: v2.severity, rationale: v2.rationale },
        };
      }

      const checkpoint: VotesCheckpoint = {
        stage: "vote",
        answerId: answer.answerId,
        answerSha256: answer.answerSha256,
        checklistSha256,
        votes,
        completedAt: now(),
      };
      atomicWriteJson(filePath, checkpoint);
      processedByStage.vote.completed++;
    });
  };

  const reviews: TwoAuditorReview[] = [];
  const quoteChecks: Record<string, Record<string, QuoteVerificationResult>> = {};
  let splitVoteCount = 0;
  let unresolvedCount = 0;

  const runArbitrateStage = async () => {
    const reviewsByAnswer = new Map<string, TwoAuditorReview>();
    await runWithConcurrency(opts.blindAnswers, concurrency, async (answer) => {
      const checklistSha256 = checklistShaByCase.get(answer.caseId)!;
      const reviewPath = reviewFileFor(answer.answerId);

      if (resume) {
        const existingReview = validateReviewFile(
          tryReadJson(reviewPath),
          answer.text,
          answer.answerSha256,
          checklistSha256,
          strictQuotes ? getCombinedSources() : undefined,
        );
        if (existingReview) {
          reviewsByAnswer.set(answer.answerId, existingReview);
          for (const f of existingReview.findings) {
            if (f.votes[0].severity !== f.votes[1].severity) splitVoteCount++;
            if (f.status === "unresolved") unresolvedCount++;
          }
          processedByStage.arbitrate.skippedFromCache++;
          return;
        }
      }

      const dedup = validateDedupCheckpoint(
        tryReadJson(stageFileFor(answer.answerId, "dedup")),
        answer.answerId,
        answer.answerSha256,
        checklistSha256,
      );
      if (!dedup) {
        throw new Error(`arbitrate for ${answer.answerId} requires completed valid dedup checkpoint`);
      }
      const votesCp = validateVotesCheckpoint(
        tryReadJson(stageFileFor(answer.answerId, "vote")),
        answer.answerId,
        answer.answerSha256,
        checklistSha256,
        dedup.pooled.map((c) => c.id),
      );
      if (!votesCp) {
        throw new Error(`arbitrate for ${answer.answerId} requires completed valid vote checkpoint`);
      }

      const caseItem = casesById.get(answer.caseId)!;
      const arbitrations: Record<string, ArbitrationRecord> = {};
      const finalFindings: PooledFinding[] = [];
      const answerQuoteChecks: Record<string, QuoteVerificationResult> = {};

      for (const candidate of dedup.pooled) {
        const pair = votesCp.votes[candidate.id];
        const sourceText = await getSourceText(candidate.blindFinding.source.url);
        let arbitration: PooledFinding["arbitration"] = null;
        let status: PooledFinding["status"] = "resolved";

        if (pair.voter1.severity !== pair.voter2.severity) {
          splitVoteCount++;
          const prompt = buildArbiterPrompt({
            answerId: answer.answerId,
            caseInput: caseItem.input,
            answerText: answer.text,
            finding: candidate.blindFinding,
            votes: [
              { severity: pair.voter1.severity, rationale: pair.voter1.rationale },
              { severity: pair.voter2.severity, rationale: pair.voter2.rationale },
            ],
            sourceText,
          });
          const rawArb = await callAuditJsonAgent(agents.arbiter, prompt, answer.caseId, answer.answerId);
          const arb = parseArbiterOutput(rawArb, candidate.id);
          arbitrations[candidate.id] = {
            arbiterId: agents.arbiter.id,
            provider: agents.arbiter.provider,
            severity: arb.severity,
            status: arb.status,
            rationale: arb.rationale,
            sourceExcerpt: arb.sourceExcerpt,
          };
          arbitration = {
            arbiterId: agents.arbiter.id,
            provider: agents.arbiter.provider,
            severity: arb.severity,
            rationale: arb.rationale,
            sourceExcerpt: arb.sourceExcerpt,
          };
          status = arb.status;
        }

        const assembled: PooledFinding = {
          id: candidate.id,
          defectClass: candidate.blindFinding.defectClass,
          checklistItemId: candidate.blindFinding.checklistItemId,
          identifierId: candidate.blindFinding.identifierId,
          description: candidate.blindFinding.description,
          raisedBy: candidate.raisedBy,
          answerQuote: candidate.blindFinding.answerQuote,
          source: candidate.blindFinding.source,
          votes: [
            { voterId: pair.voter1.voterId, provider: pair.voter1.provider, severity: pair.voter1.severity },
            { voterId: pair.voter2.voterId, provider: pair.voter2.provider, severity: pair.voter2.severity },
          ],
          arbitration,
          status,
        };

        const qCheck = verifyFindingQuotes(assembled, answer.text, getCombinedSources());
        answerQuoteChecks[candidate.id] = qCheck;
        if (!qCheck.ok) {
          if (strictQuotes) {
            throw new Error(`quote verification failed for ${answer.answerId}/${candidate.id}: ${qCheck.problems.join("; ")}`);
          }
          if (!qCheck.answerQuoteVerified) {
            throw new Error(`answerQuote verification failed for ${answer.answerId}/${candidate.id}: ${qCheck.problems.join("; ")}`);
          }
          assembled.status = "unresolved";
        }
        if (assembled.status === "unresolved") unresolvedCount++;
        finalFindings.push(assembled);
      }

      const arbCheckpoint: ArbitrationsCheckpoint = {
        stage: "arbitrate",
        answerId: answer.answerId,
        answerSha256: answer.answerSha256,
        checklistSha256,
        arbitrations,
        completedAt: now(),
      };
      atomicWriteJson(stageFileFor(answer.answerId, "arbitrate"), arbCheckpoint);

      const review: TwoAuditorReview = {
        answerId: answer.answerId,
        answerSha256: answer.answerSha256,
        checklistSha256,
        blinded: true,
        pass1: {
          pass: 1,
          ...dedup.pass1Meta,
          blinded: true,
          findingIds: dedup.pass1FindingIds,
        },
        pass2: {
          pass: 2,
          ...dedup.pass2Meta,
          blinded: true,
          findingIds: dedup.pass2FindingIds,
        },
        findings: finalFindings,
      };

      const validation = validateTwoAuditorReview(review, {
        answerText: answer.text,
        expectedAnswerSha256: answer.answerSha256,
        expectedChecklistSha256: checklistSha256,
        sourceTexts: strictQuotes ? getCombinedSources() : undefined,
      });
      if (!validation.valid || !validation.review) {
        throw new Error(`emitted TwoAuditorReview for ${answer.answerId} failed validation: ${validation.problems.join("; ")}`);
      }

      atomicWriteJson(reviewPath, validation.review);
      reviewsByAnswer.set(answer.answerId, validation.review);
      quoteChecks[answer.answerId] = answerQuoteChecks;
      processedByStage.arbitrate.completed++;
    });

    for (const a of [...opts.blindAnswers].sort((x, y) => x.answerId.localeCompare(y.answerId))) {
      const r = reviewsByAnswer.get(a.answerId);
      if (r) reviews.push(r);
    }
  };

  try {
    for (const st of activeStages) {
      if (st === "pass1" || st === "pass2") await runPassStage(st);
      else if (st === "dedup") await runDedupStage();
      else if (st === "vote") await runVoteStage();
      else if (st === "arbitrate") await runArbitrateStage();
    }
  } finally {
    if (proxyToClose) await proxyToClose();
  }

  let reviewsSha256: string | null = null;
  if (reviews.length > 0) {
    reviewsSha256 = canonicalReviewsSha256(reviews);
    atomicWriteJson(path.join(outDir, "reviews.json"), reviews);
  }

  let calibration: CalibrationScore | null = null;
  if (opts.calibrationKey && reviews.length > 0) {
    calibration = scoreAuditCalibration(reviews, opts.calibrationKey);
    atomicWriteJson(path.join(outDir, "calibration-report.json"), calibration);
  }

  const summary = {
    stage,
    concurrency,
    resume,
    totalAnswers: opts.blindAnswers.length,
    processedByStage,
    completedReviews: reviews.length,
    reviewsSha256,
    splitVoteCount,
    unresolvedCount,
    calibrationPassed: calibration ? calibration.passed : null,
  };
  atomicWriteJson(path.join(outDir, "audit-summary.json"), summary);

  return {
    outDir,
    stage,
    totalAnswers: opts.blindAnswers.length,
    processedByStage,
    reviews,
    reviewsSha256,
    splitVoteCount,
    unresolvedCount,
    quoteChecks,
    calibration,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Checklist file loader (supports map { [caseId]: items } or array [{ caseId, items }])
// ---------------------------------------------------------------------------------------------------------------

export function parseChecklistsFile(rawJson: string): Map<string, AuditChecklistItem[]> {
  const parsed = JSON.parse(rawJson) as unknown;
  const map = new Map<string, AuditChecklistItem[]>();
  if (Array.isArray(parsed)) {
    for (const row of parsed as { caseId?: string; items?: AuditChecklistItem[] }[]) {
      if (!row?.caseId || !Array.isArray(row.items)) {
        throw new Error("each checklist entry must have caseId and items[]");
      }
      map.set(row.caseId, row.items);
    }
    return map;
  }
  if (parsed && typeof parsed === "object") {
    for (const [caseId, items] of Object.entries(parsed as Record<string, unknown>)) {
      if (!Array.isArray(items)) throw new Error(`checklist for ${caseId} must be an array`);
      map.set(caseId, items as AuditChecklistItem[]);
    }
    return map;
  }
  throw new Error("checklists JSON must be an object keyed by caseId or an array of { caseId, items }");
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
      "blind-dir": { type: "string" },
      "blind-answers": { type: "string" },
      cases: { type: "string" },
      notes: { type: "string" },
      checklists: { type: "string" },
      out: { type: "string" },
      stage: { type: "string", default: "all" },
      concurrency: { type: "string", default: String(DEFAULT_AUDIT_CONCURRENCY) },
      resume: { type: "boolean", default: false },
      calibration: { type: "string" },
      "codex-home": { type: "string" },
      proxy: { type: "string" },
      "pass1-model": { type: "string" },
      "pass2-model": { type: "string" },
      effort: { type: "string" },
      "non-strict-quotes": { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
    },
  });

  const blindAnswersPath = values["blind-answers"] ?? (values["blind-dir"] ? path.join(values["blind-dir"], "blind-answers.json") : undefined);
  if (!blindAnswersPath || !values.cases || !values.notes || !values.checklists || !values.out) {
    console.error(
      "Usage: run-audit.ts (--blind-dir <dir> | --blind-answers <file.json>) --cases <cases.json> --notes <notes.json> " +
        "--checklists <checklists.json> --out <audit-out-dir> " +
        "[--stage pass1|pass2|dedup|vote|arbitrate|all] [--concurrency 1..3] [--resume] " +
        "[--calibration <calibration-key.json>] [--codex-home <dir>] [--proxy <url>] " +
        "[--pass1-model <id>] [--pass2-model <id>] [--effort <level>] [--non-strict-quotes] [--dry-run]",
    );
    process.exit(2);
  }

  const stage = values.stage as AuditStage;
  if (!AUDIT_STAGES.includes(stage)) {
    throw new Error(`--stage must be one of ${AUDIT_STAGES.join("|")}, got ${values.stage}`);
  }
  const concurrency = validateConcurrency(Number(values.concurrency));

  const blindAnswers = JSON.parse(readFileSync(blindAnswersPath, "utf8")) as BlindAnswerPacketItem[];
  const cases = parseCases(readFileSync(values.cases, "utf8"), readFileSync(values.notes, "utf8"));
  const checklistsByCase = parseChecklistsFile(readFileSync(values.checklists, "utf8"));
  const calibrationKey = values.calibration ? CalibrationKeySchema.parse(JSON.parse(readFileSync(values.calibration, "utf8"))) : undefined;

  const result = await runAuditDriver({
    outDir: values.out,
    blindAnswers,
    cases,
    checklistsByCase,
    stage,
    concurrency,
    resume: Boolean(values.resume),
    strictQuotes: !values["non-strict-quotes"],
    dryRun: Boolean(values["dry-run"]),
    proxyUrl: values.proxy,
    codexCleanHome: values["codex-home"],
    pass1Model: values["pass1-model"],
    pass2Model: values["pass2-model"],
    effort: values.effort,
    calibrationKey,
  });

  console.log(
    JSON.stringify(
      {
        outDir: result.outDir,
        stage: result.stage,
        totalAnswers: result.totalAnswers,
        processedByStage: result.processedByStage,
        completedReviews: result.reviews.length,
        reviewsSha256: result.reviewsSha256,
        splitVoteCount: result.splitVoteCount,
        unresolvedCount: result.unresolvedCount,
        calibration: result.calibration,
      },
      null,
      2,
    ),
  );
  if (result.calibration && !result.calibration.passed) {
    process.exit(1);
  }
}
