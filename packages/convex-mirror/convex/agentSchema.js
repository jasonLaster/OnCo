import { defineTable } from "convex/server";
import { v } from "convex/values";

// Drafts that agents save through the public /mcp endpoint. Kept apart from the reviewed corpus: nothing
// here is synced, published or read by the Explorer's catalogue, claims or decisions pages.
export const agentTables = {
  agentDrafts: defineTable({
    session: v.string(),
    kind: v.union(v.literal("claim"), v.literal("decision")),
    draftId: v.string(),
    json: v.string(),
    createdAt: v.string(),
  }).index("by_session", ["session", "createdAt"]).index("by_session_draft", ["session", "draftId"]),
};
