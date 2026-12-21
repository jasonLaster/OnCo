/**
 * Which JavaScript runtimes may compute evidence revisions that are written to the hosted store.
 *
 * An entity row and a slice row carry `_editionOrder`, a deflate-compressed list of the original field order
 * (`fieldOrder` in edition-cutover.ts). The row revision is the SHA-256 of the canonical body, so the compressed
 * bytes are part of the revision. `deflateRawSync` does not produce the same bytes everywhere: the bytes depend on the
 * zlib build behind it. Measured on the pinned Edition 42 (244,972 live heads, 21 December 2026):
 *
 *   official Node.js builds (bundled zlib)  reproduce every live head revision (24.22.3, 26.13.1, 26.14.0, 26.15.0, 26.15.1)
 *   Bun 1.4.5                               reproduces 4,291 of 27,918 entity heads and none of the 72 slice heads
 *   Homebrew Node 26.15.0 (system zlib)     reproduces none of the entity or slice heads
 *
 * Every other kind is a plain SHA-256 of canonical JSON and is the same on every runtime. A writer on a runtime that
 * cannot reproduce the pinned bytes would rewrite every entity and slice row (a new head each) and leave unchanged
 * content with new revisions, so the write commands refuse to run there. The check is behavioural, not a name check:
 * it compresses fixed, deterministic payloads and compares the SHA-256 of the output with the value pinned below.
 *
 * Change `PINNED_FIELD_ORDER_DIGEST` only when the live heads are deliberately being re-keyed to a new compressor, and
 * measure the whole edition first (docs/convex/OPERATIONS.md, "Runtime for revision writers").
 */
import { createHash } from "node:crypto";
import { realpathSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";

export const PINNED_FIELD_ORDER_DIGEST = "a23c8e28adf6356cdee136df655cd0c817059091c4a470111c16fe75fff062c3";

const VOCABULARY = [
  "id", "kind", "name", "title", "pmid", "year", "journal", "authors", "doi", "abstract", "claim", "defeater", "quote",
  "source", "section", "arm", "armId", "n", "events", "hr", "ci", "lower", "upper", "pValue", "endpoint", "population",
  "subgroup", "stratum", "followUp", "median", "unit", "analysis", "applicability", "limits", "caveats",
  "tier", "status", "checkedOn", "url", "label", "trial", "drug", "cancer", "line", "setting", "biomarker", "result",
];

/** Deterministic 32-bit generator (xorshift32): the same sequence in every runtime. */
function generator(seed: number) {
  let s = seed >>> 0;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s;
  };
}

/** Lists of keys in the shape `fieldOrder` writes, from small to large like real entity and slice rows. */
export function canaryPayloads(): string[] {
  return [[40, 5], [1_500, 11], [60_000, 23]].map(([lists, seed]) => {
    const next = generator(seed * 2654435761);
    const out: string[][] = [];
    for (let i = 0; i < lists; i++) {
      const width = 2 + (next() % 14);
      out.push(Array.from({ length: width }, () => VOCABULARY[next() % VOCABULARY.length] + (next() % 7 === 0 ? String(next() % 100) : "")));
    }
    return JSON.stringify(out);
  });
}

export function fieldOrderDigest(deflate: (input: string) => Buffer = deflateRawSync): string {
  const hash = createHash("sha256");
  for (const payload of canaryPayloads()) {
    const bytes = deflate(payload);
    hash.update(String(bytes.length) + ":");
    hash.update(bytes);
  }
  return hash.digest("hex");
}

export function describeRuntime(): string {
  const v = process.versions as Record<string, string | undefined>;
  return (v.bun ? "Bun " + v.bun : "Node " + process.version) + ", zlib " + (v.zlib ?? "unknown");
}

export function runtimeReproducesPinnedRevisions(deflate?: (input: string) => Buffer): boolean {
  return fieldOrderDigest(deflate) === PINNED_FIELD_ORDER_DIGEST;
}

/**
 * Refuse a write command that computes revisions on a runtime that cannot reproduce the pinned ones. Call it before
 * the corpus is built or any request is made.
 */
export function assertRevisionRuntime(command: string, deflate?: (input: string) => Buffer) {
  if (runtimeReproducesPinnedRevisions(deflate)) return;
  throw Error(
    `${command} refused: this runtime (${describeRuntime()}) compresses the field order differently from the writer that ` +
      "produced the live entity and slice revisions, so it would compute new revisions for rows whose content has not changed. " +
      "Run it with an official Node.js build through tsx instead, for example: npx tsx " +
      "packages/convex-mirror/src/<file>.ts <command> (not bun, and not a Node built against the system zlib, such as the Homebrew one). " +
      "See docs/convex/OPERATIONS.md, Runtime for revision writers.",
  );
}

/** The real path of a file when it can be resolved, otherwise the absolute path. */
function realOrAbsolute(file: string) {
  try {
    return realpathSync(file);
  } catch {
    return resolve(file);
  }
}

/**
 * True when this module is the script being run. `import.meta.main` is undefined on some Node builds (Node 20), where
 * `if (import.meta.main)` would skip the whole command and exit 0 without doing anything, so the script path is compared
 * as well, by real path: the main module URL is the real path, so a symlinked or aliased script path (a /tmp alias of
 * /private/tmp, a symlinked directory) must be resolved first. An extensionless path that only the loader resolves does not
 * match; use the documented relative command with the `.ts` extension. Never use `import.meta.main` alone for a writer.
 */
export function isEntryPoint(meta: { url: string; main?: boolean }) {
  return meta.main === true || (Boolean(process.argv[1]) && realOrAbsolute(process.argv[1]) === realOrAbsolute(fileURLToPath(meta.url)));
}
