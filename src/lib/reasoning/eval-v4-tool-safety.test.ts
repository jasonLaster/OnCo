import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { CLASSIC_DECISION_TOOLS, clientTool, decideClient, enumerateAnswers, type Answers, type DecisionTool } from "@/lib/decision-tools";
import { actionEvidenceFailures, inspectToolSafety, reviewedToolDifference, runV4ToolSafetyProbes } from "./eval-v4-tool-safety";
import { diffToolAgainst, TOOL_ADAPTERS } from "./tool-differential";

const g = argumentGraph();
const tool = (id: string) => CLASSIC_DECISION_TOOLS.find(t => t.id === id)!;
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
    for (const t of CLASSIC_DECISION_TOOLS) {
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

  it("detects a new model disagreement and rejects broadening a reviewed one", () => {
    const tool = mutate(polyp, (a, ids) => a.course === "grew" ? ["no-follow-up"] : ids);
    const diff = diffToolAgainst({ graph: g, tool, models: decisionModels, adapter: TOOL_ADAPTERS[tool.id] });
    expect(diff.mismatches.some(m => m.cardId === "no-follow-up" && !reviewedToolDifference(m))).toBe(true);
    const stable = diff.mismatches.find(m => m.cardId === "reached-10")!;
    expect(reviewedToolDifference(stable)).toBe(true);
    expect(reviewedToolDifference({ ...stable, trigger: { size: ["ge10"] } })).toBe(false);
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
