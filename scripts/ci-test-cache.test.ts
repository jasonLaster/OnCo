import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { HASHER_VERSION, type TestInputManifestEntry } from "./ci-test-inputs";
import {
  createEmptyReceiptStore,
  evaluateShadowRun,
  isCanarySample,
  planTestRun,
  readReceiptStore,
  receiptKey,
  updateReceiptStore,
  writeReceiptStore,
  type PlanTestRunOptions,
  type TestOutcome,
  type TestReceiptStore,
} from "./ci-test-cache";

function entry(
  file: string,
  inputHash: string,
  mode: "hashed" | "always-run" = "hashed",
): TestInputManifestEntry {
  return {
    file,
    mode,
    ...(mode === "always-run" ? { reason: "Undeclared runtime I/O" } : {}),
    inputHash,
    staticFilesCount: 2,
    runtimeGlobs: [],
    locksIncluded: [],
  };
}

function storeWith(items: { file: string; inputHash: string; sha?: string; hasherVersion?: string }[]): TestReceiptStore {
  const store = createEmptyReceiptStore();
  for (const item of items) {
    store.receipts[receiptKey(item.file, item.inputHash)] = {
      file: item.file,
      inputHash: item.inputHash,
      sha: item.sha ?? "prev-sha",
      passedAt: "2026-12-24T10:00:00.000Z",
      durationMs: 1200,
      hasherVersion: item.hasherVersion ?? HASHER_VERSION,
    };
  }
  return store;
}

