import { describe, expect, it } from "vitest";
import { incidentalGallbladderCompiledConfig as config } from "@/data/compiled-tools/incidental-gallbladder-cancer";
import { argumentGraph, decisionModels, namedSlices } from "@/data/reasoning";
const incidentalGallbladder = namedSlices.find(([name]) => name === "incidental-gallbladder")![1];
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { DECISION_TOOLS, HAND_WRITTEN_DECISION_TOOLS, REFERENCE_DECISION_TOOLS, clientTool, decideClient, enumerateAnswers, incomparableShown, toolById, type DecisionTool } from "@/lib/decision-tools";
import { buildCardEvidenceMeta, lineageHref, type QuoteRef } from "@/lib/reasoning/decision-compiler";
import { actionEvidenceFailures, inspectToolSafety } from "@/lib/reasoning/eval-v4-tool-safety";
import { buildLineageContext, traceLineage } from "@/lib/reasoning/lineage";
import { lineageCorpus } from "@/lib/reasoning/lineage-export";
import { buildProofBundle, verifyProofBundle } from "@/lib/reasoning/proof";
import { TOOL_ADAPTERS, diffToolAgainst } from "@/lib/reasoning/tool-differential";
import { incidentalGallbladderCancerTool as reference } from "./incidental-gallbladder-cancer";

/**
 * THE INCIDENTAL GALLBLADDER CANCER AID, COMPILED: the gate it passes to replace the hand-written aid.
 *
 * src/data/compiled-tools/incidental-gallbladder-cancer.ts compiles `incidental-gallbladder-decision` into an aid under
 * the hand-written aid's id. It is in shadow: proved here, not yet registered. This file proves it equal to the
 * hand-written aid on what a reader sees and what the audits read: the cards, their order and their statuses on all
 * 180 combinations of answers, on the server and in the browser; the questions and presentation; every card's words,
 * certainty, claims and papers; a proof that verifies for every card, with no broken hop to a primary source; and
 * every Eval v4 guard the reference passes.
 *
 * Quote text. Every compiled quote is the graph's words: a line, a run of a line's words (`excerpt`) or two lines of
 * one paper read on as one passage (`join`), cited under the reference's label where the paper is the same. Where the
 * reference quotes words the graph does not hold, the difference is pinned by card and one-based quote position:
 *
 *  - REPLACED: three OnCo standard-of-care rows (T1a, T1b to T3, after resection) and two OnCo paper-record summaries
 *    (Kim 2018, Selvakumar 2026). The compiled card quotes, in the same place, a guideline line or the paper's own
 *    abstract sentence from the graph. Three more are the same abstract sentences in the publisher's typography: the
 *    graph keeps the thin spaces of "P = .03" (Ethun) and "15 months" (CAPBIL) that the reference wrote as ordinary
 *    spaces (timing 1, adjuvant 3, and the two CAPBIL sentences of uk-pathway 1).
 *  - DROPPED: the conclusion of the Ethun abstract and the Søreide note on adjuvant use, which the graph holds only as
 *    a defeater's quote, not as a claim's evidence. Nothing is put in their place.
 */

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === "incidental-gallbladder-decision")!;
const aid = toolById(reference.id)!;
const answers = enumerateAnswers(reference);
const ids = reference.cards.map(c => c.id);
const consumerClaims = (card: string) => incidentalGallbladder.consumers.find(u => u.card === card)!.claims;

const REPLACED: Record<string, number[]> = { "no-further-surgery": [2], "re-resection": [3], "t1b-debate": [2], timing: [1, 3], adjuvant: [1, 3], "uk-pathway": [1] };
const DROPPED: Record<string, number[]> = { timing: [2], adjuvant: [5] };

// Read the graph independently: the text and the source of each quoted line.
function line(ref: QuoteRef) {
  const e = graph.claims.get(ref.claim)!.evidence[ref.line ?? 0];
  const result = e.result ? graph.results.get(e.result) : undefined;
  const text = (e.quote ?? result!.result.source).text;
  const url = e.quote?.url ?? `https://pubmed.ncbi.nlm.nih.gov/${result!.pmid}/`;
  return { text, url, label: e.quote?.label };
}
const graphLines = new Set([...graph.claims.values()].flatMap(c => c.evidence.flatMap(e => {
  const text = e.quote?.text ?? (e.result ? graph.results.get(e.result)?.result.source.text : undefined);
  return text ? [text] : [];
})));

/** The lineage context with this compile in the hand-written aid's place, as the registry would serve it. */
const ctx = buildLineageContext(graph, {
  models: decisionModels, tools: DECISION_TOOLS.map((t): DecisionTool => (t.id === aid.id ? aid : t)), corpus: lineageCorpus(), regulatory: REGULATORY_RECORDS,
});

