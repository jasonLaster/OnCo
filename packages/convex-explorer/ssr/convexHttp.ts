export type ConvexQueryFn = <T = unknown>(
  path: string,
  args: Record<string, unknown>,
) => Promise<T | undefined>;

function stripUndefined(args: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(args)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

const OVERVIEW_TTL_MS = 120_000;
const overviewCache = new Map<string, { value: unknown; expiresAt: number }>();
const overviewInFlight = new Map<string, Promise<unknown>>();

export function createConvexHttpQuery(
  convexUrl: string,
  timeoutMs = 2800,
): ConvexQueryFn {
  const base = convexUrl.replace(/\/+$/, "");

  const rawQuery = async <T = unknown>(
    path: string,
    args: Record<string, unknown>,
  ): Promise<T | undefined> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(`${base}/api/query`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          path,
          args: stripUndefined(args),
          format: "json",
        }),
        signal: controller.signal,
      });
      if (!res.ok) return undefined;
      const body = (await res.json()) as { status?: string; value?: T };
      if (body?.status !== "success") return undefined;
      return body.value;
    } catch {
      return undefined;
    } finally {
      clearTimeout(timer);
    }
  };

  return async <T = unknown>(
    path: string,
    args: Record<string, unknown>,
  ): Promise<T | undefined> => {
    if (path === "explorer:overview") {
      const now = Date.now();
      const cached = overviewCache.get(base);
      if (cached && cached.expiresAt > now) {
        return cached.value as T;
      }
      let inflight = overviewInFlight.get(base);
      if (!inflight) {
        inflight = rawQuery(path, args).finally(() => {
          overviewInFlight.delete(base);
        });
        overviewInFlight.set(base, inflight);
      }
      const val = await inflight;
      if (val !== undefined) {
        overviewCache.set(base, { value: val, expiresAt: Date.now() + OVERVIEW_TTL_MS });
      }
      return val as T | undefined;
    }
    return rawQuery<T>(path, args);
  };
}
