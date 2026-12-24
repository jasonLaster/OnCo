/** Synchronous build input. No network, Git data imports or fallback to an unpinned edition. */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { convexRoot } from "./convex-root";
import type { Entity } from "./schema";
import type { PaperResult } from "./paper-result";
import { applyPoolBundles, loadPoolBundles, poolOverlayPaths } from "./pool-bundle";
import { deepFreeze, shouldFreezeSharedCorpus } from "./freeze";
import { readParsedEntitiesSnapshot } from "./corpus-snapshot";

export const EDITION_FILES = ["entities.json", "paper-results.json", "graph.json"] as const;
export type EditionLock = {
  format: "onco-edition-v1";
  seq: number;
  manifestSha256: string;
  contentSha256: string;
  rows: number;
  bytes: number;
  kinds: Record<string, number>;
  cutAt: string;
  sourceCommit: string;
  // The Convex manifest authenticates the canonical NDJSON streams. Pin the three
  // derived files too, so a modified cache cannot pass on the manifest alone.
  artifacts: Record<typeof EDITION_FILES[number], string>;
};
export type Edition = {
  entities: Entity[];
  paperResults: Record<string, PaperResult[]>;
  graph: {
    slices: [string, Record<string, unknown[]>][];
    cohortProtocols: { trial: string; cohorts: string[]; envelope: unknown }[];
  };
};

const digest = /^[a-f0-9]{64}$/;
function checkedFile(dir: string, file: string, expected: string) {
  const bytes = readFileSync(join(dir, file));
  if (!digest.test(expected) || createHash("sha256").update(bytes).digest("hex") !== expected) {
    throw Error("Convex edition SHA-256 mismatch: " + file);
  }
  return bytes.toString("utf8");
}

// JSON omits explicitly undefined properties. The identity checks distinguish these
// from absent fields, so reserve a marker and reject collisions at materialization.
const marker = "\u0000onco-undefined";
const minusZero = "\u0000onco-negative-zero";
export function encodeArtifact(value: unknown) {
  return JSON.stringify(value, (_, v) => {
    if (v === marker || v === minusZero) throw Error("Reserved edition marker");
    if (Object.is(v, -0)) return minusZero;
    return v === undefined ? marker : v;
  });
}

function decodeArtifact<T>(text: string): T {
  const result = JSON.parse(text);
  function restore(obj: Record<string, unknown>) {
    for (const key of Object.keys(obj)) {
      const v = obj[key];
      if (v === marker) obj[key] = undefined;
      else if (v === minusZero) obj[key] = -0;
      else if (v && typeof v === "object") restore(v as Record<string, unknown>);
    }
  }
  if (text.includes("\\u0000onco-")) restore(result);
  return result;
}

export function readLock(root: string): EditionLock {
  const lock = JSON.parse(readFileSync(join(root, "convex-edition.lock.json"), "utf8"));
  if (lock.format !== "onco-edition-v1" || !digest.test(lock.manifestSha256) || !digest.test(lock.contentSha256)
    || !Number.isSafeInteger(lock.seq) || lock.seq < 1 || !lock.artifacts) throw Error("Invalid Convex edition lock");
  return lock;
}

export function loadEdition(dir: string, lock: EditionLock): Edition {
  const manifest = JSON.parse(checkedFile(dir, "manifest.json", lock.manifestSha256));
  let rows = 0, bytes = 0;
  const seen = new Set<string>();
  for (const file of manifest.files) {
    if (seen.has(file.kind) || file.rows !== lock.kinds[file.kind] || !digest.test(file.sha256)) {
      throw Error("Invalid edition manifest entry: " + file.kind);
    }
    seen.add(file.kind);
    rows += file.rows;
    bytes += file.bytes;
  }
  if (manifest.format !== lock.format || manifest.seq !== lock.seq || manifest.contentSha256 !== lock.contentSha256
    || rows !== lock.rows || bytes !== lock.bytes || seen.size !== Object.keys(lock.kinds).length) {
    throw Error("Convex edition manifest does not match lock");
  }
  const [entities, paperResults, graph] = EDITION_FILES.map(file =>
    decodeArtifact(checkedFile(dir, file, lock.artifacts[file]))) as [Entity[], Edition["paperResults"], Edition["graph"]];
  if (entities.length !== lock.kinds.entity || Object.values(paperResults).reduce((n, a) => n + a.length, 0) !== lock.kinds["paper-result"]
    || graph.slices.length !== lock.kinds.slice || graph.cohortProtocols.length !== lock.kinds["cohort-protocol"]) {
    throw Error("Incomplete Convex edition");
  }
  for (const paper of entities) {
    if (paper.kind !== "paper") continue;
    const pmid = paper.pmid ?? paper.pubmedIndex?.pmid;
    if (paper.reportedResults) throw Error("Embedded results in edition: " + paper.id);
    if (pmid && paperResults[pmid]) paper.reportedResults = paperResults[pmid];
  }
  return { entities, paperResults, graph };
}

let cached: Edition | undefined;
let cachedParsedEntities: Entity[] | undefined;
let overlaid: { key: string; edition: Edition } | undefined;
export function resetEditionCache() {
  cached = undefined;
  cachedParsedEntities = undefined;
  overlaid = undefined;
}
/** Pre-validated entities from a verified V8 snapshot, without loading raw JSON. Returns undefined when overlay is active or snapshot is absent/disabled. */
export function convexParsedEntities(): Entity[] | undefined {
  if (process.env.ONCO_CONTENT_SOURCE === "git") return undefined;
  if (poolOverlayPaths().length > 0) return undefined;
  if (!cachedParsedEntities) {
    try {
      const root = convexRoot();
      const lock = readLock(root);
      const dir = join(root, ".convex-edition", lock.manifestSha256);
      const snap = readParsedEntitiesSnapshot(root, dir, lock);
      if (snap) {
        cachedParsedEntities = snap.parsedEntities;
        if (shouldFreezeSharedCorpus()) deepFreeze(cachedParsedEntities);
      }
    } catch {
      return undefined;
    }
  }
  return cachedParsedEntities;
}
/** The SHA-256-verified edition alone, never overlaid. */
export function convexEditionBase(): Edition | undefined {
  if (process.env.ONCO_CONTENT_SOURCE === "git") return;
  if (!cached) {
    const root = convexRoot();
    const lock = readLock(root);
    const dir = join(root, ".convex-edition", lock.manifestSha256);
    if (!existsSync(dir)) {
      throw Error(`Missing Convex edition cache at ${dir}. Run: bun run convex:materialize`);
    }
    cached = loadEdition(dir, lock);
    if (shouldFreezeSharedCorpus()) deepFreeze(cached);
  }
  return cached;
}
/**
 * The edition every reader sees. With ONCO_POOL_OVERLAY unset this is exactly the verified edition and no extra file
 * is read. With it set (comma-separated bundle files or directories) the bundles are applied in memory, for a pool
 * worker's local checks only: see src/lib/pool-bundle.ts.
 */
export function convexEdition(): Edition | undefined {
  const base = convexEditionBase();
  const paths = poolOverlayPaths();
  if (!base || !paths.length) return base;
  const key = paths.join(",");
  if (overlaid?.key !== key) overlaid = { key, edition: applyPoolBundles(base, loadPoolBundles(paths)) };
  return overlaid.edition;
}
