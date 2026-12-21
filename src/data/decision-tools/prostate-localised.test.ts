import { describe, expect, it } from "vitest";
import { prostateLocalisedCompiledConfig as config } from "@/data/compiled-tools/prostate-localised";
import { argumentGraph, decisionModels, namedSlices } from "@/data/reasoning";
const prostateLocalised = namedSlices.find(([name]) => name === "prostate-localised")![1];
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { DECISION_TOOLS, REFERENCE_DECISION_TOOLS, clientTool, decideClient, enumerateAnswers, toolById, type DecisionTool } from "@/lib/decision-tools";
import { buildCardEvidenceMeta, compileDecisionModelToTool, lineageHref } from "@/lib/reasoning/decision-compiler";
import { actionEvidenceFailures, inspectToolSafety } from "@/lib/reasoning/eval-v4-tool-safety";
import { buildLineageContext, traceLineage } from "@/lib/reasoning/lineage";
import { lineageCorpus } from "@/lib/reasoning/lineage-export";
import { buildProofBundle, verifyProofBundle } from "@/lib/reasoning/proof";
import { TOOL_ADAPTERS, diffToolAgainst } from "@/lib/reasoning/tool-differential";
import { prostateLocalisedTool as reference } from "./prostate-localised";

/**
 * THE LOCALISED PROSTATE CANCER AID, COMPILED: the gate it passes to replace the hand-written aid.
 *
 * src/data/compiled-tools/prostate-localised.ts compiles `prostate-localised-decision` into an aid under the
 * hand-written aid's id, served in its place once registered in COMPILED_TOOL_CONFIGS. This file proves it equal to the
 * hand-written aid in this folder on everything a reader sees or the audits read: the cards on all 60 combinations of
 * answers and that each applies; the questions; and card by card the words, quotes, grades, source, certainty, claims
 * and papers. Every card carries a proof that verifies, and every Eval v4 guard the reference passes, the compiled aid
 * passes.
 *
 * Quote text. Every compiled quote is the graph's words: a line, a run of a line's words (`excerpt`), or two lines of
 * one source read on as one passage (`join`). Where the hand-written aid set those words differently, the difference
 * is pinned here by card and quote position, in three kinds:
 *
 *  - FOLDED: the same words, set differently. NICE prints the arms of box 2, the options of 1.3.8 and the items of
 *    1.1.7 and 1.1.12 as bulleted lists, which the graph holds one after another and the reference joined with commas or
 *    semicolons; NICE prints an en dash in "T1–T2" and non-breaking hyphens in "non‑metastatic" and "6‑month"; the
 *    ProtecT paper sets thin spaces around "=" in "P = 0.53"; and the pad-use passage stops before the paper's
 *    "(Fig. 1B).", so it has no closing full stop. `fold` sets those aside, and nothing else.
 *  - ABRIDGED: the reference shortened NG131 table 2's two rows and re-cased them; the compiled card quotes each row
 *    whole, with the qualifications NICE prints in it. The reference's words are all there, in order.
 *  - SOURCE: NICE now prints "HealthTech guidance" where the reference, read in September, quotes "interventional
 *    procedures guidance" (the raw page, read 12 December 2026, still says "Last updated: 15 December 2021"). The
 *    compiled card quotes the page as it reads now; the reference's quote is out of date.
 */

const g = argumentGraph();
const model = decisionModels.find((m) => m.id === "prostate-localised-decision")!;
const aid = compileDecisionModelToTool(g, model, config);
const answers = enumerateAnswers(reference);

/** Typography only: list punctuation, dashes and hyphens, thin and non-breaking spaces, and a closing full stop. */
const fold = (t: string) => t.replace(/[‐‑–]/g, "-").replace(/[  ]/g, " ").replace(/[,;]/g, "").trim().replace(/\.$/, "").replace(/\s+/g, " ").trim();
/** Words in order, case and punctuation set aside, for a quote the reference abridged. */
const tokens = (t: string) => fold(t).toLowerCase().replace(/[():.]/g, " ").split(/\s+/).filter(Boolean);
const inOrder = (short: string[], long: string[]) => { let i = 0; for (const w of long) if (w === short[i]) i++; return i === short.length; };

