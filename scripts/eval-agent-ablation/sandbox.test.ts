import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";

test("the ablation server reads the pinned edition and site from an empty sandbox", async () => {
  const cwd = process.cwd();
  const sandbox = mkdtempSync(join(tmpdir(), "onco-ablation-"));
  try {
    // The harness starts MCP here. Import after chdir so a warm corpus cannot hide a bad path.
    process.chdir(sandbox);
    const { invoke } = await import("./mcp-server");
    const { siteEnrolmentEnvelopes } = await import("../../src/lib/convex-site");
    expect(await invoke("entities", "search_entities", { query: "cancer", kind: "paper", limit: 1 }))
      .toEqual([expect.objectContaining({ kind: "paper", id: expect.any(String) })]);
    expect(siteEnrolmentEnvelopes().length).toBeGreaterThan(0);
  } finally {
    process.chdir(cwd);
    rmSync(sandbox, { recursive: true, force: true });
  }
});
