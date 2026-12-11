import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { CLASSIC_DECISION_TOOLS, COMPILED_DECISION_TOOLS, DECISION_TOOLS, clientTool, decideClient, enumerateAnswers, toolById, type DecisionTool } from "@/lib/decision-tools";
import { COMPILED_MODEL_IDS, compiledToolConfig } from "@/lib/compiled-decision-tools";
import { allowedNumbers, statementNumbers } from "./argument";
import { evaluateDecision, optionSituations } from "./decision";
import { GAP_CARD_ID, buildCardEvidenceMeta, distinguishingDimensions, priorDrugsFor, priorsMet, situationFor } from "./decision-compiler";
import { gradeClaim, validatePlan } from "./reasoner";

/**
 * The decision compiler (decision-compiler.ts) is held to three promises.
 *
 *  1. Every card on every aid, hand-written or compiled, gets an evidence record that points only at things that
 *     exist: claims in the graph, papers with results in the corpus, open defeaters, registry ids.
 *  2. A compiled aid is a decision aid like the others: every combination of answers shows at least one card, every
 *     card is reachable, every option card quotes the cited papers word for word, and no card prints a number that the
 *     claims under it do not carry.
 *  3. What it shows is the model's eligibility rule, not a new one: an option is shown exactly when
 *     `evaluateDecision` does not rule it out and its prerequisites can be met, and the browser's copy of the rule
 *     agrees with the server on every combination of answers.
 */

const g = argumentGraph();
const modelOf = (t: DecisionTool) => decisionModels.find((m) => m.id === t.compiled?.model);
const metaFor = (t: DecisionTool) => buildCardEvidenceMeta(g, t.id, t.cards.map((c) => c.id), modelOf(t));
const pmids = new Set([...g.results.values()].map((r) => r.pmid));
const tierRank = (t: string) => ["high", "moderate", "low", "very-low", "untested"].indexOf(t);

describe("decision compiler: card evidence", () => {
  it("covers every card of all nine hand-written aids with no dangling claim, paper, defeater or trial", () => {
    expect(CLASSIC_DECISION_TOOLS).toHaveLength(9);
    let traced = 0, papers = 0, caveats = 0;
    for (const t of CLASSIC_DECISION_TOOLS) {
      const meta = metaFor(t);
      expect(Object.keys(meta).sort(), t.id).toEqual(t.cards.map((c) => c.id).sort());
      for (const u of g.consumers.filter((x) => x.tool === t.id)) {
        expect(meta[u.card], `${t.id}#${u.card}`).toBeTruthy();
        expect(meta[u.card].claims.map((c) => c.id), `${t.id}#${u.card}`).toEqual(expect.arrayContaining(u.claims));
      }
      for (const m of Object.values(meta)) {
        expect(m.tierRule).toBe("weakest-claim");
        for (const c of m.claims) { expect(g.claims.has(c.id), c.id).toBe(true); expect(c.tier).toBe(gradeClaim(g, c.id).tier); }
        const graded = m.claims.filter((c) => c.tier !== "untested");
        expect(m.tier, `${t.id}#${m.card}`).toBe(graded.length ? graded.map((c) => c.tier).sort((a, b) => tierRank(b) - tierRank(a))[0] : "untested");
        for (const p of m.papers) { expect(pmids.has(p.pmid), p.pmid).toBe(true); expect(p.url).toBe(`https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/`); }
        for (const d of m.defeaters) expect(g.defeaters.find((x) => x.id === d.id)?.status, d.id).toBe("open");
        for (const n of m.trials) { expect(n.nctId).toMatch(/^NCT\d{8}$/); expect(n.url).toBe(`https://clinicaltrials.gov/study/${n.nctId}`); }
        const counts = Object.values(m.inputs).reduce((a, b) => a + b, 0);
        expect(counts).toBe(g.inputs.filter((i) => i.use === `${t.id}#${m.card}`).length);
        if (m.claims.length) traced++;
        papers += m.papers.length;
        caveats += m.defeaters.length;
      }
      // Plain JSON: it crosses to the browser as props.
      expect(JSON.parse(JSON.stringify(meta))).toEqual(meta);
    }
    // Not vacuous: most cards are traced, and the graph has papers and open caveats to show.
    expect(traced).toBeGreaterThan(100);
    expect(papers).toBeGreaterThan(100);
    expect(caveats).toBeGreaterThan(0);
  });

  it("grades a compiled option by its strongest argument for, and lists its open questions' running trials", () => {
    for (const t of COMPILED_DECISION_TOOLS) {
      const model = modelOf(t)!;
      const meta = metaFor(t);
      for (const o of model.options) {
        const m = meta[o.id];
        expect(m.tierRule).toBe("strongest-argument-for");
        const fors = o.argumentsFor.map((a) => gradeClaim(g, a.claim).tier).filter((x) => x !== "untested");
        expect(m.tier, o.id).toBe(fors.length ? fors.sort((a, b) => tierRank(a) - tierRank(b))[0] : "untested");
        const ongoing = o.uncertainties.flatMap((c) => g.claims.get(c)!.searches.flatMap((s) => s.ongoingTrials ?? []));
        for (const n of ongoing) expect(m.trials.map((x) => x.nctId), o.id).toContain(n);
        for (const c of m.claims) expect(g.claims.has(c.id)).toBe(true);
        for (const p of m.papers) expect(pmids.has(p.pmid)).toBe(true);
      }
    }
  });
});

