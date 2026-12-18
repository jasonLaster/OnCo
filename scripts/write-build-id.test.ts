import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import pkg from "../package.json";
import { resolveBuildId, writeBuildId } from "./write-build-id";

/**
 * /build-id.txt is how the ship chain and search-health know which commit is live. On 18 December 2026 it answered
 * 404 because production was built by Vercel's Git integration and only scripts/ship.sh wrote the file.
 */
const A = "a".repeat(40);
const B = "b".repeat(40);
const C = "c".repeat(40);
const tmp = (): string => mkdtempSync(join(tmpdir(), "build-id-"));

describe("build id", () => {
  it("prefers Vercel's commit, then git, then the file ship.sh wrote", () => {
    expect(resolveBuildId({ vercelSha: A, gitHead: `${B}\n`, existing: `${C}\n` })).toEqual({ sha: A, source: "vercel" });
    expect(resolveBuildId({ vercelSha: "", gitHead: `${B}\n`, existing: C })).toEqual({ sha: B, source: "git" });
    expect(resolveBuildId({ existing: `${C}\n` })).toEqual({ sha: C, source: "existing" });
  });

  it("refuses anything that is not a full commit SHA rather than serving a guess", () => {
    expect(resolveBuildId({ vercelSha: "abc1234", gitHead: "not a sha", existing: "unknown" })).toBeUndefined();
    expect(resolveBuildId({})).toBeUndefined();
  });

  it("writes Vercel's commit, creating public/ if it must", () => {
    const path = join(tmp(), "public", "build-id.txt");
    expect(writeBuildId(path, { VERCEL_GIT_COMMIT_SHA: A }, () => B)).toBe(A);
    expect(readFileSync(path, "utf8")).toBe(`${A}\n`);
  });

  it("writes the checkout's HEAD when Vercel names no commit", () => {
    const path = join(tmp(), "build-id.txt");
    const head = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
    expect(writeBuildId(path, {})).toBe(head);
    expect(readFileSync(path, "utf8").trim()).toBe(head);
  });

  it("keeps the id ship.sh wrote when the upload carries no git, and removes one it cannot confirm", () => {
    const dir = tmp();
    const shipped = join(dir, "shipped.txt");
    writeFileSync(shipped, `${C}\n`);
    expect(writeBuildId(shipped, {}, () => undefined)).toBe(C);

    mkdirSync(join(dir, "stale"));
    const stale = join(dir, "stale", "build-id.txt");
    writeFileSync(stale, "stale\n");
    expect(writeBuildId(stale, {}, () => undefined)).toBeUndefined();
    expect(existsSync(stale)).toBe(false);
  });

  it("runs inside npm run build, before next build copies public/, so every deploy path serves it", () => {
    const build = pkg.scripts.build;
    expect(build).toMatch(/tsx scripts\/write-build-id\.ts/);
    expect(build.indexOf("write-build-id")).toBeLessThan(build.indexOf("next build"));
  });
});
