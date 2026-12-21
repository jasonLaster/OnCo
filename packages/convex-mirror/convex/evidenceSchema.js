import { defineTable } from "convex/server";
import { v } from "convex/values";

// docs/CONVEX-DATA-PROPOSAL.md, Phases 0 and 3. Two names differ from the proposal because the mirror already owns
// `editions` and another phase may own `counters`: `dataEditions` and `sequences`.
const envelope = {
  kind: v.string(), key: v.string(),
  group: v.optional(v.string()), ordinal: v.optional(v.number()), graphId: v.optional(v.string()),
};
const op = v.union(v.literal("put"), v.literal("retire"));

export const evidenceTables = {
  // Canonical JSON text, addressed by its own SHA-256. Never indexed by anything else.
  bodies: defineTable({ rev: v.string(), json: v.string(), bytes: v.number() }).index("by_rev", ["rev"]),
  heads: defineTable({
    ...envelope, rev: v.optional(v.string()), seq: v.number(), revision: v.id("revisions"),
    status: v.union(v.literal("live"), v.literal("retired")),
  }).index("by_kind_key", ["kind", "key"]).index("by_kind_group", ["kind", "group", "ordinal"]),
  revisions: defineTable({
    ...envelope, op, rev: v.optional(v.string()), bytes: v.number(), createdSeq: v.number(),
    supersededSeq: v.optional(v.number()), changeset: v.string(), author: v.string(),
  }).index("by_kind_key_seq", ["kind", "key", "createdSeq"]).index("by_kind_seq", ["kind", "createdSeq"]),
  changesets: defineTable({
    key: v.string(), author: v.string(), schemaGitSha: v.string(), baseEdition: v.optional(v.number()),
    // The promotion sequence its plan was made at. Promotion applies it only while the store is still there.
    expectedSeq: v.optional(v.number()),
    state: v.union(v.literal("open"), v.literal("sealed"), v.literal("checking"), v.literal("applying"),
      v.literal("promoted"), v.literal("conflicted")),
    rows: v.number(), invalid: v.number(), reservedSeq: v.optional(v.number()), cursor: v.optional(v.string()),
    promotedSeq: v.optional(v.number()), written: v.optional(v.number()),
    conflictCount: v.optional(v.number()),
    conflicts: v.optional(v.array(v.object({
      kind: v.string(), key: v.string(), expected: v.union(v.string(), v.null()), actual: v.union(v.string(), v.null()),
      // Set when the row lost on position, not on revision: the group no longer ends where its author saw it end.
      expectedTail: v.optional(v.union(v.number(), v.null())), actualTail: v.optional(v.union(v.number(), v.null())),
    }))),
  }).index("by_key", ["key"]),
  staged: defineTable({
    ...envelope, changeset: v.string(), op, rev: v.optional(v.string()), bytes: v.number(),
    expectedHeadRev: v.union(v.string(), v.null()), expectedTail: v.optional(v.union(v.number(), v.null())),
  }).index("by_changeset", ["changeset", "kind", "key"]),
  sequences: defineTable({ name: v.string(), value: v.number(), inFlight: v.optional(v.string()) })
    .index("by_name", ["name"]),
  dataEditions: defineTable({
    seq: v.number(), manifestSha256: v.string(), contentSha256: v.string(), rows: v.number(), bytes: v.number(),
    parentSeq: v.optional(v.number()),
  }).index("by_seq", ["seq"]),
};
