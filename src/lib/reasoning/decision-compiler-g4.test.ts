import { describe, expect, it } from "vitest";
import { COLORECTAL_ADJUVANT_CARDS as CARDS, colorectalAdjuvantChemotherapyCompiledConfig as LIVE } from "@/data/compiled-tools/colorectal-adjuvant-chemotherapy";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { DECISION_TOOLS, clientTool, decideClient, enumerateAnswers, toolById, type DecisionTool } from "@/lib/decision-tools";
import type { Answers } from "@/lib/decision-tool-core";
import type { DecisionModel } from "./decision";
import { GAP_CARD_ID, bindingModel, compileDecisionModelToTool, compiledModelIds, type CardSpec, type CompileConfig } from "./decision-compiler";
import { buildLineageContext, traceLineage } from "./lineage";
import { lineageCorpus } from "./lineage-export";

/**
 * COMPILER G4: ONE AID FROM SEVERAL DECISION MODELS. The colorectal adjuvant aid is compiled from
 * `colon-adjuvant-decision`, its primary model, and `rectal-neoadjuvant-decision` (CompileConfig.models). This file holds
 * the four features that compile rests on, each against a control that removes it:
 *
 *  - G4, the union: every option has one home model and is judged against that model's situation; a card shows options
 *    of one model; the models must all be passed in and be about the aid's cancer; an option id may not repeat.
 *  - G4a, `when` on an option card: the card is read only for the answers it names.
 *  - G4b, `gap: true` on a companion: the companion states that the guideline makes no recommendation, and stands in
 *    for the coverage card. Then every combination of answers must show an option card or such a companion.
 *  - G4c, `appliesWhileOpen.dimensions`: a card applies while a dimension no question asks is open, where its own words
 *    ask the reader to find it out.
 *
 * Every variant is checked in the browser as on the server: the program the page runs gives the same cards and
 * statuses as the compiled `decide` on all 24 combinations.
 */

const g = argumentGraph();
const colon = decisionModels.find(m => m.id === "colon-adjuvant-decision")!;
const rectal = decisionModels.find(m => m.id === "rectal-neoadjuvant-decision")!;
const compile = (over: Partial<CompileConfig> = {}, available: readonly DecisionModel[] = decisionModels) =>
  compileDecisionModelToTool(g, colon, { ...LIVE, ...over }, available);
const withCard = (id: string, edit: (c: CardSpec) => CardSpec) => CARDS.map(c => (c.id === id ? edit(c) : c));
const aid = compile();
const answers = enumerateAnswers(aid);

/** The browser's program gives the server's cards and statuses for every combination of answers. */
function expectParity(tool: DecisionTool) {
  const browser = JSON.parse(JSON.stringify(clientTool(tool))) as ReturnType<typeof clientTool>;
  expect(browser.logic.kind).toBe("program");
  let n = 0;
  for (const a of enumerateAnswers(tool)) {
    const status = tool.compiled!.status(a);
    expect(decideClient(browser, a).map(d => [d.card.id, d.status]), JSON.stringify(a)).toEqual(tool.decide(a).map(id => [id, status[id]]));
    n++;
  }
  return n;
}
const rectum3 = (a: Answers) => a.site === "rectum" && a.stage === "stage3";