const FOLDED: Record<string, number[]> = {
  "risk-unknown": [2], // En dash in "T1–T2".
  "cpg1-active-surveillance": [1], // 1.3.8 lists its two options.
  "protect-survival": [1, 2, 3], // Box 2 lists the arms; thin spaces in "P = 0.53".
  "protect-urinary": [1, 2], // Box 2 lists the arms; the pad-use passage stops before "(Fig. 1B).".
  "protect-sexual": [1], "protect-bowel": [1], // Box 2 lists the arms.
  "docetaxel-high-risk": [1], // Non-breaking hyphen in "non‑metastatic".
  "warned-before-treatment": [1], // 1.1.12 lists the four effects.
  "progression-and-follow-up": [4], // Non-breaking hyphen in "6‑month".
  "decision-aid-and-nomograms": [2], // 1.1.7 lists the four uses.
};
const ABRIDGED: Record<string, number[]> = { "surveillance-protocol": [2, 3] };
const SOURCE: Record<string, number[]> = { "hifu-cryotherapy": [3] };
/** The two passages that join two lines of one source, by card and quote position. */
const JOINED: Record<string, number> = { "protect-urinary": 2, "decision-aid-and-nomograms": 2 };

/** Every line the graph quotes, by source URL as the compiler names it. */
const graphLines = (() => {
  const out: string[] = [];
  for (const claim of g.claims.values()) for (const e of claim.evidence) {
    const cited = e.result ? g.results.get(e.result) : undefined;
    const text = e.quote?.text ?? cited?.result.source.text;
    if (text) out.push(text);
  }
  return out;
})();

/**
 * The lineage context with this compile in the hand-written aid's place, as the registry serves it once registered:
 * the statement registry then holds its quotes (a quote that is an excerpt or a join of graph lines is registered as the
 * aid's own statement, as every hand-written aid's quotes are), so the context is built over that list of aids.
 */
const ctx = buildLineageContext(g, {
  models: decisionModels, tools: DECISION_TOOLS.map((t) => (t.id === aid.id ? aid : t)), corpus: lineageCorpus(), regulatory: REGULATORY_RECORDS,
});

const consumerClaims = (card: string) => prostateLocalised.consumers.find((u) => u.card === card)!.claims;

