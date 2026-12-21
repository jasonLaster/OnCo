/** One directory per independently replaced NCT range. No graph import at runtime. */
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { siteAuxData, siteAuxFilesByPrefix, siteContentRow } from "../src/lib/convex-site";
import type { RegistryRow } from "./ingest-trial-registry";

export const STORE = "src/data/trial-registry";
export const MAX_PART_BYTES = 40_000_000;
const ROWS_PER_PART = 1000;
export const shard = (nct: string) => String(Math.min(31, Math.floor(Number(nct.slice(3)) / 250000)));
const partName = (i: number) => `${String(i).padStart(4, "0")}.jsonl.gz`;
const manifest = "manifest.json";

export function shardPath(root: string, key: string) {
  if (!/^(?:[0-9]|[12][0-9]|3[01])$/.test(key)) throw new Error(`Invalid shard ${key}`);
  return join(root, key.padStart(2, "0"));
}

export function hasShard(root: string, key: string): boolean {
  const dir = shardPath(root, key);
  if (existsSync(dir)) return true;
  if (root === STORE) {
    return siteContentRow(`aux/trial-registry/${key.padStart(2, "0")}`) !== undefined;
  }
  return false;
}

export function storeKeys(root: string) {
  if (root === STORE && !existsSync(root)) {
    return siteAuxFilesByPrefix("trial-registry").map(({ name }) => {
      if (!/^(?:[0-2]\d|3[01])$/.test(name)) throw new Error(`Unexpected registry entry ${name}`);
      return String(Number(name));
    });
  }
  return readdirSync(root).sort().map(name => {
    if (!/^(?:[0-2]\d|3[01])$/.test(name)) throw new Error(`Unexpected registry entry ${name}`);
    return String(Number(name));
  });
}

function compress(text: string) {
  // Node emits zero MTIME and no filename. Make the OS byte independent of the host too.
  const bytes = gzipSync(text, { level: 9 });
  bytes[9] = 255;
  return bytes;
}

/** Write only into fresh output. Bisect oversized batches without splitting a record. */
export function writeShard(root: string, key: string, rows: RegistryRow[], cap = MAX_PART_BYTES) {
  if (!rows.length || !Number.isInteger(cap) || cap <= 0 || cap > MAX_PART_BYTES) throw new Error("Invalid shard or size limit");
  const dir = shardPath(root, key);
  mkdirSync(root, { recursive: true });
  mkdirSync(dir);
  const hash = createHash("sha256");
  let parts = 0;
  function emit(lines: string[]) {
    const bytes = compress(lines.join(""));
    if (bytes.length <= cap) {
      writeFileSync(join(dir, partName(parts++)), bytes);
      return;
    }
    if (lines.length === 1) throw new Error("One registry row exceeds the compressed size limit");
    const mid = Math.floor(lines.length / 2);
    emit(lines.slice(0, mid));
    emit(lines.slice(mid));
  }
  for (let i = 0; i < rows.length; i += ROWS_PER_PART) {
    const lines = rows.slice(i, i + ROWS_PER_PART).map(row => JSON.stringify(row) + "\n");
    for (const line of lines) hash.update(line);
    emit(lines);
  }
  const summary = { parts, rows: rows.length, sha256: hash.digest("hex") };
  writeFileSync(join(dir, manifest), JSON.stringify(summary) + "\n");
}

