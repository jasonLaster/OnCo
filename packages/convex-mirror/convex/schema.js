import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

import * as ops from "./opsFields";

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
  feedback: defineTable({
    ...ops.submission, ...ops.resolution, status: ops.status, createdAt: v.string(), updatedAt: v.string(),
  }).index("stable", ["id"]).index("status", ["status", "updatedAt"]).index("updated", ["updatedAt"]),
  feedbackEvents: defineTable({
    id: v.string(), eventId: v.string(), at: v.string(), status: ops.status, ...ops.resolution,
  }).index("history", ["id", "at"]).index("event", ["id", "eventId"]),
  opsFeedbackCounts: defineTable({status: ops.status, count: v.number()}).index("status", ["status"]),
  opsModalJobs: defineTable(ops.job).index("identity", ["runId", "job"]),
  opsModalRuns: defineTable(ops.run).index("identity", ["runId"]),
  opsModalBilling: defineTable(ops.billing).index("identity", ["day", "app", "resource"]),
  opsTokenUsage: defineTable(ops.usage).index("identity", ["revision"]),
  opsDaily: defineTable(ops.daily).index("day", ["day"]),
});
