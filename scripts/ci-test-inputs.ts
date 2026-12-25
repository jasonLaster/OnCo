/**
 * Rigorous per-file test input manifest & content hasher (Plan B1).
 *
 * Computes a deterministic SHA-256 `inputHash` for every root Vitest test file from:
 *   1. Exact static import closure via esbuild metafile (zero code execution, `@/*` resolved).
 *   2. Explicit, audited runtime I/O declarations (files, globs with sorted listings + contents,
 *      and Convex Edition / Site locks). Imports of materialized `.convex-edition/` files bind to
 *      the lock that produced them; an import with no known producer runs always.
 *   3. Shared tool/config inputs: `package-lock.json`, `vitest.config.ts`, `tsconfig.json`,
 *      Node major.minor version, and `HASHER_VERSION`.
 *
 * Soundness invariant:
 *   ANY test file (or transitive non-test import in its static closure) that performs
 *   filesystem, process, network, `import.meta.glob`, or computed dynamic `import()` I/O
 *   NOT covered by an explicit entry in `RUNTIME_INPUT_DECLARATIONS` is classified as
 *   `mode: "always-run"`. Unknown inputs ALWAYS run; never guess or drop coverage.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

export const HASHER_VERSION = "b1-v2" as const;

export type LockKind = "edition" | "site";

export type IoSignal =
  | "fs_import"
  | "fs_call"
  | "import_meta_glob"
  | "child_process"
  | "fetch"
  | "dynamic_import_computed";

export type RuntimeInputDeclaration = {
  /** Repo-relative POSIX path of the module or test file whose runtime I/O is audited. */
  module: string;
  /** Deterministic repo-relative file paths or glob patterns read at runtime. */
  globs: readonly string[];
  /** Convex content locks this module reads. */
  locks?: readonly LockKind[];
  /** Audit rationale explaining why this module's runtime I/O is fully accounted for. */
  rationale: string;
};

export type TestInputManifestEntry = {
  file: string;
  mode: "hashed" | "always-run";
  reason?: string;
  inputHash: string;
  staticFilesCount: number;
  runtimeGlobs: string[];
  locksIncluded: LockKind[];
};

export type TestInputManifest = {
  hasherVersion: string;
  nodeVersion: string;
  sharedInputsHash: string;
  totalFiles: number;
  hashedFiles: number;
  alwaysRunFiles: number;
  entries: TestInputManifestEntry[];
};

export type ComputeManifestOptions = {
  root?: string;
  /** Override test file list (repo-relative POSIX paths). Defaults to vitest.config.ts discovery. */
  testFiles?: readonly string[];
  /** Override runtime I/O declaration table (useful for unit tests). */
  declarations?: readonly RuntimeInputDeclaration[];
  /** Override Node version string (defaults to `process.versions.node`). */
  nodeVersion?: string;
  /** Override hasher version (defaults to `HASHER_VERSION`). */
  hasherVersion?: string;
};

export const SHARED_CONFIG_FILES = [
  "package.json",
  "package-lock.json",
  "vitest.config.ts",
  "tsconfig.json",
] as const;

/**
 * Explicit, auditable table of modules and test files whose runtime I/O is deterministic
 * and fully captured by the declared globs and/or locks.
 *
 * Any file with detected I/O NOT listed here forces every test importing it into `always-run`.
 */
