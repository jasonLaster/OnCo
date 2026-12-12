import { analyseQuestion } from "@/lib/ask-intent";
import type { AskIndex } from "@/lib/ask-index";
import type { AskResult } from "@/lib/ask-pipeline";
import { loadReasoningAskIndex, loadReasoningAskIndexFor, type ReasoningAskIndex } from "@/lib/ask-reasoning";

/**
 * WHICH PART OF THE REASONING INDEX A QUESTION ON /ask/ DOWNLOADS.
 *
 * The whole index (/api/v1/ask-reasoning.json) is over a megabyte, and a question is answered from one or two cancers of
 * it. The build also cuts it by cancer (scripts/build-ask-reasoning.ts): a manifest of lookup terms and the map to the
 * shards, and one file per cancer. `loadReasoningAskIndexFor` (src/lib/ask-reasoning.ts) reads the manifest once and
 * fetches only the shards a question can be answered from; ask-reasoning.test.ts proves the card from those shards is
 * the card the whole index gives, for the questions and the records the pipeline itself resolves. This module feeds it
 * the same records the pipeline will (`namedRecordIds`), and falls back to the whole index when the shards are not served.
 *
 * One case the question alone cannot settle: the pipeline also gives a trial the answer is about its latest data cut, and
 * that trial may be one search found rather than one the question named. `shardsMissedBy` names such trials after the
 * answer, so the caller fetches their shards and answers again with the fuller index.
 */

export type ReasoningLoaders = {
  sharded: (question: string, namedIds: readonly string[]) => Promise<ReasoningAskIndex | null>;
  whole: () => Promise<ReasoningAskIndex | null>;
};

const LOADERS: ReasoningLoaders = { sharded: loadReasoningAskIndexFor, whole: loadReasoningAskIndex };

/** The records the question itself names, as `answerQuestion` reads them, plus a record the reader pinned. */
export function namedRecordIds(question: string, index: AskIndex, pin?: string): string[] {
  const named = analyseQuestion(question, index).entities.filter((r) => r.strong).map((r) => r.entry.id);
  return [...new Set(pin ? [...named, pin] : named)];
}

/** The reasoning index a question needs: its cancer shards when they are served, otherwise the whole index. */
export async function reasoningForQuestion(question: string, namedIds: readonly string[], loaders: ReasoningLoaders = LOADERS): Promise<ReasoningAskIndex | null> {
  return (await loaders.sharded(question, namedIds)) ?? loaders.whole();
}

/** Reads the manifest early, beside the other indexes, so the shards are one request away when the question is read. */
export function warmReasoningManifest(loaders: ReasoningLoaders = LOADERS): Promise<unknown> {
  return loaders.sharded("", []).catch(() => null);
}

/**
 * Answer a question with the reasoning shards it needs: read the named records, load their shards (or the whole index),
 * answer, and answer once more with the shards of any trial the answer turned out to be about that the first index did
 * not hold. `run` is `answerQuestion` with the caller's other dependencies; `stale` stops the work when the reader has
 * asked something else meanwhile, and the result is then null.
 */
export async function answerWithReasoningShards(
  question: string, index: AskIndex, pin: string | undefined, run: (reasoning: ReasoningAskIndex | null) => Promise<AskResult>,
  opts: { loaders?: ReasoningLoaders; stale?: () => boolean } = {},
): Promise<AskResult | null> {
  const { loaders = LOADERS, stale = () => false } = opts;
  const named = namedRecordIds(question, index, pin);
  const reasoning = await reasoningForQuestion(question, named, loaders);
  if (stale()) return null;
  const result = await run(reasoning);
  const missed = reasoning ? shardsMissedBy(result, reasoning) : [];
  if (!missed.length || stale()) return stale() ? null : result;
  const fuller = await reasoningForQuestion(question, [...named, ...missed], loaders);
  if (stale()) return null;
  return fuller && fuller !== reasoning ? run(fuller) : result;
}

/**
 * The trials an answer is about that the index it was given has no latest cut for. Empty when the index is the whole
 * one, or holds every one of them; otherwise the caller loads the shards that hold them and answers again.
 */
export function shardsMissedBy(result: AskResult, held: ReasoningAskIndex): string[] {
  return result.entities.filter((e) => e.kind === "trial" && !held.outcomes?.[e.id]).map((e) => e.id);
}
