import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels, namedSlices } from "@/data/reasoning";
const gallbladderPolyp = namedSlices.find(([name]) => name === "gallbladder-polyp")![1];
import { AUDITED_DECISION_TOOLS, REFERENCE_DECISION_TOOLS, clientTool, decideClient, enumerateAnswers, toolById, type Answers, type DecisionTool } from "@/lib/decision-tools";
import { buildCardEvidenceMeta, lineageHref } from "@/lib/reasoning/decision-compiler";
import { actionEvidenceFailures, inspectToolSafety } from "@/lib/reasoning/eval-v4-tool-safety";
import { traceLineage } from "@/lib/reasoning/lineage";
import { corpusLineageContext } from "@/lib/reasoning/lineage-export";
import { buildProofBundle, verifyProofBundle } from "@/lib/reasoning/proof";
import { normalizeStatement } from "@/lib/reasoning/statements";
import { TOOL_ADAPTERS, diffToolAgainst } from "@/lib/reasoning/tool-differential";
import { gallbladderPolypTool as reference } from "./gallbladder-polyp";

/**
 * THE GALLBLADDER POLYP AID, SERVED COMPILED: the gate it passed to replace the hand-written aid.
 *
 * /tools/gallbladder-polyp/ serves the aid compiled from the argument graph (src/data/compiled-tools/gallbladder-polyp.ts).
 * The hand-written aid in this folder is the reference it was proved equal to, on everything a reader sees or the
 * audits read: the cards on every combination of answers and whether each applies; the questions; and card by card the
 * words, quotes, grades, source, certainty, claims, papers and caveats. Every card carries a proof that verifies, and
 * every guard of Eval v4 passes on both. Then the guideline's eight statements are checked on both aids alike.
 *
 * Where the two differ by design, the test says so: the graph holds a guideline list one line per item, so the compiled
 * risk-factor and follow-up cards quote the same words as several lines rather than one joined sentence, each with
 * the grade; the compiled cards link their evidence to the decision model in the argument graph explorer.
 */

const g = argumentGraph();
const model = decisionModels.find((m) => m.id === "gallbladder-polyp-decision")!;
const served = toolById("gallbladder-polyp")!;
const answers = enumerateAnswers(reference);

/** The words of a card's quotes in order, with the list punctuation a joined quote adds (";", ":", ".") set aside. */
const words = (quotes: readonly { text: string }[]) => normalizeStatement(quotes.map((q) => q.text).join(" ")).replace(/[;:.]/g, "").replace(/\s+/g, " ").trim();