function* verifyAndYieldParts(
  label: string,
  key: string,
  expected: { parts: number; rows: number; sha256: string },
  parts: Array<{ name: string; bytes: Buffer }>,
): Generator<RegistryRow> {
  if (!parts.length || parts.length !== expected.parts || parts.some((p, i) => p.name !== partName(i)))
    throw new Error(`Missing or unexpected part in ${label}`);
  const hash = createHash("sha256");
  let previous = "", count = 0;
  for (const { name, bytes } of parts) {
    const partLabel = `${label}/${name}`;
    if (bytes.length > MAX_PART_BYTES) throw new Error(`Oversized registry part ${partLabel}`);
    if (bytes[3] !== 0 || bytes.readUInt32LE(4) !== 0 || bytes[9] !== 255)
      throw new Error(`Unexpected gzip header in ${partLabel}`);
    const raw = gunzipSync(bytes);
    hash.update(raw);
    if (raw.at(-1) !== 10) throw new Error(`Empty or truncated part ${partLabel}`);
    for (const line of raw.toString("utf8", 0, raw.length - 1).split("\n")) {
      const row: RegistryRow = JSON.parse(line);
      if (!/^NCT\d{8}$/.test(row.nct) || shard(row.nct) !== key || row.nct <= previous)
        throw new Error(`Wrong range, overlap or unordered NCT ${row.nct} in ${partLabel}`);
      previous = row.nct;
      count++;
      yield row;
    }
  }
  if (count !== expected.rows || hash.digest("hex") !== expected.sha256)
    throw new Error(`Registry row count or hash mismatch in ${label}`);
}

/** Drain the iterator to check the full uncompressed stream, including any missing tail. */
export function* readShard(root: string, key: string): Generator<RegistryRow> {
  const dir = shardPath(root, key);
  if (root === STORE && !existsSync(dir)) {
    const padded = key.padStart(2, "0");
    const entry = siteAuxData<{
      manifest: { parts: number; rows: number; sha256: string };
      gzipBase64?: string;
      parts?: Array<{ name: string; gzipBase64: string }>;
    }>(`trial-registry/${padded}`);
    const parts = entry.parts
      ? entry.parts.map(p => ({ name: p.name, bytes: Buffer.from(p.gzipBase64, "base64") }))
      : entry.gzipBase64 !== undefined
        ? [{ name: partName(0), bytes: Buffer.from(entry.gzipBase64, "base64") }]
        : [];
    yield* verifyAndYieldParts(`aux/trial-registry/${padded}`, key, entry.manifest, parts);
    return;
  }
  const expected = JSON.parse(readFileSync(join(dir, manifest), "utf8"));
  const names = readdirSync(dir).filter(n => n !== manifest).sort();
  if (!names.length || names.length !== expected.parts || names.some((n, i) => n !== partName(i)))
    throw new Error(`Missing or unexpected part in ${dir}`);
  const parts: Array<{ name: string; bytes: Buffer }> = [];
  for (const name of names) {
    const path = join(dir, name);
    if (statSync(path).size > MAX_PART_BYTES) throw new Error(`Oversized registry part ${path}`);
    parts.push({ name, bytes: readFileSync(path) });
  }
  yield* verifyAndYieldParts(dir, key, expected, parts);
}

/** Validate the pulled copy on the destination filesystem before replacing any old parts. */
export function installShards(from: string, root: string, scope: string) {
  const keys = storeKeys(from);
  if (!keys.length || (scope !== "pilot" && (keys.length !== 1 || keys[0] !== scope)))
    throw new Error("Unexpected registry output scope");
  mkdirSync(root, { recursive: true });
  const stage = mkdtempSync(join(root, ".incoming-"));
  let keepBackup = false;
  try {
    for (const key of keys) {
      cpSync(shardPath(from, key), shardPath(stage, key), { recursive: true });
      for (const row of readShard(stage, key)) {
        if (scope === "pilot" && (!row.hasResults || !row.phases?.includes("PHASE3") || row.supplements))
          throw new Error(`Unexpected pilot row ${row.nct}`);
      }
    }
    for (const key of keys) {
      const dest = shardPath(root, key);
      const backup = join(stage, "previous-" + key);
      if (existsSync(dest)) renameSync(dest, backup);
      try {
        renameSync(shardPath(stage, key), dest);
      } catch (error) {
        if (existsSync(backup)) {
          // If restore itself fails, leave the old directory intact for recovery.
          keepBackup = true;
          renameSync(backup, dest);
          keepBackup = false;
        }
        throw error;
      }
    }
  } finally {
    if (!keepBackup) rmSync(stage, { recursive: true, force: true });
  }
}

if (require.main === module) installShards(process.argv[2], STORE, process.argv[3]);
