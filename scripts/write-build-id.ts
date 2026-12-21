/**
 * Writes public/build-id.txt: the commit this build was made from, served at https://onco.cc/build-id.txt.
 *
 * Deploy checks poll that URL to tell a new build from the old one, and scripts/search-health.ts
 * reads it to count how far the live site lags main. Until 18 December 2026 only the release script (scripts/ship.sh, retired 21 December) wrote the file,
 * just before its CLI deploy. Production is also built by Vercel's Git integration on every push to main, from a
 * fresh clone in which the git-ignored file does not exist, so the live site answered 404 and both checks were
 * blind. Running here, inside `npm run build`, puts the file in every build whatever started it.
 *
 * The commit is taken, in order, from:
 *   1. VERCEL_GIT_COMMIT_SHA, which Vercel sets for the commit it is building;
 *   2. `git rev-parse HEAD`, for a local build;
 *   3. the file already in public/, which a CLI upload can write beforehand (.vercelignore leaves out
 *      .git, so a CLI build may have neither of the first two).
 * With none of them, the file is removed rather than left stale or filled with a guess: a missing id reads as
 * "unknown", a wrong one as a build that is not live. The build itself never fails on this.
 *
 *   npx tsx scripts/write-build-id.ts
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export const BUILD_ID_PATH = join(__dirname, "..", "public", "build-id.txt");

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

function gitHead(): string | undefined {
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return undefined;
  }
}

export function writeBuildId(
  path = BUILD_ID_PATH,
  env: Record<string, string | undefined> = process.env,
  head: () => string | undefined = gitHead,
): string | undefined {
  const existing = existsSync(path) ? readFileSync(path, "utf8") : undefined;
  const resolved = resolveBuildId({ vercelSha: env.VERCEL_GIT_COMMIT_SHA, gitHead: head(), existing });
  if (!resolved) {
    rmSync(path, { force: true });
    console.warn("build-id: no commit SHA from Vercel, git or an existing file; /build-id.txt will not be served");
    return undefined;
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${resolved.sha}\n`);
  console.log(`build-id: ${resolved.sha} (from ${resolved.source})`);
  return resolved.sha;
}

if (require.main === module) writeBuildId();
