import { describe, expect, it } from "vitest";
import {
  buildTestInventory,
  deriveCiOwnershipRules,
  formatInventoryReport,
  globToRegExp,
  scanRepoTestInventory,
} from "./ci-test-inventory";

describe("ci-test-inventory (T13)", () => {
  it("converts vitest include/exclude globs accurately", () => {
    const srcGlob = globToRegExp("src/**/*.test.ts");
    expect(srcGlob.test("src/app/page.test.ts")).toBe(true);
    expect(srcGlob.test("src/foo.test.ts")).toBe(true);
    expect(srcGlob.test("src/foo.test.tsx")).toBe(false);

    const mirrorExclude = globToRegExp("packages/convex-mirror/**");
    expect(mirrorExclude.test("packages/convex-mirror/src/mirror.test.ts")).toBe(true);
    expect(mirrorExclude.test("packages/convex-explorer/src/app.test.tsx")).toBe(false);
  });

  it("classifies owned and unowned test files from vitest.config.ts and ci.yml", () => {
    const vitestConfig = `
      export default defineConfig({
        test: {
          exclude: ["packages/convex-mirror/**"],
          include: ["src/**/*.test.ts", "scripts/**/*.test.ts", "packages/*/src/**/*.test.ts"],
        }
      });
    `;
    const ciYml = [
      "jobs:",
      "  mirror:",
      "    steps:",
      "      - run: bun test ./packages/convex-mirror/src/",
      "  tests:",
      "    steps:",
      "      - run: npx vitest run --testTimeout=600000",
    ].join("\n");

    const rules = deriveCiOwnershipRules(vitestConfig, ciYml);
    const inv = buildTestInventory(
      [
        "src/lib/graph.test.ts",
        "scripts/gates-parity.test.ts",
        "packages/convex-mirror/src/mirror.test.ts",
        "packages/convex-mirror/test/cutover.test.mjs",
        "packages/convex-explorer/src/App.test.tsx",
        "scripts/ops/test_workstreams.py",
      ],
      rules,
    );

    expect(inv.ownedByJob.tests).toEqual(["src/lib/graph.test.ts", "scripts/gates-parity.test.ts"]);
    expect(inv.ownedByJob.mirror).toEqual(["packages/convex-mirror/src/mirror.test.ts"]);
    expect(inv.unowned).toEqual([
      "packages/convex-mirror/test/cutover.test.mjs",
      "packages/convex-explorer/src/App.test.tsx",
      "scripts/ops/test_workstreams.py",
    ]);

    const report = formatInventoryReport(inv);
    expect(report).toContain("owned by 'tests': 2");
    expect(report).toContain("owned by 'mirror': 1");
    expect(report).toContain("unowned: 3");
  });

  it("scans the real repository and maps tests + mirror while reporting unowned files", () => {
    const inv = scanRepoTestInventory();
    expect(inv.total).toBeGreaterThan(700);
    expect(inv.ownedByJob.tests?.length ?? 0).toBeGreaterThan(700);
    expect(inv.ownedByJob.mirror?.length ?? 0).toBeGreaterThan(0);
    expect(inv.ownedByJob.tests).toContain("scripts/ci-test-inventory.test.ts");
  });
});
