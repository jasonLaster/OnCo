import { build } from "esbuild";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * .github/workflows/deploy-convex.yml deploys the hosted Convex functions only when a file they bundle changes.
 * The bundle reaches outside packages/convex-mirror into src/lib (paper-result, schema, reasoning schemas), and
 * a schema-only change there once left prod rejecting a sync ("groups.0: Unrecognized key"). So bundle the
 * functions the way `convex deploy` does and require every input to sit under one of the workflow's paths.
 */
const WORKFLOW = ".github/workflows/deploy-convex.yml";

function workflowPaths(): string[] {
  const text = readFileSync(WORKFLOW, "utf8");
  const block = /\n {4}paths:\n((?: {6}- .+\n)+)/.exec(text)?.[1] ?? "";
  return block.split("\n").map((l) => l.replace(/^\s*- /, "").trim()).filter(Boolean);
}

function globToRegExp(glob: string): RegExp {
  const body = glob
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*\*/g, "\u0000")
    .replace(/\*/g, "[^/]*")
    .replace(/\u0000/g, ".*");
  return new RegExp(`^${body}$`);
}

describe("the Convex deploy workflow", () => {
  it("triggers on every repository file the Convex functions bundle", async () => {
    const dir = "packages/convex-mirror/convex";
    const entryPoints = readdirSync(dir).filter((f) => /\.(js|ts)$/.test(f)).map((f) => `${dir}/${f}`);
    const result = await build({
      entryPoints, bundle: true, write: false, platform: "node", format: "esm", metafile: true,
      outdir: "unused", logLevel: "silent", external: ["convex", "convex/*"],
    });
    const inputs = Object.keys(result.metafile.inputs).filter((f) => !f.includes("node_modules/"));
    const patterns = workflowPaths().map(globToRegExp);
    expect(patterns.length).toBeGreaterThan(0);
    expect(inputs.some((f) => f.startsWith("src/lib/"))).toBe(true);
    const uncovered = inputs.filter((f) => !patterns.some((p) => p.test(f)));
    expect(uncovered, `add these to ${WORKFLOW} paths`).toEqual([]);
  }, 60_000);

  it("deploys the root lockfile's dependencies, since the bundle resolves zod from the root install", () => {
    expect(workflowPaths()).toContain("package-lock.json");
  });
});
