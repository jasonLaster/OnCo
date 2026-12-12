import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { COMPILED_MODEL_IDS, compiledToolConfig } from "@/lib/compiled-decision-tools";
import {
  CLASSIC_DECISION_TOOLS, DECISION_TOOLS, HAND_WRITTEN_DECISION_TOOLS, REFERENCE_DECISION_TOOLS, clientTool, decideClient, enumerateAnswers, runProgram,
  type Answers, type EligibilityProgram, type ToolInput,
} from "@/lib/decision-tools";
import { optionSituations } from "./decision";
import { GAP_CARD_ID, buildCardEvidenceMeta, compileDecisionModelToTool, type CardSpec, type CompileConfig } from "./decision-compiler";
import { actionEvidenceFailures, inspectToolSafety } from "./eval-v4-tool-safety";
import type { Dimension } from "./situation";

/**
 * STAGE P5, COMPILER BATCH 2: the platform that lets a compiled aid replace a hand-written one with no change a reader
 * could see. The proof of concept is a shadow compile of the gallbladder polyp aid from `gallbladder-polyp-decision`,
 * written here and nowhere else: it is never served (`status: "shadow"`), and the hand-written aid stays the one
 * readers get until the owner decides otherwise.
 *
 * What the batch adds, and what each invariant below holds:
 *
 *  - derived questions: the guideline's "one or more risk factors" is read from age, PSC, ethnicity and shape, and
 *    the model's growth course from size and the comparison with earlier scans, without asking either;
 *  - card specs: one option written for three situations (cholecystectomy for size, for a risk factor, for symptoms)
 *    shows as three faceted cards, each quoting its own recommendation from the graph;
 *  - companion cards: "ask the team to clarify the scan report" follows an unknown shape, and leads when the polyp has
 *    disappeared; a companion never stands in for the gap card;
 *  - safety annotations and coverage declarations: tone, action and the rest carried onto compiled cards, a dimension
 *    assumed rather than asked (`unstated`), and option branches no card shows (`uncarded`), each with its reason.
 */

const g = argumentGraph();
const model = decisionModels.find((m) => m.id === "gallbladder-polyp-decision")!;
const classic = HAND_WRITTEN_DECISION_TOOLS.find((t) => t.id === "gallbladder-polyp")!;
const words = (id: string) => {
  const c = classic.cards.find((x) => x.id === id)!;
  return { title: c.title, meaning: c.meaning, ...(c.questions ? { questions: c.questions } : {}), ...(c.links ? { links: c.links } : {}), safety: { tone: c.tone, action: c.action } };
};
const input = (id: string) => classic.inputs.find((i) => i.id === id)!;
const question = (id: string, set?: (value: string) => Partial<Record<Dimension, string[]>>) => {
  const i = input(id);
  return {
    id: i.id, label: i.label, hint: i.hint, icon: i.icon, ...(i.unknownValue ? { unknownValue: i.unknownValue } : {}),
    options: i.options.map((o) => ({ value: o.value, label: o.label, hint: o.hint, ...(set ? { set: set(o.value) } : {}) })),
  };
};

/** The guideline's rule: any one of the four named factors. With none, an unreported shape leaves it uncertain. */
const riskOf = (a: Answers) => (a.age === "gt60" || a.psc === "yes" || a.asian === "yes" || a.shape === "sessile" ? "one-or-more" : a.shape === "unknown" ? "uncertain" : "none");
/** The model's growth course from the size now and the comparison with earlier scans. Reaching 10 mm outranks growth. */
const growthOf = (a: Answers) => {
  const ge10 = a.size === "ge10";
  return ({ first: "first", stable: ge10 ? "stable-large" : "stable", grew: ge10 ? "reached" : "grew", gone: "gone" } as Record<string, string>)[a.course];
};

