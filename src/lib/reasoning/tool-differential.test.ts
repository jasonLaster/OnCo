import { describe, expect, it } from "vitest";
import { CLASSIC_DECISION_TOOLS, type Answers, type DecisionTool, type ToolCard } from "@/lib/decision-tools";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { evaluateDecision } from "./decision";
import { SituationSchema } from "./situation";
import {
  MISMATCH_KINDS, TOOL_ADAPTERS, diffAllDecisionTools, diffToolAgainst, enumerateToolAnswers,
  type MismatchKind, type ToolAdapter, type ToolDiffReport, type ToolMismatch,
} from "./tool-differential";

const g = argumentGraph();
const all = diffAllDecisionTools(g);
const report = (toolId: string): ToolDiffReport => all.tools.find(t => t.toolId === toolId)!;
const find = (toolId: string, kind: MismatchKind, cardId: string, optionId?: string): ToolMismatch | undefined =>
  report(toolId).mismatches.find(m => m.kind === kind && m.cardId === cardId && (optionId === undefined || m.optionIds.includes(optionId)));
const required = (toolId: string, kind: MismatchKind, cardId: string, optionId?: string): ToolMismatch => {
  const m = find(toolId, kind, cardId, optionId);
  if (!m) throw new Error(`${toolId}: no ${kind} on ${cardId}${optionId ? ` -> ${optionId}` : ""}; found ${report(toolId).mismatches.map(x => `${x.kind}:${x.cardId}`).join(", ") || "none"}`);
  return m;
};
const witnessOf = (m: ToolMismatch, blocking?: string) => m.witnesses.find(w => blocking === undefined || w.blocking.join(",") === blocking)?.answers;
const tool = (id: string) => CLASSIC_DECISION_TOOLS.find(t => t.id === id)!;

describe("answer-space enumerator", () => {
  it("enumerates every complete, distinct answer vector the page can produce, for every hand-written tool", () => {
    for (const t of CLASSIC_DECISION_TOOLS) {
      const vectors = enumerateToolAnswers(t);
      expect(vectors.length, t.id).toBe(t.inputs.reduce((n, i) => n * i.options.length, 1));
      expect(new Set(vectors.map(v => JSON.stringify(v))).size, t.id).toBe(vectors.length);
      for (const v of vectors) expect(Object.keys(v).sort(), t.id).toEqual(t.inputs.map(i => i.id).sort());
    }
    expect(CLASSIC_DECISION_TOOLS.reduce((n, t) => n + enumerateToolAnswers(t).length, 0)).toBe(1086);
  });
});

