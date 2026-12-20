import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  acquireLocalWorkerSlots,
  assertLocalCorpusScriptAllowed,
  effectiveGlobalMaxWorkers,
  GLOBAL_MAX_WORKERS,
  parseSwapUsedMb,
} from "./local-worker-guard";

const dirs: string[] = [];
function tempLockDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "onco-worker-guard-test-"));
  dirs.push(dir);
  return dir;
}

afterEach(() => {
  while (dirs.length) {
    rmSync(dirs.pop()!, { recursive: true, force: true });
  }
});

describe("the global macOS local worker guard", () => {
  it("parses sysctl vm.swapusage output across units", () => {
    expect(parseSwapUsedMb("total = 16384.00M  used = 12734.25M  free = 3649.75M  (encrypted)")).toBeCloseTo(12734.25);
    expect(parseSwapUsedMb("total = 32.00G  used = 18.50G  free = 13.50G")).toBeCloseTo(18.5 * 1024);
    expect(parseSwapUsedMb("total = 0.00M  used = 0.00M  free = 0.00M")).toBe(0);
    expect(parseSwapUsedMb("unexpected output")).toBeNull();
  });

  it("clamps ONCO_MAX_LOCAL_WORKERS to GLOBAL_MAX_WORKERS unless ONCO_LOCAL_OK=1", () => {
    expect(effectiveGlobalMaxWorkers({})).toBe(GLOBAL_MAX_WORKERS);
    expect(effectiveGlobalMaxWorkers({ ONCO_MAX_LOCAL_WORKERS: "1" })).toBe(1);
    expect(effectiveGlobalMaxWorkers({ ONCO_MAX_LOCAL_WORKERS: "8" })).toBe(GLOBAL_MAX_WORKERS);
    expect(effectiveGlobalMaxWorkers({ ONCO_MAX_LOCAL_WORKERS: "4", ONCO_LOCAL_OK: "1" })).toBe(4);
  });

  it("enforces the machine-wide cap across concurrent leases and reports active holders", () => {
    const lockDir = tempLockDir();
    const alive = new Set([1001, 1002, 1003]);
    const pidAlive = (p: number) => alive.has(p);

    const a = assertLocalCorpusScriptAllowed("tsx pool-precheck.ts", {
      platform: "darwin", env: {}, lockDir, pid: 1001, cwd: "/wt/pool-626", pidAlive, swapUsedMb: 512, autoRelease: false,
    });
    const b = acquireLocalWorkerSlots({
      count: 4, label: "vitest a.test.ts b.test.ts",
      platform: "darwin", env: {}, lockDir, pid: 1002, cwd: "/wt/pool-627", pidAlive, swapUsedMb: 512, autoRelease: false,
    });
    // Only 1 slot remained, so the 4-worker request degrades cleanly to 1.
    expect(a.granted).toBe(1);
    expect(b.granted).toBe(1);

    // A third concurrent run fails fast and names the active holders.
    expect(() => assertLocalCorpusScriptAllowed("tsx eval.ts", {
      platform: "darwin", env: {}, lockDir, pid: 1003, cwd: "/wt/pool-628", pidAlive, swapUsedMb: 512, autoRelease: false,
    })).toThrow(/2\/2 global local worker slots are busy[\s\S]*1001[\s\S]*pool-626[\s\S]*1002[\s\S]*pool-627/);

    // Releasing one slot allows the third run to proceed.
    a.release();
    const c = assertLocalCorpusScriptAllowed("tsx eval.ts", {
      platform: "darwin", env: {}, lockDir, pid: 1003, cwd: "/wt/pool-628", pidAlive, swapUsedMb: 512, autoRelease: false,
    });
    expect(c.granted).toBe(1);
    b.release();
    c.release();
  });

  it("reaps stale locks left by dead PIDs", () => {
    const lockDir = tempLockDir();
    writeFileSync(join(lockDir, "slot-0.lock"), JSON.stringify({ pid: 999991, startedAt: "2026-12-20T00:00:00Z", label: "dead-0", cwd: "/wt/old" }));
    writeFileSync(join(lockDir, "slot-1.lock"), JSON.stringify({ pid: 999992, startedAt: "2026-12-20T00:00:00Z", label: "dead-1", cwd: "/wt/old" }));

    const lease = acquireLocalWorkerSlots({
      count: 2, label: "fresh-run",
      platform: "darwin", env: {}, lockDir, pid: 2001, pidAlive: (p) => p === 2001, swapUsedMb: 0, autoRelease: false,
    });
    expect(lease.granted).toBe(2);
    lease.release();
  });

  it("refuses local runs when macOS swap exceeds the circuit breaker ceiling", () => {
    const lockDir = tempLockDir();
    expect(() => assertLocalCorpusScriptAllowed("tsx validate.ts", {
      platform: "darwin", env: {}, lockDir, pid: 3001, pidAlive: () => true, swapUsedMb: 20_000, autoRelease: false,
    })).toThrow(/macOS swap is already at 19\.5 GB/);

    const override = assertLocalCorpusScriptAllowed("tsx validate.ts", {
      platform: "darwin", env: { ONCO_LOCAL_OK: "1" }, lockDir, pid: 3001, pidAlive: () => true, swapUsedMb: 20_000, autoRelease: false,
    });
    expect(override.granted).toBe(1);
    override.release();
  });

  it("never guards Linux or Vitest workers, and allows ONCO_LOCAL_OK=1 even when slots are full", () => {
    const lockDir = tempLockDir();
    const linux = acquireLocalWorkerSlots({ count: 6, label: "ci", platform: "linux", env: {}, lockDir, autoRelease: false });
    expect(linux.granted).toBe(6);
    expect(linux.slots).toEqual([]);

    const worker = acquireLocalWorkerSlots({
      count: 1, label: "worker", platform: "darwin", env: { VITEST_WORKER_ID: "1" }, lockDir, swapUsedMb: 30_000, autoRelease: false,
    });
    expect(worker.slots).toEqual([]);

    const hold = acquireLocalWorkerSlots({
      count: GLOBAL_MAX_WORKERS, label: "busy", platform: "darwin", env: {}, lockDir, pid: 4001, pidAlive: () => true, swapUsedMb: 0, autoRelease: false,
    });
    const ship = acquireLocalWorkerSlots({
      count: 2, label: "ship", platform: "darwin", env: { ONCO_LOCAL_OK: "1" }, lockDir, pid: 4002, pidAlive: () => true, swapUsedMb: 0, autoRelease: false,
    });
    expect(ship.granted).toBe(2);
    hold.release();
    ship.release();
  });
});
