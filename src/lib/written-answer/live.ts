/**
 * Runs one written answer against the paid API. The caller supplies the Anthropic client, so this file is tested
 * without a key. Every call is priced from the usage the API reports; a call that reports none is charged in full.
 */
import { generate, type Ask, type Generated } from "./generate";
import { WORD_LIMIT } from "./prompts";
import { costOf, LIMITS, PRICE, type Usage } from "./limits";
import { READ_PAGE_TOOL, readPage } from "./pages";
import type { FetchText, SourceReader } from "./sources";
import { flagged } from "./verify";
import type { Finding } from "./types";

type Block = { type: string; text?: string; id?: string; name?: string; input?: unknown };
type Message = { content: Block[]; stop_reason: string | null; usage: Usage };
/** The part of `client.messages.stream` used here. */
export type StreamMessage = (body: Record<string, unknown>, opts: { signal?: AbortSignal }) => { finalMessage(): Promise<unknown> };

export class LiveError extends Error {
  constructor(readonly code: "budget" | "refused" | "incomplete" | "unavailable" | "blocked", message: string) { super(message); }
}

const MAX_TOKENS = 9000;
const MAX_TURNS = 9;
const SEARCHES = 5;

/** The most a call could cost: everything sent billed uncached, a full-length reply, every search, and what they bring back. */
export const worstCase = (chars: number, web: boolean) =>
  ((chars / 3) * PRICE.cacheWrite + MAX_TOKENS * PRICE.output + (web ? 60_000 * PRICE.cacheWrite : 0)) / 1e6 + (web ? SEARCHES * PRICE.search : 0);

export function createLiveAsk(o: { stream: StreamMessage; model: string; read: SourceReader; fetchText: FetchText; signal?: AbortSignal; elapsed?: () => number; onSpend?: (usd: number) => void; stopUsd?: number }) {
  const spent = { usd: 0, calls: 0 };
  const charge = (usd: number) => { spent.usd += usd; spent.calls++; o.onSpend?.(spent.usd); };
  const ask: Ask = async ({ system, prompt, web }) => {
    const before = spent.usd, elapsed = o.elapsed ?? (() => 0);
    if (!web && elapsed() > LIMITS.checksMs) throw new LiveError("budget", "No time is left for another check.");
    const messages: { role: "user" | "assistant"; content: unknown }[] = [{ role: "user", content: prompt }];
    const tools = web ? [{ type: "web_search_20250305", name: "web_search", max_uses: SEARCHES }, READ_PAGE_TOOL] : undefined;
    for (let turn = 0; ; turn++) {
      const chars = system.length + JSON.stringify(messages).length, stop = o.stopUsd ?? LIMITS.stopUsd;
      // No money, turns or time left for more research: write from what has been found rather than lose the answer.
      const last = turn >= MAX_TURNS - 2 || (turn > 0 && (spent.usd + worstCase(chars, true) > stop || elapsed() > LIMITS.researchMs));
      const max = worstCase(chars, web && !last);
      if (spent.usd + max > stop) throw new LiveError("budget", "This answer reached its spending limit.");
      let r: Message;
      try {
        r = await o.stream({
          model: o.model, max_tokens: MAX_TOKENS, system, messages, cache_control: { type: "ephemeral" },
          ...(tools && { tools, ...(last && { tool_choice: { type: "none" } }) }),
        }, { signal: o.signal }).finalMessage() as Message;
      } catch (e) {
        // A call that broke off may still be billed.
        charge(max);
        if (o.signal?.aborted) throw new LiveError("budget", "This answer ran out of time.");
        throw e;
      }
      charge(costOf(r.usage) ?? max);
      const finished = r.stop_reason === "end_turn" || r.stop_reason === "stop_sequence";
      if (finished) {
        const text = r.content.filter(b => b.type === "text").map(b => b.text ?? "").join("").trim();
        if (!text) throw new LiveError("incomplete", "The model returned no text.");
        return { text, usd: spent.usd - before };
      }
      if (r.stop_reason === "refusal") throw new LiveError("refused", "The model declined this question.");
      if (!["tool_use", "pause_turn"].includes(r.stop_reason ?? "") || turn >= MAX_TURNS - 1) throw new LiveError("incomplete", "The answer was not finished.");
      messages.push({ role: "assistant", content: r.content });
      if (r.stop_reason === "tool_use") {
        const calls = r.content.filter(b => b.type === "tool_use");
        messages.push({ role: "user", content: await Promise.all(calls.map(async b => ({
          type: "tool_result", tool_use_id: b.id, content: b.name === READ_PAGE_TOOL.name ? await readPage(b.input, o.read, o.fetchText) : "Unknown tool.",
        }))) });
      }
    }
  };
  return { ask, spent };
}

/** What the page receives. The drafts and critiques along the way stay on the server and are dropped with the run. */
export type Reply = { answer: string; findings: Finding[]; studies: Generated["report"]["studies"]; counts: Generated["report"]["counts"]; words: number };

/** Findings that mean a reader could be sent to a study that does not exist, does not match or was withdrawn. */
const FATAL = new Set<Finding["status"]>(["missing-record", "retracted"]);

export function publishable(g: Generated): Reply {
  const bad = flagged(g.report).find(f => FATAL.has(f.status));
  if (bad) throw new LiveError("blocked", "The answer cited a study that could not be confirmed, so it is not shown.");
  if (g.report.words > WORD_LIMIT * 1.15) throw new LiveError("incomplete", "The answer came back too long to show.");
  if (!g.report.studies.length) throw new LiveError("blocked", "The answer cited no study, so it is not shown.");
  return { answer: g.answer, findings: g.report.findings, studies: g.report.studies, counts: g.report.counts, words: g.report.words };
}

export async function writeAnswer(question: string, o: { ask: Ask; read: SourceReader; onStep?: (step: string) => void }): Promise<Reply> {
  const ask: Ask = request => { o.onStep?.(request.step); return o.ask(request); };
  return publishable(await generate({ question, notes: [] }, ask, o.read, { repairs: 1 }));
}
