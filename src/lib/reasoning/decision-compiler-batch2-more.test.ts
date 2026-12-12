import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import {
  DECISION_TOOLS, HAND_WRITTEN_DECISION_TOOLS, clientTool, decideClient, enumerateAnswers,
  type Answers, type DecisionTool,
} from "@/lib/decision-tools";
import { compileDecisionModelToTool, type CompileConfig, type CompiledAnswer, type DerivedQuestion, type QuoteRef } from "./decision-compiler";
import { actionEvidenceFailures, inspectToolSafety } from "./eval-v4-tool-safety";

const graph = argumentGraph();
const bcc = HAND_WRITTEN_DECISION_TOOLS.find(t => t.id === "bcc-low-risk-treatment")!;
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
    { ...p("hifu-cryotherapy", "focal"), companion: { radical, risk: [...lower, "cpg4-5"] } },
    { ...p("continence-services", ["continence", 1], ["continence", 2], "continence", ["continence", 3]), companion: { priority: ["continence"] } },
    { ...p("sexual-services", ["sexual", 1], ["sexual", 2], ["sexual", 3], "sexual"), companion: { priority: ["sexual"] } },
    { ...p("progression-and-follow-up", "follow-up", "relapse", ["relapse", 2], ["relapse", 1]), companion: { priority: ["progression"] } },
    { ...p("decision-aid-and-nomograms", "aid", ["aid", 1], ["aid", 2]), companion: { priority: ["unsure"] } },
  ],
  uncarded: [
    { option: "opt-prostate-surveillance", branches: [0, 1], reason: "The CPG 1 to 3 recommendations and protocol describe surveillance together with alternatives." },
    ...["ebrt", "ebrt-adt", "ebrt-high", "ebrt-extended"].map(id => ({
      option: "opt-prostate-" + id, branches: [0], reason: "The CPG, radiotherapy schedule and hormone cards cover the regimens together.",
    })),
  ],
};

// The classic BCC screen distinguishes a high-risk site OR subtype from immune suppression alone.
// With neither, a face or scalp site still leaves clinical risk open. A preference about appearance
// or visits cannot establish that excision is unsuitable. The surgery comparison is always available.
const screen = ({ subtype, site, immune }: Answers) =>
  subtype === "highrisk" || site === "hzone" ? "mohs" : immune === "yes" ? "immune" : site === "lowrisk" ? "low" : "open";
const high = ["mohs", "immune"];
const other = ["low", "open"];
const b = wording(bcc, "bcc-");
const bccPresentation = presentation(bcc, {
  subtype: { superficial: { bccSubtype: ["superficial"] }, nodular: { bccSubtype: ["nodular"] }, highrisk: { bccSubtype: ["other"] } },
  priority: { cure: { bccExcision: ["suitable-and-accepted"] } },
});
const screenQuestion: DerivedQuestion = {
  id: "screen", label: "Risk features from the biopsy, site and medicines", from: ["subtype", "site", "immune"],
  answers: [
    ...high.map(value => ({ value, set: { bccRisk: ["high"] } })),
    { value: "low", set: { bccRisk: ["low"] } }, { value: "open", set: {} },
  ],
  derive: screen,
};
const bccConfig: CompileConfig = {
  ...bccPresentation,
  questions: [...bccPresentation.questions, {
    id: screenQuestion.id, label: screenQuestion.label, icon: "flag",
    options: screenQuestion.answers.map(o => ({ ...o, label: o.value })),
  }],
  unasked: [{ dimension: "bccPresentation", label: "Whether this is the first occurrence", reason: "The nodular question does not establish whether the lesion has come back." }],
  cards: [
    { ...b("immunosuppressed", "immune", ["transplant", 1], "transplant"), companion: { immune: ["yes"] } },
    { ...b("high-risk-surgery", "mohs-selection", "avoid-topicals", ["risk", 3], "review-scope"), companion: { screen: high } },
    { ...b("mohs-site", ["mohs-selection", 3], "mohs-primary", "mohs-recurrent"), companion: { screen: ["mohs"] } },
    { ...b("mohs-day", ["mohs-time", 2], ["mohs-time", 3], ["mohs-time", 1]), companion: { screen: ["mohs"] } },
    { ...b("radiotherapy", "rt-recurrence", "rt-appearance", "rt-exclusions"), companion: { screen: high, priority: ["avoid"] } },
    { ...b("cure-priority", "excision", ["sins-control", 2], ["mohs-primary", 2]), companion: { screen: other, priority: ["cure"] } },
    { ...b("superficial-choice", "alternatives", "dutch-control", ["alternatives", 1]), option: "bcc-imiquimod" },
    { ...b("nodular-not-superficial", "alternatives", "pdt-nodular", "sins-control"), option: "bcc-nodular-imiquimod" },
    { ...b("cream-what-it-costs", "sins-harms", ["sins-harms", 2]), companion: { screen: other, subtype: ["superficial"], priority: ["look", "avoid"] } },
    { ...b("no-treatment", "observation"), companion: { screen: ["low"], priority: ["avoid"] } },
    { ...b("cosmetic", "imi-appearance", ["imi-appearance", 1], "pdt-appearance"), companion: { screen: other, priority: ["look"] } },
    { ...b("time-cost", "mohs-time", ["mohs-time", 3], "stitches"), companion: { screen: other, priority: ["time"] } },
    { ...b("curettage", "curettage", ["curettage", 1]), companion: { screen: ["low"] } },
    { ...b("surgery-highest", "sins-control"), option: "bcc-excision" },
    { ...b("follow-up", "new-primary", "follow"), companion: {} },
  ],
  uncarded: [
    { option: "bcc-mohs", branches: [0], reason: "The high-risk card discusses surgery. The site and day cards need the site or subtype flag specifically." },
    { option: "bcc-watch", branches: [0], reason: "The classic aid discusses observation only on the trunk or limbs when avoiding surgery is a priority." },
    ...["bcc-fluorouracil", "bcc-pdt"].map(option => ({ option, branches: [0], reason: "The superficial choice card quotes the three treatments together." })),
  ],
};

