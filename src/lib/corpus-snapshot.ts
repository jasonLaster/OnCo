/**
 * Prebuilt V8 binary snapshots for parsed entities (`graph()`) and the parsed reasoning layer (Plan B3.2).
 *
 * Stored beside `.convex-edition/<manifestSha256>/` and strictly keyed by:
 *   - Edition manifestSha256 + contentSha256 + artifact hashes
 *   - SHA-256 of every source and data file the loaders import, directly or not (schemas, translation waves and
 *     revisions, materialized site content), found by src/lib/source-closure.ts rather than listed by hand
 *   - convex-site.lock.json, package-lock.json (the Zod version) and the snapshot builder
 *   - Node.js + V8 runtime versions
 *   - Snapshot format version
 *
 * Raw JSON (`loadEdition`) is NOT duplicated in V8 format because JSON.parse of raw JSON is already faster
 * than V8 deserialization of raw objects; V8 snapshots target the expensive Zod validation + V2 ID derivation
 * (~77% + ~6% of cold corpus load time).
 *
 * Every snapshot file is prefixed with a 32-byte SHA-256 checksum of its V8 payload and verified before
 * deserialization. Full Zod validation still runs unconditionally in `npm run validate` (which forces
 * `ONCO_CORPUS_SNAPSHOT=0`) and whenever a snapshot is absent, stale, or `ONCO_POOL_OVERLAY` is set.
 *
 * Only pinned Edition content may be stored: writing throws while `ONCO_POOL_OVERLAY` or `ONCO_CONTENT_SOURCE=git` is
 * set, because the key names the Edition and cannot show that the content came from somewhere else.
 *
 * `src/data/v3-backfill/` sidecars are not keyed: the graph reads them when asked, and no payload holds them.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import v8 from "node:v8";
import type { Edition, EditionLock } from "./convex-edition";
import type { Entity } from "./schema";
import type { PaperResult } from "./paper-result";
import { hashSourceClosure } from "./source-closure";

// Version 1 files are never read: they could hold overlay content or predate a schema or wave edit.
const ENTITIES_FORMAT = "onco-entities-v8-2";
const REASONING_FORMAT = "onco-reasoning-v8-2";
const CHECKSUM_BYTES = 32;

/** Modules that produce each payload. Everything they import is part of the key. */
export const ENTITIES_SNAPSHOT_ENTRIES = ["src/lib/graph.ts"] as const;
export const REASONING_SNAPSHOT_ENTRIES = ["src/data/reasoning/index.ts", "src/data/paper-result-ids-v2.ts"] as const;
/** Inputs that no import reaches. */
export const SNAPSHOT_EXTRA_INPUTS = [
  "convex-site.lock.json",
  "package-lock.json",
  "scripts/build-corpus-snapshot.ts",
  "tsconfig.json",
] as const;

const ENTITIES_PREFIX = "entities-v8-";
const REASONING_PREFIX = "reasoning-v8-";

export type ParsedEntitiesSnapshotPayload = {
  parsedEntities: Entity[];
};

export type ReasoningSnapshotPayload = {
  cohortProtocols: Edition["graph"]["cohortProtocols"];
  selectedSlices: readonly (readonly [string, unknown])[];
  argumentData: {
    claims: unknown[];
    defeaters: unknown[];
    bindings: unknown[];
    cohorts: unknown[];
    consumers: unknown[];
    inputs: unknown[];
  };
  decisionModels: unknown[];
  paperResultIdsV2: Record<string, readonly string[]>;
  citableResults: Array<[string, { pmid: string; result: PaperResult }]>;
};

export function isSnapshotEnabled(): boolean {
  const raw = process.env.ONCO_CORPUS_SNAPSHOT?.trim().toLowerCase();
  if (raw === "0" || raw === "false" || raw === "off" || raw === "disable") return false;
  if (process.env.ONCO_CONTENT_SOURCE === "git") return false;
  if (process.env.ONCO_POOL_OVERLAY?.trim()) return false;
  return true;
}

