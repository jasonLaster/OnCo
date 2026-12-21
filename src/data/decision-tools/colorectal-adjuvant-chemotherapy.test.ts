import { describe, expect, it } from "vitest";
import { colorectalAdjuvantChemotherapyCompiledConfig as config } from "@/data/compiled-tools/colorectal-adjuvant-chemotherapy";
import { argumentGraph, decisionModels, namedSlices } from "@/data/reasoning";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { DECISION_TOOLS, HAND_WRITTEN_DECISION_TOOLS, REFERENCE_DECISION_TOOLS, clientTool, decideClient, enumerateAnswers, incomparableShown, toolById, type DecisionTool } from "@/lib/decision-tools";
import { bindingModel, buildCardEvidenceMeta, compiledModelIds, lineageHref, type QuoteRef } from "@/lib/reasoning/decision-compiler";
import { actionEvidenceFailures, inspectToolSafety } from "@/lib/reasoning/eval-v4-tool-safety";
import { buildLineageContext, traceLineage } from "@/lib/reasoning/lineage";
import { lineageCorpus } from "@/lib/reasoning/lineage-export";
import { buildProofBundle, verifyProofBundle } from "@/lib/reasoning/proof";
import { TOOL_ADAPTERS, diffToolAgainst } from "@/lib/reasoning/tool-differential";
import { colorectalAdjuvantChemotherapyTool as reference } from "./colorectal-adjuvant-chemotherapy";

/**
 * THE COLORECTAL ADJUVANT CHEMOTHERAPY AID, COMPILED FROM TWO MODELS: the gate it passes to replace the hand-written aid.
 *
 * src/data/compiled-tools/colorectal-adjuvant-chemotherapy.ts compiles `colon-adjuvant-decision` with
 * `rectal-neoadjuvant-decision` (compiler G4) into an aid served under the hand-written aid's id. This file proves it
 * equal to the hand-written aid on what a reader sees and what the audits read: the cards, their order and their
 * statuses on all 24 combinations of answers, on the server and in the browser; the questions and presentation; every
 * card's words, certainty, claims and papers; a proof that verifies for every card, with no broken hop to a primary
 * source, each option card linking to its own model; and every Eval v4 guard the reference passes.
 *
 * Quote text. Every compiled quote is a line of NG151 as the graph holds it, a run of its words, or the items of one
 * bulleted recommendation printed as a sentence. Where the reference quotes words the graph does not hold, the
 * difference is pinned by card and one-based quote position:
 *
 *  - RESTORED: NG151 1.2.1 and 1.2.7, which the reference shortened. The graph holds them as the live page prints
 *    them, with their "(see ...)" cross-references, and 1.2.1 without the comma the reference added after "palliative
 *    care". Without those, the words are the reference's.
 *  - REPLACED: NG151 1.3.17 on laparoscopic resection, on the stage 1 colon card. No claim of the colorectal slices
 *    holds it, and the NG151 regulatory record lists the claims it may be quoted on (src/data/reasoning/regulatory.ts,
 *    not edited here), so the card quotes, in its place, NG151 1.6.1 on follow-up after curative surgery.
 *  - DROPPED: the three OnCo standard-of-care rows (stage 3 colon, high-risk stage 2, stage 1 and low-risk stage 2).
 *    They are OnCo's own summaries, not a source; nothing is put in their place.
 */

const graph = argumentGraph();
const colon = decisionModels.find(m => m.id === "colon-adjuvant-decision")!;
const rectal = decisionModels.find(m => m.id === "rectal-neoadjuvant-decision")!;
const aid = toolById(reference.id)!;
const answers = enumerateAnswers(reference);
const ids = reference.cards.map(c => c.id);
const colonAdjuvant = namedSlices.find(([name]) => name === "colon-adjuvant")![1];
const rectalNeoadjuvant = namedSlices.find(([name]) => name === "rectal-neoadjuvant")![1];
const consumers = [...colonAdjuvant.consumers, ...rectalNeoadjuvant.consumers].filter(u => u.tool === reference.id);
const consumerClaims = (card: string) => consumers.find(u => u.card === card)!.claims;

const RESTORED: Record<string, number[]> = { "rectal-after-chemoradiotherapy": [2], "stage2-no-recommendation": [1], "follow-up": [2], team: [1] };
const REPLACED: Record<string, number[]> = { "stage1-colon": [1] };
const DROPPED: Record<string, number[]> = { "colon-stage3-capox": [2], "stage2-no-recommendation": [2], "stage1-colon": [2] };

/** A passage without its "(see ...)" cross-references and commas: what the reference kept of a restored line. */
const bare = (s: string) => s.replace(/ \(see [^)]*\)/g, "").replace(/,/g, "");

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

