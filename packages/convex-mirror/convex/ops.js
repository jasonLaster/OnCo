import {
  internalMutationGeneric as mutation, internalQueryGeneric as internalQuery,
  paginationOptsValidator, queryGeneric as query,
} from "convex/server";
import { v } from "convex/values";
import * as fields from "./opsFields";
import { HOUR, hourOf, ptDay, totals, accumulate, figures, checkHours } from "./opsMetrics";
import policy from "./opsPrivacy.json";

// Apply the same conservative field-level redaction before spooling, on direct
// HTTP writes, and again at the public boundary. Never return arbitrary job names.
const privateText = new RegExp(policy.private.join("|"), "i");
function clean(value) {
  const text = value.trim();
  return privateText.test(text) ? "Redacted" : text.slice(0, 512);
}
function scrub(values) {
  return Object.fromEntries(Object.entries(values).map(([k, value]) => [k, clean(value)]));
}
function label(key, value) {
  return policy[key].includes(value) ? value : policy[key].at(-1);
}
const lookup = (ctx, id) => ctx.db.query("feedback").withIndex("stable", q => q.eq("id", id)).unique();
const counter = (ctx, status) => ctx.db.query("opsFeedbackCounts")
  .withIndex("status", q => q.eq("status", status)).unique();
async function count(ctx, status, delta) {
  const prev = await counter(ctx, status);
  if (prev) await ctx.db.patch(prev._id, {count: prev.count + delta});
  else await ctx.db.insert("opsFeedbackCounts", {status, count: delta});
}

export const submit = mutation({
  args: fields.submission,
  handler: async (ctx, {id, area, severity, source, ...text}) => {
    if (!/^fb-[a-f0-9]{24}$/.test(id) || !text.title.trim() || !text.observation.trim()) throw Error("Invalid feedback");
    if (await lookup(ctx, id)) return id;
    const at = new Date().toISOString();
    await ctx.db.insert("feedback", {
      ...scrub(text), source: scrub(source), id, area, severity, status: "open", createdAt: at, updatedAt: at,
    });
    await ctx.db.insert("feedbackEvents", {id, at, status: "open", eventId: id});
    await count(ctx, "open", 1);
    return id;
  },
});

export const setStatus = mutation({
  args: {id: v.string(), eventId: v.string(), status: fields.status, ...fields.resolution},
  handler: async (ctx, {id, eventId, status, resolvedBy, ...changes}) => {
    const prev = await lookup(ctx, id);
    if (!prev) return null;
    if (!/^[a-f0-9]{32}$/.test(eventId) || (resolvedBy !== undefined && !/^[a-f0-9]{7,40}$/.test(resolvedBy))) {
      throw Error("Invalid event or commit");
    }
    if (await ctx.db.query("feedbackEvents").withIndex("event", q => q.eq("id", id).eq("eventId", eventId)).unique()) return id;
    const patch = {status, ...scrub(changes), ...(resolvedBy ? {resolvedBy} : {})};
    if (Object.entries(patch).every(([key, value]) => prev[key] === value)) return id;
    const at = new Date().toISOString();
    await ctx.db.patch(prev._id, {...patch, updatedAt: at});
    await ctx.db.insert("feedbackEvents", {...patch, id, at, eventId});
    if (status !== prev.status) {
      await count(ctx, prev.status, -1);
      await count(ctx, status, 1);
    }
    return id;
  },
});

// Reinstate an item exported from an earlier store, with its own dates and status history.
// The store of record wins: an id it already holds is left untouched and null is returned.
const iso = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/, sha = /^[a-f0-9]{7,40}$/;
export const restore = mutation({
  args: {
    item: v.object({...fields.submission, ...fields.resolution, status: fields.status, createdAt: v.string(), updatedAt: v.string()}),
    events: v.array(v.object({eventId: v.string(), at: v.string(), status: fields.status, ...fields.resolution})),
  },
  handler: async (ctx, {item, events}) => {
    const {id, area, severity, source, status, createdAt, updatedAt, resolvedBy, ...text} = item;
    if (!/^fb-[a-f0-9]{24}$/.test(id) || !text.title.trim() || !text.observation.trim() || !iso.test(createdAt) ||
        !iso.test(updatedAt) || updatedAt < createdAt || events.length > 64 || (resolvedBy !== undefined && !sha.test(resolvedBy)) ||
        events.some(e => !iso.test(e.at) || !(e.eventId === id || /^[a-f0-9]{32}$/.test(e.eventId)) ||
          (e.resolvedBy !== undefined && !sha.test(e.resolvedBy)))) throw Error("Invalid feedback");
    if (await lookup(ctx, id)) return null;
    await ctx.db.insert("feedback", {
      ...scrub(text), source: scrub(source), id, area, severity, status, createdAt, updatedAt, ...(resolvedBy ? {resolvedBy} : {}),
    });
    const seen = new Set();
    for (const {eventId, at, status: state, resolvedBy: commit, ...changes} of events) {
      if (seen.has(eventId)) continue;
      seen.add(eventId);
      await ctx.db.insert("feedbackEvents", {...scrub(changes), id, eventId, at, status: state, ...(commit ? {resolvedBy: commit} : {})});
    }
    await count(ctx, status, 1);
    return id;
  },
});

