import { internalMutationGeneric, internalQueryGeneric } from "convex/server";
import { v } from "convex/values";

function lookup(ctx, key) {
  const table = ctx.db.query("explorerArticles");
  return key.startsWith("PMC")
    ? table.withIndex("by_pmcid", q => q.eq("pmcid", key)).unique()
    : table.withIndex("by_key", q => q.eq("key", key)).unique();
}

export const read = internalQueryGeneric({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    const entry = await lookup(ctx, key);
    return entry && { fetchedAt: entry.fetchedAt, payloadJson: entry.payloadJson };
  },
});

export const write = internalMutationGeneric({
  args: { key: v.string(), pmcid: v.optional(v.string()), payloadJson: v.string() },
  handler: async (ctx, args) => {
    const existing = (await lookup(ctx, args.key)) ?? (args.pmcid && (await lookup(ctx, args.pmcid)));
    const row = { ...args, fetchedAt: Date.now() };
    if (existing) await ctx.db.replace(existing._id, row);
    else await ctx.db.insert("explorerArticles", row);
  },
});
