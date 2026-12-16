import { internalMutationGeneric as mutation, internalQueryGeneric as query, paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { sequence } from "./changesets.js";
import { liveAt, pick } from "./lib/canonical.js";

// An edition is every revision live at one committed sequence. A reader names the sequence on every page, so
// a promotion or a moved publication pointer between two pages cannot change what the export holds.
const committed = async ctx => (await sequence(ctx, "promotion"))?.value ?? 0;
const editionAt = (ctx, seq) => ctx.db.query("dataEditions").withIndex("by_seq", q => q.eq("seq", seq)).unique();
const shown = edition => pick(edition, ["seq", "manifestSha256", "contentSha256", "rows", "bytes", "parentSeq"]);

export const tip = query({
  args: {},
  handler: async ctx => {
    const counter = await sequence(ctx, "promotion");
    return {seq: counter?.value ?? 0, inFlight: counter?.inFlight ?? null, published: (await sequence(ctx, "published"))?.value ?? null};
  },
});

export const kinds = query({
  args: {},
  handler: async ctx => {
    const found = [];
    for (let last = ""; ;) {
      const next = await ctx.db.query("revisions").withIndex("by_kind_seq", q => q.gt("kind", last)).first();
      if (!next) return found;
      found.push(last = next.kind);
    }
  },
});

export const page = query({
  args: {kind: v.string(), seq: v.number(), paginationOpts: paginationOptsValidator},
  handler: async (ctx, {kind, seq, paginationOpts}) => {
    if (!Number.isInteger(seq) || seq < 0 || seq > await committed(ctx)) throw Error(`Sequence ${seq} is not committed`);
    const {page, isDone, continueCursor} = await ctx.db.query("revisions")
      .withIndex("by_kind_seq", q => q.eq("kind", kind).lte("createdSeq", seq)).paginate(paginationOpts);
    const rows = page.filter(r => liveAt(r, seq))
      .map(r => ({...pick(r, ["key", "rev", "bytes", "group", "ordinal", "graphId"]), seq: r.createdSeq}));
    return {rows, isDone, continueCursor};
  },
});

// Bodies never change, so they need no pinning. The caller bounds the bytes from the envelopes it holds.
export const bodies = query({
  args: {revs: v.array(v.string())},
  handler: async (ctx, {revs}) => {
    if (revs.length > 2000) throw Error("Too many revisions");
    return await Promise.all(revs.map(async rev => {
      const body = await ctx.db.query("bodies").withIndex("by_rev", q => q.eq("rev", rev)).unique();
      if (!body) throw Error("Missing body " + rev);
      return body.json;
    }));
  },
});

const hashes = {seq: v.number(), manifestSha256: v.string()};

// An edition is immutable: recording the same sequence with another hash means the export was not deterministic.
export const record = mutation({
  args: {...hashes, contentSha256: v.string(), rows: v.number(), bytes: v.number()},
  handler: async (ctx, args) => {
    if (args.seq > await committed(ctx)) throw Error(`Sequence ${args.seq} is not committed`);
    const old = await editionAt(ctx, args.seq);
    if (old) {
      if (old.manifestSha256 !== args.manifestSha256) throw Error(`Edition ${args.seq} is recorded with another hash`);
      return {recorded: false};
    }
    const parent = await ctx.db.query("dataEditions").withIndex("by_seq", q => q.lt("seq", args.seq)).order("desc").first();
    await ctx.db.insert("dataEditions", {...args, parentSeq: parent?.seq});
    return {recorded: true};
  },
});

// Publication is one pointer. Rolling back is publishing an earlier edition.
export const publish = mutation({
  args: hashes,
  handler: async (ctx, {seq, manifestSha256}) => {
    if ((await editionAt(ctx, seq))?.manifestSha256 !== manifestSha256) throw Error("No such edition");
    const pointer = await sequence(ctx, "published");
    if (pointer) await ctx.db.patch("sequences", pointer._id, {value: seq});
    else await ctx.db.insert("sequences", {name: "published", value: seq});
    return {previous: pointer?.value ?? null};
  },
});

export const published = query({
  args: {},
  handler: async ctx => {
    const pointer = await sequence(ctx, "published");
    const edition = pointer && await editionAt(ctx, pointer.value);
    return edition ? shown(edition) : null;
  },
});

export const edition = query({
  args: {seq: v.number()},
  handler: async (ctx, {seq}) => {
    const found = await editionAt(ctx, seq);
    return found ? shown(found) : null;
  },
});
