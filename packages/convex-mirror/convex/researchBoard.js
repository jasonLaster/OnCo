
import { internalMutationGeneric, queryGeneric } from "convex/server";
import { v } from "convex/values";
import { ResearchReleaseSchema } from "../../../src/lib/reasoning/research-release";
import { canonical, sha256, utf8 } from "./lib/canonical.js";

// The only input is one reviewed public release. No selector, book, upload URL or journal lookup.
const active = ctx => ctx.db.query("researchReleases").withIndex("by_slot", q => q.eq("slot", "current")).unique();

// A later reviewed release can append a decision once the forecast window closes.
// Removing the public view never resets issued terms or allows a resolved call to be edited.
async function pinForecasts(ctx, release, old, now) {
  const contracts = (release.analysis?.themes ?? []).flatMap(t =>
    t.forecasts.map(({ decision, ...terms }) => ({
      key: terms.id, contract: canonical({ theme: t.id, ...terms }), issued: terms.issued,
      decision: decision && canonical(decision),
    })));
  const keys = new Set(contracts.map(c => c.key));
  const previous = old && JSON.parse(old.json);
  if (previous?.analysis?.themes.some(t => t.forecasts.some(f => !keys.has(f.id)))) {
    throw Error("Published forecasts cannot silently disappear");
  }
  if (previous && release.asOf < previous.asOf) throw Error("Cannot backdate an active board");
  for (const { key, contract, issued, decision } of contracts) {
    const prior = await ctx.db.query("researchForecasts").withIndex("by_key", q => q.eq("key", key)).unique();
    if (prior) {
      if (prior.contract !== contract || (prior.decision && prior.decision !== decision))
        throw Error("Editorial forecast is immutable");
      if (decision && !prior.decision) await ctx.db.patch(prior._id, { decision });
    } else {
      if (issued !== now.slice(0, 10) || decision) throw Error("New editorial forecast must be issued today and undecided");
      await ctx.db.insert("researchForecasts", { key, contract, publishedAt: now });
    }
  }
}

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
    const now = new Date().toISOString();
    if (canonical(release) !== json || release.asOf > now.slice(0, 10)) {
      throw Error("Noncanonical or future research release");
    }
    const old = await active(ctx);
    if (old?.hash === hash) return { hash, changed: false };
    if ((old?.hash ?? null) !== expected) throw Error("Research release changed");
    await pinForecasts(ctx, release, old, now);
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
