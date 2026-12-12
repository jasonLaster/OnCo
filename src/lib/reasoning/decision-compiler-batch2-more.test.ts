import { describe, expect, it } from "vitest";
import { pancreaticFirstTreatmentCompiledConfig as pancreaticConfig } from "@/data/compiled-tools/pancreatic-first-treatment";
import { compiledToolConfig } from "@/lib/compiled-decision-tools";
import { safetyRegimens } from "./patient-safety";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import {
  DECISION_TOOLS, HAND_WRITTEN_DECISION_TOOLS, REFERENCE_DECISION_TOOLS, clientTool, decideClient, enumerateAnswers, toolById,
  type DecisionTool,
} from "@/lib/decision-tools";
import { compileDecisionModelToTool, type CompileConfig, type CompiledAnswer, type QuoteRef } from "./decision-compiler";
import { actionEvidenceFailures, inspectToolSafety } from "./eval-v4-tool-safety";

const graph = argumentGraph();
const pancreatic = HAND_WRITTEN_DECISION_TOOLS.find(t => t.id === "pancreatic-first-treatment")!;
const pancreaticModel = decisionModels.find(m => m.id === "pancreatic-first-decision")!;
// Served in the hand-written aid's place since Wave 20A: the registry's aid is the one checked here.
const pancreaticServed = toolById(pancreatic.id)!;
const prostate = HAND_WRITTEN_DECISION_TOOLS.find(t => t.id === "prostate-localised")!;

// Share presentation and safety annotations, never the classic decide function or its quotations.
function presentation(t: DecisionTool, sets: Record<string, Record<string, CompiledAnswer["set"]>>) {
  return {
    status: "shadow" as const, toolId: t.id, cancerId: t.cancerId, entityIds: t.entityIds,
    title: t.title, short: t.short, lede: t.lede, icon: t.icon, guideline: t.guideline,
    toolQuestions: t.questions, notes: t.notes, links: t.links, asOf: t.asOf,
    questions: t.inputs.map(i => ({
      ...i, options: i.options.map(({ riskFeature, ...o }) => ({
        ...o, ...(riskFeature ? { riskFeature: true as const } : {}), set: sets[i.id]?.[o.value],
      })),
    })),
  };
}

function wording(t: DecisionTool, prefix: string) {
  return (id: string, ...lines: (string | [string, number])[]) => {
    const c = t.cards.find(c => c.id === id)!;
    const { title, meaning, questions, links, tone, action, subject, intensity, qualifies, supportingClaim } = c;
    const quotes: QuoteRef[] = lines.map(ref => typeof ref === "string"
      ? { claim: prefix + ref } : { claim: prefix + ref[0], line: ref[1] });
    return { id, title, meaning, questions, links, safety: { tone, action, subject, intensity, qualifies, supportingClaim }, quotes };
  };
}

const p = wording(prostate, "prostate-");
const radical = ["considering", "prefer-avoid"];
const lower = ["cpg1", "cpg2", "cpg3"];
const box = { radical, risk: [...lower, "unknown"] };