// Batch 2 supports derived eligibility, but companion patterns can only name real inputs.
// In this fixture compile the screen in the last input slot, then supply that slot from
// the three original answers on the server and a derived table in the browser. This keeps
// the four-question interface and exercises the unmodified eligibility program interpreter.
function compileBcc(): DecisionTool {
  const model = decisionModels.find(m => m.id === "bcc-treatment-decision")!;
  const d = screenQuestion;
  const raw = compileDecisionModelToTool(graph, model, bccConfig);
  const inputs = raw.inputs.slice(0, -1);
  const withScreen = (a: Answers) => ({ ...a, [d.id]: d.derive(a) });
  const from = d.from.map(id => inputs.findIndex(i => i.id === id));
  const table = enumerateAnswers({ inputs: from.map(i => inputs[i]) }).map(a => d.answers.findIndex(o => o.value === d.derive(a)));
  const { program, status } = raw.compiled!;
  const decide = (a: Answers) => raw.decide(withScreen(a));
  // Discard witnesses for impossible combinations of the screen and its inputs.
  const witnesses: Record<string, Answers> = {};
  const answers = enumerateAnswers({ inputs });
  for (const a of answers) for (const id of decide(a)) witnesses[id] ??= a;
  return {
    ...raw, inputs, decide,
    compiled: {
      ...raw.compiled!, status: a => status(withScreen(a)), space: answers.length, witnesses,
      program: { ...program, answers: program.answers.slice(0, -1), derived: [{ from, size: d.answers.length, table }] },
    },
  };
}

const prostateShadow = compileDecisionModelToTool(graph, decisionModels.find(m => m.id === "prostate-localised-decision")!, prostateConfig);

// One-based positions of classic passages with no verbatim match ANYWHERE in claim evidence.
// Do not treat them as transcriptions. Quote full graph lines with their own URLs instead,
// without the classic captions in the grade field. No exception is made for routing or safety.
const reviewedDifferences = {
  [bcc.id]: {
    "surgery-highest": [1, 2], // Review conclusion absent, SINS typography differs.
    "superficial-choice": [2, 3], // Full confidence interval wording and leaflet punctuation.
    "nodular-not-superficial": [2, 3], // Full review result, no SINS dosing sentence.
    "high-risk-surgery": [3, 4], // Leaflet excerpt and review study count absent as quoted.
    "mohs-site": [1, 2], // Only the tissue-sparing example and separate trial arms are held.
    "mohs-day": [1, 2], // Separate leaflet lines, no closing comments on fatigue or extra stages.
    curettage: [1, 2], // Margin and no-stitches lines only, no wound-care instructions.
    "cure-priority": [2, 3], // Joined SINS interpretation and abridged review comparison.
    "cream-what-it-costs": [1, 2], // Separate harms, first-year timing is a defeater, not a claim line.
    cosmetic: [1, 2], // Separate results and full intervals.
    "time-cost": [1, 2], // No SINS schedule or waiting-list statement in claim evidence.
    radiotherapy: [1, 2], // Separate results and leaflet exclusion, no treatment schedule.
    "no-treatment": [1, 2], // Dash differs, leaflet reassurance about spread absent.
    immunosuppressed: [2], // Separate SCC and BCC lines.
    "follow-up": [2], // The charity example is present without the lead-in.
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
    "hifu-cryotherapy": [2, 3], // The controlled-trial restriction is held without the rationale.
    "progression-and-follow-up": [4], // Nonbreaking hyphen in the six-month interval.
    "decision-aid-and-nomograms": [2, 3, 4], // Two nomogram lines, no final shared-decision prompts.
  },
};

for (const [classic, shadow, vectors, model] of [
  [bcc, compileBcc(), 72, "bcc-treatment-decision"],
  [prostate, prostateShadow, 60, "prostate-localised-decision"],
] as const) describe(`Compiler batch 2: ${classic.id} shadow`, () => {
  const answers = enumerateAnswers(classic);
  it("keeps the classic aid served and every input and safety annotation intact", () => {
    expect(DECISION_TOOLS.filter(t => t.id === classic.id)).toEqual([classic]);
    expect(shadow.id).toBe(classic.id);
    expect(shadow.compiled).toMatchObject({ shadow: true, model, space: vectors });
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
    expect(actionEvidenceFailures(graph, shadow)).toEqual({ checked: classic === bcc ? 2 : 0, failed: [] });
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
