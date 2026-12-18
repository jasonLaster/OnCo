import { testMeasurement } from "../../../scripts/evals/test-report";
import { describe, expect, it } from "vitest";
import { AUDITED_DECISION_TOOLS, type Answers, type DecisionTool, type ToolCard } from "@/lib/decision-tools";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { evaluateDecision } from "./decision";
import { SituationSchema } from "./situation";
import {
  MISMATCH_KINDS, TOOL_ADAPTERS, diffAllDecisionTools, diffToolAgainst, enumerateToolAnswers,
  type ToolAdapter, type ToolDiffReport,
} from "./tool-differential";

const g = argumentGraph();
const recordDifferential = testMeasurement("diff-tools");
const all = diffAllDecisionTools(g);
recordDifferential(all, !all.mismatches && !all.vectorsWithMismatch);
const report = (toolId: string): ToolDiffReport => all.tools.find(t => t.toolId === toolId)!;
const tool = (id: string) => AUDITED_DECISION_TOOLS.find(t => t.id === id)!;

describe("answer-space enumerator", () => {
  it("enumerates every complete, distinct answer vector the page can produce, for every hand-written tool", () => {
    for (const t of AUDITED_DECISION_TOOLS) {
      const vectors = enumerateToolAnswers(t);
      expect(vectors.length, t.id).toBe(t.inputs.reduce((n, i) => n * i.options.length, 1));
      expect(new Set(vectors.map(v => JSON.stringify(v))).size, t.id).toBe(vectors.length);
      for (const v of vectors) expect(Object.keys(v).sort(), t.id).toEqual(t.inputs.map(i => i.id).sort());
    }
    expect(AUDITED_DECISION_TOOLS.reduce((n, t) => n + enumerateToolAnswers(t).length, 0)).toBe(1086);
  });
});

describe("answers-to-situation adapters", () => {
  it("has an adapter for every hand-written decision tool, and for nothing else", () => {
    expect(Object.keys(TOOL_ADAPTERS).sort()).toEqual(AUDITED_DECISION_TOOLS.map(t => t.id).sort());
    expect(AUDITED_DECISION_TOOLS.map(t => t.id).sort()).toEqual([
      "bcc-low-risk-treatment", "breast-surgery-choice", "colorectal-adjuvant-chemotherapy", "gallbladder-polyp", "incidental-gallbladder-cancer",
      "lung-early-stage", "pancreatic-first-treatment", "prostate-localised", "tnbc-after-chemotherapy",
    ]);
    expect(all.unadapted).toEqual([]);
  });

  it("maps every valid answer vector of all 9 tools to a schema-valid situation, a real model, real cards and real options", () => {
    for (const t of AUDITED_DECISION_TOOLS) {
      const adapter = TOOL_ADAPTERS[t.id]!;
      const cards = new Set(t.cards.map(c => c.id));
      for (const a of enumerateToolAnswers(t)) {
        const ad = adapter.adapt(a);
        const model = decisionModels.find(m => m.id === ad.modelId);
        expect(model, `${t.id}: model ${ad.modelId}`).toBeDefined();
        // Parse again: a situation that passes here is one `evaluateDecision` can read.
        expect(() => SituationSchema.parse(ad.situation), `${t.id} ${JSON.stringify(a)}`).not.toThrow();
        // The patient must be in the model's own cancer, or every option reads as ineligible for the wrong reason.
        expect(ad.situation.cancer, `${t.id} ${JSON.stringify(a)}`).toBe(model!.situation.cancer);
        const options = new Set(model!.options.map(o => o.id));
        for (const [card, ids] of Object.entries(ad.cardToOptionMap)) {
          expect(cards.has(card), `${t.id}: card ${card}`).toBe(true);
          for (const id of ids) expect(options.has(id), `${t.id}: ${card} -> ${id}`).toBe(true);
        }
        for (const [card, ctx] of Object.entries(ad.cardContext ?? {})) {
          expect(cards.has(card), `${t.id}: context for ${card}`).toBe(true);
          expect(() => SituationSchema.parse({ ...ad.situation, ...ctx }), `${t.id}: context for ${card}`).not.toThrow();
        }
      }
    }
  });

  it("routes the colorectal tool to the colon model for a colon cancer and to the rectal model for a rectal cancer", () => {
    const a = TOOL_ADAPTERS["colorectal-adjuvant-chemotherapy"]!;
    const base = { stage: "stage3", preop: "none-or-short", oxaliplatin: "suitable" };
    expect(a.adapt({ ...base, site: "colon" }).modelId).toBe("colon-adjuvant-decision");
    expect(a.adapt({ ...base, site: "rectum" }).modelId).toBe("rectal-neoadjuvant-decision");
    expect(report("colorectal-adjuvant-chemotherapy").modelIds.sort()).toEqual(["colon-adjuvant-decision", "rectal-neoadjuvant-decision"]);
  });

  it("states what each adapter assumes and which cards count as definitive", () => {
    for (const t of AUDITED_DECISION_TOOLS) {
      const adapter = TOOL_ADAPTERS[t.id]!;
      expect(adapter.assumptions.length, t.id).toBeGreaterThan(0);
      for (const c of adapter.definitiveCards) expect(t.cards.some(x => x.id === c), `${t.id}: ${c}`).toBe(true);
    }
  });
});