describe("the served gallbladder polyp aid against the hand-written reference", () => {
  it("serves the compiled aid at the reference's address, and keeps the reference as the reference", () => {
    expect(served.compiled?.model).toBe("gallbladder-polyp-decision");
    expect(served.compiled?.shadow).toBeUndefined();
    expect(reference.compiled).toBeUndefined();
    expect(REFERENCE_DECISION_TOOLS).toContain(reference);
    expect(AUDITED_DECISION_TOOLS).toContain(served);
    expect(served.id).toBe(reference.id);
    for (const k of ["cancerId", "entityIds", "title", "short", "lede", "icon", "guideline", "questions", "notes", "links", "asOf"] as const) expect(served[k], k).toEqual(reference[k]);
    expect(served.sources).toEqual(reference.sources);
  });

  it("asks the same questions, with the same answers, hints, 'not known' answer and high-risk marks", () => {
    expect(served.inputs).toEqual(reference.inputs);
    for (const [i, input] of reference.inputs.entries()) {
      expect(served.inputs[i].unknownValue, input.id).toBe(input.unknownValue);
      expect(served.inputs[i].options.map((o) => o.riskFeature), input.id).toEqual(input.options.map((o) => o.riskFeature));
    }
    expect(served.inputs.find((i) => i.id === "shape")!.unknownValue).toBe("unknown");
  });

  it("shows the same cards in the same order on all 576 combinations, every one of them as applying", () => {
    expect(answers).toHaveLength(576);
    const differ = answers.filter((a) => JSON.stringify(served.decide(a)) !== JSON.stringify(reference.decide(a)));
    expect(differ.slice(0, 3).map((a) => ({ a, reference: reference.decide(a), served: served.decide(a) }))).toEqual([]);
    const mayApply = answers.filter((a) => Object.values(served.compiled!.status(a)).some((s) => s.eligibility !== "applies" || s.dependsOn.length));
    expect(mayApply).toEqual([]);
  });

  it("sends the browser a program that gives the server's cards and statuses on every combination", () => {
    const client = clientTool(served);
    expect(client.logic.kind).toBe("program");
    const table = clientTool(reference);
    for (const a of answers) {
      const got = decideClient(client, a);
      expect(got.map((d) => [d.card.id, d.status]), JSON.stringify(a)).toEqual(served.decide(a).map((id) => [id, served.compiled!.status(a)[id]]));
      expect(got.map((d) => [d.card.id, d.status]), JSON.stringify(a)).toEqual(decideClient(table, a).map((d) => [d.card.id, d.status]));
    }
  });

  it("prints every card with the reference's words, quotes, grades and source", () => {
    expect(served.cards.map((c) => c.id)).toEqual(reference.cards.map((c) => c.id));
    for (const c of reference.cards) {
      const s = served.cards.find((x) => x.id === c.id)!;
      for (const k of ["title", "tone", "action", "intensity", "subject", "qualifies", "supportingClaim", "meaning", "questions", "links"] as const) expect(s[k], `${c.id}.${k}`).toEqual(c[k]);
      expect(words(s.quotes), c.id).toBe(words(c.quotes));
      expect([...new Set(s.quotes.map((q) => q.grade))], c.id).toEqual([...new Set(c.quotes.map((q) => q.grade))]);
      expect(s.quotes.every((q) => q.grade), c.id).toBe(true);
      expect([...new Set(s.quotes.map((q) => JSON.stringify(q.source)))], c.id).toEqual([...new Set(c.quotes.map((q) => JSON.stringify(q.source)))]);
    }
    // Two cards quote a guideline list line by line, as the graph holds it; the rest quote the same single sentence.
    const split = served.cards.filter((c) => c.quotes.length !== reference.cards.find((x) => x.id === c.id)!.quotes.length).map((c) => c.id);
    expect(split).toEqual(["surgery-6-9-risk", "follow-up"]);
    for (const c of served.cards) if (!split.includes(c.id)) expect(c.quotes, c.id).toEqual(reference.cards.find((x) => x.id === c.id)!.quotes);
  });

  it("gives every card the reference's certainty, claims, papers, figures, caveats and trials", () => {
    const before = buildCardEvidenceMeta(g, reference.id, reference.cards.map((c) => c.id));
    const after = buildCardEvidenceMeta(g, served.id, served.cards.map((c) => c.id), model, served.compiled!.cards);
    for (const c of reference.cards) {
      const { lineage, ...rest } = after[c.id];
      expect(rest, c.id).toEqual(before[c.id]);
      // The claims are the reference card's own, as the slice's consumers name them.
      expect(rest.claims.map((x) => x.id), c.id).toEqual(gallbladderPolyp.consumers.find((u) => u.card === c.id)!.claims);
      // Added, not changed: the card's evidence links to its decision model in the argument graph explorer.
      expect(lineage, c.id).toBe(lineageHref(model.id));
    }
    expect(Object.values(after).reduce((n, m) => n + m.papers.length, 0)).toBe(Object.values(before).reduce((n, m) => n + m.papers.length, 0));
  });

  it("gives every card a proof that verifies, with no broken hop in its lineage", () => {
    const ctx = corpusLineageContext(g);
    expect(ctx.tools.find((t) => t.id === served.id)).toBe(served);
    for (const c of served.cards) {
      const trace = traceLineage(g, { kind: "tool-card", toolId: served.id, cardId: c.id }, { context: ctx });
      expect(trace.summary.broken, c.id).toEqual([]);
      expect(trace.summary.reachesPrimary, c.id).toBe(true);
      const bundle = buildProofBundle(g, { kind: "tool-card", toolId: served.id, cardId: c.id }, ctx);
      expect(verifyProofBundle(bundle, g, ctx), c.id).toEqual({ valid: true, errors: [] });
      // Every claim the reference card rested on is in the proof.
      for (const claim of gallbladderPolyp.consumers.find((u) => u.card === c.id)!.claims) expect(bundle.claims.map((x) => x.id), `${c.id}: ${claim}`).toContain(claim);
    }
  });

  it("passes every Eval v4 guard the reference passes, on the same answer vectors, and agrees with the model as the reference does", () => {
    const after = inspectToolSafety(served), before = inspectToolSafety(reference);
    expect(after.failures).toEqual({ unknown: [], contradictions: [], risk: [], fitness: [], total: [] });
    expect(before.failures).toEqual(after.failures);
    expect({ vectors: after.vectors, unknown: after.unknown, risk: after.risk, unfit: after.unfit }).toEqual({ vectors: before.vectors, unknown: before.unknown, risk: before.risk, unfit: before.unfit });
    expect(after.unknown).toBe(192);
    expect(actionEvidenceFailures(g, served)).toEqual(actionEvidenceFailures(g, reference));
    expect(actionEvidenceFailures(g, served).failed).toEqual([]);
    const diff = (tool: DecisionTool) => diffToolAgainst({ graph: g, tool, models: decisionModels, adapter: TOOL_ADAPTERS[reference.id]! });
    const a = diff(served), b = diff(reference);
    expect(a.mismatches).toEqual([]);
    expect({ vectors: a.vectors, raw: a.raw, coverage: a.coverage }).toEqual({ vectors: b.vectors, raw: b.raw, coverage: b.coverage });
  });
});

