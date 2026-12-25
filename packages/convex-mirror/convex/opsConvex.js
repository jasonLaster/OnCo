/** Hosted Convex spend, for /ops. Only byte counts, rates and public function names are stored. */
import { internalMutationGeneric as mutation, queryGeneric as query } from "convex/server";
import { v } from "convex/values";
import { ptDay } from "./opsMetrics";
import { daily, snapshot, reading } from "./opsConvexFields";

// The spending limit counts only usage beyond what the plan includes, and no seat fees
// (docs.convex.dev/dashboard/teams#billing). Database I/O is the only resource over its allowance.
// Raised from $70 to $100 and then $120 in the Convex dashboard on 24 December 2026.
export const LIMIT_USD = 120;
export const INCLUDED_GB = 50;
export const USD_PER_GB = 0.2;
export const PERIOD_DAY = 18; // the billing period starts on the 18th, UTC
const HOUR = 3600_000;
const STALE_MS = 3 * HOUR;
const functionName = /^[A-Za-z0-9_/]{1,64}:[A-Za-z0-9_]{1,64}$/;
const day = /^\d{4}-\d\d-\d\d$/;
const iso = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/;
const count = n => Number.isFinite(n) && n >= 0;

export function period(now) {
  const d = new Date(now);
  const month = d.getUTCMonth() - (d.getUTCDate() < PERIOD_DAY ? 1 : 0);
  return {start: Date.UTC(d.getUTCFullYear(), month, PERIOD_DAY), end: Date.UTC(d.getUTCFullYear(), month + 1, PERIOD_DAY)};
}

/** Samples of the deployment's log, newest last, without overlapping spans, for two days. */
export function addSample(samples, sample, now) {
  const kept = samples.filter(s => Date.parse(s.to) > now - 48 * HOUR && Date.parse(s.to) <= Date.parse(sample.from));
  return [...kept, sample].slice(-96);
}

export const ingest = mutation({
  args: {days: v.optional(v.array(v.object(daily))), snapshot: v.optional(v.object(snapshot)), reading: v.optional(v.object(reading))},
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
    for (const [key, value] of [["snapshot", args.snapshot], ["billed", args.reading]]) {
      if (!value) continue;
      if (!iso.test(value.collectedAt)) throw Error("Invalid usage time");
      if (value.functions?.some(f => !functionName.test(f.name)) || value.insights?.some(i => !functionName.test(i.name) || !/^[A-Za-z]{1,40}$/.test(i.kind))) {
        throw Error("Invalid function name");
      }
      if (value.functions?.length > 16 || value.insights?.length > 32) throw Error("Large snapshot");
      if (key === "billed" && !count(value.ioGb)) throw Error("Invalid reading");
      const prev = await ctx.db.query("opsConvexState").withIndex("key", q => q.eq("key", key)).unique();
      const {sample, ...stored} = value;
      if (key === "snapshot") {
        const samples = prev?.value.samples ?? [];
        stored.samples = sample ? addSample(samples, sample, Date.parse(value.collectedAt)) : samples;
      }
      if (prev) await ctx.db.replace(prev._id, {key, value: stored});
      else await ctx.db.insert("opsConvexState", {key, value: stored});
      changed++;
    }
    return changed;
  },
});

/**
 * The last dashboard reading of database I/O, plus what the sampled rate adds since. Without a reading in this
 * billing period there is no figure: download payloads are not I/O, because cached results read nothing.
 */
export function spend(recorded, samples, now) {
  const {start, end} = period(now);
  const recent = samples.filter(s => Date.parse(s.to) > now - 24 * HOUR);
  const seconds = recent.reduce((n, s) => n + (Date.parse(s.to) - Date.parse(s.from)) / 1000, 0);
  const gbPerHour = seconds >= 600 ? recent.reduce((n, s) => n + s.bytes, 0) / 1e9 / (seconds / 3600) : null;
  const read = recorded && Date.parse(recorded.collectedAt) >= start ? recorded : null;
  const limitGb = INCLUDED_GB + LIMIT_USD / USD_PER_GB;
  const usedGb = read ? read.ioGb + (gbPerHour ?? 0) * Math.max(0, now - Date.parse(read.collectedAt)) / HOUR : null;
  const usd = gb => Math.max(0, gb - INCLUDED_GB) * USD_PER_GB;
  const hoursLeft = usedGb !== null && gbPerHour ? Math.max(0, limitGb - usedGb) / gbPerHour : null;
  const projectedGb = usedGb !== null && gbPerHour !== null ? usedGb + gbPerHour * (end - now) / HOUR : null;
  return {
    today: ptDay(now), periodStart: new Date(start).toISOString().slice(0, 10), periodEnd: new Date(end).toISOString().slice(0, 10),
    limitUsd: LIMIT_USD, includedGb: INCLUDED_GB, usdPerGb: USD_PER_GB, limitGb,
    reading: read, gbPerHour, sampledHours: seconds / 3600,
    safeGbPerHour: usedGb === null ? null : Math.max(0, limitGb - usedGb) / Math.max(1, (end - now) / HOUR),
    usedGb, usedUsd: usedGb === null ? null : usd(usedGb),
    projectedUsd: projectedGb === null ? null : usd(projectedGb), hoursLeft,
    overPace: projectedGb !== null ? projectedGb > limitGb : usedGb !== null && usedGb > limitGb,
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
      ...spend(recorded, latest?.samples ?? [], now), days: rows, snapshot: latest,
      collectedAt: latest?.collectedAt ?? null,
      stale: !latest || now - Date.parse(latest.collectedAt) > STALE_MS,
      // What one uncached load of this panel reads.
      readBytes: JSON.stringify([rows, latest, recorded]).length,
    };
  },
});
