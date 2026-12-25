import { build } from "esbuild";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * .github/workflows/deploy-convex.yml deploys the hosted Convex functions, and its job is a Vercel Deployment
 * Check: Vercel holds each Explorer production deployment until the job passes on the same commit
 * (docs/ops/DEPLOY.md). These tests keep the workflow fit for that role.
 */
const WORKFLOW = ".github/workflows/deploy-convex.yml";
// The check name registered on Vercel project onco-explorer (source git-provider, externalCheckName).
const VERCEL_CHECK_NAME = "Deploy Convex functions";
const workflow = readFileSync(WORKFLOW, "utf8");

describe("the Convex deploy workflow", () => {
  it("runs on every push to main, so every Explorer production deployment gets its check", () => {
    expect(workflow).toMatch(/\non:\n {2}push:\n {4}branches: \[main\]\n/);
    // A path filter would leave most commits without the check, and Vercel would never promote them.
    expect(workflow).not.toMatch(/^\s+paths(-ignore)?:/m);
    // A concurrency group cancels queued runs; a cancelled check strands that commit's deployment.
    expect(workflow).not.toMatch(/^\s*concurrency:/m);
  });

  it("names its job exactly as the Vercel Deployment Check expects", () => {
    expect(workflow).toContain(`\n    name: ${VERCEL_CHECK_NAME}\n`);
  });

  it("deploys only from the tip of main, so an overtaken run cannot roll the functions back", () => {
    expect(workflow).toMatch(/git ls-remote origin refs\/heads\/main/);
    expect(workflow).toMatch(/"\$tip" != "\$GITHUB_SHA"/);
  });

  it("installs every root package the Convex bundle resolves", async () => {
    const dir = "packages/convex-mirror/convex";
    const entryPoints = readdirSync(dir).filter((f) => /\.(js|ts)$/.test(f)).map((f) => `${dir}/${f}`);
    // The workflow installs the Convex package's own dependencies with npm ci; the CI test shards do not have them.
    const own = Object.keys(JSON.parse(readFileSync("packages/convex-mirror/package.json", "utf8")).dependencies);
    expect(own).toContain("convex");
    const result = await build({
      entryPoints, bundle: true, write: false, platform: "node", format: "esm", metafile: true,
      outdir: "unused", logLevel: "silent", external: own.flatMap((name) => [name, `${name}/*`]),
    });
    const rootPackages = new Set<string>();
    for (const input of Object.keys(result.metafile.inputs)) {
      const m = /^node_modules\/((?:@[^/]+\/)?[^/]+)\//.exec(input);
      if (m) rootPackages.add(m[1]);
    }
    expect(Object.keys(result.metafile.inputs).some((f) => f.startsWith("src/lib/"))).toBe(true);
    const installed = /ROOT_PACKAGES: (.+)\n/.exec(workflow)?.[1].trim().split(/\s+/) ?? [];
    expect([...rootPackages].sort(), `set ROOT_PACKAGES in ${WORKFLOW}`).toEqual(installed.sort());
  }, 60_000);
});