export const list = internalQuery({
  args: {status: v.optional(fields.status), paginationOpts: paginationOptsValidator},
  handler: async (ctx, {status, paginationOpts}) => {
    const rows = ctx.db.query("feedback");
    const index = status ? rows.withIndex("status", q => q.eq("status", status)) : rows.withIndex("updated");
    return index.order("desc").paginate(paginationOpts);
  },
});

const tables = {
  job: ["opsModalJobs", ["runId", "job"]],
  run: ["opsModalRuns", ["runId"]],
  billing: ["opsModalBilling", ["day", "app", "resource"]],
  usage: ["opsTokenUsage", ["revision"]],
};

function add(target, numbers, sign = 1) {
  for (const [k, value] of Object.entries(numbers)) target[k] = (target[k] ?? 0) + value * sign;
}
function bucket(rows, keys) {
  let result = rows.find(row => Object.keys(keys).every(k => row[k] === keys[k]));
  if (!result) rows.push(result = {...keys});
  return result;
}
function contribution(day, type, row, sign) {
  if (type === "billing") day.billedUsd = (day.billedUsd ?? 0) + sign * row.usd;
  if (type === "run" && row.interrupted) day.interruptedRuns += sign;
  if (type === "job") {
    const {kind, branchClass, failed, estUsd, cpu, wallS, usedCoreS, memoryMb, maxRssMb} = row;
    add(bucket(day.modal, {kind, branchClass}), {
      jobs: 1, failedJobs: Number(failed), failedUsd: failed ? estUsd : 0, estUsd,
      cores: cpu * wallS, used: usedCoreS, memory: memoryMb * wallS, rss: maxRssMb * wallS,
    }, sign);
  }
  if (type === "usage") {
    const {taskKind, provider, model, requests, uncached, cacheRead, output, resultsAdded, verifiedResults} = row;
    add(bucket(day.tokens, {taskKind, provider, model}),
      {tasks: 1, requests, uncached, cacheRead, output, resultsAdded, verifiedResults}, sign);
  }
}

