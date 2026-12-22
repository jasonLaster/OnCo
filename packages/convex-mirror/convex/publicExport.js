import { queryGeneric as query, paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { sequence } from "./changesets.js";
import { liveAt, pick } from "./lib/canonical.js";

// Public, read-only export boundary for credential-free static site builds.
// Exposes ONLY recorded clinical editions (`dataEditions`, `revisions`, `bodies`, `sequences`,
// plus sanitized `{ sourceCommit, cutAt }` provenance) and the 9 allowlisted public `siteSchema.js`
// tables. Never exposes `researchJournal`, `ops*`, `ledger*`, `eval*`, `objects`, or raw `changesets`.
export const SITE_EXPORT_TABLES = Object.freeze([
  "paperResultReviews",
  "enrolmentEnvelopes",
  "regulatoryRecords",
  "rareDossiers",
  "siteTranslations",
  "siteSimpleSummaries",
  "trialSites",
  "targetEnrichments",
  "siteContent",
  "backfillSidecars",
  "backfillProvenance",
]);

const SITE_EXPORT_TABLE_SET = new Set(SITE_EXPORT_TABLES);
const MAX_EDITION_PAGE_ITEMS = 2000;
const MAX_BODIES_BATCH = 800;
const MAX_SITE_PAGE_ITEMS = 500;
const MAX_SITE_BYTES_READ = 6_000_000;

const editionAt = (ctx, seq) =>
  ctx.db.query("dataEditions").withIndex("by_seq", q => q.eq("seq", seq)).unique();

const shownEdition = edition =>
  pick(edition, ["seq", "manifestSha256", "contentSha256", "rows", "bytes", "parentSeq"]);

function clampPositiveInt(value, fallback, max) {
  const n = typeof value === "number" && Number.isFinite(value) ? Math.floor(value) : fallback;
  return Math.min(Math.max(1, n), max);
}

async function findLiveKinds(ctx) {
  const found = [];
  for (let last = ""; ;) {
    const next = await ctx.db.query("revisions").withIndex("by_kind_seq", q => q.gt("kind", last)).first();
    if (!next) return found;
    found.push(last = next.kind);
  }
}

function stripSystemFields(doc) {
  const out = {};
  for (const [key, value] of Object.entries(doc)) {
    if (key === "_id" || key === "_creationTime") continue;
    out[key] = value;
  }
  return out;
}

export const published = query({
  args: {},
  handler: async ctx => {
    const pointer = await sequence(ctx, "published");
    const found = pointer && await editionAt(ctx, pointer.value);
    return found ? shownEdition(found) : null;
  },
});

export const edition = query({
  args: { seq: v.number() },
  handler: async (ctx, { seq }) => {
    if (!Number.isSafeInteger(seq) || seq < 1) return null;
    const found = await editionAt(ctx, seq);
    return found ? shownEdition(found) : null;
  },
});

export const provenance = query({
  args: { seq: v.number() },
  handler: async (ctx, { seq }) => {
    if (!Number.isSafeInteger(seq) || seq < 1) return null;
    const recorded = await editionAt(ctx, seq);
    if (!recorded) return null;
    for (const kind of await findLiveKinds(ctx)) {
      const rev = await ctx.db
        .query("revisions")
        .withIndex("by_kind_seq", q => q.eq("kind", kind).eq("createdSeq", seq))
        .first();
      if (!rev || typeof rev.changeset !== "string") continue;
      const match = rev.changeset.match(/^cs-edition-(\d+)-/);
      if (!match) continue;
      const ms = Number(match[1]);
      if (!Number.isFinite(ms)) continue;
      const cs = await ctx.db
        .query("changesets")
        .withIndex("by_key", q => q.eq("key", rev.changeset))
        .unique();
      if (!cs || typeof cs.schemaGitSha !== "string") continue;
      return {
        sourceCommit: cs.schemaGitSha,
        cutAt: new Date(ms).toISOString(),
      };
    }
    return null;
  },
});

export const kinds = query({
  args: {},
  handler: async ctx => findLiveKinds(ctx),
});

export const page = query({
  args: { kind: v.string(), seq: v.number(), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { kind, seq, paginationOpts }) => {
    if (!Number.isSafeInteger(seq) || seq < 1 || !(await editionAt(ctx, seq))) {
      throw Error(`Edition ${seq} is not recorded`);
    }
    const numItems = clampPositiveInt(paginationOpts.numItems, MAX_EDITION_PAGE_ITEMS, MAX_EDITION_PAGE_ITEMS);
    const { page: docs, isDone, continueCursor } = await ctx.db
      .query("revisions")
      .withIndex("by_kind_seq", q => q.eq("kind", kind).lte("createdSeq", seq))
      .paginate({ ...paginationOpts, numItems });
    const rows = docs
      .filter(r => liveAt(r, seq))
      .map(r => ({ ...pick(r, ["key", "rev", "bytes", "group", "ordinal", "graphId"]), seq: r.createdSeq }));
    return { rows, isDone, continueCursor };
  },
});

export const bodies = query({
  args: { revs: v.array(v.string()) },
  handler: async (ctx, { revs }) => {
    if (revs.length > MAX_BODIES_BATCH) throw Error(`Too many revisions (max ${MAX_BODIES_BATCH})`);
    return await Promise.all(revs.map(async rev => {
      const body = await ctx.db.query("bodies").withIndex("by_rev", q => q.eq("rev", rev)).unique();
      if (!body) throw Error("Missing body " + rev);
      return body.json;
    }));
  },
});

export const sitePage = query({
  args: { table: v.string(), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { table, paginationOpts }) => {
    if (!SITE_EXPORT_TABLE_SET.has(table)) {
      throw Error(`Disallowed table for public export: ${table}`);
    }
    const numItems = clampPositiveInt(paginationOpts.numItems, MAX_SITE_PAGE_ITEMS, MAX_SITE_PAGE_ITEMS);
    const rawMaxBytes = paginationOpts.maximumBytesRead;
    const maximumBytesRead =
      typeof rawMaxBytes === "number" && Number.isFinite(rawMaxBytes) && rawMaxBytes > 0
        ? Math.min(Math.floor(rawMaxBytes), MAX_SITE_BYTES_READ)
        : MAX_SITE_BYTES_READ;
    const { page: docs, isDone, continueCursor } = await ctx.db
      .query(table)
      .paginate({
        ...paginationOpts,
        numItems,
        maximumBytesRead,
      });
    return {
      rows: docs.map(stripSystemFields),
      isDone,
      continueCursor,
    };
  },
});