describe("Compiler G4: an aid compiled from several decision models", () => {
  it("compiles the union of the two models, as served, and names both", () => {
    const served = toolById(LIVE.toolId!)!;
    expect(answers).toHaveLength(24);
    for (const a of answers) expect(aid.decide(a), JSON.stringify(a)).toEqual(served.decide(a));
    expect(compiledModelIds(aid.compiled!)).toEqual([colon.id, rectal.id]);
    expect((aid.compiled as { models?: string[] }).models).toEqual([colon.id, rectal.id]);
    // An aid compiled from one model names no list of models, and every card's home is that model.
    const single = DECISION_TOOLS.find(t => t.compiled && t.id !== LIVE.toolId)!;
    expect((single.compiled as { models?: string[] }).models).toBeUndefined();
    expect(compiledModelIds(single.compiled!)).toEqual([single.compiled!.model]);
    // Option cards name their home model; companions belong to the aid and name none.
    const bindings = aid.compiled!.cards!;
    expect(Object.entries(bindings).filter(([, b]) => "model" in b).map(([id, b]) => [id, (b as unknown as { model: string }).model])).toEqual([
      ["rectal-after-chemoradiotherapy", rectal.id], ["colon-stage3-capox", colon.id], ["rectal-stage3-capox", rectal.id], ["stage1-rectal", rectal.id],
    ]);
    expect(bindingModel(aid.compiled!, "rectal-lars")).toBe(colon.id);
    expect(expectParity(aid)).toBe(24);
  });

  it("judges each option against its home model's situation", () => {
    // Stage 3 rectal cancer after short-course radiotherapy: the rectal model's adjuvant option, read from the derived
    // answer that sets rectalStageIIIPreop, and no colon option, whose situation is the colon.
    const a = { site: "rectum", stage: "stage3", preop: "none-or-short", oxaliplatin: "suitable" };
    expect(aid.decide(a)).toContain("rectal-stage3-capox");
    expect(aid.decide(a)).not.toContain("colon-stage3-capox");
    expect(aid.decide({ ...a, site: "colon" })).toContain("colon-stage3-capox");
    expect(aid.decide({ ...a, site: "colon" })).not.toContain("rectal-stage3-capox");
  });

  it("refuses an option id two models share, a model it was not given, one about another cancer, and one named twice", () => {
    const clash: DecisionModel = { ...rectal, id: "rectal-clash", options: rectal.options.map((o, i) => (i ? o : { ...o, id: "opt-colon-capox-3m" })) };
    expect(() => compile({ models: [clash.id] }, [...decisionModels, clash])).toThrow(/option opt-colon-capox-3m is in colon-adjuvant-decision and rectal-clash/);
    expect(() => compile({}, [])).toThrow(/reads model rectal-neoadjuvant-decision, which was not passed to the compiler/);
    const breast = decisionModels.find(m => m.id === "breast-surgery-decision")!;
    expect(() => compile({ models: [breast.id] })).toThrow(/outside/);
    expect(() => compile({ models: [colon.id] })).toThrow(/names a model twice/);
  });

  it("refuses a card that shows options of two models, and an aid of several models with no card specs", () => {
    const mixed = withCard("colon-stage3-capox", c => ({ ...c, options: ["opt-colon-capox-3m", "rectal-adjuvant"] }) as CardSpec);
    expect(() => compile({ cards: mixed })).toThrow(/card colon-stage3-capox shows options of more than one model/);
    expect(() => compile({ cards: undefined })).toThrow(/an aid compiled from several models needs card specs/);
  });

  it("G4a: reads an option card only for the answers its `when` names", () => {
    const shows = (t: DecisionTool, id: string) => answers.filter(a => t.decide(a).includes(id));
    // With `when`, NICE's rectal adjuvant offer shows only for stage 3 rectal cancer after short-course radiotherapy or none.
    expect(shows(aid, "rectal-stage3-capox").every(a => rectum3(a) && a.preop === "none-or-short")).toBe(true);
    expect(shows(aid, "rectal-after-chemoradiotherapy").every(a => rectum3(a) && a.preop === "chemoradiotherapy")).toBe(true);
    // Without it, the option's situation alone is read: it names no stage, so stage 1 and 2 rectal cancer show it too.
    const loose = compile({ cards: withCard("rectal-stage3-capox", c => { const { when: _w, ...rest } = c as CardSpec & { when?: unknown }; void _w; return rest as CardSpec; }) });
    const extra = shows(loose, "rectal-stage3-capox").filter(a => !aid.decide(a).includes("rectal-stage3-capox"));
    expect(extra.length).toBeGreaterThan(0);
    expect(extra.every(a => a.site === "rectum" && a.stage !== "stage3")).toBe(true);
    expect(expectParity(loose)).toBe(24);
  });

  it("G4b: a companion that states the gap stands in for the coverage card, and every answer must reach one", () => {
    expect(aid.compiled!.gapCard).toBeUndefined();
    expect(aid.cards.map(c => c.id)).not.toContain(GAP_CARD_ID);
    const ungap = (c: CardSpec) => { const { gap: _g, ...rest } = c as CardSpec & { gap?: true }; void _g; return rest as CardSpec; };
    // Without any, stage 2 and stage 1 colon cancer reach the coverage card.
    const none = compile({ cards: CARDS.map(ungap) });
    expect(none.compiled!.gapCard).toBe(GAP_CARD_ID);
    const gapAt = answers.filter(a => none.decide(a).includes(GAP_CARD_ID));
    expect(gapAt.length).toBeGreaterThan(0);
    expect(gapAt.every(a => a.stage === "stage2" || (a.site === "colon" && a.stage === "stage1"))).toBe(true);
    expect(expectParity(none)).toBe(24);
    // With one but not the other, stage 1 colon cancer shows neither an option nor the gap stated: it does not compile.
    expect(() => compile({ cards: withCard("stage1-colon", ungap) })).toThrow(/shows no option card and no companion that states the gap/);
    // An option card cannot state the gap.
    expect(() => compile({ cards: withCard("stage1-rectal", c => ({ ...c, gap: true }) as CardSpec) })).toThrow(/cannot stand in for the coverage card/);
  });

  it("G4c: a card applies while a dimension no question asks is open, and only one no question asks", () => {
    const a = { site: "colon", stage: "stage3", preop: "none-or-short", oxaliplatin: "suitable" };
    expect(aid.compiled!.status(a)["colon-stage3-capox"].eligibility).toBe("applies");
    const strict = compile({ cards: withCard("colon-stage3-capox", ({ appliesWhileOpen: _o, ...c }) => { void _o; return c as CardSpec; }) });
    const status = strict.compiled!.status(a)["colon-stage3-capox"];
    expect(status.eligibility).toBe("undetermined");
    expect(status.dependsOn.length).toBeGreaterThan(0);
    expect(expectParity(strict)).toBe(24);
    const asked = withCard("colon-stage3-capox", c => ({ ...c, appliesWhileOpen: { dimensions: ["primarySite"], reason: "The site is asked by the first question of the aid." } }) as CardSpec);
    expect(() => compile({ cards: asked })).toThrow(/applies while primarySite is open, but a question asks it/);
  });

  it("traces each option card to its home model in the lineage", () => {
    const ctx = buildLineageContext(g, {
      models: decisionModels, tools: DECISION_TOOLS.map(t => (t.id === aid.id ? aid : t)), corpus: lineageCorpus(), regulatory: REGULATORY_RECORDS,
    });
    const trace = (cardId: string) => traceLineage(g, { kind: "tool-card", toolId: aid.id, cardId }, { context: ctx });
    const rectalCard = trace("rectal-stage3-capox");
    expect((rectalCard.root.data as { model?: string }).model).toBe(rectal.id);
    expect(rectalCard.root.children.map(c => c.data).filter(d => d.kind === "decision-option").map(d => [(d as { modelId: string }).modelId, (d as { optionId: string }).optionId]))
      .toEqual([[rectal.id, "rectal-adjuvant"]]);
    expect(rectalCard.summary.broken).toEqual([]);
    const colonCard = trace("colon-stage3-capox");
    expect((colonCard.root.data as { model?: string }).model).toBe(colon.id);
    expect(colonCard.root.children.map(c => c.data).filter(d => d.kind === "decision-option").map(d => (d as { optionId: string }).optionId))
      .toEqual(["opt-colon-capox-3m", "opt-colon-doublet-6m"]);
    const companion = trace("rectal-lars");
    expect((companion.root.data as { model?: string }).model).toBe(colon.id);
    expect(companion.summary.broken).toEqual([]);
  });
});
