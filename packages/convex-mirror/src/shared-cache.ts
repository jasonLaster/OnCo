/**
 * One materialized copy per machine, shared by every checkout, and a record of each real download.
 *
 * A download is about 450 MB of hosted Convex reads and egress, and every fresh worktree used to make its own
 * (the deployment hit its spending limit on 22 December 2026). The pinned locks name each dataset by SHA-256,
 * so a copy made by another checkout is verified exactly like a download before it is used.
 *
 *   ONCO_EDITION_CACHE   shared cache folder (default ~/.cache/onco/convex-edition); "off" disables it.
 *   ONCO_DOWNLOAD_LOG    download record (default ~/.onco-modal/convex-downloads.jsonl).
 * The shared cache is not used under CI, which restores its own cache.
 */
import { randomUUID } from "node:crypto";
import { appendFileSync, constants, cpSync, existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

type Env = Record<string, string | undefined>;

export function sharedRoot(env: Env = process.env): string | undefined {
  if (env.ONCO_EDITION_CACHE === "off") return;
  if (env.ONCO_EDITION_CACHE) return env.ONCO_EDITION_CACHE;
  // Tests must not read or fill the machine's cache.
  if (env.CI || env.VITEST || env.NODE_ENV === "test") return;
  return join(homedir(), ".cache", "onco", "convex-edition");
}

// Copy-on-write where the filesystem has it (APFS), then an atomic rename so no reader sees half a dataset.
function copyDir(from: string, to: string) {
  const tmp = to + "." + randomUUID();
  mkdirSync(dirname(to), { recursive: true });
  try {
    cpSync(from, tmp, { recursive: true, mode: constants.COPYFILE_FICLONE });
    rmSync(to, { recursive: true, force: true });
    renameSync(tmp, to);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

/** Fill `target` from the shared copy of `name` ("<sha>" or "site/<sha>") when it verifies. */
export function restoreShared(name: string, target: string, verify: (dir: string) => unknown, env: Env = process.env): boolean {
  const root = sharedRoot(env);
  if (!root) return false;
  try {
    const from = join(root, name);
    if (!existsSync(from)) return false;
    verify(from);
    copyDir(from, target);
    return true;
  } catch {
    return false; // A damaged or unreadable shared copy falls back to a download.
  }
}

/** Offer a verified dataset to other checkouts. Never fails the caller. */
export function saveShared(name: string, dir: string, env: Env = process.env): void {
  const root = sharedRoot(env);
  if (!root) return;
  try {
    if (!existsSync(join(root, name))) copyDir(dir, join(root, name));
  } catch {
    // A full disk or a concurrent writer only costs a later download.
  }
}

export function recordDownload(entry: { dataset: "edition" | "site" | "readback" | "explorer-sync"; sha: string; bytes: number; rows: number }, env: Env = process.env): void {
  if (env.VITEST || env.NODE_ENV === "test") return;
  const file = env.ONCO_DOWNLOAD_LOG ?? join(homedir(), ".onco-modal", "convex-downloads.jsonl");
  try {
    mkdirSync(dirname(file), { recursive: true });
    appendFileSync(file, JSON.stringify({ at: new Date().toISOString(), ...entry, cwd: process.cwd(), ci: Boolean(env.CI) }) + "\n");
  } catch {
    // Bookkeeping only.
  }
}
