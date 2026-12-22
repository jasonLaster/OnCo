/**
 * The revision bodies of the last edition this machine exported, so the next export fetches only new ones.
 *
 * Bodies are content-addressed (rev = SHA-256 of the JSON) and most of an edition's ~330 MB does not change
 * from one edition to the next, yet every materialize, publish readback and CI run used to fetch all of it.
 * A stored body is used only when it hashes to its rev, the same check a fetched one gets.
 *
 *   ONCO_BODY_STORE   the store file; "off" fetches every body (a full readback from the server).
 */
import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, openSync, writeSync, closeSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";

type Env = Record<string, string | undefined>;

export function bodyStorePath(repoRoot: string, env: Env = process.env): string | undefined {
  if (env.ONCO_BODY_STORE === "off") return;
  if (env.ONCO_BODY_STORE) return env.ONCO_BODY_STORE;
  if (env.VITEST || env.NODE_ENV === "test") return;
  // CI caches this folder between runs; elsewhere every checkout on the machine shares one file.
  if (env.CI) return join(repoRoot, ".convex-edition", "bodies", "store.ndjson.gz");
  const shared = env.ONCO_EDITION_CACHE && env.ONCO_EDITION_CACHE !== "off" ? env.ONCO_EDITION_CACHE : join(homedir(), ".cache", "onco", "convex-edition");
  return join(shared, "bodies", "store.ndjson.gz");
}

/** rev -> JSON. An unreadable store is an empty one. */
export function loadBodies(file: string | undefined): Map<string, string> {
  const bodies = new Map<string, string>();
  if (!file || !existsSync(file)) return bodies;
  try {
    // Split the bytes, not one string: the edition is close to the longest string Node can hold.
    const data = gunzipSync(readFileSync(file));
    for (let at = 0; at < data.length;) {
      const end = data.indexOf(10, at);
      if (end < 0) break;
      bodies.set(data.toString("utf8", at, at + 64), data.toString("utf8", at + 65, end));
      at = end + 1;
    }
  } catch {
    bodies.clear();
  }
  return bodies;
}

/** Replace the store with these bodies. Gzip members concatenate, so it is written in chunks. Never fails the caller. */
export function saveBodies(file: string | undefined, bodies: Iterable<[string, string]>): void {
  if (!file) return;
  const tmp = file + "." + randomUUID();
  try {
    mkdirSync(dirname(file), { recursive: true });
    const fd = openSync(tmp, "w");
    try {
      let chunk: string[] = [], size = 0;
      const flush = () => {
        if (chunk.length) writeSync(fd, gzipSync(chunk.join(""), { level: 1 }));
        chunk = []; size = 0;
      };
      for (const [rev, json] of bodies) {
        chunk.push(rev + "\t" + json + "\n");
        size += json.length;
        if (size > 8 * 1024 * 1024) flush();
      }
      flush();
    } finally {
      closeSync(fd);
    }
    renameSync(tmp, file);
  } catch {
    rmSync(tmp, { force: true });
  }
}

/**
 * The store for one export or cut: `get` returns a stored body only when it hashes to its rev, and `save` keeps the
 * bodies this run used or fetched. Without a file (tests, ONCO_BODY_STORE=off) every body comes from the server.
 */
export function openBodies(file: string | undefined) {
  const known = loadBodies(file);
  const used = new Map<string, string>();
  return {
    get(rev: string): string | undefined {
      const body = used.get(rev) ?? known.get(rev);
      if (body === undefined || createHash("sha256").update(body).digest("hex") !== rev) return;
      used.set(rev, body);
      return body;
    },
    add(rev: string, body: string) {
      used.set(rev, body);
    },
    /** Bytes of list rows and bodies that came from the server, for the download record. */
    fetchedBytes: 0,
    save() {
      saveBodies(file, used);
    },
  };
}
export type BodyStore = ReturnType<typeof openBodies>;
