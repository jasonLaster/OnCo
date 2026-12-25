import { mkdtempSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "vite";
import { afterAll, describe, expect, it } from "vitest";
import { buildIdPlugin, resolveBuildId } from "./build-id";

const root = import.meta.dirname;
const SHA = "16988d7e1904a783ffdb046af9a32706c02279a2";
const OTHER = "4265ddc0d0000000000000000000000000000000";
const outDirs: string[] = [];
afterAll(() => outDirs.forEach(d => rmSync(d, { recursive: true, force: true })));

/** Builds with the package's own, unmodified vite config into a temporary directory. */
async function buildPackage() {
  const outDir = mkdtempSync(join(tmpdir(), "explorer-build-id-"));
  outDirs.push(outDir);
  await build({ root, configFile: join(root, "vite.config.ts"), logLevel: "silent", build: { outDir, emptyOutDir: true } });
  return outDir;
}

/** Runs the plugin's bundle hook against a recording context. */
function runHook(plugin: ReturnType<typeof buildIdPlugin>) {
  const emitted: { fileName?: string; source?: unknown }[] = [];
  const warnings: string[] = [];
  const ctx = {
    emitFile: (f: { fileName?: string; source?: unknown }) => (emitted.push(f), "ref"),
    warn: (m: string) => warnings.push(m),
    info: () => {},
  };
  (plugin.generateBundle as unknown as (this: typeof ctx) => void).call(ctx);
  return { emitted, warnings };
}

describe("Explorer build id", () => {
  it("prefers Vercel's commit, then git, then a file a CLI deploy wrote, and accepts only a full SHA", () => {
    expect(resolveBuildId({ vercelSha: SHA, gitHead: OTHER })).toEqual({ sha: SHA, source: "vercel" });
    expect(resolveBuildId({ vercelSha: "", gitHead: `${SHA}\n` })).toEqual({ sha: SHA, source: "git" });
    expect(resolveBuildId({ gitHead: "abc1234", existing: SHA.toUpperCase() })).toEqual({ sha: SHA, source: "existing" });
    expect(resolveBuildId({ vercelSha: "main", gitHead: undefined, existing: "" })).toBeUndefined();
  });

  it("is part of the package's vite config, so every build writes dist/build-id.txt", async () => {
    const config = readFileSync(join(root, "vite.config.ts"), "utf8");
    expect(config).toMatch(/buildIdPlugin\(\)/);
    const prev = process.env.VERCEL_GIT_COMMIT_SHA;
    process.env.VERCEL_GIT_COMMIT_SHA = SHA;
    try {
      const outDir = await buildPackage();
      expect(readFileSync(join(outDir, "build-id.txt"), "utf8")).toBe(`${SHA}\n`);
      expect(existsSync(join(outDir, "app.html"))).toBe(true);
      expect(existsSync(join(outDir, "evals.html"))).toBe(true);
      expect(existsSync(join(outDir, "ops.html"))).toBe(true);
      expect(existsSync(join(outDir, "legacy.html"))).toBe(false);
      expect(existsSync(join(outDir, "index.html"))).toBe(false);
      const report = "reports/targets.html";
      expect(readFileSync(join(outDir, report), "utf8")).toBe(readFileSync(join(root, "public", report), "utf8"));
    } finally {
      if (prev === undefined) delete process.env.VERCEL_GIT_COMMIT_SHA;
      else process.env.VERCEL_GIT_COMMIT_SHA = prev;
    }
  }, 60_000);

  it("emits git's commit for a local build, and nothing rather than a guess when no source names one", () => {
    const local = runHook(buildIdPlugin({ root: join(root, "missing"), env: {}, head: () => `${OTHER}\n` }));
    expect(local.emitted).toEqual([{ type: "asset", fileName: "build-id.txt", source: `${OTHER}\n` }]);
    const none = runHook(buildIdPlugin({ root: join(root, "missing"), env: { VERCEL_GIT_COMMIT_SHA: "" }, head: () => undefined }));
    expect(none.emitted).toEqual([]);
    expect(none.warnings[0]).toMatch(/will not be served/);
  });

  it("keeps /build-id.txt out of the SPA rewrite and serves it as uncached plain text", () => {
    const vercel = JSON.parse(readFileSync(join(root, "vercel.json"), "utf8")) as {
      redirects: { source: string; destination: string; permanent?: boolean }[];
      rewrites: { source: string; destination: string }[];
      headers: { source: string; headers: { key: string; value: string }[] }[];
    };
    const spa = vercel.rewrites.find(r => r.destination === "/app.html")!;
    const matches = (path: string) => new RegExp(`^${spa.source}$`).test(path);
    expect(matches("/build-id.txt")).toBe(false);
    expect(matches("/unknown-route")).toBe(true);
    expect(vercel.rewrites.find(r => r.source === "/")?.destination).toBe("/api/ssr?__ssr_path=/");
    expect(vercel.rewrites.find(r => r.source === "/claims")?.destination).toBe("/api/ssr?__ssr_path=/claims");
    expect(vercel.rewrites.find(r => r.source === "/decisions")?.destination).toBe("/api/ssr?__ssr_path=/decisions");
    expect(vercel.rewrites.find(r => r.source === "/graph")?.destination).toBe("/api/ssr?__ssr_path=/graph");
    expect(vercel.rewrites.find(r => r.source === "/entities")?.destination).toBe("/api/ssr?__ssr_path=/entities");
    expect(vercel.rewrites.find(r => r.source === "/evals" && r.destination === "/evals.html")).toBeTruthy();
    expect(vercel.redirects.find(r => r.source === "/review")?.destination).toBe("/evals");
    expect(vercel.redirects.find(r => r.source === "/evals/reports")).toBeUndefined();
    expect(vercel.redirects.find(r => r.source === "/evals/reports/:path*")).toBeUndefined();
    expect(vercel.redirects.find(r => r.source === "/evidence")?.destination).toBe("/claims");
    expect(vercel.redirects.find(r => r.source === "/catalog")?.destination).toBe("/entities");
    expect(vercel.redirects.find(r => r.source === "/ask")?.destination).toBe("/#getting-started");
    expect(vercel.redirects.find(r => r.source === "/ask/:path*")?.destination).toBe("/#getting-started");
    expect(vercel.redirects.find(r => r.source === "/research")?.destination).toBe("/claims");
    expect(vercel.redirects.find(r => r.source === "/research/:path*")?.destination).toBe("/claims");
    expect(vercel.redirects.find(r => r.source === "/editions")?.destination).toBe("/ops/schema");
    expect(vercel.redirects.find(r => r.source === "/design")?.destination).toBe("/");
    const headers = vercel.headers.find(h => h.source === "/build-id.txt")!.headers;
    expect(headers).toContainEqual({ key: "Cache-Control", value: "no-store" });
    expect(headers.find(h => h.key === "Content-Type")?.value).toMatch(/^text\/plain/);
  });
});

describe("Explorer public reports", () => {
  it("serves the ADC review at its permanent address and routes legacy tools separately from unified SSR routes", () => {
    const { rewrites } = JSON.parse(readFileSync(join(root, "vercel.json"), "utf8")) as {
      rewrites: { source: string; destination: string; has?: unknown[] }[];
    };
    const pathOnly = rewrites.filter(r => !r.has);
    const matches = (path: string) =>
      pathOnly.filter(r => {
        const rx = r.source.replace(/:[a-zA-Z0-9_]+\*/g, ".*").replace(/:[a-zA-Z0-9_]+/g, "[^/]+");
        return new RegExp("^" + rx + "$").test(path);
      });
    for (const path of ["/reports/targets", "/reports/targets/"]) {
      expect(matches(path).map(r => r.destination)).toEqual(["/reports/targets.html"]);
    }
    expect(matches("/reports/targets.html")).toEqual([]);
    expect(matches("/")[0]?.destination).toBe("/api/ssr?__ssr_path=/");
    expect(matches("/claims")[0]?.destination).toBe("/api/ssr?__ssr_path=/claims");
    expect(matches("/blog")[0]?.destination).toBe("/api/ssr?__ssr_path=/blog");
    expect(matches("/evals")[0]?.destination).toBe("/evals.html");
    expect(matches("/evals/reports")[0]?.destination).toBe("/evals.html");
    expect(matches("/evals/reports/complex-charts-graph-skill")[0]?.destination).toBe("/evals.html");
    expect(matches("/evals/runs")[0]?.destination).toBe("/evals.html");
    expect(matches("/ops")[0]?.destination).toBe("/ops.html");
    expect(matches("/ops/compute")[0]?.destination).toBe("/ops.html");
    expect(matches("/ops/feedback")[0]?.destination).toBe("/ops.html");
    expect(matches("/admin")[0]?.destination).toBe("/ops.html");
    expect(matches("/admin/quality")[0]?.destination).toBe("/ops.html");
    expect(matches("/ingest")[0]?.destination).toBe("/ops.html");
    expect(matches("/reports/targets-other").map(r => r.destination)).toEqual(["/app.html"]);
  });
});
