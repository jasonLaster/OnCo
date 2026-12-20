/**
 * Refuse broad, heavy, or excess-concurrency Vitest runs on the laptop; send them to Modal instead.
 *
 * On 17 December 2026 the 36 GB development Mac panicked four times in six hours when agents ran whole directories
 * with 17 workers per run. On 19-20 December 2026 it hit three more OOM crashes (one kernel panic and two Jetsam
 * cascades that crashed WindowServer and triggered a reboot) when 5 to 7 agents simultaneously ran single-file
 * `src/lib/reasoning/gates.test.ts` (~7.7-8.0 GB each: ~3 GB Vite main process + ~5 GB forked worker) alongside
 * corpus-loading `tsx` scripts, pushing `node` to 46-51 GB.
 *
 * So on macOS:
 * 1. A run must name at most MAX_LOCAL_FILES test files (no whole suite, directories, or substring filters).
 * 2. Heavy whole-corpus / whole-page render test files (HEAVY_LOCAL_TESTS) must run on Modal unless ONCO_LOCAL_OK=1.
 * 3. Explicit --maxWorkers or VITEST_MAX_WORKERS above GLOBAL_MAX_WORKERS (2) is refused.
 * 4. The run acquires slots from the machine-wide lock pool (/tmp/onco-local-workers, shared across all worktrees
 *    and guarded corpus `tsx` scripts) and clamps Vitest's `test.maxWorkers` to the slots granted.
 *
 * CI and Modal run on Linux and are never refused. `scripts/ship.sh` sets ONCO_LOCAL_OK=1 because its full run is
 * deliberate and nothing else may run beside it.
 */
import { acquireLocalWorkerSlots, effectiveGlobalMaxWorkers, GLOBAL_MAX_WORKERS, type AcquireSlotsOptions, type SlotLease } from "./local-worker-guard";

export const MAX_LOCAL_FILES = 6;
export { GLOBAL_MAX_WORKERS };

/** Test files that load the entire corpus or render every page (~6-8 GB per run) and belong on Modal. */
export const HEAVY_LOCAL_TESTS = new Set([
  "src/lib/reasoning/gates.test.ts",
  "src/app/nested-anchors.test.ts",
  "src/app/mechanics/mechanics.test.ts",
  "src/app/record-fold.test.ts",
  "src/app/record-top.test.ts",
  "src/components/EntityDetail.test.ts",
]);

/** Options that take their value as the next argument when written without `=`. */
const TAKES_VALUE = new Set([
  "-c", "--config", "-r", "--root", "--dir", "--project", "--shard", "--reporter", "--outputFile",
  "-t", "--testNamePattern", "--maxWorkers", "--max-workers", "--minWorkers", "--min-workers",
  "--pool", "--environment", "--mode", "--testTimeout", "--hookTimeout", "--exclude", "--changed", "--tags-filter",
]);
const SUBCOMMANDS = new Set(["run", "watch", "dev", "related", "bench", "list"]);

export function fileFilters(argv: readonly string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("-")) {
      if (!a.includes("=") && TAKES_VALUE.has(a)) i++;
      continue;
    }
    if (out.length === 0 && SUBCOMMANDS.has(a)) continue;
    out.push(a);
  }
  return out;
}

export function isHeavyLocalTest(filter: string): boolean {
  const norm = filter.replace(/\\/g, "/").replace(/^\.\//, "");
  if (HEAVY_LOCAL_TESTS.has(norm)) return true;
  for (const heavy of HEAVY_LOCAL_TESTS) {
    if (norm.endsWith(`/${heavy}`)) return true;
  }
  return false;
}

/** Raw worker count requested via CLI (--maxWorkers / --max-workers) or VITEST_MAX_WORKERS. */
export function requestedWorkersRaw(argv: readonly string[], env: Record<string, string | undefined>): string | null {
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--maxWorkers" || a === "--max-workers") {
      if (i + 1 < argv.length) return argv[i + 1].trim();
    } else if (a.startsWith("--maxWorkers=") || a.startsWith("--max-workers=")) {
      return a.slice(a.indexOf("=") + 1).trim();
    }
  }
  const envVal = env.VITEST_MAX_WORKERS?.trim();
  return envVal ? envVal : null;
}

