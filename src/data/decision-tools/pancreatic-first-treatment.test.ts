import { describe, expect, it } from "vitest";
import { pancreaticFirstTreatmentCompiledConfig as config } from "@/data/compiled-tools/pancreatic-first-treatment";
import { argumentGraph, decisionModels, namedSlices } from "@/data/reasoning";
const pancreaticFirst = namedSlices.find(([name]) => name === "pancreatic-first")![1];
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { DECISION_TOOLS, HAND_WRITTEN_DECISION_TOOLS, REFERENCE_DECISION_TOOLS, clientTool, decideClient, enumerateAnswers, incomparableShown, toolById } from "@/lib/decision-tools";
import { buildCardEvidenceMeta, lineageHref, type QuoteRef } from "@/lib/reasoning/decision-compiler";
import { actionEvidenceFailures, inspectToolSafety } from "@/lib/reasoning/eval-v4-tool-safety";
import { buildLineageContext, traceLineage } from "@/lib/reasoning/lineage";
import { lineageCorpus } from "@/lib/reasoning/lineage-export";
import { buildProofBundle, verifyProofBundle } from "@/lib/reasoning/proof";
import { TOOL_ADAPTERS, diffToolAgainst } from "@/lib/reasoning/tool-differential";
import { pancreaticFirstTreatmentTool as reference } from "./pancreatic-first-treatment";

/**
 * THE PANCREATIC FIRST-TREATMENT AID, COMPILED: the gate it passes to replace the hand-written aid.
 *
 * src/data/compiled-tools/pancreatic-first-treatment.ts compiles `pancreatic-first-decision` into an aid under the
 * hand-written aid's id, served in its place. This file proves it equal to the hand-written aid on what a reader sees
 * and what the audits read: the cards, their order and their statuses on all 24 combinations of answers, on the server
 * and in the browser; the questions and presentation; every card's words, certainty, claims and papers; a proof that
 * verifies for every card, with no broken hop to a primary source; and every Eval v4 guard the reference passes.
 *
 * Quote text is the graph's, line for line, under the source the graph names. The hand-written passages the graph
 * does not hold word for word (the OnCo summary rows, and abridged guideline text) are pinned card by card in
 * src/lib/reasoning/decision-compiler-batch2-more.test.ts.
 */

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === "pancreatic-first-decision")!;
const aid = toolById(reference.id)!;
const answers = enumerateAnswers(reference);
const ids = reference.cards.map(c => c.id);
const consumerClaims = (card: string) => pancreaticFirst.consumers.find(u => u.card === card)!.claims;

// Read the graph independently: the text and the source of each quoted line.
function line(ref: QuoteRef) {
  const e = graph.claims.get(ref.claim)!.evidence[ref.line ?? 0];
  const result = e.result ? graph.results.get(e.result) : undefined;
  const source = e.quote ?? result!.result.source;
  const url = e.quote?.url ?? (result!.result.source.url?.startsWith("https://") ? result!.result.source.url : `https://pubmed.ncbi.nlm.nih.gov/${result!.pmid}/`);
  return { text: source.text, url };
}

