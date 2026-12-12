import { describe, expect, it } from "vitest";
import { breastSurgeryChoiceCompiledConfig as breastConfig } from "@/data/compiled-tools/breast-surgery-choice";
import { TNBC_REWORDED, tnbcAfterChemotherapyCompiledConfig as tnbcConfig } from "@/data/compiled-tools/tnbc-after-chemotherapy";
import { breastSurgeryChoiceTool as breastReference } from "@/data/decision-tools/breast-surgery-choice";
import { tnbcAfterChemotherapyTool as tnbcReference } from "@/data/decision-tools/tnbc-after-chemotherapy";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { breastSurgery } from "@/data/reasoning/breast-surgery";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { tnbcResidual } from "@/data/reasoning/tnbc-residual";
import { compiledToolConfig } from "@/lib/compiled-decision-tools";
import { DECISION_TOOLS, HAND_WRITTEN_DECISION_TOOLS, REFERENCE_DECISION_TOOLS, clientTool, decideClient, enumerateAnswers, toolById, type DecisionTool } from "@/lib/decision-tools";
import { statementNumbers } from "./argument";
import { buildCardEvidenceMeta, compileDecisionModelToTool, lineageHref, type CompileConfig } from "./decision-compiler";
import { actionEvidenceFailures, inspectToolSafety } from "./eval-v4-tool-safety";
import { buildLineageContext, traceLineage } from "./lineage";
import { lineageCorpus } from "./lineage-export";
import { buildProofBundle, verifyProofBundle } from "./proof";
import { TOOL_ADAPTERS, diffToolAgainst } from "./tool-differential";

/**
 * WAVE 20B AND 21A: THE BREAST SURGERY AND TNBC-AFTER-CHEMOTHERAPY AIDS, COMPILED.
 *
 * src/data/compiled-tools/breast-surgery-choice.ts and tnbc-after-chemotherapy.ts compile the breast surgery and
 * residual triple-negative decision models into aids under the hand-written aids' ids. Both are registered in
 * COMPILED_TOOL_CONFIGS and served in the hand-written aids' places: breast surgery since Wave 21A, TNBC since Wave 22A,
 * once every figure its cards print was carried by the graph. This file proves each compiled aid against its
 * hand-written reference on everything a reader sees or the audits read: the cards on every combination of answers
 * (108 and 24), each applying, in the browser as on the server; card by card the words, certainty, claims and papers;
 * a proof for every card that verifies with no broken hop; and every Eval v4 guard the reference passes.
 *
 * Quote text. Every compiled quote is the graph's words: a line, a run of a line's words (`excerpt`), or lines of one
 * source read on as one passage (`join`). Where the hand-written aid's quote differs, the difference is pinned here:
 *
 *  - FOLDED (breast surgery, 2 quotes): the same words, set differently. The compiled aid prints Macmillan's bulleted
 *    reasons for a mastectomy as the reference does, one sentence with commas (`joinWith: ", "`), but keeps the en dash
 *    before "this is called multicentric breast cancer" that the reference turns into a comma; the reference ends the
 *    EBCTCG sentence at "year 10" with a full stop of its own.
 *  - TNBC now quotes all eight NICE passages verbatim from TA851, TA886 and NG101.
 *  - SELF ROW (TNBC, 2 quotes): OnCo's own NCCN-derived standard-of-care row, which the graph holds as no evidence.
 *  - SOURCE (TNBC, 1 quote): Breast Cancer Now no longer prints the sentence the reference quotes on testing after
 *    triple-negative disease under 60; the compiled card quotes the page's list as it reads on 12 December 2026.
 *  - ADDED (TNBC, 2 quotes): a line the reference did not quote, carrying a figure its words print without a source:
 *    Breast Cancer Now's "1 to 3 months" for a germline result, and Cancer Research UK's "1 in 2 chance" that a child
 *    inherits a parent's gene change. The Cancer Research UK page is listed among the aid's sources for it.
 *
 * Words. A card's words are the reference's except where TNBC_REWORDED (src/data/compiled-tools/tnbc-after-chemotherapy.ts)
 * replaces a passage that printed a figure no claim or quote carries: CREATE-X's survival rates as the abstract gives
 * them, not rounded, and "before NICE recommended it" for a month no quote names.
 */