// The guideline's eight statements, held on the reference and on the served aid alike.
describe.each([["reference", reference], ["served", served]] as const)("the eight polyp statements as the guideline orders them: %s", (_, t) => {
  const base: Answers = { size: "6to9", course: "first", shape: "pedunculated", age: "le60", psc: "no", asian: "no", symptoms: "no" };
  const head = (a: Answers) => t.decide({ ...base, ...a })[0];

  it("puts the recommendation for the answers first", () => {
    expect(head({ size: "ge10" })).toBe("surgery-10mm");
    expect(t.decide({ ...base, size: "ge10", course: "stable" })).toContain("reached-10");
    expect(t.decide({ ...base, size: "ge10", course: "first" })).not.toContain("reached-10");
    expect(head({})).toBe("follow-up");
    for (const risk of [{ age: "gt60" }, { psc: "yes" }, { asian: "yes" }, { shape: "sessile" }] as Answers[]) expect(head(risk), JSON.stringify(risk)).toBe("surgery-6-9-risk");
    expect(head({ size: "le5" })).toBe("no-follow-up");
    expect(head({ size: "le5", psc: "yes" })).toBe("follow-up");
    expect(head({ course: "grew" })).toBe("grew-2mm");
    expect(head({ course: "gone", size: "ge10" })).toBe("gone");
    expect(t.decide({ ...base, symptoms: "yes" })).toContain("symptoms");
    expect(t.decide({ ...base, size: "ge10", symptoms: "yes" })).toEqual(["surgery-10mm", "symptoms", "ultrasound"]);
  });

  it("asks the team to clarify an undescribed shape, first when the polyp has gone, and never discharges on it", () => {
    for (const a of answers) {
      const ids = t.decide(a);
      expect(ids.at(-1)).toBe("ultrasound");
      expect(ids.includes("clarify-shape"), JSON.stringify(a)).toBe(a.shape === "unknown");
      if (a.shape === "unknown") expect(a.course === "gone" ? ids[0] : ids.at(-2), JSON.stringify(a)).toBe("clarify-shape");
      // An unknown shape with no other risk factor is not read as "no risk factor": no discharge, no scan schedule.
      const risk = a.age === "gt60" || a.psc === "yes" || a.asian === "yes";
      if (a.shape === "unknown" && !risk && a.course !== "gone") { expect(ids).not.toContain("no-follow-up"); expect(ids).not.toContain("follow-up"); }
      // Growth and unexplained symptoms come before any routine scan schedule or discharge.
      if ((a.course === "grew" && a.size !== "ge10") || a.symptoms === "yes") { expect(ids).not.toContain("follow-up"); expect(ids).not.toContain("no-follow-up"); }
    }
  });
});
