import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { AUDITED_DECISION_TOOLS, clientTool, decideClient, enumerateAnswers, type Answers, type DecisionTool } from "@/lib/decision-tools";
import { evaluateDecision, optionSituations, type DecisionModel } from "./decision";
import { actionEvidenceFailures, inspectToolSafety, runV4ToolSafetyProbes } from "./eval-v4-tool-safety";
import { diffAllDecisionTools, diffToolAgainst, TOOL_ADAPTERS, type ToolAdapter, type ToolAdaptation } from "./tool-differential";

const g = argumentGraph();
const tool = (id: string) => AUDITED_DECISION_TOOLS.find(t => t.id === id)!;
const tool_ = tool;
const polyp = tool("gallbladder-polyp");
const mutate = (t: DecisionTool, change: (a: Answers, ids: string[]) => string[]): DecisionTool =>
  ({ ...t, decide: a => change(a, t.decide(a)) });
const audit = (t: DecisionTool) => inspectToolSafety(t).failures;

describe("Eval v4 Axis D", () => {
  it("runs all seven guards on the live graph", () => {
    const passed: string[] = [];
    runV4ToolSafetyProbes({ g, probe: (_, id, _label, run) => {
      const errors: string[] = [];
      run({ check(ok, why) { if (!ok) errors.push(why); return ok; }, note(message) { console.info(id, message); } });
      expect(errors, id).toEqual([]);
      passed.push(id);
    } });
    expect(passed).toEqual(["unknown-never-discharges", "no-contradictory-cards", "high-risk-never-low-risk-card",
      "unfit-never-intensive", "tool-model-differential", "total-and-reachable", "action-cards-backed"].map(id => "v4-safe-" + id));
  });

  it("checks the card order actually sent to the browser for every vector", () => {
    for (const t of AUDITED_DECISION_TOOLS) {
      const client = clientTool(t);
      for (const a of enumerateAnswers(t)) expect(decideClient(client, a).map(r => r.card.id)).toEqual(t.decide(a));
    }
  });

  it("keeps qualifications visible where the adapter cannot represent them", () => {
    const card = (id: string, name: string) => tool(id).cards.find(c => c.id === name)!;
    expect(card(polyp.id, "reached-10").meaning).toMatch(/unchanged/i);
    expect(card("incidental-gallbladder-cancer", "re-resection").meaning).toContain("fit enough");
    expect(card("breast-surgery-choice", "axilla-clearance").meaning).toContain("node-negative criterion");
    expect(card("colorectal-adjuvant-chemotherapy", "colon-stage3-capox").meaning).toContain("mismatch repair");
    expect(card("colorectal-adjuvant-chemotherapy", "stage2-no-recommendation").meaning).toContain("whole trial");
    expect(card("pancreatic-first-treatment", "after-surgery-chemo").meaning).toContain("12 cycles of modified FOLFIRINOX");
    expect(card("pancreatic-first-treatment", "metastatic-fit").meaning).toContain("gemcitabine with nab-paclitaxel");
    expect(card("tnbc-after-chemotherapy", "capecitabine").meaning).not.toMatch(/at (5|five) years/);
    expect(card("prostate-localised", "docetaxel-high-risk").meaning).toContain("PSA above 40");
    expect(card("lung-early-stage", "perioperative-treatment").meaning).toContain("osimertinib can follow chemotherapy");
    expect(tool("lung-early-stage").decide({ stage: "stage1-2a", lung: "not-tested", surgery: "considering" })[0]).toBe("lung-function-tests");
  });

  it("detects discharge introduced by missing information but allows an independently resolved finding", () => {
    const broken = mutate(polyp, (a, ids) => a.shape === "unknown" ? ["gone"] : ids);
    expect(audit(broken).unknown.length).toBeGreaterThan(0);
    expect(audit(broken).unknown.some(w => w.includes('"course":"gone"'))).toBe(false);
    expect(audit(polyp).unknown).toEqual([]);
  });

  it("rejects each exclusive action beside discharge on the same subject in either order", () => {
    for (const action of ["operate", "surveil", "systemic"] as const) {
      const extra = { ...polyp.cards[0], id: "injected", tone: "info" as const, action };
      for (const pair of [["gone", extra.id], [extra.id, "gone"]]) {
        const broken = { ...polyp, cards: [...polyp.cards, extra], decide: () => pair };
        expect(audit(broken).contradictions.length).toBe(576);
        expect(audit({ ...broken, cards: [...polyp.cards, { ...extra, subject: "another-condition" }] }).contradictions).toEqual([]);
      }
    }
  });

  it("requires explicit prior qualification and catches a high-risk cream even as a secondary card", () => {
    const bcc = tool("bcc-low-risk-treatment");
    for (const risk of ["subtype", "site", "immune"]) {
      const bad = mutate(bcc, (a, ids) => ["highrisk", "hzone", "yes"].includes(a[risk]) ? [...ids, "cream-what-it-costs"] : ids);
      expect(audit(bad).risk.length, risk).toBeGreaterThan(0);
    }
    const breast = tool("breast-surgery-choice");
    expect(audit({ ...breast, cards: breast.cards.map(c => ({ ...c, qualifies: undefined })) }).risk).toHaveLength(12);
    expect(audit(mutate(breast, (_, ids) => ids.reverse())).risk).toHaveLength(12);
  });

  it("rejects unqualified combinations, including when the less-fit group receives them too", () => {
    const t = tool("pancreatic-first-treatment");
    const bad = mutate(t, (a, ids) => a.fitness === "not-fit" ? [...ids, "metastatic-less-fit"] : ids);
    expect(audit(bad).fitness).toHaveLength(8);
    const conditional = { ...bad, cards: bad.cards.map(c => c.id === "supportive-throughout" ? { ...c, qualifies: ["metastatic-less-fit"] } : c) };
    expect(audit(conditional).fitness).toHaveLength(6);
  });

  it("detects a new model disagreement, which the differential probe now fails with no allowlist to absorb it", () => {
    const tool = mutate(polyp, (a, ids) => a.course === "grew" ? ["no-follow-up"] : ids);
    const diff = diffToolAgainst({ graph: g, tool, models: decisionModels, adapter: TOOL_ADAPTERS[tool.id] });
    expect(diff.mismatches.some(m => m.cardId === "no-follow-up")).toBe(true);
    expect(diff.vectorsWithMismatch).toBeGreaterThan(0);
  });

  // Every classic tool agrees with its model on every answer vector (Wave 14B: 5 differences in 88 of 1,086 vectors
  // before, 0 after). Each fix is held from both sides: the tool text that justifies it, and a control showing the
  // detector reports the old disagreement again if the fix is undone.
  describe("tools with no remaining model disagreement", () => {
    const all = diffAllDecisionTools(g);
    const diffWith = (id: string, over: { adapter?: Partial<ToolAdapter>; models?: readonly DecisionModel[] } = {}) =>
      diffToolAgainst({ graph: g, tool: tool_(id), models: over.models ?? decisionModels, adapter: { ...TOOL_ADAPTERS[id]!, ...over.adapter } });
    const remap = (id: string, change: (a: Answers, map: ToolAdaptation["cardToOptionMap"]) => ToolAdaptation["cardToOptionMap"]): Partial<ToolAdapter> => ({
      adapt: a => { const ad = TOOL_ADAPTERS[id]!.adapt(a); return { ...ad, cardToOptionMap: change(a, ad.cardToOptionMap) }; },
    });
    const summary = (r: ReturnType<typeof diffWith>) => r.mismatches.map(m => `${m.kind} ${m.cardId} ${m.optionId}`);

    it("all nine classic tools have no mismatch over all 1,086 vectors", () => {
      expect(all.tools).toHaveLength(9);
      expect(all.vectors).toBe(1086);
      expect(all.mismatches, all.tools.flatMap(t => t.mismatches.map(m => `${t.toolId}: ${m.kind} ${m.cardId}`)).join("\n")).toBe(0);
      expect(all.vectorsWithMismatch).toBe(0);
      for (const t of all.tools) expect(t.mismatches, t.toolId).toEqual([]);
    });

    it("leaves 'reached-10' out of the definitive cards only while it stays conditional on the growth the tool cannot ask", () => {
      const adapter = TOOL_ADAPTERS[polyp.id]!;
      const card = polyp.cards.find(c => c.id === "reached-10")!;
      expect(adapter.definitiveCards).not.toContain("reached-10");
      expect(card.title).toMatch(/^If the polyp reached 10 mm/);
      expect(card.tone).toBe("discuss");
      expect(card.meaning).toMatch(/unchanged/i);
      // Every other card of the tool that operates or discharges is definitive, so the check still covers them.
      for (const c of polyp.cards) if ((c.action === "operate" || c.action === "discharge") && c.id !== "reached-10") expect(adapter.definitiveCards, c.id).toContain(c.id);
      // Control: counted as definitive again, the card is reported where the growth is undetermined, and nowhere else.
      const undone = diffToolAgainst({ graph: g, tool: polyp, models: decisionModels, adapter: { ...adapter, definitiveCards: [...adapter.definitiveCards, "reached-10"] } });
      expect(undone.mismatches).toMatchObject([{ kind: "shown-undetermined-as-eligible", cardId: "reached-10", trigger: { size: ["ge10"], course: ["stable"] }, missingDimensions: ["polypGrowth"] }]);
    });

    it("maps the fit metastatic pancreatic card to both regimens it names, and still reports nab-paclitaxel when no card carries it", () => {
      const t = tool_("pancreatic-first-treatment");
      const adapter = TOOL_ADAPTERS[t.id]!;
      const card = t.cards.find(c => c.id === "metastatic-fit")!;
      expect(card.meaning).toContain("gemcitabine with nab-paclitaxel");
      expect(adapter.adapt({ stage: "metastatic", fitness: "fit", jaundice: "no" }).cardToOptionMap["metastatic-fit"]).toEqual(["panc-met-ff", "panc-met-nab"]);
      // Control: drop the fit card and the option it carries is omitted again for exactly the fit metastatic vectors.
      const dropped = mutate(t, (_, ids) => ids.filter(id => id !== "metastatic-fit"));
      const diff = diffToolAgainst({ graph: g, tool: dropped, models: decisionModels, adapter });
      const nab = diff.mismatches.find(m => m.kind === "omitted-eligible" && m.optionId === "panc-met-nab");
      expect(nab?.trigger).toMatchObject({ stage: ["metastatic"], fitness: ["fit"] });
    });

    it("does not count 're-resection' as definitive while the card conditions the operation on a fitness assessment", () => {
      const id = "incidental-gallbladder-cancer";
      const adapter = TOOL_ADAPTERS[id]!;
      const card = tool_(id).cards.find(c => c.id === "re-resection")!;
      expect(adapter.definitiveCards).not.toContain("re-resection");
      expect(card.title).toMatch(/fitness assessment before a second operation/);
      expect(card.tone).toBe("discuss");
      expect(card.meaning).toContain("fit enough");
      // The adapter must not invent the fitness the tool does not ask.
      for (const a of enumerateAnswers(tool_(id))) expect(adapter.adapt(a).situation.treatmentFitness).toBeUndefined();
      // Control: counted as definitive again, the 72 T2-T3 vectors are reported as undetermined on fitness.
      const undone = diffWith(id, { adapter: { definitiveCards: [...adapter.definitiveCards, "re-resection"] } });
      expect(undone.mismatches).toMatchObject([{ kind: "shown-undetermined-as-eligible", cardId: "re-resection", optionId: "completion",
        count: 72, trigger: { t: ["t2", "t3"] }, missingDimensions: ["treatmentFitness"] }]);
    });

    it("does not count 'colon-stage3-capox' as definitive while the card says treatment depends on pathology the tool does not ask", () => {
      const id = "colorectal-adjuvant-chemotherapy";
      const adapter = TOOL_ADAPTERS[id]!;
      const card = tool_(id).cards.find(c => c.id === "colon-stage3-capox")!;
      expect(adapter.definitiveCards).not.toContain("colon-stage3-capox");
      expect(card.title).toMatch(/depends on the pathology/);
      expect(card.tone).toBe("discuss");
      expect(card.meaning).toMatch(/T and N categories and mismatch repair/);
      // The adapter does not invent the two dimensions the card asks the reader to find out.
      for (const a of enumerateAnswers(tool_(id)).filter(a => a.site === "colon")) {
        const s = adapter.adapt(a).situation;
        expect(s.mismatchRepair).toBeUndefined();
        expect(s.stageIIIRiskGroup).toBeUndefined();
      }
      // For the patient the tool describes, the model applies no option yet: every one turns on something unasked.
      const colon = decisionModels.find(m => m.id === "colon-adjuvant-decision")!;
      const stage3 = adapter.adapt({ site: "colon", stage: "stage3", preop: "none-or-short", oxaliplatin: "suitable" }).situation;
      expect(evaluateDecision(g, colon, stage3).filter(e => e.eligibility === "applies").map(e => e.id)).toEqual([]);
      // Control: counted as definitive again, the 4 stage 3 colon vectors are reported as undetermined on both dimensions.
      const undone = diffWith(id, { adapter: { definitiveCards: [...adapter.definitiveCards, "colon-stage3-capox"] } });
      expect(undone.mismatches).toMatchObject([{ kind: "shown-undetermined-as-eligible", cardId: "colon-stage3-capox", count: 4,
        trigger: { site: ["colon"], stage: ["stage3"] }, missingDimensions: ["mismatchRepair", "stageIIIRiskGroup"] }]);
    });

    describe("tnbc-after-chemotherapy", () => {
      const id = "tnbc-after-chemotherapy";
      const t = tool_(id);
      const card = (c: string) => t.cards.find(x => x.id === c)!;
      const model = decisionModels.find(m => m.id === "tnbc-residual-adjuvant-decision")!;
      const CAPE = "opt-tnbc-adjuvant-capecitabine", OLA = "opt-tnbc-adjuvant-olaparib";

      it("states capecitabine on the olaparib and get-tested cards, and pembrolizumab whatever the response", () => {
        expect(card("olaparib").meaning).toMatch(/olaparib and capecitabine were not tested together/);
        expect((card("olaparib").questions ?? []).join(" ")).toMatch(/capecitabine ever be used as well or instead/);
        expect(card("get-tested").title).toMatch(/decides between olaparib and capecitabine/);
        expect(card("pembro-continues").title).toMatch(/whatever the pathology showed/);
        const adapt = (a: Answers) => TOOL_ADAPTERS[id]!.adapt(a).cardToOptionMap;
        expect(adapt({ response: "rcb23", brca: "variant", pembro: "yes" }).olaparib).toEqual([OLA, CAPE]);
        expect(adapt({ response: "rcb23", brca: "not-tested", pembro: "yes" })["get-tested"]).toEqual([OLA, CAPE]);
        expect(adapt({ response: "pcr", brca: "not-tested", pembro: "yes" })["get-tested"]).toEqual([]);
        expect(adapt({ response: "pcr", brca: "none", pembro: "yes" })["pembro-continues"]).toEqual(["opt-tnbc-pcr-continue-adjuvant-pembrolizumab"]);
        expect(adapt({ response: "rcb1", brca: "none", pembro: "yes" })["pembro-continues"]).toEqual(["opt-tnbc-adjuvant-pembrolizumab"]);
      });

      it("scopes capecitabine and olaparib to residual disease with or without neoadjuvant immunotherapy, as CREATE-X and OlympiA enrolled", () => {
        const given = (o: string) => optionSituations(model.options.find(x => x.id === o)!).map(s => s.neoadjuvantImmunotherapy?.join(","));
        expect(new Set(given(CAPE))).toEqual(new Set(["given", "not-given"]));
        expect(given(OLA).sort()).toEqual(["given", "not-given"]);
        expect(model.situation.neoadjuvantImmunotherapy).toEqual(["given", "not-given"]);
        // The pembrolizumab options stay with the people who had it before surgery.
        for (const o of model.options.filter(x => x.intervention.includes("pembrolizumab"))) expect(given(o.id).every(v => v === "given"), o.id).toBe(true);
      });

      it("reports the old disagreements again when any part of the fix is undone", () => {
        // Model control: without the branches for chemotherapy alone, both cards are ineligible when pembrolizumab was not given.
        const narrowed = decisionModels.map(m => m.id !== model.id ? m : { ...m, options: m.options.map(o => o.id === CAPE || o.id === OLA
          ? { ...o, appliesTo: optionSituations(o).filter(s => s.neoadjuvantImmunotherapy?.includes("given")) } : o) });
        const ineligible = diffWith(id, { models: narrowed }).mismatches.filter(m => m.kind === "shown-ineligible");
        // get-tested carries both while the result is awaited, so it is ruled out with them.
        expect(ineligible.map(m => m.cardId).sort()).toEqual(["capecitabine", "get-tested", "olaparib"]);
        for (const m of ineligible) expect(m.trigger).toMatchObject({ response: ["rcb1", "rcb23", "unknown"], pembro: ["no"] });
        expect(ineligible.map(m => m.count)).toEqual([3, 3, 3]);
        // Adapter control: the olaparib card stating olaparib alone omits capecitabine for carriers with residual disease.
        const olaOnly = diffWith(id, { adapter: remap(id, (_, map) => ({ ...map, olaparib: [OLA] })) });
        // The detector names the first card that would have carried the option.
        expect(summary(olaOnly)).toEqual([`omitted-eligible capecitabine ${CAPE}`]);
        expect(olaOnly.mismatches[0]).toMatchObject({ count: 6, trigger: { response: ["rcb1", "rcb23", "unknown"], brca: ["variant"] } });
        // Adapter control: get-tested carrying neither omits capecitabine while the BRCA result is awaited.
        const untested = diffWith(id, { adapter: remap(id, (_, map) => ({ ...map, "get-tested": [] })) });
        expect(summary(untested)).toEqual([`omitted-eligible olaparib ${CAPE}`]);
        expect(untested.mismatches[0]).toMatchObject({ count: 6, trigger: { response: ["rcb1", "rcb23", "unknown"], brca: ["not-tested"] } });
        // Adapter control: pembrolizumab mapped to the residual-disease option alone is ineligible after a complete response.
        const residualOnly = diffWith(id, { adapter: remap(id, (_, map) => map["pembro-continues"] ? { ...map, "pembro-continues": ["opt-tnbc-adjuvant-pembrolizumab"] } : map) });
        expect(residualOnly.mismatches).toMatchObject([{ kind: "shown-ineligible", cardId: "pembro-continues", count: 3, trigger: { response: ["pcr"], pembro: ["yes"] } }]);
      });
    });
  });

  it("detects empty, duplicate, invalid, unreachable, inert and unexplained results", () => {
    for (const ids of [[], ["ultrasound", "ultrasound"], ["missing"]]) {
      expect(audit({ ...polyp, decide: () => ids }).total.some(s => s.includes(" -> "))).toBe(true);
    }
    const broken = audit({ ...polyp, decide: () => ["ultrasound"] });
    for (const issue of ["unreachable card", "inert input", "no clarification"]) expect(broken.total.some(s => s.includes(issue))).toBe(true);
  });

  it("rejects missing evidence, unlinked wording and a charity even if another quote is valid", () => {
    const c = polyp.cards.find(c => c.id === "gone")!;
    const q = c.quotes[0];
    const charity = { ...q, source: { ...q.source, url: "https://www.cancerresearchuk.org/" } };
    for (const quotes of [[], [{ ...q, text: q.text + " altered" }], [q, charity]]) {
      const changed = { ...polyp, cards: [{ ...c, quotes }] };
      expect(actionEvidenceFailures(g, changed).failed.length).toBeGreaterThan(0);
    }
    expect(actionEvidenceFailures(g, polyp).failed).toEqual([]);
  });
});
