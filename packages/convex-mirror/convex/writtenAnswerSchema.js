// Spend and use counters for the live written answer (writtenAnswer.js). These tables hold money and counts only:
// never a question, an answer, an IP address or anything a visitor typed.
import { defineTable } from "convex/server";
import { v } from "convex/values";

export const writtenAnswerTables = {
  // One row per UTC month and one per UTC day. `reservedUsd` is held for runs that have not settled.
  writtenAnswerSpend: defineTable({
    period: v.string(), settledUsd: v.number(), reservedUsd: v.number(), answers: v.number(), failed: v.number(),
  }).index("by_period", ["period"]),
  // A run is deleted when it settles. One that crashed stays, so its reservation still counts against the month.
  writtenAnswerRuns: defineTable({ month: v.string(), day: v.string(), startedAt: v.number(), reservedUsd: v.number() })
    .index("by_startedAt", ["startedAt"]),
  // `visitor` is a keyed hash that changes every day. Rows from earlier days are deleted.
  writtenAnswerVisits: defineTable({ day: v.string(), visitor: v.string(), count: v.number() })
    .index("by_day_visitor", ["day", "visitor"]),
};