const CARDS: CardSpec[] = [
  { id: "grew-2mm", option: "review-growth", quotes: [{ claim: "gbpolyp-review", grade: 1 }], ...words("grew-2mm") },
  { id: "surgery-10mm", option: "cholecystectomy", branches: [0], quotes: [{ claim: "gbpolyp-operate", grade: 1 }], ...words("surgery-10mm") },
  { id: "reached-10", option: "reached", quotes: [{ claim: "gbpolyp-reached", grade: 1 }], ...words("reached-10") },
  { id: "surgery-6-9-risk", option: "cholecystectomy", branches: [1], quotes: [{ claim: "gbpolyp-operate-risk", grade: 5 }, ...[1, 2, 3, 4].map((line) => ({ claim: "gbpolyp-operate-risk", line }))], ...words("surgery-6-9-risk") },
  { id: "symptoms", option: "cholecystectomy", branches: [2], quotes: [{ claim: "gbpolyp-symptoms", grade: 1 }], ...words("symptoms") },
  { id: "follow-up", option: "surveillance", quotes: [{ claim: "gbpolyp-watch-mid", line: 1 }, { claim: "gbpolyp-watch-small", line: 1 }, { claim: "gbpolyp-watch-mid", line: 2, grade: 3 }], ...words("follow-up") },
  { id: "no-follow-up", option: "discharge", branches: [0], quotes: [{ claim: "gbpolyp-discharge", grade: 1 }], ...words("no-follow-up") },
  { id: "gone", option: "discharge", branches: [1], quotes: [{ claim: "gbpolyp-gone", grade: 1 }], ...words("gone") },
  { id: "clarify-shape", companion: { shape: ["unknown"] }, lead: { course: ["gone"] }, quotes: [{ claim: "gbpolyp-operate-risk", line: 4, grade: 5 }], ...words("clarify-shape") },
  { id: "ultrasound", option: "ultrasound", quotes: [{ claim: "gbpolyp-ultrasound", grade: 1 }], ...words("ultrasound") },
];

const SHADOW: CompileConfig = {
  toolId: "gallbladder-polyp",
  status: "shadow",
  cancerId: classic.cancerId,
  entityIds: classic.entityIds,
  title: classic.title,
  short: classic.short,
  lede: classic.lede,
  icon: classic.icon,
  guideline: classic.guideline,
  questions: [
    question("size", (v) => ({ polypSizeBand: [v] })),
    question("course"),
    question("shape"),
    question("age"),
    question("psc"),
    question("asian"),
    question("symptoms", (v) => ({ polypSymptoms: [v === "yes" ? "unexplained-biliary" : "absent-or-explained"] })),
  ],
  derived: [
    {
      id: "risk", label: "Risk factors the guideline names (age over 60, PSC, Asian ethnicity, a sessile shape)", from: ["shape", "age", "psc", "asian"],
      answers: [{ value: "none", set: { polypRiskFactors: ["none"] } }, { value: "one-or-more", set: { polypRiskFactors: ["one-or-more"] } }, { value: "uncertain", set: { polypRiskFactors: ["uncertain"] } }],
      derive: riskOf,
    },
    {
      id: "growth", label: "Whether the polyp grew, reached 10 mm or went during follow-up", from: ["size", "course"],
      answers: [
        { value: "first", set: { polypGrowth: ["first"] } },
        { value: "stable", set: { polypGrowth: ["stable-before-two-years", "stable-at-two-years"] } },
        { value: "stable-large", set: { polypGrowth: ["stable-before-two-years", "stable-at-two-years", "reached-10"] } },
        { value: "grew", set: { polypGrowth: ["grew-2mm-in-two-years"] } },
        { value: "reached", set: { polypGrowth: ["reached-10"] } },
        { value: "gone", set: { polypGrowth: ["gone"] } },
      ],
      derive: growthOf,
    },
  ],
  unstated: [{ dimension: "polypSurgery", values: ["fit-and-accepts"], reason: "Every recommendation in the guideline assumes the person is fit for, and accepts, surgery; the aid's notes say so." }],
  unasked: [],
  cards: CARDS,
  uncarded: [{ option: "discharge", branches: [2, 3], reason: "Ending surveillance after two stable years is stated on the follow-up card, which quotes it." }],
  toolQuestions: classic.questions,
  notes: classic.notes,
  links: classic.links,
  asOf: classic.asOf,
};

const shadow = compileDecisionModelToTool(g, model, SHADOW);
const answers = enumerateAnswers(classic);
const indexOf = (i: ToolInput, v: string) => i.options.findIndex((o) => o.value === v);

