import { describe, expect, it } from "vitest";
import { lungEarlyStageCompiledConfig as config } from "@/data/compiled-tools/lung-early-stage";
import { argumentGraph, decisionModels, namedSlices } from "@/data/reasoning";
const nsclcEarlyLocal = namedSlices.find(([name]) => name === "nsclc-early-local")![1];
const nsclcResected = namedSlices.find(([name]) => name === "nsclc-resected")![1];
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { DECISION_TOOLS, HAND_WRITTEN_DECISION_TOOLS, REFERENCE_DECISION_TOOLS, clientTool, decideClient, enumerateAnswers, incomparableShown, toolById, type DecisionTool } from "@/lib/decision-tools";
import { bindingModel, buildCardEvidenceMeta, compiledModelIds, lineageHref, type QuoteRef } from "@/lib/reasoning/decision-compiler";
import { actionEvidenceFailures, inspectToolSafety } from "@/lib/reasoning/eval-v4-tool-safety";
import { buildLineageContext, traceLineage } from "@/lib/reasoning/lineage";
import { lineageCorpus } from "@/lib/reasoning/lineage-export";
import { buildProofBundle, verifyProofBundle } from "@/lib/reasoning/proof";
import { TOOL_ADAPTERS, diffToolAgainst } from "@/lib/reasoning/tool-differential";
import { lungEarlyStageTool as reference } from "./lung-early-stage";

/**
 * THE EARLY LUNG CANCER AID, COMPILED FROM THREE MODELS: the gate it passes to replace the hand-written aid.
 *
 * src/data/compiled-tools/lung-early-stage.ts compiles `nsclc-early-local-decision` with
 * `nsclc-resected-adjuvant-decision` and `nsclc-stage3-decision` (compiler G4) into an aid served under the hand-written
 * aid's id. This file proves it equal to the hand-written aid on what a reader sees and what the audits read: the cards,
 * their order and their statuses on all 18 combinations of answers, on the server and in the browser; the questions
 * and presentation; every card's words, certainty, claims and papers; a proof that verifies for every card, with no
 * broken hop to a primary source, each option card linking to its own model; and every Eval v4 guard the reference
 * passes.
 *
 * Quote text. Every compiled quote is a line of NICE NG122 as the graph holds it. Where it differs from the reference,
 * the difference is NICE's typography, pinned by card and one-based quote position (FOLDED): the diagnosis chapter
 * prints PET-CT with non-breaking hyphens, and the management chapter's subscript in VO2 leaves a space ("VO 2 max").
 *
 * Sources. The aid lists the reference's two NG122 chapters, then the chapter on clinical nurse specialists, which the
 * reference quotes on its last card without listing it.
 */

const graph = argumentGraph();
const local = decisionModels.find(m => m.id === "nsclc-early-local-decision")!;
const resected = decisionModels.find(m => m.id === "nsclc-resected-adjuvant-decision")!;
const stage3 = decisionModels.find(m => m.id === "nsclc-stage3-decision")!;
const aid = toolById(reference.id)!;
const answers = enumerateAnswers(reference);
const ids = reference.cards.map(c => c.id);
// In the registry's order: the local slice, then the resection slice.
const consumers = [...nsclcEarlyLocal.consumers, ...nsclcResected.consumers].filter(u => u.tool === reference.id);
const consumerClaims = (card: string) => [...new Set(consumers.filter(u => u.card === card).flatMap(u => u.claims))];
const NURSES = "https://www.nice.org.uk/guidance/ng122/chapter/Support-from-clinical-nurse-specialists";

const FOLDED: Record<string, number[]> = { "lung-function-tests": [2], "pet-ct-first": [1, 2] };
/** NICE's typography read as the reference typed it: non-breaking hyphens, and the space a subscript leaves. */
const fold = (s: string) => s.replace(/‑/g, "-").replace("(VO 2 max)", "(VO2 max)");

// Read the graph independently: the text and the source of each quoted line.
function line(ref: QuoteRef) {
  const e = graph.claims.get(ref.claim)!.evidence[ref.line ?? 0];
  return { text: e.quote!.text, url: e.quote!.url };
}

/** The lineage context with this compile in the hand-written aid's place, as the registry serves it. */
const ctx = buildLineageContext(graph, {
  models: decisionModels, tools: DECISION_TOOLS.map((t): DecisionTool => (t.id === aid.id ? aid : t)), corpus: lineageCorpus(), regulatory: REGULATORY_RECORDS,
});

