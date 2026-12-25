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
 *   - `"enforce"`: skips files where `wouldSkip === true`. Activate ONLY after shadow mode passes
 *     the kill rule (0 disagreements).
 *
 * Clean pass: exactly one outcome for the planned file, `passed`, with no skipped tests. Everything else (failed,
 * crashed, skipped, partly skipped, duplicated, or no outcome at all) is a non-pass.
 *
 * Kill rule: in either mode, a non-pass from a file that ran while holding a usable receipt for the same inputs is a
 * disagreement, whatever made it run (prediction, canary, nightly or forced). `updateReceiptStore()` then records
 * `killSwitch` in the store, and every later plan runs in shadow mode until a person clears it.
 *
 * Failure invariants:
 *   - Only a clean pass of a `hashed` file earns a receipt.
 *   - A non-pass deletes the receipt and writes a revocation for `(file, inputHash)`. A later pass on the same inputs
 *     does not earn it back: the same inputs gave two answers, so the hash does not describe the test.
 *
 * Callers must pass the outcomes of the WHOLE plan (all shards merged). A lost shard reads as missing outcomes.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { HASHER_VERSION, type TestInputManifestEntry } from "./ci-test-inputs";

export const CACHE_SCHEMA_VERSION = 2 as const;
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

/** Proof that these inputs once produced a non-pass, which bars them from ever holding a receipt again. */
export type ReceiptRevocation = {
  file: string;
  inputHash: string;
  sha: string;
  revokedAt: string;
  status: NonPassStatus;
};

/** Persisted return to shadow mode. */
export type KillSwitch = {
  sha: string;
  trippedAt: string;
  reason: "disagreement" | "unreadable-store";
  files: string[];
};

export type TestReceiptStore = {
  version: typeof CACHE_SCHEMA_VERSION;
  hasherVersion: string;
  receipts: Record<string, TestPassReceipt>;
  /** Same keys as `receipts`. Not pruned: forgetting one would let a known-bad hash earn a receipt again. */
  revocations: Record<string, ReceiptRevocation>;
  killSwitch?: KillSwitch;
};

export type DecisionReason =
  | "always-run"
  | "full-run-event"
  | "force-full"
  | "global-inputs-changed"
  | "revoked"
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
  /** The usable receipt for these inputs, recorded whether or not it led to a skip. */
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
  /** The mode in effect: `shadow` whenever the store's kill switch is set. */
  mode: CacheMode;
  requestedMode: CacheMode;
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
  /** `crashed`: the worker or shard died, ran out of memory or timed out before the file finished. */
  status: "passed" | "failed" | "skipped" | "crashed";
  /** Tests in the file that did not run. Required, so that a partly skipped file cannot look like a full pass. */
  skippedTests: number;
  durationMs: number;
};

export type NonPassStatus = "failed" | "crashed" | "missing" | "duplicate" | "skipped" | "partly-skipped";

export type NonPass = {
  file: string;
  inputHash: string;
  status: NonPassStatus;
  durationMs: number;
};

export type ShadowDisagreement = {
  file: string;
  inputHash: string;
  predictedSkip: boolean;
  /** Why the file ran. */
  reason: DecisionReason;
  actualStatus: NonPassStatus;
  priorReceipt: TestPassReceipt;
  durationMs: number;
};

