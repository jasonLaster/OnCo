/**
 * Shadow-mode test cache & receipt engine (Plan B1).
 *
 * Keyed by `(file, inputHash)`. A test file is eligible to skip ONLY when:
 *   1. `entry.mode === "hashed"` (no undeclared runtime I/O in its static closure)
 *   2. A matching pass receipt exists for `(file, inputHash)` with matching `hasherVersion`
 *   3. The run is NOT a full-run event (`schedule`, `workflow_dispatch`)
 *   4. `ONCO_CI_FORCE_FULL !== "1"` and `forceFull !== true`
 *   5. `globalInputsChanged !== true` (when configured to force full run on lock/config/dep changes)
 *   6. The deterministic 5% canary sample (`sha256(sha + "\0" + file)` uint32 % 20 === 0) does not fire
 *
 * Modes:
 *   - `"shadow"` (default for rollout): executes EVERY test file (`shouldRun: true`), records
 *     `wouldSkip`, and compares predictions against actual outcomes via `evaluateShadowRun()`.
 *     Any predicted-skip file that actually fails is flagged as a `shadowDisagreement`.
 *   - `"enforce"`: skips files where `wouldSkip === true`. Activate ONLY after shadow mode passes
 *     the kill rule (0 non-wall-clock disagreements).
 *
 * Strict failure non-caching invariant:
 *   Failures (and skipped/unknown outcomes) are NEVER written as pass receipts.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { HASHER_VERSION, type TestInputManifestEntry } from "./ci-test-inputs";

export const CACHE_SCHEMA_VERSION = 1 as const;
export const DEFAULT_CANARY_MODULO = 20; // 1 in 20 = 5%
export const DEFAULT_MAX_RECEIPTS_PER_FILE = 5;

export const FULL_RUN_EVENTS = new Set(["schedule", "workflow_dispatch"]);

export type CacheMode = "shadow" | "enforce";

export type TestPassReceipt = {
  file: string;
  inputHash: string;
  sha: string;
  passedAt: string;
  durationMs: number;
  hasherVersion: string;
};

export type TestReceiptStore = {
  version: typeof CACHE_SCHEMA_VERSION;
  hasherVersion: string;
  receipts: Record<string, TestPassReceipt>;
};

export type DecisionReason =
  | "always-run"
  | "full-run-event"
  | "force-full"
  | "global-inputs-changed"
  | "no-receipt"
  | "hasher-version-mismatch"
  | "canary-sample"
  | "cache-hit";

export type TestRunDecision = {
  file: string;
  inputHash: string;
  entryMode: "hashed" | "always-run";
  wouldSkip: boolean;
  shouldRun: boolean;
  reason: DecisionReason;
  matchedReceipt?: TestPassReceipt;
};

export type PlanTestRunOptions = {
  mode: CacheMode;
  sha: string;
  eventName?: string;
  forceFull?: boolean;
  globalInputsChanged?: boolean;
  /** Deterministic canary denominator (default 20 => 5%). Set to 0 to disable canary sampling. */
  canaryModulo?: number;
  hasherVersion?: string;
  env?: Readonly<Record<string, string | undefined>>;
};

export type TestRunPlan = {
  mode: CacheMode;
  sha: string;
  hasherVersion: string;
  fullRunReason?: "full-run-event" | "force-full" | "global-inputs-changed";
  totalFiles: number;
  wouldSkipCount: number;
  shouldRunCount: number;
  canaryCount: number;
  alwaysRunCount: number;
  decisions: TestRunDecision[];
};

export type TestOutcome = {
  file: string;
  status: "passed" | "failed" | "skipped";
  durationMs: number;
};

export type ShadowDisagreement = {
  file: string;
  inputHash: string;
  predictedSkip: true;
  actualStatus: "failed";
  priorReceipt: TestPassReceipt;
  durationMs: number;
};

export type ShadowEvaluation = {
  mode: CacheMode;
  sha: string;
  totalFiles: number;
  evaluatedFiles: number;
  wouldSkipCount: number;
  wouldSkipEvaluatedCount: number;
  agreements: number;
  disagreements: ShadowDisagreement[];
  killRuleTriggered: boolean;
};

export function receiptKey(file: string, inputHash: string): string {
  return `${file}::${inputHash}`;
}

