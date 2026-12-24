/**
 * Test file ownership inventory (Phase 0 / T13).
 *
 * Scans src/, scripts/, and packages/ for all test files (*.test.ts, *.test.tsx,
 * *.test.mjs, test_*.py) and maps each to its owning CI job derived from
 * vitest.config.ts and .github/workflows/ci.yml.
 *
 * Report-only by default; pass `--strict` to exit 1 if any test file is unowned.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { posix, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT_TEST_EXCLUDE, ROOT_TEST_INCLUDE } from "./vitest-pools";

const NAMED_VITEST_ARRAYS: Record<string, readonly string[]> = {
  ROOT_TEST_INCLUDE,
  ROOT_TEST_EXCLUDE,
};

const SCAN_ROOTS = ["src", "scripts", "packages"] as const;
const SKIP_DIRS = new Set(["node_modules", ".next", "dist", "out", ".convex-edition", ".git"]);
const TEST_FILE_RE = /(?:^|\/)(?:[^/]+\.test\.(?:ts|tsx|mjs)|test_[^/]+\.py)$/;

export type OwnershipRule = {
  job: string;
  runner: string;
  matches: (relPath: string) => boolean;
};

export type TestInventoryResult = {
  total: number;
  ownedByJob: Record<string, string[]>;
  unowned: string[];
};

/** Convert a simple POSIX glob (`**`, `*`, `?`) to a RegExp. */
export function globToRegExp(glob: string): RegExp {
  const normalized = glob.replace(/^\.\//, "");
  let re = "^";
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (ch === "*" && normalized[i + 1] === "*") {
      if (normalized[i + 2] === "/") {
        re += "(?:.*/)?";
        i += 2;
      } else {
        re += ".*";
        i += 1;
      }
    } else if (ch === "*") {
      re += "[^/]*";
    } else if (ch === "?") {
      re += "[^/]";
    } else if (/[.+^${}()|[\]\\]/.test(ch)) {
      re += `\\${ch}`;
    } else {
      re += ch;
    }
  }
  re += "$";
  return new RegExp(re);
}

/** Extract string array literals (and known spreads from vitest-pools.ts) for `include`/`exclude` in vitest.config.ts. */
export function parseVitestArrayProp(configSource: string, prop: "include" | "exclude"): string[] {
  const match = new RegExp(`\\b${prop}\\s*:\\s*\\[([^\\]]*)\\]`, "s").exec(configSource);
  if (!match) return [];
  const items: string[] = [];
  for (const spreadMatch of match[1].matchAll(/\.\.\.\s*([A-Za-z0-9_]+)/g)) {
    const resolved = NAMED_VITEST_ARRAYS[spreadMatch[1]];
    if (resolved) items.push(...resolved);
  }
  for (const strMatch of match[1].matchAll(/["']([^"']+)["']/g)) {
    items.push(strMatch[1]);
  }
  return items;
}

/** Extract CI job ownership rules from vitest.config.ts and .github/workflows/ci.yml. */
export function deriveCiOwnershipRules(vitestConfigSource: string, ciYmlSource: string): OwnershipRule[] {
  const rules: OwnershipRule[] = [];

  // 1. Root Vitest `tests` job
  const includes = parseVitestArrayProp(vitestConfigSource, "include").map(globToRegExp);
  const excludes = parseVitestArrayProp(vitestConfigSource, "exclude").map(globToRegExp);
  if (includes.length > 0 && /\bvitest run\b/.test(ciYmlSource)) {
    rules.push({
      job: "tests",
      runner: "vitest",
      matches: (relPath) =>
        includes.some((re) => re.test(relPath)) && !excludes.some((re) => re.test(relPath)),
    });
  }

  // 2. Parse job-scoped `bun test <dir>` commands from ci.yml
  let currentJob: string | null = null;
  for (const line of ciYmlSource.split(/\r?\n/)) {
    const jobMatch = /^  ([a-zA-Z0-9_-]+):\s*$/.exec(line);
    if (jobMatch) {
      currentJob = jobMatch[1];
      continue;
    }
    if (!currentJob) continue;
    const bunMatch = /\bbun test\s+([^\s;|&"']+)/.exec(line);
    if (bunMatch) {
      const rawDir = bunMatch[1].replace(/^\.\//, "").replace(/\/+$/, "");
      const prefix = `${rawDir}/`;
      const jobName = currentJob;
      rules.push({
        job: jobName,
        runner: "bun test",
        matches: (relPath) =>
          relPath.startsWith(prefix) && /\.test\.(?:ts|tsx|mjs)$/.test(relPath),
      });
    }
  }

  return rules;
}

/** Recursively discover all test files under SCAN_ROOTS. */
export function discoverTestFiles(repoRoot: string): string[] {
  const found: string[] = [];

  const walk = (dir: string) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (SKIP_DIRS.has(entry.name)) continue;
      const full = resolve(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile()) {
        const rel = relative(repoRoot, full).split("\\").join(posix.sep);
        if (TEST_FILE_RE.test(rel)) {
          found.push(rel);
        }
      }
    }
  };

  for (const root of SCAN_ROOTS) {
    const abs = resolve(repoRoot, root);
    if (existsSync(abs)) walk(abs);
  }

  return found.sort();
}

export function buildTestInventory(
  files: readonly string[],
  rules: readonly OwnershipRule[],
): TestInventoryResult {
  const ownedByJob: Record<string, string[]> = {};
  const unowned: string[] = [];

  for (const file of files) {
    const owner = rules.find((rule) => rule.matches(file));
    if (owner) {
      (ownedByJob[owner.job] ??= []).push(file);
    } else {
      unowned.push(file);
    }
  }

  return {
    total: files.length,
    ownedByJob,
    unowned,
  };
}

export function scanRepoTestInventory(repoRoot = process.cwd()): TestInventoryResult {
  const vitestConfig = readFileSync(resolve(repoRoot, "vitest.config.ts"), "utf8");
  const ciYml = readFileSync(resolve(repoRoot, ".github/workflows/ci.yml"), "utf8");
  const rules = deriveCiOwnershipRules(vitestConfig, ciYml);
  const files = discoverTestFiles(repoRoot);
  return buildTestInventory(files, rules);
}

export function formatInventoryReport(inv: TestInventoryResult): string {
  const lines = [`Test file ownership inventory (${inv.total} total test files):`];
  const jobs = Object.keys(inv.ownedByJob).sort();
  for (const job of jobs) {
    lines.push(`  owned by '${job}': ${inv.ownedByJob[job].length}`);
  }
  lines.push(`  unowned: ${inv.unowned.length}`);
  if (inv.unowned.length > 0) {
    lines.push("", "Unowned test files:");
    for (const file of inv.unowned) {
      lines.push(`  - ${file}`);
    }
  }
  return lines.join("\n");
}

function main(): void {
  const args = new Set(process.argv.slice(2));
  const strict = args.has("--strict");
  const asJson = args.has("--json");

  const inventory = scanRepoTestInventory();
  if (asJson) {
    console.log(
      JSON.stringify(
        {
          total: inventory.total,
          ownedCounts: Object.fromEntries(
            Object.entries(inventory.ownedByJob).map(([job, files]) => [job, files.length]),
          ),
          unownedCount: inventory.unowned.length,
          unowned: inventory.unowned,
        },
        null,
        2,
      ),
    );
  } else {
    console.log(formatInventoryReport(inventory));
  }

  if (strict && inventory.unowned.length > 0) {
    process.exitCode = 1;
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main();
}
