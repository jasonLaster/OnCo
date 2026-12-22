/**
 * What the last Explorer sync from this machine left on the deployment, so the next one does not read it back.
 *
 * The hash queries read whole documents to return a key and a hash: about 350 MB for entities alone, on every
 * sync. The manifest is trusted only while the deployment's `syncedAt` is the one that sync wrote (nobody else
 * has synced since) and for a week, after which the hashes are read from the deployment again. It is removed
 * when a sync starts and written only when it finishes, so an interrupted sync is followed by a full read.
 *
 *   ONCO_SYNC_FULL_HASHES=1   read the hashes from the deployment.
 */
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { sha256Hex } from "./client";

export const MAX_AGE_MS = 7 * 86_400_000;
type Tables = Record<string, unknown[]>;
type Saved = { syncedAt: string; fullAt: string; tables: Tables };

export const manifestDir = (env = process.env) => env.ONCO_SYNC_MANIFEST_DIR ?? join(homedir(), ".cache", "onco", "explorer-sync");

/** For a writer that changes Explorer tables without stamping `syncedAt`. */
export const forgetSyncManifests = (dir = manifestDir()) => rmSync(dir, { recursive: true, force: true });

export function openSyncManifest(site: string, liveSyncedAt: string | null, dir = manifestDir(), now = Date.now(), env = process.env) {
  const file = join(dir, sha256Hex(site).slice(0, 16) + ".json");
  let saved: Saved | undefined;
  try {
    const value = JSON.parse(readFileSync(file, "utf8")) as Saved;
    if (!env.ONCO_SYNC_FULL_HASHES && liveSyncedAt && value.syncedAt === liveSyncedAt && now - Date.parse(value.fullAt) < MAX_AGE_MS) saved = value;
  } catch {
    // No manifest yet, or an unreadable one: read from the deployment.
  }
  rmSync(file, { force: true });
  return {
    trusted: Boolean(saved),
    async rows<T>(table: string, read: () => Promise<T[]>): Promise<T[]> {
      return (saved?.tables[table] as T[] | undefined) ?? read();
    },
    save(syncedAt: string, tables: Tables) {
      mkdirSync(dir, { recursive: true });
      const tmp = file + "." + randomUUID();
      writeFileSync(tmp, JSON.stringify({ syncedAt, fullAt: saved?.fullAt ?? new Date(now).toISOString(), tables }));
      renameSync(tmp, file);
    },
  };
}
