import { beforeAll, describe, expect, it } from "vitest";
import { askHarness } from "@/lib/ask-harness";
import { answerQuestion } from "@/lib/ask-pipeline";
import { mergeReasoningShards, selectReasoningShards, type ReasoningAskIndex } from "@/lib/ask-reasoning";
import { splitReasoningIndex } from "@/lib/reasoning/ask-reasoning-build";
import { answerWithReasoningShards, reasoningForQuestion, type ReasoningLoaders } from "./AskReasoningShards";

/**
 * /ask/ reads the reasoning index cut by cancer, not the whole of it. The promise: every answer carries the reasoning
 * card the whole index gives, and a question downloads only the shards it names. Measured here on the curated questions
 * and on questions about trials and drugs, through the pipeline /ask/ runs.
 */

const h = askHarness();
let whole: ReasoningAskIndex;
let loaders: ReasoningLoaders;
const fetched: string[][] = [];

beforeAll(async () => {
  whole = { ...(await h.reasoning()), built: "2026-12-11T00:00:00.000Z" };
  const { manifest, shards } = splitReasoningIndex(whole);
  const merged = new Map<string, ReasoningAskIndex>();
  loaders = {
    // As loadReasoningAskIndexFor does: one merged index per set of shards, the same object for the same set.
    sharded: async (q, ids) => {
      const wanted = selectReasoningShards(q, ids, manifest);
      fetched.push(wanted);
      const key = wanted.join(",");
      if (!merged.has(key)) merged.set(key, mergeReasoningShards(manifest, wanted.map((c) => shards[c])));
      return merged.get(key)!;
    },
    whole: async () => whole,
  };
}, 300_000);

describe("Ask: the reasoning index by cancer shard", () => {
  it("falls back to the whole index when the shards are not served, and never fetches it otherwise", async () => {
    let wholeCalls = 0;
    const absent: ReasoningLoaders = { sharded: async () => null, whole: async () => { wholeCalls++; return whole; } };
    expect(await reasoningForQuestion("NADINA melanoma", [], absent)).toBe(whole);
    expect(wholeCalls).toBe(1);
    const served: ReasoningLoaders = { sharded: loaders.sharded, whole: async () => { throw new Error("the whole index was fetched"); } };
    expect(await reasoningForQuestion("NADINA melanoma", [], served)).not.toBe(whole);
  });

  it("gives every answer the card the whole index gives, from the shards the question names", async () => {
    const curated = [...new Set(h.index.pairs.map((p) => p.q))].filter((_, i) => i % 12 === 0);
    const questions = [
      ...curated,
      "T-DXd vs T-DM1 in HER2 breast cancer", "OlympiA overall survival", "KATHERINE T-DM1", "CHAARTED overall survival",
      "NADINA melanoma", "lorlatinib or alectinib in ALK NSCLC", "Does CAR-T improve survival in relapsed DLBCL?",
      "What did KEYNOTE-048 show?", "durvalumab in biliary tract cancer", "atezolizumab and bevacizumab in liver cancer",
      "What did RUBY show in endometrial cancer?", "zolbetuximab in gastric cancer",
    ];
    fetched.length = 0;
    for (const q of questions) {
      const expected = await answerQuestion(q, { ...h.deps, reasoning: whole });
      const got = await answerWithReasoningShards(q, h.index, undefined, (reasoning) => answerQuestion(q, { ...h.deps, reasoning: reasoning ?? undefined }), { loaders });
      expect(got?.reasoning, q).toEqual(expected.reasoning);
    }
    // Most questions read a shard or two, never every cancer.
    const all = Object.keys(splitReasoningIndex(whole).shards).length;
    expect(fetched.filter((w) => w.length <= 2).length).toBeGreaterThan(fetched.length * 0.8);
    expect(fetched.every((w) => w.length < all)).toBe(true);
  }, 600_000);
});