describe("decision compiler: compiled aids", () => {
  it("registers six compiled aids beside the nine hand-written ones, each at its own route", () => {
    expect(COMPILED_MODEL_IDS.sort()).toEqual([
      "hr-positive-cdk46-adjuvant-decision", "metastatic-hrpos-sequencing-decision", "metastatic-nsclc-1l-decision",
      "metastatic-tnbc-sequencing-decision", "ovarian-maintenance-decision", "rectal-neoadjuvant-decision",
    ]);
    expect(DECISION_TOOLS).toHaveLength(15);
    for (const id of COMPILED_MODEL_IDS) {
      const t = toolById(id)!;
      expect(t.compiled?.model).toBe(id);
      expect(modelOf(t), id).toBeTruthy();
    }
    for (const t of CLASSIC_DECISION_TOOLS) expect(t.compiled).toBeUndefined();
  });

  it("asks every dimension a model distinguishes on, or names it as left to the team", () => {
    for (const t of COMPILED_DECISION_TOOLS) {
      const config = compiledToolConfig(t.id)!;
      const asked = config.questions.flatMap((q) => q.options.flatMap((o) => Object.keys(o.set ?? {})));
      const covered = new Set([...asked, ...config.unasked.map((u) => u.dimension)]);
      expect(distinguishingDimensions(modelOf(t)!).filter((d) => !covered.has(d)), t.id).toEqual([]);
      for (const u of config.unasked) expect(u.reason.length, `${t.id}: ${u.dimension}`).toBeGreaterThan(20);
    }
  });

  it("makes each option a card that quotes its cited results word for word", () => {
    for (const t of COMPILED_DECISION_TOOLS) {
      const model = modelOf(t)!;
      for (const o of model.options) {
        const card = t.cards.find((c) => c.id === o.id)!;
        expect(card.title).toBe(o.label);
        expect(card.quotes.length, o.id).toBeGreaterThan(0);
        const claims = [...o.argumentsFor, ...o.argumentsAgainst].map((a) => g.claims.get(a.claim)!);
        const verbatim = new Set(claims.flatMap((c) => c.evidence.flatMap((l) => (l.quote ? [l.quote.text] : l.result ? [g.results.get(l.result)?.result.source.text ?? ""] : []))));
        for (const q of card.quotes) {
          expect(verbatim.has(q.text), `${o.id}: ${q.text.slice(0, 60)}`).toBe(true);
          expect(q.source.url).toMatch(/^https:\/\//);
        }
        for (const a of [...o.argumentsFor, ...o.argumentsAgainst]) expect(card.meaning).toContain(a.summary);
      }
      const gap = t.cards.find((c) => c.id === GAP_CARD_ID);
      if (gap) { expect(gap.quotes).toEqual([]); expect(gap.tone).toBe("refer"); expect(t.compiled?.gapCard).toBe(GAP_CARD_ID); }
    }
  });

  it("never prints a number that the claims under a card do not carry", () => {
    for (const t of COMPILED_DECISION_TOOLS) {
      const model = modelOf(t)!;
      for (const card of t.cards) {
        const o = model.options.find((x) => x.id === card.id);
        const allowed = new Set<string>();
        const put = (n: number) => [String(n), n.toFixed(1), n.toFixed(2)].forEach((f) => allowed.add(f));
        if (o) {
          for (const id of [...o.argumentsFor, ...o.argumentsAgainst].map((a) => a.claim).concat(o.uncertainties)) {
            const c = g.claims.get(id)!;
            allowedNumbers(g, c).forEach((f) => allowed.add(f));
            statementNumbers(c.statement).forEach(put);
          }
          // The bands that define who the option is for ("PD-L1 of at least 50%") are its own eligibility values.
          for (const b of optionSituations(o)) for (const v of Object.values(b).flat()) for (const m of String(v).matchAll(/\d+/g)) put(Number(m[0]));
        } else statementNumbers(model.title).forEach(put);
        for (const q of card.quotes) statementNumbers(q.text).forEach(put);
        const printed = statementNumbers(`${card.title} ${card.meaning}`);
        expect(printed.filter((n) => !allowed.has(String(n))), `${t.id}#${card.id}`).toEqual([]);
      }
    }
  });

  it("shows an option exactly when evaluateDecision does not rule it out and its prerequisites can be met", () => {
    for (const t of COMPILED_DECISION_TOOLS) {
      const model = modelOf(t)!;
      const config = compiledToolConfig(t.id)!;
      const reached = new Set<string>();
      for (const a of enumerateAnswers(t)) {
        const ids = t.decide(a);
        const status = t.compiled!.status(a);
        expect(ids.length, `${t.id}: ${JSON.stringify(a)}`).toBeGreaterThan(0);
        expect(new Set(ids).size).toBe(ids.length);
        ids.forEach((id) => reached.add(id));
        if (ids[0] === GAP_CARD_ID) expect(ids).toEqual([GAP_CARD_ID]);
        const patient = situationFor(model, config.questions, a);
        const prior = priorDrugsFor(config.questions, a);
        const evaluated = new Map(evaluateDecision(g, model, patient).map((e) => [e.id, e]));
        const historyUnknown = config.questions.some((q) => q.options.find((x) => x.value === a[q.id])?.priorUnknown);
        for (const o of model.options) {
          const e = evaluated.get(o.id)!;
          const met = priorsMet(o, prior);
          if (e.eligibility === "ineligible") expect(ids, o.id).not.toContain(o.id);
          else if (met) {
            expect(ids, `${o.id} ${JSON.stringify(a)}`).toContain(o.id);
            expect(status[o.id].eligibility).toBe(e.eligibility);
          } else if (!historyUnknown) expect(ids, o.id).not.toContain(o.id);
          if (ids.includes(o.id) && !met) expect(status[o.id].eligibility).toBe("undetermined");
        }
        // Applying options come before those that may apply.
        const firstMaybe = ids.findIndex((id) => status[id].eligibility === "undetermined");
        if (firstMaybe >= 0) expect(ids.slice(firstMaybe).every((id) => status[id].eligibility === "undetermined")).toBe(true);
      }
      expect(t.cards.map((c) => c.id).filter((id) => !reached.has(id)), `${t.id}: unreachable`).toEqual([]);
    }
  }, 120_000);

  it("reads prerequisites as validatePlan does", () => {
    for (const t of COMPILED_DECISION_TOOLS) {
      const model = modelOf(t)!;
      const config = compiledToolConfig(t.id)!;
      for (const a of enumerateAnswers(t).filter((_, i) => i % 7 === 0)) {
        const status = t.compiled!.status(a);
        const patient = situationFor(model, config.questions, a);
        const prior = priorDrugsFor(config.questions, a);
        for (const id of t.decide(a)) {
          if (status[id]?.eligibility !== "applies") continue;
          const issues = validatePlan(g, model, patient, [id], prior).issues.filter((x) => x.option === id && x.kind === "requires-prior");
          expect(issues, `${id} ${JSON.stringify(a)}`).toEqual([]);
        }
      }
    }
  }, 120_000);
});

describe("decision compiler: what reaches the browser", () => {
  it("sends each aid as JSON whose program or table gives the same cards as decide, on every combination", () => {
    for (const t of DECISION_TOOLS) {
      const ct = clientTool(t);
      expect(JSON.parse(JSON.stringify(ct)), t.id).toEqual(ct);
      expect(ct.logic.kind).toBe(t.compiled ? "program" : "table");
      expect(JSON.stringify(ct.logic).length, `${t.id}: decision logic`).toBeLessThan(8 * 1024);
      for (const a of enumerateAnswers(t)) {
        const status = t.compiled?.status(a);
        const server = t.decide(a).map((id) => [id, status?.[id]?.eligibility ?? "applies", status?.[id]?.dependsOn ?? []]);
        const browser = decideClient(ct, a).map((d) => [d.card.id, d.status.eligibility, d.status.dependsOn]);
        expect(browser, `${t.id}: ${JSON.stringify(a)}`).toEqual(server);
      }
    }
  }, 120_000);

  it("keeps the registry and the graph out of the interactive view", () => {
    for (const f of ["src/components/DecisionToolView.tsx", "src/components/CardEvidenceProvenance.tsx", "src/lib/decision-tool-core.ts"]) {
      const src = readFileSync(f, "utf8");
      const imports = [...src.matchAll(/^\s*import\s+(?!type\b)[^;]*?from\s+["']([^"']+)["']/gm)].map((m) => m[1]);
      expect(imports.filter((i) => /decision-tools$|data\/reasoning|lib\/graph|paper-results|reasoning\//.test(i)), f).toEqual([]);
    }
  });
});
