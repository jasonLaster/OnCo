import { defineTable } from "convex/server";
import { v } from "convex/values";

// Additive read-model & full-corpus catalog tables powering the Convex-only OnCo Explorer.
// Canonical paper-result and reasoning-graph bodies stay in `evidenceTables` (`heads`, `bodies`, `revisions`, `dataEditions`)
// and are hydrated on demand by the explorer queries so full-text bodies are never duplicated.
export const explorerTables = {
  explorerEntities: defineTable({
    entityId: v.string(),
    kind: v.string(),
    name: v.string(),
    tldr: v.string(),
    searchText: v.string(),
    pmid: v.optional(v.string()),
    doi: v.optional(v.string()),
    nctId: v.optional(v.string()),
    year: v.optional(v.number()),
    status: v.optional(v.string()),
    phase: v.optional(v.string()),
    paperType: v.optional(v.string()),
    journal: v.optional(v.string()),
    hasFullText: v.boolean(),
    resultCount: v.number(),
    conflictCount: v.number(),
    edgeCount: v.number(),
    tags: v.array(v.string()),
    sha256: v.string(),
    payload: v.string(),
  })
    .index("by_entity_id", ["entityId"])
    .index("by_kind_name", ["kind", "name"])
    .index("by_kind_results", ["kind", "resultCount"])
    .index("by_kind_conflicts", ["kind", "conflictCount"])
    .index("by_pmid", ["pmid"])
    .index("by_nct", ["nctId"])
    .searchIndex("search_entities", {
      searchField: "searchText",
      filterFields: ["kind", "hasFullText"],
    }),

  explorerEdges: defineTable({
    fromId: v.string(),
    toId: v.string(),
    toKind: v.string(),
    toName: v.string(),
    toTldr: v.optional(v.string()),
    direction: v.union(v.literal("out"), v.literal("in")),
    relation: v.string(),
  })
    .index("by_from", ["fromId", "toKind", "toName"])
    .index("by_from_only", ["fromId"]),

  explorerEvidenceIndex: defineTable({
    kind: v.string(),
    key: v.string(),
    group: v.optional(v.string()),
    rev: v.string(),
    title: v.string(),
    subtitle: v.optional(v.string()),
    searchText: v.string(),
    hasConflict: v.boolean(),
    conflictNote: v.optional(v.string()),
    resultKind: v.optional(v.string()),
    entityId: v.optional(v.string()),
  })
    .index("by_kind_key", ["kind", "key"])
    .index("by_kind_group", ["kind", "group"])
    .index("by_conflict", ["hasConflict", "kind", "group"])
    .searchIndex("search_evidence", {
      searchField: "searchText",
      filterFields: ["kind", "group", "hasConflict"],
    }),

  explorerStats: defineTable({
    key: v.string(),
    commit: v.string(),
    syncedAt: v.string(),
    editionSeq: v.optional(v.number()),
    editionManifestSha256: v.optional(v.string()),
    editionContentSha256: v.optional(v.string()),
    totalEntities: v.number(),
    totalEdges: v.number(),
    totalEvidenceRows: v.number(),
    totalPaperResults: v.number(),
    totalClaims: v.number(),
    totalDefeaters: v.number(),
    totalOpenDefeaters: v.optional(v.number()),
    totalBindings: v.number(),
    totalCohorts: v.number(),
    totalDecisionModels: v.number(),
    totalSlices: v.number(),
    totalConflicts: v.number(),
    conflictPapers: v.number(),
    fullTextPapers: v.number(),
    entityCountsJson: v.string(),
    evidenceCountsJson: v.string(),
    slicesJson: v.string(),
  }).index("by_key", ["key"]),
};