describe("the differential reproduces on its own witnesses", () => {
  it("shows every reported card for its witness, and omits every omitted one, by running decide() again", () => {
    for (const r of all.tools) {
      const t = tool(r.toolId);
      for (const m of r.mismatches) {
        expect(m.witnesses.length, `${m.toolId} ${m.kind} ${m.cardId}`).toBeGreaterThan(0);
        for (const w of m.witnesses) {
          const shown = t.decide(w.answers);
          const cards = m.kind === "contradictory-cards" ? m.cardId.split(" + ") : [m.cardId];
          for (const c of cards) {
            if (m.kind === "omitted-eligible") continue;
            expect(shown, `${m.toolId} ${m.kind} ${m.cardId} ${JSON.stringify(w.answers)}`).toContain(c);
          }
        }
        expect(m.count).toBeGreaterThan(0);
        expect(m.count).toBeLessThanOrEqual(m.vectors);
      }
    }
  });

  it("deduplicates by (tool, kind, card, option)", () => {
    for (const r of all.tools) {
      const keys = r.mismatches.map(m => [m.toolId, m.kind, m.cardId, m.optionId].join("|"));
      expect(new Set(keys).size, r.toolId).toBe(keys.length);
      expect(r.vectorsWithMismatch).toBeLessThanOrEqual(r.vectors);
      for (const k of MISMATCH_KINDS) expect(r.byKind[k], `${r.toolId} ${k}`).toBe(r.mismatches.filter(m => m.kind === k).length);
    }
  });
});

