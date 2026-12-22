import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { restoreShared, saveShared } from "./shared-cache";

describe("shared edition cache", () => {
  let dir: string;
  let env: Record<string, string>;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "onco-shared-"));
    env = { ONCO_EDITION_CACHE: join(dir, "shared") };
    mkdirSync(join(dir, "a"));
    writeFileSync(join(dir, "a", "data.json"), "[1]");
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));
  const verify = (from: string) => {
    if (readFileSync(join(from, "data.json"), "utf8") !== "[1]") throw Error("mismatch");
  };

  test("a second checkout gets the first one's copy", () => {
    saveShared("site/abc", join(dir, "a"), env);
    expect(restoreShared("site/abc", join(dir, "b"), verify, env)).toBe(true);
    expect(readFileSync(join(dir, "b", "data.json"), "utf8")).toBe("[1]");
  });

  test("a copy that fails verification is not used", () => {
    saveShared("abc", join(dir, "a"), env);
    writeFileSync(join(dir, "shared", "abc", "data.json"), "[2]");
    expect(restoreShared("abc", join(dir, "b"), verify, env)).toBe(false);
  });

  test("off, missing and CI mean a download", () => {
    expect(restoreShared("abc", join(dir, "b"), verify, env)).toBe(false);
    expect(restoreShared("abc", join(dir, "b"), verify, { ONCO_EDITION_CACHE: "off" })).toBe(false);
    expect(restoreShared("abc", join(dir, "b"), verify, { CI: "true" })).toBe(false);
  });
});
