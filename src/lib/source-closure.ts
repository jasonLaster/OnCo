/**
 * The repository files a module reaches through its imports, found without executing or bundling anything.
 *
 * Used to key prebuilt snapshots (src/lib/corpus-snapshot.ts): a hand-kept file list went stale as soon as a schema
 * moved behind a re-export. This errs towards too many files. Type-only imports count, and so does an import written
 * inside a comment or string. It must never return too few: src/lib/corpus-snapshot.test.ts compares it with
 * esbuild's own closure, and an import whose target cannot be read from the source throws.
 */
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

const GAP = String.raw`(?:\s|\/\*[\s\S]*?\*\/)*`;
/** `from "x"`, `import "x"`, `import("x")` and `require("x")`, with any comments before the specifier. */
const SPECIFIER = new RegExp(String.raw`\b(?:from|import|require)${GAP}\(?${GAP}(["'\x60])([^"'\x60\n]+)\1`, "g");
const SCANNED = /\.[cm]?[jt]sx?$/;
const SUFFIXES = ["", ".ts", ".tsx", ".mts", ".js", ".mjs", ".jsx", ".json", "/index.ts", "/index.tsx", "/index.js"];

function isFile(path: string): boolean {
  return statSync(path, { throwIfNoEntry: false })?.isFile() ?? false;
}

function resolveLocal(base: string): string | undefined {
  for (const suffix of SUFFIXES) if (isFile(base + suffix)) return base + suffix;
  // `./x.js` may name `./x.ts`.
  const stem = base.replace(/\.([cm]?)jsx?$/, "");
  if (stem !== base) for (const ext of [".ts", ".tsx", ".mts"]) if (isFile(stem + ext)) return stem + ext;
  return undefined;
}

const posix = (root: string, abs: string) => relative(root, abs).replaceAll("\\", "/");

/**
 * SHA-256 of every file reachable from `entries` plus `extraFiles`, by repo-relative path. A local import that does not
 * resolve, or a missing extra file, is recorded as `MISSING`, so creating that file later changes the result.
 */
export function hashSourceClosure(
  root: string,
  entries: readonly string[],
  extraFiles: readonly string[] = [],
): Map<string, string> {
  const hashes = new Map<string, string>();
  const stack = entries.map(entry => join(root, entry));
  while (stack.length > 0) {
    const abs = stack.pop()!;
    const rel = posix(root, abs);
    if (hashes.has(rel)) continue;
    const bytes = readFileSync(abs);
    hashes.set(rel, createHash("sha256").update(bytes).digest("hex"));
    if (!SCANNED.test(rel)) continue;
    for (const [, , specifier] of bytes.toString("utf8").matchAll(SPECIFIER)) {
      const base = specifier.startsWith("@/")
        ? join(root, "src", specifier.slice(2))
        : /^\.\.?(?:\/|$)/.test(specifier) ? resolve(dirname(abs), specifier) : undefined;
      if (!base) continue;
      if (specifier.includes("${")) throw Error(`Computed import in ${rel}: ${specifier}`);
      const target = resolveLocal(base);
      if (target) stack.push(target);
      else hashes.set(posix(root, base), "MISSING");
    }
  }
  for (const rel of extraFiles) {
    if (hashes.has(rel)) continue;
    const abs = join(root, rel);
    hashes.set(rel, isFile(abs) ? createHash("sha256").update(readFileSync(abs)).digest("hex") : "MISSING");
  }
  return new Map([...hashes].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}