// Each overwrite reverses the previous contribution (even if the day changed).
// The public query reads one small rollup per day, never the raw job history.
export const ingest = mutation({
  args: {batch: v.union(...Object.keys(tables).map(type => v.object({
    type: v.literal(type), rows: v.array(v.object(fields[type])),
  })))},
  handler: async (ctx, {batch: {type, rows}}) => {
    if (rows.length > 128) throw Error("Large batch");
    const [table, keys] = tables[type];
    const days = new Map();
    async function daily(day) {
      if (!days.has(day)) {
        const prev = await ctx.db.query("opsDaily").withIndex("day", q => q.eq("day", day)).unique();
        days.set(day, prev ?? {day, modal: [], tokens: [], billedUsd: null, interruptedRuns: 0});
      }
      return days.get(day);
    }
    const periods = new Map();
    async function apply(row, sign) {
      contribution(await daily(row.day), type, row, sign);
      if (!row.hour) return;
      for (const [name, start] of [["opsHourly", row.hour], ["opsPacificDaily", ptDay(Date.parse(row.hour))]]) {
        if (!periods.has(start)) {
          const prev = await ctx.db.query(name).withIndex("start", q => q.eq("start", start)).unique();
          periods.set(start, {name, data: prev ?? {start, ...totals()}});
        }
        accumulate(periods.get(start).data, type, row, sign);
      }
    }
    let changed = 0;
    for (const row of rows) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(row.day) || Object.values(row).some(value =>
        typeof value === "string" ? value.length > 128 : typeof value === "number" && !Number.isFinite(value))) {
        throw Error("Invalid telemetry");
      }
      if (row.hour !== undefined && (!iso.test(row.hour) || hourOf(Date.parse(row.hour)) !== row.hour ||
          row.hour.slice(0, 10) !== row.day)) throw Error("Invalid telemetry hour");
      if (type === "job") {
        row.failed = row.exit !== 0;
        if (row.finishedAt !== undefined && (!iso.test(row.finishedAt) ||
            new Date(row.finishedAt).toISOString() !== row.finishedAt)) throw Error("Invalid job completion");
      }
      for (const key of ["kind", "provider", "model", "taskKind"]) if (key in row) row[key] = label(key, row[key]);
      const prev = await ctx.db.query(table).withIndex("identity",
        q => keys.reduce((index, key) => index.eq(key, row[key]), q)).unique();
      // A delayed legacy queue entry cannot improve an already timestamped row.
      if (prev?.hour && !row.hour) continue;
      if (prev?.finishedAt && !row.finishedAt) row.finishedAt = prev.finishedAt;
      if (prev && Object.keys(row).every(key => row[key] === prev[key]) && row.pool === prev.pool) continue;
      if (prev) {
        await apply(prev, -1);
        await ctx.db.replace(prev._id, row);
      } else await ctx.db.insert(table, row);
      await apply(row, 1);
      changed++;
    }
    for (const day of days.values()) {
      const modal = day.modal.filter(row => row.jobs), tokens = day.tokens.filter(row => row.tasks);
      if (day._id) await ctx.db.patch(day._id, {modal, tokens, billedUsd: day.billedUsd, interruptedRuns: day.interruptedRuns});
      else await ctx.db.insert("opsDaily", day);
    }
    for (const {name, data: {_id, _creationTime, ...data}} of periods.values()) {
      if (_id && !data.records) await ctx.db.delete(_id);
      else if (_id) await ctx.db.replace(_id, data);
      else if (data.records) await ctx.db.insert(name, data);
    }
    return changed;
  },
});

const pct = (a, b) => b ? Math.round(1000 * a / b) / 10 : 0;
const usd = value => Math.round(value * 1e8) / 1e8;
function stats(row) {
  return {
    jobs: row.jobs ?? 0, estUsd: usd(row.estUsd ?? 0), failedUsd: usd(row.failedUsd ?? 0),
    cpuUtilPct: pct(row.used, row.cores), memUtilPct: pct(row.rss, row.memory),
  };
}
function publicItem({id, createdAt, area, severity, title, status, expectedSaving, evidenceRef, resolvedBy, measuredEffect}) {
  return {
    id, createdAt, area, severity, title: clean(title), status,
    expectedSaving: expectedSaving ? clean(expectedSaving) : null,
    evidenceRef: evidenceRef ? clean(evidenceRef) : null,
    resolvedBy: /^[a-f0-9]{7,40}$/.test(resolvedBy ?? "") ? resolvedBy : null,
    measuredEffect: measuredEffect ? clean(measuredEffect) : null,
  };
}

// One-time upgrade for the existing comparison window. New rollups count runs during ingest.
export const backfillHourlyRuns = mutation({
  args: {},
  handler: async ctx => {
    const now = Date.now();
    const rows = await ctx.db.query("opsHourly").withIndex("start",
      q => q.gte("start", hourOf(now - 24 * HOUR)).lte("start", hourOf(now))).take(25);
    let changed = 0;
    for (const row of rows) {
      if (row.runs !== undefined) continue;
      const runs = await ctx.db.query("opsModalRuns").withIndex("hour", q => q.eq("hour", row.start)).collect();
      await ctx.db.patch(row._id, {runs: runs.length});
      changed++;
    }
    return changed;
  },
});

