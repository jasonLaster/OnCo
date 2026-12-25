import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  BUILD_EVAL_TEST_FILES,
  classifyVitestPools,
  discoverRootVitestFiles,
  isolationHazardsInSource,
} from "./vitest-pools";

const ROOT = path.resolve(__dirname, "..");

describe("vitest B3.1 shared/isolated pool partition", () => {
  const pools = classifyVitestPools(ROOT);

  it("covers 100% of root Vitest files with zero overlap", () => {
    const expectedAll = discoverRootVitestFiles(ROOT);
    const sharedSet = new Set(pools.shared);
    const isolatedSet = new Set(pools.isolated);

    const intersection = pools.shared.filter((f) => isolatedSet.has(f));
    expect(intersection).toEqual([]);

    const union = [...new Set([...pools.shared, ...pools.isolated])].sort();
    expect(union).toEqual(expectedAll);
    expect(sharedSet.size + isolatedSet.size).toBe(expectedAll.length);
  });

  it("places a large majority of files in the shared pool and isolates known hazard files", () => {
    // 493 root test files after Batch 2 removed 11 obsolete CLI/MCP/static-API test files on 24 Dec 2026 (was 504).
    expect(pools.all.length).toBeGreaterThanOrEqual(480);
    expect(pools.shared.length).toBeGreaterThanOrEqual(440);
    expect(pools.isolated).toContain("src/lib/convex-edition.test.ts");
    expect(pools.isolated).toContain("src/lib/pool-bundle.test.ts");
    expect(pools.isolated).toContain("src/lib/reasoning/argument.test.ts");
    expect(pools.isolated).toContain("scripts/fetch-fda.test.ts");
  });

  it("detects every isolation hazard class", () => {
    expect(isolationHazardsInSource('vi.mock("./foo")')).toContain("vi.mock");
    expect(isolationHazardsInSource("vi.spyOn(console, 'log')")).toContain("vi.spyOn");
    expect(isolationHazardsInSource("vi.useFakeTimers()")).toContain("vi.useFakeTimers");
    expect(isolationHazardsInSource("vi.stubEnv('FOO', '1')")).toContain("vi.stubEnv/Global");
    expect(isolationHazardsInSource("vi.resetModules()")).toContain("vi.resetModules");
    expect(isolationHazardsInSource("process.env.FOO = 'bar'")).toContain("process.env");
    expect(isolationHazardsInSource("process.chdir('/tmp')")).toContain("process.chdir");
    expect(isolationHazardsInSource("globalThis.fetch = fn")).toContain("globalThis");
    expect(isolationHazardsInSource("resetEditionCache()")).toContain("cache-reset");
    expect(isolationHazardsInSource("expect(graph().entities.length).toBeGreaterThan(0)")).toEqual([]);
  });

  it("partitions CI shard files and build-eval test files into an exact disjoint union of the full Vitest list", () => {
    const fullList = discoverRootVitestFiles(ROOT);
    const shardPools = classifyVitestPools(ROOT, { excludeBuildEvalTests: true });
    const buildEvalFiles = [...BUILD_EVAL_TEST_FILES].sort();

    // Local default includes every build-eval test file.
    for (const f of buildEvalFiles) {
      expect(pools.all).toContain(f);
      expect(fullList).toContain(f);
    }

    // CI shards exclude build-eval test files with zero overlap.
    const shardSet = new Set(shardPools.all);
    const overlap = buildEvalFiles.filter((f) => shardSet.has(f));
    expect(overlap).toEqual([]);
    expect(shardPools.shared.length + shardPools.isolated.length).toBe(shardPools.all.length);

    // Union of shard files + build-eval test files equals the exact full Vitest list, with no file lost.
    const union = [...new Set([...shardPools.all, ...buildEvalFiles])].sort();
    expect(union).toEqual(fullList);
    expect(shardPools.all.length + buildEvalFiles.length).toBe(fullList.length);
  });

  it("wires CI tests shards and build-eval job to the exact same partition", () => {
    const ci = readFileSync(path.join(ROOT, ".github/workflows/ci.yml"), "utf8");
    const jobsBody = ci.slice(ci.indexOf("\njobs:\n") + 7);
    const jobBlocks = new Map(
      jobsBody
        .split(/\n(?=  [a-z][\w-]*:\n)/)
        .map((block) => [/^  ([a-z][\w-]*):/.exec(block)?.[1] ?? "", block]),
    );

    const testsJob = jobBlocks.get("tests") ?? "";
    expect(testsJob).toMatch(/^\s+needs:\s*materialize\s*$/m);
    expect(testsJob).toContain('ONCO_EXCLUDE_BUILD_EVAL_TESTS: "1"');
    expect(testsJob).not.toContain("ONCO_BUILD_EVAL");
    expect(testsJob).not.toContain("reasoning-eval-");

    const buildEvalJob = jobBlocks.get("build-eval") ?? "";
    expect(buildEvalJob).toMatch(/^\s+needs:\s*materialize\s*$/m);
    const vitestLine = buildEvalJob
      .split("\n")
      .find((line) => line.includes("npx vitest run"));
    expect(vitestLine, "build-eval runs vitest").toBeDefined();
    const ciEvalFiles = vitestLine!
      .trim()
      .split(/\s+/)
      .filter((tok) => tok.endsWith(".test.ts"))
      .sort();
    expect(ciEvalFiles).toEqual([...BUILD_EVAL_TEST_FILES].sort());
  });
});
