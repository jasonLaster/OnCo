import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  fileFilters,
  GLOBAL_MAX_WORKERS,
  isHeavyLocalTest,
  localRunRefusal,
  MAX_LOCAL_FILES,
  prepareLocalVitestRun,
  requestedWorkersRaw,
} from "./vitest-local-guard";

const mac = (argv: string[], env: Record<string, string | undefined> = {}) => localRunRefusal(argv, env, "darwin");

const dirs: string[] = [];
function tempLockDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "onco-vitest-guard-test-"));
  dirs.push(dir);
  return dir;
}

afterEach(() => {
  while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true });
});

describe("the local Vitest guard", () => {
  it("refuses the whole suite on a Mac", () => {
    expect(mac(["run"])).toMatch(/whole suite/);
    expect(mac([])).toMatch(/whole suite/);
    expect(mac(["run", "--testTimeout=600000", "--hookTimeout", "600000"])).toMatch(/whole suite/);
  });

  it("refuses a directory or a substring filter", () => {
    expect(mac(["run", "src/lib/reasoning", "src/data/reasoning"])).toMatch(/not a test file/);
    expect(mac(["run", "reasoning"])).toMatch(/not a test file/);
  });

  it("refuses too many files", () => {
    const files = Array.from({ length: MAX_LOCAL_FILES + 1 }, (_, i) => `src/lib/f${i}.test.ts`);
    expect(mac(["run", ...files])).toMatch(/more than/);
  });

  it("refuses heavy whole-corpus and whole-page render tests on a Mac", () => {
    expect(mac(["run", "src/lib/reasoning/gates.test.ts"])).toMatch(/heavy corpus\/render test/);
    expect(mac(["run", "./src/lib/reasoning/gates.test.ts"])).toMatch(/heavy corpus\/render test/);
    expect(mac(["run", "/Users/dev/repo/src/lib/reasoning/gates.test.ts"])).toMatch(/heavy corpus\/render test/);
    expect(mac(["run", "src/app/nested-anchors.test.ts"])).toMatch(/heavy corpus\/render test/);
    expect(mac(["run", "src/app/record-fold.test.ts"])).toMatch(/heavy corpus\/render test/);
    expect(isHeavyLocalTest("src/lib/reasoning/gates.test.ts")).toBe(true);
    expect(isHeavyLocalTest("scripts/vitest-local-guard.test.ts")).toBe(false);
  });

  it("refuses explicit worker counts above the global macOS cap", () => {
    expect(mac(["run", "--maxWorkers=4", "src/lib/a.test.ts"])).toMatch(/exceeds the global local cap/);
    expect(mac(["run", "--max-workers", "3", "src/lib/a.test.ts"])).toMatch(/exceeds the global local cap/);
    expect(mac(["run", "--maxWorkers=50%", "src/lib/a.test.ts"])).toMatch(/exceeds the global local cap/);
    expect(mac(["run", "src/lib/a.test.ts"], { VITEST_MAX_WORKERS: "4" })).toMatch(/exceeds the global local cap/);
    expect(mac(["run", "--maxWorkers=2", "src/lib/a.test.ts"])).toBeNull();
    expect(mac(["run", "src/lib/a.test.ts"], { VITEST_MAX_WORKERS: "1" })).toBeNull();
    expect(requestedWorkersRaw(["run", "--maxWorkers", "2", "a.test.ts"], {})).toBe("2");
  });

  it("allows a few named lightweight test files, whatever the options", () => {
    expect(mac(["run", "scripts/vitest-local-guard.test.ts"])).toBeNull();
    expect(mac(["run", "--reporter", "json", "src/lib/a.test.ts", "-t", "some name", "scripts/b.test.ts"])).toBeNull();
    expect(mac(["src/app/page.test.tsx"])).toBeNull();
  });

  it("does not read an option's value as a filter", () => {
    expect(fileFilters(["run", "--reporter", "default", "-c", "vitest.prof.config.ts", "x.test.ts"])).toEqual(["x.test.ts"]);
  });

  it("never refuses on Linux, where CI and Modal run", () => {
    expect(localRunRefusal(["run"], {}, "linux")).toBeNull();
    expect(localRunRefusal(["run", "--maxWorkers=8", "src/lib/reasoning/gates.test.ts"], {}, "linux")).toBeNull();
  });

  it("allows a deliberate full or heavy run and never re-checks inside a worker", () => {
    expect(mac(["run"], { ONCO_LOCAL_OK: "1" })).toBeNull();
    expect(mac(["run", "src/lib/reasoning/gates.test.ts"], { ONCO_LOCAL_OK: "1" })).toBeNull();
    expect(mac(["run"], { VITEST_WORKER_ID: "3" })).toBeNull();
  });

  it("clamps maxWorkers and enforces the global slot cap across concurrent Vitest runs", () => {
    const lockDir = tempLockDir();
    const alive = new Set([5001, 5002, 5003]);
    const pidAlive = (p: number) => alive.has(p);

    // 1 file claims 1 slot -> maxWorkers=1
    const r1 = prepareLocalVitestRun({
      argv: ["run", "src/lib/a.test.ts"], env: {}, platform: "darwin",
      slotOptions: { lockDir, pid: 5001, pidAlive, swapUsedMb: 0, autoRelease: false },
    });
    expect(r1.maxWorkers).toBe(1);

    // 4 files when 1 of 2 global slots is left -> clamped to maxWorkers=1
    const r2 = prepareLocalVitestRun({
      argv: ["run", "src/lib/a.test.ts", "src/lib/b.test.ts", "src/lib/c.test.ts", "src/lib/d.test.ts"], env: {}, platform: "darwin",
      slotOptions: { lockDir, pid: 5002, pidAlive, swapUsedMb: 0, autoRelease: false },
    });
    expect(r2.maxWorkers).toBe(1);

    // 3rd concurrent Vitest run is refused because 2/2 global slots are busy
    expect(() => prepareLocalVitestRun({
      argv: ["run", "src/lib/e.test.ts"], env: {}, platform: "darwin",
      slotOptions: { lockDir, pid: 5003, pidAlive, swapUsedMb: 0, autoRelease: false },
    })).toThrow(/2\/2 global local worker slots are busy/);

    r1.lease?.release();
    r2.lease?.release();

    // When idle, 4 files claim GLOBAL_MAX_WORKERS (2)
    const r3 = prepareLocalVitestRun({
      argv: ["run", "src/lib/a.test.ts", "src/lib/b.test.ts", "src/lib/c.test.ts", "src/lib/d.test.ts"], env: {}, platform: "darwin",
      slotOptions: { lockDir, pid: 5003, pidAlive, swapUsedMb: 0, autoRelease: false },
    });
    expect(r3.maxWorkers).toBe(GLOBAL_MAX_WORKERS);
    r3.lease?.release();
  });
});