export function createEmptyReceiptStore(hasherVersion = HASHER_VERSION): TestReceiptStore {
  return {
    version: CACHE_SCHEMA_VERSION,
    hasherVersion,
    receipts: {},
  };
}

/**
 * Deterministic canary sampler: returns true for ~1/modulo (default 5%) of `(sha, file)` pairs.
 */
export function isCanarySample(sha: string, file: string, modulo = DEFAULT_CANARY_MODULO): boolean {
  if (!Number.isInteger(modulo) || modulo <= 0) return false;
  const digest = createHash("sha256").update(`${sha}\0${file}`).digest();
  const value = digest.readUInt32BE(0);
  return value % modulo === 0;
}

/**
 * Plan which test files to execute and which would be skipped given the input manifest and receipt store.
 */
export function planTestRun(
  manifestEntries: readonly TestInputManifestEntry[],
  store: TestReceiptStore,
  options: PlanTestRunOptions,
): TestRunPlan {
  const hasherVersion = options.hasherVersion ?? HASHER_VERSION;
  const canaryModulo = options.canaryModulo ?? DEFAULT_CANARY_MODULO;
  const env = options.env ?? process.env;

  const isForceFull = options.forceFull === true || env.ONCO_CI_FORCE_FULL === "1";
  const isFullRunEvent = options.eventName !== undefined && FULL_RUN_EVENTS.has(options.eventName);
  const isGlobalChanged = options.globalInputsChanged === true;

  const fullRunReason = isForceFull
    ? "force-full"
    : isFullRunEvent
      ? "full-run-event"
      : isGlobalChanged
        ? "global-inputs-changed"
        : undefined;

  const decisions: TestRunDecision[] = [];
  let wouldSkipCount = 0;
  let shouldRunCount = 0;
  let canaryCount = 0;
  let alwaysRunCount = 0;

  for (const entry of manifestEntries) {
    let wouldSkip = false;
    let reason: DecisionReason;
    let matchedReceipt: TestPassReceipt | undefined;

    if (entry.mode === "always-run") {
      reason = "always-run";
      alwaysRunCount += 1;
    } else if (fullRunReason !== undefined) {
      reason = fullRunReason;
    } else {
      const receipt = store.receipts[receiptKey(entry.file, entry.inputHash)];
      if (!receipt) {
        reason = "no-receipt";
      } else if (receipt.hasherVersion !== hasherVersion) {
        reason = "hasher-version-mismatch";
      } else if (isCanarySample(options.sha, entry.file, canaryModulo)) {
        reason = "canary-sample";
        matchedReceipt = receipt;
        canaryCount += 1;
      } else {
        reason = "cache-hit";
        matchedReceipt = receipt;
        wouldSkip = true;
        wouldSkipCount += 1;
      }
    }

    const shouldRun = options.mode === "shadow" ? true : !wouldSkip;
    if (shouldRun) shouldRunCount += 1;

    decisions.push({
      file: entry.file,
      inputHash: entry.inputHash,
      entryMode: entry.mode,
      wouldSkip,
      shouldRun,
      reason,
      ...(matchedReceipt ? { matchedReceipt } : {}),
    });
  }

  return {
    mode: options.mode,
    sha: options.sha,
    hasherVersion,
    ...(fullRunReason ? { fullRunReason } : {}),
    totalFiles: decisions.length,
    wouldSkipCount,
    shouldRunCount,
    canaryCount,
    alwaysRunCount,
    decisions,
  };
}

/**
 * Compare predicted `wouldSkip` decisions against actual Vitest outcomes.
 * Any file predicted to skip that actually FAILED is a `shadowDisagreement` and triggers the kill rule.
 */