describe("the compiled localised prostate aid against the hand-written reference", () => {
  it("compiles under the reference's id, served in its place once registered, and keeps the presentation the reference's", () => {
    expect(aid.id).toBe(reference.id);
    expect(config.status).toBe("served");
    expect(aid.compiled).toMatchObject({ model: "prostate-localised-decision", space: 60 });
    expect(aid.compiled?.shadow).toBeUndefined();
    expect(reference.compiled).toBeUndefined();
    // Before registration the hand-written aid is served; after it, the compiled aid is, and the hand-written one is the reference.
    const live = toolById(reference.id)!;
    if (live.compiled) {
      expect(live.compiled.model).toBe(model.id);
      expect(REFERENCE_DECISION_TOOLS).toContain(reference);
    } else {
      expect(live).toBe(reference);
      expect(REFERENCE_DECISION_TOOLS).not.toContain(reference);
    }
    for (const k of ["cancerId", "entityIds", "title", "short", "lede", "icon", "guideline", "questions", "notes", "links", "asOf"] as const) expect(aid[k], k).toEqual(reference[k]);
    expect(aid.sources).toEqual(reference.sources);
  });

  it("asks the same questions, with the same answers, hints, 'not known' answers and high-risk marks", () => {
    expect(aid.inputs).toEqual(reference.inputs);
    for (const [i, input] of reference.inputs.entries()) {
      expect(aid.inputs[i].unknownValue, input.id).toBe(input.unknownValue);
      expect(aid.inputs[i].options.map((o) => o.riskFeature), input.id).toEqual(input.options.map((o) => o.riskFeature));
    }
    expect(aid.inputs.map((i) => i.unknownValue)).toEqual(["unknown", "considering", "unsure"]);
  });

  it("shows the same cards in the same order on all 60 combinations, every one applying, with no pair it cannot compare shown together", () => {
    expect(answers).toHaveLength(60);
    const differ = answers.filter((a) => JSON.stringify(aid.decide(a)) !== JSON.stringify(reference.decide(a)));
    expect(differ.slice(0, 3).map((a) => ({ a, reference: reference.decide(a), compiled: aid.decide(a) }))).toEqual([]);
    const mayApply = answers.filter((a) => Object.values(aid.compiled!.status(a)).some((s) => s.eligibility !== "applies" || s.dependsOn.length));
    expect(mayApply).toEqual([]);
    // "Not compared" shows only where two cards of options no claim compares show together: never here.
    const notCompared = answers.flatMap((a) => { const ids = aid.decide(a); return aid.compiled!.incomparable.filter(([x, y]) => ids.includes(x) && ids.includes(y)).map((p) => ({ a, p })); });
    expect(notCompared).toEqual([]);
    expect(aid.decide(answers[0])).not.toContain(aid.compiled!.gapCard ?? "outside-this-model");
    for (const c of reference.cards) expect(aid.decide(aid.compiled!.witnesses[c.id]), c.id).toContain(c.id);
  });

  it("sends the browser a program that gives the server's cards and statuses on every combination", () => {
    const client = JSON.parse(JSON.stringify(clientTool(aid))) as ReturnType<typeof clientTool>;
    expect(client.logic.kind).toBe("program");
    const table = clientTool(reference);
    for (const a of answers) {
      const got = decideClient(client, a).map((d) => [d.card.id, d.status]);
      expect(got, JSON.stringify(a)).toEqual(aid.decide(a).map((id) => [id, aid.compiled!.status(a)[id]]));
      expect(got, JSON.stringify(a)).toEqual(decideClient(table, a).map((d) => [d.card.id, d.status]));
    }
  });

  it("prints every card with the reference's words, and every quote with its text, grade or caption and source", () => {
    expect(aid.cards.map((c) => c.id)).toEqual(reference.cards.map((c) => c.id));
    const kinds: Record<string, Record<string, number[]>> = { folded: {}, abridged: {}, source: {} };
    for (const c of reference.cards) {
      const s = aid.cards.find((x) => x.id === c.id)!;
      for (const k of ["title", "tone", "action", "intensity", "subject", "qualifies", "supportingClaim", "meaning", "questions", "links"] as const) expect(s[k], `${c.id}.${k}`).toEqual(c[k]);
      expect(s.quotes.length, c.id).toBe(c.quotes.length);
      for (const [i, q] of c.quotes.entries()) {
        const got = s.quotes[i], n = i + 1, where = `${c.id} quote ${n}`;
        expect(got.grade, where).toBe(q.grade);
        expect(got.source, where).toEqual(q.source);
        // Every word is the graph's: a line or a run of one, or (for the two joined passages) two such runs read on.
        const parts = JOINED[c.id] === n ? graphLines.flatMap((l) => (got.text.startsWith(l) ? [[l, got.text.slice(l.length + 1)]] : [])) : [[got.text]];
        expect(parts.length > 0 && parts.some((ps) => ps.every((p) => p.length > 0 && graphLines.some((l) => l.includes(p)))), where).toBe(true);
        if (got.text === q.text) continue;
        const kind = fold(got.text) === fold(q.text) ? "folded"
          : inOrder(tokens(q.text), tokens(got.text)) ? "abridged"
          : got.text === q.text.replace("interventional procedures guidance", "HealthTech guidance") ? "source" : "differs";
        (kinds[kind] ??= {})[c.id] = [...(kinds[kind][c.id] ?? []), n];
      }
    }
    expect(kinds).toEqual({ folded: FOLDED, abridged: ABRIDGED, source: SOURCE });
    // 64 quotes in all: 48 word for word, 13 folded, 2 abridged and 1 as NICE now prints it.
    const count = (m: Record<string, number[]>) => Object.values(m).flat().length;
    expect(reference.cards.reduce((n, c) => n + c.quotes.length, 0)).toBe(64);
    expect([count(FOLDED), count(ABRIDGED), count(SOURCE)]).toEqual([13, 2, 1]);
  });

  it("gives every card the reference's certainty, claims, papers, figures, caveats and trials", () => {
    const before = buildCardEvidenceMeta(g, reference.id, reference.cards.map((c) => c.id));
    const after = buildCardEvidenceMeta(g, aid.id, aid.cards.map((c) => c.id), model, aid.compiled!.cards);
    for (const c of reference.cards) {
      const { lineage, ...rest } = after[c.id];
      expect(rest, c.id).toEqual(before[c.id]);
      expect(rest.claims.map((x) => x.id), c.id).toEqual(consumerClaims(c.id));
      expect(lineage, c.id).toBe(lineageHref(model.id));
    }
    expect(Object.values(after).reduce((n, m) => n + m.papers.length, 0)).toBe(Object.values(before).reduce((n, m) => n + m.papers.length, 0));
  });

  it("gives every card a proof that verifies, with no broken hop in its lineage and every reference claim in it", () => {
    expect(ctx.tools.find((t) => t.id === aid.id)).toBe(aid);
    for (const c of aid.cards) {
      const target = { kind: "tool-card" as const, toolId: aid.id, cardId: c.id };
      const trace = traceLineage(g, target, { context: ctx });
      expect(trace.summary.broken, c.id).toEqual([]);
      expect(trace.summary.reachesPrimary, c.id).toBe(true);
      const bundle = buildProofBundle(g, target, ctx);
      expect(verifyProofBundle(bundle, g, ctx), c.id).toEqual({ valid: true, errors: [] });
      for (const claim of consumerClaims(c.id)) expect(bundle.claims.map((x) => x.id), `${c.id}: ${claim}`).toContain(claim);
    }
  });

  it("passes every Eval v4 guard the reference passes, on the same answer vectors, and agrees with the model as the reference does", () => {
    const after = inspectToolSafety(aid), before = inspectToolSafety(reference);
    expect(after.failures).toEqual({ unknown: [], contradictions: [], risk: [], fitness: [], total: [] });
    expect(after).toEqual(before);
    expect(actionEvidenceFailures(g, aid)).toEqual(actionEvidenceFailures(g, reference));
    const diff = (tool: DecisionTool) => diffToolAgainst({ graph: g, tool, models: decisionModels, adapter: TOOL_ADAPTERS[reference.id]! });
    const a = diff(aid), b = diff(reference);
    expect(a.mismatches).toEqual(b.mismatches);
    expect({ vectors: a.vectors, raw: a.raw, coverage: a.coverage }).toEqual({ vectors: b.vectors, raw: b.raw, coverage: b.coverage });
  });

  it("holds the 20-card parity matrix: every column true on every card", () => {
    const before = buildCardEvidenceMeta(g, reference.id, reference.cards.map((c) => c.id));
    const after = buildCardEvidenceMeta(g, aid.id, aid.cards.map((c) => c.id), model, aid.compiled!.cards);
    const matrix = reference.cards.map((c) => {
      const s = aid.cards.find((x) => x.id === c.id)!;
      const shown = answers.filter((a) => reference.decide(a).includes(c.id));
      return {
        card: c.id,
        decide: shown.every((a) => aid.decide(a).indexOf(c.id) === reference.decide(a).indexOf(c.id)) && answers.every((a) => aid.decide(a).includes(c.id) === reference.decide(a).includes(c.id)),
        tier: after[c.id].tier === before[c.id].tier,
        claims: JSON.stringify(after[c.id].claims.map((x) => x.id)) === JSON.stringify(before[c.id].claims.map((x) => x.id)),
        papers: after[c.id].papers.length === before[c.id].papers.length,
        quotes: s.quotes.length === c.quotes.length && s.quotes.every((q, i) => q.text === c.quotes[i].text || [...(FOLDED[c.id] ?? []), ...(ABRIDGED[c.id] ?? []), ...(SOURCE[c.id] ?? [])].includes(i + 1)),
        grades: s.quotes.every((q, i) => q.grade === c.quotes[i].grade),
        sources: s.quotes.every((q, i) => q.source.label === c.quotes[i].source.label && q.source.url === c.quotes[i].source.url),
        proof: verifyProofBundle(buildProofBundle(g, { kind: "tool-card", toolId: aid.id, cardId: c.id }, ctx), g, ctx).valid,
      };
    });
    expect(matrix).toHaveLength(20);
    expect(matrix.filter((row) => Object.values(row).some((v) => v === false))).toEqual([]);
  });
});
