/**
 * Emits dist/build-id.txt: the full commit SHA this Explorer build was made from, served at /build-id.txt.
 *
 * Deploy checks poll that URL to tell a new build from the old one. Until 18 December 2026 nothing in this package
 * wrote it, so a file placed by hand vanished on the next deploy and the SPA rewrite answered with index.html.
 * This is the Explorer's counterpart of scripts/write-build-id.ts, which serves the main site; the logic is copied
 * rather than imported so the package still builds on its own install.
 *
 * The commit is taken, in order, from:
 *   1. VERCEL_GIT_COMMIT_SHA, which Vercel sets for the commit it is building;
 *   2. `git rev-parse HEAD`, for a local build;
 *   3. public/build-id.txt, which a CLI deploy can write before uploading (an upload may carry no .git).
 * With none of them no file is emitted: a missing id reads as "unknown", a guessed one as a build that is not live.
 * The build itself never fails on this.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";

export const BUILD_ID_FILE = "build-id.txt";
const FULL_SHA = /^[0-9a-f]{40}$/;

export type BuildIdSource = "vercel" | "git" | "existing";

/** The commit to serve and where it came from, or undefined when no source names a full commit SHA. */
export function resolveBuildId(inputs: {
  vercelSha?: string;
  gitHead?: string;
  existing?: string;
}): { sha: string; source: BuildIdSource } | undefined {
  const candidates: Array<[string | undefined, BuildIdSource]> = [
    [inputs.vercelSha, "vercel"],
    [inputs.gitHead, "git"],
    [inputs.existing, "existing"],
  ];
  for (const [raw, source] of candidates) {
    const sha = raw?.trim().toLowerCase();
    if (sha && FULL_SHA.test(sha)) return { sha, source };
  }
  return undefined;
}

function gitHead(cwd: string): string | undefined {
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return undefined;
  }
}

export function buildIdPlugin(
  options: {
    root?: string;
    env?: Record<string, string | undefined>;
    head?: (cwd: string) => string | undefined;
  } = {},
): Plugin {
  const root = options.root ?? import.meta.dirname;
  const env = options.env ?? process.env;
  const head = options.head ?? gitHead;
  return {
    name: "onco-build-id",
    apply: "build",
    generateBundle() {
      const existingPath = join(root, "public", BUILD_ID_FILE);
      const resolved = resolveBuildId({
        vercelSha: env.VERCEL_GIT_COMMIT_SHA,
        gitHead: head(root),
        existing: existsSync(existingPath) ? readFileSync(existingPath, "utf8") : undefined,
      });
      if (!resolved) {
        this.warn("no commit SHA from Vercel, git or public/build-id.txt; /build-id.txt will not be served");
        return;
      }
      this.emitFile({ type: "asset", fileName: BUILD_ID_FILE, source: `${resolved.sha}\n` });
      this.info(`build-id: ${resolved.sha} (from ${resolved.source})`);
    },
  };
}
