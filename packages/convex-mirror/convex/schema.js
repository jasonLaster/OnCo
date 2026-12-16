import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { evidenceTables } from "./evidenceSchema.js";

// Small presence records let us check a complete edition without reading its payloads.
export default defineSchema({
  objects: defineTable({
    digest: v.string(), kind: v.string(), storage: v.optional(v.id("_storage")),
  }).index("digest", ["digest"]),
  chunks: defineTable({ digest: v.string(), body: v.string() }).index("digest", ["digest"]),
  rows: defineTable({
    digest: v.string(), position: v.number(), collection: v.string(), pmid: v.string(),
    ordinal: v.number(), payload: v.string(),
  }).index("chunk", ["digest", "position"]).index("paper", ["pmid", "digest"]),
  editions: defineTable({ commit: v.string(), root: v.string(), format: v.string() })
    .index("revision", ["commit", "format"]),
  ...evidenceTables,
});