describe("compiled pancreatic first-treatment aid against the hand-written reference", () => {
  it("serves one compiled aid in the original slot with the same presentation and inputs", () => {
    expect(config.status).toBe("served");
    expect(REFERENCE_DECISION_TOOLS).toContain(reference);
    expect(DECISION_TOOLS.filter(t => t.id === reference.id)).toEqual([aid]);
    expect(DECISION_TOOLS.indexOf(aid)).toBe(HAND_WRITTEN_DECISION_TOOLS.indexOf(reference));
    expect(toolById(model.id)).toBeUndefined();
    expect(aid.compiled).toMatchObject({ model: model.id, space: 24 });
    expect(aid.compiled!.shadow).toBeUndefined();
    expect(aid.compiled!.gapCard).toBeUndefined();
    expect(aid.cards.map(c => c.id)).toEqual(ids);
    for (const k of ["cancerId", "entityIds", "title", "short", "lede", "icon", "guideline", "inputs", "questions", "notes", "links", "asOf"] as const)
      expect(aid[k], k).toEqual(reference[k]);
  });

  it("matches the classic headline, order and statuses on all 24 vectors on the server and in the browser", () => {
    const browser = JSON.parse(JSON.stringify(clientTool(aid))) as ReturnType<typeof clientTool>;
    const table = clientTool(reference);
    expect(browser.logic.kind).toBe("program");
    expect(answers).toHaveLength(24);
    for (const a of answers) {
      const where = JSON.stringify(a);
      const expected = reference.decide(a);
      expect(aid.decide(a), where).toEqual(expected);
      const status = aid.compiled!.status(a);
      const shown = decideClient(browser, a);
      const actual = shown.map(d => [d.card.id, d.status]);
      expect(actual, where).toEqual(expected.map(id => [id, status[id]]));
      expect(actual, where).toEqual(decideClient(table, a).map(d => [d.card.id, d.status]));
      expect(incomparableShown(browser, shown), where).toEqual([]);
    }
    for (const id of ids) expect(aid.decide(aid.compiled!.witnesses[id]), id).toContain(id);
  });

  it("keeps every card's wording and safety annotations, with each quotation a verbatim graph line under its own source", () => {
    expect(ids).toHaveLength(17);
    for (const [i, c] of reference.cards.entries()) {
      const compiled = aid.cards[i];
      expect({ ...compiled, quotes: [] }, c.id).toEqual({ ...c, quotes: [] });
      const refs = config.cards!.find(x => x.id === c.id)!.quotes!;
      expect(compiled.quotes, c.id).toHaveLength(refs.length);
      for (const [j, q] of compiled.quotes.entries()) {
        const where = `${c.id} quote ${j + 1}`;
        const expected = line(refs[j]);
        expect(q.text, where).toBe(expected.text);
        expect(q.source.url, where).toBe(expected.url);
        expect(q.source.url, where).toMatch(/^https:\/\//);
      }
    }
  });

  it("gives every card the reference's certainty, claims, papers, caveats and trials, and a proof that verifies with no broken hop", () => {
    const ctx = buildLineageContext(graph, { models: decisionModels, tools: DECISION_TOOLS, corpus: lineageCorpus(), regulatory: REGULATORY_RECORDS });
    expect(ctx.tools.find(t => t.id === aid.id)).toBe(aid);
    const before = buildCardEvidenceMeta(graph, reference.id, ids);
    const after = buildCardEvidenceMeta(graph, aid.id, ids, model, aid.compiled!.cards);
    for (const id of ids) {
      expect(after[id], id).toEqual({ ...before[id], lineage: lineageHref(model.id) });
      expect(after[id].claims.map(c => c.id), id).toEqual(consumerClaims(id));
      const target = { kind: "tool-card" as const, toolId: aid.id, cardId: id };
      const { summary } = traceLineage(graph, target, { context: ctx });
      expect(summary.broken, id).toEqual([]);
      expect(summary.reachesPrimary, id).toBe(true);
      const bundle = buildProofBundle(graph, target, ctx);
      expect(verifyProofBundle(bundle, graph, ctx), id).toEqual({ valid: true, errors: [] });
      expect(bundle.claims.map(c => c.id), id).toEqual(expect.arrayContaining(consumerClaims(id)));
    }
  });

  it("passes the safety, action evidence and model differential checks exactly as the reference does", () => {
    const audit = inspectToolSafety(aid);
    expect(audit).toEqual(inspectToolSafety(reference));
    expect(audit.failures).toEqual({ unknown: [], contradictions: [], risk: [], fitness: [], total: [] });
    expect(actionEvidenceFailures(graph, aid)).toEqual({ checked: 2, failed: [] });
    expect(actionEvidenceFailures(graph, aid)).toEqual(actionEvidenceFailures(graph, reference));
    const diff = diffToolAgainst({ graph, tool: aid, models: decisionModels, adapter: TOOL_ADAPTERS[aid.id]! });
    expect(diff.vectors).toBe(24);
    expect(diff.mismatches).toEqual([]);
  });
});