export type ShadowEvaluation = {
  mode: CacheMode;
  sha: string;
  totalFiles: number;
  /** Planned files with at least one outcome. */
  evaluatedFiles: number;
  wouldSkipCount: number;
  wouldSkipEvaluatedCount: number;
  agreements: number;
  /** Every file that ran, or should have, without a clean pass. */
  nonPasses: NonPass[];
  /** Outcomes for files the plan does not list. */
  unplannedFiles: string[];
  /** Each file that should have run finished exactly once, and nothing else ran. Only these count as shadow evidence. */
  complete: boolean;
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
    revocations: {},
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
  const mode: CacheMode = store.killSwitch ? "shadow" : options.mode;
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

    const key = receiptKey(entry.file, entry.inputHash);
    const receipt = store.receipts[key];
    // Record a usable receipt before deciding why the file runs, so that a canary, nightly or forced run that
    // contradicts it is still a disagreement. An always-run file has unknown inputs, so its hash promises nothing.
    if (entry.mode === "hashed" && !store.revocations[key] && receipt?.hasherVersion === hasherVersion) {
      matchedReceipt = receipt;
    }

    if (entry.mode === "always-run") {
      reason = "always-run";
      alwaysRunCount += 1;
    } else if (fullRunReason !== undefined) {
      reason = fullRunReason;
    } else if (store.revocations[key]) {
      reason = "revoked";
    } else if (!receipt) {
      reason = "no-receipt";
    } else if (!matchedReceipt) {
      reason = "hasher-version-mismatch";
    } else if (isCanarySample(options.sha, entry.file, canaryModulo)) {
      reason = "canary-sample";
      canaryCount += 1;
    } else {
      reason = "cache-hit";
      wouldSkip = true;
      wouldSkipCount += 1;
    }

    const shouldRun = mode === "shadow" ? true : !wouldSkip;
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
    mode,
    requestedMode: options.mode,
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

/** The non-pass status of one planned file, or undefined for a clean pass. */
function nonPassStatus(outcomes: readonly TestOutcome[]): NonPassStatus | undefined {
  if (outcomes.length === 0) return "missing";
  for (const status of ["failed", "crashed"] as const) {
    if (outcomes.some((o) => o.status === status)) return status;
  }
  if (outcomes.length > 1) return "duplicate";
  const [outcome] = outcomes;
  if (outcome!.status === "passed") return outcome!.skippedTests === 0 ? undefined : "partly-skipped";
  return outcome!.status === "skipped" ? "skipped" : "crashed"; // An unknown status is not a pass.
}

/**
 * Compare a plan with what happened. Any non-pass from a file holding a usable receipt triggers the kill rule, and
 * every planned file without a result is reported rather than passed over.
 */
export function evaluateShadowRun(
  plan: TestRunPlan,
  outcomes: readonly TestOutcome[],
): ShadowEvaluation {
  const outcomesByFile = new Map<string, TestOutcome[]>();
  for (const outcome of outcomes) {
    const list = outcomesByFile.get(outcome.file);
    if (list) list.push(outcome);
    else outcomesByFile.set(outcome.file, [outcome]);
  }
  const planned = new Set(plan.decisions.map((d) => d.file));
  const unplannedFiles = [...outcomesByFile.keys()].filter((file) => !planned.has(file)).sort();
  const nonPasses: NonPass[] = [];
  const disagreements: ShadowDisagreement[] = [];
  let evaluatedFiles = 0;
  let wouldSkipEvaluatedCount = 0;
  let agreements = 0;

  for (const decision of plan.decisions) {
    const results = outcomesByFile.get(decision.file) ?? [];
    // Skipped on purpose: the only case in which no outcome is expected.
    if (!decision.shouldRun && results.length === 0) continue;
    if (results.length > 0) {
      evaluatedFiles += 1;
      if (decision.wouldSkip) wouldSkipEvaluatedCount += 1;
    }

    const status = nonPassStatus(results);
    if (status === undefined) {
      if (decision.wouldSkip) agreements += 1;
      continue;
    }
    const { file, inputHash } = decision;
    const durationMs = results.reduce((max, o) => Math.max(max, o.durationMs), 0);
    nonPasses.push({ file, inputHash, status, durationMs });
    if (decision.matchedReceipt) {
      disagreements.push({
        file,
        inputHash,
        predictedSkip: decision.wouldSkip,
        reason: decision.reason,
        actualStatus: status,
        priorReceipt: decision.matchedReceipt,
        durationMs,
      });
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
    nonPasses,
    unplannedFiles,
    complete:
      unplannedFiles.length === 0 &&
      !nonPasses.some((n) => n.status === "missing" || n.status === "crashed" || n.status === "duplicate"),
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
 * Return the store after a run: receipts for clean passes, revocations for every non-pass, and the kill switch when
 * the run contradicted a receipt. Save the result even when the run failed, since that is when it matters.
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

  const evaluation = evaluateShadowRun(plan, outcomes);
  const nextReceipts: Record<string, TestPassReceipt> = { ...store.receipts };
  const nextRevocations: Record<string, ReceiptRevocation> = { ...store.revocations };

  for (const { file, inputHash, status } of evaluation.nonPasses) {
    const key = receiptKey(file, inputHash);
    delete nextReceipts[key];
    nextRevocations[key] ??= { file, inputHash, sha: options.sha, revokedAt: passedAt, status };
  }
  // A contradicted receipt means some input of the file is not hashed, so its receipts for other inputs are unsafe too.
  const contradicted = new Set(evaluation.disagreements.map((d) => d.file));
  for (const [key, receipt] of Object.entries(nextReceipts)) {
    if (contradicted.has(receipt.file)) delete nextReceipts[key];
  }

  const nonPassing = new Set(evaluation.nonPasses.map((n) => n.file));
  const outcomeByFile = new Map(outcomes.map((o) => [o.file, o]));
  for (const decision of plan.decisions) {
    const outcome = outcomeByFile.get(decision.file);
    if (!outcome || !decision.shouldRun || decision.entryMode !== "hashed" || nonPassing.has(decision.file)) continue;
    const key = receiptKey(decision.file, decision.inputHash);
    if (nextRevocations[key]) continue;
    nextReceipts[key] = {
      file: decision.file,
      inputHash: decision.inputHash,
      sha: options.sha,
      passedAt,
      durationMs: Math.max(0, Math.round(outcome.durationMs)),
      hasherVersion,
    };
  }

  const killSwitch: KillSwitch | undefined =
    store.killSwitch ??
    (evaluation.killRuleTriggered
      ? { sha: options.sha, trippedAt: passedAt, reason: "disagreement", files: [...contradicted].sort() }
      : undefined);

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
    revocations: nextRevocations,
    ...(killSwitch ? { killSwitch } : {}),
  };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Read the store. A file that does not exist is a first run. One that exists but cannot be read may have held
 * revocations or a kill switch, so it comes back empty and in shadow mode.
 */
export function readReceiptStore(filePath: string, hasherVersion = HASHER_VERSION): TestReceiptStore {
  if (!existsSync(filePath)) return createEmptyReceiptStore(hasherVersion);
  try {
    const parsed = JSON.parse(readFileSync(filePath, "utf8")) as Partial<TestReceiptStore>;
    if (
      parsed.version === CACHE_SCHEMA_VERSION &&
      isRecord(parsed.receipts) &&
      isRecord(parsed.revocations) &&
      (parsed.killSwitch === undefined || isRecord(parsed.killSwitch))
    ) {
      return {
        version: CACHE_SCHEMA_VERSION,
        hasherVersion: typeof parsed.hasherVersion === "string" ? parsed.hasherVersion : hasherVersion,
        receipts: parsed.receipts,
        revocations: parsed.revocations,
        ...(parsed.killSwitch ? { killSwitch: parsed.killSwitch } : {}),
      };
    }
  } catch {
    // Handled as unreadable below.
  }
  return {
    ...createEmptyReceiptStore(hasherVersion),
    killSwitch: { sha: "", trippedAt: new Date().toISOString(), reason: "unreadable-store", files: [] },
  };
}

export function writeReceiptStore(filePath: string, store: TestReceiptStore): void {
  mkdirSync(dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.${process.pid}.tmp`;
  writeFileSync(tempPath, `${JSON.stringify(store, null, 2)}\n`, "utf8");
  renameSync(tempPath, filePath);
}
