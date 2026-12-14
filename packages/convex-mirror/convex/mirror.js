import { internalMutationGeneric as mutation, internalQueryGeneric as query } from "convex/server";
import { v } from "convex/values";

// Local backends can return base64 even when the documentation shows hex.
function hex(value) {
  return /^[0-9a-f]{64}$/.test(value) ? value :
    Array.from(atob(value), c => c.charCodeAt(0).toString(16).padStart(2, "0")).join("");
}

const lookup = (ctx, digest) => ctx.db.query("objects").withIndex("digest", q => q.eq("digest", digest)).unique();
const edition = (ctx, {commit, format}) => ctx.db.query("editions")
  .withIndex("revision", q => q.eq("commit", commit).eq("format", format)).unique();
const revision = { commit: v.string(), format: v.string() };

export const status = query({
  args: revision,
  handler: async (ctx, args) => (await edition(ctx, args))?.root ?? null,
});

export const missing = query({
  args: { digests: v.array(v.string()) },
  handler: async (ctx, {digests}) => {
    if (digests.length > 256) throw Error("Large inventory");
    const present = await Promise.all(digests.map(d => lookup(ctx, d)));
    return digests.filter((_, i) => !present[i]);
  },
});

export const upload = mutation({args: {}, handler: ctx => ctx.storage.generateUploadUrl()});

export const attach = mutation({
  args: {digest: v.string(), storage: v.id("_storage"), bytes: v.number()},
  handler: async (ctx, {digest, storage, bytes}) => {
    const meta = await ctx.db.system.get("_storage", storage);
    if (!meta || hex(meta.sha256) !== digest || meta.size !== bytes) throw Error("Storage digest or size mismatch");
    const previous = await lookup(ctx, digest);
    if (previous) {
      if (previous.kind !== "blob") throw Error("Conflicting object type");
      if (previous.storage !== storage) await ctx.storage.delete(storage);
    } else {
      await ctx.db.insert("objects", {digest, kind:"blob", storage});
    }
  },
});

// One transaction per bounded batch. A page becomes visible only after every child exists.
export const put = mutation({
  args: {entries: v.array(v.object({digest:v.string(), body:v.string()}))},
  handler: async (ctx, {entries}) => {
    for (const {digest, body} of entries) {
      if (await lookup(ctx, digest)) continue;
      const {kind, data} = JSON.parse(body);
      if (kind === "rows") {
        if (!data.length || data.length > 256) throw Error("Invalid row count");
        for (const [position, row] of data.entries()) {
          await ctx.db.insert("rows", {digest, position, ...row});
        }
      } else {
        if (kind === "page") {
          if (!data.length || data.length > 128) throw Error("Invalid page");
          for (const ref of data) {
            const child = await lookup(ctx, ref.digest);
            if (!child || child.kind !== ref.kind) throw Error("Missing dependency");
          }
        } else if (kind !== "raw") throw Error("Invalid kind");
        await ctx.db.insert("chunks", {digest, body});
      }
      await ctx.db.insert("objects", {digest, kind});
    }
  },
});

export const seal = mutation({
  args: {...revision, root:v.string()},
  handler: async (ctx, args) => {
    if ((await lookup(ctx, args.root))?.kind !== "page") throw Error("Incomplete edition");
    const old = await edition(ctx, args);
    if (old && old.root !== args.root) throw Error("Immutable edition conflict");
    if (!old) await ctx.db.insert("editions", args);
    return args.root;
  },
});

export const read = query({
  args: {digest:v.string()},
  handler: async (ctx, {digest}) => {
    const item = await lookup(ctx, digest);
    if (!item) throw Error("Missing object");
    if (item.kind === "blob") {
      const meta = await ctx.db.system.get("_storage", item.storage);
      if (!meta || hex(meta.sha256) !== digest) throw Error("Missing blob");
      return {sha256: hex(meta.sha256), bytes: meta.size};
    }
    if (item.kind === "rows") {
      const rows = await ctx.db.query("rows").withIndex("chunk", q => q.eq("digest", digest)).collect();
      return {kind:"rows", data:rows.map(({collection, pmid, ordinal, payload}) => ({collection, pmid, ordinal, payload}))};
    }
    return JSON.parse((await ctx.db.query("chunks").withIndex("digest", q => q.eq("digest", digest)).unique()).body);
  },
});
