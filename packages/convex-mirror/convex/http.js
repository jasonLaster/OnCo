import { anyApi, httpActionGeneric as httpAction, httpRouter } from "convex/server";
import { evidence } from "./evidenceHttp.js";
import { mcp, mcpGet, mcpOptions } from "./agent.js";
import { writtenAnswer, writtenAnswerOptions, writtenAnswerStatus } from "./writtenAnswer.js";

const router = httpRouter();
const hash = async text => {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), n => n.toString(16).padStart(2, "0")).join("");
};

// Never expose generic Convex function dispatch, deployment credentials or download URLs.
// ONCO_OPS_TOKEN opens only the operations the ops CLI needs: feedback and aggregate
// telemetry. Agents on any machine can hold it without holding the mirror's own token.
const OPS = new Set(["opsDashboard", "opsList", "submit", "setStatus", "ingest", "restore",
  "convexDashboard", "ingestConvex"]);
async function holds(request, name) {
  const token = process.env[name];
  return !!token && token.length >= 32 && await hash(request.headers.get("authorization") ?? "") === await hash("Bearer " + token);
}

router.route({path:"/mirror", method:"POST", handler:httpAction(async (ctx, request) => {
  const full = await holds(request, "ONCO_MIRROR_TOKEN");
  if (!full && !await holds(request, "ONCO_OPS_TOKEN")) return new Response(null, {status:401});
  const {op, args} = await request.json();
  if (!full && !OPS.has(op)) return new Response(null, {status:403});
  if (op === "opsDashboard") return Response.json(await ctx.runQuery(anyApi.ops.dashboard, args));
  if (op === "convexDashboard") return Response.json(await ctx.runQuery(anyApi.opsConvex.dashboard, {}));
  if (op === "ingestConvex") return Response.json(await ctx.runMutation(anyApi.opsConvex.ingest, args));
  if (op === "opsList") return Response.json(await ctx.runQuery(anyApi.ops.list, args));
  if (["submit", "setStatus", "ingest", "restore"].includes(op)) {
    return Response.json(await ctx.runMutation(anyApi.ops[op], args));
  }
  if (op === "ledgerPage") return Response.json(await ctx.runQuery(anyApi.ledger.page, args));
  if (op === "ledgerPending") return Response.json(await ctx.runQuery(anyApi.ledger.pending, args));
  if (op === "ledgerAppend") return Response.json(await ctx.runMutation(anyApi.ledger.append, args));
  if (op === "ledgerClaim") return Response.json(await ctx.runMutation(anyApi.ledger.claim, args));
  if (op === "ledgerChecks") return Response.json(await ctx.runMutation(anyApi.ledger.checks, args));
  if (op === "articleBackfillStatus") return Response.json(await ctx.runQuery(anyApi.articleCache.articleBackfillStatus, args));
  if (op === "articleUploadUrl") return Response.json(await ctx.runMutation(anyApi.articleCache.articleUploadUrl, args));
  if (op === "articleUpsert") return Response.json(await ctx.runMutation(anyApi.articleCache.articleUpsert, args));
  if (op === "ingestQueueUpsertBatch") return Response.json(await ctx.runMutation(anyApi.ingestQueue.upsertBatch, args));
  if (op === "ingestQueueSetSummary") return Response.json(await ctx.runMutation(anyApi.ingestQueue.setSummary, args));
  if (op === "ingestQueueStatus") return Response.json(await ctx.runQuery(anyApi.ingestQueue.status, args));
  if (op === "explorerEntityHashes") return Response.json(await ctx.runQuery(anyApi.explorer.entityHashes, args));
  if (op === "explorerEvidenceRevs") return Response.json(await ctx.runQuery(anyApi.explorer.evidenceIndexRevs, args));
  if (op === "explorerUpsertEntities") return Response.json(await ctx.runMutation(anyApi.explorer.upsertEntities, args));
  if (op === "explorerPruneEntities") return Response.json(await ctx.runMutation(anyApi.explorer.pruneEntities, args));
  if (op === "explorerReplaceEdges") return Response.json(await ctx.runMutation(anyApi.explorer.replaceEntityEdges, args));
  if (op === "explorerUpsertEvidence") return Response.json(await ctx.runMutation(anyApi.explorer.upsertEvidenceIndex, args));
  if (op === "explorerPruneEvidence") return Response.json(await ctx.runMutation(anyApi.explorer.pruneEvidenceIndex, args));
  if (op === "explorerClaimHashes") return Response.json(await ctx.runQuery(anyApi.explorer.claimHashes, args));
  if (op === "explorerUpsertClaims") return Response.json(await ctx.runMutation(anyApi.explorer.upsertClaims, args));
  if (op === "explorerPruneClaims") return Response.json(await ctx.runMutation(anyApi.explorer.pruneClaims, args));
  if (op === "explorerDecisionHashes") return Response.json(await ctx.runQuery(anyApi.explorer.decisionHashes, args));
  if (op === "explorerUpsertDecisions") return Response.json(await ctx.runMutation(anyApi.explorer.upsertDecisions, args));
  if (op === "explorerPruneDecisions") return Response.json(await ctx.runMutation(anyApi.explorer.pruneDecisions, args));
  if (op === "explorerDecisionCardHashes") return Response.json(await ctx.runQuery(anyApi.explorer.decisionCardHashes, args));
  if (op === "explorerUpsertDecisionCards") return Response.json(await ctx.runMutation(anyApi.explorer.upsertDecisionCards, args));
  if (op === "explorerPruneDecisionCards") return Response.json(await ctx.runMutation(anyApi.explorer.pruneDecisionCards, args));
  if (op === "explorerTrialSpecHashes") return Response.json(await ctx.runQuery(anyApi.explorer.trialSpecHashes, args));
  if (op === "explorerUpsertTrialSpecs") return Response.json(await ctx.runMutation(anyApi.explorer.upsertTrialSpecs, args));
  if (op === "explorerPruneTrialSpecs") return Response.json(await ctx.runMutation(anyApi.explorer.pruneTrialSpecs, args));
  if (op === "explorerSetStats") return Response.json(await ctx.runMutation(anyApi.explorer.setStats, args));
  if (op === "siteHashes") return Response.json(await ctx.runQuery(anyApi.site.siteHashes, args));
  if (op === "siteUpsertBatch") return Response.json(await ctx.runMutation(anyApi.site.siteUpsertBatch, args));
  if (op === "sitePrune") return Response.json(await ctx.runMutation(anyApi.site.sitePrune, args));
  if (["missing","read","status"].includes(op)) return Response.json(await ctx.runQuery(anyApi.mirror[op], args));
  if (!["put","upload","attach","seal"].includes(op)) return new Response(null, {status:400});
  if (op === "put") {
    for (const {digest, body} of args.entries) {
      if (await hash("onco-mirror-v1\n" + body) !== digest) return new Response(null, {status:422});
    }
  }
  return Response.json(await ctx.runMutation(anyApi.mirror[op], args));
})});
router.route({path:"/evidence", method:"POST", handler:evidence});
// Eval writers do not need the mirror credential (which can also promote evidence).
router.route({ path: "/evals", method: "POST", handler: httpAction(async (ctx, request) => {
  const token = process.env.ONCO_EVAL_TOKEN;
  if (!token || token.length < 32 || await hash(request.headers.get("authorization") ?? "") !== await hash("Bearer " + token)) {
    return new Response(null, { status: 401 });
  }
  const { op, args } = await request.json();
  if (["read", "fingerprints", "verifyBlobs"].includes(op)) return Response.json(await ctx.runQuery(anyApi.evals[op], args));
  if (!["put", "register", "record", "exclude", "testRuns", "sources"].includes(op)) return new Response(null, { status: 400 });
  return Response.json(await ctx.runMutation(anyApi.evals[op], args));
}) });
// Public agent endpoint: Explorer reads and session drafts only. See agent.js and docs/ACCESS.md.
router.route({ path: "/mcp", method: "POST", handler: mcp });
router.route({ path: "/mcp", method: "GET", handler: mcpGet });
router.route({ path: "/mcp", method: "OPTIONS", handler: mcpOptions });
// The model-written answer on /ask. Spend cap, visitor limit and kill switch are in writtenAnswer.js.
router.route({ path: "/written-answer", method: "POST", handler: writtenAnswer });
router.route({ path: "/written-answer", method: "GET", handler: writtenAnswerStatus });
router.route({ path: "/written-answer", method: "OPTIONS", handler: writtenAnswerOptions });
export default router;
