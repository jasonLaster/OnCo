"use node";
import { gunzipSync } from "node:zlib";
import { actionGeneric, makeFunctionReference } from "convex/server";
import { v } from "convex/values";
import { extractPublicRunReport } from "./lib/evalInspectFormat.js";

const readMeta = makeFunctionReference("evals:readRunReportMeta");
const readChunk = makeFunctionReference("evals:read");

// Supplemental claim IDs from the original JSONL logs for report 01. Each
// source report matched the archived answers, tools, byte counts and read IDs.
// Key by immutable report hash so a different run can never inherit the mapping.
const supplements = new Map([
  ["622cf1b3a6dd98d96342800f8186e82aa2da059033c48c1e66542127fd694e81", "6bd889d6f02f9db3d722083f9113086de7625a9ffab5c5a94ce264bdfcaff51f"],
  ["c9adedf3a976b98e4a9af6af1e4b2a8874c86d16508b0c0d281d060b7d20692b", "1ff0634881a48c47493691a609c167875e6ec71aec838fb25661ec6c1ed15884"],
  ["3c3df4265fc3ecaf2a4eb0879a5d443690760af714e108a94083119b19bc78ac", "1ea5191886f8d32113661b1c7bc3f2e9ed4eff717b292130c58f6d2fd49c0b63"],
]);

async function load(ctx, hash) {
  let body = "";
  for (let page = 0; ; page++) {
    const part = await ctx.runQuery(readChunk, { hash, page });
    if (!part) return null;
    body += part.body;
    if (page + 1 >= part.pages) break;
  }
  try {
    return JSON.parse(gunzipSync(Buffer.from(body, "base64")).toString("utf8"));
  } catch {
    return null;
  }
}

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
    const raw = await load(ctx, meta.report);
    const supplement = caseId && supplements.get(meta.report);
    const claims = supplement ? await load(ctx, supplement) : null;
    return extractPublicRunReport(raw, caseId, claims ?? []);
  },
});
