// The public agent endpoint: MCP over Streamable HTTP at /mcp, stateless, JSON replies only.
// Reads call the Explorer's public queries. Writes save session drafts (agentSchema.js) and nothing else:
// no generic dispatch, no corpus edits, no credentials. Tool list and checks live in lib/agentTools.js.
import { anyApi, httpActionGeneric as httpAction, internalMutationGeneric, internalQueryGeneric } from "convex/server";
import { v } from "convex/values";
import { compactClaim, draftRefs, handleRpc, MAX_SESSION_DRAFTS, ToolError } from "./lib/agentTools.js";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, Mcp-Session-Id, Mcp-Protocol-Version",
};

const draftView = row => ({ kind: row.kind, id: row.draftId, savedAt: row.createdAt, ...JSON.parse(row.json) });

export const saveDraft = internalMutationGeneric({
  args: {
    session: v.string(), kind: v.union(v.literal("claim"), v.literal("decision")), draftId: v.string(),
    json: v.string(), refs: v.array(v.string()), revises: v.optional(v.string()),
  },
  handler: async (ctx, { session, kind, draftId, json, refs, revises }) => {
    const rows = await ctx.db.query("agentDrafts").withIndex("by_session", q => q.eq("session", session)).take(MAX_SESSION_DRAFTS + 1);
    if (rows.length >= MAX_SESSION_DRAFTS) return { error: "This session already holds " + MAX_SESSION_DRAFTS + " drafts. Start a new session." };
    const mine = new Map(rows.map(r => [r.draftId, r]));
    if (mine.has(draftId)) return { error: draftId + " already exists in this session. Use a fresh draft- id." };
    const missing = [];
    for (const id of refs) {
      if (id.startsWith("draft-")) {
        if (mine.get(id)?.kind !== "claim") missing.push(id);
      } else if (!await ctx.db.query("explorerClaims").withIndex("by_claim_id", q => q.eq("claimId", id)).first()) {
        missing.push(id);
      }
    }
    if (missing.length) return { error: "Unknown claim ids: " + missing.join(", ") + ". Cite ids from search_claims or your own draft claims." };
    if (revises && mine.get(revises)?.kind !== "decision") return { error: "revises must name an earlier draft decision in this session." };
    const createdAt = new Date().toISOString();
    await ctx.db.insert("agentDrafts", { session, kind, draftId, json, createdAt });
    return { saved: draftId, count: rows.length + 1, createdAt };
  },
});

export const sessionDrafts = internalQueryGeneric({
  args: { session: v.string(), draftId: v.optional(v.string()) },
  handler: async (ctx, { session, draftId }) => {
    if (draftId) {
      const row = await ctx.db.query("agentDrafts").withIndex("by_session_draft", q => q.eq("session", session).eq("draftId", draftId)).unique();
      return row ? [draftView(row)] : [];
    }
    const rows = await ctx.db.query("agentDrafts").withIndex("by_session", q => q.eq("session", session)).take(MAX_SESSION_DRAFTS);
    return rows.map(draftView);
  },
});

function mintSession() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return "s-" + Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
}

async function save(ctx, kind, { session, draft }) {
  const id = session ?? mintSession();
  const draftId = kind === "claim" ? draft.id : draft.modelId;
  const out = await ctx.runMutation(anyApi.agent.saveDraft, {
    session: id, kind, draftId, json: JSON.stringify(draft), refs: draftRefs(kind, draft),
    ...(draft.revises ? { revises: draft.revises } : {}),
  });
  if (out.error) throw new ToolError(out.error);
  return { session: id, saved: draftId, drafts: out.count,
    note: "Pass this session id to later create_claim, create_decision, get_claim and get_session calls." };
}

export async function callTool(ctx, name, args) {
  const q = (fn, a) => ctx.runQuery(anyApi.explorer[fn], a);
  switch (name) {
    case "search_claims": {
      const res = await q("searchClaims", { q: args.query, cancer: args.cancer, drug: args.drug, claimKind: args.kind, limit: args.limit, offset: args.offset });
      return { totalMatched: res.totalMatched, hasMore: res.hasMore, offset: res.offset, claims: res.items.map(compactClaim) };
    }
    case "get_claim": {
      if (args.id.startsWith("draft-")) {
        if (!args.session) throw new ToolError("Pass your session to read a draft.");
        const [draft] = await ctx.runQuery(anyApi.agent.sessionDrafts, { session: args.session, draftId: args.id });
        if (!draft) throw new ToolError("No draft " + args.id + " in this session.");
        return draft;
      }
      const res = await q("searchClaims", { claimId: args.id, limit: 5 });
      if (!res.items.length) throw new ToolError("No claim with id " + args.id + ". Use an id from search_claims.");
      return res.items.length === 1 ? res.items[0] : res.items;
    }
    case "search_entities": {
      const res = await q("searchEntities", { q: args.query, kind: args.kind, limit: args.limit });
      return res.items;
    }
    case "get_entity": {
      const res = await q("getEntity", { entityId: args.id });
      if (!res) throw new ToolError("No record with id " + args.id + ". Use an id from search_entities.");
      return res;
    }
    case "get_paper_results": {
      const res = await q("getPaperResults", {
        pmid: args.pmid,
        onlyConflicts: args.onlyConflicts,
        ...(args.include_provenance ? { includeProvenance: true } : {}),
      });
      if (!res?.rows?.length) throw new ToolError("No extracted results for PMID " + args.pmid + ".");
      return res;
    }
    case "search_decisions": return q("searchDecisions", { q: args.query, limit: args.limit });
    case "get_decision": {
      const res = await q("getDecisionReport", { decisionId: args.id });
      if (!res) throw new ToolError("No decision model " + args.id + ". Use a decisionId from search_decisions.");
      return res;
    }
    case "create_claim": return save(ctx, "claim", args);
    case "create_decision": return save(ctx, "decision", args);
    case "get_session": {
      const drafts = await ctx.runQuery(anyApi.agent.sessionDrafts, { session: args.session });
      return { session: args.session, drafts };
    }
  }
  throw new ToolError("Unknown tool: " + name);
}

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

export const mcp = httpAction(async (ctx, request) => {
  let body;
  try { body = await request.json(); } catch { return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400); }
  const run = message => handleRpc(message, (name, args) => callTool(ctx, name, args));
  if (Array.isArray(body)) {
    const out = (await Promise.all(body.slice(0, 20).map(run))).filter(Boolean);
    return out.length ? json(out) : new Response(null, { status: 202, headers: CORS });
  }
  const out = await run(body);
  return out ? json(out) : new Response(null, { status: 202, headers: CORS });
});

// Stateless server: no server-sent event stream to open and no session to delete.
export const mcpOptions = httpAction(async () => new Response(null, { status: 204, headers: CORS }));
export const mcpGet = httpAction(async () => new Response(null, { status: 405, headers: { ...CORS, Allow: "POST, OPTIONS" } }));
