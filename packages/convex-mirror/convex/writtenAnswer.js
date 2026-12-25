// The live written answer behind /ask: POST /written-answer, streamed as server-sent events.
//
// A model writes the answer, so four things are settled on the server before it is asked anything: the switch is on,
// the question holds no personal details, this visitor has answers left today, and the month and day have money left.
// Prompts, the pipeline and the citation check live in src/lib/written-answer. See docs/ASK.md.
//
// Convex env vars: WRITTEN_ANSWERS_ENABLED (exactly "on", anything else is off), AI_GATEWAY_API_KEY,
// WRITTEN_ANSWER_MODEL and WRITTEN_ANSWER_GATEWAY_URL (optional). Nothing a visitor types is stored or logged:
// do not add a console call, a table field or a mutation argument that carries the question or the answer.
import Anthropic from "@anthropic-ai/sdk";
import { httpActionGeneric as httpAction, internalMutationGeneric, internalQueryGeneric, makeFunctionReference } from "convex/server";
import { v } from "convex/values";
import { LIVE_DESIGN } from "../../../src/lib/written-answer/generate";
import { checkQuestion, mentionsUrgentSign } from "../../../src/lib/written-answer/intake";
import { admit, dayOf, LIMITS, monthOf, REFUSAL_TEXT, switchedOn, visitorKey } from "../../../src/lib/written-answer/limits";
import { createLiveAsk, LiveError, writeAnswer } from "../../../src/lib/written-answer/live";
import { createSourceReader, politeFetch } from "../../../src/lib/written-answer/sources";

const DEADLINE_MS = 8.5 * 60_000;
const reserveRef = makeFunctionReference("writtenAnswer:reserve");
const settleRef = makeFunctionReference("writtenAnswer:settle");
const spendRef = makeFunctionReference("writtenAnswer:spend");

const enabled = () => switchedOn(process.env.WRITTEN_ANSWERS_ENABLED) && !!process.env.AI_GATEWAY_API_KEY;
const spendRow = (ctx, period) => ctx.db.query("writtenAnswerSpend").withIndex("by_period", q => q.eq("period", period)).unique();
const total = row => (row ? row.settledUsd + row.reservedUsd : 0);

async function add(ctx, period, change) {
  const row = await spendRow(ctx, period);
  const next = { ...(row ?? { period, settledUsd: 0, reservedUsd: 0, answers: 0, failed: 0 }) };
  for (const [k, n] of Object.entries(change)) next[k] = Math.max(0, next[k] + n);
  if (row) await ctx.db.replace(row._id, next);
  else await ctx.db.insert("writtenAnswerSpend", next);
}

/** Holds the money and counts the visit in one transaction, so two requests cannot both take the last of either. */
export const reserve = internalMutationGeneric({
  args: { visitor: v.string() },
  handler: async (ctx, { visitor }) => {
    const now = Date.now();
    const [month, day] = [monthOf(now), dayOf(now)];
    const visit = await ctx.db.query("writtenAnswerVisits").withIndex("by_day_visitor", q => q.eq("day", day).eq("visitor", visitor)).unique();
    const running = await ctx.db.query("writtenAnswerRuns").withIndex("by_startedAt", q => q.gt("startedAt", now - LIMITS.staleMs)).take(LIMITS.running);
    const refusal = admit(enabled(), {
      monthUsd: total(await spendRow(ctx, month)), dayUsd: total(await spendRow(ctx, day)), visitorToday: visit?.count ?? 0, running: running.length,
    });
    if (refusal) return { refusal };
    if (visit) await ctx.db.patch(visit._id, { count: visit.count + 1 });
    else await ctx.db.insert("writtenAnswerVisits", { day, visitor, count: 1 });
    for (const old of await ctx.db.query("writtenAnswerVisits").withIndex("by_day_visitor", q => q.lt("day", day)).take(50)) await ctx.db.delete(old._id);
    await add(ctx, month, { reservedUsd: LIMITS.reserveUsd });
    await add(ctx, day, { reservedUsd: LIMITS.reserveUsd });
    return { run: await ctx.db.insert("writtenAnswerRuns", { month, day, startedAt: now, reservedUsd: LIMITS.reserveUsd }) };
  },
});

/** Swaps the reservation for what was spent, in the month and day the run began. Settling twice does nothing. */
export const settle = internalMutationGeneric({
  args: { run: v.id("writtenAnswerRuns"), usd: v.number(), shown: v.boolean() },
  handler: async (ctx, { run, usd, shown }) => {
    const row = await ctx.db.get(run);
    if (!row) return null;
    const change = { reservedUsd: -row.reservedUsd, settledUsd: Math.max(0, usd), ...(shown ? { answers: 1 } : { failed: 1 }) };
    await add(ctx, row.month, change);
    await add(ctx, row.day, change);
    await ctx.db.delete(run);
    return null;
  },
});

/** For the owner: `npx convex run writtenAnswer:spend`. Internal, so it is not reachable from the site. */
export const spend = internalQueryGeneric({
  args: {},
  handler: async ctx => {
    const now = Date.now();
    const [month, day] = [await spendRow(ctx, monthOf(now)), await spendRow(ctx, dayOf(now))];
    const view = r => r && { period: r.period, settledUsd: r.settledUsd, reservedUsd: r.reservedUsd, answers: r.answers, failed: r.failed, usdPerAnswer: r.answers ? r.settledUsd / r.answers : null };
    return { enabled: enabled(), month: view(month), day: view(day), monthUsd: total(month), dayUsd: total(day) };
  },
});