export const RUNTIME_INPUT_DECLARATIONS: readonly RuntimeInputDeclaration[] = [
  // Core Convex Edition & Site readers (SHA-256-verified against lockfiles)
  {
    module: "src/lib/convex-edition.ts",
    globs: [],
    locks: ["edition"],
    rationale: "Reads convex-edition.lock.json and SHA-256-verified .convex-edition/<manifestSha256>/ artifacts.",
  },
  {
    module: "src/lib/convex-site.ts",
    globs: [],
    locks: ["site"],
    rationale: "Reads convex-site.lock.json and SHA-256-verified .convex-edition/site/<manifestSha256>/ tables.",
  },
  {
    module: "src/lib/pool-bundle.ts",
    globs: ["src/data/pool-bundles/**/*.json"],
    rationale: "Only reads pool bundle JSON files when ONCO_POOL_OVERLAY is set; reads no disk when unset.",
  },
  {
    module: "src/lib/paper-results-v3.ts",
    globs: ["src/data/v3-backfill/*.json"],
    locks: ["edition", "site"],
    rationale: "Reads convex edition/site tables and optional local src/data/v3-backfill/<pmid>.json sidecars.",
  },
  // Browser-only client fetch helpers (relative URLs / mocked in Node tests; no local disk or live network in Vitest)
  {
    module: "src/lib/ask-index.ts",
    globs: [],
    rationale: "Browser client helper calling fetch('/api/v1/ask-index.json'); relative URL cannot hit network in Node.",
  },
  {
    module: "src/lib/ask-reasoning.ts",
    globs: [],
    rationale: "Browser client helper calling fetch(REASONING_INDEX_URL); relative URL mocked in Node tests.",
  },
  {
    module: "src/lib/search-client.ts",
    globs: [],
    rationale: "Browser search helper calling fetch(url) for static index JSON; mocked in Node tests.",
  },
  {
    module: "src/lib/webmcp-tools.ts",
    globs: [],
    rationale: "Browser WebMCP helper calling fetch('/api/v1/...'); relative URL mocked in Node tests.",
  },
  {
    module: "src/lib/static-tables.ts",
    globs: [],
    rationale: "Browser static table loader calling fetch(src); mocked in Node tests.",
  },
  // Deterministic repo-file-reading library modules
  {
    module: "src/lib/country-pages.ts",
    globs: ["docs/proposals/country-coverage-2026-11.md", "src/app/countries/*/page.tsx"],
    rationale: "Reads docs/proposals/country-coverage-2026-11.md and checks src/app/countries/<cc>/page.tsx.",
  },
  {
    module: "src/lib/feed-meta.ts",
    globs: ["public/**/*.json"],
    rationale: "Reads feed metadata JSON snapshots under public/.",
  },
  {
    module: "src/lib/literature-dates.ts",
    globs: ["public/**/*.json"],
    rationale: "Reads per-record literature snapshot dates from public/<dir>/<id>.json.",
  },
  // Deterministic direct-I/O test files (audited line by line)
  {
    module: "src/lib/ask.test.ts",
    globs: ["src/data/spikes/*-papers.ts", "src/lib/evidence-papers.ts"],
    rationale: "Reads src/data/spikes/*-papers.ts listing and src/lib/evidence-papers.ts.",
  },
  {
    module: "src/lib/reasoning/decision-compiler.test.ts",
    globs: ["src/lib/decision-tool-core.ts"],
    rationale: "Reads src/lib/decision-tool-core.ts source to verify import boundary.",
  },
  {
    module: "src/data/ucsf-breast-trials.test.ts",
    globs: ["docs/audits/ucsf-breast-*.csv"],
    rationale: "Reads docs/audits/ucsf-breast-<AUDIT_DATE>.csv audit table.",
  },
  {
    module: "src/lib/reasoning/safety-rules-compiled.test.ts",
    globs: ["src/lib/reasoning/safety-rules-compiled.ts"],
    rationale: "Reads src/lib/reasoning/safety-rules-compiled.ts source text.",
  },
  {
    module: "src/lib/reasoning/projection.test.ts",
    globs: ["src/lib/reasoning/reasoning-labels.ts"],
    rationale: "Reads src/lib/reasoning/reasoning-labels.ts source text.",
  },
  {
    module: "src/lib/reasoning/eligibility.test.ts",
    globs: ["src/lib/reasoning/eligibility.ts"],
    rationale: "Reads src/lib/reasoning/eligibility.ts source text.",
  },
  {
    module: "src/lib/reasoning/trial-caveats.test.ts",
    globs: [],
    rationale: "Only creates and cleans up ephemeral mkdtempSync directories in os.tmpdir().",
  },
  {
    module: "src/lib/trial-index-dates.test.ts",
    globs: [],
    rationale: "Only reads/writes ephemeral mkdtempSync directories in os.tmpdir().",
  },
  {
    module: "src/data/orphans.test.ts",
    globs: ["src/data/orphans-floor.json"],
    rationale: "Reads src/data/orphans-floor.json ratchet file.",
  },
  {
    module: "src/lib/research.test.ts",
    globs: ["public/openalex/research/*.json", "public/openalex/research-index.json"],
    rationale: "Reads public/openalex/research/*.json snapshots and public/openalex/research-index.json.",
  },
  {
    module: "src/lib/model-reviews.test.ts",
    globs: [],
    rationale: "Only creates and writes ephemeral mkdtempSync directories in os.tmpdir().",
  },
  {
    module: "src/lib/country-pages.test.ts",
    globs: ["src/data/trial-participation.ts"],
    rationale: "Reads src/data/trial-participation.ts source text.",
  },
];

