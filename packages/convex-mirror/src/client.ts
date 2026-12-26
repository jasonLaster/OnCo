/**
 * Shared Convex HTTP RPC client, hashing, byte-bounded batching, and bounded concurrency helpers
 * for Bun/TypeScript sync & verification CLIs in `packages/convex-mirror/`.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
export const MIRROR_DIR = resolve(HERE, "..");
export const REPO_ROOT = resolve(MIRROR_DIR, "..", "..");
export const DEFAULT_LOCAL_CONFIG = resolve(MIRROR_DIR, ".convex", "onco-local.json");
export const DEFAULT_PUBLIC_CONVEX_URL = "https://expert-gazelle-103.convex.cloud";

export type ConvexConfig = {
  site: string;
  token: string;
  convexUrl: string;
  local: boolean;
};

export function isLoopbackUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.hostname === "127.0.0.1" || u.hostname === "localhost" || u.hostname === "::1";
  } catch {
    return false;
  }
}

export function deriveConvexUrl(site: string, explicit?: string): string {
  if (explicit) return explicit.replace(/\/+$/, "");
  const clean = site.replace(/\/+$/, "");
  if (clean.includes(":3211")) return clean.replace(":3211", ":3210");
  if (clean.endsWith(".convex.site")) return clean.replace(/\.convex\.site$/, ".convex.cloud");
  return clean;
}

export function loadConfig(configPath?: string, explicitConvexUrl?: string): ConvexConfig {
  const envSite = process.env.ONCO_MIRROR_SITE;
  const envToken = process.env.ONCO_MIRROR_TOKEN;
  if (envSite && envToken && !configPath) {
    const site = envSite.replace(/\/+$/, "");
    return {
      site,
      token: envToken,
      convexUrl: deriveConvexUrl(site, explicitConvexUrl ?? process.env.VITE_CONVEX_URL ?? process.env.CONVEX_URL),
      local: isLoopbackUrl(site),
    };
  }
  const path = configPath ? resolve(configPath) : DEFAULT_LOCAL_CONFIG;
  if (!existsSync(path)) {
    throw new Error(
      `Missing Convex config at ${path}; pass --config FILE or set ONCO_MIRROR_SITE and ONCO_MIRROR_TOKEN`,
    );
  }
  const parsed = JSON.parse(readFileSync(path, "utf8")) as { site?: string; token?: string; convexUrl?: string };
  if (!parsed.site || !parsed.token) {
    throw new Error(`Invalid Convex config at ${path}: expected { site, token }`);
  }
  const site = parsed.site.replace(/\/+$/, "");
  return {
    site,
    token: parsed.token,
    convexUrl: deriveConvexUrl(site, explicitConvexUrl ?? parsed.convexUrl),
    local: isLoopbackUrl(site),
  };
}

export function sha256Hex(text: string | Uint8Array): string {
  // Read Bun off globalThis so the file typechecks without the Bun type package; Node falls through.
  const bun = (globalThis as {
    Bun?: { CryptoHasher?: new (algorithm: string) => { update(data: string | Uint8Array): void; digest(encoding: "hex"): string } };
  }).Bun;
  if (bun && typeof bun.CryptoHasher === "function") {
    const hasher = new bun.CryptoHasher("sha256");
    hasher.update(text);
    return hasher.digest("hex");
  }
  return createHash("sha256").update(text).digest("hex");
}

export type RpcClient = {
  <T = unknown>(op: string, args?: Record<string, unknown>, timeoutMs?: number): Promise<T>;
  endpoint: string;
  site: string;
};

export function createRpcClient(
  site: string,
  token: string,
  endpoint: "/mirror" | "/evidence",
  opts: { allowRemote?: boolean } = {},
): RpcClient {
  if (!opts.allowRemote && !isLoopbackUrl(site)) {
    throw new Error(`Refusing to write to non-loopback deployment ${site} without --allow-remote`);
  }
  const url = site.replace(/\/+$/, "") + endpoint;

  const call = (async <T = unknown>(
    op: string,
    args: Record<string, unknown> = {},
    timeoutMs = 120_000,
  ): Promise<T> => {
    const body = JSON.stringify({ op, args });
    let lastError: unknown;
    for (let attempt = 0; attempt < 5; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            "User-Agent": "OnCo-Internal-Check/1.0 (convex-mirror-client)",
          },
          body,
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (res.ok) {
          const text = await res.text();
          return (text ? JSON.parse(text) : null) as T;
        }
        const detail = (await res.text()).slice(0, 320);
        if ([429, 500, 502, 503, 504].includes(res.status) && attempt < 4) {
          await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
          lastError = new Error(`HTTP ${res.status} on ${endpoint}:${op}: ${detail}`);
          continue;
        }
        throw new Error(`HTTP ${res.status} on ${endpoint}:${op}: ${detail}`);
      } catch (err) {
        clearTimeout(timer);
        if (attempt < 4 && !(err instanceof Error && /^HTTP 4(?!29)/.test(err.message))) {
          await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
          lastError = err;
          continue;
        }
        throw err;
      }
    }
    throw lastError;
  }) as RpcClient;

  call.endpoint = endpoint;
  call.site = site;
  return call;
}

export function createPublicQueryClient(
  convexUrl: string,
  modulePrefix = "publicExport",
): RpcClient {
  const base = convexUrl.replace(/\/+$/, "");
  const url = base + "/api/query";

  const call = (async <T = unknown>(
    op: string,
    args: Record<string, unknown> = {},
    timeoutMs = 120_000,
  ): Promise<T> => {
    const path = `${modulePrefix}:${op}`;
    const body = JSON.stringify({ path, args, format: "json" });
    let lastError: unknown;
    for (let attempt = 0; attempt < 5; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "User-Agent": "OnCo-Internal-Check/1.0 (convex-mirror-client)",
          },
          body,
          signal: controller.signal,
        });
        clearTimeout(timer);
        const text = await res.text();
        if (res.ok) {
          const parsed = JSON.parse(text) as { status: string; value?: T; errorMessage?: string };
          if (parsed.status === "success") {
            return parsed.value as T;
          }
          throw new Error(`Convex query ${path} failed: ${parsed.errorMessage ?? text.slice(0, 320)}`);
        }
        const detail = text.slice(0, 320);
        if ([429, 500, 502, 503, 504].includes(res.status) && attempt < 4) {
          await new Promise(r => setTimeout(r, 500 * (attempt + 1)));
          lastError = new Error(`HTTP ${res.status} on ${path}: ${detail}`);
          continue;
        }
        throw new Error(`HTTP ${res.status} on ${path}: ${detail}`);
      } catch (err) {
        clearTimeout(timer);
        const isClientError =
          err instanceof Error &&
          (/^HTTP 4(?!29)/.test(err.message) || err.message.startsWith(`Convex query ${path} failed:`));
        if (attempt < 4 && !isClientError) {
          await new Promise(r => setTimeout(r, 500 * (attempt + 1)));
          lastError = err;
          continue;
        }
        throw err;
      }
    }
    throw lastError;
  }) as RpcClient;

  call.endpoint = "/api/query";
  call.site = base;
  return call;
}

export async function queryPublic<T = unknown>(
  convexUrl: string,
  path: string,
  args: Record<string, unknown> = {},
  timeoutMs = 20_000,
): Promise<{ value: T; ms: number }> {
  const t0 = performance.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(convexUrl.replace(/\/+$/, "") + "/api/query", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "OnCo-Internal-Check/1.0 (convex-mirror-client)",
      },
      body: JSON.stringify({ path, args }),
      signal: controller.signal,
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`HTTP ${res.status} on ${path}: ${text.slice(0, 300)}`);
    const parsed = JSON.parse(text) as { status: string; value?: T; errorMessage?: string };
    if (parsed.status !== "success") {
      throw new Error(`Convex query ${path} failed: ${parsed.errorMessage ?? text.slice(0, 300)}`);
    }
    return { value: parsed.value as T, ms: performance.now() - t0 };
  } finally {
    clearTimeout(timer);
  }
}

export function byteBatches<T>(items: readonly T[], maxItems: number, maxBytes: number): T[][] {
  const out: T[][] = [];
  let chunk: T[] = [];
  let bytes = 0;
  for (const item of items) {
    const size = Buffer.byteLength(JSON.stringify(item), "utf8");
    if (chunk.length > 0 && (chunk.length >= maxItems || bytes + size > maxBytes)) {
      out.push(chunk);
      chunk = [];
      bytes = 0;
    }
    chunk.push(item);
    bytes += size;
  }
  if (chunk.length > 0) out.push(chunk);
  return out;
}

export async function mapPool<T, R>(
  items: readonly T[],
  concurrency: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const limit = Math.max(1, Math.min(concurrency, items.length || 1));
  const results = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (true) {
      const idx = next++;
      if (idx >= items.length) return;
      results[idx] = await fn(items[idx], idx);
    }
  };
  await Promise.all(Array.from({ length: limit }, () => worker()));
  return results;
}