describe("regressions on the original differential witnesses", () => {
  it("separates disappearance, unknown morphology, growth and unexplained symptoms", () => {
    const t = tool("gallbladder-polyp");
    const a = { size: "le5", course: "first", shape: "unknown", age: "le60", psc: "no", asian: "no", symptoms: "no" };
    expect(t.decide(a)).toEqual(["clarify-shape", "ultrasound"]);
    expect(t.decide({ ...a, course: "gone" })).toEqual(["clarify-shape", "gone", "ultrasound"]);
    expect(t.decide({ ...a, shape: "pedunculated", course: "grew" })).toEqual(["grew-2mm", "ultrasound"]);
    for (const v of enumerateToolAnswers(t)) {
      const ids = t.decide(v);
      if (v.symptoms === "yes" || v.course === "grew") {
        expect(ids).not.toContain("no-follow-up");
        expect(ids).not.toContain("follow-up");
      }
      if (v.shape === "unknown") {
        expect(ids).toContain("clarify-shape");
        expect(ids).not.toContain("no-follow-up");
        expect(ids[0]).not.toBe("gone");
      }
    }
    // 'reached-10' is conditional on the growth the tool cannot ask, so the adapter does not count it as definitive.
    expect(report(t.id).mismatches).toEqual([]);
  });

  it("discusses omission when radiation is unavailable and explicitly excludes a positive biopsy", () => {
    const t = tool("breast-surgery-choice");
    for (const a of enumerateToolAnswers(t)) {
      const ids = t.decide(a);
      if (a.extent === "multiple" || a.lowrisk !== "yes") expect(ids).not.toContain("radiotherapy-omission");
      else {
        expect(ids).toContain("radiotherapy-omission");
        if (a.nodes === "biopsy-positive") {
          expect(ids).toContain("axilla-clearance");
          expect(ids.indexOf("axilla-clearance")).toBeLessThan(ids.indexOf("radiotherapy-omission"));
        } else if (a.radiotherapy === "cannot") {
          expect(ids).toContain("previous-radiotherapy");
          expect(ids).not.toContain("mastectomy-indicated");
          expect(ids).not.toContain("radiotherapy-after-bcs");
        }
      }
    }
    expect(report(t.id).mismatches).toEqual([]);
  });

  it("reserves low-risk BCC options for the relevant risk, subtype and surgery preference", () => {
    const t = tool("bcc-low-risk-treatment");
    for (const a of enumerateToolAnswers(t)) {
      const ids = t.decide(a);
      if (a.immune === "yes" || a.site === "hzone" || a.subtype === "highrisk") {
        expect(ids).toContain("high-risk-surgery");
        for (const c of ["superficial-choice", "cream-what-it-costs", "nodular-not-superficial", "no-treatment", "curettage"]) expect(ids).not.toContain(c);
      }
      if (a.subtype === "nodular" || a.priority === "cure") expect(ids).not.toContain("cream-what-it-costs");
    }
    expect(report(t.id).mismatches).toEqual([]);
  });

  it("keeps T1b separate from the T2 and T3 population and identifies unasked fitness", () => {
    const t = tool("incidental-gallbladder-cancer");
    for (const a of enumerateToolAnswers(t).filter(v => v.t === "t1b")) {
      const ids = t.decide(a);
      expect(ids[0]).toBe("t1b-debate");
      expect(ids).not.toContain("re-resection");
      expect(ids).not.toContain("adjuvant");
    }
    // Fitness for a second operation is not asked and not assumed. "re-resection" conditions the operation on a fitness
    // assessment, so it is not definitive and the open dimension is not a mismatch; counted as definitive, it would be.
    expect(report(t.id).mismatches).toEqual([]);
    const adapter = TOOL_ADAPTERS[t.id]!;
    const undone = diffToolAgainst({ graph: g, tool: t, models: decisionModels, adapter: { ...adapter, definitiveCards: [...adapter.definitiveCards, "re-resection"] } });
    expect(undone.mismatches).toMatchObject([{ kind: "shown-undetermined-as-eligible", cardId: "re-resection",
      trigger: { t: ["t2", "t3"] }, missingDimensions: ["treatmentFitness"] }]);
  });

  it("finds no disagreement in the colorectal or TNBC aids, whose last differences were closed in Wave 14B", () => {
    for (const id of ["colorectal-adjuvant-chemotherapy", "tnbc-after-chemotherapy"]) expect(report(id).mismatches, id).toEqual([]);
    expect(all.mismatches).toBe(0);
    expect(all.vectorsWithMismatch).toBe(0);
  });

  it("does not assume fitness for borderline pancreatic combination treatment", () => {
    const t = tool("pancreatic-first-treatment");
    for (const a of enumerateToolAnswers(t).filter(v => v.stage === "borderline")) {
      const ids = t.decide(a);
      expect(ids[0]).toBe(a.fitness === "fit" ? "borderline-chemo-first" : "not-fit-for-surgery");
      if (a.fitness !== "fit") expect(ids).not.toContain("borderline-chemo-first");
      if (a.fitness === "not-fit") expect(ids).not.toContain("after-surgery-chemo");
    }
    // The fit metastatic card names gemcitabine with nab-paclitaxel beside FOLFIRINOX, and the adapter maps it to both.
    expect(report(t.id).mismatches).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Controls. A synthetic tool whose decide() is evaluateDecision() has nothing to report; the same tool with one routing
// fault put in is reported with exactly that fault. Together they show the engine finds faults rather than manufacturing them.

const polypModel = decisionModels.find(m => m.id === "gallbladder-polyp-decision")!;
const SIZES = ["le5", "6to9", "ge10"] as const;
const GROWTH = ["first", "stable-before-two-years", "stable-at-two-years", "grew-2mm-in-two-years", "reached-10", "gone"] as const;
const RISKS = ["none", "one-or-more", "uncertain"] as const;
const SYMPTOMS = ["unexplained-biliary", "absent-or-explained"] as const;

const cardFor = (id: string): ToolCard => ({ id, title: id, tone: "info", meaning: id, quotes: [{ text: id, source: { label: id, url: "https://example.org/" } }] });
const CARD_IDS = polypModel.options.map(o => o.id);

const adapter: ToolAdapter = {
  toolId: "synthetic-clean",
  assumptions: ["every question is the model's own dimension, so the answers are the situation"],
  definitiveCards: ["discharge", "cholecystectomy", "reached"],
  adapt: (a: Answers) => ({
    modelId: polypModel.id,
    situation: SituationSchema.parse({
      cancer: "gallbladder", polypSizeBand: [a.size], polypGrowth: [a.growth], polypRiskFactors: [a.risk], polypSymptoms: [a.symptoms], polypSurgery: ["fit-and-accepts"],
    }),
    cardToOptionMap: Object.fromEntries(CARD_IDS.map(id => [id, [id]])),
  }),
};

const syntheticTool = (decide: (a: Answers) => string[]): DecisionTool => ({
  id: "synthetic-clean", cancerId: "gallbladder", entityIds: [], title: "Synthetic", short: "Synthetic", lede: "Synthetic", icon: "polyp",
  guideline: { label: "synthetic", url: "https://example.org/" }, sources: [], asOf: "2026-12-11", questions: [], notes: [], links: [],
  inputs: [
    { id: "size", label: "size", icon: "ruler", options: SIZES.map(value => ({ value, label: value })) },
    { id: "growth", label: "growth", icon: "trend", options: GROWTH.map(value => ({ value, label: value })) },
    { id: "risk", label: "risk", icon: "shape", options: RISKS.map(value => ({ value, label: value })) },
    { id: "symptoms", label: "symptoms", icon: "pain", options: SYMPTOMS.map(value => ({ value, label: value })) },
  ],
  cards: CARD_IDS.map(cardFor),
  decide,
});

/** decide() that is evaluateDecision(): show exactly the cards of the options the model says apply. */
const mirror = (a: Answers): string[] =>
  evaluateDecision(g, polypModel, adapter.adapt(a).situation).filter(o => o.eligibility === "applies").map(o => o.id);

const run = (decide: (a: Answers) => string[], over: Partial<ToolAdapter> = {}) =>
  diffToolAgainst({ graph: g, tool: syntheticTool(decide), adapter: { ...adapter, ...over }, models: decisionModels });

describe("negative control and mutation controls", () => {
  it("a tool whose decide() mirrors evaluateDecision() has no mismatches over every vector", () => {
    const r = run(mirror);
    expect(r.vectors).toBe(3 * 6 * 3 * 2);
    expect(r.mismatches).toEqual([]);
    expect(r.vectorsWithMismatch).toBe(0);
    expect(r.raw).toEqual({ "shown-ineligible": 0, "shown-undetermined-as-eligible": 0, "contradictory-cards": 0, "omitted-eligible": 0 });
    // The control is not vacuous: the tool shows different cards for different answers, and every option is mapped.
    const shown = new Set(enumerateToolAnswers(syntheticTool(mirror)).map(a => mirror(a).join(",")));
    expect(shown.size).toBeGreaterThan(5);
    expect(r.coverage.optionsMapped).toBe(polypModel.options.length);
  });

  it("an extra card that the model rules out is reported as shown-ineligible, with the smallest witness", () => {
    const r = run(a => [...new Set([...mirror(a), "discharge"])]);
    const m = r.mismatches.find(x => x.kind === "shown-ineligible" && x.cardId === "discharge");
    expect(m).toBeDefined();
    // The extra card also sits beside surveillance or surgery, whose options conflict with it; nothing else is reported.
    expect(r.mismatches.every(x => x.cardId.split(" + ").includes("discharge"))).toBe(true);
    expect(r.mismatches.every(x => x.kind === "shown-ineligible" || x.kind === "contradictory-cards")).toBe(true);
    // The first answer of every question makes the polyp 5 mm or less, first scan, no risk factor, symptoms: discharge is out only because of symptoms.
    expect(m!.witnesses.map(w => w.blocking.join(","))).toContain("polypSymptoms");
    for (const w of m!.witnesses) expect(mirror(w.answers)).not.toContain("discharge");
  });

  it("a dropped card the model says applies is reported as omitted-eligible", () => {
    const r = run(a => mirror(a).filter(c => c !== "cholecystectomy"));
    expect(r.mismatches.length).toBeGreaterThan(0);
    expect(r.mismatches.every(x => x.kind === "omitted-eligible" && x.cardId === "cholecystectomy")).toBe(true);
    for (const w of r.mismatches[0]!.witnesses) expect(mirror(w.answers)).toContain("cholecystectomy");
  });

  it("two cards whose options conflict are reported as contradictory-cards", () => {
    const r = run(a => [...new Set([...mirror(a), "surveillance", "discharge"])]);
    const m = r.mismatches.find(x => x.kind === "contradictory-cards" && x.cardId === "discharge + surveillance");
    expect(m).toBeDefined();
    expect(m!.optionId).toBe("discharge x surveillance");
  });

  it("a definitive card shown while the dimension that decides it is open is reported as undetermined, with the dimension", () => {
    const open: Partial<ToolAdapter> = {
      adapt: a => {
        const ad = adapter.adapt(a);
        const { polypRiskFactors: _dropped, ...rest } = ad.situation;
        return { ...ad, situation: SituationSchema.parse(rest) };
      },
    };
    const r = run(a => [...new Set([...mirror(a), "discharge"])], open);
    const m = r.mismatches.find(x => x.kind === "shown-undetermined-as-eligible" && x.cardId === "discharge");
    expect(m).toBeDefined();
    expect(m!.missingDimensions).toContain("polypRiskFactors");
  });

  it("refuses an adapter that names a card the tool does not have, or an option the model does not have", () => {
    const badCard: Partial<ToolAdapter> = { adapt: a => ({ ...adapter.adapt(a), cardToOptionMap: { nonsense: ["discharge"] } }) };
    expect(() => run(mirror, badCard)).toThrow(/unknown card/);
    const badOption: Partial<ToolAdapter> = { adapt: a => ({ ...adapter.adapt(a), cardToOptionMap: { discharge: ["nonsense"] } }) };
    expect(() => run(mirror, badOption)).toThrow(/unknown option/);
    expect(() => run(() => ["nonsense"])).toThrow(/unknown card/);
  });
});
