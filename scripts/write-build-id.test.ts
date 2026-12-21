import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import pkg from "../package.json";
import { resolveBuildId, writeBuildId } from "./write-build-id";

/**
 * /build-id.txt is how deploy checks and search-health know which commit is live. On 18 December 2026 it answered
 * 404 because production was built by Vercel's Git integration and only the release script (since retired) wrote the file.
 */
const A = "a".repeat(40);
const B = "b".repeat(40);
const C = "c".repeat(40);
const dirs: string[] = [];
function tmp(): string {
  const dir = mkdtempSync(join(tmpdir(), "build-id-"));
  dirs.push(dir);
  return dir;
}
afterEach(() => {
  vi.unstubAllEnvs();
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("build id", () => {
  it("prefers Vercel's commit, then git, then a file a CLI upload wrote", () => {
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
    // Modal snapshots omit .git. Exercise the real Git fallback in a disposable checkout.
    const dir = tmp();
    const path = join(dir, "build-id.txt");
    vi.stubEnv("GIT_CONFIG_NOSYSTEM", "1");
    vi.stubEnv("GIT_CONFIG_GLOBAL", "/dev/null");
    vi.stubEnv("GIT_DIR", join(dir, ".git"));
    vi.stubEnv("GIT_WORK_TREE", dir);
    const git = (...args: string[]) => execFileSync("git", args, { cwd: dir, encoding: "utf8" }).trim();
    git("init", "-q", "-b", "main");
    git("-c", "user.name=Build fixture", "-c", "user.email=build@example.invalid", "commit", "--allow-empty", "-qm", "fixture");
    const head = git("rev-parse", "HEAD");
    expect(writeBuildId(path, {})).toBe(head);
    expect(readFileSync(path, "utf8").trim()).toBe(head);
  });

  it("keeps the id a CLI upload wrote when it carries no git, and removes one it cannot confirm", () => {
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
