import { internalMutationGeneric, internalQueryGeneric, queryGeneric } from "convex/server";
import { v } from "convex/values";
import { queueRow, queueStatuses, sourceBuckets } from "./ingestSchema.js";

const MAX_BATCH = 100;
const MAX_PAGE = 100;
const SUMMARY_KEY = "summary";
const KEY = /^(?:pmid:\d{1,10}|doi:10\.\d{4,9}\/\S{1,200})$/;
// Provenance labels are short identifiers (a wave id, a pool number, a provider or model name). Anything with
// a path separator or whitespace is refused rather than stored.
const LABEL = /^[A-Za-z0-9._:-]{1,80}$/;

// A worker may move a row forward. A re-sync of the corpus must not pull it back to "pending".
const RANK = { pending: 0, queued: 1, in_progress: 2, skipped: 2, extracted: 3, verified: 4 };
const PROVENANCE = ["wave", "pool", "provider", "model"];

export function validateRow(row) {
  if (!KEY.test(row.key)) throw Error("Invalid queue key");
  if (row.pmid !== undefined && !/^\d{1,10}$/.test(row.pmid)) throw Error("Invalid PMID");
  if (row.pmcid !== undefined && !/^PMC\d{1,10}$/.test(row.pmcid)) throw Error("Invalid PMCID");
  if (row.doi !== undefined && !/^10\.\d{4,9}\/\S{1,200}$/.test(row.doi)) throw Error("Invalid DOI");
  for (const field of PROVENANCE) {
    if (row[field] !== undefined && !LABEL.test(row[field])) throw Error("Invalid " + field);
  }
  if (!row.title.trim() || row.title.length > 600) throw Error("Invalid title");
  if (row.searchText.length > 2000) throw Error("Search text too long");
  for (const field of ["priority", "resultsCount", "claimsCount", "updatedAt"]) {
    if (!Number.isFinite(row[field]) || row[field] < 0) throw Error("Invalid " + field);
  }
}

export function mergeRow(existing, incoming) {
  const merged = { ...incoming };
  if (existing) {
    if (RANK[existing.status] > RANK[incoming.status]) merged.status = existing.status;
    for (const field of PROVENANCE) merged[field] = incoming[field] ?? existing[field];
  }
  for (const field of PROVENANCE) if (merged[field] === undefined) delete merged[field];
  return merged;
}

const unchanged = (existing, row) =>
  Object.keys(row).every(field => field === "updatedAt" || existing[field] === row[field]) &&
  Object.keys(existing).every(field => field.startsWith("_") || field in row);

export const upsertBatch = internalMutationGeneric({
  args: { rows: v.array(v.object(queueRow)) },
  handler: async (ctx, { rows }) => {
    if (rows.length > MAX_BATCH) throw Error("Large batch");
    let inserted = 0, updated = 0, same = 0;
    const seen = new Set();
    for (const row of rows) {
      validateRow(row);
      if (seen.has(row.key)) throw Error("Duplicate key in batch");
      seen.add(row.key);
      const existing = await ctx.db.query("ingestQueue").withIndex("by_key", q => q.eq("key", row.key)).unique();
      const next = mergeRow(existing, row);
      if (!existing) {
        await ctx.db.insert("ingestQueue", next);
        inserted++;
      } else if (unchanged(existing, next)) {
        same++;
      } else {
        await ctx.db.replace(existing._id, next);
        updated++;
      }
    }
    return { inserted, updated, unchanged: same };
  },
});

const counts = v.record(v.string(), v.number());
export const summaryFields = {
  total: v.number(),
  byStatus: counts,
  byBucket: counts,
  fullTextReady: v.number(),
  pdfStored: v.number(),
  pendingFullText: v.number(),
  updatedAt: v.number(),
  commit: v.optional(v.string()),
};

export const setSummary = internalMutationGeneric({
  args: summaryFields,
  handler: async (ctx, args) => {
    if (args.commit !== undefined && !/^[a-f0-9]{7,40}$/.test(args.commit)) throw Error("Invalid commit");
    const prev = await ctx.db.query("ingestQueueMeta").withIndex("by_key", q => q.eq("key", SUMMARY_KEY)).unique();
    const next = { key: SUMMARY_KEY, ...args };
    if (prev) await ctx.db.replace(prev._id, next);
    else await ctx.db.insert("ingestQueueMeta", next);
    return args.total;
  },
});

const summaryOf = async ctx => {
  const meta = await ctx.db.query("ingestQueueMeta").withIndex("by_key", q => q.eq("key", SUMMARY_KEY)).unique();
  if (!meta) return null;
  const { _id, _creationTime, key, ...rest } = meta;
  return rest;
};

