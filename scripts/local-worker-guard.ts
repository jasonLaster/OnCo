/**
 * Machine-wide local worker cap and swap circuit breaker for macOS development machines.
 *
 * On 19-20 December 2026 the 36 GB development Mac hit three OOM cascades (one kernel panic and two Jetsam
 * cascades that crashed WindowServer and triggered a reboot) even with single-file Vitest runs, because 5 to 7
 * worktree agents ran `gates.test.ts` (~8 GB each) and corpus-loading `tsx` scripts (~1.5-2 GB each) at the same
 * time, pushing `node` to 46-51 GB.
 *
 * Every local Vitest run and guarded corpus-loading `tsx` script shares a small PID-locked slot pool under
 * `/tmp/onco-local-workers` (default capacity GLOBAL_MAX_WORKERS = 2). Linux (CI and Modal) and Vitest workers
 * are never guarded. `ONCO_LOCAL_OK=1` bypasses refusals for deliberate exclusive runs like `scripts/ship.sh`
 * while still occupying available slots so other agents back off.
 */
import { execFileSync } from "node:child_process";
import { closeSync, mkdirSync, openSync, readdirSync, readFileSync, rmdirSync, statSync, unlinkSync, writeSync } from "node:fs";
import { basename, join } from "node:path";

export const GLOBAL_MAX_WORKERS = 2;
export const DEFAULT_LOCK_DIR = "/tmp/onco-local-workers";
export const DEFAULT_MAX_SWAP_MB = 16_384;

const REAP_LOCK_NAME = ".reap-lock";
const REAP_LOCK_STALE_MS = 10_000;
const REAP_WAIT_MAX_MS = 2_000;
const UNPARSEABLE_GRACE_MS = 1_500;
const SLEEP_BUF = new Int32Array(new SharedArrayBuffer(4));

export type SlotHolder = {
  slot: number;
  path: string;
  pid: number;
  startedAt: string;
  label: string;
  cwd: string;
};

export type AcquireSlotsOptions = {
  /** Number of worker slots desired (e.g. number of Vitest workers, or 1 for a tsx script). */
  count: number;
  /** Minimum slots required to proceed; defaults to 1. */
  minCount?: number;
  /** Short description recorded in the lock file for diagnostics. */
  label: string;
  cwd?: string;
  env?: Record<string, string | undefined>;
  platform?: NodeJS.Platform;
  pid?: number;
  lockDir?: string;
  pidAlive?: (pid: number) => boolean;
  /** Override macOS swap-used check in MB (null skips the check). */
  swapUsedMb?: number | null;
  /** Register process exit/signal cleanup automatically (default true). */
  autoRelease?: boolean;
};

export type SlotLease = {
  granted: number;
  slots: string[];
  release: () => void;
};

const ownedSlots = new Set<string>();
let cleanupRegistered = false;

function sleepMs(ms: number): void {
  Atomics.wait(SLEEP_BUF, 0, 0, ms);
}

/** Positive integer global cap on macOS; clamped to GLOBAL_MAX_WORKERS unless ONCO_LOCAL_OK=1. */
export function effectiveGlobalMaxWorkers(env: Record<string, string | undefined>): number {
  const raw = env.ONCO_MAX_LOCAL_WORKERS?.trim();
  const parsed = raw && /^\d+$/.test(raw) ? Number(raw) : GLOBAL_MAX_WORKERS;
  const positive = Math.max(1, Number.isFinite(parsed) ? parsed : GLOBAL_MAX_WORKERS);
  return env.ONCO_LOCAL_OK === "1" ? positive : Math.min(positive, GLOBAL_MAX_WORKERS);
}

/** Swap ceiling in MB; returns null when disabled (ONCO_MAX_LOCAL_SWAP_MB=0). */
export function effectiveMaxSwapMb(env: Record<string, string | undefined>): number | null {
  const raw = env.ONCO_MAX_LOCAL_SWAP_MB?.trim();
  if (raw === undefined || raw === "") return DEFAULT_MAX_SWAP_MB;
  if (!/^\d+$/.test(raw)) return DEFAULT_MAX_SWAP_MB;
  const n = Number(raw);
  return n === 0 ? null : n;
}

