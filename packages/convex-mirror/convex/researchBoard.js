
import { internalMutationGeneric, queryGeneric } from "convex/server";
import { v } from "convex/values";
import { ResearchReleaseSchema } from "../../../src/lib/reasoning/research-release";
import { canonical, sha256, utf8 } from "./lib/canonical.js";

// The only input is one reviewed public release. No selector, book, upload URL or journal lookup.
const active = ctx => ctx.db.query("researchReleases").withIndex("by_slot", q => q.eq("slot", "current")).unique();

export const current = queryGeneric({
  args: {},
  handler: async ctx => {
    const row = await active(ctx);
    if (!row) return null;
    if (await sha256(row.json) !== row.hash) throw Error("Research release digest mismatch");
    return { hash: row.hash, ...ResearchReleaseSchema.parse(JSON.parse(row.json)) };
  },
});

export const publish = internalMutationGeneric({
  args: { expected: v.union(v.null(), v.string()), hash: v.string(), json: v.string() },
  handler: async (ctx, { expected, hash, json }) => {
    if (utf8(json).length > 750000 || await sha256(json) !== hash) throw Error("Invalid research release size or digest");
    const release = ResearchReleaseSchema.parse(JSON.parse(json));
    if (canonical(release) !== json || release.asOf > new Date().toISOString().slice(0, 10)) {
      throw Error("Noncanonical or future research release");
    }
    const old = await active(ctx);
    if (old?.hash === hash) return { hash, changed: false };
    if ((old?.hash ?? null) !== expected) throw Error("Research release changed");
    const doc = { slot: "current", hash, json };
    if (old) await ctx.db.replace(old._id, doc);
    else await ctx.db.insert("researchReleases", doc);
    return { hash, changed: true };
  },
});

export const unpublish = internalMutationGeneric({
  args: { expected: v.string() },
  handler: async (ctx, { expected }) => {
    const old = await active(ctx);
    if (!old || old.hash !== expected) throw Error("Research release changed");
    await ctx.db.delete(old._id);
  },
});
