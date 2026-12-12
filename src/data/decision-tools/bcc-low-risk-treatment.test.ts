import { describe, expect, it } from "vitest";
import { bccLowRiskTreatmentCompiledConfig as config } from "@/data/compiled-tools/bcc-low-risk-treatment";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { DECISION_TOOLS, REFERENCE_DECISION_TOOLS, clientTool, decideClient, enumerateAnswers, incomparableShown, toolById } from "@/lib/decision-tools";
import { buildCardEvidenceMeta, lineageHref, type QuoteRef } from "@/lib/reasoning/decision-compiler";
import { actionEvidenceFailures, inspectToolSafety } from "@/lib/reasoning/eval-v4-tool-safety";
import { buildLineageContext, traceLineage } from "@/lib/reasoning/lineage";
import { lineageCorpus } from "@/lib/reasoning/lineage-export";
import { buildProofBundle, verifyProofBundle } from "@/lib/reasoning/proof";
import { TOOL_ADAPTERS, diffToolAgainst } from "@/lib/reasoning/tool-differential";
import { bccLowRiskTreatmentTool as reference } from "./bcc-low-risk-treatment";

const graph = argumentGraph();
const model = decisionModels.find(m => m.id === "bcc-treatment-decision")!;
const aid = toolById(reference.id)!;
const answers = enumerateAnswers(reference);
const ids = reference.cards.map(c => c.id);

// The old aid sometimes abbreviated a paper, including the confidence intervals.
// Check each retained passage even where the original card quoted two passages in
// reverse source order (appearance ratings and the wait for Mohs).
const words = (s: string) => s.replace(/χ\(2\)|chi-square/g, "").replace(/[^a-zA-Z0-9]+/g, " ").trim().split(" ");
function retains(original: string, printed: string) {
  const expected = words(original);
  let i = 0;
  for (const word of words(printed)) if (word === expected[i]) i++;
  return i === expected.length;
}

// Read the graph independently, checking both the text and the source of each
// segment. A join may elide material but cannot cross to another publication.
function line(ref: QuoteRef) {
  const e = graph.claims.get(ref.claim)!.evidence[ref.line ?? 0];
  const result = e.result ? graph.results.get(e.result) : undefined;
  const source = e.quote ?? result!.result.source;
  const url = source.url ?? `https://pubmed.ncbi.nlm.nih.gov/${result!.pmid}/`;
  return { text: source.text, url };
}

describe("compiled basal cell carcinoma aid against the hand-written reference", () => {
  it("serves one compiled aid in the original slot with the same presentation and risk flags", () => {
    expect(config.status).toBe("served");
    expect(REFERENCE_DECISION_TOOLS).toContain(reference);
    expect(DECISION_TOOLS.filter(t => t.id === reference.id)).toEqual([aid]);
    expect(aid.compiled).toMatchObject({ model: model.id, space: 72 });
    expect(aid.compiled!.shadow).toBeUndefined();
    expect(aid.compiled!.gapCard).toBeUndefined();
    expect(aid.cards.map(c => c.id)).toEqual(ids);
    for (const k of ["cancerId", "entityIds", "title", "short", "lede", "icon", "guideline", "inputs", "questions", "notes", "links", "asOf"] as const)
      expect(aid[k], k).toEqual(reference[k]);
    // The index lists a guideline first and deduplicates its DOI against the review.
    expect(new Set(aid.sources.map(s => s.url))).toEqual(new Set(reference.sources.map(s => s.url)));
  });

  it("matches the classic headline, order and statuses on all 72 vectors on the server and in the browser", () => {
    const browser = JSON.parse(JSON.stringify(clientTool(aid))) as ReturnType<typeof clientTool>;
    const table = clientTool(reference);
    expect(browser.logic.kind).toBe("program");
    expect(answers).toHaveLength(72);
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

  it("keeps the card wording and sources, with every quotation made of verbatim graph lines", () => {
    expect(ids).toHaveLength(15);
    for (const [i, c] of reference.cards.entries()) {
      const compiled = aid.cards[i];
      expect({ ...compiled, quotes: [] }, c.id).toEqual({ ...c, quotes: [] });
      expect(compiled.quotes).toHaveLength(c.quotes.length);
      const refs = config.cards!.find(x => x.id === c.id)!.quotes!;
      for (const [j, q] of compiled.quotes.entries()) {
        const original = c.quotes[j], ref = refs[j];
        const where = `${c.id} quote ${j + 1}`;
        const parts = [ref, ...(ref.join ?? [])].map(line);
        expect(new Set(parts.map(p => p.url)).size, where).toBe(1);
        expect(q.text, where).toBe(parts.map(p => p.text).join(ref.joinWith ?? " "));
        expect(q.source, where).toEqual(config.citeAs![parts[0].url]);
        expect(q.source, where).toEqual(original.source);
        expect(q.grade, where).toBe(original.grade);
        for (const passage of original.text.split(" ... ")) expect(retains(passage, q.text), where).toBe(true);
      }
    }
  });

  it("keeps every card's evidence, verifies its proof and reaches primary sources without a broken hop", () => {
    const ctx = buildLineageContext(graph, { models: decisionModels, tools: DECISION_TOOLS, corpus: lineageCorpus(), regulatory: REGULATORY_RECORDS });
    const before = buildCardEvidenceMeta(graph, reference.id, ids);
    const after = buildCardEvidenceMeta(graph, aid.id, ids, model, aid.compiled!.cards);
    for (const id of ids) {
      expect(after[id], id).toEqual({ ...before[id], lineage: lineageHref(model.id) });
      const target = { kind: "tool-card" as const, toolId: aid.id, cardId: id };
      const { summary } = traceLineage(graph, target, { context: ctx });
      expect(summary.broken, id).toEqual([]);
      expect(summary.reachesPrimary, id).toBe(true);
      const bundle = buildProofBundle(graph, target, ctx);
      expect(verifyProofBundle(bundle, graph, ctx), id).toEqual({ valid: true, errors: [] });
      expect(bundle.claims.map(c => c.id), id).toEqual(expect.arrayContaining(before[id].claims.map(c => c.id)));
    }
  });

  it("passes the safety, action evidence and model differential checks", () => {
    const audit = inspectToolSafety(aid);
    expect(audit).toEqual(inspectToolSafety(reference));
    expect(audit.failures).toEqual({ unknown: [], contradictions: [], risk: [], fitness: [], total: [] });
    expect(actionEvidenceFailures(graph, aid)).toEqual({ checked: 2, failed: [] });
    const diff = diffToolAgainst({ graph, tool: aid, models: decisionModels, adapter: TOOL_ADAPTERS[aid.id]! });
    expect(diff.vectors).toBe(72);
    expect(diff.mismatches).toEqual([]);
  });
});