// NICE's group recommendations describe several options together. They lead the pooled trial
// results, then the selected concern leads the remaining harms. No preference changes eligibility.
const prostateConfig: CompileConfig = {
  ...presentation(prostate, {
    risk: { cpg1: { prostateCpg: ["1"] }, cpg2: { prostateCpg: ["2"] }, cpg3: { prostateCpg: ["3"] }, "cpg4-5": { prostateCpg: ["4", "5"] } },
    radical: {
      considering: { radicalTreatment: ["considering"] }, "prefer-avoid": { radicalTreatment: ["prefer-avoid"] },
      "not-suitable": { radicalTreatment: ["not-suitable"] },
    },
  }),
  unasked: [],
  cards: [
    { ...p("not-suitable-watchful-waiting", "waiting", ["waiting", 2], ["waiting", 1]), option: "opt-prostate-waiting" },
    { ...p("risk-unknown", "risk", ["risk", 1], ["risk", 2]), companion: { risk: ["unknown"] }, lead: { radical } },
    { ...p("cpg1-active-surveillance", "cpg1", ["cpg1", 1]), companion: { radical, risk: ["cpg1"] }, lead: {} },
    { ...p("cpg2-three-way-choice", "cpg2", "box"), companion: { radical, risk: ["cpg2"] }, lead: {} },
    { ...p("cpg3-radical-first", "cpg3", "switch"), companion: { radical, risk: ["cpg3"] }, lead: {} },
    { ...p("cpg4-5-no-surveillance", "high", ["high", 1], ["high", 2]), companion: { radical, risk: ["cpg4-5"] } },
    { ...p("protect-survival", "box-survival", "box-progression", "protect-deaths", "protect-spread"), companion: box, lead: {} },
    { ...p("protect-urinary", "box-urinary", "pads", ["pads", 1], "late-pads"), companion: box },
    { ...p("protect-sexual", "box-sexual", "erections", ["erections", 1], ["counselling", 1]), companion: box, lead: { priority: ["sexual"] } },
    { ...p("protect-bowel", "box-bowel", "leakage", ["counselling", 5]), companion: box, lead: { priority: ["progression"] } },
    { ...p("adt-with-radiotherapy", "adt", ["adt", 1], "extension"), companion: { radical, risk: ["cpg2", "cpg3", "cpg4-5"] } },
    { ...p("radiotherapy-schedule", "schedule", "boost"), companion: { radical } },
    { ...p("docetaxel-high-risk", "docetaxel", ["docetaxel-box", 1], "docetaxel-harms"), companion: { radical, risk: ["cpg4-5"] } },
    { ...p("surveillance-protocol", "surveillance", ["surveillance", 3], ["surveillance", 4], ["switch", 1]), companion: { radical, risk: lower } },
    // Surgery spans every CPG where radical treatment is on the table. Its counselling card
    // remains visible (with undetermined status) when the team has yet to assign a group.
    { ...p("warned-before-treatment", "counselling", ["counselling", 4], ["counselling", 3], ["counselling", 2]), option: "opt-prostate-surgery" },
    { ...p("hifu-cryotherapy", "focal", ["focal", 1], ["focal", 2]), companion: { radical, risk: [...lower, "cpg4-5"] } },
    { ...p("continence-services", ["continence", 1], ["continence", 2], "continence", ["continence", 3]), companion: { priority: ["continence"] } },
    { ...p("sexual-services", ["sexual", 1], ["sexual", 2], ["sexual", 3], "sexual"), companion: { priority: ["sexual"] } },
    { ...p("progression-and-follow-up", "follow-up", "relapse", ["relapse", 2], ["relapse", 1]), companion: { priority: ["progression"] } },
    { ...p("decision-aid-and-nomograms", "aid", ["aid", 1], ["aid", 2], ["aid", 3], ["aid", 4]), companion: { priority: ["unsure"] } },
  ],
  uncarded: [
    { option: "opt-prostate-surveillance", branches: [0, 1], reason: "The CPG 1 to 3 recommendations and protocol describe surveillance together with alternatives." },
    ...["ebrt", "ebrt-adt", "ebrt-high", "ebrt-extended"].map(id => ({
      option: "opt-prostate-" + id, branches: [0], reason: "The CPG, radiotherapy schedule and hormone cards cover the regimens together.",
    })),
  ],
};

const prostateShadow = compileDecisionModelToTool(graph, decisionModels.find(m => m.id === "prostate-localised-decision")!, prostateConfig);

// One-based positions of classic passages with no verbatim match ANYWHERE in claim evidence.
// Do not treat them as transcriptions. Quote full graph lines with their own URLs instead,
// without the classic captions in the grade field. No exception is made for routing or safety.
const reviewedDifferences = {
  [pancreatic.id]: {
    "surgery-first": [2], // The OnCo summary rows are not primary quotations.
    "borderline-chemo-first": [2, 3, 4],
    "jaundice-before-chemo-stent": [2],
    "not-fit-for-surgery": [1, 2],
    "after-surgery-chemo": [4],
    "locally-advanced-chemo": [4],
    "metastatic-fit": [2],
    "metastatic-not-fit": [2],
    "unresectable-jaundice-stent": [3],
    team: [3],
  },
  [prostate.id]: {
    "risk-unknown": [2, 3], // Full NICE table rows.
    "cpg1-active-surveillance": [1, 2], // List punctuation and a longer definition.
    "protect-survival": [1, 2, 3], // Full box entries and original ProtecT typography.
    "protect-urinary": [1, 2], // Full box entry and two separate pad-use sentences.
    "protect-sexual": [1], "protect-bowel": [1], // Full box entries.
    "surveillance-protocol": [2, 3], // Complete rows with the protocol qualifications.
    "docetaxel-high-risk": [1, 2, 3], // Full recommendation and box passages.
    "warned-before-treatment": [1], // List punctuation.
    "hifu-cryotherapy": [3], // NICE now prints "HealthTech guidance" where the classic quotes "interventional procedures guidance".
    "progression-and-follow-up": [4], // Nonbreaking hyphen in the six-month interval.
    "decision-aid-and-nomograms": [2], // Two nomogram lines.
  },
};