describe("compiled incidental gallbladder cancer aid against the hand-written reference", () => {
  it("serves one compiled aid in the original slot with the reference's presentation and questions", () => {
    expect(config.status).toBe("served");
    expect(REFERENCE_DECISION_TOOLS).toContain(reference);
    expect(DECISION_TOOLS.filter(t => t.id === reference.id)).toEqual([aid]);
    expect(DECISION_TOOLS.indexOf(aid)).toBe(HAND_WRITTEN_DECISION_TOOLS.indexOf(reference));
    expect(toolById(model.id)).toBeUndefined();
    expect(aid.id).toBe(reference.id);
    expect(aid.compiled).toMatchObject({ model: model.id, space: 180 });
    expect(aid.compiled!.shadow).toBeUndefined();
    expect(aid.compiled!.gapCard).toBeUndefined();
    expect(aid.cards.map(c => c.id)).toEqual(ids);
    for (const k of ["cancerId", "entityIds", "title", "short", "lede", "icon", "guideline", "inputs", "questions", "links", "asOf"] as const)
      expect(aid[k], k).toEqual(reference[k]);
    // The care rows are no longer quoted, so the note about them keeps only its first clause.
    expect(aid.notes.slice(0, 2)).toEqual(reference.notes.slice(0, 2));
    expect(reference.notes[2].startsWith(aid.notes[2].replace(/\.$/, ";"))).toBe(true);
    // Every source the cards quote is listed; the OnCo rows and paper records are not, since no card quotes them.
    for (const c of aid.cards) for (const q of c.quotes) expect(aid.sources.map(s => s.url), c.id).toContain(q.source.url);
    expect(aid.sources.filter(s => /^OnCo /.test(s.label))).toEqual([]);
  });

  it("matches the classic headline, order and statuses on all 180 vectors on the server and in the browser", () => {
    const browser = JSON.parse(JSON.stringify(clientTool(aid))) as ReturnType<typeof clientTool>;
    const table = clientTool(reference);
    expect(browser.logic.kind).toBe("program");
    expect(answers).toHaveLength(180);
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
    // Two cards are the model's options: staging for T1b to T3, the UK pathway for every reader.
    expect(Object.entries(aid.compiled!.cards!).filter(([, b]) => "option" in b).map(([id, b]) => [id, (b as { option: string }).option]))
      .toEqual([["staging", "stage"], ["uk-pathway", "review"]]);
  });

  it("keeps every card's words and safety annotations, and quotes the graph's words with each difference pinned", () => {
    const kinds: Record<string, Record<string, number[]>> = { replaced: {}, dropped: {} };
    for (const [i, c] of reference.cards.entries()) {
      const compiled = aid.cards[i];
      expect({ ...compiled, quotes: [] }, c.id).toEqual({ ...c, quotes: [] });
      const refs = config.cards!.find(x => x.id === c.id)!.quotes!;
      expect(compiled.quotes, c.id).toHaveLength(refs.length);
      // Every compiled quote is a graph line, a run of one, or two lines of one paper, under the aid's name for its source.
      for (const [j, q] of compiled.quotes.entries()) {
        const ref = refs[j], where = `${c.id} quote ${j + 1}`;
        const parts = [ref, ...(ref.join ?? [])].map(line);
        expect(new Set(parts.map(p => p.url)).size, where).toBe(1);
        if (ref.excerpt) { expect(parts[0].text, where).toContain(ref.excerpt); expect(q.text, where).toBe(ref.excerpt); }
        else expect(q.text, where).toBe(parts.map(p => p.text).join(ref.joinWith ?? " "));
        expect(q.source, where).toEqual(config.citeAs![parts[0].url] ?? { label: parts[0].label, url: parts[0].url });
        expect(q.grade, where).toBeUndefined();
      }
      // The reference's passages in order: each kept word for word under the same source, replaced in place, or dropped.
      let k = 0;
      for (const [j, original] of c.quotes.entries()) {
        const n = j + 1;
        if (DROPPED[c.id]?.includes(n) || REPLACED[c.id]?.includes(n)) {
          expect(graphLines.has(original.text), `${c.id} quote ${n} has no graph line`).toBe(false);
          expect([...graphLines].some(l => l.includes(original.text)), `${c.id} quote ${n}`).toBe(false);
        }
        if (DROPPED[c.id]?.includes(n)) { (kinds.dropped[c.id] ??= []).push(n); continue; }
        const q = compiled.quotes[k++];
        if (q.text === original.text) { expect(q.source, `${c.id} quote ${n}`).toEqual(original.source); continue; }
        (kinds.replaced[c.id] ??= []).push(n);
      }
      expect(k, c.id).toBe(compiled.quotes.length);
    }
    expect(kinds).toEqual({ replaced: REPLACED, dropped: DROPPED });
    // 41 reference quotes: 31 word for word, 8 replaced by graph lines, 2 left out.
    const count = (m: Record<string, number[]>) => Object.values(m).flat().length;
    expect(reference.cards.reduce((n, c) => n + c.quotes.length, 0)).toBe(41);
    expect(aid.cards.reduce((n, c) => n + c.quotes.length, 0)).toBe(39);
    expect([count(REPLACED), count(DROPPED)]).toEqual([8, 2]);
  });

  it("gives every card the reference's certainty, claims, papers, caveats and trials, and a proof that verifies with no broken hop", () => {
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

  it("passes every Eval v4 guard the reference passes and agrees with the model as the reference does", () => {
    const audit = inspectToolSafety(aid);
    expect(audit).toEqual(inspectToolSafety(reference));
    expect(audit.failures).toEqual({ unknown: [], contradictions: [], risk: [], fitness: [], total: [] });
    expect(actionEvidenceFailures(graph, aid)).toEqual(actionEvidenceFailures(graph, reference));
    expect(actionEvidenceFailures(graph, aid).failed).toEqual([]);
    const diff = (tool: DecisionTool) => diffToolAgainst({ graph, tool, models: decisionModels, adapter: TOOL_ADAPTERS[reference.id]! });
    const a = diff(aid), b = diff(reference);
    expect(a.vectors).toBe(180);
    expect(a.mismatches).toEqual([]);
    expect({ vectors: a.vectors, raw: a.raw, coverage: a.coverage }).toEqual({ vectors: b.vectors, raw: b.raw, coverage: b.coverage });
  });
});