/** Parse `sysctl -n vm.swapusage` output and return used swap in MB. */
export function parseSwapUsedMb(output: string): number | null {
  const m = /\bused\s*=\s*([0-9]+(?:\.[0-9]+)?)\s*([KMG]?)/i.exec(output);
  if (!m) return null;
  const val = Number(m[1]);
  if (!Number.isFinite(val)) return null;
  const unit = m[2].toUpperCase();
  if (unit === "G") return val * 1024;
  if (unit === "K") return val / 1024;
  return val;
}

export function readSwapUsedMb(): number | null {
  try {
    const out = execFileSync("sysctl", ["-n", "vm.swapusage"], { encoding: "utf8", timeout: 1000, stdio: ["ignore", "pipe", "ignore"] });
    return parseSwapUsedMb(out);
  } catch {
    return null;
  }
}

export function isPidAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return (err as NodeJS.ErrnoException).code === "EPERM";
  }
}

function withMutex<T>(lockDir: string, fn: () => T): T {
  const mutexPath = join(lockDir, REAP_LOCK_NAME);
  const deadline = Date.now() + REAP_WAIT_MAX_MS;
  let acquired = false;
  while (Date.now() < deadline) {
    try {
      mkdirSync(mutexPath, { mode: 0o700 });
      acquired = true;
      break;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
      try {
        const st = statSync(mutexPath);
        if (Date.now() - st.mtimeMs > REAP_LOCK_STALE_MS) {
          rmdirSync(mutexPath);
          continue;
        }
      } catch {
        continue;
      }
      sleepMs(25);
    }
  }
  try {
    return fn();
  } finally {
    if (acquired) {
      try { rmdirSync(mutexPath); } catch { /* already gone */ }
    }
  }
}

function readSlotFile(path: string, slot: number): SlotHolder | "fresh" | "corrupt" {
  try {
    const raw = readFileSync(path, "utf8");
    const parsed = JSON.parse(raw) as Partial<SlotHolder>;
    if (typeof parsed.pid === "number" && parsed.pid > 0) {
      return {
        slot,
        path,
        pid: parsed.pid,
        startedAt: typeof parsed.startedAt === "string" ? parsed.startedAt : "",
        label: typeof parsed.label === "string" ? parsed.label : "unknown",
        cwd: typeof parsed.cwd === "string" ? parsed.cwd : "",
      };
    }
  } catch {
    try {
      if (Date.now() - statSync(path).mtimeMs < UNPARSEABLE_GRACE_MS) return "fresh";
    } catch {
      return "corrupt";
    }
  }
  return "corrupt";
}

function reapAndInspectSlots(lockDir: string, pidAlive: (pid: number) => boolean): SlotHolder[] {
  const active: SlotHolder[] = [];
  let entries: string[];
  try {
    entries = readdirSync(lockDir);
  } catch {
    return active;
  }
  for (const name of entries) {
    const m = /^slot-(\d+)\.lock$/.exec(name);
    if (!m) continue;
    const slot = Number(m[1]);
    const path = join(lockDir, name);
    const parsed = readSlotFile(path, slot);
    if (parsed === "fresh") continue;
    if (parsed === "corrupt" || !pidAlive(parsed.pid)) {
      try { unlinkSync(path); } catch { /* raced */ }
      continue;
    }
    active.push(parsed);
  }
  return active.sort((a, b) => a.slot - b.slot);
}

function releaseSlotPaths(paths: readonly string[]): void {
  for (const path of paths) {
    ownedSlots.delete(path);
    try { unlinkSync(path); } catch { /* already removed */ }
  }
}

function registerProcessCleanup(): void {
  if (cleanupRegistered) return;
  cleanupRegistered = true;
  const releaseAll = () => {
    for (const path of [...ownedSlots]) {
      ownedSlots.delete(path);
      try { unlinkSync(path); } catch { /* ignore */ }
    }
  };
  process.once("exit", releaseAll);
  for (const sig of ["SIGINT", "SIGTERM"] as const) {
    const onSig = () => {
      releaseAll();
      process.off(sig, onSig);
      if (process.listenerCount(sig) === 0) process.kill(process.pid, sig);
    };
    process.on(sig, onSig);
  }
}

function formatHolder(h: SlotHolder): string {
  const where = h.cwd ? ` in ${basename(h.cwd)}` : "";
  return `  - slot ${h.slot}: pid ${h.pid}${where} (${h.label})`;
}

