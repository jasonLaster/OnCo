import { defineTable } from "convex/server";
import { v } from "convex/values";

// Kept out of KINDS, heads, bodies and clinical editions. Only the reviewed release is public.
export const book = v.union(v.literal("editorial"), v.literal("sandbox"));
export const researchTables = {
  researchArtifacts: defineTable({
    book, sha256: v.string(), bytes: v.bytes(),
  }).index("by_hash", ["book", "sha256"]),
  researchJournal: defineTable({
    book, seq: v.number(), key: v.string(), kind: v.string(), knownAt: v.string(), json: v.string(), rev: v.string(),
  }).index("by_sequence", ["book", "seq"]),
  researchReleases: defineTable({ slot: v.literal("current"), hash: v.string(), json: v.string() })
    .index("by_slot", ["slot"]),
  // Publication pins the first editorial terms, independently of the replaceable public view.
  researchForecasts: defineTable({
    key: v.string(), contract: v.string(), publishedAt: v.string(), decision: v.optional(v.string()),
  }).index("by_key", ["key"]),
};
