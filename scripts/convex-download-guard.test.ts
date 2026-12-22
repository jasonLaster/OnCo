import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * One materialization is about 450 MB of hosted Convex reads and egress. On 22 December 2026 CI had run it
 * about 1,500 times in three days, one download per job, and the deployment hit its spending limit.
 */
describe("workflows restore the Convex cache before materializing", () => {
  const dir = ".github/workflows";
  const workflows = readdirSync(dir).map((f) => [f, readFileSync(`${dir}/${f}`, "utf8")] as const);
  const action = readFileSync(".github/actions/materialize/action.yml", "utf8");

  it("no workflow downloads without the cache", () => {
    const direct = workflows
      .filter(([, body]) => /convex:materialize|(?:edition-cutover|site-materialize)\.ts materialize/.test(body))
      .map(([f]) => f);
    expect(direct).toEqual([]);
  });

  it("the shared action keys each dataset on its own lock hash", () => {
    expect(action).toContain("key: convex-edition-v1-${{ steps.pins.outputs.edition }}");
    expect(action).toContain("key: convex-site-v2-${{ steps.pins.outputs.site }}");
    // Verification stays: a restored cache is checked against the lock like a download.
    expect(action).toContain("npm run convex:materialize || status=$?");
  });

  it("every CI job that loads the corpus waits for the one that fills the cache", () => {
    const ci = readFileSync(`${dir}/ci.yml`, "utf8");
    const jobs = ci.slice(ci.indexOf("\njobs:\n") + 7).split(/\n(?=  [a-z][\w-]*:\n)/);
    const loading = jobs.filter((j) => j.includes("uses: ./.github/actions/materialize") && !/^\s*materialize:/.test(j));
    expect(loading.length).toBeGreaterThan(0);
    for (const job of loading) expect(job, job.split("\n")[0]).toMatch(/needs: (?:materialize\b|\[[^\]]*\bmaterialize\b|build-eval\b)/);
  });
});
