import { deepStrictEqual } from "node:assert";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { convexRoot } from "./convex-root";
import { loadEdition, readLock } from "./convex-edition";
import {
  parsedEntitiesSnapshotPath,
  readParsedEntitiesSnapshot,
  readReasoningSnapshot,
  writeParsedEntitiesSnapshot,
  writeReasoningSnapshot,
} from "./corpus-snapshot";
import { EntitySchema, type Entity } from "./schema";

describe("prebuilt V8 parsed-entities & reasoning snapshots (B3.2)", () => {
  it("changes snapshot key when manifestSha256 changes and rejects 1-byte corruption", () => {
    const root = convexRoot();
    const lock = readLock(root);
    const tmp = mkdtempSync(join(tmpdir(), "onco-snap-test-"));
    try {
      const p1 = parsedEntitiesSnapshotPath(root, tmp, lock);
      const p2 = parsedEntitiesSnapshotPath(root, tmp, { ...lock, manifestSha256: "0".repeat(64) });
      expect(p1).not.toBe(p2);

      const tiny = { parsedEntities: [] };
      const { path } = writeParsedEntitiesSnapshot(root, tmp, lock, tiny);
      vi.stubEnv("ONCO_CORPUS_SNAPSHOT", "1");
      vi.stubEnv("ONCO_POOL_OVERLAY", "");
      expect(readParsedEntitiesSnapshot(root, tmp, lock)).toEqual(tiny);

      const buf = readFileSync(path);
      buf[buf.length - 1] ^= 0xff;
      writeFileSync(path, buf);
      expect(readParsedEntitiesSnapshot(root, tmp, lock)).toBeUndefined();
    } finally {
      vi.unstubAllEnvs();
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("deserialized parsedEntities snapshot is deepStrictEqual to fresh JSON + EntitySchema Zod parsing", () => {
    const root = convexRoot();
    const lock = readLock(root);
    const dir = join(root, ".convex-edition", lock.manifestSha256);

    const freshEdition = loadEdition(dir, lock);
    const freshParsed: Entity[] = freshEdition.entities.map((raw) => EntitySchema.parse(raw));

    const tmp = mkdtempSync(join(tmpdir(), "onco-snap-eq-"));
    try {
      writeParsedEntitiesSnapshot(root, tmp, lock, { parsedEntities: freshParsed });
      vi.stubEnv("ONCO_CORPUS_SNAPSHOT", "1");
      vi.stubEnv("ONCO_POOL_OVERLAY", "");
      const loaded = readParsedEntitiesSnapshot(root, tmp, lock);
      expect(loaded).toBeDefined();
      deepStrictEqual(loaded!.parsedEntities, freshParsed);
    } finally {
      vi.unstubAllEnvs();
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("deserialized reasoning snapshot is deepStrictEqual to fresh reasoning Zod parsing", async () => {
    const root = convexRoot();
    const lock = readLock(root);
    const tmp = mkdtempSync(join(tmpdir(), "onco-rsnap-eq-"));
    try {
      vi.stubEnv("ONCO_CORPUS_SNAPSHOT", "0");
      vi.resetModules();
      const [reasoning, { paperResultIdsV2 }] = await Promise.all([
        import("@/data/reasoning/index"),
        import("@/data/paper-result-ids-v2"),
      ]);
      const payload = {
        cohortProtocols: reasoning.cohortProtocols,
        selectedSlices: reasoning.namedSlices,
        argumentData: reasoning.argumentData,
        decisionModels: reasoning.decisionModels,
        paperResultIdsV2: paperResultIdsV2(),
        citableResults: [...reasoning.citableResults().entries()],
      };
      writeReasoningSnapshot(root, tmp, lock, payload);
      vi.stubEnv("ONCO_CORPUS_SNAPSHOT", "1");
      vi.stubEnv("ONCO_POOL_OVERLAY", "");
      const loaded = readReasoningSnapshot(root, tmp, lock);
      expect(loaded).toBeDefined();
      deepStrictEqual(loaded, payload);
    } finally {
      vi.unstubAllEnvs();
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
