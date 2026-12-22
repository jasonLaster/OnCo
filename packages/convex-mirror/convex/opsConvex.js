/** Hosted Convex's own read spend, for /ops. Only daily byte counts and public function names are stored. */
import { internalMutationGeneric as mutation, queryGeneric as query } from "convex/server";
import { v } from "convex/values";
import { ptDay } from "./opsMetrics";
import { daily, snapshot, billed } from "./opsConvexFields";

export const MONTHLY_LIMIT_USD = 70;
export const USD_PER_GB = 0.32;
const STALE_MS = 3 * 3600_000;
const functionName = /^[A-Za-z0-9_/]{1,64}:[A-Za-z0-9_]{1,64}$/;
const day = /^\d{4}-\d\d-\d\d$/;
const iso = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/;
const count = n => Number.isFinite(n) && n >= 0;

export const ingest = mutation({
  args: {days: v.optional(v.array(v.object(daily))), snapshot: v.optional(v.object(snapshot)), billed: v.optional(v.object(billed))},
  handler: async (ctx, args) => {
    const rows = args.days ?? [];
    if (rows.length > 256 || rows.some(r => !day.test(r.day) || !count(r.bytes) || !count(r.downloads))) throw Error("Invalid usage");
    let changed = 0;
    for (const row of rows) {
      const prev = await ctx.db.query("opsConvexDaily").withIndex("identity", q => q.eq("day", row.day).eq("source", row.source)).unique();
      // A day's logs only grow. A lower figure comes from a machine or checkout that has seen less of it.
      if (prev && prev.bytes >= row.bytes) continue;
      if (prev) await ctx.db.replace(prev._id, row);
      else await ctx.db.insert("opsConvexDaily", row);
      changed++;
    }
    for (const [key, value] of [["snapshot", args.snapshot], ["billed", args.billed]]) {
      if (!value) continue;
      if (!iso.test(value.collectedAt)) throw Error("Invalid usage time");
      if (value.functions?.some(f => !functionName.test(f.name)) || value.insights?.some(i => !functionName.test(i.name) || !/^[A-Za-z]{1,40}$/.test(i.kind))) {
        throw Error("Invalid function name");
      }
      if (value.functions?.length > 16 || value.insights?.length > 32) throw Error("Large snapshot");
      const prev = await ctx.db.query("opsConvexState").withIndex("key", q => q.eq("key", key)).unique();
      if (prev) await ctx.db.replace(prev._id, {key, value});
      else await ctx.db.insert("opsConvexState", {key, value});
      changed++;
    }
    return changed;
  },
});

/** Month to date plus the recent daily rate over the days left, by Pacific calendar month. */
export function spend(rows, now) {
  const today = ptDay(now), month = today.slice(0, 7);
  const usd = bytes => bytes / 1e9 * USD_PER_GB;
  const bytesOn = d => rows.filter(r => r.day === d).reduce((n, r) => n + r.bytes, 0);
  const monthBytes = rows.filter(r => r.day.startsWith(month)).reduce((n, r) => n + r.bytes, 0);
  const first = rows.reduce((a, r) => r.day < a ? r.day : a, today);
  const recent = [0, 1, 2].map(i => ptDay(now - i * 86400_000)).filter(d => d >= first);
  const rate = recent.reduce((n, d) => n + usd(bytesOn(d)), 0) / recent.length;
  const [year, m, date] = today.split("-").map(Number);
  const length = new Date(Date.UTC(year, m, 0)).getUTCDate();
  const projectedUsd = usd(monthBytes) + rate * (length - date);
  return {
    today, limitUsd: MONTHLY_LIMIT_USD, usdPerGb: USD_PER_GB,
    todayUsd: usd(bytesOn(today)), todayBytes: bytesOn(today),
    monthUsd: usd(monthBytes), monthBytes, projectedUsd, dailyRateUsd: rate, rateDays: recent.length,
    monthShare: date / length,
    overPace: projectedUsd > MONTHLY_LIMIT_USD || usd(monthBytes) > MONTHLY_LIMIT_USD * date / length,
  };
}

export const dashboard = query({
  args: {},
  handler: async ctx => {
    const now = Date.now();
    const rows = (await ctx.db.query("opsConvexDaily").withIndex("identity", q => q.gte("day", ptDay(now - 31 * 86400_000))).take(512))
      .map(({day, source, downloads, bytes}) => ({day, source, downloads, bytes}));
    const state = async key => (await ctx.db.query("opsConvexState").withIndex("key", q => q.eq("key", key)).unique())?.value ?? null;
    const latest = await state("snapshot"), recorded = await state("billed");
    return {
      ...spend(rows, now), days: rows, snapshot: latest, billed: recorded,
      collectedAt: latest?.collectedAt ?? null,
      stale: !latest || now - Date.parse(latest.collectedAt) > STALE_MS,
      // What one uncached load of this panel reads.
      readBytes: JSON.stringify([rows, latest, recorded]).length,
    };
  },
});
