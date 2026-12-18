// Private by construction. No HTTP route, generic evidence kind, client query or scheduled job.
import { internalMutationGeneric as mutation, internalQueryGeneric as query } from "convex/server";
import { v } from "convex/values";
import { canonical, sha256, utf8 } from "./lib/canonical.js";
import { book } from "./researchSchema.js";
import { sourceOf } from "../../../src/lib/reasoning/research-schema";
import { bylineOf } from "../../../src/lib/reasoning/research-events";
import { checkResearchBook, validateResearch, verifyResearchCapture } from "../../../src/lib/reasoning/research-admission";

// The pilot reads one bounded journal in a transaction. Fail closed rather than replaying a prefix.
const MAX_ROWS = 512;
const artifact = (ctx, name, hash) => ctx.db.query("researchArtifacts")
  .withIndex("by_hash", q => q.eq("book", name).eq("sha256", hash)).unique();

async function journal(ctx, name) {
  const rows = await ctx.db.query("researchJournal").withIndex("by_sequence", q => q.eq("book", name)).take(MAX_ROWS + 1);
  if (rows.length > MAX_ROWS) throw Error("Pilot journal exceeds read bound");
  return rows;
}

export const capture = mutation({
  args: { book, bytes: v.bytes(), sha256: v.string() },
  handler: async (ctx, args) => {
    if (!args.bytes.byteLength || args.bytes.byteLength > 512 * 1024 ||
        await sha256(args.bytes) !== args.sha256) throw Error("Invalid research artifact");
    if (await artifact(ctx, args.book, args.sha256)) return false;
    await ctx.db.insert("researchArtifacts", args);
    return true;
  },
});

const unpack = row => ({ node: JSON.parse(row.json), knownAt: row.knownAt });

export const append = mutation({
  args: { book, entries: v.array(v.object({ json: v.string(), simulatedAt: v.optional(v.string()) })) },
  handler: async (ctx, { book, entries }) => {
    const prior = await journal(ctx, book);
    const existing = new Map(prior.map(r => [r.key, r]));
    const added = [];
    const now = new Date().toISOString();
    for (const { json, simulatedAt } of entries) {
      if ((book === "sandbox") !== (simulatedAt !== undefined)) throw Error("Only the fictional book has a simulated clock");
      const node = JSON.parse(json);
      const body = canonical(node);
      const old = existing.get(node.id);
      if (old) {
        if (old.json !== body || (simulatedAt && old.knownAt !== simulatedAt)) throw Error("Immutable research ID. Append a revision.");
        continue;
      }
      const row = { book, key: node.id, kind: node.kind, seq: prior.length + added.length + 1,
        knownAt: simulatedAt ?? now, json: body, rev: await sha256(body) };
      existing.set(row.key, row);
      added.push(row);
    }
    const rows = prior.concat(added);
    if (rows.length > MAX_ROWS || rows.reduce((n, r) => n + utf8(r.json).length, 0) > 750000) {
      throw Error("Phase 0 journal full");
    }
    const parsed = validateResearch(rows.map(unpack));
    for (const [i, row] of added.entries()) {
      const node = parsed[prior.length + i];
      checkResearchBook(node, book);
      const source = sourceOf(node);
      if (source) {
        const doc = await artifact(ctx, book, source.artifactSha256);
        if (!doc) throw Error("Missing research artifact");
        await verifyResearchCapture(source, new Uint8Array(doc.bytes), bylineOf(node));
      }
      await ctx.db.insert("researchJournal", row);
    }
    return { added: added.length, total: rows.length };
  },
});

export const read = query({
  args: { book },
  handler: async (ctx, { book }) => (await journal(ctx, book)).map(r => ({ ...unpack(r), rev: r.rev })),
});

export const verify = query({
  args: { book },
  handler: async (ctx, { book }) => {
    const rows = await journal(ctx, book);
    const parsed = validateResearch(rows.map(unpack));
    const sources = new Set();
    for (const [i, row] of rows.entries()) {
      checkResearchBook(parsed[i], book);
      if (row.seq !== i + 1 || row.key !== parsed[i].id || row.kind !== parsed[i].kind ||
          row.rev !== await sha256(row.json)) throw Error("Research journal mismatch");
      const s = sourceOf(parsed[i]);
      if (!s) continue;
      const doc = await artifact(ctx, book, s.artifactSha256);
      if (!doc) throw Error("Missing source bytes");
      await verifyResearchCapture(s, new Uint8Array(doc.bytes), bylineOf(parsed[i]));
      sources.add(s.artifactSha256);
    }
    return { book, records: rows.length, artifacts: sources.size,
      sha256: await sha256(canonical(rows.map(r => [r.knownAt, r.rev]))) };
  },
});
