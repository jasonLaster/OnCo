/**
 * Spending and use limits for the live written answer. Pure: the Convex mutations hold the state and call these.
 * Money is reserved before the first model call and settled after the last, so parallel or crashed runs cannot
 * overspend the month: a run that never settles keeps its reservation.
 */
export const LIMITS = {
  /** Owner's hard cap for the calendar month (UTC). */
  monthUsd: 50,
  /** Keeps one busy day from using the whole month. */
  dayUsd: 8,
  /** Held while an answer is being written. A run stops itself before `stopUsd`, well inside this. */
  reserveUsd: 3,
  stopUsd: 2,
  visitorPerDay: 3,
  running: 3,
  /**
   * Some HTTP callers of Convex give up after five minutes, so a run ends inside that: it stops researching and writes,
   * then starts no further check, then drops whatever is still going and keeps the answer it has.
   */
  researchMs: 150_000,
  checksMs: 220_000,
  deadlineMs: 265_000,
  /** After this long a run cannot still be going. */
  staleMs: 12 * 60_000,
} as const;

export type Refusal = "off" | "month-cap" | "day-cap" | "visitor-limit" | "busy";
export type Ledger = {
  /** Settled plus still-reserved spend. */
  monthUsd: number;
  dayUsd: number;
  visitorToday: number;
  running: number;
};

export function admit(on: boolean, s: Ledger, limits: typeof LIMITS = LIMITS): Refusal | undefined {
  if (!on) return "off";
  // Written so that a missing or broken number refuses.
  if (!(s.monthUsd + limits.reserveUsd <= limits.monthUsd)) return "month-cap";
  if (!(s.dayUsd + limits.reserveUsd <= limits.dayUsd)) return "day-cap";
  if (!(s.visitorToday < limits.visitorPerDay)) return "visitor-limit";
  if (!(s.running < limits.running)) return "busy";
  return undefined;
}

export const REFUSAL_TEXT: Record<Refusal, string> = {
  off: "Written answers are switched off at the moment.",
  "month-cap": "This month's budget for written answers is used up. It starts again on the first of the month.",
  "day-cap": "Today's budget for written answers is used up. Please try again tomorrow.",
  "visitor-limit": `You have used today's ${LIMITS.visitorPerDay} written answers. Please try again tomorrow.`,
  busy: "Several answers are being written right now. Please try again in a few minutes.",
};

/** Only the exact word turns it on, so an unset or mistyped flag leaves it off. */
export const switchedOn = (flag: string | undefined) => flag === "on";

export const monthOf = (now: number) => new Date(now).toISOString().slice(0, 7);
export const dayOf = (now: number) => new Date(now).toISOString().slice(0, 10);

/** One home connection is one visitor: IPv6 hands each device many addresses in the same /64. */
export function visitorNetwork(ip: string | null | undefined): string {
  if (!ip) return "unknown";
  if (!ip.includes(":") || /^::ffff:\d+\./i.test(ip)) return ip.replace(/^::ffff:/i, "");
  const [head, tail] = ip.toLowerCase().split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const groups = tail === undefined ? left : [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
  return groups.slice(0, 4).map(g => g.replace(/^0+(?=.)/, "")).join(":") + "::/64";
}

/** A keyed hash that changes daily: it counts one visitor's answers today and cannot be turned back into an address. */
export async function visitorKey(ip: string | null | undefined, day: string, secret: string): Promise<string> {
  const bytes = (s: string) => new TextEncoder().encode(s);
  const key = await crypto.subtle.importKey("raw", bytes(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, bytes(`written-answer|${day}|${visitorNetwork(ip)}`));
  return [...new Uint8Array(mac)].slice(0, 16).map(b => b.toString(16).padStart(2, "0")).join("");
}

/** Claude Opus 5.6 through the Vercel AI Gateway, read 24 Dec 2026. US dollars per million tokens; searches each. */
export const PRICE = { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5, search: 0.01 } as const;
export type Usage = {
  input_tokens?: number | null; output_tokens?: number | null; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null;
  server_tool_use?: { web_search_requests?: number | null } | null;
};
export function costOf(u: Usage | null | undefined): number | undefined {
  if (typeof u?.input_tokens !== "number" || typeof u.output_tokens !== "number") return undefined;
  return (u.input_tokens * PRICE.input + u.output_tokens * PRICE.output + (u.cache_read_input_tokens ?? 0) * PRICE.cacheRead + (u.cache_creation_input_tokens ?? 0) * PRICE.cacheWrite) / 1e6
    + (u.server_tool_use?.web_search_requests ?? 0) * PRICE.search;
}
