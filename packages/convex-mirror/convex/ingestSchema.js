import { defineTable } from "convex/server";
import { v } from "convex/values";

// The ingestion queue: every public article the corpus knows about and where it stands. Rows carry public
// bibliographic identifiers and counts only. Never a local file name, a path or a note.
const literals = (...names) => v.union(...names.map(name => v.literal(name)));

// trial-result: a published result paper of a closed cancer trial, found from the registry (scripts/trial-result-papers.ts).
export const sourceBuckets = ["research-library", "corpus-backlog", "trial-report", "trial-result", "extracted"];
export const queueStatuses = ["pending", "queued", "in_progress", "extracted", "verified", "skipped"];

// The row as a worker sends it. `upsertBatch` validates against this and the table stores exactly it.
export const queueRow = {
  key: v.string(), // "pmid:<digits>" or "doi:<normalised doi>"
  pmid: v.optional(v.string()),
  pmcid: v.optional(v.string()),
  doi: v.optional(v.string()),
  title: v.string(),
  journal: v.optional(v.string()),
  year: v.optional(v.number()),
  sourceBucket: literals(...sourceBuckets),
  priority: v.number(), // higher = ingest sooner
  status: literals(...queueStatuses),
  hasFullText: v.boolean(),
  hasPdf: v.boolean(),
  articleCached: v.boolean(),
  wave: v.optional(v.string()),
  pool: v.optional(v.string()),
  provider: v.optional(v.string()),
  model: v.optional(v.string()),
  resultsCount: v.number(),
  claimsCount: v.number(),
  cancerHint: v.optional(v.string()),
  searchText: v.string(),
  updatedAt: v.number(),
};

export const ingestTables = {
  ingestQueue: defineTable(queueRow)
    .index("by_key", ["key"])
    .index("by_pmid", ["pmid"])
    .index("by_priority", ["priority"])
    .index("by_status_priority", ["status", "priority"])
    .index("by_bucket_priority", ["sourceBucket", "priority"])
    .searchIndex("search_text", {
      searchField: "searchText",
      filterFields: ["status", "sourceBucket", "hasFullText"],
    }),

  // One row, key "summary": precomputed counts so the Explorer never counts the queue itself.
  ingestQueueMeta: defineTable({
    key: v.string(),
    total: v.number(),
    byStatus: v.record(v.string(), v.number()),
    byBucket: v.record(v.string(), v.number()),
    fullTextReady: v.number(),
    pdfStored: v.number(),
    pendingFullText: v.number(),
    updatedAt: v.number(),
    commit: v.optional(v.string()),
  }).index("by_key", ["key"]),
};
