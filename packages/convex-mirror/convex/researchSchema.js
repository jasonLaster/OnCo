import { defineTable } from "convex/server";
import { v } from "convex/values";

// Kept out of KINDS, heads, bodies and editions. No public Explorer function reads these tables.
export const book = v.union(v.literal("editorial"), v.literal("sandbox"));
export const researchTables = {
  researchArtifacts: defineTable({
    book, sha256: v.string(), bytes: v.bytes(),
  }).index("by_hash", ["book", "sha256"]),
  researchJournal: defineTable({
    book, seq: v.number(), key: v.string(), kind: v.string(), knownAt: v.string(), json: v.string(), rev: v.string(),
  }).index("by_sequence", ["book", "seq"]),
};
