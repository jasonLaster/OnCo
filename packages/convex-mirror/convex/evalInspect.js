"use node";
import { gunzipSync } from "node:zlib";
import { actionGeneric, makeFunctionReference } from "convex/server";
import { v } from "convex/values";
import { extractPublicRunReport } from "./lib/evalInspectFormat.js";

const readMeta = makeFunctionReference("evals:readRunReportMeta");
const readChunk = makeFunctionReference("evals:read");

/**
 * Read-only public inspector for non-restricted agent-ablation runs.
 * Decompresses the archived report on demand and returns only sanitized
 * prompts, model outputs, grading breakdowns, and evidence line numbers.
 */
export const runResults = actionGeneric({
  args: {
    key: v.string(),
    caseId: v.optional(v.string()),
  },
  handler: async (ctx, { key, caseId }) => {
    const meta = await ctx.runQuery(readMeta, { key });
    if (!meta?.report) return null;
    let body = "";
    for (let page = 0; ; page++) {
      const part = await ctx.runQuery(readChunk, { hash: meta.report, page });
      if (!part) return null;
      body += part.body;
      if (page + 1 >= part.pages) break;
    }
    let raw;
    try {
      raw = JSON.parse(gunzipSync(Buffer.from(body, "base64")).toString("utf8"));
    } catch {
      return null;
    }
    return extractPublicRunReport(raw, caseId);
  },
});
