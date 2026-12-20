import { defineTable } from "convex/server";
import { v } from "convex/values";

const one = (...values) => v.union(...values.map(value => v.literal(value)));
const metric = v.object({
  name: v.string(), value: v.number(), total: v.optional(v.number()),
  unit: one("number", "fraction", "percent", "ms", "bytes"),
  target: v.optional(v.number()), lower: v.optional(v.boolean()),
});
export const caseRow = v.object({
  id: v.string(), group: v.optional(v.string()), title: v.optional(v.string()), detail: v.optional(v.string()),
  state: one("pass", "miss", "gap", "alarm", "stale", "measured"), metrics: v.array(metric),
});
export const definition = {
  id: v.string(), name: v.string(), family: v.string(), description: v.string(), entry: v.string(),
  restricted: v.boolean(), files: v.array(v.string()), version: v.string(),
};
// Searchable public labels. Source files, expected answers and raw reports are private.
export const input = v.object({
  background: v.optional(v.string()),
  id: v.string(), group: v.string(), title: v.string(), topic: v.optional(v.string()),
  records: v.optional(v.array(v.string())), rubric: v.optional(v.array(v.array(v.string()))),
});
export const summary = {
  key: v.string(), suite: v.string(), at: v.string(), source: one("command", "modal", "public", "study", "ratchet", "github"),
  status: one("running", "complete", "error", "interrupted"),
  commit: v.optional(v.string()), dirty: v.optional(v.boolean()), exit: v.optional(v.number()),
  durationMs: v.optional(v.number()), variant: v.optional(v.string()), mode: v.optional(v.string()),
  reference: v.optional(v.string()), inputs: v.optional(v.string()), report: v.optional(v.string()),
  metrics: v.array(metric), gate: v.optional(v.boolean()), cases: v.number(), misses: v.number(),
};
// Exclusions are an independent annotation. The original result and checksum are immutable.
export const display = { ...summary, exclusion: v.optional(v.object({ at: v.string(), reason: v.string() })) };
// These are test-file results, independent of measured product runs and scores.
export const fileCheck = {
  key: v.string(), suite: v.string(), file: v.string(), at: v.string(), source: one("modal", "command", "github"),
  workflow: v.optional(v.string()),
  status: one("passed", "failed", "skipped"), total: v.number(), failed: v.number(), skipped: v.number(),
  durationMs: v.optional(v.number()), jobTime: v.optional(v.boolean()), commit: v.optional(v.string()),
  dirty: v.optional(v.boolean()), trace: v.optional(v.string()),
};
export const revision = { suite: v.string(), commit: v.string(), version: v.string(), files: v.array(v.string()) };
export const evalTables = {
  evalInputs: defineTable({ suite: v.string(), version: v.string(), items: v.array(input) })
    .index("by_version", ["suite", "version"]),
  evalSourceRevisions: defineTable(revision).index("by_commit", ["suite", "commit"]),
  evalPublishedSources: defineTable({ ...revision, key: v.string() }).index("by_key", ["key"]),
  evalTestRuns: defineTable(fileCheck)
    .index("by_source", ["source", "at"]).index("by_suite_source", ["suite", "source", "at"])
    .index("by_key", ["key"]).index("by_time", ["at"]).index("by_suite", ["suite", "at"]),
  evalSuites: defineTable({ ...definition, count: v.number(), testCount: v.optional(v.number()), inputCount: v.optional(v.number()),
    recent: v.array(v.object(display)) }).index("by_suite_id", ["id"]),
  evalRuns: defineTable({ ...display, checksum: v.string() })
    .index("by_source", ["source", "at"]).index("by_suite_source", ["suite", "source", "at"])
    .index("by_key", ["key"]).index("by_time", ["at"]).index("by_suite", ["suite", "at"]),
  evalCases: defineTable({ key: v.string(), page: v.number(), rows: v.array(caseRow) }).index("by_run", ["key", "page"]),
  // Exact reports and versioned inputs are private and content addressed. Keep them off the reactive read path.
  evalArtifacts: defineTable({ hash: v.string(), pages: v.number() }).index("by_hash", ["hash"]),
  evalChunks: defineTable({ hash: v.string(), page: v.number(), body: v.string() }).index("by_page", ["hash", "page"]),
};