for (const [classic, shadow, vectors, model, served] of [
  [pancreatic, pancreaticServed, 24, pancreaticModel.id, true],
  [prostate, prostateShadow, 60, "prostate-localised-decision", false],
] as const) describe(`Compiler: ${classic.id} ${served ? "served" : "shadow"}`, () => {
  const answers = enumerateAnswers(classic);
  it("keeps a single served aid and every input and safety annotation intact", () => {
    // One aid serves the id: the classic one, or (localised prostate, once registered) the aid compiled from the model.
    const live = DECISION_TOOLS.filter(t => t.id === classic.id);
    expect(live).toHaveLength(1);
    if (live[0] !== classic) expect(live[0].compiled?.model).toBe(model);
    if (served) expect(live[0]).toBe(shadow);
    expect(shadow.id).toBe(classic.id);
    expect(shadow.compiled).toMatchObject({ model, space: vectors });
    expect(shadow.compiled!.shadow).toBe(served ? undefined : true);
    expect(shadow.inputs).toEqual(classic.inputs);
    expect(shadow.cards.map(c => c.id).sort()).toEqual(classic.cards.map(c => c.id).sort());
    for (const c of classic.cards) {
      const s = shadow.cards.find(x => x.id === c.id)!;
      expect({ ...s, quotes: [] }, c.id).toEqual({ ...c, quotes: [] });
      const witness = shadow.compiled!.witnesses[c.id];
      expect(witness, c.id).toBeDefined();
      expect(shadow.decide(witness)).toContain(c.id);
    }
  });

  it(`matches the headline, every card and its order on all ${vectors} vectors`, () => {
    expect(answers).toHaveLength(vectors);
    for (const a of answers) expect(shadow.decide(a), JSON.stringify(a)).toEqual(classic.decide(a));
  });

  it("replays the serialized browser program with identical cards and statuses", () => {
    const client = JSON.parse(JSON.stringify(clientTool(shadow))) as ReturnType<typeof clientTool>;
    expect(client.logic.kind).toBe("program");
    for (const a of answers) {
      const status = shadow.compiled!.status(a);
      const browser = decideClient(client, a).map(d => [d.card.id, d.status]);
      expect(browser, JSON.stringify(a)).toEqual(shadow.decide(a).map(id => [id, status[id]]));
    }
  });

  it("passes the safety and action evidence checks with the same coverage", () => {
    const audit = inspectToolSafety(shadow);
    expect(audit.vectors).toBe(vectors);
    expect(audit.failures).toEqual({ unknown: [], contradictions: [], risk: [], fitness: [], total: [] });
    expect(audit).toEqual(inspectToolSafety(classic));
    expect(actionEvidenceFailures(graph, shadow)).toEqual({ checked: classic === pancreatic ? 2 : 0, failed: [] });
  });

  it("quotes only verbatim graph lines and pins the cards whose quotations differ", () => {
    const changed: Record<string, number[]> = {};
    const lines = new Set<string>(), citations = new Set<string>();
    for (const claim of graph.claims.values()) for (const e of claim.evidence) {
      const cited = e.result ? graph.results.get(e.result) : undefined;
      const source = e.quote ?? cited?.result.source;
      if (!source) continue;
      const url = source.url?.startsWith("https://") ? source.url : `https://pubmed.ncbi.nlm.nih.gov/${cited?.pmid}/`;
      lines.add(source.text);
      citations.add(url + "\n" + source.text);
    }
    for (const c of classic.cards) {
      const quotes = shadow.cards.find(x => x.id === c.id)!.quotes;
      expect(quotes.length, c.id).toBeGreaterThan(0);
      for (const q of quotes) {
        expect(q.text.trim().length, c.id).toBeGreaterThan(0);
        expect(citations.has(q.source.url + "\n" + q.text), c.id).toBe(true);
        expect(q.source.url).toMatch(/^https:\/\//);
      }
      // Every classic passage that CAN be quoted intact must survive, in order.
      const held = c.quotes.filter(q => lines.has(q.text)).map(q => q.text);
      expect(quotes.map(q => q.text).filter(text => held.includes(text)), c.id).toEqual(held);
      const missing = c.quotes.flatMap((q, i) => lines.has(q.text) ? [] : [i + 1]);
      if (missing.length) changed[c.id] = missing;
    }
    expect(changed).toEqual(reviewedDifferences[classic.id]);
  });
});

describe("Compiler batch 3: pancreatic first treatment", () => {
  it("serves the compiled aid in the classic slot and keeps borderline fitness separate from jaundice", () => {
    expect(compiledToolConfig(pancreaticModel.id)).toBe(pancreaticConfig);
    expect(pancreaticConfig.status).toBe("served");
    expect(DECISION_TOOLS.find(t => t.id === pancreatic.id)).toBe(pancreaticServed);
    expect(DECISION_TOOLS.indexOf(pancreaticServed)).toBe(HAND_WRITTEN_DECISION_TOOLS.indexOf(pancreatic));
    expect(REFERENCE_DECISION_TOOLS).toContain(pancreatic);
    expect(toolById(pancreaticModel.id)).toBeUndefined();
    for (const a of enumerateAnswers(pancreatic).filter(a => a.stage === "borderline")) {
      const ids = pancreaticServed.decide(a);
      expect(ids[0]).toBe(a.fitness === "fit" ? "borderline-chemo-first" : "not-fit-for-surgery");
      expect(ids.includes("borderline-chemo-first")).toBe(a.fitness === "fit");
      expect(ids.includes("after-surgery-chemo")).toBe(a.fitness !== "not-fit");
      expect(ids.includes("jaundice-before-chemo-stent")).toBe(a.jaundice === "yes");
    }
  });

  it("checks both locally advanced chemotherapy regimens separately", () => {
    const local = pancreaticModel.options.find(o => o.id === "panc-local-combination")!;
    expect(safetyRegimens(local)).toEqual([
      ["folfirinox", "fluorouracil", "leucovorin", "irinotecan", "oxaliplatin"],
      ["gemcitabine-nab-paclitaxel", "gemcitabine", "nab-paclitaxel"],
    ]);
  });
});
