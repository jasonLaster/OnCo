/**
 * Prebuilt V8 binary snapshots for parsed entities (`graph()`) and the parsed reasoning layer (Plan B3.2).
 *
 * Stored beside `.convex-edition/<manifestSha256>/` and strictly keyed by:
 *   - Edition manifestSha256 + contentSha256 + artifact hashes
 *   - SHA-256 of the schema/loader source files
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
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import v8 from "node:v8";
import type { Edition, EditionLock } from "./convex-edition";
import type { Entity } from "./schema";
import type { PaperResult } from "./paper-result";

const ENTITIES_FORMAT = "onco-entities-v8-1";
const REASONING_FORMAT = "onco-reasoning-v8-1";
const CHECKSUM_BYTES = 32;

const ENTITIES_SCHEMA_FILES = [
  "src/lib/schema.ts",
  "src/lib/paper-result.ts",
  "src/lib/convex-edition.ts",
  "src/lib/corpus-snapshot.ts",
] as const;

const REASONING_SCHEMA_FILES = [
  "src/lib/reasoning/argument.ts",
  "src/lib/reasoning/decision.ts",
  "src/lib/reasoning/translation-wave.ts",
  "src/data/reasoning/translation-waves.ts",
  "src/data/reasoning/translation-revisions-2026-12.ts",
  "src/data/reasoning/index.ts",
  "src/lib/paper-result.ts",
  "src/lib/paper-result-v2.ts",
  "src/lib/paper-result-v2-migrate.ts",
  "src/lib/corpus-snapshot.ts",
] as const;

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

function hashFiles(root: string, relPaths: readonly string[]): string {
  const h = createHash("sha256");
  for (const rel of relPaths) {
    h.update(rel);
    h.update("\0");
    h.update(readFileSync(join(root, rel)));
    h.update("\0");
  }
  return h.digest("hex");
}

function snapshotKey(
  root: string,
  lock: EditionLock,
  format: string,
  schemaFiles: readonly string[],
): string {
  const schemaDigest = hashFiles(root, schemaFiles);
  return createHash("sha256")
    .update(
      JSON.stringify({
        format,
        node: process.version,
        v8: process.versions.v8,
        manifestSha256: lock.manifestSha256,
        contentSha256: lock.contentSha256,
        artifacts: lock.artifacts,
        schemaDigest,
      }),
    )
    .digest("hex")
    .slice(0, 16);
}

export function parsedEntitiesSnapshotPath(root: string, dir: string, lock: EditionLock): string {
  return join(dir, `entities-v8-${snapshotKey(root, lock, ENTITIES_FORMAT, ENTITIES_SCHEMA_FILES)}.bin`);
}

export function reasoningSnapshotPath(root: string, dir: string, lock: EditionLock): string {
  return join(dir, `reasoning-v8-${snapshotKey(root, lock, REASONING_FORMAT, REASONING_SCHEMA_FILES)}.bin`);
}

function writeCheckedV8(filePath: string, payload: unknown): number {
  const serialized = v8.serialize(payload);
  const digest = createHash("sha256").update(serialized).digest();
  const framed = Buffer.concat([digest, serialized]);
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmp, framed);
  renameSync(tmp, filePath);
  return framed.length;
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