// Opt-in projection keeps the static dashboard snapshot contract unchanged.
// The current partial hour needs 24 earlier buckets for its baseline.
async function curves(ctx, now) {
  const today = ptDay(now);
  const since = new Date(Date.parse(today) - 13 * 24 * HOUR).toISOString().slice(0, 10);
  async function series(table, first, last, limit) {
    return ctx.db.query(table).withIndex("start", q => q.gte("start", first).lte("start", last)).take(limit);
  }
  const items = await ctx.db.query("feedback").withIndex("status", q => q.eq("status", "open")).order("desc").take(10);
  const days = (await series("opsPacificDaily", since, today, 14)).map(row => ({start: row.start, ...figures(row)}));
  const observed = await series("opsHourly", hourOf(now - 24 * HOUR), hourOf(now), 25);
  const latest = await ctx.db.query("opsModalJobs").withIndex("finishedAt").order("desc").first();
  const hours = [], slots = [];
  for (let i = 24; i >= 0; i--) {
    const at = now - i * HOUR, start = hourOf(at);
    const row = observed.find(r => r.start === start);
    // Show zero totals on observed days, but never substitute a prior hour for missing current data.
    const bucket = row ?? (i && days.some(d => d.start === ptDay(at)) ? totals() : null);
    const point = bucket && {start, ...figures(bucket)};
    slots.push(point);
    if (point) hours.push(point);
  }
  // Activity counts are inputs to the comparison, not additional chart series.
  const chartPoint = ({jobs, runs, ...point}) => point;
  return {
    generatedAt: new Date(now).toISOString(), latestJobAt: latest?.finishedAt ?? null, budget: {modalDailyUsd: 10},
    hours: hours.map(chartPoint), days: days.map(chartPoint),
    check: checkHours(slots).map(({key, median24, samples, status}) => ({key, median24, samples, status})),
    feedback: {open: (await counter(ctx, "open"))?.count ?? 0,
      items: items.map(publicItem).map(({id, title, area, severity}) => ({id, title, area, severity}))},
  };
}

export const dashboard = query({
  args: {days: v.optional(v.number()), curves: v.optional(v.boolean()), refreshHour: v.optional(v.number())},
  handler: async (ctx, {days = 14, curves: showCurves}) => {
    if (showCurves) return curves(ctx, Date.now());
    if (!Number.isInteger(days) || days < 1 || days > 90) throw Error("Expected 1 to 90 days");
    const now = Date.now(), generatedAt = new Date(now).toISOString();
    const since = new Date(now - (days - 1) * 86400000).toISOString().slice(0, 10);
    const rows = await ctx.db.query("opsDaily").withIndex("day",
      q => q.gte("day", since).lte("day", generatedAt.slice(0, 10))).take(days);
    const modal = {days: [], byKind: [], byBranchClass: []};
    const tokens = {days: [], byTaskKind: []};
    let cost = 0, total = 0, verified = 0;
    for (const {day, modal: jobs, tokens: usage, billedUsd, interruptedRuns} of rows) {
      const sum = {};
      for (const {kind, branchClass, ...metrics} of jobs) {
        add(sum, metrics);
        add(bucket(modal.byKind, {kind: label("kind", kind)}), metrics);
        add(bucket(modal.byBranchClass, {class: branchClass}), {jobs: metrics.jobs, estUsd: metrics.estUsd});
      }
      if (jobs.length || interruptedRuns || billedUsd !== null) {
        modal.days.push({day, ...stats(sum), failedJobs: sum.failedJobs ?? 0, interruptedRuns,
          billedUsd: billedUsd === null ? null : usd(billedUsd)});
        cost += sum.estUsd ?? 0;
      }
      for (const {provider, model, taskKind, requests, uncached, cacheRead, output, tasks, resultsAdded, verifiedResults} of usage) {
        add(bucket(tokens.days, {day, provider: label("provider", provider), model: label("model", model)}),
          {requests, uncached, cacheRead, output});
        add(bucket(tokens.byTaskKind, {kind: label("taskKind", taskKind)}),
          {tasks, uncached, cacheRead, output, resultsAdded, verifiedResults});
        total += uncached + cacheRead + output;
        verified += verifiedResults;
      }
    }
    modal.byKind = modal.byKind.map(row => ({kind: row.kind, ...stats(row)})).sort((a, b) => b.estUsd - a.estUsd);
    modal.byBranchClass = modal.byBranchClass.map(row => ({...row, estUsd: usd(row.estUsd)}));
    const byStatus = {};
    for (const status of fields.statuses) byStatus[status] = (await counter(ctx, status))?.count ?? 0;
    const items = await ctx.db.query("feedback").withIndex("updated").order("desc").take(100);
    return {
      generatedAt, budget: {modalDailyUsd: 10}, modal, tokens,
      yield: {costPerVerifiedResultUsd: verified && modal.days.some(d => d.jobs) ? cost / verified : null,
        tokensPerVerifiedResult: verified ? total / verified : null},
      feedback: {open: byStatus.open, byStatus, items: items.map(publicItem)},
    };
  },
});