/** Why the run is refused, or null when it may go ahead. `argv` is process.argv without node and the binary. */
export function localRunRefusal(argv: readonly string[], env: Record<string, string | undefined>, platform: NodeJS.Platform): string | null {
  if (platform !== "darwin") return null;               // CI and Modal sandboxes are Linux
  if (env.ONCO_LOCAL_OK === "1") return null;
  if (env.VITEST_WORKER_ID || env.VITEST_POOL_ID) return null;

  const globalMax = effectiveGlobalMaxWorkers(env);
  const reqRaw = requestedWorkersRaw(argv, env);
  if (reqRaw !== null) {
    if (!/^\d+$/.test(reqRaw) || Number(reqRaw) < 1 || Number(reqRaw) > globalMax) {
      return [
        `Refusing local Vitest run on this Mac: requested workers "${reqRaw}" exceeds the global local cap of ${globalMax}.`,
        "Use --maxWorkers=1 or --maxWorkers=2 locally, or run on Modal with the onco-modal-runner skill.",
        "To run it here anyway, deliberately: ONCO_LOCAL_OK=1 npx vitest run ...",
      ].join("\n");
    }
  }

  const filters = fileFilters(argv);
  const notAFile = filters.filter((f) => !/\.test\.tsx?$/.test(f));
  const heavy = filters.filter(isHeavyLocalTest);
  let why: string | null = null;
  if (filters.length === 0) why = "this would run the whole suite";
  else if (notAFile.length) why = `${notAFile.map((f) => `"${f}"`).join(", ")} is not a test file and can match many`;
  else if (filters.length > MAX_LOCAL_FILES) why = `${filters.length} files is more than ${MAX_LOCAL_FILES}`;
  else if (heavy.length) why = `${heavy.map((f) => `"${f}"`).join(", ")} is a heavy corpus/render test (~8 GB per run)`;
  if (!why) return null;
  return [
    `Refusing a broad or heavy Vitest run on this Mac: ${why}.`,
    "Concurrent local runs exhausted memory and crashed this 36 GB Mac on 17 and 19-20 December 2026 (scripts/vitest-local-guard.ts).",
    `Locally, name up to ${MAX_LOCAL_FILES} lightweight test files (at most ${globalMax} global workers): npx vitest run src/lib/foo.test.ts`,
    "For gates.test.ts, whole-page render tests, a directory or the whole suite, use Modal: the onco-modal-runner skill.",
    "To run it here anyway, deliberately: ONCO_LOCAL_OK=1 npx vitest run ...",
  ].join("\n");
}

export type LocalVitestConfig = {
  /** Worker limit to pass to Vitest `test.maxWorkers` (undefined on Linux / inside workers). */
  maxWorkers?: number;
  lease?: SlotLease;
};

/**
 * Validate a local Vitest invocation and acquire machine-wide worker slots on macOS.
 * Returns the clamped `maxWorkers` to pass into `defineConfig({ test: { maxWorkers } })`.
 */
export function prepareLocalVitestRun(options: {
  argv?: readonly string[];
  env?: Record<string, string | undefined>;
  platform?: NodeJS.Platform;
  slotOptions?: Omit<AcquireSlotsOptions, "count" | "minCount" | "label" | "env" | "platform">;
} = {}): LocalVitestConfig {
  const argv = options.argv ?? process.argv.slice(2);
  const env = options.env ?? process.env;
  const platform = options.platform ?? process.platform;

  const refusal = localRunRefusal(argv, env, platform);
  if (refusal) throw new Error(refusal);
  if (platform !== "darwin") return {};
  if (env.VITEST_WORKER_ID || env.VITEST_POOL_ID) return {};

  const globalMax = effectiveGlobalMaxWorkers(env);
  const filters = fileFilters(argv);
  const reqRaw = requestedWorkersRaw(argv, env);
  const reqNum = reqRaw && /^\d+$/.test(reqRaw) && Number(reqRaw) >= 1 ? Number(reqRaw) : null;
  const desired = Math.min(reqNum ?? Math.max(1, filters.length || globalMax), globalMax);
  const label = filters.length ? `vitest ${filters.join(" ")}` : "vitest (full suite)";

  const lease = acquireLocalWorkerSlots({
    count: desired,
    minCount: 1,
    label,
    env,
    platform,
    ...options.slotOptions,
  });

  const maxWorkers = env.ONCO_LOCAL_OK === "1"
    ? (reqNum ?? globalMax)
    : Math.min(lease.granted, globalMax);

  return { maxWorkers, lease };
}

export function assertLocalRunAllowed(): void {
  prepareLocalVitestRun();
}
