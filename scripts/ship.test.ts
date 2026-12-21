import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

// Real commits, hooks, fast-forward pushes and classifier. All network commands and heavy
// build steps are stand-ins. No inherited login, worktree, origin or production endpoints.
const fixtures: string[] = [];
afterEach(() => {
  for (const dir of fixtures.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function release() {
  const root = mkdtempSync(join(tmpdir(), "onco-ship-"));
  fixtures.push(root);
  const cwd = join(root, "checkout");
  const remote = join(root, "origin.git");
  const bin = join(root, "bin");
  const calls = join(root, "calls");
  const env: NodeJS.ProcessEnv = {
    NODE_ENV: "test",
    HOME: root, TMPDIR: root, PATH: bin + ":/usr/bin:/bin", GIT_CONFIG_NOSYSTEM: "1",
    GIT_ALLOW_PROTOCOL: "file", TSX: resolve("node_modules/.bin/tsx"), CALLS: calls,
    VERCEL_ORG_ID: "fixture", VERCEL_PROJECT_ID: "fixture",
  };
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd, env, encoding: "utf8", stdio: "pipe" }).trim();
  const write = (file: string, text: string) => {
    mkdirSync(dirname(join(cwd, file)), { recursive: true });
    writeFileSync(join(cwd, file), text);
  };
  const stub = (name: string, body: string) =>
    writeFileSync(join(bin, name), '#!/bin/bash\nset -e\necho "' + name + ' $*" >> "$CALLS"\n' + body + "\n", { mode: 0o755 });
  mkdirSync(bin);
  symlinkSync(process.execPath, join(bin, "node"));
  writeFileSync(calls, "");
  write(".gitignore", "public/api/\npublic/build-id.txt\n");
  write("CHANGELOG.md", "Fixture\n");
  write("public/product-queue.json", "[]");
  write("src/lib/github-stars.json", "{}");
  write("package.json", "{}");
  mkdirSync(join(cwd, "scripts"));
  for (const name of ["ship.sh", "propose-product-change.sh", "change-class.ts", "queue-product-change.ts"]) {
    copyFileSync(join("scripts", name), join(cwd, "scripts", name));
  }
  git("init", "--bare", "-b", "main", remote);
  git("init", "-b", "main");
  git("config", "user.name", "Release fixture");
  git("config", "user.email", "fixture@example.invalid");
  git("add", ".");
  git("commit", "-m", "base");
  git("remote", "add", "origin", remote);
  git("push", "-u", "origin", "main");
  const base = git("rev-parse", "HEAD");
  stub("npm", [
    'if [[ $3 == "$FAIL" ]]; then exit 1; fi',
    'if [[ $3 == build:api ]]; then',
    '  mkdir -p public/api/v1/entities',
    '  echo \'' + JSON.stringify({ entity: { id: "egfr" }, route: "/genes/egfr/" }) + '\' > public/api/v1/entities/egfr.json',
    'fi',
  ].join("\n"));
  stub("npx", [
    'if [[ $1 == vitest && $FAIL == vitest ]]; then exit 1; fi',
    'if [[ $1 == vitest && $FAIL == drift ]]; then echo dirty >> CHANGELOG.md; fi',
    'if [[ $1 == vitest && $FAIL == race ]]; then',
    '  other=$(git commit-tree HEAD^{tree} -p HEAD -m concurrent)',
    '  git push origin "$other:refs/heads/main"',
    'fi',
    'if [[ $2 == scripts/change-class.ts && $FAIL == classify ]]; then exit 1; fi',
    'if [[ $1 == tsx && $2 != scripts/changelog-sync.ts ]]; then shift; exec "$TSX" "$@"; fi',
  ].join("\n"));
  stub("vercel", [
    'if [[ $1 == deploy && $FAIL == deploy ]]; then exit 1; fi',
    'if [[ $1 == whoami && $FAIL == superseded ]]; then',
    '  other=$(git commit-tree HEAD^{tree} -p HEAD -m newer)',
    '  git push origin "$other:refs/heads/main"',
    'fi',
    'if [[ $1 == deploy && $FAIL == retry && ! -f "$HOME/retried" ]]; then',
    '  touch "$HOME/retried"; echo \'"deploy_failed"\'; exit 1',
    'fi',
    'echo https://example.vercel.app',
  ].join("\n"));
  stub("gh", "echo https://example.invalid/pull/1");
  stub("sleep", 'if [[ $FAIL == stale || $FAIL == page || $FAIL == interrupted ]]; then exit 1; fi');
  stub("curl", [
    'if [[ $* == *build-id.txt ]]; then',
    '  if [[ $FAIL == stale ]]; then echo previous; else cat public/build-id.txt; fi',
    'elif [[ $FAIL == page && $* == *genes/egfr/ ]]; then echo 404; else echo 200; fi',
  ].join("\n"));
  function run(args: string[], fail = "") {
    const result = spawnSync("bash", args, { cwd, env: { ...env, FAIL: fail }, encoding: "utf8", timeout: 15000 });
    if (result.error) throw result.error;
    return { status: result.status, output: result.stdout + result.stderr, calls: readFileSync(calls, "utf8") };
  }
  const ship = (fail = "") => run(["scripts/ship.sh", "1", "Release fixture", "/", "id:egfr"], fail);
  const tip = () => git("--git-dir", remote, "rev-parse", "main");
  return { root, cwd, env, git, run, write, ship, base, tip };
}

describe("static releases", () => {
  it.each(["product", "data", "mixed"])("publishes a checked %s change without an approval round trip", (kind) => {
    const f = release();
    if (kind !== "data") f.write("src/app/page.tsx", "product");
    if (kind !== "product") f.write("src/data/record.ts", "data");
    f.git("add", "src");
    const { status, output, calls } = f.ship();
    expect(status, output).toBe(0);
    expect(output).toContain(kind === "data" ? "product 0" : "product 1");
    expect(output).toContain(kind === "product" ? "data 0" : "data 1");
    expect(f.tip()).toBe(f.git("rev-parse", "HEAD"));
    expect(f.tip()).not.toBe(f.base);
    expect(output).toContain("VERIFIED build " + f.tip() + " and 2 pages");
    expect(output).toContain("CHAIN-DONE");
    for (const step of ["convex:materialize", "validate", "typecheck", "lint", "vitest run", "build:api", "change-class.ts", "--report"]) {
      expect(calls.split("vercel deploy")[0]).toContain(step);
    }
    expect(calls).toContain("vercel deploy --prod");
    expect(calls).toContain("https://onco.cc/genes/egfr/");
    expect(calls).not.toContain("gh pr create");
    expect(existsSync(join(f.root, "onco-api-build.lock"))).toBe(false);
  });

  it.each(["convex:materialize", "build:api", "validate", "typecheck", "lint", "vitest", "drift", "classify", "hook"])(
    "does not publish after a %s failure", (failure) => {
      const f = release();
      f.write("src/app/page.tsx", "product");
      f.git("add", "src");
      if (failure === "hook") {
        writeFileSync(join(f.cwd, ".git/hooks/pre-commit"), "#!/bin/sh\nexit 1\n", { mode: 0o755 });
      }
      const result = f.ship(failure);
      expect(result.status).toBe(1);
      expect(f.tip()).toBe(f.base);
      expect(result.calls).not.toContain("vercel");
      expect(result.output).not.toContain("CHAIN-DONE");
      expect(existsSync(join(f.root, "onco-api-build.lock"))).toBe(false);
    },
  );

  it.each(["stale", "page", "deploy"])("does not confuse a push with a live release on %s failure", (failure) => {
    const f = release();
    f.write("src/app/page.tsx", "product");
    f.git("add", "src");
    const result = f.ship(failure);
    expect(result.status).toBe(1);
    expect(result.output).toContain("UPLOADED");
    expect(result.output).not.toMatch(/VERIFIED|CHAIN-DONE/);
    if (failure === "stale") expect(result.calls).not.toContain("/genes/egfr/");
    if (failure === "page") expect(result.calls).toContain("/genes/egfr/");
  });

  it("leaves unrelated files and forks alone", () => {
    const f = release();
    f.write("notes.txt", "unrelated");
    expect(f.ship().output).toContain("UNTRACKED");
    f.git("branch", "--unset-upstream");
    const result = f.ship();
    expect(result.output).toContain("WRONG-TARGET");
    expect(result.calls).toBe("");
    expect(f.tip()).toBe(f.base);
  });

  it("requires an existing Vercel project before pushing", () => {
    const f = release();
    delete f.env.VERCEL_PROJECT_ID;
    const result = f.ship();
    expect(result.output).toContain("WRONG-TARGET");
    expect(result.calls).toBe("");
    expect(f.tip()).toBe(f.base);
  });

  it("leaves another release's lock in place if interrupted while waiting", () => {
    const f = release();
    const lock = join(f.root, "onco-api-build.lock");
    mkdirSync(lock);
    const result = f.ship("interrupted");
    expect(result.status).toBe(1);
    expect(result.calls.trim()).toBe("sleep 5");
    expect(existsSync(lock)).toBe(true);
    expect(f.tip()).toBe(f.base);
  });

  it("never merges untested changes or overwrites concurrent work", () => {
    const f = release();
    f.write("src/app/page.tsx", "product");
    f.git("add", "src");
    const result = f.ship("race");
    expect(result.output).toContain("PUSH-FAILED");
    expect(result.calls).not.toContain("vercel");
    expect(f.git("show", "-s", "--format=%s", f.tip())).toBe("concurrent");
    expect(f.git("rev-parse", "HEAD^")).toBe(f.base);
    expect(f.ship().output).toContain("BASE-CHANGED");
  });

  it("retries a refused upload once, even with no new commit to create", () => {
    const f = release();
    const result = f.ship("retry");
    expect(result.status, result.output).toBe(0);
    expect(f.tip()).toBe(f.base);
    expect(result.calls.match(/vercel deploy/g)).toHaveLength(2);
    expect(result.output).toContain("CHAIN-DONE");
  });

  it("does not deploy over a newer release that landed after the push", () => {
    const f = release();
    const result = f.ship("superseded");
    expect(result.output).toContain("BASE-CHANGED");
    expect(result.calls).not.toContain("vercel deploy");
    expect(f.git("show", "-s", "--format=%s", f.tip())).toBe("newer");
  });

  it("compares package.json at the requested endpoints, including commits behind HEAD", () => {
    const f = release();
    for (const pkg of [{ scripts: { check: "check" } }, { dependencies: { example: "1" } }]) {
      f.write("package.json", JSON.stringify(pkg));
      f.git("commit", "-am", "package change");
    }
    const cmd = ["npx", "tsx", "scripts/change-class.ts"];
    expect(f.run([...cmd, "HEAD~2..HEAD~1"]).status).toBe(0);
    expect(f.run([...cmd, "HEAD~1..HEAD"]).status).toBe(2);
  });

  it("still rejects product changes in data-only jobs and reports errors in release mode", () => {
    const f = release();
    f.write("src/data/decision-tools/rule.ts", "product");
    f.git("add", "src");
    f.git("commit", "-m", "rule");
    const cmd = ["npx", "tsx", "scripts/change-class.ts"];
    expect(f.run([...cmd, "HEAD~1..HEAD"]).status).toBe(2);
    expect(f.run([...cmd, "missing..HEAD", "--report"]).status).toBe(1);
  });

  it("keeps a requested preview off the production branch and alias", () => {
    const f = release();
    f.write("src/app/page.tsx", "product");
    f.git("add", "src");
    f.git("commit", "-m", "proposal");
    const result = f.run(["scripts/propose-product-change.sh", "Review the changed page"]);
    expect(result.status, result.output).toBe(0);
    expect(result.calls).toContain("gh pr create");
    expect(result.calls).toContain("vercel deploy");
    expect(result.calls).not.toContain("--prod");
    expect(f.tip()).toBe(f.base);
  });
});
