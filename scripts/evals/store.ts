import type { FileCheck } from "./checks";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { type BlobData, type Bundle, type CatalogEntry, unpack } from "./model";

export type Connection = { site: string; token: string };
export const home = process.env.ONCO_EVAL_HOME || join(homedir(), ".onco-convex");
export const queue = join(home, "eval-queue");
export function connection(): Connection | undefined {
  const path = process.env.ONCO_EVAL_CONFIG || join(home, "product-evals.json");
  const { ONCO_EVAL_SITE: site, ONCO_EVAL_TOKEN: token } = process.env;
  if (!site && !token && !existsSync(path)) return;
  const config: Connection = site || token ? { site: site || "", token: token || "" } : JSON.parse(readFileSync(path, "utf8"));
  if (!/^(?:https:\/\/[a-z0-9-]+\.convex\.site|http:\/\/(?:127\.0\.0\.1|localhost):\d+)$/.test(config.site) ||
    typeof config.token !== "string" || config.token.length < 32) throw Error("Invalid eval writer configuration");
  return config;
}

export type Send = <T>(op: string, args: Record<string, unknown>) => Promise<T>;
// A deep check makes hundreds of read requests. Retry transient gateway failures
// without changing the delivery or acknowledgement semantics of mutations.
export async function readRequest(url: string, options: RequestInit, timeout = 30000) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { ...options, signal: AbortSignal.timeout(timeout) });
    if (attempt >= 2 || ![502, 503, 504].includes(res.status)) return res;
    await res.body?.cancel();
    await new Promise(resolve => setTimeout(resolve, 300 * 2 ** attempt));
  }
}
export function rpc(config: Connection, timeout = 30000): Send {
  return async <T>(op: string, args: Record<string, unknown>) => {
    const url = config.site + "/evals";
    const options: RequestInit = {
      method: "POST", redirect: "error",
      headers: {
        "content-type": "application/json",
        authorization: "Bearer " + config.token,
        "user-agent": "OnCo-Internal-Check/1.0 (evals-store)",
      },
      body: JSON.stringify({ op, args }),
    };
    const res = ["read", "fingerprints", "verifyBlobs"].includes(op)
      ? await readRequest(url, options, timeout)
      : await fetch(url, { ...options, signal: AbortSignal.timeout(timeout) });
    // Never relay an untrusted server response, command text or credentials to the logs.
    if (!res.ok) throw Error("Eval " + op + " failed (HTTP " + res.status + ")");
    return await res.json() as T;
  };
}

function* batches<T>(items: T[], maxItems: number, maxBytes: number) {
  let page: T[] = [], bytes = 0;
  for (const item of items) {
    const size = Buffer.byteLength(JSON.stringify(item)) + 1;
    if (page.length && (page.length === maxItems || bytes + size > maxBytes)) {
      yield page;
      page = [];
      bytes = 0;
    }
    page.push(item);
    bytes += size;
  }
  if (page.length) yield page;
}

export async function upload(send: Send, blobs: BlobData[]) {
  let added = 0;
  const unique = [...new Map(blobs.map(b => [b.hash, b])).values()];
  for (const page of batches(unique, 64, 1800000)) added += await send<number>("put", { blobs: page });
  return added;
}
export async function register(send: Send, definitions: { item: CatalogEntry; blob: BlobData }[]) {
  await upload(send, definitions.map(d => d.blob));
  return send<number>("register", { items: definitions.map(d => d.item) });
}
export async function save(send: Send, bundles: Bundle[]) {
  const result = { inserted: 0, finished: 0, unchanged: 0 };
  for (const page of batches(bundles, 64, 1600000)) {
    const blobs = page.flatMap(b => b.blobs);
    await upload(send, blobs);
    const counts = await send<typeof result>("record", { entries: page.map(({ run, rows }) => ({ run, rows })) });
    for (const k of ["inserted", "finished", "unchanged"] as const) result[k] += counts[k];
  }
  return result;
}
export async function restore(send: Send, hash: string) {
  let body = "";
  for (let page = 0; ; page++) {
    const part = await send<{ body: string; pages: number } | null>("read", { hash, page });
    if (!part) throw Error("Missing eval artifact page");
    body += part.body;
    if (page + 1 === part.pages) return unpack({ hash, body });
  }
}


export async function saveChecks(send: Send, checks: FileCheck[]) {
  let inserted = 0;
  for (const page of batches(checks, 120, 300000)) inserted += await send<number>("testRuns", { checks: page });
  return { inserted, unchanged: checks.length - inserted };
}