describe("compiled early lung cancer aid against the hand-written reference", () => {
  it("serves one compiled aid from three models in the original slot with the reference's presentation and questions", () => {
    expect(config.status).toBe("served");
    expect(REFERENCE_DECISION_TOOLS).toContain(reference);
    expect(DECISION_TOOLS.filter(t => t.id === reference.id)).toEqual([aid]);
    expect(DECISION_TOOLS.indexOf(aid)).toBe(HAND_WRITTEN_DECISION_TOOLS.indexOf(reference));
    expect(toolById(local.id)).toBeUndefined();
    // The stage 3 model has an aid of its own; this one is not it.
    expect(toolById(stage3.id)).not.toBe(aid);
    expect(aid.compiled).toMatchObject({ model: local.id, space: 18 });
    expect(compiledModelIds(aid.compiled!)).toEqual([local.id, resected.id, stage3.id]);
    expect(aid.compiled!.shadow).toBeUndefined();
    // The tests before treatment apply to every reader, so no combination of answers reaches the coverage card.
    expect(aid.compiled!.gapCard).toBeUndefined();
    expect(aid.cards.map(c => c.id)).toEqual(ids);
    for (const k of ["cancerId", "entityIds", "title", "short", "lede", "icon", "guideline", "inputs", "questions", "notes", "links", "asOf"] as const)
      expect(aid[k], k).toEqual(reference[k]);
    const nurses = reference.cards.find(c => c.id === "team")!.quotes[0].source;
    expect(nurses.url).toBe(NURSES);
    expect(reference.sources.some(s => s.url === NURSES)).toBe(false);
    expect(aid.sources).toEqual([...reference.sources, nurses]);
  });

  it("matches the classic order and statuses on all 18 vectors on the server and in the browser", () => {
    const browser = JSON.parse(JSON.stringify(clientTool(aid))) as ReturnType<typeof clientTool>;
    const table = clientTool(reference);
    expect(browser.logic.kind).toBe("program");
    expect(answers).toHaveLength(18);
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
    expect(matched).toBe(18);
    for (const id of ids) expect(aid.decide(aid.compiled!.witnesses[id]), id).toContain(id);
    // Eight cards are options, each bound to its home model: six NG122 routes of the local model, treatment around
    // surgery from the resection model, and durvalumab after chemoradiotherapy from the stage 3 model.
    expect(Object.entries(aid.compiled!.cards!).filter(([, b]) => "option" in b).map(([id, b]) => [id, (b as { option: string }).option, bindingModel(aid.compiled!, id)]))
      .toEqual([
        ["sabr-if-declining-surgery", "nsclc-early-sabr-declining-surgery", local.id],
        ["lobectomy-offer", "nsclc-early-lobectomy", local.id],
        ["sublobar-or-sabr", "nsclc-early-sublobar-or-sabr", local.id],
        ["chemoradiotherapy-if-declining-surgery", "nsclc-early-radical-crt", local.id],
        ["perioperative-treatment", "opt-nsclc-pembrolizumab", resected.id],
        ["chemoradiotherapy-then-durvalumab", "siii-pacific", stage3.id],
        ["radical-radiotherapy-alternative", "nsclc-early-radical-rt", local.id],
        ["lung-function-tests", "nsclc-early-lung-function-tests", local.id],
      ]);
    expect(aid.compiled!.cards!["perioperative-treatment"]).toMatchObject({ options: ["opt-nsclc-pembrolizumab", "opt-nsclc-durvalumab"] });
    expect(aid.compiled!.cards!["chemoradiotherapy-if-declining-surgery"]).toMatchObject({ branches: [1] });
  });

  it("keeps every card's words and safety annotations, and quotes NG122's words with each typographic difference pinned", () => {
    const folded: Record<string, number[]> = {};
    for (const [i, c] of reference.cards.entries()) {
      const compiled = aid.cards[i];
      expect({ ...compiled, quotes: [] }, c.id).toEqual({ ...c, quotes: [] });
      const refs = config.cards!.find(x => x.id === c.id)!.quotes!;
      expect(compiled.quotes, c.id).toHaveLength(refs.length);
      expect(compiled.quotes, c.id).toHaveLength(c.quotes.length);
      for (const [j, q] of compiled.quotes.entries()) {
        const where = `${c.id} quote ${j + 1}`, original = c.quotes[j], graphLine = line(refs[j]);
        // Every compiled quote is a whole NG122 line, from the chapter the reference cites, under the reference's label.
        expect(q.text, where).toBe(graphLine.text);
        expect(graphLine.url, where).toBe(original.source.url);
        expect(q.source, where).toEqual(original.source);
        expect(q.grade, where).toBeUndefined();
        if (q.text === original.text) continue;
        expect(fold(q.text), where).toBe(original.text);
        (folded[c.id] ??= []).push(j + 1);
      }
    }
    expect(folded).toEqual(FOLDED);
    // 37 reference quotes: 34 word for word and 3 in NICE's own typography.
    expect(reference.cards.reduce((n, c) => n + c.quotes.length, 0)).toBe(37);
    expect(aid.cards.reduce((n, c) => n + c.quotes.length, 0)).toBe(37);
  });

  it("gives every card the reference's certainty, claims, papers, caveats and trials, and a proof that verifies with no broken hop", () => {
    expect(ctx.tools.find(t => t.id === aid.id)).toBe(aid);
    const before = buildCardEvidenceMeta(graph, reference.id, ids);
    const after = buildCardEvidenceMeta(graph, aid.id, ids, [local, resected, stage3], aid.compiled!.cards);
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

  it("passes every Eval v4 guard the reference passes and agrees with the models as the reference does", () => {
    const audit = inspectToolSafety(aid);
    expect(audit).toEqual(inspectToolSafety(reference));
    expect(audit.failures).toEqual({ unknown: [], contradictions: [], risk: [], fitness: [], total: [] });
    expect(actionEvidenceFailures(graph, aid)).toEqual(actionEvidenceFailures(graph, reference));
    expect(actionEvidenceFailures(graph, aid).failed).toEqual([]);
    const diff = (tool: DecisionTool) => diffToolAgainst({ graph, tool, models: decisionModels, adapter: TOOL_ADAPTERS[reference.id]! });
    const a = diff(aid), b = diff(reference);
    expect(a.vectors).toBe(18);
    expect(a.mismatches).toEqual([]);
    expect({ vectors: a.vectors, raw: a.raw, coverage: a.coverage }).toEqual({ vectors: b.vectors, raw: b.raw, coverage: b.coverage });
  });
});