/** Shapes the site tables into `.convex-edition/client/`, so its own closure is an input of every such file. */
export const SITE_MATERIALIZER = "packages/convex-mirror/src/site-materialize.ts";

/**
 * The lock that decides the bytes of a materialized (git-ignored) import, or undefined when none is known.
 * `client/` and `site/` are written from the site dataset, not the Edition.
 */
export function lockForVirtualImport(specifier: string): LockKind | undefined {
  const path = toPosixPath(specifier).split(".convex-edition/")[1];
  if (path === undefined || path.split("/").includes("..")) return undefined;
  if (/^(?:client|site)\//.test(path)) return "site";
  if (/^[0-9a-f]{64}\//.test(path)) return "edition";
  return undefined;
}

const IO_PATTERNS: readonly [Exclude<IoSignal, "dynamic_import_computed">, RegExp][] = [
  [
    "fs_import",
    /\bfrom\s+["'](?:node:)?fs(?:\/promises)?["']|\brequire\s*\(\s*["'](?:node:)?fs(?:\/promises)?["']\s*\)/,
  ],
  [
    "fs_call",
    /\b(?:readFileSync|readdirSync|statSync|lstatSync|existsSync|readFile|readdir|globSync|glob)\s*\(/,
  ],
  ["import_meta_glob", /\bimport\.meta\.glob\s*\(/],
  [
    "child_process",
    /\bfrom\s+["'](?:node:)?child_process["']|\brequire\s*\(\s*["'](?:node:)?child_process["']\s*\)|\b(?:execFileSync|execSync|spawnSync|spawn|execFile)\s*\(/,
  ],
  ["fetch", /\bfetch\s*\(/],
];

const IGNORED_DIRS = new Set([".git", "node_modules", ".next", ".convex-edition", "dist"]);

export function toPosixPath(p: string): string {
  return p.replaceAll("\\", "/");
}

export function nodeMajorMinor(version = process.versions.node): string {
  const parts = version.replace(/^v/, "").split(".");
  return `${parts[0] ?? "0"}.${parts[1] ?? "0"}`;
}

/**
 * Enumerate all root Vitest test files matching `vitest.config.ts`:
 *   include: ["src/**\/*.test.ts", "scripts/**\/*.test.ts", "packages/*\/src/**\/*.test.ts"]
 *   exclude: ["packages/convex-mirror/**"]
 */
export function discoverRootTestFiles(root = process.cwd()): string[] {
  const results: string[] = [];

  function walk(absDir: string): void {
    if (!existsSync(absDir)) return;
    let entries;
    try {
      entries = readdirSync(absDir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (IGNORED_DIRS.has(entry.name)) continue;
        walk(join(absDir, entry.name));
      } else if (entry.isFile() && entry.name.endsWith(".test.ts")) {
        const rel = toPosixPath(relative(root, join(absDir, entry.name)));
        if (!rel.startsWith("packages/convex-mirror/")) {
          results.push(rel);
        }
      }
    }
  }

  walk(join(root, "src"));
  walk(join(root, "scripts"));

  const packagesDir = join(root, "packages");
  if (existsSync(packagesDir)) {
    for (const pkg of readdirSync(packagesDir, { withFileTypes: true })) {
      if (!pkg.isDirectory() || pkg.name === "convex-mirror") continue;
      walk(join(packagesDir, pkg.name, "src"));
    }
  }

  return results.sort();
}

/** Convert a simple POSIX glob (`*`, `**`, `?`) into a RegExp. */
export function globToRegExp(pattern: string): RegExp {
  const norm = toPosixPath(pattern).replace(/^\.\//, "");
  let out = "^";
  let i = 0;
  while (i < norm.length) {
    if (norm[i] === "*" && norm[i + 1] === "*") {
      if (norm[i + 2] === "/") {
        out += "(?:.*/)?";
        i += 3;
      } else {
        out += ".*";
        i += 2;
      }
    } else if (norm[i] === "*") {
      out += "[^/]*";
      i += 1;
    } else if (norm[i] === "?") {
      out += "[^/]";
      i += 1;
    } else {
      out += norm[i].replace(/[.+^${}()|[\]\\]/g, "\\$&");
      i += 1;
    }
  }
  out += "$";
  return new RegExp(out);
}

/** Expand a repo-relative file path or glob deterministically to sorted POSIX paths. */
export function expandGlob(root: string, pattern: string): string[] {
  const norm = toPosixPath(pattern).replace(/^\.\//, "");
  if (!/[*?]/.test(norm)) {
    const abs = join(root, norm);
    if (existsSync(abs) && statSync(abs).isFile()) return [norm];
    return [];
  }

  // Narrow walk root to static prefix before the first wildcard segment
  const segments = norm.split("/");
  const prefixSegments: string[] = [];
  for (const seg of segments) {
    if (/[*?]/.test(seg)) break;
    prefixSegments.push(seg);
  }
  const startDir = prefixSegments.length > 0 ? join(root, ...prefixSegments) : root;
  if (!existsSync(startDir)) return [];

  const re = globToRegExp(norm);
  const matches: string[] = [];

  function walk(absDir: string): void {
    let entries;
    try {
      entries = readdirSync(absDir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (IGNORED_DIRS.has(entry.name)) continue;
        walk(join(absDir, entry.name));
      } else if (entry.isFile()) {
        const rel = toPosixPath(relative(root, join(absDir, entry.name)));
        if (re.test(rel)) matches.push(rel);
      }
    }
  }

  if (statSync(startDir).isDirectory()) {
    walk(startDir);
  } else if (re.test(toPosixPath(relative(root, startDir)))) {
    matches.push(toPosixPath(relative(root, startDir)));
  }

  return matches.sort();
}

/**
 * Scan a source file for runtime I/O signals after stripping comments and TS type-only syntax
 * via `esbuild.transformSync`. Static string-literal `import("./foo")` is already resolved by
 * esbuild's metafile; computed `import(expr)` is flagged as `dynamic_import_computed`.
 */
export function scanFileIoSignals(absPath: string, relPath: string): IoSignal[] {
  let src: string;
  try {
    src = readFileSync(absPath, "utf8");
  } catch {
    return [];
  }

  const lower = relPath.toLowerCase();
  if (lower.endsWith(".json") || lower.endsWith(".css") || lower.endsWith(".svg") || lower.endsWith(".png")) {
    return [];
  }

  const loader: esbuild.Loader = lower.endsWith(".tsx")
    ? "tsx"
    : lower.endsWith(".ts") || lower.endsWith(".mts") || lower.endsWith(".cts")
      ? "ts"
      : lower.endsWith(".jsx")
        ? "jsx"
        : "js";

  let code = src;
  try {
    code = esbuild.transformSync(src, { loader, legalComments: "none" }).code;
  } catch {
    // Fall back to raw source if transform fails — conservative (never misses a signal).
  }

  const signals: IoSignal[] = [];
  for (const [name, re] of IO_PATTERNS) {
    if (re.test(code)) signals.push(name);
  }

  // Check for computed dynamic import(...) calls (non-string-literal specifier)
  const dynamicMatches = [...code.matchAll(/\bimport\s*\(([^)]*)\)/g)];
  const hasComputedImport = dynamicMatches.some((m) => !/^\s*["'][^"']+["']\s*$/.test(m[1] ?? ""));
  if (hasComputedImport) {
    signals.push("dynamic_import_computed");
  }

  return signals;
}

export type StaticClosuresResult = {
  /** Map from test file -> sorted repo-relative files in its static import closure (including itself). */
  closures: Map<string, string[]>;
  /** Map from test file -> virtual imports encountered (e.g. `.convex-edition/`). */
  virtualImports: Map<string, string[]>;
  /** All unique repo-relative files across all closures. */
  allFiles: Set<string>;
};

/**
 * Compute exact static import closures for all test files using esbuild's metafile.
 * Zero code execution; resolves `@/*` aliases via `tsconfig.json`.
 */
export async function computeStaticClosures(
  root: string,
  testFiles: readonly string[],
): Promise<StaticClosuresResult> {
  const closures = new Map<string, string[]>();
  const virtualImports = new Map<string, string[]>();
  const allFiles = new Set<string>();

  if (testFiles.length === 0) {
    return { closures, virtualImports, allFiles };
  }

  const tsconfigPath = join(root, "tsconfig.json");
  const buildResult = await esbuild.build({
    absWorkingDir: root,
    entryPoints: [...testFiles],
    bundle: true,
    write: false,
    metafile: true,
    outdir: join(root, ".esbuild-ci-inputs-virtual-out"),
    packages: "external",
    platform: "node",
    format: "esm",
    ...(existsSync(tsconfigPath) ? { tsconfig: tsconfigPath } : {}),
    logLevel: "silent",
    loader: {
      ".css": "empty",
      ".svg": "empty",
      ".png": "empty",
      ".jpg": "empty",
      ".jpeg": "empty",
      ".webp": "empty",
      ".woff": "empty",
      ".woff2": "empty",
      ".json": "json",
    },
    plugins: [
      {
        name: "onco-virtual-runtime-artifacts",
        setup(build) {
          build.onResolve({ filter: /\.convex-edition\/|public\/api\// }, (args) => ({
            path: args.path,
            namespace: "onco-virtual",
          }));
          build.onLoad({ filter: /.*/, namespace: "onco-virtual" }, () => ({
            contents: "{}",
            loader: "json",
          }));
        },
      },
    ],
    splitting: false,
    treeShaking: false,
  });

  const inputs = buildResult.metafile?.inputs ?? {};

  for (const testFile of testFiles) {
    const normTest = toPosixPath(testFile);
    const seen = new Set<string>([normTest]);
    const virtuals = new Set<string>();
    const stack: string[] = [normTest];

    while (stack.length > 0) {
      const current = stack.pop()!;
      const meta = inputs[current];
      if (!meta) continue;
      for (const imp of meta.imports) {
        if (imp.external) continue;
        if (imp.path.startsWith("onco-virtual:")) {
          virtuals.add(imp.path.slice("onco-virtual:".length));
          continue;
        }
        const normImp = toPosixPath(imp.path);
        if (!seen.has(normImp) && inputs[normImp]) {
          seen.add(normImp);
          stack.push(normImp);
        }
      }
    }

    const sortedClosure = [...seen].sort();
    closures.set(normTest, sortedClosure);
    virtualImports.set(normTest, [...virtuals].sort());
    for (const f of sortedClosure) allFiles.add(f);
  }

  return { closures, virtualImports, allFiles };
}

function sha256File(absPath: string, cache: Map<string, string>): string {
  const cached = cache.get(absPath);
  if (cached !== undefined) return cached;
  let hash: string;
  if (existsSync(absPath) && statSync(absPath).isFile()) {
    hash = createHash("sha256").update(readFileSync(absPath)).digest("hex");
  } else {
    hash = "MISSING";
  }
  cache.set(absPath, hash);
  return hash;
}

function hashLock(root: string, lock: LockKind, fileHashCache: Map<string, string>): string {
  const lockFile = lock === "edition" ? "convex-edition.lock.json" : "convex-site.lock.json";
  const absLock = join(root, lockFile);
  const lockHash = sha256File(absLock, fileHashCache);
  const h = createHash("sha256");
  h.update(`lock:${lock}\n${lockFile}:${lockHash}\n`);

  // Also bind to the materialized manifest.json when present on disk
  if (lockHash !== "MISSING") {
    try {
      const parsed = JSON.parse(readFileSync(absLock, "utf8")) as { manifestSha256?: string };
      if (typeof parsed.manifestSha256 === "string" && parsed.manifestSha256.length > 0) {
        const manifestRel =
          lock === "edition"
            ? `.convex-edition/${parsed.manifestSha256}/manifest.json`
            : `.convex-edition/site/${parsed.manifestSha256}/manifest.json`;
        const absManifest = join(root, manifestRel);
        if (existsSync(absManifest)) {
          h.update(`manifest:${manifestRel}:${sha256File(absManifest, fileHashCache)}\n`);
        }
      }
    } catch {
      // Lockfile bytes are already hashed above.
    }
  }

  return h.digest("hex");
}

function hashGlob(root: string, pattern: string, fileHashCache: Map<string, string>, globCache: Map<string, string>): string {
  const cached = globCache.get(pattern);
  if (cached !== undefined) return cached;

  const matched = expandGlob(root, pattern);
  const h = createHash("sha256");
  h.update(`glob:${pattern}\ncount:${matched.length}\n`);
  for (const rel of matched) {
    h.update(`file:${rel}:${sha256File(join(root, rel), fileHashCache)}\n`);
  }
  const digest = h.digest("hex");
  globCache.set(pattern, digest);
  return digest;
}

/**
 * Build the complete, deterministic input manifest for all root Vitest test files.
 */
export async function computeTestInputManifest(options: ComputeManifestOptions = {}): Promise<TestInputManifest> {
  const root = resolve(options.root ?? process.cwd());
  const hasherVersion = options.hasherVersion ?? HASHER_VERSION;
  const nodeVer = nodeMajorMinor(options.nodeVersion);
  const declarations = options.declarations ?? RUNTIME_INPUT_DECLARATIONS;
  const declMap = new Map<string, RuntimeInputDeclaration>(
    declarations.map((d) => [toPosixPath(d.module), d]),
  );

  const testFiles = (options.testFiles ? [...options.testFiles].map(toPosixPath).sort() : discoverRootTestFiles(root));
  const { closures, virtualImports, allFiles } = await computeStaticClosures(root, testFiles);
  const materializerFiles = existsSync(join(root, SITE_MATERIALIZER))
    ? (await computeStaticClosures(root, [SITE_MATERIALIZER])).closures.get(SITE_MATERIALIZER)!
    : [SITE_MATERIALIZER];

  // Scan every file in the union of closures once for runtime I/O signals
  const ioSignalsByFile = new Map<string, IoSignal[]>();
  for (const rel of allFiles) {
    const signals = scanFileIoSignals(join(root, rel), rel);
    if (signals.length > 0) {
      ioSignalsByFile.set(rel, signals);
    }
  }

  // Hash shared config/tool inputs once
  const fileHashCache = new Map<string, string>();
  const globHashCache = new Map<string, string>();
  const lockHashCache = new Map<LockKind, string>();

  const sharedHasher = createHash("sha256");
  sharedHasher.update(`hasher:${hasherVersion}\nnode:${nodeVer}\n`);
  for (const cfg of SHARED_CONFIG_FILES) {
    sharedHasher.update(`config:${cfg}:${sha256File(join(root, cfg), fileHashCache)}\n`);
  }
  const sharedInputsHash = sharedHasher.digest("hex");

  const entries: TestInputManifestEntry[] = [];
  let hashedFiles = 0;
  let alwaysRunFiles = 0;

  for (const testFile of testFiles) {
    const closure = closures.get(testFile) ?? [testFile];
    const virtuals = virtualImports.get(testFile) ?? [];

    const undeclaredReasons: string[] = [];
    const globsSet = new Set<string>();
    const locksSet = new Set<LockKind>();

    // A materialized import binds to the lock that produced it. One with no known producer cannot be hashed.
    let usesSiteBundle = false;
    for (const v of virtuals) {
      const lock = lockForVirtualImport(v);
      if (lock) locksSet.add(lock);
      else undeclaredReasons.push(`${v} [unbound generated import]`);
      if (lock === "site") usesSiteBundle = true;
    }

    for (const f of closure) {
      const decl = declMap.get(f);
      const signals = ioSignalsByFile.get(f);

      if (decl) {
        for (const g of decl.globs) globsSet.add(toPosixPath(g));
        for (const l of decl.locks ?? []) locksSet.add(l);
      } else if (signals && signals.length > 0) {
        undeclaredReasons.push(`${f} [${signals.join(", ")}]`);
      }
    }

    const runtimeGlobs = [...globsSet].sort();
    const locksIncluded = [...locksSet].sort() as LockKind[];

    const h = createHash("sha256");
    h.update(`shared:${sharedInputsHash}\n`);
    h.update(`test:${testFile}\n`);
    for (const f of closure) {
      h.update(`static:${f}:${sha256File(join(root, f), fileHashCache)}\n`);
    }
    if (usesSiteBundle) {
      for (const f of materializerFiles) {
        h.update(`site-materializer:${f}:${sha256File(join(root, f), fileHashCache)}\n`);
      }
    }
    for (const lock of locksIncluded) {
      let lh = lockHashCache.get(lock);
      if (lh === undefined) {
        lh = hashLock(root, lock, fileHashCache);
        lockHashCache.set(lock, lh);
      }
      h.update(`lock:${lock}:${lh}\n`);
    }
    for (const glob of runtimeGlobs) {
      h.update(`glob:${glob}:${hashGlob(root, glob, fileHashCache, globHashCache)}\n`);
    }
    const inputHash = h.digest("hex");

    if (undeclaredReasons.length > 0) {
      alwaysRunFiles += 1;
      const preview = undeclaredReasons.slice(0, 4).join("; ");
      const extra = undeclaredReasons.length > 4 ? ` (+${undeclaredReasons.length - 4} more)` : "";
      entries.push({
        file: testFile,
        mode: "always-run",
        reason: `Undeclared runtime I/O: ${preview}${extra}`,
        inputHash,
        staticFilesCount: closure.length,
        runtimeGlobs,
        locksIncluded,
      });
    } else {
      hashedFiles += 1;
      entries.push({
        file: testFile,
        mode: "hashed",
        inputHash,
        staticFilesCount: closure.length,
        runtimeGlobs,
        locksIncluded,
      });
    }
  }

  return {
    hasherVersion,
    nodeVersion: nodeVer,
    sharedInputsHash,
    totalFiles: entries.length,
    hashedFiles,
    alwaysRunFiles,
    entries,
  };
}

// --------------------------------------------------------------------------- CLI

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  let outPath: string | undefined;
  let summaryOnly = false;

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === "--out" && args[i + 1]) {
      outPath = args[++i];
    } else if (arg.startsWith("--out=")) {
      outPath = arg.slice("--out=".length);
    } else if (arg === "--summary") {
      summaryOnly = true;
    }
  }

  const manifest = await computeTestInputManifest();
  if (outPath) {
    mkdirSync(dirname(resolve(outPath)), { recursive: true });
    writeFileSync(resolve(outPath), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  }

  if (summaryOnly || outPath) {
    console.log(
      JSON.stringify(
        {
          hasherVersion: manifest.hasherVersion,
          nodeVersion: manifest.nodeVersion,
          totalFiles: manifest.totalFiles,
          hashedFiles: manifest.hashedFiles,
          alwaysRunFiles: manifest.alwaysRunFiles,
          ...(outPath ? { outPath } : {}),
        },
        null,
        2,
      ),
    );
  } else {
    process.stdout.write(`${JSON.stringify(manifest, null, 2)}\n`);
  }
}

const isEntrypoint =
  process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isEntrypoint) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