const g = argumentGraph();
const compile = (config: CompileConfig, modelId: string) => compileDecisionModelToTool(g, decisionModels.find((m) => m.id === modelId)!, config);

/** Typography only: list commas, the en dash Macmillan sets before a clause, and a closing full stop. */
const fold = (t: string) => t.replace(/ – /g, " ").replace(/,/g, "").trim().replace(/\.$/, "").replace(/\s+/g, " ").trim();

/** Every line the graph quotes, as the compiler reads it. */
const graphLines = (() => {
  const out: string[] = [];
  for (const claim of g.claims.values()) for (const e of claim.evidence) {
    const cited = e.result ? g.results.get(e.result) : undefined;
    const text = e.quote?.text ?? cited?.result.source.text;
    if (text) out.push(text);
  }
  return out;
})();

/** Whether a quote is the graph's words: a run of one line, or whole lines read on with a space or an ellipsis. */
const graphWords = (text: string): boolean => {
  if (!text) return false;
  if (graphLines.some((l) => l.includes(text))) return true;
  for (const l of graphLines) {
    if (l.length >= text.length || !text.startsWith(l)) continue;
    const rest = text.slice(l.length);
    if (rest.startsWith(" … ") && graphWords(rest.slice(3))) return true;
    if (rest.startsWith(", ") && graphWords(rest.slice(2))) return true;
    if (rest.startsWith(" ") && graphWords(rest.slice(1))) return true;
  }
  return false;
};

/** A classic quote's place in the compiled card: its 1-based position there, or why the graph cannot yet quote it. */
type Slot = number | "regulatory" | "self-row" | "source";

type Case = {
  name: string;
  /** Served in the hand-written aid's place (registered with `status: "served"`), or compiled in shadow. */
  served: boolean;
  reference: DecisionTool;
  config: CompileConfig;
  modelId: string;
  vectors: number;
  consumers: { card: string; claims: string[] }[];
  /** Per card, where each classic quote went; absent means one for one, in order. */
  slots: Record<string, Slot[]>;
  /** Classic quotes (1-based) whose compiled text is the same words, set differently. */
  folded: Record<string, number[]>;
  /** Compiled quotes (1-based) that stand in for a classic quote the graph cannot yet hold. */
  substitutes: Record<string, number[]>;
  /** Cards whose quotes are not yet all the reference's. */
  quoteGaps: string[];
  /** Compiled quotes (1-based) beyond the reference's, each carrying a figure the card's words print. */
  added: Record<string, number[]>;
  /** Sources the compiled aid lists beyond the reference's: those of added quotes. */
  addedSources: string[];
  /** Passages of a reference meaning the compiled card replaces, so it prints no figure the graph does not carry. */
  reworded: Record<string, { from: string; to: string }>;
};

const CASES: Case[] = [
  {
    name: "breast surgery choice", served: true, reference: breastReference, config: breastConfig, modelId: "breast-surgery-decision", vectors: 108,
    consumers: breastSurgery.consumers,
    slots: {},
    folded: { "mastectomy-indicated": [1], "radiotherapy-after-bcs": [3] },
    substitutes: {},
    quoteGaps: [],
    added: {},
    addedSources: [],
    reworded: {},
  },
  {
    name: "TNBC after chemotherapy", served: true, reference: tnbcReference, config: tnbcConfig, modelId: "tnbc-residual-adjuvant-decision", vectors: 24,
    consumers: tnbcResidual.consumers,
    slots: {
      olaparib: [1, 2, 3, "self-row"],
      capecitabine: [1, 2, "self-row"],
      "get-tested": [1, "source", 3],
    },
    folded: {},
    substitutes: {},
    quoteGaps: ["olaparib", "capecitabine", "get-tested", "brca-family"],
    added: { "get-tested": [4], "brca-family": [3] },
    addedSources: ["https://www.cancerresearchuk.org/about-cancer/causes-of-cancer/inherited-cancer-genes-and-increased-cancer-risk/family-history-and-inherited-cancer-genes"],
    reworded: TNBC_REWORDED,
  },
];

