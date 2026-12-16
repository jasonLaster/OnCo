import { internalMutationGeneric as mutation, internalQueryGeneric as query } from "convex/server";
import { v } from "convex/values";
import { canonical, checkPublic, parseLine } from "./ledgerFormat.js";

const byPool = (ctx, pool) => ctx.db.query("ledgerEvents").withIndex("by_pool", q => q.eq("pool", pool));
const holds = (ctx, pool) => ctx.db.query("ledgerAssignments").withIndex("by_pool", q => q.eq("pool", pool));
const byDigest = (ctx, digest) => ctx.db.query("ledgerEvents").withIndex("by_digest", q => q.eq("digest", digest)).unique();
const head = async ctx => (await ctx.db.query("ledgerEvents").withIndex("by_seq").order("desc").first())?.seq ?? 0;

async function identity(event) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical(event)));
  return Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, "0")).join("");
}

// One transaction for the whole plan. Read the empty index ranges too, before writing
// anything. A concurrent winner forces Convex to retry and see the new holder.
export const claim = mutation({
  args: { lines: v.array(v.string()) },
  handler: async (ctx, { lines }) => {
    const pools = new Set(), papers = new Set(), reservations = [];
    if (!lines.length || lines.length > 64) throw Error("Invalid plan size");
    for (const json of lines) {
      const e = parseLine(json);
      if (e.event !== "assign" || pools.has(e.pool)) throw Error("Expected distinct pools");
      pools.add(e.pool);
      if (await byPool(ctx, e.pool).first() || await holds(ctx, e.pool).first()) return { conflict: e.pool };
      for (const pmid of e.pmids) {
        if (papers.has(pmid) || papers.size >= 256) throw Error("Invalid plan PMIDs");
        papers.add(pmid);
        const held = await ctx.db.query("ledgerAssignments").withIndex("by_pmid", q => q.eq("pmid", pmid)).first();
        if (held) return { conflict: held.pool, pmid };
        reservations.push({ pmid, pool: e.pool, pending: json });
      }
    }
    for (const row of reservations) await ctx.db.insert("ledgerAssignments", row);
    return { claimed: reservations.length };
  },
});

// Recovery after a lost response or a failed local append. Never silently expire a hold.
export const pending = query({
  args: { pool: v.string() },
  handler: async (ctx, { pool }) => (await holds(ctx, pool).first())?.pending ?? null,
});

// Import can contain historical duplicates across pools, late re-verifications and
// runs without assignments. Only release the affected pool's own holds.
async function updateHolds(ctx, e, json) {
  if (!["assign", "run", "merge", "disposition"].includes(e.event)) return;
  const rows = await holds(ctx, e.pool).take(257);
  if (rows.length > 256) throw Error("Pool too large");
  if (e.event === "merge" || e.event === "disposition") {
    for (const row of rows) if (e.event === "merge" || e.pmids.includes(row.pmid)) {
      await ctx.db.delete("ledgerAssignments", row._id);
    }
    return;
  }
  const prior = await byPool(ctx, e.pool).take(257);
  if (prior.length > 256) throw Error("Pool history too large");
  if (prior.some(row => row.event === "merge")) return;
  const disposed = new Set(prior.flatMap(row => row.event === "disposition" ? JSON.parse(row.json).pmids : []));
  for (const pmid of new Set(e.pmids)) {
    if (disposed.has(pmid)) continue;
    const row = rows.find(r => r.pmid === pmid);
    if (!row) await ctx.db.insert("ledgerAssignments", { pmid, pool: e.pool });
    else if (row.pending && e.event === "assign") {
      if (row.pending !== json) throw Error("Reservation differs from file");
      await ctx.db.patch("ledgerAssignments", row._id, { pending: undefined });
    }
  }
}

export const append = mutation({
  args: { lines: v.array(v.string()), start: v.optional(v.number()), previous: v.optional(v.string()) },
  handler: async (ctx, { lines, start, previous }) => {
    if (!lines.length || lines.length > 64) throw Error("Invalid batch");
    // A cold mirror or an interrupted spool must not install the tail before the prefix.
    if (previous && !await byDigest(ctx, previous)) return { missingPrevious: true };
    let seq = await head(ctx), added = 0;
    for (const [i, json] of lines.entries()) {
      const e = parseLine(json);
      const digest = await identity(e);
      const old = await byDigest(ctx, digest);
      if (start !== undefined && ((old?.seq ?? seq + 1) !== start + i || (old && old.json !== json))) {
        throw Error("Divergent ledger history");
      }
      if (old) continue;
      await updateHolds(ctx, e, json);
      const wave = e.wave ?? (e.pool && (await byPool(ctx, e.pool).first())?.wave);
      await ctx.db.insert("ledgerEvents", { digest, seq: ++seq, json, event: e.event, at: e.at, pool: e.pool, wave });
      added++;
    }
    return { added, seq };
  },
});

// Pin the first page's high-water mark. Concurrent appends cannot extend an export.
export const page = query({
  args: { after: v.number(), through: v.optional(v.number()) },
  handler: async (ctx, { after, through }) => {
    const end = through ?? await head(ctx);
    const rows = await ctx.db.query("ledgerEvents").withIndex("by_seq", q => q.gt("seq", after).lte("seq", end)).take(128);
    return { through: end, rows: rows.map(({ seq, digest, json }) => ({ seq, digest, json })) };
  },
});

export const checks = mutation({
  args: { runKey: v.string(), receipt: v.string(), start: v.number(), checks: v.array(v.object({
    pmid: v.string(), rid: v.string(), location: v.optional(v.string()), status: v.string(),
    quoteSha256: v.string(), artifactSha256: v.optional(v.string()),
  })) },
  handler: async (ctx, { runKey, receipt, start, checks }) => {
    const row = await byDigest(ctx, runKey);
    const run = row && JSON.parse(row.json);
    const summary = run?.verification?.receipt;
    if (run?.event !== "run" || !summary || summary.digest !== receipt || !Number.isSafeInteger(start) ||
        start < 0 || start + checks.length > summary.spans || checks.length > 128) throw Error("Invalid span batch");
    let added = 0;
    for (const [i, check] of checks.entries()) {
      checkPublic(check);
      if (!/^[1-9]\d*$/.test(check.pmid) || !/^[a-f0-9]{64}$/.test(check.quoteSha256) ||
          (check.artifactSha256 !== undefined && !/^[a-f0-9]{64}$/.test(check.artifactSha256))) {
        throw Error("Invalid span fingerprint");
      }
      const ordinal = start + i;
      const old = await ctx.db.query("spanChecks").withIndex("by_run", q => q.eq("runKey", runKey).eq("ordinal", ordinal)).unique();
      const data = { ...check, runKey, ordinal, rev: run.commit, at: run.at, verifier: "verify-fulltext-spans" };
      if (old) {
        if (Object.keys({ ...old, ...data }).some(k => !k.startsWith("_") && old[k] !== data[k])) throw Error("Conflicting check");
      } else {
        await ctx.db.insert("spanChecks", data);
        added++;
      }
    }
    return added;
  },
});