export function evaluateShadowRun(
  plan: TestRunPlan,
  outcomes: readonly TestOutcome[],
): ShadowEvaluation {
  const outcomeByFile = new Map(outcomes.map((o) => [o.file, o]));
  const disagreements: ShadowDisagreement[] = [];
  let evaluatedFiles = 0;
  let wouldSkipEvaluatedCount = 0;
  let agreements = 0;

  for (const decision of plan.decisions) {
    const outcome = outcomeByFile.get(decision.file);
    if (!outcome) continue;
    evaluatedFiles += 1;

    if (decision.wouldSkip) {
      wouldSkipEvaluatedCount += 1;
      if (outcome.status === "failed" && decision.matchedReceipt) {
        disagreements.push({
          file: decision.file,
          inputHash: decision.inputHash,
          predictedSkip: true,
          actualStatus: "failed",
          priorReceipt: decision.matchedReceipt,
          durationMs: outcome.durationMs,
        });
      } else if (outcome.status === "passed") {
        agreements += 1;
      }
    }
  }

  return {
    mode: plan.mode,
    sha: plan.sha,
    totalFiles: plan.totalFiles,
    evaluatedFiles,
    wouldSkipCount: plan.wouldSkipCount,
    wouldSkipEvaluatedCount,
    agreements,
    disagreements,
    killRuleTriggered: disagreements.length > 0,
  };
}

export type UpdateReceiptStoreOptions = {
  sha: string;
  passedAt?: string;
  hasherVersion?: string;
  maxReceiptsPerFile?: number;
};

/**
 * Return an updated receipt store incorporating ONLY newly passed tests.
 * Failures and skipped tests are NEVER cached.
 */
export function updateReceiptStore(
  store: TestReceiptStore,
  plan: TestRunPlan,
  outcomes: readonly TestOutcome[],
  options: UpdateReceiptStoreOptions,
): TestReceiptStore {
  const hasherVersion = options.hasherVersion ?? plan.hasherVersion;
  const passedAt = options.passedAt ?? new Date().toISOString();
  const maxPerFile = options.maxReceiptsPerFile ?? DEFAULT_MAX_RECEIPTS_PER_FILE;

  const nextReceipts: Record<string, TestPassReceipt> = { ...store.receipts };
  const decisionByFile = new Map(plan.decisions.map((d) => [d.file, d]));

  for (const outcome of outcomes) {
    // STRICT FAILURE NON-CACHING: only "passed" outcomes can ever produce a pass receipt.
    if (outcome.status !== "passed") continue;
    const decision = decisionByFile.get(outcome.file);
    if (!decision || !decision.shouldRun) continue;

    const key = receiptKey(decision.file, decision.inputHash);
    nextReceipts[key] = {
      file: decision.file,
      inputHash: decision.inputHash,
      sha: options.sha,
      passedAt,
      durationMs: Math.max(0, Math.round(outcome.durationMs)),
      hasherVersion,
    };
  }

  // Prune to at most `maxPerFile` most-recent receipts per test file so cache stays bounded.
  if (maxPerFile > 0) {
    const byFile = new Map<string, [string, TestPassReceipt][]>();
    for (const entry of Object.entries(nextReceipts)) {
      const list = byFile.get(entry[1].file) ?? [];
      list.push(entry);
      byFile.set(entry[1].file, list);
    }
    for (const list of byFile.values()) {
      if (list.length <= maxPerFile) continue;
      list.sort((a, b) => b[1].passedAt.localeCompare(a[1].passedAt));
      for (const [oldKey] of list.slice(maxPerFile)) {
        delete nextReceipts[oldKey];
      }
    }
  }

  return {
    version: CACHE_SCHEMA_VERSION,
    hasherVersion,
    receipts: nextReceipts,
  };
}

export function readReceiptStore(filePath: string, hasherVersion = HASHER_VERSION): TestReceiptStore {
  if (!existsSync(filePath)) return createEmptyReceiptStore(hasherVersion);
  try {
    const parsed = JSON.parse(readFileSync(filePath, "utf8")) as Partial<TestReceiptStore>;
    if (parsed.version !== CACHE_SCHEMA_VERSION || !parsed.receipts || typeof parsed.receipts !== "object") {
      return createEmptyReceiptStore(hasherVersion);
    }
    return {
      version: CACHE_SCHEMA_VERSION,
      hasherVersion: typeof parsed.hasherVersion === "string" ? parsed.hasherVersion : hasherVersion,
      receipts: parsed.receipts,
    };
  } catch {
    return createEmptyReceiptStore(hasherVersion);
  }
}

export function writeReceiptStore(filePath: string, store: TestReceiptStore): void {
  mkdirSync(dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.${process.pid}.tmp`;
  writeFileSync(tempPath, `${JSON.stringify(store, null, 2)}\n`, "utf8");
  renameSync(tempPath, filePath);
}
