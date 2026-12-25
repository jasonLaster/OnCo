/**
 * Partition root Vitest test files into:
 * - `shared` (`isolate: false`): pure read-only tests that can reuse the loaded corpus/graph across files in a worker.
 * - `isolated` (`isolate: true`): tests with mocks, spies, fake timers, env/global/cwd mutations, or cache resets.
 *
 * Plan B3.1: every root test file belongs to exactly one pool (union == 100%, intersection == empty).
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

export const ROOT_TEST_INCLUDE = [
  "src/**/*.test.ts",
  "scripts/**/*.test.ts",
  "packages/*/src/**/*.test.ts",
] as const;

export const ROOT_TEST_EXCLUDE = ["packages/convex-mirror/**"] as const;

/**
 * Test files that consume the precomputed reasoning evaluation (`ONCO_BUILD_EVAL` / `ONCO_EVAL_REPORT`).
 * In CI, these run inside `build-eval` right after `scripts/build-reasoning-eval.ts` and are excluded
 * from the 16 `tests` shards (via `ONCO_EXCLUDE_BUILD_EVAL_TESTS=1`) so shards start immediately after
 * `materialize`. Local `npx vitest run` leaves the env var unset and includes every file.
 */
export const BUILD_EVAL_TEST_FILES = [
  "src/lib/reasoning/api-export.test.ts",
  "src/lib/reasoning/eval-v4-surfaces-stress.test.ts",
] as const;

export const BUILD_EVAL_TEST_FILE_SET: ReadonlySet<string> = new Set(BUILD_EVAL_TEST_FILES);

export const ISOLATION_HAZARD_PATTERNS: ReadonlyArray<readonly [string, RegExp]> = [
  ["vi.mock", /\bvi\.(?:mock|doMock|unmock|importActual|importMock)\s*\(/],
  ["vi.spyOn", /\bvi\.spyOn\s*\(/],
  ["vi.useFakeTimers", /\bvi\.useFakeTimers\s*\(/],
  ["vi.stubEnv/Global", /\bvi\.(?:stubEnv|stubGlobal)\s*\(/],
  ["vi.resetModules", /\bvi\.resetModules\s*\(/],
  ["process.env", /\bprocess\.env(?:\.[A-Za-z0-9_]+|\[[^\]]+\])\s*=|delete\s+process\.env/],
  ["process.chdir", /\bprocess\.chdir\s*\(/],
  [
    "globalThis",
    /\b(?:globalThis|global)(?:\.[A-Za-z0-9_]+|\[[^\]]+\])\s*=|delete\s+(?:globalThis|global)\b|Object\.defineProperty\s*\(\s*(?:globalThis|global)\b/,
  ],
  ["vitest-environment", /@vitest-environment\b/],
  ["cache-reset", /\b(?:reset|clear)[A-Z][A-Za-z0-9]*Cache\s*\(/],
  ["date/math/console-patch", /\b(?:Date\.now|Math\.random|console\.(?:log|warn|error))\s*=/],
];

/** Files explicitly pinned to `isolated` (e.g. if order sensitivity is ever observed). */
export const FORCE_ISOLATED_FILES: ReadonlySet<string> = new Set<string>([]);

function walkTestFiles(dir: string, rootDir: string, out: string[]) {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const name of entries) {
    if (name === "node_modules" || name === ".git" || name === "dist" || name === ".next") continue;
    const full = path.join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      walkTestFiles(full, rootDir, out);
    } else if (name.endsWith(".test.ts")) {
      out.push(path.relative(rootDir, full).replace(/\\/g, "/"));
    }
  }
}

export function discoverRootVitestFiles(rootDir: string): string[] {
  const out: string[] = [];
  walkTestFiles(path.join(rootDir, "src"), rootDir, out);
  walkTestFiles(path.join(rootDir, "scripts"), rootDir, out);
  const packagesDir = path.join(rootDir, "packages");
  try {
    for (const pkg of readdirSync(packagesDir)) {
      if (pkg === "convex-mirror") continue;
      walkTestFiles(path.join(packagesDir, pkg, "src"), rootDir, out);
    }
  } catch {
    // packages/ may not exist in minimal fixtures
  }
  return [...new Set(out)].sort();
}

export function isolationHazardsInSource(source: string): string[] {
  const hits: string[] = [];
  for (const [label, pattern] of ISOLATION_HAZARD_PATTERNS) {
    if (pattern.test(source)) hits.push(label);
  }
  return hits;
}

export type VitestPools = {
  all: string[];
  shared: string[];
  isolated: string[];
  reasons: Record<string, string[]>;
};

export function classifyVitestPools(
  rootDir: string,
  options?: { excludeBuildEvalTests?: boolean },
): VitestPools {
  const discovered = discoverRootVitestFiles(rootDir);
  const all = options?.excludeBuildEvalTests
    ? discovered.filter((rel) => !BUILD_EVAL_TEST_FILE_SET.has(rel))
    : discovered;
  const shared: string[] = [];
  const isolated: string[] = [];
  const reasons: Record<string, string[]> = {};

  for (const rel of all) {
    const hits: string[] = [];
    if (FORCE_ISOLATED_FILES.has(rel)) hits.push("force-isolated");
    const source = readFileSync(path.join(rootDir, rel), "utf8");
    hits.push(...isolationHazardsInSource(source));
    if (hits.length > 0) {
      isolated.push(rel);
      reasons[rel] = hits;
    } else {
      shared.push(rel);
    }
  }

  return { all, shared, isolated, reasons };
}