describe("Compiler batch 2: a shadow compile of the gallbladder polyp aid", () => {
  it("1. compiles under the hand-written aid's id as a shadow, which the registry never serves", () => {
    expect(shadow.id).toBe("gallbladder-polyp");
    expect(shadow.compiled?.model).toBe("gallbladder-polyp-decision");
    expect(shadow.compiled?.shadow).toBe(true);
    expect(shadow.inputs.map((i) => [i.id, i.options.map((o) => o.value)])).toEqual(classic.inputs.map((i) => [i.id, i.options.map((o) => o.value)]));
    expect(shadow.inputs.find((i) => i.id === "shape")?.unknownValue).toBe("unknown");
    // The registry: every hand-written aid is either still served or a reference for a served compiled aid, never both.
    expect(HAND_WRITTEN_DECISION_TOOLS).toHaveLength(9);
    expect([...REFERENCE_DECISION_TOOLS, ...CLASSIC_DECISION_TOOLS].map((t) => t.id).sort()).toEqual(HAND_WRITTEN_DECISION_TOOLS.map((t) => t.id).sort());
    expect(REFERENCE_DECISION_TOOLS.filter((t) => CLASSIC_DECISION_TOOLS.includes(t))).toEqual([]);
    expect(REFERENCE_DECISION_TOOLS).toEqual([]);
    expect(DECISION_TOOLS.find((t) => t.id === "gallbladder-polyp")).toBe(classic);
    expect(new Set(DECISION_TOOLS.map((t) => t.id)).size).toBe(DECISION_TOOLS.length);
  });

  it("2. shows exactly the hand-written aid's cards, in its order, on all 576 combinations of answers", () => {
    expect(answers).toHaveLength(576);
    const differ = answers.filter((a) => JSON.stringify(shadow.decide(a)) !== JSON.stringify(classic.decide(a)));
    expect(differ.slice(0, 3).map((a) => ({ a, classic: classic.decide(a), shadow: shadow.decide(a) }))).toEqual([]);
    expect(shadow.cards.map((c) => c.id).sort()).toEqual(classic.cards.map((c) => c.id).sort());
  });

  it("3. sends the browser a program that computes the server's cards and statuses on every combination", () => {
    const client = clientTool(shadow);
    expect(client.logic.kind).toBe("program");
    for (const a of answers) {
      const got = decideClient(client, a);
      expect(got.map((d) => d.card.id), JSON.stringify(a)).toEqual(shadow.decide(a));
      const status = shadow.compiled!.status(a);
      for (const d of got) expect(d.status, `${JSON.stringify(a)} ${d.card.id}`).toEqual(status[d.card.id]);
    }
  });

  it("4. derives the guideline's risk factors from age, PSC, ethnicity and shape without asking", () => {
    const p = shadow.compiled!.program;
    const risk = p.derived![0];
    expect(risk.from).toEqual(["shape", "age", "psc", "asian"].map((id) => shadow.inputs.findIndex((i) => i.id === id)));
    expect(risk.size).toBe(3);
    expect(risk.table).toHaveLength(3 * 2 * 2 * 2);
    const values = ["none", "one-or-more", "uncertain"];
    for (const a of answers) {
      const at = risk.from.reduce((n, q) => n * shadow.inputs[q].options.length + indexOf(shadow.inputs[q], a[shadow.inputs[q].id]), 0);
      expect(values[risk.table[at]]).toBe(riskOf(a));
    }
    expect(p.labels.slice(shadow.inputs.length, shadow.inputs.length + 2)).toEqual(SHADOW.derived!.map((d) => d.label));
    // Every card that applies or may apply does so on the risk factors as the guideline counts them: a sessile shape
    // alone puts a 6 to 9 mm polyp on the surgical card, an unreported shape with no other factor on none.
    const base = { size: "6to9", course: "first", age: "le60", psc: "no", asian: "no", symptoms: "no" };
    expect(shadow.decide({ ...base, shape: "sessile" })).toEqual(["surgery-6-9-risk", "ultrasound"]);
    expect(shadow.decide({ ...base, shape: "pedunculated" })).toEqual(["follow-up", "ultrasound"]);
    expect(shadow.decide({ ...base, shape: "unknown" })).toEqual(["clarify-shape", "ultrasound"]);
  });

  it("5. derives the growth course from size and comparison, and leaves 'reached 10 mm' open where the answers cannot tell", () => {
    const growth = shadow.compiled!.program.derived![1];
    expect(growth.from).toEqual(["size", "course"].map((id) => shadow.inputs.findIndex((i) => i.id === id)));
    expect(growth.table).toHaveLength(3 * 4);
    const a = { size: "ge10", shape: "pedunculated", age: "le60", psc: "no", asian: "no", symptoms: "no" };
    const label = SHADOW.derived![1].label;
    expect(shadow.compiled!.status({ ...a, course: "stable" })["reached-10"]).toEqual({ eligibility: "undetermined", dependsOn: [label] });
    expect(shadow.compiled!.status({ ...a, course: "grew" })["reached-10"]).toEqual({ eligibility: "applies", dependsOn: [] });
    expect(shadow.decide({ ...a, course: "first" })).not.toContain("reached-10");
    // A 6 to 9 mm polyp with no growth may be inside or past the two years: surveillance turns on the course.
    const mid = { ...a, size: "6to9", course: "stable" };
    expect(shadow.compiled!.status(mid)["follow-up"]).toEqual({ eligibility: "undetermined", dependsOn: [label] });
    expect(shadow.decide(mid)).toEqual(classic.decide(mid));
  });

  it("6. shows one cholecystectomy option as three faceted cards, each on its own branch and its own recommendation", () => {
    const bindings = shadow.compiled!.cards!;
    const facets = Object.entries(bindings).filter(([, b]) => "option" in b && b.option === "cholecystectomy");
    expect(facets.map(([id, b]) => [id, "option" in b ? b.branches : undefined])).toEqual([["surgery-10mm", [0]], ["surgery-6-9-risk", [1]], ["symptoms", [2]]]);
    expect(optionSituations(model.options.find((o) => o.id === "cholecystectomy")!)).toHaveLength(3);
    for (const [id] of facets) {
      const card = shadow.cards.find((c) => c.id === id)!;
      expect(card.tone, id).toBe("surgery");
      expect(card.action, id).toBe("operate");
    }
    expect(shadow.cards.find((c) => c.id === "surgery-10mm")!.quotes[0].text).toMatch(/^Cholecystectomy is recommended in patients with polypoid lesions of the gallbladder measuring 10 mm or more/);
    expect(shadow.cards.find((c) => c.id === "symptoms")!.quotes[0].text).toMatch(/no alternative cause for the patient’s symptoms/);
    // A facet reads its option's claims for the evidence panel.
    const meta = buildCardEvidenceMeta(g, shadow.id, shadow.cards.map((c) => c.id), model, bindings);
    for (const [id] of facets) expect(meta[id].claims.map((c) => c.id), id).toEqual(expect.arrayContaining(["gbpolyp-operate", "gbpolyp-operate-risk", "gbpolyp-symptoms"]));
    expect(meta["clarify-shape"].claims).toEqual([]);
    // Both cards of a size-and-symptoms polyp show, in the guideline's order.
    expect(shadow.decide({ size: "ge10", course: "first", shape: "pedunculated", age: "le60", psc: "no", asian: "no", symptoms: "yes" })).toEqual(["surgery-10mm", "symptoms", "ultrasound"]);
  });

  it("7. shows the companion 'clarify the scan report' exactly when the shape is not described, first when the polyp has gone, and never in place of the gap card", () => {
    for (const a of answers) {
      const ids = shadow.decide(a);
      expect(ids.includes("clarify-shape"), JSON.stringify(a)).toBe(a.shape === "unknown");
      // It leads when the polyp has gone (confirm that before the stopping rule); otherwise it keeps its place, after
      // every recommendation and before the context card.
      if (a.shape === "unknown") expect(a.course === "gone" ? ids[0] : ids.at(-2), JSON.stringify(a)).toBe("clarify-shape");
    }
    expect(shadow.compiled!.cards!["clarify-shape"]).toEqual({ companion: { shape: ["unknown"] }, lead: { course: ["gone"] } });

    // A variant whose only option card is surgery at 10 mm reaches the gap card; the companion goes beside it.
    const narrow = compileDecisionModelToTool(g, model, {
      ...SHADOW, cards: [CARDS[1], CARDS[8]],
      uncarded: [...model.options.map((o) => ({ option: o.id, branches: optionSituations(o).map((_, i) => i) })).filter((u) => u.option !== "cholecystectomy"), { option: "cholecystectomy", branches: [1, 2] }].map((u) => ({ ...u, reason: "test" })),
    });
    const small = { size: "le5", age: "le60", psc: "no", asian: "no", symptoms: "no" };
    expect(narrow.decide({ ...small, course: "first", shape: "unknown" })).toEqual([GAP_CARD_ID, "clarify-shape"]);
    expect(narrow.decide({ ...small, course: "gone", shape: "unknown" })).toEqual(["clarify-shape", GAP_CARD_ID]);
    expect(narrow.decide({ ...small, course: "first", shape: "pedunculated" })).toEqual([GAP_CARD_ID]);
    expect(narrow.decide({ ...small, size: "ge10", course: "first", shape: "unknown" })).toEqual(["surgery-10mm", "clarify-shape"]);
    const client = clientTool(narrow);
    for (const a of enumerateAnswers(narrow)) expect(decideClient(client, a).map((d) => d.card.id), JSON.stringify(a)).toEqual(narrow.decide(a));

    // The browser's rule on its own: a companion that leads, a gap card, a companion that trails.
    const inputs: ToolInput[] = [{ id: "x", label: "x", icon: "info", options: [{ value: "a", label: "a" }, { value: "b", label: "b" }] }];
    const program: EligibilityProgram = {
      labels: ["x"], answers: [[{ drugs: [], priorUnknown: false }, { drugs: [], priorUnknown: false }]], gapCard: 3,
      options: [{ card: 0, requiresPrior: [], branches: [{ rel: "md", fixed: [] }] }, { card: 1, requiresPrior: [], branches: [{ rel: "mm", fixed: [] }], companion: true, lead: [{ rel: "dm" }] }, { card: 2, requiresPrior: [], branches: [{ rel: "dm", fixed: [] }], companion: true }],
    };
    expect(runProgram(program, inputs, { x: "a" }).map((r) => r.card)).toEqual([0, 1]);
    expect(runProgram(program, inputs, { x: "b" }).map((r) => r.card)).toEqual([1, 3, 2]);
  });

  it("8. passes every Eval v4 safety guard the hand-written aid passes, on every combination", () => {
    const audit = inspectToolSafety(shadow);
    const reference = inspectToolSafety(classic);
    expect(audit.failures).toEqual({ unknown: [], contradictions: [], risk: [], fitness: [], total: [] });
    expect({ vectors: audit.vectors, unknown: audit.unknown }).toEqual({ vectors: reference.vectors, unknown: reference.unknown });
    for (const c of classic.cards) {
      const s = shadow.cards.find((x) => x.id === c.id)!;
      expect({ tone: s.tone, action: s.action }, c.id).toEqual({ tone: c.tone, action: c.action });
    }
  });

  it("9. backs every operation and discharge card with the guideline's own words in the graph", () => {
    const result = actionEvidenceFailures(g, shadow);
    expect(result.failed).toEqual([]);
    expect(result.checked).toBe(actionEvidenceFailures(g, classic).checked);
    expect(result.checked).toBeGreaterThanOrEqual(5);
  });

  it("10. quotes only lines the graph holds, word for word, and shows every card on a checked witness", () => {
    const lines = new Set([...g.claims.values()].flatMap((c) => c.evidence.flatMap((l) => (l.quote ? [`${l.quote.url}\n${l.quote.text}`] : []))));
    for (const c of shadow.cards) {
      expect(c.quotes.length, c.id).toBeGreaterThan(0);
      for (const q of c.quotes) {
        expect(lines.has(`${q.source.url}\n${q.text}`), `${c.id}: ${q.text.slice(0, 60)}`).toBe(true);
        expect(q.source.url).toMatch(/^https:\/\//);
      }
    }
    expect(shadow.cards.find((c) => c.id === "gone")!.quotes[0].grade).toBe("Strong recommendation, moderate-quality evidence, 89% agreement");
    for (const c of shadow.cards) {
      const w = shadow.compiled!.witnesses[c.id];
      expect(w, c.id).toBeDefined();
      expect(shadow.decide(w), c.id).toContain(c.id);
    }
  });

  it("11. refuses a compile that leaves a dimension or a branch unaccounted for, and leaves every existing config as it was", () => {
    const { unstated: _u, ...noAssumption } = SHADOW;
    void _u;
    expect(() => compileDecisionModelToTool(g, model, noAssumption)).toThrow(/turn on polypSurgery, which no question asks/);
    const { uncarded: _c, ...noUncarded } = SHADOW;
    void _c;
    expect(() => compileDecisionModelToTool(g, model, noUncarded)).toThrow(/no card shows branch 2, 3 of option discharge/);
    expect(() => compileDecisionModelToTool(g, model, { ...SHADOW, cards: [...CARDS, { ...CARDS[0], id: "extra", branches: [5] } as CardSpec] })).toThrow(/names branches 5 of review-growth/);
    expect(() => compileDecisionModelToTool(g, model, { ...SHADOW, cards: [...CARDS.slice(0, 8), { ...CARDS[8], companion: { shape: ["oval"] } } as CardSpec, CARDS[9]] })).toThrow(/matches shape on oval/);
    // The batch-2 fields are opt-in: a config that uses none of them compiles to a program with none of them.
    const plain = COMPILED_MODEL_IDS.find((id) => {
      const c = compiledToolConfig(id)!;
      return [c.cards, c.derived, c.unstated, c.uncarded, c.status, c.toolId].every((x) => x === undefined);
    })!;
    expect(plain).toBeDefined();
    const sample = compileDecisionModelToTool(g, decisionModels.find((m) => m.id === plain)!, compiledToolConfig(plain)!);
    const p = sample.compiled!.program;
    expect([p.derived, p.inOrder, sample.compiled!.cards, sample.compiled!.shadow]).toEqual([undefined, undefined, undefined, undefined]);
    expect(p.options.some((o) => o.companion || o.lead)).toBe(false);
  });
});
