import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { GALLBLADDER_POLYP_CARDS as CARDS, gallbladderPolypConfig as LIVE, polypGrowthOf as growthOf, polypRiskOf as riskOf } from "@/data/compiled-tools/gallbladder-polyp";
import { COMPILED_MODEL_IDS, compiledToolConfig } from "@/lib/compiled-decision-tools";
import {
  AUDITED_DECISION_TOOLS, CLASSIC_DECISION_TOOLS, DECISION_TOOLS, HAND_WRITTEN_DECISION_TOOLS, REFERENCE_DECISION_TOOLS, clientTool, decideClient, enumerateAnswers, runProgram, toolById,
  type EligibilityProgram, type ToolInput,
} from "@/lib/decision-tools";
import { optionSituations } from "./decision";
import { GAP_CARD_ID, buildCardEvidenceMeta, compileDecisionModelToTool, type CardSpec, type CompileConfig } from "./decision-compiler";
import { actionEvidenceFailures, inspectToolSafety } from "./eval-v4-tool-safety";

/**
 * STAGE P5, COMPILER BATCH 2: the platform that lets a compiled aid replace a hand-written one with no change a reader
 * could see. The gallbladder polyp aid is compiled from `gallbladder-polyp-decision` by the config in
 * src/data/compiled-tools/gallbladder-polyp.ts and served at /tools/gallbladder-polyp/ in the hand-written aid's place;
 * the hand-written aid stays as the reference, and src/data/decision-tools/gallbladder-polyp.test.ts holds the two equal.
 * This file holds the compiler features the swap rests on:
 *
 *  - derived questions: the guideline's "one or more risk factors" is read from age, PSC, ethnicity and shape, and
 *    the model's growth course from size and the comparison with earlier scans, without asking either;
 *  - card specs: one option written for three situations (cholecystectomy for size, for a risk factor, for symptoms)
 *    shows as three faceted cards, each quoting its own recommendation from the graph, line by line where the
 *    guideline lists, each line with its grade; a card may also show several options at once;
 *  - companion cards: "ask the team to clarify the scan report" follows an unknown shape, and leads when the polyp has
 *    disappeared; a companion never stands in for the gap card;
 *  - card claims: each card rests on the claims the hand-written card rested on, for its evidence standing and lineage;
 *  - cards that apply while a derived question is open, where their own words state what it leaves open;
 *  - safety annotations and coverage declarations: tone, action and the rest carried onto compiled cards, a dimension
 *    assumed rather than asked (`unstated`), and option branches no card shows (`uncarded`), each with its reason.
 */

const g = argumentGraph();
const model = decisionModels.find((m) => m.id === "gallbladder-polyp-decision")!;
const classic = HAND_WRITTEN_DECISION_TOOLS.find((t) => t.id === "gallbladder-polyp")!;
const aid = compileDecisionModelToTool(g, model, LIVE);
const answers = enumerateAnswers(classic);
const indexOf = (i: ToolInput, v: string) => i.options.findIndex((o) => o.value === v);

