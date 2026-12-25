import { deepStrictEqual } from "node:assert";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import * as esbuild from "esbuild";
import { describe, expect, it, vi } from "vitest";
import { convexRoot } from "./convex-root";
import { loadEdition, readLock } from "./convex-edition";
import {
  parsedEntitiesSnapshotPath,
  readParsedEntitiesSnapshot,
  readReasoningSnapshot,
  REASONING_SNAPSHOT_ENTRIES,
  ENTITIES_SNAPSHOT_ENTRIES,
  reasoningSnapshotPath,
  SNAPSHOT_EXTRA_INPUTS,
  writeParsedEntitiesSnapshot,
  writeReasoningSnapshot,
} from "./corpus-snapshot";
import { EntitySchema, type Entity } from "./schema";
import { hashSourceClosure } from "./source-closure";
import { buildCorpusSnapshots } from "../../scripts/build-corpus-snapshot";

describe("prebuilt V8 parsed-entities & reasoning snapshots (B3.2)", () => {
  it("changes snapshot key when manifestSha256 changes and rejects 1-byte corruption", () => {
    const root = convexRoot();
    const lock = readLock(root);
    const tmp = mkdtempSync(join(tmpdir(), "onco-snap-test-"));
    try {
      vi.stubEnv("ONCO_POOL_OVERLAY", "");
      const p1 = parsedEntitiesSnapshotPath(root, tmp, lock);
      const p2 = parsedEntitiesSnapshotPath(root, tmp, { ...lock, manifestSha256: "0".repeat(64) });
      expect(p1).not.toBe(p2);

      const tiny = { parsedEntities: [] };
      const { path } = writeParsedEntitiesSnapshot(root, tmp, lock, tiny);
      vi.stubEnv("ONCO_CORPUS_SNAPSHOT", "1");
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
      vi.stubEnv("ONCO_POOL_OVERLAY", "");
      writeParsedEntitiesSnapshot(root, tmp, lock, { parsedEntities: freshParsed });
      vi.stubEnv("ONCO_CORPUS_SNAPSHOT", "1");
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
      vi.stubEnv("ONCO_POOL_OVERLAY", "");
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
      const loaded = readReasoningSnapshot(root, tmp, lock);
      expect(loaded).toBeDefined();
      deepStrictEqual(loaded, payload);
    } finally {
      vi.unstubAllEnvs();
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});

/** What esbuild itself bundles from `entries`, as repo-relative paths. */
async function bundledFiles(root: string, entries: readonly string[]): Promise<string[]> {
  const built = await esbuild.build({
    absWorkingDir: root, entryPoints: [...entries], bundle: true, write: false, metafile: true, outdir: "unused",
    packages: "external", platform: "node", format: "esm", logLevel: "silent",
  });
  return Object.keys(built.metafile.inputs);
}

describe("snapshot key covers every input (red-team H1)", () => {
  it.each([
    ["entities", ENTITIES_SNAPSHOT_ENTRIES],
    ["reasoning", REASONING_SNAPSHOT_ENTRIES],
  ])("hashes every file the %s loader bundles", async (_, entries) => {
    const root = convexRoot();
    const bundled = await bundledFiles(root, entries);
    const hashed = hashSourceClosure(root, entries, SNAPSHOT_EXTRA_INPUTS);
    expect(bundled.length).toBeGreaterThan(20);
    expect(bundled.filter(file => !hashed.has(file))).toEqual([]);
    expect([...hashed].filter(([, hash]) => hash === "MISSING")).toEqual([]);
  });

  it("changes the key when a schema, wave, revision, site or dependency input is edited, and restores it after", () => {
    const root = convexRoot();
    const lock = readLock(root);
    const tmp = mkdtempSync(join(tmpdir(), "onco-snap-key-"));
    try {
      const files = new Set([
        ...hashSourceClosure(root, ENTITIES_SNAPSHOT_ENTRIES, SNAPSHOT_EXTRA_INPUTS).keys(),
        ...hashSourceClosure(root, REASONING_SNAPSHOT_ENTRIES, SNAPSHOT_EXTRA_INPUTS).keys(),
      ]);
      for (const file of files) {
        mkdirSync(dirname(join(tmp, file)), { recursive: true });
        cpSync(join(root, file), join(tmp, file));
      }
      const keys = () => ({ entities: parsedEntitiesSnapshotPath(tmp, "", lock), reasoning: reasoningSnapshotPath(tmp, "", lock) });
      const before = keys();
      expect(before).toEqual({ entities: parsedEntitiesSnapshotPath(root, "", lock), reasoning: reasoningSnapshotPath(root, "", lock) });

      const waves = readdirSync(join(root, "src/data/reasoning")).filter(name => /^translation-wave-.*\.ts$/.test(name) && files.has(`src/data/reasoning/${name}`));
      expect(waves).toContain("translation-wave-8a-anchored-2026-12.ts");
      const edited = (file: string) => {
        const original = readFileSync(join(tmp, file));
        writeFileSync(join(tmp, file), Buffer.concat([original, Buffer.from("\n ")]));
        const after = keys();
        writeFileSync(join(tmp, file), original);
        return { entities: after.entities !== before.entities, reasoning: after.reasoning !== before.reasoning };
      };
      for (const file of [
        "src/lib/reasoning/argument-schema.ts",
        "src/lib/reasoning/decision-schema.ts",
        "src/data/reasoning/translation-revisions-2026-12.ts",
        ...waves.map(name => `src/data/reasoning/${name}`),
      ]) expect(edited(file).reasoning, file).toBe(true);
      for (const file of [
        "src/lib/schema.ts",
        "src/lib/scoped-evidence.ts",
        "src/lib/reasoning/criterion.ts",
        "src/lib/kinds.ts",
        "convex-site.lock.json",
        "package-lock.json",
      ]) expect(edited(file), file).toEqual({ entities: true, reasoning: true });
      expect(keys()).toEqual(before);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("follows re-exports, side-effect, dynamic, commented and `.js` imports, and records unresolved ones", () => {
    const tmp = mkdtempSync(join(tmpdir(), "onco-closure-"));
    const put = (file: string, text: string) => {
      mkdirSync(dirname(join(tmp, file)), { recursive: true });
      writeFileSync(join(tmp, file), text);
    };
    try {
      put("src/a.ts", `export * from "./b";\nimport "./c";\nimport d from "@/deep";\nimport x from "./e.js";\nimport "zod";\n`
        + `const f = () => import(/* later */ "./f");\nimport raw from "./data.json";\nimport gone from "./gone.json";\n`);
      for (const file of ["src/b.ts", "src/c.ts", "src/deep/index.ts", "src/e.ts", "src/f.tsx"]) put(file, "export {};\n");
      put("src/data.json", "{}");
      const found = hashSourceClosure(tmp, ["src/a.ts"]);
      expect([...found.keys()]).toEqual([
        "src/a.ts", "src/b.ts", "src/c.ts", "src/data.json", "src/deep/index.ts", "src/e.ts", "src/f.tsx", "src/gone.json",
      ]);
      expect(found.get("src/gone.json")).toBe("MISSING");
      put("src/b.ts", "export const load = (n: string) => import(`./${n}`);\n");
      expect(() => hashSourceClosure(tmp, ["src/a.ts"])).toThrow("Computed import in src/b.ts");
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});

describe("snapshots hold only the pinned Edition (red-team H2)", () => {
  it.each([
    ["ONCO_POOL_OVERLAY", "/tmp/unreviewed.json"],
    ["ONCO_CONTENT_SOURCE", "git"],
  ])("refuses to build or write while %s is set, and leaves no file", async (name, value) => {
    const root = convexRoot();
    const lock = readLock(root);
    const tmp = mkdtempSync(join(tmpdir(), "onco-snap-overlay-"));
    try {
      vi.stubEnv("ONCO_POOL_OVERLAY", "");
      vi.stubEnv("ONCO_CORPUS_SNAPSHOT", "1");
      vi.stubEnv(name, value);
      await expect(buildCorpusSnapshots({ quiet: true })).rejects.toThrow(name);
      await expect(buildCorpusSnapshots({ quiet: true, force: true })).rejects.toThrow(name);
      expect(() => writeParsedEntitiesSnapshot(root, tmp, lock, { parsedEntities: [] })).toThrow(name);
      expect(() => writeReasoningSnapshot(root, tmp, lock, {} as Parameters<typeof writeReasoningSnapshot>[3])).toThrow(name);
      expect(readdirSync(tmp)).toEqual([]);
      // The refusal comes before the builder turns snapshot reading off for the process.
      expect(process.env.ONCO_CORPUS_SNAPSHOT).toBe("1");
    } finally {
      vi.unstubAllEnvs();
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
