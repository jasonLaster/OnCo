/**
 * Server-side harness for Ask OnCo: the same pipeline the browser runs, fed from the graph instead of
 * fetched JSON. Used by the vitest floors and scripts/benchmark-ask.ts. Imports the corpus, so never
 * import it from a client component.
 */
import MiniSearch from "minisearch";
import { graph } from "./graph";
import { routeFor } from "./kinds";
import { searchDocs, type SearchDoc } from "./search-index";
import { SEARCH_INDEX_OPTIONS } from "./search-rank";
import { askLexical } from "./search-client";
import { buildSemanticIndex, semanticSearch } from "./semantic";
import { semanticDocs } from "./semantic-docs";
import { buildAskIndex } from "./ask-index-build";
import { answerQuestion, type AskDeps, type AskResult } from "./ask-pipeline";
import type { AskEntity, AskEntityRecord, Neighbour } from "./ask-compose";
import type { AskIndex } from "./ask-index";
import type { ReasoningAskIndex } from "./ask-reasoning";
import type { Region } from "@/data/regional-approvals";

export type AskHarness = {
  index: AskIndex;
  deps: AskDeps;
  /** The record loader, also handy for tests. */
  load: (id: string) => AskEntityRecord | null;
  /** `reasoning: true` attaches the structured reasoning card (see `reasoning()`); the default answers exactly as before. */
  ask: (question: string, region?: Region, opts?: { usePairs?: boolean; reasoning?: boolean }) => Promise<AskResult>;
  /**
   * The reasoning index built from the argument graph, on first use. Loaded with `import()` so that a floor which never
   * asks for reasoning does not parse sixteen slices of argument data.
   */
  reasoning: () => Promise<ReasoningAskIndex>;
  /** Plain retrieval (word plus concept, fused) as the old extractive path used it. */
  lexical: (q: string, k: number) => string[];
  concept: (q: string, k: number) => string[];
};

let cached: AskHarness | null = null;

export function askHarness(): AskHarness {
  if (cached) return cached;
  const g = graph();
  // The browser's own index build (search-rank.ts), so the harness ranks exactly as /ask/ does.
  const ms = new MiniSearch<SearchDoc>(SEARCH_INDEX_OPTIONS);
  ms.addAll(searchDocs());
  const sem = buildSemanticIndex(semanticDocs());
  const index = buildAskIndex();
  const load = (id: string): AskEntityRecord | null => {
    const e = g.get(id);
    if (!e) return null;
    const neighbours: Record<string, Neighbour[]> = {};
    for (const [k, list] of g.neighbours(id)) neighbours[k] = list.map((x) => ({ id: x.id, kind: x.kind, name: x.name, route: routeFor(x) }));
    return { entity: e as unknown as AskEntity, route: routeFor(e), neighbours };
  };
  const lexical = (q: string, k: number) => askLexical(ms, q, k);
  const concept = (q: string, k: number) => semanticSearch(sem, q, k).map((h) => h.id);
  const deps: AskDeps = { index, lexical, concept, load: async (id) => load(id) };
  let reasoningIndex: Promise<ReasoningAskIndex> | undefined;
  const reasoning = () => (reasoningIndex ??= (async () => {
    const [{ argumentGraph, decisionModels }, { buildReasoningAskIndex }] = await Promise.all([import("@/data/reasoning"), import("./reasoning/ask-reasoning-build")]);
    return buildReasoningAskIndex(argumentGraph(), decisionModels, g as unknown as Parameters<typeof buildReasoningAskIndex>[2]);
  })());
  cached = {
    index, deps, load, lexical, concept, reasoning,
    ask: async (question, region, opts) => {
      const { reasoning: withReasoning, ...rest } = opts ?? {};
      return answerQuestion(question, { ...deps, region, ...rest, ...(withReasoning ? { reasoning: await reasoning() } : {}) });
    },
  };
  return cached;
}