describe("ci-test-cache", () => {
  it("runs every test in shadow mode while recording wouldSkip and detecting shadow disagreements", () => {
    const manifest = [
      entry("src/a.test.ts", "hash-a"),
      entry("src/b.test.ts", "hash-b"),
      entry("src/c.test.ts", "hash-c"),
    ];
    const store = storeWith([
      { file: "src/a.test.ts", inputHash: "hash-a" },
      { file: "src/b.test.ts", inputHash: "hash-b" },
    ]);

    const plan = planTestRun(manifest, store, {
      mode: "shadow",
      sha: "head-sha-1",
      canaryModulo: 0,
    });

    // Shadow mode ALWAYS runs every test
    expect(plan.shouldRunCount).toBe(3);
    expect(plan.decisions.every((d) => d.shouldRun)).toBe(true);
    expect(plan.wouldSkipCount).toBe(2);

    // Suppose src/b.test.ts unexpectedly FAILED despite a matching pass receipt!
    const evalResult = evaluateShadowRun(plan, [
      { file: "src/a.test.ts", status: "passed", skippedTests: 0, durationMs: 500 },
      { file: "src/b.test.ts", status: "failed", skippedTests: 0, durationMs: 600 },
      { file: "src/c.test.ts", status: "passed", skippedTests: 0, durationMs: 700 },
    ]);

    expect(evalResult.agreements).toBe(1);
    expect(evalResult.disagreements).toHaveLength(1);
    expect(evalResult.disagreements[0]!.file).toBe("src/b.test.ts");
    expect(evalResult.disagreements[0]!.actualStatus).toBe("failed");
    expect(evalResult.killRuleTriggered).toBe(true);
  });

  it("skips cache hits in enforce mode while never skipping always-run files", () => {
    const manifest = [
      entry("src/hashed-hit.test.ts", "h1", "hashed"),
      entry("src/hashed-miss.test.ts", "h2", "hashed"),
      entry("src/dynamic.test.ts", "h3", "always-run"),
    ];
    const store = storeWith([
      { file: "src/hashed-hit.test.ts", inputHash: "h1" },
      { file: "src/dynamic.test.ts", inputHash: "h3" },
    ]);

    const plan = planTestRun(manifest, store, {
      mode: "enforce",
      sha: "head-sha-2",
      canaryModulo: 0,
    });

    const byFile = new Map(plan.decisions.map((d) => [d.file, d]));
    expect(byFile.get("src/hashed-hit.test.ts")!.shouldRun).toBe(false);
    expect(byFile.get("src/hashed-hit.test.ts")!.wouldSkip).toBe(true);
    expect(byFile.get("src/hashed-hit.test.ts")!.reason).toBe("cache-hit");

    expect(byFile.get("src/hashed-miss.test.ts")!.shouldRun).toBe(true);
    expect(byFile.get("src/hashed-miss.test.ts")!.reason).toBe("no-receipt");

    // always-run MUST run even though a matching receipt exists
    expect(byFile.get("src/dynamic.test.ts")!.shouldRun).toBe(true);
    expect(byFile.get("src/dynamic.test.ts")!.wouldSkip).toBe(false);
    expect(byFile.get("src/dynamic.test.ts")!.reason).toBe("always-run");
  });

  it("forces full uncached run on schedule, workflow_dispatch, ONCO_CI_FORCE_FULL=1, and globalInputsChanged", () => {
    const manifest = [entry("src/a.test.ts", "h1")];
    const store = storeWith([{ file: "src/a.test.ts", inputHash: "h1" }]);

    const scheduled = planTestRun(manifest, store, {
      mode: "enforce",
      sha: "s1",
      eventName: "schedule",
      canaryModulo: 0,
    });
    expect(scheduled.shouldRunCount).toBe(1);
    expect(scheduled.wouldSkipCount).toBe(0);
    expect(scheduled.decisions[0]!.reason).toBe("full-run-event");

    const dispatch = planTestRun(manifest, store, {
      mode: "enforce",
      sha: "s1",
      eventName: "workflow_dispatch",
      canaryModulo: 0,
    });
    expect(dispatch.decisions[0]!.reason).toBe("full-run-event");

    const envForced = planTestRun(manifest, store, {
      mode: "enforce",
      sha: "s1",
      eventName: "push",
      env: { ONCO_CI_FORCE_FULL: "1" },
      canaryModulo: 0,
    });
    expect(envForced.decisions[0]!.reason).toBe("force-full");

    const globalChanged = planTestRun(manifest, store, {
      mode: "enforce",
      sha: "s1",
      eventName: "push",
      globalInputsChanged: true,
      canaryModulo: 0,
    });
    expect(globalChanged.decisions[0]!.reason).toBe("global-inputs-changed");
  });

  it("deterministically recomputes ~5% of cache hits via canary sampling", () => {
    const manifest = Array.from({ length: 400 }, (_, i) => entry(`src/test-${i}.test.ts`, `hash-${i}`));
    const store = storeWith(manifest.map((m) => ({ file: m.file, inputHash: m.inputHash })));

    const plan1 = planTestRun(manifest, store, {
      mode: "enforce",
      sha: "abc123def456",
      canaryModulo: 20,
    });
    const plan2 = planTestRun(manifest, store, {
      mode: "enforce",
      sha: "abc123def456",
      canaryModulo: 20,
    });

    // Deterministic for identical (sha, file)
    expect(plan1.decisions.map((d) => d.reason)).toEqual(plan2.decisions.map((d) => d.reason));
    // Roughly 5% of 400 = ~20 (allow generous statistical bounds 8..35)
    expect(plan1.canaryCount).toBeGreaterThanOrEqual(8);
    expect(plan1.canaryCount).toBeLessThanOrEqual(35);
    expect(plan1.decisions.filter((d) => d.reason === "canary-sample").every((d) => d.shouldRun && !d.wouldSkip)).toBe(
      true,
    );
    expect(isCanarySample("abc123def456", "src/test-0.test.ts", 20)).toBe(
      isCanarySample("abc123def456", "src/test-0.test.ts", 20),
    );
  });

  it("strictly refuses to cache failed or skipped outcomes and invalidates mismatched hasherVersion", () => {
    const manifest = [
      entry("src/pass.test.ts", "hp"),
      entry("src/fail.test.ts", "hf"),
      entry("src/skip.test.ts", "hs"),
    ];
    const empty = createEmptyReceiptStore();
    const plan = planTestRun(manifest, empty, { mode: "shadow", sha: "sha-1", canaryModulo: 0 });

    const updated = updateReceiptStore(
      empty,
      plan,
      [
        { file: "src/pass.test.ts", status: "passed", skippedTests: 0, durationMs: 320 },
        { file: "src/fail.test.ts", status: "failed", skippedTests: 0, durationMs: 410 },
        { file: "src/skip.test.ts", status: "skipped", skippedTests: 0, durationMs: 0 },
      ],
      { sha: "sha-1", passedAt: "2026-12-24T12:00:00.000Z" },
    );

    expect(updated.receipts[receiptKey("src/pass.test.ts", "hp")]).toBeDefined();
    expect(updated.receipts[receiptKey("src/fail.test.ts", "hf")]).toBeUndefined();
    expect(updated.receipts[receiptKey("src/skip.test.ts", "hs")]).toBeUndefined();

    // Subsequent run in enforce mode skips ONLY the passed file
    const nextPlan = planTestRun(manifest, updated, { mode: "enforce", sha: "sha-2", canaryModulo: 0 });
    const byFile = new Map(nextPlan.decisions.map((d) => [d.file, d]));
    expect(byFile.get("src/pass.test.ts")!.shouldRun).toBe(false);
    expect(byFile.get("src/fail.test.ts")!.shouldRun).toBe(true);
    expect(byFile.get("src/skip.test.ts")!.shouldRun).toBe(true);

    // Bumping hasherVersion invalidates the cached pass receipt
    const bumpedPlan = planTestRun(manifest, updated, {
      mode: "enforce",
      sha: "sha-2",
      hasherVersion: `${HASHER_VERSION}-next`,
      canaryModulo: 0,
    });
    expect(bumpedPlan.decisions[0]!.shouldRun).toBe(true);
    expect(bumpedPlan.decisions[0]!.reason).toBe("hasher-version-mismatch");
  });

  it("round-trips receipt store to disk atomically", () => {
    const dir = mkdtempSync(join(tmpdir(), "onco-ci-cache-"));
    try {
      const p = join(dir, "receipts.json");
      expect(readReceiptStore(p).receipts).toEqual({});

      const store = storeWith([{ file: "src/a.test.ts", inputHash: "h1" }]);
      writeReceiptStore(p, store);
      expect(readReceiptStore(p)).toEqual(store);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

const FILE = "src/a.test.ts";
const outcome = (status: TestOutcome["status"], skippedTests = 0, file = FILE): TestOutcome => ({
  file,
  status,
  skippedTests,
  durationMs: 100,
});

/** One CI run over a single unchanged file: plan, evaluate, then save the store. */
function run(store: TestReceiptStore, options: Partial<PlanTestRunOptions>, outcomes: TestOutcome[], hash = "h1") {
  const sha = options.sha ?? "sha";
  const plan = planTestRun([entry(FILE, hash)], store, { mode: "enforce", canaryModulo: 0, env: {}, ...options, sha });
  return {
    plan,
    decision: plan.decisions[0]!,
    evaluation: evaluateShadowRun(plan, outcomes),
    store: updateReceiptStore(store, plan, outcomes, { sha, passedAt: "2026-12-24T12:00:00.000Z" }),
  };
}

describe("kill rule and revocation (red-team C2)", () => {
  const seeded = () => run(createEmptyReceiptStore(), { sha: "seed" }, [outcome("passed")]).store;

  it.each([
    ["canary", { canaryModulo: 1 }, "canary-sample"],
    ["nightly", { eventName: "schedule" }, "full-run-event"],
    ["manual", { eventName: "workflow_dispatch" }, "full-run-event"],
    ["forced", { forceFull: true }, "force-full"],
    ["global change", { globalInputsChanged: true }, "global-inputs-changed"],
    ["shadow prediction", { mode: "shadow" }, "cache-hit"],
  ] as const)("a %s failure trips the kill rule, and the next push runs the file", (_, options, reason) => {
    const failed = run(seeded(), { ...options, sha: "bad" }, [outcome("failed")]);
    expect(failed.decision).toMatchObject({ reason, shouldRun: true });
    expect(failed.evaluation.killRuleTriggered).toBe(true);
    expect(failed.evaluation.disagreements).toMatchObject([{ file: FILE, reason, actualStatus: "failed" }]);
    expect(failed.store.receipts).toEqual({});
    expect(failed.store.revocations[receiptKey(FILE, "h1")]).toMatchObject({ sha: "bad", status: "failed" });
    expect(failed.store.killSwitch).toMatchObject({ sha: "bad", reason: "disagreement", files: [FILE] });

    // The false green in the report: same hash, next push, enforce mode.
    const next = run(failed.store, { sha: "next" }, [outcome("passed")]);
    expect(next.plan).toMatchObject({ mode: "shadow", requestedMode: "enforce" });
    expect(next.decision).toMatchObject({ reason: "revoked", shouldRun: true, wouldSkip: false });
    // A lucky pass on the same inputs neither earns the receipt back nor clears the switch.
    expect(next.store.receipts).toEqual({});
    expect(next.store.killSwitch).toEqual(failed.store.killSwitch);
  });

  it("returns every file to running, not only the one that disagreed", () => {
    const { store } = run(seeded(), { canaryModulo: 1 }, [outcome("failed")]);
    store.receipts[receiptKey("src/other.test.ts", "h2")] = {
      ...storeWith([{ file: "src/other.test.ts", inputHash: "h2" }]).receipts[receiptKey("src/other.test.ts", "h2")]!,
    };
    const plan = planTestRun([entry("src/other.test.ts", "h2")], store, { mode: "enforce", sha: "n", canaryModulo: 0, env: {} });
    expect(plan.decisions[0]).toMatchObject({ wouldSkip: true, shouldRun: true });
  });

  it("drops the contradicted file's receipts for other inputs", () => {
    const store = run(seeded(), {}, [outcome("passed")], "h2").store;
    expect(Object.keys(store.receipts)).toHaveLength(2);
    expect(run(store, { canaryModulo: 1 }, [outcome("failed")], "h2").store.receipts).toEqual({});
  });

  it("revokes a first failure without tripping the rule, and new inputs start clean", () => {
    const first = run(createEmptyReceiptStore(), {}, [outcome("failed")]);
    expect(first.evaluation.killRuleTriggered).toBe(false);
    expect(first.store.killSwitch).toBeUndefined();
    expect(run(first.store, {}, [outcome("passed")]).store.receipts).toEqual({});
    const fixed = run(first.store, {}, [outcome("passed")], "h2").store;
    expect(run(fixed, {}, [], "h2").decision).toMatchObject({ reason: "cache-hit", shouldRun: false });
  });

  it("never issues a receipt to an always-run file, or counts its failure as a disagreement", () => {
    const store = storeWith([{ file: FILE, inputHash: "h1" }]);
    const plan = planTestRun([entry(FILE, "h1", "always-run")], store, { mode: "enforce", sha: "s", env: {} });
    expect(evaluateShadowRun(plan, [outcome("failed")]).killRuleTriggered).toBe(false);
    expect(updateReceiptStore(createEmptyReceiptStore(), plan, [outcome("passed")], { sha: "s" }).receipts).toEqual({});
  });

  it("keeps the kill switch and revocations on disk, and fails to shadow when the store is unreadable", () => {
    const dir = mkdtempSync(join(tmpdir(), "onco-ci-cache-kill-"));
    try {
      const path = join(dir, "receipts.json");
      const { store } = run(seeded(), { canaryModulo: 1 }, [outcome("failed")]);
      writeReceiptStore(path, store);
      expect(readReceiptStore(path)).toEqual(store);
      expect(run(readReceiptStore(path), {}, [outcome("passed")]).plan.mode).toBe("shadow");

      for (const text of ["{", "null", JSON.stringify({ ...store, version: 1 }), JSON.stringify({ ...store, revocations: undefined })]) {
        writeFileSync(path, text);
        const read = readReceiptStore(path);
        expect(read.receipts).toEqual({});
        expect(read.killSwitch?.reason).toBe("unreadable-store");
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("results that are not a clean pass (red-team H6)", () => {
  const store = () => storeWith([{ file: FILE, inputHash: "h1" }]);

  it.each([
    ["missing", [], false],
    ["crashed", [outcome("crashed")], false],
    ["skipped", [outcome("skipped")], true],
    ["partly-skipped", [outcome("passed", 4)], true],
    ["duplicate", [outcome("passed"), outcome("passed")], false],
    ["failed", [outcome("failed"), outcome("passed")], true],
    ["crashed", [{ ...outcome("passed"), status: "unknown" as "passed" }], false],
  ] as const)("a predicted skip that comes back %s is a disagreement and loses its receipt", (status, outcomes, complete) => {
    const result = run(store(), { mode: "shadow" }, [...outcomes]);
    expect(result.evaluation).toMatchObject({ agreements: 0, killRuleTriggered: true, complete });
    expect(result.evaluation.disagreements).toMatchObject([{ file: FILE, predictedSkip: true, actualStatus: status }]);
    expect(result.store.receipts).toEqual({});
    expect(result.store.revocations[receiptKey(FILE, "h1")]!.status).toBe(status);
    expect(result.store.killSwitch).toBeDefined();
  });

  it.each([
    ["missing", []],
    ["crashed", [outcome("crashed")]],
    ["skipped", [outcome("skipped")]],
    ["partly-skipped", [outcome("passed", 1)]],
  ] as const)("reports a %s file that had no receipt, and gives it none", (status, outcomes) => {
    const result = run(createEmptyReceiptStore(), { mode: "shadow" }, [...outcomes]);
    expect(result.evaluation.nonPasses).toMatchObject([{ file: FILE, status }]);
    expect(result.evaluation.killRuleTriggered).toBe(false);
    expect(result.store.receipts).toEqual({});
  });

  it("expects no outcome from a file enforce mode skipped, and flags an outcome nobody planned", () => {
    const skipped = run(store(), {}, []);
    expect(skipped.decision.shouldRun).toBe(false);
    expect(skipped.evaluation).toMatchObject({ complete: true, killRuleTriggered: false, nonPasses: [] });
    expect(Object.keys(skipped.store.receipts)).toHaveLength(1);

    const extra = run(store(), {}, [outcome("passed", 0, "src/unplanned.test.ts")]);
    expect(extra.evaluation).toMatchObject({ complete: false, unplannedFiles: ["src/unplanned.test.ts"] });
  });
});
