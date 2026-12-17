/**
 * Refuse a broad Vitest run on the laptop; send it to Modal instead.
 *
 * On 17 December 2026 the 36 GB development Mac panicked four times in six hours. Every panic log said the
 * memory compressor had run out of segments, and every one showed `node` holding 54 to 58 GB. Each `vitest run`
 * started 17 workers (one per core but one), each worker loads the corpus at 2.5 to 4 GB, and several agents in
 * several worktrees were running whole directories at once. After each reboot the agents resumed and started the
 * same runs, so the machine went down again within minutes.
 *
 * So on macOS a run must name its test files, at most MAX_LOCAL_FILES of them. The whole suite, a directory, or
 * a substring filter that could match hundreds of files goes to Modal (the `onco-modal-runner` skill), which
 * shards the suite across sandboxes with memory to spare. CI and Modal run on Linux and are never refused.
 * `scripts/ship.sh` sets ONCO_LOCAL_OK=1 because its full run is deliberate and nothing else may run beside it.
 */

export const MAX_LOCAL_FILES = 6;

/** Options that take their value as the next argument when written without `=`. */
const TAKES_VALUE = new Set([
  "-c", "--config", "-r", "--root", "--dir", "--project", "--shard", "--reporter", "--outputFile",
  "-t", "--testNamePattern", "--maxWorkers", "--pool", "--environment", "--mode", "--testTimeout",
  "--hookTimeout", "--exclude", "--changed", "--tags-filter",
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

/** Why the run is refused, or null when it may go ahead. `argv` is process.argv without node and the binary. */
export function localRunRefusal(argv: readonly string[], env: Record<string, string | undefined>, platform: NodeJS.Platform): string | null {
  if (platform !== "darwin") return null;               // CI and Modal sandboxes are Linux
  if (env.ONCO_LOCAL_OK === "1") return null;
  if (env.VITEST_WORKER_ID || env.VITEST_POOL_ID) return null;
  const filters = fileFilters(argv);
  const notAFile = filters.filter((f) => !/\.test\.tsx?$/.test(f));
  let why: string | null = null;
  if (filters.length === 0) why = "this would run the whole suite";
  else if (notAFile.length) why = `${notAFile.map((f) => `"${f}"`).join(", ")} is not a test file and can match many`;
  else if (filters.length > MAX_LOCAL_FILES) why = `${filters.length} files is more than ${MAX_LOCAL_FILES}`;
  if (!why) return null;
  return [
    `Refusing a broad Vitest run on this Mac: ${why}.`,
    "Broad runs exhausted memory and panicked the machine four times on 17 December 2026 (scripts/vitest-local-guard.ts).",
    `Locally, name up to ${MAX_LOCAL_FILES} test files: npx vitest run src/lib/foo.test.ts`,
    "For a directory or the whole suite, use Modal: the onco-modal-runner skill.",
    "To run it here anyway, deliberately: ONCO_LOCAL_OK=1 npx vitest run ...",
  ].join("\n");
}

export function assertLocalRunAllowed(): void {
  const refusal = localRunRefusal(process.argv.slice(2), process.env, process.platform);
  if (refusal) throw new Error(refusal);
}