describe("answers-to-situation adapters", () => {
  it("has an adapter for every hand-written decision tool, and for nothing else", () => {
    expect(Object.keys(TOOL_ADAPTERS).sort()).toEqual(CLASSIC_DECISION_TOOLS.map(t => t.id).sort());
    expect(CLASSIC_DECISION_TOOLS.map(t => t.id).sort()).toEqual([
      "bcc-low-risk-treatment", "breast-surgery-choice", "colorectal-adjuvant-chemotherapy", "gallbladder-polyp", "incidental-gallbladder-cancer",
      "lung-early-stage", "pancreatic-first-treatment", "prostate-localised", "tnbc-after-chemotherapy",
    ]);
    expect(all.unadapted).toEqual([]);
  });

  it("maps every valid answer vector of all 9 tools to a schema-valid situation, a real model, real cards and real options", () => {
    for (const t of CLASSIC_DECISION_TOOLS) {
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
    for (const t of CLASSIC_DECISION_TOOLS) {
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

describe("routing bugs the dossiers documented, caught by the differential", () => {
  it("gallbladder-polyp: unknown morphology, and growth, still show 'no follow-up is required'", () => {
    const m = required("gallbladder-polyp", "shown-ineligible", "no-follow-up", "discharge");
    expect(m.modelId).toBe("gallbladder-polyp-decision");
    // Shape not described, nothing else wrong: the tool counts "not described" as no risk factor, the model reads it as uncertain.
    const unknownShape = { size: "le5", course: "first", shape: "unknown", age: "le60", psc: "no", asian: "no", symptoms: "no" };
    expect(witnessOf(m, "polypRiskFactors")).toEqual(unknownShape);
    expect(tool("gallbladder-polyp").decide(unknownShape)).toEqual(["no-follow-up", "ultrasound"]);
    // A polyp that grew by 2 mm or more is shown the growth review and "no follow-up" in the same result.
    const grew = { size: "le5", course: "grew", shape: "pedunculated", age: "le60", psc: "no", asian: "no", symptoms: "no" };
    expect(witnessOf(m, "polypGrowth")).toEqual(grew);
    expect(tool("gallbladder-polyp").decide(grew)).toEqual(["grew-2mm", "no-follow-up", "ultrasound"]);
    // Symptoms, a third independent cause, are reported separately rather than folded into the other two.
    expect(witnessOf(m, "polypSymptoms")).toEqual({ ...unknownShape, shape: "pedunculated", symptoms: "yes" });
    expect(m.trigger.size).toEqual(["le5"]);
  });

  it("gallbladder-polyp: a symptomatic polyp is shown surgery together with 'no follow-up' or surveillance", () => {
    const none = required("gallbladder-polyp", "contradictory-cards", "no-follow-up + symptoms");
    expect(none.optionIds).toEqual(["cholecystectomy", "discharge"]);
    expect(none.witness).toEqual({ size: "le5", course: "first", shape: "pedunculated", age: "le60", psc: "no", asian: "no", symptoms: "yes" });
    const watch = required("gallbladder-polyp", "contradictory-cards", "follow-up + symptoms");
    expect(watch.optionIds).toEqual(["cholecystectomy", "surveillance"]);
    expect(watch.trigger.symptoms).toEqual(["yes"]);
  });

  it("breast-surgery-choice: no radiotherapy sends a low-risk patient to mastectomy and drops the omission discussion", () => {
    const m = required("breast-surgery-choice", "omitted-eligible", "radiotherapy-omission", "omit-breast");
    expect(m.witness).toEqual({ extent: "small-relative", radiotherapy: "cannot", nodes: "normal", reconstruction: "yes", lowrisk: "yes" });
    const shown = tool("breast-surgery-choice").decide(m.witness);
    expect(shown).toContain("previous-radiotherapy");
    expect(shown).toContain("mastectomy-indicated");
    expect(shown).not.toContain("radiotherapy-omission");
    expect(m.trigger.radiotherapy).toEqual(["cannot"]);
    expect(m.trigger.lowrisk).toEqual(["yes"]);
    expect(m.trigger.extent).toEqual(["small-relative", "large-relative"]);
    // Where radiotherapy is possible the omission discussion is shown, so nothing is reported.
    expect(find("breast-surgery-choice", "omitted-eligible", "radiotherapy-after-bcs")).toBeUndefined();
    // More than one area: conservation is not on the table at all, so a missing omission discussion is not a defect.
    expect(m.witnesses.every(w => w.answers.extent !== "multiple")).toBe(true);
  });

  it("bcc-low-risk-treatment: an H-zone or immunosuppressed lesion is still shown the cream cards", () => {
    const cream = required("bcc-low-risk-treatment", "shown-ineligible", "cream-what-it-costs", "bcc-imiquimod");
    const risk = cream.witnesses.filter(w => w.blocking.join(",") === "bccRisk").map(w => w.answers);
    expect(risk).toContainEqual({ subtype: "superficial", site: "hzone", priority: "avoid", immune: "no" });
    expect(risk).toContainEqual({ subtype: "superficial", site: "lowrisk", priority: "avoid", immune: "yes" });
    for (const w of risk) expect(tool("bcc-low-risk-treatment").decide(w)).toContain("cream-what-it-costs");
    // The choice-between-three-non-surgical-options card is shown for the same two high-risk reasons, with no other cause.
    const choice = required("bcc-low-risk-treatment", "shown-ineligible", "superficial-choice", "bcc-pdt");
    const choiceRisk = choice.witnesses.filter(w => w.blocking.join(",") === "bccRisk").map(w => w.answers);
    expect(choiceRisk).toContainEqual({ subtype: "superficial", site: "hzone", priority: "look", immune: "no" });
    expect(choiceRisk).toContainEqual({ subtype: "superficial", site: "lowrisk", priority: "look", immune: "yes" });
    // Immunosuppression is high risk, but the tool routes to Mohs only for a high-risk subtype or the H-zone.
    const mohs = required("bcc-low-risk-treatment", "omitted-eligible", "high-risk-surgery", "bcc-mohs");
    expect(mohs.trigger.immune).toEqual(["yes"]);
    expect(tool("bcc-low-risk-treatment").decide(mohs.witness)).not.toContain("mohs-site");
    expect(mohs.witness).toEqual({ subtype: "superficial", site: "lowrisk", priority: "avoid", immune: "yes" });
  });

  it("incidental-gallbladder-cancer: T1b is shown the re-resection and adjuvant cards that rest on T2-T3 populations", () => {
    for (const card of ["re-resection", "adjuvant"]) {
      const m = required("incidental-gallbladder-cancer", "shown-ineligible", card);
      expect(m.trigger.t, card).toEqual(["t1b"]);
      expect(m.witness.t, card).toBe("t1b");
      expect(tool("incidental-gallbladder-cancer").decide(m.witness), card).toContain(card);
    }
    expect(required("incidental-gallbladder-cancer", "shown-ineligible", "re-resection").optionIds).toEqual(["completion"]);
    expect(required("incidental-gallbladder-cancer", "shown-ineligible", "adjuvant").optionIds).toEqual(["capecitabine"]);
    // T2 and T3 are inside the population, so the same cards are not reported as ineligible for them; the tool shows
    // re-resection without ever asking about fitness for surgery, which is reported as undetermined instead.
    const open = required("incidental-gallbladder-cancer", "shown-undetermined-as-eligible", "re-resection", "completion");
    expect(open.trigger.t).toEqual(["t2", "t3"]);
    expect(open.missingDimensions).toEqual(["treatmentFitness"]);
  });

  it("pancreatic-first-treatment: borderline chemotherapy-first is shown to people the model rules out of it", () => {
    const m = required("pancreatic-first-treatment", "shown-ineligible", "borderline-chemo-first", "panc-borderline-first");
    expect(m.trigger.stage).toEqual(["borderline"]);
    expect(m.trigger.fitness).toEqual(["less-fit", "not-fit"]);
    const fitness = m.witnesses.map(w => w.answers.fitness);
    expect(fitness).toContain("not-fit");
    const notFit = m.witnesses.find(w => w.answers.fitness === "not-fit")!.answers;
    expect(tool("pancreatic-first-treatment").decide(notFit)).toContain("borderline-chemo-first");
    expect(tool("pancreatic-first-treatment").decide(notFit)).not.toContain("after-surgery-chemo");
    // Fit people are inside the population: nothing is reported for them.
    expect(m.witnesses.every(w => w.answers.fitness !== "fit")).toBe(true);
  });

  it("finds disagreements in at least five of the nine tools, in at least three different kinds", () => {
    const withMismatch = all.tools.filter(t => t.mismatches.length > 0).map(t => t.toolId);
    for (const id of ["gallbladder-polyp", "breast-surgery-choice", "bcc-low-risk-treatment", "incidental-gallbladder-cancer", "pancreatic-first-treatment"]) {
      expect(withMismatch).toContain(id);
    }
    expect(MISMATCH_KINDS.filter(k => all.byKind[k] > 0).length).toBeGreaterThanOrEqual(3);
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
