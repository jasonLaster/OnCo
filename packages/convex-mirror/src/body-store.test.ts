import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { bodyStorePath, loadBodies, saveBodies } from "./body-store";

describe("body store", () => {
  let dir: string;
  beforeEach(() => { dir = mkdtempSync(join(tmpdir(), "onco-bodies-")); });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  test("round-trips across chunk boundaries", () => {
    const file = join(dir, "s", "store.gz");
    const big = JSON.stringify("x".repeat(9 * 1024 * 1024));
    saveBodies(file, [["a".repeat(64), '{"é":"\\n"}'], ["b".repeat(64), big], ["c".repeat(64), "1"]]);
    const loaded = loadBodies(file);
    expect([...loaded.keys()]).toEqual(["a", "b", "c"].map(k => k.repeat(64)));
    expect(loaded.get("a".repeat(64))).toBe('{"é":"\\n"}');
    expect(loaded.get("b".repeat(64))).toBe(big);
    expect(loaded.get("c".repeat(64))).toBe("1");
  });

  test("a damaged store is empty, and off or tests have none", () => {
    writeFileSync(join(dir, "bad"), "not gzip");
    expect(loadBodies(join(dir, "bad")).size).toBe(0);
    expect(bodyStorePath(dir, { ONCO_BODY_STORE: "off" })).toBeUndefined();
    expect(bodyStorePath(dir, { NODE_ENV: "test" })).toBeUndefined();
    expect(bodyStorePath(dir, { CI: "true" })).toContain(".convex-edition");
  });
});