for (const k of CASES) describe(`Wave 20B: the compiled ${k.name} aid, ${k.served ? "served" : "in shadow"}, against the hand-written reference`, () => {
  const { reference, config } = k;
  // A served aid is the registry's own; a shadow one is compiled here.
  const aid = k.served ? toolById(reference.id)! : compile(config, k.modelId);
  const answers = enumerateAnswers(reference);
  const slotsOf = (card: string, n: number): Slot[] => k.slots[card] ?? [...Array(n).keys()].map((i) => i + 1);
  const consumerClaims = (card: string) => k.consumers.find((u) => u.card === card)?.claims ?? [];
  const ctx = buildLineageContext(g, {
    models: decisionModels, tools: DECISION_TOOLS.map((t) => (t.id === aid.id ? aid : t)), corpus: lineageCorpus(), regulatory: REGULATORY_RECORDS,
  });

  if (k.served) it("is served under the reference's id, in the reference's slot, with the hand-written aid kept as its reference", () => {
    expect(config.status).toBe("served");
    expect(compiledToolConfig(k.modelId)).toBe(config);
    expect(aid.id).toBe(reference.id);
    expect(aid).not.toBe(reference);
    expect(aid.compiled).toMatchObject({ model: k.modelId, space: k.vectors });
    expect(aid.compiled!.shadow).toBeUndefined();
    expect(DECISION_TOOLS.filter((t) => t.id === reference.id)).toEqual([aid]);
    expect(DECISION_TOOLS.indexOf(aid)).toBe(HAND_WRITTEN_DECISION_TOOLS.indexOf(reference));
    expect(REFERENCE_DECISION_TOOLS).toContain(reference);
    expect(toolById(k.modelId)).toBeUndefined();
  });
  else it("compiles in shadow under the reference's id, while the hand-written aid stays the one served", () => {
    expect(config.status).toBe("shadow");
    expect(aid.id).toBe(reference.id);
    expect(aid.compiled).toMatchObject({ model: k.modelId, shadow: true, space: k.vectors });
    // Not registered: nothing compiles this model for the site, and the hand-written aid is served under its id.
    expect(compiledToolConfig(k.modelId)).toBeUndefined();
    expect(toolById(reference.id)).toBe(reference);
    expect(DECISION_TOOLS.filter((t) => t.id === reference.id)).toEqual([reference]);
    expect(REFERENCE_DECISION_TOOLS).not.toContain(reference);
  });

  it("keeps the reference's presentation", () => {
    expect(reference.compiled).toBeUndefined();
    for (const f of ["cancerId", "entityIds", "title", "short", "lede", "icon", "guideline", "questions", "notes", "links", "asOf"] as const) expect(aid[f], f).toEqual(reference[f]);
    expect(aid.sources.slice(0, reference.sources.length)).toEqual(reference.sources);
    expect(aid.sources.slice(reference.sources.length).map((s) => s.url)).toEqual(k.addedSources);
  });

  it("asks the same questions, with the same answers, hints, 'not known' answers and high-risk marks", () => {
    expect(aid.inputs).toEqual(reference.inputs);
  });

  it(`shows the same cards in the same order on all ${k.vectors} combinations, every one applying`, () => {
    expect(answers).toHaveLength(k.vectors);
    const differ = answers.filter((a) => JSON.stringify(aid.decide(a)) !== JSON.stringify(reference.decide(a)));
    expect(differ.slice(0, 3).map((a) => ({ a, reference: reference.decide(a), compiled: aid.decide(a) }))).toEqual([]);
    expect(answers.length - differ.length).toBe(k.vectors);
    const mayApply = answers.filter((a) => Object.values(aid.compiled!.status(a)).some((s) => s.eligibility !== "applies" || s.dependsOn.length));
    expect(mayApply).toEqual([]);
    const notCompared = answers.flatMap((a) => { const ids = aid.decide(a); return aid.compiled!.incomparable.filter(([x, y]) => ids.includes(x) && ids.includes(y)).map((p) => ({ a, p })); });
    expect(notCompared).toEqual([]);
    expect(aid.compiled!.gapCard).toBeUndefined();
    for (const c of reference.cards) expect(aid.decide(aid.compiled!.witnesses[c.id]), c.id).toContain(c.id);
  });

  it("sends the browser a program that gives the server's cards and statuses, and the reference's, on every combination", () => {
    const client = JSON.parse(JSON.stringify(clientTool(aid))) as ReturnType<typeof clientTool>;
    expect(client.logic.kind).toBe("program");
    const table = clientTool(reference);
    for (const a of answers) {
      const got = decideClient(client, a).map((d) => [d.card.id, d.status]);
      expect(got, JSON.stringify(a)).toEqual(aid.decide(a).map((id) => [id, aid.compiled!.status(a)[id]]));
      expect(got, JSON.stringify(a)).toEqual(decideClient(table, a).map((d) => [d.card.id, d.status]));
    }
  });

  it("prints every card with the reference's words, and every quote the graph holds with its text and source", () => {
    expect(aid.cards.map((c) => c.id)).toEqual(reference.cards.map((c) => c.id));
    const folded: Record<string, number[]> = {};
    const substitutes: Record<string, number[]> = {};
    const added: Record<string, number[]> = {};
    for (const c of reference.cards) {
      const s = aid.cards.find((x) => x.id === c.id)!;
      for (const f of ["title", "tone", "action", "intensity", "subject", "qualifies", "supportingClaim", "questions", "links"] as const) expect(s[f], `${c.id}.${f}`).toEqual(c[f]);
      const reword = k.reworded[c.id];
      if (reword) {
        // The passage replaced is the reference's own, once, and the card's figures all come from its claims or quotes.
        expect(c.meaning.split(reword.from), c.id).toHaveLength(2);
        expect(s.meaning, c.id).toBe(c.meaning.replace(reword.from, reword.to));
      } else expect(s.meaning, `${c.id}.meaning`).toEqual(c.meaning);
      for (const [i, q] of s.quotes.entries()) {
        expect(graphWords(q.text), `${c.id} compiled quote ${i + 1} is the graph's words`).toBe(true);
        expect(q.grade, `${c.id} compiled quote ${i + 1}`).toBeUndefined();
      }
      const slots = slotsOf(c.id, c.quotes.length);
      expect(slots, c.id).toHaveLength(c.quotes.length);
      const used = new Set<number>();
      for (const [i, q] of c.quotes.entries()) {
        const slot = slots[i], where = `${c.id} quote ${i + 1}`;
        if (typeof slot === "number") {
          const got = s.quotes[slot - 1];
          used.add(slot);
          expect(got, where).toBeDefined();
          expect(got.source, where).toEqual(q.source);
          expect(got.grade, where).toBe(q.grade);
          if (got.text !== q.text) {
            expect(fold(got.text), where).toBe(fold(q.text));
            (folded[c.id] ??= []).push(i + 1);
          }
        } else if (slot === "regulatory") {
          // A NICE sentence the graph does not yet hold: once it does, this slot is a number.
          expect(q.source.url, where).toMatch(/^https:\/\/www\.nice\.org\.uk\/guidance\/(ta851|ta886|ng101)\//);
          expect(graphLines.some((l) => l.replace(/ /g, " ") === q.text), where).toBe(false);
        } else if (slot === "self-row") {
          expect(q.source.label, where).toMatch(/^OnCo standard-of-care row/);
        } else {
          // The page changed: the reference's sentence is gone, and the card quotes the same page's list as it reads now.
          expect(graphLines.includes(q.text), where).toBe(false);
          const now = s.quotes.findIndex((x) => x.source.url === q.source.url);
          expect(now, where).toBeGreaterThanOrEqual(0);
          used.add(now + 1);
          expect(q.text, where).toContain("triple negative breast cancer under the age of 60");
          expect(s.quotes[now].text, where).toContain("triple negative breast cancer before the age of 60");
        }
      }
      const extra = s.quotes.map((_, i) => i + 1).filter((n) => !used.has(n));
      // An added quote carries a figure the card's words print; any other extra quote stands in for a classic one.
      const grounds = extra.filter((n) => (k.added[c.id] ?? []).includes(n));
      for (const n of grounds) {
        const printed = new Set(statementNumbers(s.meaning));
        expect(statementNumbers(s.quotes[n - 1].text).some((x) => printed.has(x)), `${c.id} added quote ${n}`).toBe(true);
      }
      if (grounds.length) added[c.id] = grounds;
      const rest = extra.filter((n) => !grounds.includes(n));
      if (rest.length) substitutes[c.id] = rest;
    }
    expect(folded).toEqual(k.folded);
    expect(substitutes).toEqual(k.substitutes);
    expect(added).toEqual(k.added);
    for (const [card, ns] of Object.entries(k.substitutes)) for (const n of ns) expect(aid.cards.find((c) => c.id === card)!.quotes[n - 1].source.url).toMatch(/^https:\/\/doi\.org\//);
  });

  it("gives every card the reference's certainty, claims, papers, figures, caveats and trials", () => {
    const before = buildCardEvidenceMeta(g, reference.id, reference.cards.map((c) => c.id));
    const after = buildCardEvidenceMeta(g, aid.id, aid.cards.map((c) => c.id), decisionModels.find((m) => m.id === k.modelId)!, aid.compiled!.cards);
    for (const c of reference.cards) {
      const { lineage, ...rest } = after[c.id];
      expect(rest, c.id).toEqual(before[c.id]);
      expect(rest.claims.map((x) => x.id), c.id).toEqual(consumerClaims(c.id));
      // The link to the model's reasoning page goes on a card that rests on claims; a card that only quotes has none.
      expect(lineage, c.id).toBe(consumerClaims(c.id).length ? lineageHref(k.modelId) : undefined);
    }
  });

  it("gives every card a proof that verifies, with no broken hop in its lineage and every reference claim in it", () => {
    expect(ctx.tools.find((t) => t.id === aid.id)).toBe(aid);
    for (const c of aid.cards) {
      const target = { kind: "tool-card" as const, toolId: aid.id, cardId: c.id };
      const trace = traceLineage(g, target, { context: ctx });
      expect(trace.summary.broken, c.id).toEqual([]);
      expect(trace.summary.reachesPrimary, c.id).toBe(true);
      const bundle = buildProofBundle(g, target, ctx);
      expect(verifyProofBundle(bundle, g, ctx), c.id).toEqual({ valid: true, errors: [] });
      for (const claim of consumerClaims(c.id)) expect(bundle.claims.map((x) => x.id), `${c.id}: ${claim}`).toContain(claim);
    }
  });

  it("passes every Eval v4 guard the reference passes, and agrees with the model as the reference does", () => {
    const after = inspectToolSafety(aid), before = inspectToolSafety(reference);
    expect(after.failures).toEqual({ unknown: [], contradictions: [], risk: [], fitness: [], total: [] });
    expect(after).toEqual(before);
    expect(actionEvidenceFailures(g, aid)).toEqual(actionEvidenceFailures(g, reference));
    const diff = (tool: DecisionTool) => diffToolAgainst({ graph: g, tool, models: decisionModels, adapter: TOOL_ADAPTERS[reference.id]! });
    const a = diff(aid), b = diff(reference);
    expect(a.mismatches).toEqual(b.mismatches);
    expect({ vectors: a.vectors, raw: a.raw, coverage: a.coverage }).toEqual({ vectors: b.vectors, raw: b.raw, coverage: b.coverage });
  });

  it(`holds the ${reference.cards.length}-card parity matrix: every column true, quotes aside on the cards pinned above`, () => {
    const before = buildCardEvidenceMeta(g, reference.id, reference.cards.map((c) => c.id));
    const after = buildCardEvidenceMeta(g, aid.id, aid.cards.map((c) => c.id), decisionModels.find((m) => m.id === k.modelId)!, aid.compiled!.cards);
    const matrix = reference.cards.map((c) => {
      const s = aid.cards.find((x) => x.id === c.id)!;
      const shown = answers.filter((a) => reference.decide(a).includes(c.id));
      const slots = slotsOf(c.id, c.quotes.length);
      return {
        card: c.id,
        decide: shown.every((a) => aid.decide(a).indexOf(c.id) === reference.decide(a).indexOf(c.id)) && answers.every((a) => aid.decide(a).includes(c.id) === reference.decide(a).includes(c.id)),
        tier: after[c.id].tier === before[c.id].tier,
        claims: JSON.stringify(after[c.id].claims.map((x) => x.id)) === JSON.stringify(before[c.id].claims.map((x) => x.id)),
        papers: after[c.id].papers.length === before[c.id].papers.length,
        quotes: s.quotes.length === c.quotes.length && slots.every((slot, i) => slot === i + 1 && (s.quotes[i].text === c.quotes[i].text || (k.folded[c.id] ?? []).includes(i + 1))),
        grades: s.quotes.every((q, i) => { const j = slots.indexOf(i + 1); return j < 0 || q.grade === c.quotes[j].grade; }),
        sources: slots.every((slot, i) => typeof slot !== "number" || (s.quotes[slot - 1].source.label === c.quotes[i].source.label && s.quotes[slot - 1].source.url === c.quotes[i].source.url)),
        proof: verifyProofBundle(buildProofBundle(g, { kind: "tool-card", toolId: aid.id, cardId: c.id }, ctx), g, ctx).valid,
      };
    });
    expect(matrix).toHaveLength(reference.cards.length);
    // Every column but quotes holds on every card; quotes hold on every card not pinned above.
    expect(matrix.filter((row) => Object.entries(row).some(([col, v]) => col !== "quotes" && v === false))).toEqual([]);
    expect(matrix.filter((row) => !row.quotes).map((row) => row.card)).toEqual(k.quoteGaps);
  });
});

describe("Wave 20B and 22A: how far the compiled aids quote the references", () => {
  it("quotes 22 of 25 TNBC passages verbatim and one from the updated charity page, omits the two OnCo rows, and adds two that carry printed figures", () => {
    const aid = compile(tnbcConfig, "tnbc-residual-adjuvant-decision");
    const ref = tnbcReference.cards.reduce((n, c) => n + c.quotes.length, 0);
    const got = aid.cards.reduce((n, c) => n + c.quotes.length, 0);
    const exact = tnbcReference.cards.reduce((n, c) => n + c.quotes.filter((q) => aid.cards.find((x) => x.id === c.id)!.quotes.some((x) => x.text === q.text && x.source.url === q.source.url)).length, 0);
    expect({ ref, got, exact }).toEqual({ ref: 25, got: 25, exact: 22 });
  });

  it("quotes every one of the 38 breast surgery passages: 36 word for word and 2 folded", () => {
    const aid = compile(breastConfig, "breast-surgery-decision");
    const all = breastReference.cards.flatMap((c) => c.quotes.map((q, i) => ({ q, got: aid.cards.find((x) => x.id === c.id)!.quotes[i] })));
    expect(all.length).toBe(38);
    expect(aid.cards.reduce((n, c) => n + c.quotes.length, 0)).toBe(38);
    expect(all.filter(({ q, got }) => q.text === got.text).length).toBe(all.length - 2);
  });
});
