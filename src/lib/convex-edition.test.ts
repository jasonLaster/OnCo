import { createHash } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, test, vi } from "vitest";
import { convexEdition, encodeArtifact, loadEdition, readLock, type EditionLock } from "./convex-edition";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const dirs: string[] = [];
function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "onco-edition-"));
  dirs.push(dir);
  const save = (name: string, value: unknown) => {
    const text = encodeArtifact(value);
    writeFileSync(join(dir, name), text);
    return sha(text);
  };
  const kinds = { entity: 2, "paper-result": 1, slice: 0, "cohort-protocol": 0 };
  const files = Object.entries(kinds).map(([kind, rows]) => ({ kind, rows, bytes: rows, sha256: sha(kind) }));
  const format = "onco-edition-v1", seq = 7, contentSha256 = sha("content");
  const lock: EditionLock = {
    format, seq, contentSha256, rows: 3, bytes: 3, kinds, sourceCommit: "a".repeat(40), cutAt: new Date(0).toISOString(),
    manifestSha256: save("manifest.json", { format, seq, contentSha256, files }),
    artifacts: {
      "entities.json": save("entities.json", [
        { kind: "paper", id: "a", pubmedIndex: { pmid: "5" }, optional: undefined },
        { kind: "paper", id: "b", pmid: "6", pubmedIndex: { pmid: "5" } },
      ]),
      "paper-results.json": save("paper-results.json", { "5": [{ id: "result", value: -0 }] }),
      "graph.json": save("graph.json", { slices: [], cohortProtocols: [] }),
    },
  };
  save("convex-edition.lock.json", lock);
  return { dir, lock };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

test("Git never needs the cache and an opted-in missing lock fails closed", () => {
  const { dir } = fixture();
  vi.spyOn(process, "cwd").mockReturnValue(join(dir, "missing"));
  vi.stubEnv("ONCO_CONTENT_SOURCE", "git");
  expect(convexEdition()).toBeUndefined();
  vi.stubEnv("ONCO_CONTENT_SOURCE", "convex-edition");
  expect(() => convexEdition()).toThrow(/convex-edition.lock/);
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
