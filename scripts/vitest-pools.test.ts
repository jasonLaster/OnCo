import path from "node:path";
import { describe, expect, it } from "vitest";
import { classifyVitestPools, discoverRootVitestFiles, isolationHazardsInSource } from "./vitest-pools";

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
    expect(pools.all.length).toBeGreaterThanOrEqual(500);
    expect(pools.shared.length).toBeGreaterThanOrEqual(450);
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
});