/**
 * Acquire up to `count` global worker slots on macOS. Returns the actual number granted (clamped to the
 * machine-wide cap) and a `release()` callback. Throws when fewer than `minCount` slots are free or swap
 * exceeds the circuit-breaker ceiling.
 */
export function acquireLocalWorkerSlots(options: AcquireSlotsOptions): SlotLease {
  const platform = options.platform ?? process.platform;
  const env = options.env ?? process.env;
  const desired = Math.max(1, Math.floor(options.count));
  const minCount = Math.max(1, Math.floor(options.minCount ?? 1));

  if (platform !== "darwin") return { granted: desired, slots: [], release: () => {} };
  if (env.VITEST_WORKER_ID || env.VITEST_POOL_ID) return { granted: desired, slots: [], release: () => {} };

  const localOk = env.ONCO_LOCAL_OK === "1";
  const maxSwapMb = effectiveMaxSwapMb(env);
  if (!localOk && maxSwapMb !== null) {
    const swapMb = options.swapUsedMb !== undefined ? options.swapUsedMb : readSwapUsedMb();
    if (swapMb !== null && swapMb >= maxSwapMb) {
      throw new Error([
        `Refusing local run (${options.label}) on this Mac: macOS swap is already at ${(swapMb / 1024).toFixed(1)} GB (limit ${(maxSwapMb / 1024).toFixed(1)} GB).`,
        "Concurrent corpus runs exhausted swap and crashed this Mac on 19-20 December 2026 (scripts/local-worker-guard.ts).",
        "Run on Modal with the onco-modal-runner skill, or wait for memory pressure to clear.",
        "To override deliberately: ONCO_LOCAL_OK=1 ...",
      ].join("\n"));
    }
  }

  const globalMax = effectiveGlobalMaxWorkers(env);
  const target = Math.min(desired, globalMax);
  const lockDir = options.lockDir ?? env.ONCO_LOCAL_LOCK_DIR ?? DEFAULT_LOCK_DIR;
  const pid = options.pid ?? process.pid;
  const cwd = options.cwd ?? process.cwd();
  const pidAlive = options.pidAlive ?? isPidAlive;
  const autoRelease = options.autoRelease ?? true;

  mkdirSync(lockDir, { recursive: true, mode: 0o700 });

  const { acquired, active } = withMutex(lockDir, () => {
    const live = reapAndInspectSlots(lockDir, pidAlive);
    const taken: string[] = [];
    const payload = JSON.stringify({ pid, startedAt: new Date().toISOString(), label: options.label, cwd }) + "\n";
    for (let i = 0; i < globalMax && taken.length < target; i++) {
      const slotPath = join(lockDir, `slot-${i}.lock`);
      try {
        const fd = openSync(slotPath, "wx", 0o600);
        try {
          writeSync(fd, payload);
        } finally {
          closeSync(fd);
        }
        taken.push(slotPath);
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
      }
    }
    return { acquired: taken, active: live };
  });

  if (acquired.length < minCount && !localOk) {
    releaseSlotPaths(acquired);
    const lines = [
      `Refusing local run (${options.label}) on this Mac: ${active.length}/${globalMax} global local worker slots are busy.`,
      ...active.map(formatHolder),
      "Running corpus-loading scripts or Vitest across worktrees in parallel panicked and crashed this 36 GB Mac on 19-20 December 2026.",
      "Use Modal (the onco-modal-runner skill) instead, or wait until an active local worker finishes.",
      "To override deliberately: ONCO_LOCAL_OK=1 ...",
    ];
    throw new Error(lines.join("\n"));
  }

  if (autoRelease && acquired.length > 0) {
    for (const p of acquired) ownedSlots.add(p);
    registerProcessCleanup();
  }

  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    releaseSlotPaths(acquired);
  };

  return {
    granted: acquired.length > 0 ? acquired.length : desired,
    slots: acquired,
    release,
  };
}

/** Guard for heavy corpus-loading `tsx` scripts: reserves 1 slot from the shared macOS global worker pool. */
export function assertLocalCorpusScriptAllowed(label: string, options: Omit<AcquireSlotsOptions, "count" | "minCount" | "label"> = {}): SlotLease {
  return acquireLocalWorkerSlots({ count: 1, minCount: 1, label, ...options });
}
