import { describe, expect, it } from "vitest";
import { fileFilters, localRunRefusal, MAX_LOCAL_FILES } from "./vitest-local-guard";

const mac = (argv: string[], env: Record<string, string | undefined> = {}) => localRunRefusal(argv, env, "darwin");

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

  it("allows a few named test files, whatever the options", () => {
    expect(mac(["run", "src/lib/reasoning/gates.test.ts"])).toBeNull();
    expect(mac(["run", "--reporter", "json", "src/lib/a.test.ts", "-t", "some name", "scripts/b.test.ts"])).toBeNull();
    expect(mac(["src/app/page.test.tsx"])).toBeNull();
  });

  it("does not read an option's value as a filter", () => {
    expect(fileFilters(["run", "--reporter", "default", "-c", "vitest.prof.config.ts", "x.test.ts"])).toEqual(["x.test.ts"]);
  });

  it("never refuses on Linux, where CI and Modal run", () => {
    expect(localRunRefusal(["run"], {}, "linux")).toBeNull();
  });

  it("allows a deliberate full run and never re-checks inside a worker", () => {
    expect(mac(["run"], { ONCO_LOCAL_OK: "1" })).toBeNull();
    expect(mac(["run"], { VITEST_WORKER_ID: "3" })).toBeNull();
  });
});