const ORIGINS = /^(?:https:\/\/onco\.jlast\.io|https:\/\/onco-explorer-[a-z0-9-]+\.vercel\.app|http:\/\/(?:localhost|127\.0\.0\.1):\d+)$/;
const cors = request => {
  const origin = request.headers.get("origin") ?? "";
  return ORIGINS.test(origin)
    ? { "Access-Control-Allow-Origin": origin, "Vary": "Origin", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400" }
    : null;
};
const reply = (headers, status, body) => new Response(JSON.stringify(body), { status, headers: { ...headers, "Content-Type": "application/json", "Cache-Control": "no-store" } });

export const writtenAnswerOptions = httpAction(async (_ctx, request) => new Response(null, { status: cors(request) ? 204 : 403, headers: cors(request) ?? {} }));

/** Whether the page should offer a written answer at all. */
export const writtenAnswerStatus = httpAction(async (ctx, request) => {
  const s = await ctx.runQuery(spendRef, {});
  const refusal = admit(s.enabled, { monthUsd: s.monthUsd, dayUsd: s.dayUsd, visitorToday: 0, running: 0 });
  return reply(cors(request) ?? {}, 200, refusal ? { open: false, message: REFUSAL_TEXT[refusal] } : { open: true });
});

const STEP_TEXT = {
  plan: "Working out what decides this", records: "Reading the papers, trials and labels", write: "Writing a first draft",
  critic: "Checking the draft for mistakes and missing risks", rewrite: "Correcting and shortening it", trim: "Shortening it", repair: "Fixing what the citation check could not confirm",
};
const FAILURE_TEXT = {
  budget: "This question needed more research than one answer is allowed, so it was stopped.",
  refused: "The model declined to answer this question.",
  incomplete: "The answer was not finished, so it is not shown.",
  unavailable: "The answer could not be written this time.",
  blocked: "The answer did not pass the citation check, so it is not shown.",
};

export const writtenAnswer = httpAction(async (ctx, request) => {
  const headers = cors(request);
  if (!headers) return new Response(null, { status: 403 });
  let body;
  try { body = await request.json(); } catch { return reply(headers, 400, { code: "invalid", message: "The question could not be read." }); }
  const asked = checkQuestion(body?.question);
  // Decided by a word list before any model or limit, so a visitor who is turned away still sees the notice.
  const urgent = mentionsUrgentSign(String(body?.question ?? "").slice(0, 5000));
  if (!asked.ok) return reply(headers, 422, { code: asked.code, message: asked.message, urgent });

  if (!enabled()) return reply(headers, 503, { code: "off", message: REFUSAL_TEXT.off, urgent });

  const key = process.env.AI_GATEWAY_API_KEY;
  const { ip } = await ctx.meta.getRequestMetadata();
  // The gateway key keys the hash, so the stored value cannot be matched to an address without it.
  const { refusal, run } = await ctx.runMutation(reserveRef, { visitor: await visitorKey(ip, dayOf(Date.now()), key) });
  if (refusal) return reply(headers, refusal === "off" ? 503 : 429, { code: refusal, message: REFUSAL_TEXT[refusal], urgent });

  const { readable, writable } = new TransformStream();
  const out = writable.getWriter();
  const encoder = new TextEncoder();
  // A closed page must not stop the run from settling.
  const send = (event, data) => out.write(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)).catch(() => {});

  const work = async () => {
    let usd = 0;
    let shown = false;
    const beat = setInterval(() => void send("beat", {}), 15_000);
    try {
      if (urgent) await send("urgent", {});
      const client = new Anthropic({ apiKey: key, baseURL: process.env.WRITTEN_ANSWER_GATEWAY_URL || "https://ai-gateway.vercel.sh", maxRetries: 0, logLevel: "off" });
      const read = createSourceReader(politeFetch);
      const { ask } = createLiveAsk({
        stream: (request, opts) => client.messages.stream(request, opts), model: process.env.WRITTEN_ANSWER_MODEL || "anthropic/claude-opus-5.6",
        read, fetchText: politeFetch, signal: AbortSignal.timeout(DEADLINE_MS), onSpend: n => { usd = n; },
      });
      const onStep = step => void send("step", { text: STEP_TEXT[step] ?? "Working" });
      const answer = await writeAnswer(LIVE_DESIGN, asked.question, { ask, read, fetchText: politeFetch, onStep });
      shown = true;
      await send("answer", answer);
    } catch (e) {
      const code = e instanceof LiveError ? e.code : "unavailable";
      // The error itself can quote the request, so only its kind leaves this function.
      await send("failed", { code, message: FAILURE_TEXT[code] });
    } finally {
      clearInterval(beat);
      await ctx.runMutation(settleRef, { run, usd, shown });
      await out.close().catch(() => {});
    }
  };
  void work();
  return new Response(readable, { headers: { ...headers, "Content-Type": "text/event-stream", "Cache-Control": "no-store" } });
});