/** Throw when the content now being served is not exactly the pinned Edition, so it cannot be stored under its key. */
export function assertSnapshotSourceIsPinned(): void {
  const overlay = process.env.ONCO_POOL_OVERLAY?.trim();
  if (overlay) {
    throw new Error(
      `Refusing to write a corpus snapshot while ONCO_POOL_OVERLAY is set (${overlay}): overlay content would be stored ` +
        "as the pinned Edition. Unset it and rerun.",
    );
  }
  if (process.env.ONCO_CONTENT_SOURCE === "git") {
    throw new Error("Refusing to write a corpus snapshot while ONCO_CONTENT_SOURCE=git: the content is not the pinned Edition.");
  }
}

function snapshotKey(
  root: string,
  lock: EditionLock,
  format: string,
  entries: readonly string[],
): string {
  return createHash("sha256")
    .update(
      JSON.stringify({
        format,
        node: process.version,
        v8: process.versions.v8,
        manifestSha256: lock.manifestSha256,
        contentSha256: lock.contentSha256,
        artifacts: lock.artifacts,
        sources: [...hashSourceClosure(root, entries, SNAPSHOT_EXTRA_INPUTS)],
      }),
    )
    .digest("hex")
    .slice(0, 16);
}

export function parsedEntitiesSnapshotPath(root: string, dir: string, lock: EditionLock): string {
  return join(dir, `${ENTITIES_PREFIX}${snapshotKey(root, lock, ENTITIES_FORMAT, ENTITIES_SNAPSHOT_ENTRIES)}.bin`);
}

export function reasoningSnapshotPath(root: string, dir: string, lock: EditionLock): string {
  return join(dir, `${REASONING_PREFIX}${snapshotKey(root, lock, REASONING_FORMAT, REASONING_SNAPSHOT_ENTRIES)}.bin`);
}

function writeCheckedV8(filePath: string, payload: unknown): number {
  assertSnapshotSourceIsPinned();
  const serialized = v8.serialize(payload);
  const digest = createHash("sha256").update(serialized).digest();
  const framed = Buffer.concat([digest, serialized]);
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmp, framed);
  renameSync(tmp, filePath);
  return framed.length;
}

/** Whether any snapshot exists to match, checked first because working out the key hashes every source file. */
function hasSnapshot(dir: string, prefix: string): boolean {
  return existsSync(dir) && readdirSync(dir).some(name => name.startsWith(prefix) && name.endsWith(".bin"));
}

function readCheckedV8<T>(filePath: string): T | undefined {
  if (!existsSync(filePath)) return undefined;
  try {
    const buf = readFileSync(filePath);
    if (buf.length <= CHECKSUM_BYTES) return undefined;
    const expected = buf.subarray(0, CHECKSUM_BYTES);
    const body = buf.subarray(CHECKSUM_BYTES);
    const actual = createHash("sha256").update(body).digest();
    if (!timingSafeEqual(expected, actual)) return undefined;
    return v8.deserialize(body) as T;
  } catch {
    return undefined;
  }
}

export function readParsedEntitiesSnapshot(
  root: string,
  dir: string,
  lock: EditionLock,
): ParsedEntitiesSnapshotPayload | undefined {
  if (!isSnapshotEnabled()) return undefined;
  try {
    if (!hasSnapshot(dir, ENTITIES_PREFIX)) return undefined;
    return readCheckedV8<ParsedEntitiesSnapshotPayload>(parsedEntitiesSnapshotPath(root, dir, lock));
  } catch {
    return undefined;
  }
}

export function writeParsedEntitiesSnapshot(
  root: string,
  dir: string,
  lock: EditionLock,
  payload: ParsedEntitiesSnapshotPayload,
): { path: string; bytes: number } {
  const path = parsedEntitiesSnapshotPath(root, dir, lock);
  return { path, bytes: writeCheckedV8(path, payload) };
}

export function readReasoningSnapshot(
  root: string,
  dir: string,
  lock: EditionLock,
): ReasoningSnapshotPayload | undefined {
  if (!isSnapshotEnabled()) return undefined;
  try {
    if (!hasSnapshot(dir, REASONING_PREFIX)) return undefined;
    return readCheckedV8<ReasoningSnapshotPayload>(reasoningSnapshotPath(root, dir, lock));
  } catch {
    return undefined;
  }
}

export function writeReasoningSnapshot(
  root: string,
  dir: string,
  lock: EditionLock,
  payload: ReasoningSnapshotPayload,
): { path: string; bytes: number } {
  const path = reasoningSnapshotPath(root, dir, lock);
  return { path, bytes: writeCheckedV8(path, payload) };
}