/** The lineage context with this compile in the hand-written aid's place, as the registry serves it. */
const ctx = buildLineageContext(graph, {
  models: decisionModels, tools: DECISION_TOOLS.map((t): DecisionTool => (t.id === aid.id ? aid : t)), corpus: lineageCorpus(), regulatory: REGULATORY_RECORDS,
});

describe("compiled colorectal adjuvant chemotherapy aid against the hand-written reference", () => {
  it("serves one compiled aid from two models in the original slot with the reference's presentation and questions", () => {
    expect(config.status).toBe("served");
    expect(REFERENCE_DECISION_TOOLS).toContain(reference);
    expect(DECISION_TOOLS.filter(t => t.id === reference.id)).toEqual([aid]);
    expect(DECISION_TOOLS.indexOf(aid)).toBe(HAND_WRITTEN_DECISION_TOOLS.indexOf(reference));
    expect(toolById(colon.id)).toBeUndefined();
    // The rectal model has an aid of its own; this one is not it.
    expect(toolById(rectal.id)).not.toBe(aid);
    expect(aid.compiled).toMatchObject({ model: colon.id, space: 24 });
    expect(compiledModelIds(aid.compiled!)).toEqual([colon.id, rectal.id]);
    expect(aid.compiled!.shadow).toBeUndefined();
    // Stage 2, and stage 1 colon cancer, say NICE makes no recommendation: they stand in for the coverage card.
    expect(aid.compiled!.gapCard).toBeUndefined();
    expect(aid.cards.map(c => c.id)).toEqual(ids);
    for (const k of ["cancerId", "entityIds", "title", "short", "lede", "icon", "guideline", "inputs", "questions", "notes", "links", "asOf"] as const)
      expect(aid[k], k).toEqual(reference[k]);
    // Every card quotes NG151; the OnCo rows the reference listed are no longer quoted, so are not listed.
    for (const c of aid.cards) for (const q of c.quotes) expect(q.source, c.id).toEqual(reference.guideline);
    expect(aid.sources).toEqual([reference.guideline]);
    expect(reference.sources.filter(s => s.url !== reference.guideline.url).map(s => s.label)).toEqual([expect.stringMatching(/^OnCo standard-of-care rows/)]);
  });

  it("matches the classic headline, order and statuses on all 24 vectors on the server and in the browser", () => {
    const browser = JSON.parse(JSON.stringify(clientTool(aid))) as ReturnType<typeof clientTool>;
    const table = clientTool(reference);
    expect(browser.logic.kind).toBe("program");
    expect(answers).toHaveLength(24);
    let matched = 0;
    for (const a of answers) {
      const where = JSON.stringify(a);
      const expected = reference.decide(a);
      expect(aid.decide(a), where).toEqual(expected);
      const status = aid.compiled!.status(a);
      const shown = decideClient(browser, a);
      const actual = shown.map(d => [d.card.id, d.status]);
      expect(actual, where).toEqual(expected.map(id => [id, status[id]]));
      expect(actual, where).toEqual(decideClient(table, a).map(d => [d.card.id, d.status]));
      expect(shown.every(d => d.status.eligibility === "applies"), where).toBe(true);
      expect(incomparableShown(browser, shown), where).toEqual([]);
      matched++;
    }
    expect(matched).toBe(24);
    for (const id of ids) expect(aid.decide(aid.compiled!.witnesses[id]), id).toContain(id);
    // Four cards are options, each bound to its home model: the IDEA options for stage 3 colon cancer, NICE's
    // adjuvant offer and the individual review for stage 3 rectal cancer, and the choice of operation at stage 1.
    expect(Object.entries(aid.compiled!.cards!).filter(([, b]) => "option" in b).map(([id, b]) => [id, (b as { option: string }).option, bindingModel(aid.compiled!, id)]))
      .toEqual([
        ["rectal-after-chemoradiotherapy", "rectal-after-crt", rectal.id],
        ["colon-stage3-capox", "opt-colon-capox-3m", colon.id],
        ["rectal-stage3-capox", "rectal-adjuvant", rectal.id],
        ["stage1-rectal", "rectal-early", rectal.id],
      ]);
    expect(aid.compiled!.cards!["colon-stage3-capox"]).toMatchObject({ options: ["opt-colon-capox-3m", "opt-colon-doublet-6m"] });
  });

  it("keeps every card's words and safety annotations, and quotes the graph's words with each difference pinned", () => {
    const kinds: Record<string, Record<string, number[]>> = { restored: {}, replaced: {}, dropped: {} };
    for (const [i, c] of reference.cards.entries()) {
      const compiled = aid.cards[i];
      expect({ ...compiled, quotes: [] }, c.id).toEqual({ ...c, quotes: [] });
      const refs = config.cards!.find(x => x.id === c.id)!.quotes!;
      expect(compiled.quotes, c.id).toHaveLength(refs.length);
      // Every compiled quote is a graph line, a run of one, or the items of one recommendation, all NG151.
      for (const [j, q] of compiled.quotes.entries()) {
        const ref = refs[j], where = `${c.id} quote ${j + 1}`;
        const parts = [ref, ...(ref.join ?? [])].map(line);
        expect(new Set(parts.map(p => p.url)), where).toEqual(new Set([reference.guideline.url]));
        if (ref.excerpt) { expect(parts[0].text, where).toContain(ref.excerpt); expect(q.text, where).toBe(ref.excerpt); }
        else expect(q.text, where).toBe(parts.map(p => p.text).join(ref.joinWith ?? " "));
        expect(q.grade, where).toBeUndefined();
      }
      // The reference's passages in order: each kept word for word, restored, replaced in place, or dropped.
      let k = 0;
      for (const [j, original] of c.quotes.entries()) {
        const n = j + 1, where = `${c.id} quote ${n}`;
        if (RESTORED[c.id]?.includes(n) || REPLACED[c.id]?.includes(n) || DROPPED[c.id]?.includes(n)) {
          expect(graphLines.has(original.text), `${where} has no graph line`).toBe(false);
          expect([...graphLines].some(l => l.includes(original.text)), where).toBe(false);
        }
        if (DROPPED[c.id]?.includes(n)) { (kinds.dropped[c.id] ??= []).push(n); continue; }
        const q = compiled.quotes[k++];
        expect(q.source, where).toEqual(original.source);
        if (q.text === original.text) continue;
        if (bare(q.text) === bare(original.text)) { (kinds.restored[c.id] ??= []).push(n); continue; }
        (kinds.replaced[c.id] ??= []).push(n);
      }
      expect(k, c.id).toBe(compiled.quotes.length);
    }
    expect(kinds).toEqual({ restored: RESTORED, replaced: REPLACED, dropped: DROPPED });
    // 25 reference quotes: 17 word for word, 4 restored to the live page's words, 1 replaced, 3 left out.
    const count = (m: Record<string, number[]>) => Object.values(m).flat().length;
    expect(reference.cards.reduce((n, c) => n + c.quotes.length, 0)).toBe(25);
    expect(aid.cards.reduce((n, c) => n + c.quotes.length, 0)).toBe(22);
    expect([count(RESTORED), count(REPLACED), count(DROPPED)]).toEqual([4, 1, 3]);
    // The replacement is NG151 1.6.1, on follow-up after surgery with curative intent.
    expect(aid.cards.find(c => c.id === "stage1-colon")!.quotes[0].text).toMatch(/^For people who have had potentially curative surgical treatment/);
  });

  it("gives every card the reference's certainty, claims, papers, caveats and trials, and a proof that verifies with no broken hop", () => {
    expect(ctx.tools.find(t => t.id === aid.id)).toBe(aid);
    const before = buildCardEvidenceMeta(graph, reference.id, ids);
    const after = buildCardEvidenceMeta(graph, aid.id, ids, [colon, rectal], aid.compiled!.cards);
    let broken = 0;
    for (const id of ids) {
      const home = bindingModel(aid.compiled!, id);
      expect(after[id], id).toEqual({ ...before[id], lineage: lineageHref(home) });
      expect(after[id].claims.map(c => c.id), id).toEqual(consumerClaims(id));
      const target = { kind: "tool-card" as const, toolId: aid.id, cardId: id };
      const { root, summary } = traceLineage(graph, target, { context: ctx });
      expect((root.data as { model?: string }).model, id).toBe(home);
      broken += summary.broken.length;
      expect(summary.broken, id).toEqual([]);
      expect(summary.reachesPrimary, id).toBe(true);
      const bundle = buildProofBundle(graph, target, ctx);
      expect(verifyProofBundle(bundle, graph, ctx), id).toEqual({ valid: true, errors: [] });
      expect(bundle.claims.map(c => c.id), id).toEqual(expect.arrayContaining(consumerClaims(id)));
    }
    expect(broken).toBe(0);
  });

  it("passes every Eval v4 guard the reference passes and agrees with both models as the reference does", () => {
    const audit = inspectToolSafety(aid);
    expect(audit).toEqual(inspectToolSafety(reference));
    expect(audit.failures).toEqual({ unknown: [], contradictions: [], risk: [], fitness: [], total: [] });
    expect(actionEvidenceFailures(graph, aid)).toEqual(actionEvidenceFailures(graph, reference));
    expect(actionEvidenceFailures(graph, aid).failed).toEqual([]);
    const diff = (tool: DecisionTool) => diffToolAgainst({ graph, tool, models: decisionModels, adapter: TOOL_ADAPTERS[reference.id]! });
    const a = diff(aid), b = diff(reference);
    expect(a.vectors).toBe(24);
    expect(a.mismatches).toEqual([]);
    expect({ vectors: a.vectors, raw: a.raw, coverage: a.coverage }).toEqual({ vectors: b.vectors, raw: b.raw, coverage: b.coverage });
  });
});