describe("Compiler batch 2: the gallbladder polyp aid compiled from the graph, served in the hand-written aid's place", () => {
  it("1. compiles under the hand-written aid's id, which the registry serves in that aid's slot, keeping the hand-written aid as the reference", () => {
    expect(aid.id).toBe("gallbladder-polyp");
    expect(aid.compiled?.model).toBe("gallbladder-polyp-decision");
    expect(aid.compiled?.shadow).toBeUndefined();
    expect(LIVE.status).toBe("served");
    // The same questions, answers, hints, "not known" answer and high-risk marks.
    expect(aid.inputs).toEqual(classic.inputs);
    expect(aid.inputs.find((i) => i.id === "shape")?.unknownValue).toBe("unknown");
    // The registry: every hand-written aid is either still served or a reference for a served compiled aid, never both.
    expect(HAND_WRITTEN_DECISION_TOOLS).toHaveLength(9);
    expect([...REFERENCE_DECISION_TOOLS, ...CLASSIC_DECISION_TOOLS].map((t) => t.id).sort()).toEqual(HAND_WRITTEN_DECISION_TOOLS.map((t) => t.id).sort());
    expect(REFERENCE_DECISION_TOOLS.filter((t) => CLASSIC_DECISION_TOOLS.includes(t))).toEqual([]);
    expect(REFERENCE_DECISION_TOOLS).toEqual([classic]);
    const served = toolById("gallbladder-polyp")!;
    expect(served).not.toBe(classic);
    expect(served.compiled?.model).toBe("gallbladder-polyp-decision");
    expect(DECISION_TOOLS.filter((t) => t.id === "gallbladder-polyp")).toEqual([served]);
    // In its own slot on /tools/, and the address is the hand-written aid's: the model's id is no route.
    expect(DECISION_TOOLS.indexOf(served)).toBe(HAND_WRITTEN_DECISION_TOOLS.indexOf(classic));
    expect(toolById("gallbladder-polyp-decision")).toBeUndefined();
    expect(compiledToolConfig("gallbladder-polyp")).toBe(LIVE);
    // The audits walk every hand-written id as served.
    expect(AUDITED_DECISION_TOOLS.map((t) => t.id)).toEqual(HAND_WRITTEN_DECISION_TOOLS.map((t) => t.id));
    expect(AUDITED_DECISION_TOOLS).toContain(served);
    expect(new Set(DECISION_TOOLS.map((t) => t.id)).size).toBe(DECISION_TOOLS.length);
  });

  it("2. shows exactly the hand-written aid's cards, in its order, on all 576 combinations of answers", () => {
    expect(answers).toHaveLength(576);
    const differ = answers.filter((a) => JSON.stringify(aid.decide(a)) !== JSON.stringify(classic.decide(a)));
    expect(differ.slice(0, 3).map((a) => ({ a, classic: classic.decide(a), shadow: aid.decide(a) }))).toEqual([]);
    expect(aid.cards.map((c) => c.id).sort()).toEqual(classic.cards.map((c) => c.id).sort());
  });

  it("3. sends the browser a program that computes the server's cards and statuses on every combination", () => {
    const client = clientTool(aid);
    expect(client.logic.kind).toBe("program");
    for (const a of answers) {
      const got = decideClient(client, a);
      expect(got.map((d) => d.card.id), JSON.stringify(a)).toEqual(aid.decide(a));
      const status = aid.compiled!.status(a);
      for (const d of got) expect(d.status, `${JSON.stringify(a)} ${d.card.id}`).toEqual(status[d.card.id]);
    }
  });

  it("4. derives the guideline's risk factors from age, PSC, ethnicity and shape without asking", () => {
    const p = aid.compiled!.program;
    const risk = p.derived![0];
    expect(risk.from).toEqual(["shape", "age", "psc", "asian"].map((id) => aid.inputs.findIndex((i) => i.id === id)));
    expect(risk.size).toBe(3);
    expect(risk.table).toHaveLength(3 * 2 * 2 * 2);
    const values = ["none", "one-or-more", "uncertain"];
    for (const a of answers) {
      const at = risk.from.reduce((n, q) => n * aid.inputs[q].options.length + indexOf(aid.inputs[q], a[aid.inputs[q].id]), 0);
      expect(values[risk.table[at]]).toBe(riskOf(a));
    }
    expect(p.labels.slice(aid.inputs.length, aid.inputs.length + 2)).toEqual(LIVE.derived!.map((d) => d.label));
    // Every card that applies or may apply does so on the risk factors as the guideline counts them: a sessile shape
    // alone puts a 6 to 9 mm polyp on the surgical card, an unreported shape with no other factor on none.
    const base = { size: "6to9", course: "first", age: "le60", psc: "no", asian: "no", symptoms: "no" };
    expect(aid.decide({ ...base, shape: "sessile" })).toEqual(["surgery-6-9-risk", "ultrasound"]);
    expect(aid.decide({ ...base, shape: "pedunculated" })).toEqual(["follow-up", "ultrasound"]);
    expect(aid.decide({ ...base, shape: "unknown" })).toEqual(["clarify-shape", "ultrasound"]);
  });

  it("5. derives the growth course from size and comparison, and leaves 'reached 10 mm' open where the answers cannot tell", () => {
    const growth = aid.compiled!.program.derived![1];
    expect(growth.from).toEqual(["size", "course"].map((id) => aid.inputs.findIndex((i) => i.id === id)));
    expect(growth.table).toHaveLength(3 * 4);
    const a = { size: "ge10", shape: "pedunculated", age: "le60", psc: "no", asian: "no", symptoms: "no" };
    const label = LIVE.derived![1].label;
    const applies = { eligibility: "applies", dependsOn: [] };
    // The model cannot tell whether an unchanged polyp of 10 mm or more reached that size during follow-up, nor whether
    // a 6 to 9 mm polyp with no growth is inside or past two years. The reader is never asked that derived question, and
    // both cards say so in their own words, so both show as applying, as the hand-written aid shows them.
    expect(aid.compiled!.status({ ...a, course: "stable" })["reached-10"]).toEqual(applies);
    expect(aid.compiled!.status({ ...a, course: "grew" })["reached-10"]).toEqual(applies);
    expect(aid.cards.find((c) => c.id === "reached-10")!.meaning).toMatch(/does not tell us when the polyp reached that size/);
    expect(aid.decide({ ...a, course: "first" })).not.toContain("reached-10");
    const mid = { ...a, size: "6to9", course: "stable" };
    expect(aid.compiled!.status(mid)["follow-up"]).toEqual(applies);
    expect(aid.cards.find((c) => c.id === "follow-up")!.quotes.map((q) => q.text).join(" ")).toMatch(/discontinued after 2 years in the absence of growth/);
    expect(aid.decide(mid)).toEqual(classic.decide(mid));
    // Every card on every combination applies, as on the hand-written aid.
    for (const x of answers) for (const [id, st] of Object.entries(aid.compiled!.status(x))) expect(st, `${id} ${JSON.stringify(x)}`).toEqual(applies);
    // Control: without the declaration, the same answers leave both cards depending on the derived question.
    const bare = compileDecisionModelToTool(g, model, { ...LIVE, cards: CARDS.map(({ appliesWhileOpen: _o, ...c }) => { void _o; return c as CardSpec; }) });
    expect(bare.compiled!.status({ ...a, course: "stable" })["reached-10"]).toEqual({ eligibility: "undetermined", dependsOn: [label] });
    expect(bare.compiled!.status(mid)["follow-up"]).toEqual({ eligibility: "undetermined", dependsOn: [label] });
    expect(answers.filter((x) => Object.values(bare.compiled!.status(x)).some((st) => st.eligibility !== "applies"))).toHaveLength(71);
    // And the browser agrees on both: the declaration is in the program, not only on the server.
    for (const t of [aid, bare]) {
      const client = clientTool(t);
      for (const x of answers) expect(decideClient(client, x).map((d) => [d.card.id, d.status]), JSON.stringify(x)).toEqual(t.decide(x).map((id) => [id, t.compiled!.status(x)[id]]));
    }
  });

  it("6. shows one cholecystectomy option as three faceted cards, each on its own branch and its own recommendation", () => {
    const bindings = aid.compiled!.cards!;
    const facets = Object.entries(bindings).filter(([, b]) => "option" in b && b.option === "cholecystectomy");
    expect(facets.map(([id, b]) => [id, "option" in b ? b.branches : undefined])).toEqual([["surgery-10mm", [0]], ["surgery-6-9-risk", [1]], ["symptoms", [2]]]);
    expect(optionSituations(model.options.find((o) => o.id === "cholecystectomy")!)).toHaveLength(3);
    for (const [id] of facets) {
      const card = aid.cards.find((c) => c.id === id)!;
      expect(card.tone, id).toBe("surgery");
      expect(card.action, id).toBe("operate");
    }
    expect(aid.cards.find((c) => c.id === "surgery-10mm")!.quotes[0].text).toMatch(/^Cholecystectomy is recommended in patients with polypoid lesions of the gallbladder measuring 10 mm or more/);
    expect(aid.cards.find((c) => c.id === "symptoms")!.quotes[0].text).toMatch(/no alternative cause for the patient’s symptoms/);
    // Each card reads the claims it names for the evidence panel: the hand-written card's, graded as that card was.
    const meta = buildCardEvidenceMeta(g, aid.id, aid.cards.map((c) => c.id), model, bindings);
    for (const card of CARDS) {
      expect(meta[card.id].claims.map((c) => c.id), card.id).toEqual(card.claims);
      expect(meta[card.id].claims.every((c) => c.role === "card"), card.id).toBe(true);
      expect(meta[card.id].tierRule, card.id).toBe("weakest-claim");
    }
    expect(meta["clarify-shape"].claims.map((c) => c.id)).toEqual(["gbpolyp-operate-risk"]);
    // Without its own claims, a facet reads its whole option's arguments, graded by the strongest for.
    const optionOnly = Object.fromEntries(Object.entries(bindings).map(([id, b]) => { const { claims: _c, ...rest } = b as typeof b & { claims?: string[] }; void _c; return [id, rest as typeof b]; }));
    const bare = buildCardEvidenceMeta(g, aid.id, aid.cards.map((c) => c.id), model, optionOnly);
    for (const [id] of facets) {
      expect(bare[id].claims.map((c) => c.id), id).toEqual(expect.arrayContaining(["gbpolyp-operate", "gbpolyp-operate-risk", "gbpolyp-symptoms"]));
      expect(bare[id].tierRule).toBe("strongest-argument-for");
    }
    expect(bare["clarify-shape"].claims).toEqual([]);
    // Both cards of a size-and-symptoms polyp show, in the guideline's order.
    expect(aid.decide({ size: "ge10", course: "first", shape: "pedunculated", age: "le60", psc: "no", asian: "no", symptoms: "yes" })).toEqual(["surgery-10mm", "symptoms", "ultrasound"]);
  });

  it("7. shows the companion 'clarify the scan report' exactly when the shape is not described, first when the polyp has gone, and never in place of the gap card", () => {
    for (const a of answers) {
      const ids = aid.decide(a);
      expect(ids.includes("clarify-shape"), JSON.stringify(a)).toBe(a.shape === "unknown");
      // It leads when the polyp has gone (confirm that before the stopping rule); otherwise it keeps its place, after
      // every recommendation and before the context card.
      if (a.shape === "unknown") expect(a.course === "gone" ? ids[0] : ids.at(-2), JSON.stringify(a)).toBe("clarify-shape");
    }
    expect(aid.compiled!.cards!["clarify-shape"]).toEqual({ companion: { shape: ["unknown"] }, lead: { course: ["gone"] }, claims: ["gbpolyp-operate-risk"] });

    // A variant whose only option card is surgery at 10 mm reaches the gap card; the companion goes beside it.
    const narrow = compileDecisionModelToTool(g, model, {
      ...LIVE, cards: [CARDS[1], CARDS[8]], listOrder: undefined,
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
    const audit = inspectToolSafety(aid);
    const reference = inspectToolSafety(classic);
    expect(audit.failures).toEqual({ unknown: [], contradictions: [], risk: [], fitness: [], total: [] });
    expect({ vectors: audit.vectors, unknown: audit.unknown }).toEqual({ vectors: reference.vectors, unknown: reference.unknown });
    for (const c of classic.cards) {
      const s = aid.cards.find((x) => x.id === c.id)!;
      expect({ tone: s.tone, action: s.action }, c.id).toEqual({ tone: c.tone, action: c.action });
    }
  });

  it("9. backs every operation and discharge card with the guideline's own words in the graph", () => {
    const result = actionEvidenceFailures(g, aid);
    expect(result.failed).toEqual([]);
    expect(result.checked).toBe(actionEvidenceFailures(g, classic).checked);
    expect(result.checked).toBeGreaterThanOrEqual(5);
  });

  it("10. quotes only lines the graph holds, word for word, each with its grade, and shows every card on a checked witness", () => {
    // The graph read the guideline in its Europe PMC full text; the aid cites it by its DOI, as the reference does
    // (`citeAs`). The words are the graph's, and the source is the same document.
    const cited = (url: string) => LIVE.citeAs?.[url]?.url ?? url;
    const lines = new Set([...g.claims.values()].flatMap((c) => c.evidence.flatMap((l) => (l.quote ? [`${cited(l.quote.url)}\n${l.quote.text}`] : []))));
    expect(Object.keys(LIVE.citeAs!)).toEqual(["https://europepmc.org/article/PMC/PMC9038818"]);
    expect(LIVE.citeAs!["https://europepmc.org/article/PMC/PMC9038818"]).toEqual(classic.guideline);
    for (const c of aid.cards) {
      expect(c.quotes.length, c.id).toBeGreaterThan(0);
      for (const q of c.quotes) {
        expect(lines.has(`${q.source.url}\n${q.text}`), `${c.id}: ${q.text.slice(0, 60)}`).toBe(true);
        expect(q.source).toEqual(classic.guideline);
        expect(q.grade, `${c.id}: ${q.text.slice(0, 40)}`).toMatch(/recommendation/);
      }
    }
    expect(aid.cards.find((c) => c.id === "gone")!.quotes[0].grade).toBe("Strong recommendation, moderate-quality evidence, 89% agreement");
    // The four risk factors are four lines of the guideline, each quoted whole, none dropped for being short.
    expect(aid.cards.find((c) => c.id === "surgery-6-9-risk")!.quotes.map((q) => q.text).slice(1)).toEqual(["Age more than 60 years", "History of primary sclerosing cholangitis (PSC)", "Asian ethnicity", "Sessile polypoid lesion (including focal gallbladder wall thickening > 4 mm)"]);
    expect(toolById("gallbladder-polyp")!.cards.find((c) => c.id === "surgery-6-9-risk")!.quotes).toEqual(aid.cards.find((c) => c.id === "surgery-6-9-risk")!.quotes);
    expect(aid.sources).toEqual(classic.sources);
    for (const c of aid.cards) {
      const w = aid.compiled!.witnesses[c.id];
      expect(w, c.id).toBeDefined();
      expect(aid.decide(w), c.id).toContain(c.id);
    }
  });

  it("11. refuses a compile that leaves a dimension or a branch unaccounted for, and leaves every existing config as it was", () => {
    const { unstated: _u, ...noAssumption } = LIVE;
    void _u;
    expect(() => compileDecisionModelToTool(g, model, noAssumption)).toThrow(/turn on polypSurgery, which no question asks/);
    const { uncarded: _c, ...noUncarded } = LIVE;
    void _c;
    expect(() => compileDecisionModelToTool(g, model, noUncarded)).toThrow(/no card shows branch 2, 3 of option discharge/);
    expect(() => compileDecisionModelToTool(g, model, { ...LIVE, cards: [...CARDS, { ...CARDS[0], id: "extra", branches: [5] } as CardSpec] })).toThrow(/names branches 5 of review-growth/);
    expect(() => compileDecisionModelToTool(g, model, { ...LIVE, cards: [...CARDS.slice(0, 8), { ...CARDS[8], companion: { shape: ["oval"] } } as CardSpec, CARDS[9]] })).toThrow(/matches shape on oval/);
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
  it("12. shows several options on one card when a spec names them, as a hand-written card naming two treatments does", () => {
    const surgical = ["surgery-10mm", "reached-10", "surgery-6-9-risk", "symptoms"];
    const operate: CardSpec = {
      id: "operate", options: ["cholecystectomy", "reached"], title: "Surgery is recommended or advised", meaning: "Size, a risk factor, symptoms or reaching 10 mm during follow-up.",
      safety: { tone: "surgery", action: "operate" },
    };
    const config: CompileConfig = { ...LIVE, cards: [operate, ...CARDS.filter((c) => !surgical.includes(c.id))], listOrder: undefined };
    const merged = compileDecisionModelToTool(g, model, config);
    expect(merged.compiled!.cards!.operate).toEqual({ option: "cholecystectomy", options: ["cholecystectomy", "reached"] });
    // It shows exactly where the hand-written aid shows any of the four, and the browser agrees.
    const client = clientTool(merged);
    for (const a of answers) {
      expect(merged.decide(a).includes("operate"), JSON.stringify(a)).toBe(classic.decide(a).some((id) => surgical.includes(id)));
      expect(decideClient(client, a).map((d) => [d.card.id, d.status]), JSON.stringify(a)).toEqual(merged.decide(a).map((id) => [id, merged.compiled!.status(a)[id]]));
    }
    // Its quotes default to both options' quotes, its evidence to both options' arguments.
    const card = merged.cards.find((c) => c.id === "operate")!;
    expect(card.quotes.length).toBeGreaterThanOrEqual(2);
    const meta = buildCardEvidenceMeta(g, merged.id, merged.cards.map((c) => c.id), model, merged.compiled!.cards);
    expect(meta.operate.claims.map((c) => c.id)).toEqual(expect.arrayContaining(["gbpolyp-operate", "gbpolyp-reached"]));
    // It needs its own words.
    expect(() => compileDecisionModelToTool(g, model, { ...config, cards: [{ id: "operate", options: ["cholecystectomy", "reached"] }, ...config.cards!.slice(1)] })).toThrow(/shows several options and needs its own title and meaning/);
    expect(() => compileDecisionModelToTool(g, model, { ...config, cards: [{ ...operate, options: ["cholecystectomy", "cholecystectomy"] }, ...config.cards!.slice(1)] })).toThrow(/shows no option, or one twice/);
  });

  it("13. refuses a card claim, a derived question or a citation it cannot check", () => {
    const at = (i: number, change: Partial<CardSpec>) => CARDS.map((c, k) => (k === i ? ({ ...c, ...change } as CardSpec) : c));
    expect(() => compileDecisionModelToTool(g, model, { ...LIVE, cards: at(0, { claims: ["gbpolyp-no-such-claim"] }) })).toThrow(/rests on unknown claim gbpolyp-no-such-claim/);
    expect(() => compileDecisionModelToTool(g, model, { ...LIVE, cards: at(0, { appliesWhileOpen: { derived: ["size"], reason: "size is a real question, not a derived one" } }) })).toThrow(/applies while size is open, which is not a derived question/);
    expect(() => compileDecisionModelToTool(g, model, { ...LIVE, cards: at(0, { appliesWhileOpen: { derived: ["growth"], reason: "short" } }) })).toThrow(/no reason to show as applying/);
    expect(() => compileDecisionModelToTool(g, model, { ...LIVE, cards: at(8, { appliesWhileOpen: { derived: ["growth"], reason: "a companion card always applies anyway" } }) })).toThrow(/companion card clarify-shape always applies/);
    expect(() => compileDecisionModelToTool(g, model, { ...LIVE, citeAs: { "https://europepmc.org/article/PMC/PMC9038818": { label: "Foley", url: "http://example.org/" } } })).toThrow(/cites https:\/\/europepmc.org/);
    expect(() => compileDecisionModelToTool(g, model, { ...LIVE, listOrder: LIVE.listOrder!.slice(1) })).toThrow(/listOrder must name every card once/);
    // The page lists the cards as the reference does; the program still decides them in the guideline's reading order.
    expect(aid.cards.map((c) => c.id)).toEqual(classic.cards.map((c) => c.id));
    expect(aid.compiled!.program.options.map((o) => aid.cards[o.card].id)).toEqual(CARDS.map((c) => c.id));
    // The safety fields a hand-written card carries reach the compiled card: subject and supporting claim included.
    const safe = compileDecisionModelToTool(g, model, { ...LIVE, cards: at(1, { safety: { tone: "surgery", action: "operate", subject: "gallbladder", supportingClaim: "gbpolyp-operate" } }) });
    expect(safe.cards.find((c) => c.id === "surgery-10mm")).toMatchObject({ subject: "gallbladder", supportingClaim: "gbpolyp-operate" });
    expect(() => compileDecisionModelToTool(g, model, { ...LIVE, cards: at(1, { safety: { supportingClaim: "gbpolyp-nope" } }) })).toThrow(/names unknown supporting claim gbpolyp-nope/);
  });
});