// For the CLI to verify an upload: the stored summary, and the real rows counted a bounded page at a time.
export const status = internalQueryGeneric({
  args: { cursor: v.optional(v.string()) },
  handler: async (ctx, { cursor }) => {
    const page = await ctx.db.query("ingestQueue").withIndex("by_key").paginate({
      cursor: cursor ?? null, numItems: 1000, maximumBytesRead: 6_000_000,
    });
    const byStatus = {}, byBucket = {};
    let fullText = 0, pdf = 0, pendingFullText = 0;
    for (const row of page.page) {
      byStatus[row.status] = (byStatus[row.status] ?? 0) + 1;
      byBucket[row.sourceBucket] = (byBucket[row.sourceBucket] ?? 0) + 1;
      if (row.hasFullText) fullText++;
      if (row.hasPdf) pdf++;
      if (row.hasFullText && row.status === "pending") pendingFullText++;
    }
    return {
      summary: cursor ? undefined : await summaryOf(ctx),
      rows: page.page.length, byStatus, byBucket, fullText, pdf, pendingFullText,
      isDone: page.isDone, continueCursor: page.continueCursor,
    };
  },
});

// What the Explorer is allowed to see of a row: never the search blob or system fields.
function publicRow(row) {
  const { _id, _creationTime, searchText, ...rest } = row;
  return rest;
}

export const summary = queryGeneric({
  args: {},
  handler: async ctx => {
    const queue = await summaryOf(ctx);
    if (!queue) return null;
    const feedbackRows = await ctx.db.query("opsFeedbackCounts").take(10);
    const byStatus = Object.fromEntries(feedbackRows.map(row => [row.status, row.count]));
    // The most recent ledger events show whether ingestion waves are moving. Only identifiers and times leave.
    const events = await ctx.db.query("ledgerEvents").withIndex("by_seq").order("desc").take(50);
    const waves = new Map();
    const kinds = {};
    for (const e of events) {
      kinds[e.event] = (kinds[e.event] ?? 0) + 1;
      if (!e.wave) continue;
      const wave = waves.get(e.wave) ?? { wave: e.wave, pools: new Set(), lastAt: "" };
      if (e.pool) wave.pools.add(e.pool);
      if (e.at && e.at > wave.lastAt) wave.lastAt = e.at;
      waves.set(e.wave, wave);
    }
    return {
      queue,
      feedback: { open: byStatus.open ?? 0, byStatus },
      ledger: {
        events: events.length,
        kinds,
        lastAt: events.reduce((latest, e) => (e.at && e.at > latest ? e.at : latest), "") || null,
        waves: [...waves.values()]
          .map(({ wave, pools, lastAt }) => ({ wave, pools: pools.size, lastAt: lastAt || null }))
          .sort((a, b) => (b.lastAt ?? "").localeCompare(a.lastAt ?? ""))
          .slice(0, 5),
      },
    };
  },
});

export const list = queryGeneric({
  args: {
    q: v.optional(v.string()),
    status: v.optional(v.union(...queueStatuses.map(s => v.literal(s)))),
    sourceBucket: v.optional(v.union(...sourceBuckets.map(s => v.literal(s)))),
    onlyFullText: v.optional(v.boolean()),
    limit: v.optional(v.number()),
    cursor: v.optional(v.union(v.string(), v.null())),
  },
  handler: async (ctx, { q, status, sourceBucket, onlyFullText, limit, cursor }) => {
    const numItems = Math.min(MAX_PAGE, Math.max(1, Math.floor(Number.isFinite(limit) ? limit : 50)));
    const text = (q ?? "").trim().toLowerCase().slice(0, 200);
    const opts = { cursor: cursor ?? null, numItems, maximumRowsRead: 2000, maximumBytesRead: 4_000_000 };
    const table = ctx.db.query("ingestQueue");
    let page;
    if (text) {
      page = await table.withSearchIndex("search_text", search => {
        let s = search.search("searchText", text);
        if (status) s = s.eq("status", status);
        if (sourceBucket) s = s.eq("sourceBucket", sourceBucket);
        if (onlyFullText) s = s.eq("hasFullText", true);
        return s;
      }).paginate(opts);
    } else {
      let rows = status
        ? table.withIndex("by_status_priority", i => i.eq("status", status))
        : sourceBucket
          ? table.withIndex("by_bucket_priority", i => i.eq("sourceBucket", sourceBucket))
          : table.withIndex("by_priority");
      // The index covers one filter; the rest are checked on the rows it yields, within the bounded read.
      if (status && sourceBucket) rows = rows.filter(f => f.eq(f.field("sourceBucket"), sourceBucket));
      if (onlyFullText) rows = rows.filter(f => f.eq(f.field("hasFullText"), true));
      page = await rows.order("desc").paginate(opts);
    }
    return { items: page.page.map(publicRow), hasMore: !page.isDone, nextCursor: page.isDone ? null : page.continueCursor };
  },
});
