import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { evidenceTables } from "./evidenceSchema.js";
import { explorerTables } from "./explorerSchema.js";
import { ingestTables } from "./ingestSchema.js";
import { evalTables } from "./evalSchema.js";
import { researchTables } from "./researchSchema.js";
import { siteTables } from "./siteSchema.js";
import { agentTables } from "./agentSchema.js";
import { writtenAnswerTables } from "./writtenAnswerSchema.js";
import * as usage from "./opsConvexFields";
import * as ops from "./opsFields";

// Small presence records let us check a complete edition without reading its payloads.
export default defineSchema({
  ledgerEvents: defineTable({
    digest: v.string(), seq: v.number(), json: v.string(), event: v.string(),
    pool: v.optional(v.string()), wave: v.optional(v.string()), at: v.optional(v.string()),
  }).index("by_digest", ["digest"]).index("by_seq", ["seq"]).index("by_pool", ["pool", "seq"])
    .index("by_event", ["event", "seq"]).index("by_wave", ["wave", "seq"]),
  // Only open holds. A reservation retains the line until the file-first append arrives.
  ledgerAssignments: defineTable({
    pmid: v.string(), pool: v.string(), pending: v.optional(v.string()),
  }).index("by_pmid", ["pmid", "pool"]).index("by_pool", ["pool"]),
  spanChecks: defineTable({
    runKey: v.string(), ordinal: v.number(), pmid: v.string(), rid: v.string(), rev: v.string(),
    quoteSha256: v.string(), artifactSha256: v.optional(v.string()), location: v.optional(v.string()),
    status: v.string(), at: v.string(), verifier: v.string(),
  }).index("by_run", ["runKey", "ordinal"]).index("by_rid_rev", ["rid", "rev"])
    .index("by_artifact", ["artifactSha256"]),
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
  opsModalJobs: defineTable(ops.job).index("identity", ["runId", "job"]).index("finishedAt", ["finishedAt"]),
  opsModalRuns: defineTable(ops.run).index("identity", ["runId"]).index("hour", ["hour"]),
  opsModalBilling: defineTable(ops.billing).index("identity", ["day", "app", "resource"]),
  opsTokenUsage: defineTable(ops.usage).index("identity", ["revision"]),
  opsHourly: defineTable(ops.rollup).index("start", ["start"]),
  opsPacificDaily: defineTable(ops.rollup).index("start", ["start"]),
  opsDaily: defineTable(ops.daily).index("day", ["day"]),
  opsConvexDaily: defineTable(usage.daily).index("identity", ["day", "source"]),
  opsConvexState: defineTable(v.union(
    v.object({key: v.literal("snapshot"), value: v.object(usage.stored)}),
    v.object({key: v.literal("billed"), value: v.object(usage.reading)}),
  )).index("key", ["key"]),
  ...evidenceTables,
  ...explorerTables,
  ...ingestTables,
  ...evalTables,
  ...researchTables,
  ...siteTables,
  ...agentTables,
  ...writtenAnswerTables,
});
