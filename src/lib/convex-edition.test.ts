import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, test, vi } from "vitest";
import * as paths from "./convex-root";
import {
  convexEdition,
  encodeArtifact,
  loadEdition,
  readLock,
  resetEditionCache,
  type EditionLock,
} from "./convex-edition";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const dirs: string[] = [];
function fixture(layout: "flat" | "workspace" = "flat") {
  const root = mkdtempSync(join(tmpdir(), "onco-edition-"));
  dirs.push(root);
  const filesMap: Record<string, string> = {};
  const serialize = (value: unknown) => encodeArtifact(value);
  const kinds = { entity: 2, "paper-result": 1, slice: 0, "cohort-protocol": 0 };
  const files = Object.entries(kinds).map(([kind, rows]) => ({ kind, rows, bytes: rows, sha256: sha(kind) }));
  const format = "onco-edition-v1", seq = 7, contentSha256 = sha("content");
  filesMap["manifest.json"] = serialize({ format, seq, contentSha256, files });
  filesMap["entities.json"] = serialize([
    { kind: "paper", id: "a", pubmedIndex: { pmid: "5" }, optional: undefined },
    { kind: "paper", id: "b", pmid: "6", pubmedIndex: { pmid: "5" } },
  ]);
  filesMap["paper-results.json"] = serialize({ "5": [{ id: "result", value: -0 }] });
  filesMap["graph.json"] = serialize({ slices: [], cohortProtocols: [] });

  const lock: EditionLock = {
    format,
    seq,
    contentSha256,
    rows: 3,
    bytes: 3,
    kinds,
    sourceCommit: "a".repeat(40),
    cutAt: new Date(0).toISOString(),
    manifestSha256: sha(filesMap["manifest.json"]),
    artifacts: {
      "entities.json": sha(filesMap["entities.json"]),
      "paper-results.json": sha(filesMap["paper-results.json"]),
      "graph.json": sha(filesMap["graph.json"]),
    },
  };

  const targetDir = layout === "workspace" ? join(root, ".convex-edition", lock.manifestSha256) : root;
  mkdirSync(targetDir, { recursive: true });
  for (const [name, text] of Object.entries(filesMap)) {
    writeFileSync(join(targetDir, name), text);
  }
  writeFileSync(join(root, "convex-edition.lock.json"), serialize(lock));
  return { dir: targetDir, root, lock };
}

afterEach(() => {
  resetEditionCache();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

test("Convex edition is the default, Git opt-out skips the cache, and missing lock/cache fail closed", () => {
  const { root, dir } = fixture("workspace");

  // Explicit Git opt-out never touches the cache
  vi.spyOn(paths, "convexRoot").mockReturnValue(join(root, "missing"));
  vi.stubEnv("ONCO_CONTENT_SOURCE", "git");
  expect(convexEdition()).toBeUndefined();

  // Default (unset ONCO_CONTENT_SOURCE) fails closed on missing lock
  vi.stubEnv("ONCO_CONTENT_SOURCE", "");
  delete process.env.ONCO_CONTENT_SOURCE;
  expect(() => convexEdition()).toThrow(/convex-edition.lock/);

  // Explicit convex-edition also fails closed on missing lock
  vi.stubEnv("ONCO_CONTENT_SOURCE", "convex-edition");
  expect(() => convexEdition()).toThrow(/convex-edition.lock/);

  // Present lock + present cache loads by default
  delete process.env.ONCO_CONTENT_SOURCE;
  vi.spyOn(paths, "convexRoot").mockReturnValue(root);
  const loaded = convexEdition();
  expect(loaded?.entities).toHaveLength(2);

  // Present lock + missing cache dir gives actionable materialize error
  resetEditionCache();
  rmSync(dir, { recursive: true, force: true });
  expect(() => convexEdition()).toThrow(/Missing Convex edition cache.*bun run convex:materialize/);
});

test("reattaches by indexed PMID, prefers curated PMID and retains explicit undefined", () => {
  const { dir } = fixture();
  const data = loadEdition(dir, readLock(dir));
  expect(data.entities[0]).toHaveProperty("optional", undefined);
  expect(data.paperResults["5"][0]).toHaveProperty("value", -0);
  expect(data.entities[0]).toHaveProperty("reportedResults", data.paperResults["5"]);
  expect(data.entities[1]).not.toHaveProperty("reportedResults");
});

test.each(["manifest.json", "graph.json", "entities.json", "paper-results.json"])("rejects tampered %s", file => {
  const { dir, lock } = fixture();
  writeFileSync(join(dir, file), "{}");
  expect(() => loadEdition(dir, lock)).toThrow(/SHA-256/);
});

test("refuses mismatched edition metadata and missing files", () => {
  const { dir, lock } = fixture();
  expect(() => loadEdition(dir, { ...lock, seq: 8 })).toThrow(/manifest/);
  rmSync(join(dir, "graph.json"));
  expect(() => loadEdition(dir, lock)).toThrow(/graph.json/);
});
