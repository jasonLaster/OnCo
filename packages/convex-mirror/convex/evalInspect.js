"use node";
import { gunzipSync } from "node:zlib";
import { actionGeneric, makeFunctionReference } from "convex/server";
import { v } from "convex/values";
import { extractPublicRunReport } from "./lib/evalInspectFormat.js";

const readMeta = makeFunctionReference("evals:readRunReportMeta");
const readChunk = makeFunctionReference("evals:read");

// Report 01 supplements are [case, arm, step, claimId | { target, matches }].
// Log arguments were aligned by tool order, byte counts and read IDs. Only
// search matches were replayed, at b57b4087f, checking response size and found.
// Key by immutable report hash so a different run can never inherit the mapping.
const supplements = new Map([
  ["622cf1b3a6dd98d96342800f8186e82aa2da059033c48c1e66542127fd694e81", "a68e4954991222257de5acc3e9305fa18172bf7f20c9d030ba2011c9c841a6cc"],
  ["c9adedf3a976b98e4a9af6af1e4b2a8874c86d16508b0c0d281d060b7d20692b", "ded7534cb215ca64c0f4523b1453b00eddfd83c51e8deefca197060fe97bcb04"],
  ["3c3df4265fc3ecaf2a4eb0879a5d443690760af714e108a94083119b19bc78ac", "c5792b14656b44aa3763884571776bcf871830c81459f5d524d6f3a666267bc8"],
  // paper-rag search_papers matches, replayed at 6162b9d6c (the run's corpus revision).
  // Every one of 381 logged searches reproduced its response size and found flag.
  ["eb13656615493ecc0acfe39dfc12742571dece9c22e33a868849fa228a9fe9ff", "c38763a87ff4f8b1f02040c33097717f38ce2a82070820f83c7fa335bc64f3e1"],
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
